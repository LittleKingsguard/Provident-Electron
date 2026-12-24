// src/main/preload.ts — the contextBridge between the renderer and the main
// process. The main process owns the MCP server; the renderer owns the
// provident-ssr graph + DOM. Requests flow main → renderer (webContents.send)
// and replies flow renderer → main (send). Exposed as a minimal `provident`
// surface (no Node objects leak into the page).
import { contextBridge, ipcRenderer } from 'electron'
import { IPC_INVOKE, IPC_REPLY, IPC_READY, IPC_SECURITY_GET, IPC_SECURITY_SET, IPC_SECURITY_CHANGED, IPC_SERVICE_STATUS, IPC_SERVICE_POLICY, IPC_SERVICE_CAPABILITY, IPC_NOTIFY, IPC_MODULE_GET, IPC_MODULE_SET_DISABLED, IPC_MODULE_CHANGED, IPC_DATA_READ, IPC_DATA_WRITE, IPC_DATA_DELETE, IPC_DATA_LIST, IPC_DATA_JOURNAL, IPC_DATA_ROLLBACK, IPC_ADMIN_LIST, IPC_ADMIN_DISPATCH, IPC_KEY_ACT, type RpcRequest, type RpcReply, type SecuritySettings, type NotifyPayload, type ModuleListEntry, type ServiceStatusRecord, type ServicePolicyAnswer, type ServicePolicyRequest, type ServiceCapabilityRequest, type ServiceCapabilityAnswer } from '../shared/types.js'
// ⟶ **`STORE_FILE_GET` AND `STORE_FILE_PUT` LEAVE THIS IMPORT** (`D-93`): the `store` member they served is deleted with
// the renderer's frozen graph store, so the preload reaches the channel file for the secure crossing's two channels and,
// from `D-181`'s menus route, the role route's one beside them — THREE specifiers off a file that carries three
// constants, and this file carries exactly those three.
import { IPC_SECURITY_EXCLUSION, IPC_SECURITY_PANE, IPC_MENU_ROLE } from '../main/store-channels.js'
import { IPC_CHANNEL_EVENT, IPC_CHANNEL_JOURNAL } from '../shared/module-channels.js'
import { IPC_AUTH_ADMIN, IPC_AUTH_AGENT_ISSUE, IPC_AUTH_AGENT_LIST, IPC_AUTH_AGENT_REVOKE, IPC_AUTH_CHANGED, IPC_AUTH_LOGIN, IPC_AUTH_LOGIN_OS, IPC_AUTH_LOGIN_PROVIDER, IPC_AUTH_LOGOUT, IPC_AUTH_PASSPHRASE, IPC_AUTH_PROVIDER_SECRET, IPC_AUTH_PROVIDER_SECRETS, IPC_AUTH_SETUP, IPC_AUTH_STATUS, IPC_AUTH_VAULT_ARM } from '../shared/auth-channels.js'
import type { AgentTokenAnswer, AuthAgentScope, AuthAgentTokenView, AuthAnswer, AuthProviderSecretState, AuthStatus } from '../shared/auth.js'
import type { BrokerEvent, BrokerRecord, JournalPage, JournalQuery } from '../shared/module-broker.js'
import { observeJournal } from '../shared/journal-observer.js'
import type { AdminPanelRegistration, AdminRouteRegistration } from '../shared/astral-contracts.js'
import type { KeyActAnswer, TabsRecordRow } from '../shared/types.js'
import {IPC_TABS_READ, IPC_TABS_COMMIT, IPC_TABS_REMOVE, IPC_TABS_CHANGED} from '../shared/tabs-channels.js'
import {IPC_VIEW_READ, IPC_VIEW_PANE_COMMIT, IPC_VIEW_ZONES_COMMIT, IPC_VIEW_THEME_COMMIT, IPC_VIEW_DRAG_COMMIT, IPC_VIEW_DRAG_CLEAR, IPC_VIEW_CHANGED} from '../shared/view-channels.js'
import type { ViewPaneGeometry, ViewThemeRecord, ViewZone } from './view-record/index.js'
import type { Tier4ClosedRefusal, Tier4WriteAnswer } from './settings-surface/index.js'
// **THE `data` ROUTES' ANSWER SHAPES ARE THE MODULE'S OWN, TYPE-ONLY** (`D-112`): the adapter that answers them lives in
// `src/main/data/` and this file declares what it answers rather than a second spelling of it (D-53). A type import is
// erased at build, so nothing of the main process reaches the page through these five names.
import type { DataDeleteAnswer, DataJournalAnswer, DataListAnswer, DataReadAnswer, DataRollbackAnswer, DataWriteAnswer } from './data/index.js'
// **THE REALM DATA PAIR AND THE IMAGE PAIR** (`D-355`, `D-354` §2a; `D-357`): four channels, and the request/reply types
// are the module's own — this file forwards them and decides nothing.
import {
  IPC_REALM_DATA_REQUEST,
  IPC_REALM_DATA_REPLY,
  IPC_REALM_IMAGE_READ,
  IPC_REALM_IMAGE_SAVE,
  IPC_REALM_OVERLAY,
  IPC_REALM_VIEW_REQUEST,
  IPC_REALM_VIEW_REPLY,
  IPC_REALM_VIEW_CHANGED,
  IPC_REALM_ARMED,
  IPC_REALM_TABS_CHANGED,
  IPC_REALM_TABS_REQUEST,
  IPC_REALM_TABS_REPLY,
  type RealmDataReply,
  type RealmDataRequest,
  type RealmImageAnswer,
  type RealmOverlayPair,
  type RealmTabsReply,
  type RealmTabsRequest,
  type RealmViewReply,
  type RealmViewRequest,
} from '../shared/data-channels.js'
// PAR-13 — the two closed state tokens, imported TYPE-ONLY from the gate module that owns them
// (erased at build; no runtime coupling). The WIDENING is an intersection at the declaration
// sites below, never an edit to the shared `SecuritySettings` type (§1.3 item 9).
import type { ExclusionState as EXCLUSION_STATE } from './security.js'

/** PAR-13 (`docs/specs/secure-exclusion.md` §1.5 item 5) — THE BASE CARRIER, NAMED so the widened
 *  declarations below READ as intersections over an unmoved type rather than as replacements of
 *  it. `SecuritySettings` ITSELF is untouched (§1.3 item 9: `src/shared/types.ts` stays
 *  byte-identical): the manual-UI read's declared return is this base `Promise<SecuritySettings>`,
 *  EXTENDED at the two declaration sites by the additive members the two channels deliver
 *  (`write` on the SET response, `exclusion` on the GET response). */
type SecurityReadBase = Promise<SecuritySettings>

/* **THE Y-3 PUSH CHANNEL IS DELETED FROM THIS SITE** (`D-93`), and this headstone stands where its local did. What was
 * here: a preload LOCAL, `provident:store:file:changed`, carrying the change signal for the renderer's frozen graph store —
 * the reason the file's own as-filed note could say *"no third constant enters `store-channels.ts`"* while the channel
 * existed anyway. **THE SIGNAL HAD NO CONSUMER THAT DID ANYTHING**: its one registration at boot was a declared no-op
 * ("a change SIGNAL while a single window owns the realm", `renderer.ts`), and it is deleted with the store. **NO LITERAL
 * SURVIVES**: the channel name appears nowhere in `src/`, `tests/` or `scripts/` after this pass, and `store-channels.ts`
 * carries exactly the TWO constants its own surface needs (`IPC_SECURITY_EXCLUSION`, `IPC_SECURITY_PANE`). */

export interface ModuleBridgeResult {
  corrupt: boolean
  quarantined: string[]
  loaded: string[]
  modules: ModuleListEntry[]
}

export interface ProvidentBridge {
  ready(): void
  onRequest(handler: (req: RpcRequest) => void): void
  sendReply(reply: RpcReply): void
  notify(payload: NotifyPayload): void
  security: {
    // `tier4-arbitrary-storage.md` `§2.4` item 8 / `§6` `PAR-10` — the declaration site WIDENS by
    // INTERSECTION with ONE further additive member: `read` (`null` iff the read was performed, the
    // closed tier-4 refusal otherwise — the boolean-fed signal that stops a gated store from
    // blanking the operator's only reader). `SecuritySettings` ITSELF stays unmoved (§1.3 item 5)
    // and this site MUST move in LOCKSTEP with `secure-panels.ts`'s `declare global` re-declaration
    // (a half-widening FAILS).
    get(): Promise<SecuritySettings & { exclusion: EXCLUSION_STATE; read: Tier4ClosedRefusal | null; pane: { open: boolean } }>
    // THE RECEIPT'S ADDITIVE DELIVERY (G3 §2.3 item 2): `security.set`'s
    // resolution is re-declared as the SUPERSET — the post-state settings
    // extended by the declared member `write` (the receipt of THIS write).
    // `set()`'s own return shape is UNCHANGED (C-11 NON-BREAKING — the receipt
    // rides NEW members only, §2.3 item 4). `Tier4WriteAnswer` is the store's OWN answer type —
    // ONE receipt form: the post-state receipt of this write, and NEVER a refusal for a closed
    // tier — `tier4-closed` is a READ outcome only, minted by `read()` and declared at the `get()`
    // site above (D-16), so a `set` consults no tier state and commits whatever the tier state is.
    set(patch: { token?: string | null; groups?: string[]; disable?: string[]; allowGuest?: boolean; maxJournalLength?: number | null }): Promise<SecuritySettings & { write: Tier4WriteAnswer }>
    setExclusion(state: EXCLUSION_STATE): Promise<{ applied: boolean; state: EXCLUSION_STATE; reason?: 'malformed-state' }>
    /** **THE SECURITY RECORD'S DELIVERY** (`D-106`): the secure crossing's record and its `mem` pair moved, so the realm
     *  re-reads. It carries NOTHING — no address, no value — exactly as `tabs.onChanged`, `view.onChanged` and
     *  `module.onChanged` carry nothing, and the returned function withdraws the registration. `src/renderer/secure-panels.ts`'s
     *  `declare global` half declares the same member in lockstep (the rule the `module`, `tabs` and `view` members already
     *  follow: a half-declaration FAILS). */
    onChanged(handler: () => void): () => void
    /** **THE PANE'S OPEN STATE** (`D-123`; `D-82` clause 4): the realm's own act, recorded at the secure crossing's fourth
     *  address. The answer is the `commit` shape — `{status:'committed'}` or the store's refused arm verbatim — and this
     *  member decides nothing: the crossing's constraint refuses an open pane over open ports, and the port follows the
     *  exclusion's delivery. `src/renderer/secure-panels.ts`'s `declare global` half declares the same member in lockstep
     *  (the rule the `security`, `tabs`, `view` and `module` members already follow: a half-declaration FAILS). */
    setPane(open: boolean): Promise<{ status: 'committed' } | { status: 'refused'; reason: string; message: string
      address: readonly (string | number)[] | null }>
  }
  services: {
    status(): Promise<readonly ServiceStatusRecord[]>
    policy(request: ServicePolicyRequest): Promise<ServicePolicyAnswer>
    capability(request: ServiceCapabilityRequest): Promise<ServiceCapabilityAnswer>
  },
  module: {
    get(): Promise<ModuleBridgeResult>
    setDisabled(name: string, disabled: boolean): Promise<ModuleBridgeResult>
    /** **THE APP-STATE ROWS' DELIVERY** (`D-104`): the crossing's third address moved, so the realm re-reads. It carries
     *  NOTHING — no address, no value — exactly as `tabs.onChanged` and `view.onChanged` carry nothing, and the returned
     *  function withdraws the registration. `src/renderer/secure-panels.ts`'s `declare global` half declares the same
     *  member in lockstep (the rule the `security`, `tabs` and `view` members already follow). */
    onChanged(handler: () => void): () => void
  }
  /** **THE AUTH BRIDGE** (`D-567`/A2): five invoke routes and one snapshot delivery. Authentication is main's; the
   *  renderer sends a credential once and receives `AuthStatus` — never a token, never a hash. `onChanged` carries the
   *  post-act snapshot (a value, unlike the other three push members) because the sign-in surface paints the roles. */
  auth: {
    status(): Promise<AuthStatus>
    loginLocal(username: string, password: string): Promise<AuthAnswer>
    loginOs(): Promise<AuthAnswer>
    loginProvider(providerId: string): Promise<AuthAnswer>
    setProviderSecret(providerId: string, secret: string): Promise<AuthAnswer>
    providerSecrets(): Promise<readonly AuthProviderSecretState[]>
    issueAgentToken(label?: string, scope?: AuthAgentScope): Promise<AgentTokenAnswer>
    agentTokens(): Promise<readonly AuthAgentTokenView[]>
    revokeAgentToken(id: string): Promise<boolean>
    vaultArm(): Promise<'safeStorage' | 'passphrase' | 'unavailable'>
    setVaultPassphrase(passphrase: string): Promise<boolean>
    openAdmin(): Promise<unknown>
    onAdmin(handler: () => void): () => void
    setupLocal(username: string, password: string): Promise<AuthAnswer>
    logout(): Promise<AuthStatus>
    onChanged(handler: (status: AuthStatus) => void): () => void
  }
  // THE TAB RECORD'S CROSSING (D-63, `docs/L2/store-tabs-record/interface.md` §2): ONE member, FOUR routes.
  // `read` takes no argument because the record is one document; `commit` names its tab and never a path, so the
  // renderer cannot compose an address; `onChanged` delivers that the record moved and never its value. The
  // declaration below and `src/renderer/renderer.ts`'s copy are the same text in both files — the lockstep rule
  // the `store`/`security` pair already follows (L3 signatures §4).
  tabs: {
    read(): Promise<{ status: 'committed'; order: readonly string[]; landing: string; rows: readonly TabsRecordRow[] } | { status: 'refused'; reason: string; message: string; address: readonly (string | number)[] | null }>
    commit(row: TabsRecordRow): Promise<{ status: 'committed' | 'refused'; reason?: string; message?: string; address?: readonly (string | number)[] | null; repaired?: boolean }>
    remove(id: string): Promise<{ status: 'committed' | 'refused'; reason?: string; message?: string; address?: readonly (string | number)[] | null; repaired?: boolean }>
    onChanged(handler: () => void): () => void
  },
  // THE VIEW RECORD'S CROSSING (D-87, D-91, D-97, D-132, `docs/L2/view-record/interface.md` §2): ONE member, SEVEN routes — the
  // pane geometry, the zone family, the appearance record and the gesture's in-process reading, over the boot's one store.
  // `read` takes no argument because the view is one reading; `commitPane` names a pane and never a path,
  // `commitZones` names a zone and composes its family at the crossing, and `commitTheme` hands
  // the appearance act — the setting and the caller-held attribute name — and composes NOTHING; `commitDrag` names a pane
  // and the placement alone — one whole value at `temp`, which no composer touches — and `clearDrag` takes nothing and
  // ENDS that reading; `onChanged` delivers that the view moved and never its value. The declaration below and
  // `src/renderer/secure-panels.ts`'s copy are the same text in both files —
  // the lockstep rule the `store`, `security` and `tabs` members already follow, and this pair is the one a row reads back
  // and compares rather than cites.
  view: {
    read(): Promise<{ status: 'committed'; panes: readonly ViewPaneGeometry[]; zones: readonly ViewZone[]; theme: ViewThemeRecord; source: { panes: 'record' | 'default'; zones: 'record' | 'default'; theme: 'record' | 'default' } }>
    commitPane(id: string, geometry: unknown): Promise<{ status: 'committed' | 'refused'; reason?: string; message?: string; address?: readonly (string | number)[] | null }>
    commitZones(id: string, zone: unknown): Promise<{ status: 'committed' | 'refused'; reason?: string; message?: string; address?: readonly (string | number)[] | null }>
    commitTheme(token: string, attributeName: string): Promise<{ status: 'committed' | 'refused'; reason?: string; message?: string; address?: readonly (string | number)[] | null }>
    commitDrag(id: string, geometry: unknown): Promise<{ status: 'committed' | 'refused'; reason?: string; message?: string; address?: readonly (string | number)[] | null }>
    clearDrag(): Promise<{ status: 'committed' | 'refused'; reason?: string; message?: string; address?: readonly (string | number)[] | null }>
    onChanged(handler: () => void): () => void
  },
  // THE `data` ROUTES' CROSSING (`D-112`; `docs/L2/central-data/interface.md` §5): ONE member, FIVE routes, NO delivery.
  // Each hands the caller's argument object to the boot's ONE profile store through the module's own adapter, and answers
  // §2's shape verbatim — `read`'s row/branch/absent, `write`'s and `delete`'s `cursor` + `repaired` + `log`, `list`'s
  // paths and `journal`'s window, each with the closed ledger's `refused` arm beside it. `onChanged` is DELIBERATELY
  // ABSENT (`D-107` reads the `data.*` clause-2 cell `N/A` because no consumer of a `data.*` change exists, and a push
  // here would be the first). The declaration below and `src/renderer/secure-panels.ts`'s copy are the same text in both
  // files — the lockstep rule the `security`, `tabs`, `view` and `module` members already follow.
  data: {
    read(args: unknown): Promise<DataReadAnswer>
    write(args: unknown): Promise<DataWriteAnswer>
    delete(args: unknown): Promise<DataDeleteAnswer>
    list(args: unknown): Promise<DataListAnswer>
    journal(args: unknown): Promise<DataJournalAnswer>
    rollback(args: unknown): Promise<DataRollbackAnswer>
  },
  /** **THE RENDERER'S REALM DATA MEMBER — THE TWELFTH** (`D-355`, `D-357`): the image the realm store hydrates from
   *  and saves back through (`readImage`/`saveImage`), and the main→renderer request arm the widened `data.*` uses
   *  (`onDataRequest`/`sendDataReply`). It carries no change push; the request is a read/list/journal ask and the
   *  reply is the module's own answer. `src/renderer/secure-panels.ts`'s `declare global` half declares the same
   *  member in lockstep (a half-declaration FAILS). */
  realm: {
    readImage(): Promise<string | null>
    saveImage(image: string): Promise<RealmImageAnswer>
    onDataRequest(handler: (request: RealmDataRequest) => void): () => void
    sendDataReply(reply: RealmDataReply): void
    /** **THE NATIVE TITLE BAR'S PAIR** (`D-354` §2c, `D-359`): the renderer owns the theme, so it pushes the resolved
     *  `{color, symbolColor}`; a missing member is a value and main never throws. */
    setOverlay(pair: RealmOverlayPair): Promise<unknown>
    /** **THE VIEW COMMITS' PAIR** (`D-359`): main forwards the bridge's `view.commitZones`/`commitTheme`/`commitDrag`/
     *  `clearDrag` here, the renderer answers from the realm record, and the preload's `view` member is unchanged. */
    onViewRequest(handler: (request: RealmViewRequest) => void): () => void
    sendViewReply(reply: RealmViewReply): void
    /** A realm view-root delivery, re-broadcast by main on the existing `view.onChanged` channel. */
    notifyViewChanged(): void
    /** The realm data/view arms are registered: a main→renderer realm request has a host from here. */
    notifyArmed(): void
    /** A realm tab-record delivery, re-broadcast by main on the existing `tabs.onChanged` channel. */
    notifyTabsChanged(): void
    onTabsRequest(handler: (request: RealmTabsRequest) => void): () => void
    sendTabsReply(reply: RealmTabsReply): void
  },
  /** **THE MENUS ROUTE'S ONE MEMBER — THE TENTH** (`D-181`, `D-196`; `docs/L2/app-shell/interface.md` §5): the realm hands a
   *  role name, and `main`'s ONE handler answers `{status:'admitted', role}` ONLY after that role's operation ran, or a
   *  refusal naming the role — `role-not-admitted` for the seven, `role-unknown` for a role in neither set, `role-malformed`
   *  for a non-string. It carries NO delivery and spells NO address: the channel is `IPC_MENU_ROLE`, imported above.
   *  `src/renderer/secure-panels.ts`'s `declare global` half declares the same member in lockstep (the rule the `security`,
   *  `tabs`, `view` and `module` members already follow: a half-declaration FAILS). */
  menu(role: string): Promise<{ status: 'admitted'; role: string } | { status: 'refused'; role: string; reason: 'role-not-admitted' | 'role-unknown' | 'role-malformed'; message: string }>
  /** **THE KEYBOARD'S ONE UI ROUTE** (`D-432`): the renderer's keydown listener sends the canonical chord; the main side
   *  looks it up in the census's own declarations and the foundation table and performs the act. **THE AGENT HAS NO SUCH
   *  MEMBER**: no MCP tool and no `RpcMethod` names a key, so a key press is the operator's act and the agent's parity is
   *  the action (`module:<name>.<tool>` or `provident.window`). */
  key(chord: string): Promise<KeyActAnswer>
  // ⟶ **THE `store` MEMBER IS DELETED** (`D-93`; `D-90`'s clause (3): "the two preload members"). It carried Y-1 the boot
  // hand-off, Y-2 the commit crossing and Y-3 the change-push registration, all three exclusively for the renderer's frozen
  // graph store — the file's own note above still describes that trio as it was filed, and this line is where it stopped
  // being true. **WHAT THE BRIDGE NOW CARRIES, AND NOTHING ELSE**: `ready` · `onRequest` · `sendReply` · `notify` ·
  // `security` · `module` · `tabs` · `view` · `data` · `menu` — TEN top-level members, one per crossing surface the app
  // actually reads or writes, the ninth being `D-112`'s five `data.*` routes and the tenth `D-181`'s ONE menus route (the
  // role route: one request, no delivery, no address, admitting eleven and refusing seven). The lockstep pair
  // `store`/`security` is no longer a pair: `security` stands (the secure crossing's manual-UI surface) and `store` has no
  // successor, because the thing it existed for has none. **AND THIS COUNT IS NOT RESTATED FROM MEMORY**: two sibling rows
  // (`ISO-4` in both `isolation` files) and `S-11` in `settings-carrier-retirement`'s e2e scenarios set-equality it against
  // their own `BRIDGE_MEMBERS`, and each was moved with a dated note on this pass rather than left to disagree.
  // **AND THE ELEVENTH IS `channel`** (`S-12`, `D-307`): one member with TWO directions — the channel's message kinds and
  // the client act's request/answer. `src/renderer/secure-panels.ts`'s `declare global` half declares it in LOCKSTEP.
  channel: {
    send(event: BrokerEvent): void
    onEvent(handler: (event: BrokerEvent) => void): () => void
    journal(query?: JournalQuery): Promise<JournalPage>
    observe(query: JournalQuery | undefined, handler: (record: BrokerRecord) => void,
      opts?: { intervalMs?: number; once?: boolean }): () => void
  }
  /** **THE ADMIN REGISTRY'S TWO MEMBERS** (FR-PROVIDENT-ELECTRON-01, `D-644`): the list is the operator's registry, and the
   *  dispatch names a path and a method — the authority (roles, the re-authentication instant) is MAIN'S, read from the auth
   *  service at the handler, so the renderer cannot supply one. */
  admin: {
    list(): Promise<{ routes: readonly AdminRouteRegistration[]; panels: readonly AdminPanelRegistration[] }>
    dispatch(input: { readonly path: string; readonly method: string }): Promise<unknown>
  }
}

/* ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
 * **THE GESTURE WITNESS — THE ONE PLACE `isTrusted` EXISTS, AND THE ONLY THING THIS FILE ADDS TO THE MENUS ROUTE**
 * (`D-196`'s ruling, verbatim: *"A person's click works; an agent's dispatch stays refused"*).
 *
 * `event.isTrusted` is a DOM property of an `Event`: Chromium sets it TRUE only for real user input, and a SYNTHETIC event
 * — `dispatchEvent`, which is how `provident.dispatch` runs an authored handler body — can NEVER set it true. It cannot
 * cross an IPC channel by itself and `src/main/main.ts`'s handler never sees an `Event`, so the signal has to be read HERE,
 * by the only file on the route that holds the DOM (`contextIsolation: true`, so this listener stands in the ISOLATED
 * WORLD: page script can neither see it nor set its value) and before the role leaves the realm.
 *
 * **HOW IT REACHES THE ROUTE, IN ONE SENTENCE**: a real click on a menu item fires this CAPTURING listener on `window`
 * before the item's own `click` listener runs, the item's listener synchronously calls `window.provident.menu(role)`
 * (`src/renderer/renderer.ts`'s `attachMenuItem` → `menuRoleAct` → `menuRoleRoute`), and `menu` below hands `main` the
 * answer as a plain second argument. **A ROLE IS ONE-SHOT AND IT MUST MATCH**: the witness records the role the gesture
 * actually landed on (read off the clicked element's own `role` attribute, the same attribute the paint writes), the call
 * consumes it, and a call naming any other role reads `false`. The `setTimeout(0)` clear is what bounds it to that one
 * gesture's own task — a microtask would be too early (microtasks drain between listeners of one dispatch).
 *
 * **WHAT AN AGENT CANNOT DO, SAID PLAINLY**: it cannot make a trusted event. Its `provident.dispatch` never touches the DOM
 * at all, a `.click()` it authors in a loaded envelope answers `isTrusted === false`, and the value is not settable from the
 * page or from this realm's other process. **SO THE TRUSTED ARM IS UNREACHABLE FROM THE MCP SURFACE**, and the refusal an
 * agent reads for the seven is byte-for-byte the one it read before this witness existed.
 *
 * **AND A `disabled` ITEM EARNS NO GESTURE AT ALL** (`disabledMarkOf`, `D-232`'s correction): a mark the surface shows as
 * inert must never be able to become a trusted call, because the witness is what hands `main` the `trusted` flag. The
 * check reads the SAME element the role was read from, so a marked item is witnessed as NO gesture and every later arm
 * reads it as a machine's — the one arrangement in which a future marking cannot half-work again.
 *
 * **AND THE BRIDGE'S DECLARED SURFACE DOES NOT MOVE**: `menu(role)` keeps its one argument, its one answer and its one
 * channel. The second `invoke` argument is a fact of THIS channel, spelled by the two files that own it, and
 * `src/renderer/secure-panels.ts`'s `declare global` half stays in lockstep because nothing it declares changed.
 * ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════ */
/** The role the LAST trusted gesture landed on, or `null`. Consumed by the call that reads it (`witnessedGestureFor`). */
let trustedMenuGesture: string | null = null

/** **WHETHER THE ELEMENT CARRYING THE ROLE ALSO CARRIES A `disabled` MARK** — the WITNESS LAYER of the guard that makes
 *  a half-working mark impossible. `disabled` is a form-control attribute and does nothing on a `div`, so a marked item
 *  stays pressable; and because a real click is `isTrusted === true`, a mark that only painted would be a control the
 *  surface calls inert and this witness reports as live. **SO A MARKED ELEMENT EARNS NO GESTURE**: the role is not
 *  recorded, `witnessedGestureFor` answers `false`, and `main` weighs the call as a machine's — the untrusted arm, which
 *  is the refusal. **PRESENCE IS THE MARK AND THE VALUE IS NOT INTERPRETED** (a DOM boolean attribute is present-or-absent;
 *  `[disabled="true"]` is the page's paint key and not this rule's subject). TOTAL: no `getAttribute`, a read that throws
 *  and an absent attribute all answer NOT MARKED, so an ordinary item is witnessed exactly as it was. */
function disabledMarkOf(element: unknown): boolean {
  if (element === null || typeof element !== 'object') return false
  const read = (element as { readonly getAttribute?: unknown }).getAttribute
  if (typeof read === 'function') {
    try {
      const held = (read as (name: string) => unknown).call(element, 'disabled')
      return held !== null && held !== undefined
    } catch {
      return false
    }
  }
  const listed = (element as { readonly hasAttribute?: unknown }).hasAttribute
  if (typeof listed === 'function') {
    try {
      return (listed as (name: string) => unknown).call(element, 'disabled') === true
    } catch {
      return false
    }
  }
  return (element as { readonly disabled?: unknown }).disabled === true
}

/** The authored `role` attribute of the element an event landed on, or of its nearest ancestor that carries one — the menu
 *  item itself when the press lands on its label, since the label is that element's own text. **THE ELEMENT THAT CARRIES
 *  THE ROLE IS THE ONE MARKED `disabled`** (the paint writes both attributes on the item), so a mark there answers `null`
 *  and NO ROLE IS RECORDED. TOTAL: a target that is not
 *  an element, an absent attribute and a walk that spends its depth all answer `null`, which reads as NO GESTURE. */
function roleOfGesture(event: Event): string | null {
  let node: unknown = event.target
  for (let depth = 0; depth < 8; depth += 1) {
    const element = node as { getAttribute?: unknown; parentElement?: unknown } | null
    if (element === null || typeof element !== 'object') return null
    const read = element.getAttribute
    if (typeof read === 'function') {
      const held = (read as (name: string) => string | null).call(element, 'role')
      if (typeof held === 'string' && held !== '') {
        // THE DISABLED ARM, AND IT IS WHY A MARK CAN NEVER EARN A TRUSTED GESTURE: read at the SAME element the role came
        // from, so a walk that finds the role on an ancestor still weighs that ancestor's own mark.
        return disabledMarkOf(element) ? null : held
      }
    }
    node = element.parentElement ?? null
  }
  return null
}

/** Register the witness ONCE, at preload evaluation, before any page script exists. A realm with no DOM (a harness that
 *  imports this module without one) registers nothing and every call reads `false` — the untrusted arm, never a throw. */
function witnessTrustedGestures(): void {
  if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return
  window.addEventListener(
    'click',
    (event: Event): void => {
      if (event.isTrusted !== true) return
      const role = roleOfGesture(event)
      if (role === null) return
      trustedMenuGesture = role
      setTimeout((): void => {
        trustedMenuGesture = null
      }, 0)
    },
    true,
  )
}
witnessTrustedGestures()

/** Whether THIS call is the trusted gesture for THIS role — read once, and consumed so one click can never answer twice. */
function witnessedGestureFor(role: string): boolean {
  if (trustedMenuGesture === null || trustedMenuGesture !== role) return false
  trustedMenuGesture = null
  return true
}

const bridge: ProvidentBridge = {
  ready(): void {
    ipcRenderer.send(IPC_READY)
  },
  onRequest(handler: (req: RpcRequest) => void): void {
    ipcRenderer.on(IPC_INVOKE, (_event, req: RpcRequest) => {
      handler(req)
    })
  },
  sendReply(reply: RpcReply): void {
    ipcRenderer.send(IPC_REPLY, reply)
  },
  // N4 (live-notification-review.md) — the app-graph-changed push. Sourced
  // ONLY from the app Runtime re-render; main maps it to a resource-updated
  // notification over stdio. The isolated SecurePanels graph NEVER calls this.
  notify(payload: NotifyPayload): void {
    ipcRenderer.send(IPC_NOTIFY, payload)
  },
  // The manual-UI security settings (mcp-endpoint.md §6.4): exposed to the
  // renderer Settings pane ONLY. The MCP tool handlers never route to these
  // channels, so an agent cannot grant itself capabilities.
  security: {
    // PAR-13 / §1.5 item 5 — `get()`'s declared return WIDENS to the same superset idiom the
    // landed `set` uses for its additive `write` member: `SecuritySettings & { exclusion }`, and
    // `§2.4` item 8 adds the ONE further additive member `read` (`Tier4ClosedRefusal | null`).
    // `SecuritySettings` ITSELF is unmoved (§1.3 item 9): the widening is an INTERSECTION applied
    // at this declaration site and at the renderer's `declare global` re-declaration, which MUST
    // move in LOCKSTEP (a half-widening FAILS).
    get(): Promise<SecuritySettings & { exclusion: EXCLUSION_STATE; read: Tier4ClosedRefusal | null; pane: { open: boolean } }> {
      return ipcRenderer.invoke(IPC_SECURITY_GET)
    },
    set(patch: { token?: string | null; groups?: string[]; disable?: string[]; allowGuest?: boolean; maxJournalLength?: number | null }): Promise<SecuritySettings & { write: Tier4WriteAnswer }> {
      return ipcRenderer.invoke(IPC_SECURITY_SET, patch)
    },
    // §2.4 item 4 — the ONE new channel MEMBER (the `security` member set moves `2 → 3`): the
    // operator's transition request over its OWN channel, distinguishable from a settings write
    // (`T-5`). The answer is ONE of exactly TWO closed forms; a malformed payload is REFUSED AS A
    // VALUE, never a throw.
    setExclusion(state: EXCLUSION_STATE): Promise<{ applied: boolean; state: EXCLUSION_STATE; reason?: 'malformed-state' }> {
      return ipcRenderer.invoke(IPC_SECURITY_EXCLUSION, state)
    },
    // THE FOURTH MEMBER (`D-106`): the record's and the pair's push, delivered main→renderer by the composition's broadcast
    // and withdrawn by the returned function. It reaches `ipcMain` nowhere — the channel carries no request.
    onChanged(handler: () => void): () => void {
      const listener = (): void => handler()
      ipcRenderer.on(IPC_SECURITY_CHANGED, listener)
      return () => {
        ipcRenderer.removeListener(IPC_SECURITY_CHANGED, listener)
      }
    },
    // THE FIFTH MEMBER (`D-123`): the pane's open state over its OWN channel, distinguishable from a settings write and
    // from a transition exactly as the transition is distinguishable from the write (`T-5`). A malformed payload is
    // REFUSED AS A VALUE by the surface, never thrown.
    setPane(open: boolean): Promise<{ status: 'committed' } | { status: 'refused'; reason: string; message: string
      address: readonly (string | number)[] | null }> {
      return ipcRenderer.invoke(IPC_SECURITY_PANE, open)
    },
  },
  // U8 — the module management bridge (module-feature-list.md §4). Manual-UI
  // only: the module store is operator-owned; an agent never reaches it over MCP.
  auth: {
    status(): Promise<AuthStatus> {
      return ipcRenderer.invoke(IPC_AUTH_STATUS)
    },
    loginLocal(username: string, password: string): Promise<AuthAnswer> {
      return ipcRenderer.invoke(IPC_AUTH_LOGIN, { username, password })
    },
    loginOs(): Promise<AuthAnswer> {
      return ipcRenderer.invoke(IPC_AUTH_LOGIN_OS)
    },
    loginProvider(providerId: string): Promise<AuthAnswer> {
      return ipcRenderer.invoke(IPC_AUTH_LOGIN_PROVIDER, { providerId })
    },
    setProviderSecret(providerId: string, secret: string): Promise<AuthAnswer> {
      return ipcRenderer.invoke(IPC_AUTH_PROVIDER_SECRET, { providerId, secret })
    },
    providerSecrets(): Promise<readonly AuthProviderSecretState[]> {
      return ipcRenderer.invoke(IPC_AUTH_PROVIDER_SECRETS)
    },
    issueAgentToken(label?: string, scope?: AuthAgentScope): Promise<AgentTokenAnswer> {
      return ipcRenderer.invoke(IPC_AUTH_AGENT_ISSUE, { label, ...(scope?.groups === undefined ? {} : { groups: scope.groups }), ...(scope?.expiresInDays === undefined ? {} : { expiresInDays: scope.expiresInDays }) })
    },
    agentTokens(): Promise<readonly AuthAgentTokenView[]> {
      return ipcRenderer.invoke(IPC_AUTH_AGENT_LIST)
    },
    revokeAgentToken(id: string): Promise<boolean> {
      return ipcRenderer.invoke(IPC_AUTH_AGENT_REVOKE, { id })
    },
    vaultArm(): Promise<'safeStorage' | 'passphrase' | 'unavailable'> {
      return ipcRenderer.invoke(IPC_AUTH_VAULT_ARM)
    },
    setVaultPassphrase(passphrase: string): Promise<boolean> {
      return ipcRenderer.invoke(IPC_AUTH_PASSPHRASE, { passphrase })
    },
    openAdmin(): Promise<unknown> {
      return ipcRenderer.invoke(IPC_AUTH_ADMIN)
    },
    onAdmin(handler: () => void): () => void {
      const listener = (): void => handler()
      ipcRenderer.on(IPC_AUTH_ADMIN, listener)
      return () => { ipcRenderer.removeListener(IPC_AUTH_ADMIN, listener) }
    },
    setupLocal(username: string, password: string): Promise<AuthAnswer> {
      return ipcRenderer.invoke(IPC_AUTH_SETUP, { username, password })
    },
    logout(): Promise<AuthStatus> {
      return ipcRenderer.invoke(IPC_AUTH_LOGOUT)
    },
    onChanged(handler: (status: AuthStatus) => void): () => void {
      const listener = (_event: unknown, status: AuthStatus): void => handler(status)
      ipcRenderer.on(IPC_AUTH_CHANGED, listener)
      return () => {
        ipcRenderer.removeListener(IPC_AUTH_CHANGED, listener)
      }
    },
  },
  services: {
    status(): Promise<readonly ServiceStatusRecord[]> {
      return ipcRenderer.invoke(IPC_SERVICE_STATUS)
    },
    policy(request: ServicePolicyRequest): Promise<ServicePolicyAnswer> {
      return ipcRenderer.invoke(IPC_SERVICE_POLICY, request)
    },
    /** **THE CAPABILITY POLICY'S PANEL ACT** (FR-FOUNDATION-01): approve the service snapshot or provision the operator
     *  control key. Main gates by the admin session; the renderer never computes the digest. */
    capability(request: ServiceCapabilityRequest): Promise<ServiceCapabilityAnswer> {
      return ipcRenderer.invoke(IPC_SERVICE_CAPABILITY, request)
    },
  },
  module: {
    get(): Promise<ModuleBridgeResult> {
      return ipcRenderer.invoke(IPC_MODULE_GET)
    },
    setDisabled(name: string, disabled: boolean): Promise<ModuleBridgeResult> {
      return ipcRenderer.invoke(IPC_MODULE_SET_DISABLED, { name, disabled })
    },
    // THE THIRD MEMBER (`D-104`): the app-state rows' push, delivered main→renderer by the composition's broadcast and
    // withdrawn by the returned function. It reaches `ipcMain` nowhere — the channel carries no request.
    onChanged(handler: () => void): () => void {
      const listener = (): void => handler()
      ipcRenderer.on(IPC_MODULE_CHANGED, listener)
      return () => {
        ipcRenderer.removeListener(IPC_MODULE_CHANGED, listener)
      }
    },
  },
  // THE TIER-1 STORE BRIDGE (`store.*` — G2 `U-STORE-PERSIST`, §2.10 item 4 / §2.11 item 4).
  // `put`'s `reason` is the SURFACE'S OWN status, verbatim: the channel returns whatever
  // `SettingsCommitAnswer` refused with (`reason: string`), so the declared type is `string` and
  // never a closed pair — a two-word union here was narrower than the value that arrives, and one
  // of its words (`'write-failed'`) was the vocabulary ASM-2 retired. The same declaration is
  // copied in `src/renderer/renderer.ts`, and the two move together (D-3, D-43):
  // the THREE new members — Y-1 the boot hand-off, Y-2 the commit crossing, Y-3 the
  // change-push registration (registered once at boot; the returned release is held by the
  // wiring and answered at realm teardown — the P1-P7 release discipline).
  tabs: {
    read(): Promise<{ status: 'committed'; order: readonly string[]; landing: string; rows: readonly TabsRecordRow[] } | { status: 'refused'; reason: string; message: string; address: readonly (string | number)[] | null }> {
      return ipcRenderer.invoke(IPC_TABS_READ)
    },
    commit(row: TabsRecordRow): Promise<{ status: 'committed' | 'refused'; reason?: string; message?: string; address?: readonly (string | number)[] | null; repaired?: boolean }> {
      return ipcRenderer.invoke(IPC_TABS_COMMIT, row)
    },
    remove(id: string): Promise<{ status: 'committed' | 'refused'; reason?: string; message?: string; address?: readonly (string | number)[] | null; repaired?: boolean }> {
      return ipcRenderer.invoke(IPC_TABS_REMOVE, id)
    },
    onChanged(handler: () => void): () => void {
      const listener = (): void => handler()
      ipcRenderer.on(IPC_TABS_CHANGED, listener)
      return () => {
        ipcRenderer.removeListener(IPC_TABS_CHANGED, listener)
      }
    },
  },
  view: {
    read(): Promise<{ status: 'committed'; panes: readonly ViewPaneGeometry[]; zones: readonly ViewZone[]; theme: ViewThemeRecord; source: { panes: 'record' | 'default'; zones: 'record' | 'default'; theme: 'record' | 'default' } }> {
      return ipcRenderer.invoke(IPC_VIEW_READ)
    },
    commitPane(id: string, geometry: unknown): Promise<{ status: 'committed' | 'refused'; reason?: string; message?: string; address?: readonly (string | number)[] | null }> {
      return ipcRenderer.invoke(IPC_VIEW_PANE_COMMIT, id, geometry)
    },
    commitZones(id: string, zone: unknown): Promise<{ status: 'committed' | 'refused'; reason?: string; message?: string; address?: readonly (string | number)[] | null }> {
      return ipcRenderer.invoke(IPC_VIEW_ZONES_COMMIT, id, zone)
    },
    // THE APPEARANCE ACT (D-97): the setting the authored control produced and the attribute name this realm holds. The
    // declaration never crosses this channel inward — the crossing's pair resolves it and the change push carries it back.
    commitTheme(token: string, attributeName: string): Promise<{ status: 'committed' | 'refused'; reason?: string; message?: string; address?: readonly (string | number)[] | null }> {
      return ipcRenderer.invoke(IPC_VIEW_THEME_COMMIT, token, attributeName)
    },
    commitDrag(id: string, geometry: unknown): Promise<{ status: 'committed' | 'refused'; reason?: string; message?: string; address?: readonly (string | number)[] | null }> {
      return ipcRenderer.invoke(IPC_VIEW_DRAG_COMMIT, id, geometry)
    },
    clearDrag(): Promise<{ status: 'committed' | 'refused'; reason?: string; message?: string; address?: readonly (string | number)[] | null }> {
      return ipcRenderer.invoke(IPC_VIEW_DRAG_CLEAR)
    },
    onChanged(handler: () => void): () => void {
      const listener = (): void => handler()
      ipcRenderer.on(IPC_VIEW_CHANGED, listener)
      return () => {
        ipcRenderer.removeListener(IPC_VIEW_CHANGED, listener)
      }
    },
  },
  // THE `data` ROUTES (`D-112`): five requests over five channels, each passing the caller's argument object as it arrived
  // and nothing else — no path, no tier, no value is read, defaulted or re-spelled on this side. The withdrawal member the
  // crossings beside this one carry is absent with the push it would withdraw.
  data: {
    read(args: unknown): Promise<DataReadAnswer> {
      return ipcRenderer.invoke(IPC_DATA_READ, args)
    },
    write(args: unknown): Promise<DataWriteAnswer> {
      return ipcRenderer.invoke(IPC_DATA_WRITE, args)
    },
    delete(args: unknown): Promise<DataDeleteAnswer> {
      return ipcRenderer.invoke(IPC_DATA_DELETE, args)
    },
    list(args: unknown): Promise<DataListAnswer> {
      return ipcRenderer.invoke(IPC_DATA_LIST, args)
    },
    journal(args: unknown): Promise<DataJournalAnswer> {
      return ipcRenderer.invoke(IPC_DATA_JOURNAL, args)
    },
    rollback(args: unknown): Promise<DataRollbackAnswer> {
      return ipcRenderer.invoke(IPC_DATA_ROLLBACK, args)
    },
  },
  // **THE REALM MEMBER'S FOUR ROUTES** (`D-355`, `D-357`): the image pair is two `invoke`s; the data pair is a
  // main→renderer request (`ipcRenderer.on`) answered by `send`. Neither direction reads, defaults or re-spells a
  // member — the surface at the far end does every one of those things.
  realm: {
    readImage(): Promise<string | null> {
      return ipcRenderer.invoke(IPC_REALM_IMAGE_READ)
    },
    saveImage(image: string): Promise<RealmImageAnswer> {
      return ipcRenderer.invoke(IPC_REALM_IMAGE_SAVE, image)
    },
    onDataRequest(handler: (request: RealmDataRequest) => void): () => void {
      const listener = (_event: unknown, request: RealmDataRequest): void => {
        handler(request)
      }
      ipcRenderer.on(IPC_REALM_DATA_REQUEST, listener)
      return () => {
        ipcRenderer.removeListener(IPC_REALM_DATA_REQUEST, listener)
      }
    },
    sendDataReply(reply: RealmDataReply): void {
      ipcRenderer.send(IPC_REALM_DATA_REPLY, reply)
    },
    setOverlay(pair: RealmOverlayPair): Promise<unknown> {
      return ipcRenderer.invoke(IPC_REALM_OVERLAY, pair)
    },
    onViewRequest(handler: (request: RealmViewRequest) => void): () => void {
      const listener = (_event: unknown, request: RealmViewRequest): void => {
        handler(request)
      }
      ipcRenderer.on(IPC_REALM_VIEW_REQUEST, listener)
      return () => {
        ipcRenderer.removeListener(IPC_REALM_VIEW_REQUEST, listener)
      }
    },
    sendViewReply(reply: RealmViewReply): void {
      ipcRenderer.send(IPC_REALM_VIEW_REPLY, reply)
    },
    notifyViewChanged(): void {
      ipcRenderer.send(IPC_REALM_VIEW_CHANGED)
    },
    notifyArmed(): void {
      ipcRenderer.send(IPC_REALM_ARMED)
    },
    notifyTabsChanged(): void {
      ipcRenderer.send(IPC_REALM_TABS_CHANGED)
    },
    onTabsRequest(handler: (request: RealmTabsRequest) => void): () => void {
      const listener = (_event: unknown, request: RealmTabsRequest): void => {
        handler(request)
      }
      ipcRenderer.on(IPC_REALM_TABS_REQUEST, listener)
      return () => {
        ipcRenderer.removeListener(IPC_REALM_TABS_REQUEST, listener)
      }
    },
    sendTabsReply(reply: RealmTabsReply): void {
      ipcRenderer.send(IPC_REALM_TABS_REPLY, reply)
    },
  },
  // THE MENUS ROUTE'S ONE ARM (`D-181`, `D-196`): the role name crosses the ONE channel and the answer is `main`'s total
  // answer — `admitted` only once the role's operation ran, or a refusal naming the role. Nothing is decided, widened,
  // defaulted or re-spelled on this side, exactly as the five `data` arms decide nothing. **AND THE SECOND ARGUMENT IS THE
  // GESTURE WITNESS ABOVE, NOT A DECISION**: it says only whether a REAL click on THIS role is what asked (`D-196`'s
  // ruling), `main` is where that is weighed, and the declared member stays `menu(role)` so no caller and no sibling
  // declaration moves with it.
  menu(role: string): Promise<{ status: 'admitted'; role: string } | { status: 'refused'; role: string; reason: 'role-not-admitted' | 'role-unknown' | 'role-malformed'; message: string }> {
    return ipcRenderer.invoke(IPC_MENU_ROLE, role, witnessedGestureFor(role))
  },
  // **THE KEYBOARD'S ROUTE** (`D-432`): one chord in, one act's answer out. No witness crosses: the renderer's listener
  // has already refused a non-trusted event, and the acts a chord can reach are the four foundation roles and a module's
  // own declared tools — never the seven destructive/shell roles.
  key(chord: string): Promise<KeyActAnswer> {
    return ipcRenderer.invoke(IPC_KEY_ACT, chord)
  },
  // **THE CHANNEL'S ONE MEMBER — `S-12`'s ELEVENTH** (`D-307`, `C-15`): two directions and no third. The message arrives
  // on ONE internal channel and the client act's request/answer on the other; neither is an `RpcMethod`.
  channel: {
    send(event: BrokerEvent): void {
      ipcRenderer.send(IPC_CHANNEL_EVENT, event)
    },
    onEvent(handler: (event: BrokerEvent) => void): () => void {
      const listener = (_event: unknown, event: BrokerEvent): void => { handler(event) }
      ipcRenderer.on(IPC_CHANNEL_EVENT, listener)
      return () => { ipcRenderer.removeListener(IPC_CHANNEL_EVENT, listener) }
    },
    journal(query?: JournalQuery): Promise<JournalPage> {
      return ipcRenderer.invoke(IPC_CHANNEL_JOURNAL, query)
    },
    /** **A POLL, NOT A THIRD ROUTE** (`D-368`/`D-376`): the loop is `observeJournal`'s, so the battery drives it without
     *  Electron; the reader is this one IPC invoke. */
    observe(query, handler, opts): () => void {
      return observeJournal(
        (asked) => ipcRenderer.invoke(IPC_CHANNEL_JOURNAL, asked) as Promise<JournalPage>,
        query,
        handler,
        opts,
      )
    },
  },
  admin: {
    list(): Promise<{ routes: readonly AdminRouteRegistration[]; panels: readonly AdminPanelRegistration[] }> {
      return ipcRenderer.invoke(IPC_ADMIN_LIST) as Promise<{ routes: readonly AdminRouteRegistration[]; panels: readonly AdminPanelRegistration[] }>
    },
    dispatch(input: { readonly path: string; readonly method: string }): Promise<unknown> {
      return ipcRenderer.invoke(IPC_ADMIN_DISPATCH, input)
    },
  },
  // ⟶ **THE `store` MEMBER'S IMPLEMENTATION IS DELETED** (`D-93`): the three members above are gone with the frozen graph
  // store, and with them the `STORE_FILE_CHANGED` preload LOCAL that carried the Y-3 push. **NO CHANNEL SPELLING SURVIVES
  // HERE**: `provident:store:file:get`, `provident:store:file:put` and `provident:store:file:changed` appear in no file of
  // this tree any more, and `store-channels.ts` carries the THREE constants its own secure surface and the menus route
  // need (`IPC_SECURITY_EXCLUSION`, `IPC_SECURITY_PANE`, `IPC_MENU_ROLE`).
}

contextBridge.exposeInMainWorld('provident', bridge)