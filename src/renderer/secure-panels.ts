// src/renderer/secure-panels.ts — the operator-only Security Settings + Debug
// panes, rendered as provident data in a SECOND, ISOLATED graph (multi-graph
// isolation adoption, 2026-08-25).
//
// The shell's project-wide constraint: every non-shell UI element must be
// rendered with the provident framework. The Security Settings pane is
// manual-UI-only (mcp-endpoint.md §6.4) — an agent must never be able to grant
// itself capabilities. So this pane lives in its OWN provident graph (a
// `createIsolatedScope()` GraphScope + own hub + own Supervisor + own
// DomAdapter → its own root element), ISOLATED from the agent-visible app
// graph: the app Runtime's `dispatch`/`get_rendered_html`/`list_targets`
// never see it (no cross-graph addressability — multi-graph-isolation-spec.md).
//
// Pane handlers call the IPC bridge (`window.provident.security.get/set`),
// NEVER an MCP tool — the security channel is main→renderer→main only. An
// agent cannot reach these handlers (they are in the isolated graph, not the
// app graph the MCP endpoints read).
import {
  translateLegacy,
  Supervisor,
  EventBridge,
  DomAdapter,
  renderProducingProcess,
  createLinkHub,
  type RenderOptions,
  type LegacyInitialData,
} from 'provident-ssr'
import { createIsolatedScope, type GraphScope } from 'provident-ssr/core/registry.js'
import type { SecuritySettings, RpcRequest, RpcReply, ServiceCapabilityAnswer, ServiceCapabilityRequest, ServicePolicyAnswer, ServicePolicyRequest, ServiceStatusRecord } from '../shared/types.js'
import type { BrokerEvent, BrokerRecord, JournalPage, JournalQuery } from '../shared/module-broker.js'
// G3 §1.3 item 4 — the NEW `SecurityWriteReceipt` type lives in
// `src/main/settings-surface/index.ts` and reaches the pane's bridge DECLARATION by
// IMPORT (type-only — erased at build; no runtime coupling to the main side).
// `tier4-arbitrary-storage.md` `§2.4` item 8 adds the tier-4 refusal's own type
// (`Tier4ClosedRefusal`) and the store's answer superset (`Tier4WriteAnswer`) to
// the SAME import: the two declaration sites widen in LOCKSTEP with `preload.ts`
// and `SecuritySettings` itself is untouched (§1.3 item 5).
import type { SecurityWriteReceipt, Tier4ClosedRefusal, Tier4WriteAnswer } from '../main/settings-surface/index.js'
import type { TabsRecordRow } from '../shared/types.js'
// THE VIEW RECORD'S SHAPES — TYPE-ONLY, on the `SecurityWriteReceipt` precedent above: erased at build, no runtime
// coupling to the main side, and no value of `view-record` reaches the renderer bundle from here.
import type { ViewPaneGeometry, ViewThemeRecord, ViewZone } from '../main/view-record/index.js'
// PAR-13 — the two closed state tokens, imported TYPE-ONLY from the gate module that owns them
// (the `SecurityWriteReceipt` precedent above: erased at build, no runtime coupling to main).
// L3 (secure-panels E-1) — the group roster's binding: `ToolGroup` WAS a type-only import from the gate's union and
// `S-10` retires that edge whole (`ToolGroup` is `string`). The foundation's ids and labels now arrive as ONE literal
// from `src/shared/types.ts` (`FOUNDATION_GROUPS`, projected as `TOOL_GROUP_IDS`), and the set itself is the declaration
// registry's — computed in the renderer realm and handed here, never built here (`ASM-DR-4`, `ASM-SP-1`).
import { FOUNDATION_GROUPS } from '../shared/types.js'
import type { DeclarationCarrier, DeclarationRegistry } from '../shared/registry/index.js'
import type { GraphContribution } from '../shared/module-contract.js'
import type { ExclusionState as EXCLUSION_STATE } from '../main/security.js'
// **THE SECURITY SHAPE'S TYPE — TYPE-ONLY**, on the `SecurityWriteReceipt` precedent above: the client that maintains the
// shape (`src/renderer/security-client.ts`, `D-106`) is a renderer module and this import is erased at build, so no value of
// the secure crossing reaches the renderer bundle from here.
import type { SecurityShape } from './security-client.js'
// **THE `data` ROUTES' ANSWER SHAPES — TYPE-ONLY**, on the `SecurityWriteReceipt` and `ViewPaneGeometry` precedent above:
// `D-112` answers five routes over the boot's one profile store and this half declares what they answer rather than a
// second spelling of it (D-53). Erased at build, so no value of the main process reaches this bundle through these names.
import type { DataDeleteAnswer, DataJournalAnswer, DataListAnswer, DataReadAnswer, DataRollbackAnswer, DataWriteAnswer } from '../main/data/index.js'
import type { KeyActAnswer } from '../shared/types.js'
import type { AgentTokenAnswer, AuthAgentTokenView, AuthAnswer, AuthProviderSecretState, AuthStatus } from '../shared/auth.js'
import type { RealmDataReply, RealmDataRequest, RealmImageAnswer, RealmOverlayPair, RealmTabsReply, RealmTabsRequest, RealmViewReply, RealmViewRequest } from '../shared/data-channels.js'

declare global {
  interface Window {
    provident?: {
      ready(): void
      onRequest(handler: (req: RpcRequest) => void): void
      sendReply(reply: RpcReply): void
      notify(payload: { uri: string }): void
      /** **THE SERVICE STATUS READ** (`D-599`, FR-25): a read-only bridge member; a future settings pane paints it. */
      services?: {
        status(): Promise<readonly ServiceStatusRecord[]>
        policy(request: ServicePolicyRequest): Promise<ServicePolicyAnswer>
        capability(request: ServiceCapabilityRequest): Promise<ServiceCapabilityAnswer>
      }
      security?: {
        // PAR-13 / §1.5 item 5 — this re-declaration MUST widen in LOCKSTEP with
        // `preload.ts` or the pane cannot read the member: both sites declare the
        // SAME `SecuritySettings & { exclusion }` superset (a half-widening FAILS), and
        // `tier4-arbitrary-storage.md` `§2.4` item 8 adds the ONE further additive member
        // `read` at BOTH sites together (the pane's refusal segment is sourced from it).
        get(): Promise<SecuritySettings & { exclusion: EXCLUSION_STATE; read: Tier4ClosedRefusal | null; pane: { open: boolean } }>
        // G3 §2.3 item 2 — the pane's declared `security.set` follows the same
        // superset as the preload's (the receipt's additive `write` member), with the holder's
        // type following the store's own declared answer superset (`Tier4WriteAnswer`).
        set(patch: { token?: string | null; groups?: string[]; disable?: string[]; allowGuest?: boolean; maxJournalLength?: number | null }): Promise<SecuritySettings & { write: Tier4WriteAnswer }>
        // §2.4 item 4 / PAR-10 — the exclusion transition's OWN member. The control's
        // body calls it and NEVER throws; a malformed request answers `applied: false`.
        setExclusion(state: EXCLUSION_STATE): Promise<{ applied: boolean; state: EXCLUSION_STATE; reason?: 'malformed-state' }>
        /** **THE SECURITY RECORD'S DELIVERY** (`D-106`; the rule `D-104` read as the architecture — *"the renderer does not
         *  ask state, it listens"*). The secure crossing has always bound `['operator-settings']` and the `mem`
         *  `['operator-exclusion']` pair and acted on them; until this pass NO delivery crossed to this realm, so the record
         *  was re-asked after every authored click. It carries NOTHING — no address, no value, exactly as `tabs.onChanged`,
         *  `view.onChanged` and `module.onChanged` carry nothing — and the returned function withdraws the registration.
         *  Declared here in LOCKSTEP with `src/main/preload.ts`'s `ProvidentBridge`: a half-declaration FAILS. */
        onChanged(handler: () => void): () => void
        /** **THE PANE'S OPEN STATE** (`D-123`; `D-82` clause 4). The app realm's overlay reports what its own mechanism did —
         *  one boolean, the predicate `startOverlayApplication` already computes — and the secure crossing's constraint is
         *  what refuses an open pane over open ports. It carries no reading back: the delivery that matters is
         *  `security.onChanged`'s, and the port is the exclusion delivery's consequence, never this member's. Declared here
         *  in LOCKSTEP with `src/main/preload.ts`'s `ProvidentBridge`: a half-declaration FAILS. */
        setPane(open: boolean): Promise<{ status: 'committed' } | { status: 'refused'; reason: string; message: string
          address: readonly (string | number)[] | null }>
      }
      // THE TAB RECORD'S CROSSING (D-63; `docs/L2/store-tabs-record/interface.md` §2): ONE member, FOUR routes.
      // This copy and `src/main/preload.ts`'s are the same text in both files — the lockstep rule the `store`
      // and `security` members already follow. `read` takes no argument, `commit` names its tab and never a
      // path, and `onChanged` delivers that the record moved and never its value.
      tabs?: {
        read(): Promise<
          | { status: 'committed'; order: readonly string[]; landing: string; rows: readonly TabsRecordRow[] }
          | { status: 'refused'; reason: string; message: string; address: readonly (string | number)[] | null }
        >
        commit(row: TabsRecordRow): Promise<{
          status: 'committed' | 'refused'
          reason?: string
          message?: string
          address?: readonly (string | number)[] | null
          repaired?: boolean
        }>
        remove(id: string): Promise<{
          status: 'committed' | 'refused'
          reason?: string
          message?: string
          address?: readonly (string | number)[] | null
          repaired?: boolean
        }>
        onChanged(handler: () => void): () => void
      },
      // THE VIEW RECORD'S CROSSING (D-87, D-91, D-97; `docs/L2/view-record/interface.md` §2): ONE member, SEVEN routes. This
      // copy and `src/main/preload.ts`'s are the same text in both files — the lockstep rule the `store`, `security` and
      // `tabs` members already follow, and the one a row reads back and compares rather than cites.
      view?: {
        read(): Promise<{ status: 'committed'; panes: readonly ViewPaneGeometry[]; zones: readonly ViewZone[]; theme: ViewThemeRecord; source: { panes: 'record' | 'default'; zones: 'record' | 'default'; theme: 'record' | 'default' } }>
        commitPane(id: string, geometry: unknown): Promise<{ status: 'committed' | 'refused'; reason?: string; message?: string; address?: readonly (string | number)[] | null }>
        commitZones(id: string, zone: unknown): Promise<{ status: 'committed' | 'refused'; reason?: string; message?: string; address?: readonly (string | number)[] | null }>
        commitTheme(token: string, attributeName: string): Promise<{ status: 'committed' | 'refused'; reason?: string; message?: string; address?: readonly (string | number)[] | null }>
        commitDrag(id: string, geometry: unknown): Promise<{ status: 'committed' | 'refused'; reason?: string; message?: string; address?: readonly (string | number)[] | null }>
        clearDrag(): Promise<{ status: 'committed' | 'refused'; reason?: string; message?: string; address?: readonly (string | number)[] | null }>
        onChanged(handler: () => void): () => void
      },
      /** **THE AUTH BRIDGE** (`D-567`/A2): declared here in LOCKSTEP with `src/main/preload.ts` — five invoke routes and
       *  the snapshot delivery. The renderer never receives a token or a hash; a malformed act answers a refusal value. */
      auth?: {
        status(): Promise<AuthStatus>
        loginLocal(username: string, password: string): Promise<AuthAnswer>
        loginOs(): Promise<AuthAnswer>
        loginProvider(providerId: string): Promise<AuthAnswer>
        setProviderSecret(providerId: string, secret: string): Promise<AuthAnswer>
        providerSecrets(): Promise<readonly AuthProviderSecretState[]>
        issueAgentToken(label?: string): Promise<AgentTokenAnswer>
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
      module?: {
        get(): Promise<{ corrupt: boolean; quarantined: string[]; loaded: string[]; modules: Array<{ name: string; version: string; capabilities?: unknown; disabled?: boolean; quarantined?: boolean }> }>
        setDisabled(name: string, disabled: boolean): Promise<{ corrupt: boolean; quarantined: string[]; loaded: string[]; modules: Array<{ name: string; version: string; capabilities?: unknown; disabled?: boolean; quarantined?: boolean }> }>
        /** **THE APP-STATE ROWS' DELIVERY** (`D-104`): the crossing's third address moved, so the realm re-reads. Declared
         *  here in LOCKSTEP with `src/main/preload.ts`'s `ProvidentBridge`, the rule the `security`, `tabs` and `view`
         *  members already follow — a half-declaration of one member FAILS. It carries nothing and withdraws by the
         *  returned function. */
        onChanged(handler: () => void): () => void
      }
      // THE `data` ROUTES' CROSSING (`D-112`; `docs/L2/central-data/interface.md` §5): ONE member, FIVE routes, NO
      // delivery. Each hands the caller's argument object to the boot's ONE profile store through the module's own adapter,
      // and answers §2's shape verbatim — `read`'s row/branch/absent, `write`'s and `delete`'s `cursor` + `repaired` +
      // `log`, `list`'s paths and `journal`'s window, each with the closed ledger's `refused` arm beside it. `onChanged` is
      // DELIBERATELY ABSENT (`D-107` reads the `data.*` clause-2 cell `N/A` because no consumer of a `data.*` change
      // exists, and a push here would be the first). This copy and `src/main/preload.ts`'s are the same text in both files —
      // the lockstep rule the `security`, `tabs`, `view` and `module` members already follow; the member is OPTIONAL here
      // and required there, which is that rule's own asymmetry and not a second declaration.
      /** **THE KEYBOARD'S LOCKSTEP HALF** (`D-432`): the preload's `key` member, declared here in the same text it declares
       *  `data` and `menu`. A half-declaration FAILS; the member is OPTIONAL here and required in `preload.ts`. */
      key?(chord: string): Promise<KeyActAnswer>,
      data?: {
        read(args: unknown): Promise<DataReadAnswer>
        write(args: unknown): Promise<DataWriteAnswer>
        delete(args: unknown): Promise<DataDeleteAnswer>
        list(args: unknown): Promise<DataListAnswer>
        journal(args: unknown): Promise<DataJournalAnswer>
        rollback(args: unknown): Promise<DataRollbackAnswer>
      },
      /** **THE REALM MEMBER'S LOCKSTEP HALF** (`D-355`, `D-357`): the image pair and the main→renderer data pair. It
       *  carries no change push and decides nothing; the renderer's realm surface answers the request. A
       *  half-declaration FAILS, exactly as the `security`, `tabs`, `view`, `module` and `data` pairs do. */
      realm?: {
        readImage(): Promise<string | null>
        saveImage(image: string): Promise<RealmImageAnswer>
        onDataRequest(handler: (request: RealmDataRequest) => void): () => void
        sendDataReply(reply: RealmDataReply): void
        setOverlay(pair: RealmOverlayPair): Promise<unknown>
        onViewRequest(handler: (request: RealmViewRequest) => void): () => void
        sendViewReply(reply: RealmViewReply): void
        notifyViewChanged(): void
        notifyArmed(): void
        notifyTabsChanged(): void
        onTabsRequest(handler: (request: RealmTabsRequest) => void): () => void
        sendTabsReply(reply: RealmTabsReply): void
      },
      // **THE MENUS ROUTE'S ONE MEMBER — THE TENTH — AND ITS LOCKSTEP HALF HERE** (`D-181`, `D-196`; the
      // `docs/L3/app-shell/signatures.md` §2(a) text verbatim): `main`'s ONE handler answers `{status:'admitted', role}` only
      // once the role's operation ran, or a refusal naming the role. It is the seat where the grant stops — the admitted set
      // lives in `main`, so a `disabled` mark on a pane item is a courtesy and this declaration carries no guard of its own.
      // The member is OPTIONAL here and required in `src/main/preload.ts`, which is the same asymmetry `data` carries.
      menu?(role: string): Promise<{ status: 'admitted'; role: string } | { status: 'refused'; role: string; reason: 'role-not-admitted' | 'role-unknown' | 'role-malformed'; message: string }>
      /** **THE CHANNEL'S ONE MEMBER — THE ELEVENTH, LOCKSTEP WITH `preload.ts`** (`S-12`, `D-307`): the realm's receipt of
       *  the channel's two kinds and the client act's request/answer. A half-declaration FAILS. */
      channel: {
        send(event: BrokerEvent): void
        onEvent(handler: (event: BrokerEvent) => void): () => void
        journal(query?: JournalQuery): Promise<JournalPage>
        observe(query: JournalQuery | undefined, handler: (record: BrokerRecord) => void,
          opts?: { intervalMs?: number; once?: boolean }): () => void
      }
    }
  }
}
/** ONE AUTHORED TOGGLE ROW'S DATUM (`S-10`, `ASM-SP-1`): the id the registry declares and the label its DECLARER wrote —
 *  the foundation's pair for a foundation group, the declaring module's `capabilities.groups[].label` for a module's. **A
 *  label is never derived from an id and never defaulted** (`C-9`). */
export interface GroupRow {
  readonly id: string
  readonly label: string
}

/** **THE ROSTER IS THE REGISTRY'S PROJECTION AND NOT A TABLE** (`S-10`, `ASM-SP-1`): `declaredGroups()` in the registry's
 *  order — foundation first, then the registration order — each id labelled by the declarer that owns it. **THE `carriers`
 *  ARE THE `LOADED` ROWS AND NEVER THE `LISTED` ONES** (`AN-33`, `PR-10`): this function READS the set and re-filters
 *  nothing, so a row for a disabled or recomputed-quarantined module's group cannot reach the envelope — the caller's
 *  registry and this list are one composition, or the roster outruns the gate.
 *
 *  **A DECLARED GROUP WITH NO LABEL IS A REFUSAL NAMING THE ID**, never a row painted `undefined` and never a silent skip
 *  (`D-105`): `reason: 'declaration-unlabelled'` is this consumer's own, because no admission is being made. */
export function groupRoster(
  registry: DeclarationRegistry,
  carriers: readonly DeclarationCarrier[],
): {
  readonly rows: readonly GroupRow[]
  readonly refused: readonly { readonly status: 'refused'; readonly reason: 'declaration-unlabelled'; readonly subject: string }[]
} {
  const foundation = new Map(FOUNDATION_GROUPS.map((group) => [group.id, group.label]))
  const rows: GroupRow[] = []
  const refused: { readonly status: 'refused'; readonly reason: 'declaration-unlabelled'; readonly subject: string }[] = []
  for (const entry of registry.groupEntries()) {
    const label = entry.source === 'foundation' ? foundation.get(entry.id) : labelOf(carriers, entry.origin, entry.id)
    if (typeof label !== 'string' || label.trim() === '') {
      refused.push({ status: 'refused', reason: 'declaration-unlabelled', subject: entry.id })
      continue
    }
    rows.push({ id: entry.id, label })
  }
  return { rows, refused }
}

/** The declaring module's own label, read off the carrier the registry composed (`C-9`): a group's meaning is its owner's
 *  and never the entry's, so the registry carries no label and this reads the one declaration that does. */
function labelOf(carriers: readonly DeclarationCarrier[], origin: string | undefined, id: string): string | undefined {
  if (origin === undefined) return undefined
  for (const carrier of carriers) {
    if (carrier.name !== origin) continue
    const groups = carrier.capabilities?.groups
    if (!Array.isArray(groups)) continue
    for (const group of groups) if (group.id === id) return group.label
  }
  return undefined
}

/** **THE FOUR IDS ARE `src/shared/placeholders.ts`'S FROM `D-363`** (`D-12b` closed): the foundation declares them once,
 *  `main`'s registry reads the same list, and this file re-exports it for the overlay's own surface. */
import { FOUNDATION_PLACEHOLDER_IDS } from '../shared/placeholders.js'
import { settingsRegionIdOf, settingsSectionIdOf, settingsStatusIdOf, type SettingsSection } from '../shared/settings-door.js'
export const PLACEHOLDER_IDS: readonly string[] = FOUNDATION_PLACEHOLDER_IDS

/** **A MODULE ACTION REACHABLE FROM A CONTRIBUTED CONTROL** (`D-505`): the same `{module,name,fn}` the main graph's action
 *  table publishes. The pane resolves a bodyless named handler against the CONTRIBUTING module's entry only, so a
 *  same-name action from another module is never reached; the action's own captured `ctx` is the module's. */
export interface SecurePanelsAction {
  readonly module: string
  readonly name: string
  readonly fn: (ctx: never, ...args: unknown[]) => unknown
}

/** U-ENGINE-PIN §2.4 (AMENDED — ruling 1 applied to the pane channel) — the
 *  managed channel's OWN call site for the same SHAPE-ONLY predicate as
 *  `Runtime.applyCommand` (`src/renderer/runtime.ts`, which cannot be imported
 *  here: the pane graph is deliberately isolated from the app runtime).
 *  Module-local, NOT exported and NOT on the class — no new public API, no new
 *  seam, and the shipped writes below are untouched (both are defined strings,
 *  so they pass). Returns `false` (⇒ that node's whole batch is SKIPPED, and
 *  its last-known state survives the render) for a NON-ARRAY batch, a
 *  non-object element or a missing/non-string `targetProp` — its ONLY reject
 *  class. It does not inspect `value`: an `undefined`/`null`/absent `value` on
 *  `props.<key>` / `props:<key>` / `css.<key>` / `css:<key>` is a legitimate
 *  attribute REMOVAL in the engine and is APPLIED (the shim completion makes it
 *  safe, §2.2.6). The predicate must differ from §2.3's in nothing but its
 *  container — and that class explicitly INCLUDES the non-array batch
 *  (§2.4b item 3, the `M9` requirement): the guard lives here, in the
 *  predicate, so BOTH call sites carry the same class — the public seam
 *  (outcome (i), `{status:'rejected', applied:false}`) and `syncConfig`'s own
 *  call site (skip-whole). Before it, `for (const m of mutation)` threw
 *  `TypeError: mutation is not iterable` where the contract promises a status.
 *  `Array.isArray` is used rather than any iterator-protocol duck-typing: it
 *  never reads `Symbol.iterator`, so a hostile Proxy cannot throw out of the
 *  seam. */
function paneMutationValid(mutation: unknown[]): boolean {
  if (!Array.isArray(mutation)) return false
  for (const m of mutation) {
    if (m === null || typeof m !== 'object') return false
    const target = (m as { targetProp?: unknown }).targetProp
    if (typeof target !== 'string') return false
  }
  return true
}

function randToken(len = 32): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let out = ''
  for (let i = 0; i < len; i += 1) out += chars[Math.floor(Math.random() * chars.length)]
  return out
}

// ---- handler bodies (function-STRING data). They reach the IPC bridge via
// `window.provident.security` — NEVER an MCP API. The SecurePanels host
// re-fetches + re-renders after the change over the main-process store.
const TOKEN_GEN_BODY = `function (ctx) {
  var s = window && window.provident && window.provident.security;
  if (!s) return;
  s.set({ token: String(Math.random().toString(36).slice(2, 34)) });
}`
const TOKEN_CLEAR_BODY = `function (ctx) {
  var s = window && window.provident && window.provident.security;
  if (!s) return;
  s.set({ token: null });
}`
// One shared toggle body; the group + the "is it currently on?" are read from
// the node's OWN props (`data-group` / `data-on`). Toggling flips the group.
const TOGGLE_BODY = `function (ctx) {
  var s = window && window.provident && window.provident.security;
  if (!s) return;
  var group = ctx.node.props && ctx.node.props['data-group'];
  if (!group) return;
  var on = ctx.node.props && ctx.node.props['data-on'] === 'true';
  if (on) s.set({ disable: [group] }); else s.set({ groups: [group] });
}`
// The maxJournalLength input handler: reads the numeric value from the input
// and persists it via the managed channel. Empty/null clears the setting.
const JOURNAL_LENGTH_BODY = `function (ctx) {
  var s = window && window.provident && window.provident.security;
  if (!s) return;
  var val = ctx.node && ctx.node.props && ctx.node.props['value'];
  var num = val ? parseInt(val, 10) : NaN;
  if (isNaN(num) || num <= 0) s.set({ maxJournalLength: null });
  else s.set({ maxJournalLength: num });
}`

/** **THE HISTORY VIEW'S READ, AND ITS UNDO** (`D-427`): the debug pane carries one list of the change window and two controls.
 *  **BOTH BODIES READ THE WINDOW FROM THE SURFACE ITSELF** — the undo names the window's newest cursor and never a remembered
 *  one, and after either act the list is re-read and applied through `ctx.clientAPI`, so the view is the window's own answer.
 *  The pane reaches `window.provident.data` exactly as its four landed siblings reach `window.provident.security`. */
const HISTORY_LIST_MAX = 8
const HISTORY_TEXT_OF = `function (entries) {
  if (!entries || !entries.length) return '(no committed changes this process)';
  return entries.slice().reverse().slice(0, ${String(HISTORY_LIST_MAX)}).map(function (e) {
    return e.cursor + ' · ' + e.kind + ' ' + JSON.stringify(e.path) + ' → ' + e.changedTo;
  }).join('\\n');
}`
const HISTORY_APPLY_OF = `function (ctx, text) {
  var all = ctx.tree.allNodes();
  var view = all.find(function (n) { return n && n.props && n.props.id === 'data-history-list'; });
  if (!view) return;
  try { ctx.clientAPI.apply(view.id, [{ targetProp: 'content', mode: 'replace', value: text }]); } catch (e) { void e; }
}`
const HISTORY_REFRESH_BODY = `function (ctx) {
  var d = window && window.provident && window.provident.data;
  if (!d) return;
  var textOf = ${HISTORY_TEXT_OF};
  var apply = ${HISTORY_APPLY_OF};
  d.journal({}).then(function (answer) {
    var entries = answer && answer.entries ? answer.entries : [];
    apply(ctx, textOf(entries));
  });
}`
const HISTORY_UNDO_BODY = `function (ctx) {
  var d = window && window.provident && window.provident.data;
  if (!d || typeof d.rollback !== 'function') return;
  var textOf = ${HISTORY_TEXT_OF};
  var apply = ${HISTORY_APPLY_OF};
  d.journal({}).then(function (answer) {
    var entries = answer && answer.entries ? answer.entries : [];
    if (!entries.length) return null;
    return d.rollback({ cursor: entries[entries.length - 1].cursor });
  }).then(function (rolled) {
    if (!rolled) return null;
    return d.journal({});
  }).then(function (answer) {
    if (!answer) return;
    apply(ctx, textOf(answer.entries || []));
  });
}`

/** **THE READ-ONLY REGISTER'S TWO ACTS** (`D-430`, `D-437`): the debug pane lists the profile's paths and reads ONE
 *  address, through the same `window.provident.data` the history view uses. **NOTHING HERE WRITES, DELETES OR UNDOES**:
 *  the register is a reading, and the one reversal is the history view's `rollback`. **THE PATH IS A JSON ARRAY** (the
 *  data surface's own `DataPath`), and a malformed one is a sentence in the panel, never a call. */
const REGISTER_APPLY_OF = `function (ctx, id, text) {
  var all = ctx.tree.allNodes();
  var view = all.find(function (n) { return n && n.props && n.props.id === id; });
  if (!view) return;
  try { ctx.clientAPI.apply(view.id, [{ targetProp: 'content', mode: 'replace', value: text }]); } catch (e) { void e; }
}`
const REGISTER_REFRESH_BODY = `function (ctx) {
  var d = window && window.provident && window.provident.data;
  if (!d) return;
  var apply = ${REGISTER_APPLY_OF};
  d.list({}).then(function (answer) {
    var paths = answer && answer.paths ? answer.paths : [];
    apply(ctx, 'data-register-list', paths.length ? paths.map(function (path) { return JSON.stringify(path); }).join('\\n') : '(the profile holds no row)');
  });
}`
const REGISTER_READ_BODY = `function (ctx) {
  var d = window && window.provident && window.provident.data;
  if (!d) return;
  var apply = ${REGISTER_APPLY_OF};
  var all = ctx.tree.allNodes();
  var input = all.find(function (n) { return n && n.props && n.props.id === 'data-register-path'; });
  var raw = input && input.props ? String(input.props['value'] == null ? '' : input.props['value']) : '';
  // **THE LIST IS THE SECOND SOURCE OF THE PATH** (D-437): an empty field reads the FIRST listed address, so the common
  // drill-down costs no typing; a typed JSON array still wins when the field carries one.
  if (raw === '') {
    var list = all.find(function (n) { return n && n.props && n.props.id === 'data-register-list'; });
    raw = list && typeof list.content === 'string' ? String(list.content).split('\\n')[0] : '';
  }
  var path;
  try { path = JSON.parse(raw); } catch (e) { apply(ctx, 'data-register-value', 'a path is a JSON array, e.g. ["tabs"]'); return; }
  if (!Array.isArray(path)) { apply(ctx, 'data-register-value', 'a path is a JSON array, e.g. ["tabs"]'); return; }
  d.read({ path: path }).then(function (answer) {
    apply(ctx, 'data-register-value', JSON.stringify(answer, null, 2));
  });
}`

// §2.4 item 2 / PAR-10 — THE EXCLUSION TOGGLE'S HANDLER BODY, in the SAME function-STRING form
// as its four landed siblings above and with the SAME `!s` early-return guard: the bridge absent
// ⇒ an early return, never a throw. It is STATELESS: the CURRENT state is read from the node's
// OWN props (`data-state`, refreshed by `syncConfig` exactly as the group toggles' `data-on` is),
// so the control is a pure flip and holds no state of its own.
const EXCLUSION_TOGGLE_BODY = `function (ctx) {
  var s = window && window.provident && window.provident.security;
  if (!s) return;
  var state = ctx.node.props && ctx.node.props['data-state'];
  if (state !== 'mcp-enabled' && state !== 'mcp-disabled') return;
  if (state === 'mcp-disabled') s.setExclusion('mcp-enabled'); else s.setExclusion('mcp-disabled');
}`

/** The pane-graph envelope: the Security Settings pane + the Debug pane,
 *  authored as provident data. The group toggles are one node per group; their
 *  `data-on`/`data-group` props are refreshed by syncConfig on each refresh. */
/** **A MODULE'S NODES ENTER THIS ENVELOPE UNDER A PINNED PLACEHOLDER AND NOWHERE ELSE** (`S-21`, `C-8`,
 *  `docs/L3/secure-panels/placeholder-contribution.md` §2): a contribution's `parent` must be one of `PLACEHOLDER_IDS` and
 *  its nodes are APPENDED as that node's children — the id's own `content`, `props` and `css` are the pane's paint's and
 *  are never rewritten (`ASM-PC-3`, `D-129`). **THE MERGE RUNS BEFORE `translateLegacy`**, so the nodes are in the document
 *  the supervisor registers; a contribution naming any other parent is a NAMED SKIP and adds nothing (`D-105`). */
function appendContribution(node: Record<string, unknown> | null, parentId: string, nodes: readonly unknown[]): boolean {
  if (node === null) return false
  const props = node['props'] as { id?: unknown } | undefined
  const css = node['css'] as { id?: unknown } | undefined
  const id = typeof css?.id === 'string' ? css.id : props?.id
  if (id === parentId) {
    const held = node['children']
    const children = Array.isArray(held) ? held : []
    node['children'] = [...children, ...nodes]
    return true
  }
  const children = node['children']
  if (!Array.isArray(children)) return false
  for (const child of children) {
    if (child !== null && typeof child === 'object' && appendContribution(child as Record<string, unknown>, parentId, nodes)) return true
  }
  return false
}

/** The envelope's authored roots, as the walker's entry points (the template's root and every content payload's). */
function envelopeRootsOf(envelope: LegacyInitialData): Record<string, unknown>[] {
  const roots: Record<string, unknown>[] = []
  const template = envelope.template as { root?: unknown } | undefined
  if (template?.root !== null && template?.root !== undefined && typeof template.root === 'object') roots.push(template.root as Record<string, unknown>)
  for (const payload of (envelope.content ?? []) as readonly { readonly content?: readonly unknown[] }[]) {
    for (const root of payload.content ?? []) if (root !== null && typeof root === 'object') roots.push(root as Record<string, unknown>)
  }
  return roots
}

/** Every authored id in a contribution, top-level and nested — the ownership map's key set (`D-505`). */
function authoredIdsIn(nodes: readonly Readonly<Record<string, unknown>>[]): string[] {
  const ids: string[] = []
  const walk = (list: readonly Readonly<Record<string, unknown>>[]): void => {
    for (const node of list) {
      const cssId = (node['css'] as { readonly id?: unknown } | undefined)?.id
      const propsId = (node['props'] as Readonly<Record<string, unknown>> | undefined)?.['id']
      if (typeof cssId === 'string' && cssId !== '') ids.push(cssId)
      else if (typeof propsId === 'string' && propsId !== '') ids.push(propsId)
      const children = node['children']
      if (Array.isArray(children)) walk(children as readonly Readonly<Record<string, unknown>>[])
    }
  }
  walk(nodes)
  return ids
}

/** **THE MERGE, ONCE FOR BOTH INSTANTS** (`S-21` §2–§3): the constructor's boot set and the post-boot fill go through the
 *  same walk, so a contribution is merged by one rule and a skip is named by one rule. Answers what landed and what did not
 *  — both BY NAME (`D-105`). */
function mergeIntoEnvelope(
  envelope: LegacyInitialData,
  contributions: readonly GraphContribution[],
  pinned: readonly string[] = PLACEHOLDER_IDS,
): { readonly seated: readonly string[]; readonly skipped: readonly string[] } {
  const seated: string[] = []
  const skipped: string[] = []
  for (const contribution of contributions) {
    if (!pinned.includes(contribution.parent)) {
      skipped.push(contribution.parent)
      continue
    }
    const landed = envelopeRootsOf(envelope).some((root) => appendContribution(root, contribution.parent, contribution.nodes))
    if (landed) seated.push(contribution.parent)
    else skipped.push(contribution.parent)
  }
  return { seated, skipped }
}

function paneEnvelope(roster: readonly GroupRow[], sections: readonly SettingsSection[] = []): LegacyInitialData {
  const toggles = roster.map((row) => ({
    type: 'label',
    props: { id: `toggle:${row.id}`, 'data-group': row.id, 'data-on': 'false' },
    css: { classes: ['group-row'] },
    content: row.label,
    handlers: [{ name: `toggle-${row.id}`, event: 'click', body: TOGGLE_BODY }],
  }))
  return {
    template: {
      root: {
        type: 'div',
        props: { id: 'secure-panes' },
        children: [
          // ---- Security Settings pane -----------------------------------
          {
            type: 'section',
            props: { id: 'settings-pane' },
            css: { classes: ['card'] },
            children: [
              { type: 'h2', content: 'Security & agent permissions' },
              { type: 'p', css: { classes: ['hint'] }, content: 'Manual-UI only — never exposed over MCP (an agent cannot grant itself capabilities).' },
              { type: 'div', props: { id: 'security-status' }, content: 'loading…' },
              {
                type: 'div',
                props: { id: 'security-token' },
                children: [
                  { type: 'label', content: 'Loopback token' },
                  {
                    type: 'div',
                    css: { classes: ['token-row'] },
                    children: [
                      { type: 'input', props: { id: 'token-input', placeholder: '(none)', readonly: true } },
                      { type: 'button', props: { id: 'token-clear' }, css: { classes: ['btn'] }, content: 'Clear', handlers: [{ name: 'token-clear', event: 'click', body: TOKEN_CLEAR_BODY }] },
                      { type: 'button', props: { id: 'token-gen' }, css: { classes: ['btn'] }, content: 'Regenerate', handlers: [{ name: 'token-gen', event: 'click', body: TOKEN_GEN_BODY }] },
                    ],
                  },
                ],
              },
              { type: 'div', props: { id: 'group-toggles' }, children: toggles },
              // **THE MODULE SECTIONS, FRAMED BY THE HOST AND FILLED BY THEIR OWNERS** (`C-21`, `D-408`): one group per
              // declaration — a heading the module authored and ONE pinned region the module's own nodes fill through the
              // placeholder path. **THE `group-row` CLASS IS THE EXISTING STYLING HOOK** (`journal-length`'s precedent): no
              // new class, no new sheet rule and no new structural pattern, and the region's id is the declared section's
              // one spelling (`settingsRegionIdOf`).
              ...sections.map((section) => ({
                type: 'div',
                props: { id: settingsSectionIdOf(section.module, section.setting.id) },
                css: { classes: ['group-row'] },
                children: [
                  { type: 'label', content: section.setting.label },
                  { type: 'div', props: { id: settingsRegionIdOf(section.module, section.setting.id) } },
                  // **THE HOST'S REFUSAL LINE** (`D-505`): beside the module's region, never inside it. A module action's
                  // refusal/throw is written here; a success clears it. The module's own status node, if it has one, is
                  // still the module's to paint.
                  { type: 'div', props: { id: settingsStatusIdOf(section.module, section.setting.id) }, css: { classes: ['hint'] }, content: '' },
                ],
              })),
              // §2.4 item 2 — THE ONE NEW CONTROL, authored as provident data inside the landed
              // `settings-pane` section in EXACTLY the landed `journal-length` row's shape (the
              // same `group-row` class + `token-row` inner div + `<button>` + handler), so the
              // addition introduces no new class, no new CSS and no new structural pattern. It
              // adds NO pane, no group row, no new pane id namespace and no new DOM.
              {
                type: 'div',
                props: { id: 'exclusion-control' },
                css: { classes: ['group-row'] },
                children: [
                  { type: 'label', content: 'MCP / secure-tier exclusion (mutually exclusive)' },
                  {
                    type: 'div',
                    css: { classes: ['token-row'] },
                    children: [
                      {
                        type: 'button',
                        // ⟶ **THE AUTHORED STATE LITERAL IS REMOVED (`2026-10-11`; GATE-6's `F-1`,
                        // `HIGH`; `§2.6` item 3's `D-vi`, `§2.6` item 1(b), `§3.2` `FS-T4-13` + its
                        // dated note).** The as-filed node declared
                        // `props: { id: 'exclusion-toggle', 'data-state': 'mcp-enabled' }` and the
                        // `null` arm of `syncConfig` cleared only the AFFORDANCE WORD, so the node
                        // itself carried a STATE WORD the carrier had never supplied — at first paint
                        // and on a bridge rejection alike, and in the MCP-DISABLED document it is the
                        // **INVERSE** of the carried state (measured live: `2.4` ms / `2.6` ms).
                        // `D-vi`'s own words — *"writes NO `data-state` PROP"* — bind the PROP, so the
                        // node DECLARES none and the ONE writer of this prop is the `syncConfig`
                        // settled arm below, which writes it FROM THE CARRIER. NO explicit
                        // clear/`removeAttribute` arm is added in the `null` arm (the second admissible
                        // shape): with the literal gone there is nothing to clear, and a nullish-value
                        // mutation would ride the SAME batch as the affordance clear, where an engine
                        // refusal would take the (landed, green) affordance clear down with it. The
                        // settled arm is UNCHANGED and still writes BOTH cells from the carrier.
                        props: { id: 'exclusion-toggle' },
                        css: { classes: ['btn'] },
                        content: 'Disable MCP',
                        handlers: [{ name: 'exclusion-toggle', event: 'click', body: EXCLUSION_TOGGLE_BODY }],
                      },
                    ],
                  },
                ],
              },
              {
                type: 'div',
                props: { id: 'journal-length' },
                css: { classes: ['group-row'] },
                children: [
                  { type: 'label', content: 'Max journal entries' },
                  {
                    type: 'div',
                    css: { classes: ['token-row'] },
                    children: [
                      { type: 'input', props: { id: 'journal-length-input', placeholder: '(never condense)', type: 'number', min: '1' } },
                      { type: 'button', props: { id: 'journal-length-apply' }, css: { classes: ['btn'] }, content: 'Apply', handlers: [{ name: 'journal-length-apply', event: 'click', body: JOURNAL_LENGTH_BODY }] },
                    ],
                  },
                ],
              },
            ],
          },
          // ---- Debug / agent-visibility pane -----------------------------
          {
            type: 'section',
            props: { id: 'debug-pane' },
            css: { classes: ['card'] },
            children: [
              { type: 'h2', content: 'Debug / agent visibility' },
              { type: 'div', props: { id: 'status' }, content: 'booting…' },
              // **THE CHANGE WINDOW AND ITS UNDO** (`D-427`): the profile register's committed changes, newest first, and the
              // one act that reverses the newest. The nodes are authored provident data in the landed `group-row`/`token-row`
              // shapes, so the view adds no class, no sheet rule and no DOM outside this envelope.
              {
                type: 'div',
                props: { id: 'data-history' },
                css: { classes: ['group-row'] },
                children: [
                  { type: 'label', content: 'Data register — committed changes in this process (newest first)' },
                  { type: 'div', props: { id: 'data-history-list' }, css: { classes: ['hint'] }, content: '(no reading yet)' },
                  {
                    type: 'div',
                    css: { classes: ['token-row'] },
                    children: [
                      { type: 'button', props: { id: 'history-undo' }, css: { classes: ['btn'] }, content: 'Undo last change', handlers: [{ name: 'history-undo', event: 'click', body: HISTORY_UNDO_BODY }] },
                      { type: 'button', props: { id: 'history-refresh' }, css: { classes: ['btn'] }, content: 'Refresh', handlers: [{ name: 'history-refresh', event: 'click', body: HISTORY_REFRESH_BODY }] },
                    ],
                  },
                ],
              },
              // **THE READ-ONLY REGISTER** (`D-430`, `D-437`): the profile's paths and one address's reading, in the landed
              // `group-row`/`token-row` shapes. The controls are the two `data.*` reads; no write, no delete, no undo.
              {
                type: 'div',
                props: { id: 'data-register' },
                css: { classes: ['group-row'] },
                children: [
                  { type: 'label', content: 'Data register — read-only (the profile\'s paths)' },
                  { type: 'div', props: { id: 'data-register-list' }, css: { classes: ['hint'] }, content: '(no reading yet)' },
                  {
                    type: 'div',
                    css: { classes: ['token-row'] },
                    children: [
                      { type: 'input', props: { id: 'data-register-path', placeholder: '[\\"tabs\\"]' } },
                      { type: 'button', props: { id: 'data-register-read' }, css: { classes: ['btn'] }, content: 'Read', handlers: [{ name: 'data-register-read', event: 'click', body: REGISTER_READ_BODY }] },
                      { type: 'button', props: { id: 'data-register-refresh' }, css: { classes: ['btn'] }, content: 'Refresh', handlers: [{ name: 'data-register-refresh', event: 'click', body: REGISTER_REFRESH_BODY }] },
                    ],
                  },
                  { type: 'div', props: { id: 'data-register-value' }, css: { classes: ['hint'] }, content: '(no reading yet)' },
                ],
              },
            ],
          },
          // ---- Module management pane (U8) --------------------------------
          {
            type: 'section',
            props: { id: 'module-pane' },
            css: { classes: ['card'] },
            children: [
              { type: 'h2', content: 'Modules / extensions' },
              { type: 'p', css: { classes: ['hint'] }, content: 'Manual-UI only — installed modules + versions + quarantine status.' },
              { type: 'div', props: { id: 'module-status' }, content: 'loading…' },
              { type: 'div', props: { id: 'module-list' }, content: '' },
            ],
          },
        ],
      },
    },
    content: [],
    clientConfig: { runInstantiation: true, runRendering: true },
  }
}

const PREVIEW_MAX = 120

/** The isolated pane-graph owner. Renders the Security + Debug panes through
 *  its OWN GraphScope (isolated from the app graph), driven by the IPC bridge.
 *  Never an MCP surface — the MCP endpoints read the APP Runtime, which does
 *  not include this graph. */
export class SecurePanels {
  private scope: GraphScope
  /** Assigned by `standDocument`, which every instant (constructor, fill, roster) calls before rendering — never by a
   *  second copy of the composition. */
  private supervisor!: Supervisor
  private adapter: DomAdapter
  private readonly mount: HTMLElement
  private root!: unknown
  private nodes!: unknown[]
  private prevMap: Map<string, unknown> | null = null
  // PAR-13 — the pane's own snapshot holder follows the WIDENED declared return of the
  // manual-UI read (the `SecuritySettings & { exclusion }` superset, `§2.4` item 8's additive
  // `read` included). `SecuritySettings` itself is unmoved; this is the renderer's local reading
  // of the same additive members. `read: null` is the declared INITIAL reading — "the last
  // observed read was performed" (`§2.6` item 3: the refusal segment is rendered IFF `read` is
  // non-null, so an un-refreshed pane fabricates no refusal).
  //
  // ⟶ AMENDED `2026-10-11` (GATE 4's REPAIR CONTRACT, **`D-vi`**; `§3c`'s `S2-ADV-01`, `HIGH`,
  // `HOST-FIX`; `§2.6` item 3's dated note / `§3.2` `FS-T4-13`): **THE PANE FABRICATES NOTHING.**
  // **`cfg.exclusion` IS NULLABLE, and `null` is the declared INITIAL *"no reading yet"* state**
  // — the as-filed field initializer's `exclusion:'mcp-enabled'` is SUPERSEDED IN EFFECT as a
  // PAINT SOURCE (a state member is carried only when the CARRIER supplied one), so a never-
  // answered pane — the first paint, and a bridge rejection — paints NO `· MCP:` word, writes NO
  // `data-state` prop and words NO affordance. `read` counts `undefined` as `null` (a missing
  // member is not a refusal), and a PREVIOUSLY CARRIER-SUPPLIED value is retained across a later
  // bridge error (that is the declared reading of item 3's "absent means the last observed read
  // was performed": no reading was TAKEN this turn, never that the state flipped). BOTH additive
  // members are therefore `null`-OR-`undefined` before the first carrier answer, and NEITHER arm
  // below is painted from that absence.
  //
  // ⟶ AND FROM `D-106` **THIS BINDING IS WRITTEN BY A DELIVERY'S TURN AND BY NOTHING ELSE**: the read that filled it stood in
  // `refresh()` and was made at request time from the boot, from every authored click and from the `dispatch()` seam. It is
  // DELETED. `applySecurity(shape)` writes it from the realm's one subscription's shape and from that shape's ONE stated
  // boot fill, so the pane asks the record nothing; `refresh()` paints what the last delivery left, exactly as it paints the
  // app-state lines `applyAppState` hands it.
  private cfg: Omit<SecuritySettings, 'enabled'> & {
    /** **`null` IS "NO READING YET" AND IT IS NOT AN EMPTY SET** (`D-129`, `D-126`'s finding `F4`). This member began at the
     *  crossing's own first-run pair — `['read', 'dispatch']` — so the pane's FIRST PAINT, made at boot before any delivery
     *  exists, asserted a GATE CONFIGURATION the store had never stated, and six authored toggles painted `☐` over it; on a
     *  realm with no bridge that fabrication was permanent. **THE STORE ALREADY ENFORCES THE SHAPE, WHICH IS THE WHOLE
     *  ARGUMENT**: `recordMustStand` (`src/main/operator-settings/index.ts`) writes `toStored(importOnce() ?? FIRST_RUN)` at
     *  the record address, so the group set exists from creation and a delivery follows — **a local default is therefore a
     *  SECOND AUTHORITY for a shape a constraint/repair already guarantees**, which is what this member was. **AND THE
     *  MEMBER NOW MATCHES ITS OWN QUOTED RULE** (the note at `refresh`, which always said the initial words are "the PANE's
     *  own no-reading state, exactly as `cfg.exclusion`'s `null` is"): with `null` the status line says
     *  `enabled: (no reading)` and NO toggle is painted at all, so the pane's authored `data-on="false"` and its plain label
     *  stand as the envelope's words rather than as the pane's claim. */
    enabled: readonly string[] | null
    exclusion?: EXCLUSION_STATE | null
    read: Tier4ClosedRefusal | null | undefined
  } = { token: null, enabled: null, allowGuest: false, read: null }
  private debugValue = 'booting…'

  /** **THE CHANGE WINDOW'S LAST READING** (`D-427`): a list the renderer fills at boot and every call re-reads; the view paints
   *  it through the debug pane's own node and asks nothing at request time (`D-104`'s rule). */
  private historyText = '(no reading yet)'

  /** **THE REGISTER'S LAST READING** (`D-430`, `D-437`): the profile's paths, painted through the debug pane's own node. */
  private registerText = '(no reading yet)'
  /** The first listed path, painted into the field so the Read has a target before anyone types. */
  private registerFirst = ''
  /** **THE TWO APP-STATE LINES, AND THEY ARE FILLED BY A DELIVERY AND NEVER BY A READ OF THIS PANE** (`D-104`; the user's
   *  rule, *"the renderer does not ask state, it listens"*). Until this pass `refresh()` read them out of
   *  `window.provident.module.get()` on every boot, every authored click and every `dispatch()` seam — an on-demand ask at
   *  request time, which is the class the rule condemns. They are written by `applyAppState` now, which the app's ONE
   *  app-state subscription and its ONE stated boot fill call, and `refresh()` reads no module at all. The initial words are
   *  the PANE's own no-reading state, exactly as `cfg.exclusion`'s `null` is: nothing is fabricated about a store the pane
   *  has not heard from. */
  private moduleStatus = 'loading…'
  private moduleListText = ''
  /** G3 §2.5 (gate-4 finding 2, 2026-10-03) — the pane journal's declared cap:
   *  the tier-4 `maxJournalLength` value passed at construction (IDENTITY with
   *  the operator's setting; `undefined` = never condense). The engine receives
   *  it too (`new Supervisor({…, maxJournalLength})` below) so its deferred
   *  condense triggers, but the CAP IS ENFORCED HERE over the raw journal
   *  entries (`applyJournalCap()`) — the engine's own round-trip condense is
   *  defeated on this pane (§2.5 items 1/2/4's measured evidence). */
  private readonly maxJournalLength: number | undefined

  /** **THE ROSTER THIS PANE AUTHORED ITS TOGGLE ROWS FROM** (`S-10`, `ASM-SP-1`): the registry's declared groups with their
   *  declarers' labels, computed ONCE in the constructor. `syncConfig`'s `toggle:` arm finds an id HERE and nowhere else, so
   *  a row the envelope never authored refreshes nothing. **EMPTY IS A STATE AND NOT A DEFAULT**: an absent registry authors
   *  no toggle row at all, exactly as `cfg.enabled === null` paints none (`D-129`) — the pane says NOTHING about a group set
   *  it has not been handed (`ASM-1`'s posture). */
  /** **THE ROSTER'S SECOND INSTANT OWNS THIS FIELD** (`D-402`): a module installed after the boot declares groups the
   *  constructor never saw, so the set is RE-READ by `recomposeRoster` rather than frozen at construction. */
  private roster: readonly GroupRow[]
  /** **THE SETTINGS SECTIONS THE PANE FRAMES** (`C-21`, `D-408`): the census's declarations at the same instants, re-read by
   *  `recomposeSettings`; each contributes one frame and one PINNED region to the pane's document. */
  private settings: readonly SettingsSection[] = []
  /** **THE PINNED SET IS THE FOUNDATION'S FOUR PLUS THE DECLARED REGIONS** (`D-408`): a fill lands under one of these and
   *  nowhere else, and the set is recomputed from the sections at every composition. */
  private pinned: readonly string[] = PLACEHOLDER_IDS

  /** **THE CONTRIBUTION SET THIS PANE HAS MERGED** (`S-21` §3): the boot set plus every post-boot fill, so a second fill
   *  re-merges the whole set rather than a delta (`D-129`: one authority over the document). */
  private contributions: readonly GraphContribution[] = []
  /** **THE MODULE ACTION TABLE** (`D-505`): a live reader, never a frozen boot array — a module that installs after the
   *  pane is constructed has its action table ready by the time its fill arrives. */
  private readonly actionsOf: () => readonly SecurePanelsAction[]

  /** Test/visibility accessor — the current Debug pane text (census + SSR
   *  preview). */
  debugText(): string {
    return this.debugValue
  }

  constructor(
    mount: HTMLElement,
    opts?: {
      maxJournalLength?: number
      /** **THE COMPOSED GROUP SET AND ITS LABELS** (`S-10`, `ASM-SP-1`): the registry the CALLER constructed in this realm
       *  (never one built here, `ASM-DR-4`) and the carriers it composed. Absent authors NO toggle row — a roster is a
       *  reading, never a default (`D-129`). */
      registry?: DeclarationRegistry
      carriers?: readonly DeclarationCarrier[]
      /** **THE OVERLAY'S CONTRIBUTIONS** (`S-21`, `C-8`): graph data whose `parent` is one of `PLACEHOLDER_IDS`, merged into
       *  the authored envelope BEFORE its translation. Absent composes the envelope alone — a realm that has heard of no
       *  fill paints none (`ASM-SP-1`'s posture, one member over). */
      contributions?: readonly GraphContribution[]
      /** **THE SETTINGS SECTIONS THE CENSUS DECLARES** (`C-21`, `D-408`): the pane frames one per entry and pins its region;
       *  absent authors none, and a realm that has heard of no declaration paints no module section. */
      settings?: readonly SettingsSection[]
      /** **THE MODULE ACTION TABLE, READ LIVE** (`D-505`): a contributed control's bodyless named handler is resolved
       *  against the CONTRIBUTING section module's entry here. Absent is a pane of host controls only (the prior shape). */
      actions?: () => readonly SecurePanelsAction[]
    },
  ) {
    this.mount = mount
    this.maxJournalLength = opts?.maxJournalLength
    const roster = opts?.registry === undefined ? { rows: [], refused: [] } : groupRoster(opts.registry, opts.carriers ?? [])
    this.roster = roster.rows
    // **A REFUSAL IS NAMED AND NEVER PAINTED** (`D-105`): a declared group whose declarer states no label has no row, and
    // the caller's own boot list is where the name belongs — this pane is a surface and not a logger.
    for (const refusal of roster.refused) {
      console.warn(`[provident-renderer] group roster: '${refusal.subject}' refused — ${refusal.reason}`)
    }
    this.settings = opts?.settings ?? []
    this.actionsOf = opts?.actions ?? ((): readonly SecurePanelsAction[] => [])
    this.pinned = [...PLACEHOLDER_IDS, ...this.settings.map((section) => settingsRegionIdOf(section.module, section.setting.id))]
    this.scope = createIsolatedScope()
    // **THE PLACEHOLDER FILL, BEFORE THE TRANSLATION** (`S-21` §2, `ASM-PC-1`): a contribution lands under a PINNED id and
    // nowhere else; one that names another parent — a pane id, an id no authored node carries — adds nothing and is NAMED
    // (`D-105`). **A FILL ADDS CHILDREN AND REDEFINES NOTHING** (`ASM-PC-3`): the id's own `content`/`props`/`css` stay the
    // pane's paint's, and the walker appends only under `children`.
    this.contributions = opts?.contributions ?? []
    const merged = this.standDocument()
    for (const parent of merged.skipped) {
      console.warn(`[provident-renderer] placeholder: '${parent}' is not a pinned placeholder, or names no authored node — the fill was skipped`)
    }
    this.adapter = new DomAdapter(mount, { onEvent: this.handleDomEvent })
    this.installModuleActions()
  }

  /** THE DECLARED TEST SEAM (G3 §2.5 item 4 — the plan's `D-8` carry: "the seam
   *  is the unit's to declare"): a read-only accessor over the pane supervisor's
   *  journal depth (the engine's read-only `undoDepth` accessor, `J1`'s FIXED
   *  surface at provident-ssr@^0.5.1). TEST-ONLY, with the production-negative
   *  row of `R C-8`'s seam discipline — no production code path calls it; it is
   *  NOT exposed on the bridge, NOT an MCP surface and NOT a pane node handler,
   *  and the pane graph it reads is the isolated scope the MCP endpoints cannot
   *  reach (§2.5 item 4). */
  journalDepth(): number {
    return this.supervisor.undoDepth
  }

  /** **ONE DISPATCH'S SETTLE** (`D-505`): run the handlers, await every thenable a module action returned, then flush and
   *  repaint. The host controls' bodies are synchronous; a module's action may be async, and a rejection is already shown on
   *  the section's line by `actionBody` before `allSettled` contains it. */
  private async settleDispatch(nodeId: string, eventName: string, ...args: unknown[]): Promise<void> {
    const results = this.supervisor.dispatchEvent(nodeId, eventName, ...args)
    const pending = (Array.isArray(results) ? results : []).filter(
      (entry): entry is Promise<unknown> => entry !== null && typeof entry === 'object' && typeof (entry as { readonly then?: unknown }).then === 'function',
    )
    if (pending.length > 0) await Promise.allSettled(pending)
    await this.supervisor.flush()
    this.render()
    this.refresh()
  }

  /** Wire a real DOM interaction on a pane control to the pane graph's
   *  synthetic dispatch (mirrors the app Runtime's onEvent path). */
  private handleDomEvent = (wire: string, domEvent: Event): void => {
    const node = this.supervisor.getNode(wire)
    if (!node) return
    const eventName = domEvent?.type ?? String(domEvent ?? '')
    const extra = domEvent?.target && 'value' in domEvent.target
      ? [String((domEvent.target as HTMLInputElement).value)]
      : []
    void this.settleDispatch(node.id, eventName, ...extra).catch((error) => {
      console.warn(`[provident-renderer] pane dispatch: ${error instanceof Error ? error.message : String(error)}`)
    })
  }

  /** **ONE COMPOSITION OF THE PANE'S DOCUMENT, FOR THREE INSTANTS** — the constructor's boot set, `fillPlaceholders`' second
   *  instant and `recomposeRoster`'s (`D-402`). Before this it stood twice (constructor and fill), and the roster's instant
   *  would have been a third copy of the same eight lines; one composition is what makes "the same walk at every instant"
   *  a property rather than a promise (`D-129`: one authority over the document). **THE SUPERVISOR IS REPLACED**, so the
   *  journal resets — the cost `fillPlaceholders` has always stated and this one inherits. */
  private standDocument(): { readonly seated: readonly string[]; readonly skipped: readonly string[] } {
    const envelope = paneEnvelope(this.roster, this.settings)
    const merged = mergeIntoEnvelope(envelope, this.contributions, this.pinned)
    const hub = createLinkHub()
    const t = translateLegacy(envelope, { hub, graphScope: this.scope })
    // RH-3 half (a) (G3 §2.5 items 1/2 — the pane-cap IDENTITY): the pane
    // Supervisor is built WITH `maxJournalLength` — the tier-4 operator's
    // setting, read ONCE at boot and passed in from the SAME snapshot the app
    // Runtime consumed (never re-read after boot; `undefined` = never condense).
    // There is NO independent pane-cap constant — a second knob would be a
    // second journal authority with no owner.
    this.supervisor = new Supervisor({ events: new EventBridge(), graphScope: this.scope, maxJournalLength: this.maxJournalLength })
    for (const n of t.nodes as unknown[]) this.supervisor.registerNode(n as never)
    this.root = t.root
    this.nodes = t.nodes as unknown[]
    return merged
  }

  /** **THE CONTRIBUTED CONTROL'S NAMED HANDLER** (`D-505`): a bodyless handler on a node the section's module filled is
   *  resolved against THAT module's action entry and installed as a live body. The host's own controls carry bodies and are
   *  never touched; a name no action publishes stays bodyless and inert; a same-name action from another module is not
   *  reachable. The action's own captured `ctx` is the module's, so its store write is the module's own. */
  private installModuleActions(): number {
    const actions = this.actionsOf()
    if (actions.length === 0) return 0
    const byModule = new Map<string, Map<string, SecurePanelsAction['fn']>>()
    for (const action of actions) {
      const held = byModule.get(action.module) ?? new Map<string, SecurePanelsAction['fn']>()
      held.set(action.name, action.fn)
      byModule.set(action.module, held)
    }
    const ownerByNode = new Map<string, { readonly module: string; readonly statusId: string | null }>()
    for (const contribution of this.contributions) {
      const section = this.settings.find((entry) => settingsRegionIdOf(entry.module, entry.setting.id) === contribution.parent)
      if (section === undefined) continue
      const owner = { module: section.module, statusId: settingsStatusIdOf(section.module, section.setting.id) }
      for (const id of authoredIdsIn(contribution.nodes)) if (!ownerByNode.has(id)) ownerByNode.set(id, owner)
    }
    let installed = 0
    for (const node of this.supervisor.allNodes()) {
      const held = node as unknown as { readonly id: string; readonly css?: { readonly id?: unknown }; readonly props?: Readonly<Record<string, unknown>>; readonly handlers?: readonly Readonly<Record<string, unknown>>[] }
      const authored = typeof held.css?.id === 'string' ? held.css.id : typeof held.props?.['id'] === 'string' ? held.props['id'] : null
      if (authored === null) continue
      const owner = ownerByNode.get(authored)
      if (owner === undefined) continue
      const byName = byModule.get(owner.module)
      if (byName === undefined) continue
      const handlers = held.handlers ?? []
      let changed = 0
      const next = handlers.map((handler) => {
        const name = typeof handler['name'] === 'string' ? handler['name'] : null
        if (name === null) return handler
        if (handler['body'] !== undefined) {
          // **A BODY IS THE MODULE'S OWN** (`D-507`): the host never replaces it. If the module publishes a same-name
          // action, the authored body shadows it, and the control is inert unless that body does the work — say so rather
          // than leave the operator with a silent no-op.
          if (byName.has(name)) {
            console.warn(`[provident-renderer] pane control '${authored}' carries a body for '${name}', so the module action of that name was NOT installed (a host-resolved handler is bodyless)`)
          }
          return handler
        }
        const fn = byName.get(name)
        if (fn === undefined) return handler
        changed += 1
        return { ...handler, body: this.actionBody(owner.statusId, fn) }
      })
      if (changed === 0) continue
      const answer = this.applyPaneMutation(held.id, [{ targetProp: 'handlers', mode: 'replace', value: next }])
      if (answer.status !== 'rejected') installed += changed
    }
    return installed
  }

  /** The action's body: pass the module's own captured `ctx` (as the main graph does) and the event args, then report the
   *  value/refusal/throw on the section's host line. A thenable is awaited by `settleDispatch`. */
  private actionBody(statusId: string | null, fn: SecurePanelsAction['fn']): (ctx: never, ...args: unknown[]) => unknown {
    return (_ctx: never, ...args: unknown[]): unknown => {
      try {
        const result = fn(undefined as never, ...args)
        if (result !== null && typeof result === 'object' && typeof (result as { readonly then?: unknown }).then === 'function') {
          return (result as Promise<unknown>).then(
            (value) => { this.showActionStatus(statusId, value); return value },
            (error) => { this.showActionStatus(statusId, error); throw error },
          )
        }
        this.showActionStatus(statusId, result)
        return result
      } catch (error) {
        this.showActionStatus(statusId, error)
        throw error
      }
    }
  }

  /** **THE REFUSAL IS SHOWN, NOT SWALLOWED** (`D-505`): a refused/rejected/contained answer names its message/reason, a throw
   *  its message, a string its text; a plain success clears the line. The write is the pane's own managed mutation, never the
   *  module's status node and never a value store. */
  /** The authored id → the pane graph's ENGINE id (the only id `applyPaneMutation` takes). */
  private paneNodeIdOf(authoredId: string): string | null {
    const node = this.supervisor.allNodes().find((entry) => {
      const held = entry as unknown as { readonly css?: { readonly id?: unknown }; readonly props?: Readonly<Record<string, unknown>> }
      const cssId = held.css?.id
      const propsId = held.props?.['id']
      return cssId === authoredId || propsId === authoredId
    })
    return node === undefined ? null : node.id
  }

  private showActionStatus(statusId: string | null, result: unknown): void {
    if (statusId === null) return
    const nodeId = this.paneNodeIdOf(statusId)
    if (nodeId === null) return
    let text = ''
    if (result instanceof Error) text = result.message
    else if (result !== null && typeof result === 'object') {
      const held = result as { readonly status?: unknown; readonly message?: unknown; readonly reason?: unknown }
      if (held.status === 'refused' || held.status === 'rejected' || held.status === 'contained') {
        text = typeof held.message === 'string' ? held.message : typeof held.reason === 'string' ? held.reason : 'refused'
      }
    } else if (typeof result === 'string') {
      text = result
    }
    this.applyPaneMutation(nodeId, [{ targetProp: 'content', mode: 'replace', value: text }])
  }

  /** **THE ROSTER'S SECOND INSTANT** (`D-402`; the downstream's D-11's second half): a module installed AFTER this pane was
   *  constructed declares groups the constructor never read, so the set is RE-READ from the registry the caller just
   *  composed and the envelope is rebuilt over the WHOLE accumulated contribution set. **THE GUARD IS THE READING, NOT A
   *  COUNT**: the rebuilt rows are compared by `id|label` against the held ones and a set that did not move costs NO
   *  rebuild — so a re-sent census, a module with no groups, or a frame that changed nothing leaves the journal (and the
   *  pane's painted state) exactly where they stood. **A LABEL MOVE IS AN ADDITION** (the row is repainted, `added` names
   *  it), because a carrier's label is the row's meaning and a stale paint would be the second authority `D-129` refuses.
   *  **A REFUSAL IS NAMED AND NEVER PAINTED**, exactly as in the constructor (`D-105`). */
  recomposeRoster(
    registry: DeclarationRegistry,
    carriers: readonly DeclarationCarrier[],
  ): { readonly added: readonly string[]; readonly removed: readonly string[]; readonly refused: readonly string[] } {
    const next = groupRoster(registry, carriers)
    for (const refusal of next.refused) {
      console.warn(`[provident-renderer] group roster: '${refusal.subject}' refused — ${refusal.reason}`)
    }
    const before = new Map(this.roster.map((row) => [row.id, row.label]))
    const after = new Map(next.rows.map((row) => [row.id, row.label]))
    const added = next.rows.filter((row) => before.get(row.id) !== row.label).map((row) => row.id)
    const removed = this.roster.filter((row) => !after.has(row.id)).map((row) => row.id)
    const refused = next.refused.map((refusal) => refusal.subject)
    if (added.length === 0 && removed.length === 0) return { added, removed, refused }
    this.roster = next.rows
    this.standDocument()
    this.installModuleActions()
    this.render()
    this.refresh()
    return { added, removed, refused }
  }

  /** **THE SETTINGS SECTIONS' SECOND INSTANT** (`C-21`, `D-408`): a module installed after the pane was constructed declares a
   *  section the boot never read, so the set is RE-READ here and the document rebuilt over it — the roster's shape
   *  (`D-402`), one surface over. **THE GUARD IS THE READING**: the sections are compared by `module|id|label`, so a re-sent
   *  census with the same sections costs no rebuild and leaves the journal where it stood; a relabel rebuilds (the heading is
   *  painted) and reports no id as added or removed. A section that left takes its region with it, and a fill still targeted
   *  at it is skipped by name. */
  recomposeSettings(sections: readonly SettingsSection[]): { readonly added: readonly string[]; readonly removed: readonly string[] } {
    const key = (list: readonly SettingsSection[]): string =>
      list.map((section) => `${section.module}\u0000${section.setting.id}\u0000${section.setting.label}`).join('\u0001')
    if (key(this.settings) === key(sections)) return { added: [], removed: [] }
    const before = new Set(this.settings.map((section) => settingsRegionIdOf(section.module, section.setting.id)))
    const after = new Set(sections.map((section) => settingsRegionIdOf(section.module, section.setting.id)))
    const added = [...after].filter((id) => !before.has(id))
    const removed = [...before].filter((id) => !after.has(id))
    this.settings = sections
    this.pinned = [...PLACEHOLDER_IDS, ...after]
    this.standDocument()
    this.installModuleActions()
    this.render()
    this.refresh()
    return { added, removed }
  }

  /** **THE ACTION TABLE'S SECOND INSTANT** (`D-506`): the pane is constructed before the module router stands, so its first
   *  install pass can see an empty table. The renderer calls this once the router exists; a node that was already standing
   *  gets its body now. A live fill re-runs the pass itself through `acceptContribution`. */
  refreshActions(): number {
    const installed = this.installModuleActions()
    if (installed > 0) this.render()
    return installed
  }

  /** **A RUNTIME SETTINGS FILL** (`D-506`): a client half's post-evaluation `ctx.graph` under a settings region is admitted
   *  only for the section's own module, and it goes through the SAME `fillPlaceholders` turn a boot fill uses — so the
   *  `installModuleActions` pass re-runs AFTER the new nodes stand. `false` means the parent is not this module's section,
   *  and the caller's static path is left to record its own refusal. */
  acceptContribution(module: string, contribution: GraphContribution): boolean {
    const section = this.settings.find((entry) => settingsRegionIdOf(entry.module, entry.setting.id) === contribution.parent)
    if (section === undefined || section.module !== module) return false
    const merged = this.fillPlaceholders([contribution])
    return merged.seated.includes(contribution.parent)
  }

  /** **THE OVERLAY'S SECOND INSTANT** (`S-21` §3's owed half, `CH-48`): a module frame's contributions arrive AFTER this pane
   *  is constructed, so the fill re-composes the isolated graph's document with the WHOLE set — the boot's plus this call's —
   *  and re-builds the graph over it. **THE COST IS STATED AND MEASURED**: the pane's Supervisor is replaced, so its JOURNAL
   *  RESETS (`journalDepth()` is 0 after a fill) and `refresh()` re-paints every held reading from the fields, never from the
   *  store (`D-106`: the pane asks nothing). **ONE AUTHORITY OVER THE DOCUMENT** (`D-129`): the set is accumulated here and
   *  merged by the same walk the constructor uses, so a contribution is seated by one rule at both instants. */
  fillPlaceholders(contributions: readonly GraphContribution[]): { readonly seated: readonly string[]; readonly skipped: readonly string[] } {
    if (contributions.length === 0) return { seated: [], skipped: [] }
    this.contributions = [...this.contributions, ...contributions]
    const merged = this.standDocument()
    this.installModuleActions()
    this.render()
    this.refresh()
    return merged
  }

  /** The test seam: dispatch a synthetic click on a pane control by its
   *  authored props.id, in the PANE graph (never the app graph). */
  async dispatch(id: string): Promise<void> {
    const node = this.supervisor.allNodes().find((n) => (n.props as { id?: string })?.id === id)
    if (!node) throw new Error(`secure-panels: unresolved pane id '${id}'`)
    await this.settleDispatch(node.id, 'click')
  }

  /** U-ENGINE-PIN §2.4a (ruling 2) — the ONE test-only injection point the
   *  amendment authorises, so the pane-managed channel's predicate is
   *  REACHABLE and its behaviour assertable (before it, `syncConfig` is private
   *  and both shipped writes are defined strings, so no test could drive the
   *  channel — the adversarial pass's false-green finding `H-02`).
   *
   *  Contract, exactly as §2.4b pins it (amendment block 7 — the amended
   *  return shape; §5.1 item 5's diff scope is this method + the predicate):
   *   - runs `paneMutationValid(mutation)` first;
   *   - **`applied` means "the ENGINE applied it": `applied ===
   *     (status === 'applied')`; a refusal is never reported as applied.** The
   *     `status` field stays the ENGINE's own verdict where the engine was
   *     reached (`'applied'`, its `rejected`, or its other verdict); the
   *     predicate's own refusal contributes the one literal `'rejected'`;
   *   - the THREE reachable outcomes (§2.4b item 1), and no fourth:
   *     (i) **shape-refused** — the predicate refuses (a non-array batch, a
   *     non-object element, a missing/non-string `targetProp`) ⇒
   *     `{ status: 'rejected', applied: false }`, nothing applied, nothing
   *     re-rendered (the node keeps its prior state and its last-known render),
   *     **NEVER a throw**;
   *     (ii) **engine-applied** ⇒ `{ status: 'applied', applied: true }`;
   *     (iii) **engine-refused** — the predicate passed and the engine did not
   *     apply it (an unknown / foreign `nodeId` ⇒ `getNode` `undefined` ⇒ the
   *     engine's own `unknown-node` rejection) ⇒
   *     `{ status: <the engine's verdict>, applied: false }`. `applied: false`
   *     is therefore NOT a synonym for "the predicate refused": the public
   *     `{status}` alone carries no predicate-vs-engine discriminator (use a
   *     shape-malformed input to attribute a refusal to the predicate);
   *   - on a predicate pass it calls `this.supervisor.apply({kind:'state-slice',
   *     node, mutation})` on the ISOLATED pane graph and re-renders. A nullish
   *     value is a legitimate removal and PASSES THROUGH (ruling 1); the shim
   *     completion makes the engine's `removeAttribute` path safe;
   *   - the first parameter is the ENGINE `nodeId` of a node in the PANE graph
   *     (§2.4b item 4) — an authored `props.id` is an unresolved id (outcome
   *     (iii)), and no public pane-side accessor converts one into the other.
   *
   *  It adds no shim member, no DOM capability and no browser emulation (it is
   *  not `H-r7` shim expansion), no vocabulary, no content, no default, no
   *  store and no MCP/IPC surface: the node id and the mutation are the
   *  caller's. `syncConfig`'s own call site and its shipped writes are
   *  unchanged. */
  applyPaneMutation(nodeId: string, mutation: unknown[]): { status: string; applied: boolean } {
    if (!paneMutationValid(mutation)) return { status: 'rejected', applied: false }
    const node = this.supervisor.getNode(nodeId)
    const result = this.supervisor.apply({ kind: 'state-slice', node, mutation } as never) as { status?: unknown }
    this.applyJournalCap()
    this.render()
    const status = typeof result?.status === 'string' ? result.status : 'unknown'
    return { status, applied: status === 'applied' }
  }

  /** **THE REGISTER'S TURN** (`D-430`, `D-437`): the renderer's one stated boot fill of `data.list`, and the pane's own
   *  Refresh re-reads the surface. A refusal paints the reason's word and never a fabricated list. */
  refreshRegister(answer: DataListAnswer): void {
    this.registerText = 'paths' in answer && Array.isArray(answer.paths)
      ? answer.paths.length === 0
        ? '(the profile holds no row)'
        : answer.paths.map((path) => JSON.stringify(path)).join('\n')
      : '(refused: the register did not answer)'
    this.registerFirst = 'paths' in answer && Array.isArray(answer.paths) && answer.paths.length > 0 ? JSON.stringify(answer.paths[0]) : ''
    this.syncConfig()
    this.render()
  }

  /** **THE HISTORY VIEW'S TURN** (`D-427`): the renderer's ONE stated boot fill of the change window. A refusal paints the
   *  reason's word and never a fabricated list. The pane's own Refresh and Undo controls re-read the surface themselves, so a
   *  view opened after an agent's write catches up on demand rather than through a push the crossing does not carry. */
  refreshHistory(answer: DataJournalAnswer): void {
    this.historyText = 'entries' in answer && Array.isArray(answer.entries)
      ? answer.entries.length === 0
        ? '(no committed changes this process)'
        : answer.entries.slice().reverse().slice(0, HISTORY_LIST_MAX).map((entry) =>
          `${String(entry.cursor)} · ${entry.kind} ${JSON.stringify(entry.path)} → ${entry.changedTo}`).join('\n')
      : '(refused: the change window did not answer)'
    this.syncConfig()
    this.render()
  }

  /** The Debug pane's live agent-visibility line: set from the APP runtime's
   *  census + SSR preview. Written into the pane graph's `#status` node (its
   *  own isolated graph — never the app graph). */
  refreshDebug(runtime: {
    renderedHtmlResult(): { census: { inTree?: unknown; registered?: unknown; unplaced?: unknown; destroyed?: unknown; prototypes?: unknown }; ssrHtml: unknown }
  }): void {
    const { census, ssrHtml } = runtime.renderedHtmlResult()
    const c = (v: unknown): string | number => (typeof v === 'number' && Number.isFinite(v) ? v : '?')
    const censusLine =
      `inTree ${c(census.inTree)} · registered ${c(census.registered)} · ` +
      `unplaced ${c(census.unplaced)} · destroyed ${c(census.destroyed)} · prototypes ${c(census.prototypes)}`
    const raw = typeof ssrHtml === 'string' ? ssrHtml : ''
    const collapsed = raw.replace(/\s+/g, ' ').trim()
    const preview = collapsed.length === 0
      ? '(empty)'
      : collapsed.length > PREVIEW_MAX
        ? collapsed.slice(0, PREVIEW_MAX) + '…'
        : collapsed
    this.debugValue = `${censusLine}\n${preview}`
    this.syncConfig()
    this.render()
  }

  /** **THE PAINT, AND NOTHING ELSE — THE READ IS DELETED, NOT GUARDED** (`D-106`; `D-104`'s rule read as the architecture:
   *  *"the renderer does not ask state, it listens. If it needs to ask, it does so within a listener."*). **BEFORE**: this
   *  method opened with `const security = typeof window !== 'undefined' && window.provident?.security; if (security) { try {
   *  this.cfg = await security.get() } catch { … } }` — ONE IPC read of the security record, made at REQUEST time from three
   *  places: the boot (`renderer.ts`), `handleDomEvent` after EVERY authored click, and the `dispatch()` seam. That is
   *  `D-104`'s audit class (iii), the class the rule condemns, and it stood there as what remained when the module rows'
   *  ask was taken. **AFTER**: the method paints. The fields it used to write are written by `applySecurity` below, from a
   *  shape the realm's ONE subscription fills INSIDE its listener (`src/renderer/security-client.ts`) — so a click's paint
   *  shows what the last delivery said, and the delivery that click caused arrives as a delivery like any other. */
  refresh(): void {
    this.syncConfig()
    this.render()
  }

  /** **THE DELIVERY'S TURN — THE SECURITY RECORD REACHES THE PANE HERE AND NOWHERE ELSE** (`D-106`). The argument is the
   *  shape `src/renderer/security-client.ts` maintains, ADOPTED from a read the client performed INSIDE its own listener or
   *  in its ONE stated boot fill, so this pane renders a value the crossing answered and never one it asked for. It writes
   *  `cfg` — the ONE binding `syncConfig` paints from — and re-renders: no element, class, attribute or text is authored
   *  here, and the node ids are the envelope's. **AN UNFILLED SHAPE WRITES NOTHING**, which is the same "no reading yet"
   *  discipline `cfg.exclusion === null` already carried (`D-vi`): a pane that has heard no delivery fabricates no state. */
  applySecurity(shape: SecurityShape): void {
    if (shape.filled) {
      const next: Omit<SecuritySettings, 'enabled'> & { enabled: readonly string[] | null; exclusion?: EXCLUSION_STATE | null; read: Tier4ClosedRefusal | null | undefined } =
        { token: shape.token, enabled: [...shape.enabled], allowGuest: shape.allowGuest === true, exclusion: shape.exclusion, read: shape.read }
      if (shape.maxJournalLength !== undefined) next.maxJournalLength = shape.maxJournalLength
      this.cfg = next
    }
    this.syncConfig()
    this.render()
  }

  /** **THE DELIVERY'S TURN — THE APP-STATE ROWS REACH THE PANE HERE AND NOWHERE ELSE** (`D-104`). The argument is the
   *  shape `src/renderer/module-client.ts` maintains, ADOPTED from a read the client performed INSIDE its own listener, so
   *  this pane renders a value the crossing answered and never one it asked for. It writes the two authored nodes through
   *  the managed channel (`syncConfig`) and re-renders: no element, class, attribute or text is authored here, and the
   *  node ids are the envelope's. An unfilled shape is the pane's own `loading…` state and paints nothing new. */
  applyAppState(shape: { filled: boolean; corrupt: boolean; quarantined: readonly string[]; loaded: readonly string[]; inactive: readonly string[]; modules: readonly { name: string; version: string; disabled?: boolean; quarantined?: boolean }[] }): void {
    if (shape.filled) {
      this.moduleStatus = `corrupt: ${shape.corrupt} · quarantined: [${shape.quarantined.join(', ')}] · loaded: [${shape.loaded.join(', ')}]`
      // **AND AN ADMITTED-BUT-INACTIVE MODULE IS PAINTED AS SUCH** (`D-337`, `AN-42`): the executor's own projection, so the
      // operator reads "waiting on a provider" rather than a module with no tools and no explanation.
      const inactive = new Set(shape.inactive)
      this.moduleListText = shape.modules
        .map((m) => `${m.disabled ? '☐' : '☑'} ${m.name}@${m.version}${m.quarantined ? ' (quarantined)' : ''}${inactive.has(m.name) ? ' (inactive: waiting on a provider)' : ''}`)
        .join('\n')
    }
    this.syncConfig()
    this.render()
  }

  /** Write the current cfg into the pane graph nodes (token status, enabled
   *  groups, per-group toggle on/off) through the MANAGED CHANNEL (state-slice
   *  content + props writes), then the render reflects it. Never mutates a
   *  Node's derived fields directly. */
  private syncConfig(): void {
    for (const n of this.supervisor.allNodes()) {
      const id = (n.props as { id?: string })?.id
      const mutation: Array<{ targetProp: string; value: unknown; mode?: string }> = []
      if (id === 'security-status') {
        const jl = this.cfg.maxJournalLength !== undefined ? ` · journal: ≤${this.cfg.maxJournalLength}` : ' · journal: ∞'
        // §2.4 item 3 / PAR-11 — ONE TRAILING SEGMENT appended to the landed line, never a new
        // node: the off-state's operator-visible signal. It carries a STATE WORD, never a tier-4
        // value (the forbidden carriers stand). **⟶ `D-vi` (`2026-10-11`, the gate-4 repair
        // contract): the segment is composed ONLY from a CARRIER-SUPPLIED reading** — with
        // `exclusion` at its declared `null` (*"no reading yet"*, the first paint before any
        // carrier answer and a bridge rejection alike) NO `· MCP:` word is painted at all, and a
        // missing/`undefined` `read` counts as `null` (no refusal was supplied this turn).
        const carrierState = this.cfg.exclusion
        const excl = carrierState === null || carrierState === undefined
          ? ''
          : carrierState === 'mcp-disabled' ? ' · MCP: disabled' : ' · MCP: enabled'
        // `tier4-arbitrary-storage.md` `§2.6` items 3/4 — THE REFUSAL'S OWN SEGMENT, the SECOND
        // trailing segment on this same line: rendered **IFF the carrier's `read` is non-null**
        // (absent means the last observed read was PERFORMED), carrying the refusal **TOKEN** and
        // never its message, never a tier-4 value, never a name and never a group set. Both cells
        // above are fed by the carrier's BOOLEAN-sourced `exclusion` member — never by a
        // store-derived value and never by this pane's own prior state.
        const refused = this.cfg.read === null || this.cfg.read === undefined ? '' : ' · refused: tier4-closed'
        // **THE GROUP SET IS A READING AND NEVER A DEFAULT** (`D-129`): with none delivered the line names the absence
        // in a WORD, the same way the `excl` and `refused` segments below carry `null` as a word and never as a value.
        const enabledWord = this.cfg.enabled === null ? '(no reading)' : `[${this.cfg.enabled.join(', ')}]`
        mutation.push({ targetProp: 'content', value: `token: ${this.cfg.token ? '••••' : '(none)'} · enabled: ${enabledWord}${jl}${excl}${refused}` })
      } else if (id === 'status') {
        mutation.push({ targetProp: 'content', value: this.debugText() })
      } else if (id === 'token-input') {
        mutation.push({ targetProp: 'content', value: this.cfg.token ?? '' })
      } else if (typeof id === 'string' && id.startsWith('toggle:')) {
        // `toggle:<group>` is authored from GROUPS, so the suffix IS a group — but the id's
        // TYPE is `string`, and the roster is the only thing entitled to say so. The guard
        // reads the roster, never a cast: an id that spells no group refreshes nothing, where
        // `GROUP_LABELS[id.slice('toggle:'.length) as ToolGroup]` would paint `☐ undefined`.
        const row = this.roster.find((entry) => `toggle:${entry.id}` === id)
        if (row === undefined) continue
        // **A TOGGLE NOBODY HAS READ IS NOT PAINTED, AND ITS AUTHORED WORDS STAND** (`D-129`): the envelope authors
        // `data-on="false"` and the plain label on every row, so leaving the node alone is this pane saying NOTHING about
        // the gate — where a `☐` would say the group is off, which is a configuration and not an absence.
        const enabled = this.cfg.enabled
        if (enabled === null) continue
        const on = enabled.includes(row.id)
        mutation.push({ targetProp: 'props.data-on', mode: 'replace', value: on ? 'true' : 'false' })
        mutation.push({ targetProp: 'content', value: `${on ? '☑' : '☐'} ${row.label}` })
      } else if (id === 'exclusion-toggle') {
        // §2.4 items 2/3 — the toggle's `data-state` + its affordance word, refreshed by THIS pass
        // exactly as the group toggles' `data-on` is. **⟶ `D-vi` (`2026-10-11`, the gate-4 repair
        // contract): NOTHING is painted from the pane's OWN FIELD DEFAULT.** With NO
        // carrier-supplied reading yet (`exclusion === null`) the pane writes NO `data-state` prop
        // and NO affordance word — the authored envelope's own default is CLEARED rather than
        // re-worded, so a never-answered (or bridge-rejected) pane fabricates no state at all. A
        // value the CARRIER previously supplied is retained and re-painted, which is the declared
        // reading of `§2.6` item 3's *"absent means the last observed read was performed"*.
        // **⟶ ANNOTATED BESIDE, `2026-10-11` (GATE-6's `F-1`, `HIGH`; `RCA-8(d)`: the as-filed
        // paragraph above STANDS).** The phrase *"the authored envelope's own default is CLEARED"*
        // named a default the `null` arm never in fact reached: the envelope declared
        // `'data-state': 'mcp-enabled'` and only the affordance word moved. The envelope node now
        // DECLARES NO STATE MEMBER AT ALL (see the node's own note), so this arm's landed shape —
        // write no prop, clear the word — is now the WHOLE of the pre-carrier surface, with no
        // second writer and no clearing arm to justify. `D-vi`'s PROP clause is satisfied by the
        // node's silence, not by a write that removes what the node once said.
        const carrierReading = this.cfg.exclusion
        if (carrierReading === null || carrierReading === undefined) {
          mutation.push({ targetProp: 'content', value: '' })
        } else {
          const open = carrierReading === 'mcp-disabled'
          mutation.push({ targetProp: 'props.data-state', mode: 'replace', value: open ? 'mcp-disabled' : 'mcp-enabled' })
          mutation.push({ targetProp: 'content', value: open ? 'Enable MCP' : 'Disable MCP' })
        }
      } else if (id === 'journal-length-input') {
        mutation.push({ targetProp: 'props.value', mode: 'replace', value: this.cfg.maxJournalLength ?? '' })
      } else if (id === 'data-register-path') {
        mutation.push({ targetProp: 'props.value', mode: 'replace', value: this.registerFirst })
      } else if (id === 'data-register-list') {
        mutation.push({ targetProp: 'content', value: this.registerText })
      } else if (id === 'data-history-list') {
        mutation.push({ targetProp: 'content', value: this.historyText })
      } else if (id === 'module-status') {
        mutation.push({ targetProp: 'content', value: this.moduleStatus })
      } else if (id === 'module-list') {
        mutation.push({ targetProp: 'content', value: this.moduleListText })
      }
      if (mutation.length > 0 && paneMutationValid(mutation)) {
        this.supervisor.apply({ kind: 'state-slice', node: n, mutation })
      }
    }
    this.applyJournalCap()
  }

  /** G3 §2.5 items 1/2/4 — THE PANE JOURNAL'S CAP, ENFORCED AT THE HOST
   *  (gate-4 finding 2, RED-SET-FIX, 2026-10-03): the engine's own deferred
   *  condense cannot drop this pane's journal past the cap — measured defeat
   *  paths: (1) the D5 containment aborts (`condense-aborted:
   *  serialization-error`) while the journal/newest entries carry a non-JSON
   *  value (the refresh's `status` write once shipped the `debugText` METHOD
   *  reference — a function — into the node's content instead of the string;
   *  fixed above), and (2) the D5 size guard skips a small journal (`base >=
   *  journal`: MEASURED — a 1-cycle 11-entry journal is ~1864B while the pane
   *  graph's base snapshot is ~5249B), so at small N the engine's condense
   *  never rewrites and `journalDepth()` stays ≥ the cap. The cap is therefore
   *  made REAL by condensing over the RAW journal entries — never a graph
   *  round-trip — with the engine's OWN D6 rewrite semantics (`supervisor.js`
   *  condense): the oldest excess entries are dropped from the journal and the
   *  parallel undo stack, and the redo stack clears (a truncation invalidates
   *  the redo basis — D6's rule). `maxJournalLength === undefined` (no cap)
   *  never trims; the falsifier's observable — "a journal depth > M means the
   *  cap is not applied" — is closed: after every pane journaling cycle the
   *  depth is ≤ M, while an UNCAPPED pane keeps growing per mutated node. */
  private applyJournalCap(): void {
    const max = this.maxJournalLength
    if (max === undefined) return
    const sup = this.supervisor as unknown as {
      journal: unknown[]
      undoStack: unknown[]
      redoStack: unknown[]
    }
    const excess = sup.undoStack.length - max
    if (excess <= 0) return
    sup.journal.splice(0, excess)
    sup.undoStack.splice(0, excess)
    sup.redoStack.length = 0
  }

  /** Compile the pane graph root + re-render into the pane mount. */
  private render(): void {
    const cr = (this.root as { compile(nodes: unknown[]): { actionable: unknown[] } }).compile(this.nodes as never)
    this.supervisor.recordResolved(cr.actionable as never)
    const byNode = new Map(this.supervisor.allNodes().map((n) => [n.id, n]))
    const renderOptions: RenderOptions = { nodeIdAttribute: true, graphScope: this.scope }
    this.adapter.beginBatch()
    const dom = renderProducingProcess(cr.actionable as never, byNode as never, this.adapter, this.prevMap as never, renderOptions)
    this.adapter.endBatch()
    this.prevMap = dom.prevMap as unknown as Map<string, unknown>
  }
}
