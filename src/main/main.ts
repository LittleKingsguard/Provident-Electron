// src/main/main.ts — the Electron main process entry. Creates the BrowserWindow
// (the renderer owns the provident-ssr graph + DOM), starts the MCP server
// (stdio or Streamable HTTP), and bridges MCP tool calls to the renderer via
// IPC.
import {app, BrowserWindow, dialog, ipcMain, Menu, nativeImage, shell} from 'electron'
import {dirname, join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash, randomUUID} from 'node:crypto'
import {userInfo} from 'node:os'
import {IPC_INVOKE, IPC_REPLY, IPC_READY, IPC_SECURITY_GET, IPC_SECURITY_SET, IPC_SECURITY_CHANGED, IPC_SERVICE_STATUS, IPC_SERVICE_POLICY, IPC_SERVICE_CAPABILITY, IPC_NOTIFY, IPC_MODULE_GET, IPC_MODULE_SET_DISABLED, IPC_MODULE_CHANGED, IPC_DATA_READ, IPC_DATA_WRITE, IPC_DATA_DELETE, IPC_DATA_LIST, IPC_DATA_JOURNAL, IPC_DATA_ROLLBACK, IPC_KEY_ACT, type RpcReply, type NotifyPayload, IPC_ADMIN_LIST, IPC_ADMIN_DISPATCH } from '../shared/types.js'
import type {KeyActAnswer, ModuleAppDeclaration} from '../shared/types.js'
import {ProvidentMcpServer, RendererBackend, type McpTransportKind} from './mcp-server.js'
import type {SettingsAppStateRow} from './settings-surface/index.js'
import {createSettingsSurface} from './settings-surface/index.js'
// THE REGISTRY'S INTERFACE ONLY — the record shape, the status answer and the six verbs. They lived
// in the deleted `src/main/module-store.ts` and are declared by the module tools' own module now
// (`D-81`); this file CONSTRUCTS nothing from them: the one implementation is the object literal
// below, over the secure crossing's rows.
import type {ModuleStore, ModuleRecord, ModuleStoreStatus} from './mcp-server.js'
// ⟶ **TWO CONSTANTS LEAVE THIS IMPORT AND THE FILE KEEPS ONE** (`D-93`): `STORE_FILE_GET` and `STORE_FILE_PUT` are
// deleted with the projection they carried, and `IPC_SECURITY_EXCLUSION` — the exclusion transition's own channel — stands
// because its surface is the SECURE CROSSING's and has nothing to do with the renderer's frozen store. **AND `D-181`'S
// ROLE ROUTE ADDS THE THIRD SPECIFIER** (`IPC_MENU_ROLE`, this file's own spelling beside `preload.ts`'s): the channel the
// one handler below is registered on, taken from the one file that spells it.
import {IPC_SECURITY_EXCLUSION, IPC_SECURITY_PANE, IPC_MENU_ROLE} from './store-channels.js'
// **THE REALM HALF IS NOT IMPORTED HERE ANY MORE, AND ITS ABSENCE IS THE COUPLED ACT** (`docs/L3/mcp-surface/design.md`
// §2's RETIRE row, §3's last bullet): `CapabilityRouter` fed the retired store→router→tool chain, and the two names this
// file imported for it — the router and `syncModuleRouter` — retire together with their three uses below once the
// transport's dynamic half is the executor's PORT (`modulePort`). Nothing in this composition holds, constructs or
// re-syncs a router: no import of `src/renderer/**` stands in this file at all (D-3, D-5; L1 §3 `S-5`).
import {foundationRoleFor, normalizeChord} from '../shared/key-door.js'
import {registrationFrame} from './modules/handles.js'
import {createModuleExecutor} from './modules/index.js'
import {capabilityPolicyAction, readServiceConfig, servicePolicyAction, withControlKey, writeServiceConfig} from './modules/service-config.js'
import {generateControlKeyPair} from './modules/capability-signer.js'
import {revokeCapabilitySubject, rotateCapabilityKey} from './modules/capability-runtime.js'
import {createServiceSupervisor, refreshServicePolicy, serviceStatus, stopAllServices} from './modules/service-lifecycle.js'
import {createStopThenExit} from './quit.js'
import {storageTable} from './modules/storage.js'
import {createContentStore} from './content-store/index.js'
import {createScopedCredentialStore} from './auth/scoped-credentials.js'
import {createIngestionProvider} from './modules/ingestion.js'
import {createIngestionRoute} from './modules/ingestion-route.js'
import {createAdminRegistry} from './modules/admin-registry.js'
import {appendAuthAudit} from './auth/agents.js'
import {dialogueTable} from './modules/dialogue.js'
import {appCensusFrom, readModuleArtifacts, seedModuleCensus} from './modules/seed.js'
import {appRootOf, moduleCensusDigest, rootCarriesPackage} from '../shared/module-census.js'
import {APP_DEFAULT_NAME, APP_DEFAULT_USER_MODEL_ID, appUserModelIdRefusal} from '../shared/app-branding.js'
import {createSsrHost, type SsrHost} from './ssr-host.js'
import {demoEnvelope} from '../shared/demo-envelope.js'
// **THE CONTRACT'S OWN NAMES, IMPORTED AND NEVER RE-SPELLED** (`src/shared/module-contract.ts`; L1 §2's `module-system`
// row): `ModuleHost` is the FOUR members the executor is GIVEN (store, the one application number, the registration
// sender, the log sink), `RegistrationFrame` is `C-15`'s ONE payload, and `appVersion` is the ONE version authority this
// composition hands the resolver instead of spelling a number (`docs/L2/module-system/execution.md` §8, `interface.md` §11; L1 §4 `C-11`).
import {appVersion, type Activation, type InvocationCaller, type ModuleHost, type RegistrationFrame} from '../shared/module-contract.js'
import {appNamespaceFrom, createAppNamespaceClaim} from '../shared/app-namespace.js'
import {createModuleChannel, type ModuleChannel} from './module-channel/index.js'
import {IPC_CHANNEL_EVENT, IPC_CHANNEL_JOURNAL, type ChannelTransport} from '../shared/module-channels.js'
import type {BrokerEvent, JournalQuery} from '../shared/module-broker.js'
import {IPC_AUTH_ADMIN, IPC_AUTH_AGENT_ISSUE, IPC_AUTH_AGENT_LIST, IPC_AUTH_AGENT_REVOKE, IPC_AUTH_CHANGED, IPC_AUTH_LOGIN, IPC_AUTH_LOGIN_OS, IPC_AUTH_LOGIN_PROVIDER, IPC_AUTH_LOGOUT, IPC_AUTH_PASSPHRASE, IPC_AUTH_PROVIDER_SECRET, IPC_AUTH_PROVIDER_SECRETS, IPC_AUTH_SETUP, IPC_AUTH_STATUS, IPC_AUTH_VAULT_ARM} from '../shared/auth-channels.js'
import {authAllows, type AuthStatus} from '../shared/auth.js'
import type {ModuleAuth} from '../shared/module-contract.js'
import {createAuthService, type AuthService} from './auth/service.js'
import {createVault} from './auth/vault.js'
import {electronSafeStorage} from './auth/safe-storage.js'
import {visibleCapabilities} from './auth/view.js'
import {SecurityGate, bearerToken, composedGroupRule, foundationGroupRule, moduleToolAllowed, type GroupRule} from './security.js'
// central-data (`docs/L1/central-data-census-exception.md` §2 E-3) — the module's surface enters the
// composition here, and nothing else of this file moves: it constructs no store and touches no file
// until a `data.*` tool is called (D-11, D-13).
import {createDataSurface, createDataRouter, createRealmDataPort, createRealmTabsPort, createRealmViewPort, readRealmImage, saveRealmImage} from './data/index.js'
import type { DataDeclaredRoot } from './data/types.js'
// **THE REALM DATA PAIR AND THE IMAGE PAIR** (`D-355`, `D-354` §2a; `D-357`): the renderer's store is reached through
// the same `provident.data.*` vocabulary, widened by a `host` argument; these four channel names are the composition's
// transport and the renderer's, never the module's (`src/main/data/realm-port.ts` takes the transport by injection).
import {IPC_REALM_DATA_REQUEST, IPC_REALM_DATA_REPLY, IPC_REALM_IMAGE_READ, IPC_REALM_IMAGE_SAVE, IPC_REALM_OVERLAY, IPC_REALM_VIEW_REQUEST, IPC_REALM_VIEW_REPLY, IPC_REALM_VIEW_CHANGED, IPC_REALM_ARMED, IPC_REALM_TABS_CHANGED, IPC_REALM_TABS_REQUEST, IPC_REALM_TABS_REPLY, type RealmDataReply, type RealmTabsReply, type RealmOverlayPair, type RealmViewReply} from '../shared/data-channels.js'
// **THE OVERLAY'S PAIR MOVED TO `src/shared` AT `D-359`** (`D-354` §2c): the renderer owns the theme, so the mapping is
// shared and the renderer pushes the pair back through `realm.setOverlay`.
import {TITLE_BAR_OVERLAY_LIGHT, titleBarOverlayFor} from '../shared/title-bar.js'
// **THE DECLARATION REGISTRY, CONSTRUCTED AT THE BOOT AND READ BY THE TWO SEATS THAT NEED A COMPOSED SET** (`S-6`, `S-9`;
// `docs/L3/declaration-registry/design.md` §2): the foundation's five literals are handed here, and the module half is the
// census's own activated records through `declarationsOf` — the ONE projection both realms use (`ASM-DR-4`, `D-18`).
import {createRegistry, declarationsOf, droppedPaneZones, zoneIdsOf, type DeclarationCarrier, type DeclarationRegistry} from '../shared/registry/index.js'
import {DECLARED_PANE_IDS, DECLARED_ZONE_IDS} from '../shared/view-shape.js'
import {TOOL_GROUP_IDS} from '../shared/types.js'
import {FOUNDATION_PLACEHOLDER_IDS} from '../shared/placeholders.js'
// `store-tabs-record` (D-62, D-63) — the tab record's surface enters the composition HERE and nothing else
// of this file moves: it constructs no store, spells no `provident-*.json` literal for one, and reaches the
// record only through the surface's own read/commit (the arrangement the operator's store already uses).

import {tabsDeclaredRoots} from './tabs-record/index.js'
import {isCommitCarrier} from './tabs-record/carrier.js'
import {createProfileStore} from './storeroom.js'
import {PROFILE_FILE_NAME} from './data/store.js'
import {IPC_TABS_READ, IPC_TABS_COMMIT, IPC_TABS_REMOVE, IPC_TABS_CHANGED} from '../shared/tabs-channels.js'
// `view-record` (D-87) — THE CROSSING'S SECOND DECLARATION SET, and the last address the frozen graph store was holding:
// the pane geometry, the zone family and the appearance record. It enters the composition HERE and nothing else of this file's shape moves:
// its three declarations are batched into the SAME `createProfileStore` call the tab record's six ride (D-65), its surface
// is constructed beside the tab record's, and its six handlers stand beside the tab record's three. It constructs no
// store and spells no `provident-*.json` literal for one.

import {viewDeclaredRoots} from './view-record/index.js'
import {IPC_VIEW_READ, IPC_VIEW_PANE_COMMIT, IPC_VIEW_ZONES_COMMIT, IPC_VIEW_THEME_COMMIT, IPC_VIEW_DRAG_COMMIT, IPC_VIEW_DRAG_CLEAR, IPC_VIEW_CHANGED} from '../shared/view-channels.js'

// This entry is emitted as ESM (`dist/main/main.mjs`, the artifact `package.json`'s `main` field
// names), so the module scope is a file URL rather than a CommonJS directory global: `here` is the
// directory holding this artifact, derived from the URL the loader supplies for this module — the
// only module-scope directory source an ESM entry has — and both joins that compose from it are
// unchanged: the `preload:` join in the `BrowserWindow` options, and the renderer-HTML join that
// builds `rendererHtml` below it (D-41: name the site, never the offset).
const here = dirname(fileURLToPath(import.meta.url))

// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// THE PLATFORM'S THREE WINDOW CONTROLS ARE `titleBarOverlay`'S OWN, AND NO STYLESHEET CAN REACH THEM (`D-247`'s residual)
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════

/** **THE PAGE'S `.top-bar` PAIR, TRANSCRIBED HERE — AND THE TRANSCRIPTION IS DEBT, NAMED RATHER THAN HIDDEN.** Electron
 *  paints the window's minimize/maximize/close ITSELF, in a native layer ABOVE the page, so the sheet's
 *  `body:has([theme="dark"]) .top-bar` rule cannot reach them and no authoring can: **their colours are `titleBarOverlay`'s
 *  `color` and `symbolColor`, and they are `main`'s** — which is exactly the residual `D-247` named and left open
 *  (*"the platform's three window buttons (`titleBarOverlay`, no colour pair — `main`'s)"*).
 *
 *  **`main` CANNOT READ THE STYLESHEET**, so the bar's two pairs are copied from that sheet's OWN rules and from nowhere
 *  else: `.top-bar { background: #fff; color: #1b2430 }` for the light arm and
 *  `body:has([theme="dark"]) .top-bar { background: #1b222b; border-bottom-color: #2c3642; color: #e8edf4 }` for the dark
 *  one, the pair `D-247` measured off the screen (`rgb(255,255,255) → rgb(27,34,43)`, ink → `rgb(232,237,244)`). **ONE
 *  PALETTE IN TWO FILES IS THE DEBT**: a colour that moves in `src/renderer/index.html` must move here in the same edit,
 *  and the overlay is the one surface where a drift is a user-visible strip rather than a review finding.
 *  **NO `height` IS SPELT, HERE OR ANYWHERE** (`ASM-L3-3`, `OWED-5`): the strip's figure is the platform's, `D-179`
 *  measured the free area at `607×36` with the bare boolean, and the bar's own geometry must not move with its paint. */
// **THE PAIR AND ITS MAPPING ARE `src/shared/title-bar.ts`'S FROM `D-359`** (`D-354` §2c): the renderer owns the theme
// after Stage 1, applies the declaration and pushes the resolved pair through `realm.setOverlay`; `main` uses the same
// mapping for the window's initial pair and the boot repaint. The debt the block above names is unchanged — one palette
// in the sheet and in that shared module — and no `height` is spelled there either.

/** THE RESERVED SETTINGS TOP-LEVEL NAMES (`docs/specs/store-persist.md` §2.7 item 4 / §2.8
 *  item 4 — the collision rule's set, `NW-10`): a module id colliding with one is REFUSED
 *  `reason:'reserved-namespace'`, never a silent overwrite. */
const RESERVED_NAMESPACES: readonly string[] = ['window', 'tabs', 'layout', 'settings', 'tracked', 'modules']

/** THE MODULE RECORD'S SHA-256 — always derived from `source` at put time, never trusted from
 *  input, and re-verified at every boot from the store's own record (the module half's landed
 *  hash-verify posture, `docs/specs/store-persist.md` §2.6 item 4 / §2.8 item 1(2)). */
function sha256(source: string): string {
  return createHash('sha256').update(source, 'utf8').digest('hex')
}

function transportFromArgs(argv: string[]): McpTransportKind {
  const flag = argv.find((a) => a.startsWith('--mcp-transport='))
  if (flag) {
    const v = flag.slice('--mcp-transport='.length)
    if (v === 'http' || v === 'stdio') return v
  }
  const env = process.env.PROVIDENT_MCP_TRANSPORT
  if (env === 'http' || env === 'stdio') return env
  return 'http'
}

function portFromArgs(argv: string[]): number {
  const flag = argv.find((a) => a.startsWith('--mcp-port='))
  if (flag) {
    const v = Number(flag.slice('--mcp-port='.length))
    if (Number.isFinite(v)) return v
  }
  const env = Number(process.env.PROVIDENT_MCP_PORT)
  if (Number.isFinite(env)) return env
  return 3787
}

/** Read a user-data override off the process's own command line, using the same
 *  argv-scan idiom as `--mcp-transport=` / `--mcp-port=` above: the flag is a
 *  `--`-prefixed argument carrying the scratch profile path, and `undefined` when
 *  it is absent — the inert case (`SEAM-1`). The spec pins the argv route only
 *  (§4.2 ADD-2), so no env fallback is added: a narrower seam is the safer seam.
 *  The flag SPELLING is passed in by `main()` (recorded in the leg and in
 *  docs/decisions.md when the unit lands). */
function userDataFromArgs(argv: string[], flagName: string): string | undefined {
  const flag = argv.find((a) => a.startsWith(flagName))
  if (flag === undefined) return undefined
  const v = flag.slice(flagName.length)
  return v !== '' ? v : undefined
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// THE DELIVERY QUEUE — ONE PER CROSSING, `main()`'s OWN, AND IT HOLDS ADDRESSES (`D-219`, `D-216`, `D-217`)
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// THE SECURE CROSSING'S PENDING SET — ONE PER CHANNEL, ON `main()`'s OWN, FLUSHED AT THE REALM'S ARRIVAL
// (`D-222` closes the half `D-221` named: *"bare broadcasts with no queue covering them"*)
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════

/** **A CREATION'S PUSH, RECORDED WHILE NO WINDOW EXISTS AND SENT ONCE A REALM CAN HEAR IT** (`D-222`) — **THE GAP WAS NAMED
 *  BY ANOTHER MODULE AND THE SHAPE IS THIS ONE'S**: `docs/L3/operator-settings/delivery.md` §5 measured that this crossing's
 *  two pushes are *"bare broadcasts"* with no queue and routed the cross-process half here, and the shape is
 *  `docs/L3/app-shell/delivery.md` §3–§4's (`D-220`: a hold, an unconditional flush at the realm's arrival, one push per
 *  channel per arrival).
 *
 *  **WHAT IS HELD IS THE CHANNEL, AND IT IS A SET OF ONE — ONE INSTANCE PER CHANNEL AND NEVER ONE INSTANCE FOR BOTH.**
 *  `IPC_MODULE_CHANGED` and `IPC_SECURITY_CHANGED` are separate pending entries, because a window that missed one may
 *  not have missed the other. **AND A SECOND FIRING OF THE SAME CHANNEL BEFORE THE FLUSH IS ONE ENTRY**, because the push
 *  is a SIGNAL and the read is the consumer's (`A-1`'s own sentence, below): two held pushes would tell a realm nothing
 *  the first did not, and the set is what keeps the hold from growing with the app's age.
 *
 *  **`push` IS THE CALLBACK'S WHOLE ACT AND IT IS TOTAL.** Before the flush it records its channel and returns; once armed
 *  it sends immediately — no queue, no growth, no re-arming. It runs no store verb and never throws, so a delivery that
 *  fires INSIDE a write's own commit can open no act of its own (`guide §6.5` item 1).
 *
 *  **`flush` SENDS THE PENDING ENTRY ONCE AND CLEARS THE SET, AND THE CLEAR IS UNCONDITIONAL** — it is the whole of what
 *  this hold keeps, so an arrival that finds nothing pending sends nothing and leaves nothing behind: the next change's
 *  push reaches that realm immediately, and no second creation delivery is owed it (`D-222`, `D-220`). */
interface PendingChange {
  /** THE CALLBACK'S WHOLE ACT: records the channel before the realm stands; sends immediately after (`D-222`). */
  push(): void
  /** THE REALM HAS ARRIVED: the pending entry, if any, is sent ONCE, and the set is cleared. */
  flush(): void
}

function createPendingChange(send: () => void): PendingChange {
  /** THE SET. It is spelled as one flag because a set of ONE member is its own membership: this channel either owes a
   *  realm one push or owes it none, and a second firing before the flush cannot make it owe two. */
  let pending = false
  let armed = false
  return {
    push(): void {
      if (armed) {
        send()
        return
      }
      pending = true
    },
    flush(): void {
      // THE FLAG FIRST, ON `arm()`'s OWN TERMS ABOVE: a change delivered DURING this flush is SENT rather than re-held;
      // then the one pending entry; then the clear, which stands whether or not there was anything to send.
      armed = true
      if (pending) send()
      pending = false
    },
  }
}

/** **THE WHOLE FRAME THE ACTIVATION SENT, REBUILT FROM THE INSTALLED ROW'S OWN SOURCE** (`UR-01`, `D-440`): the `IPC_READY`
 *  re-send used to hand the realm `{module, client}` and the realm's replace wiped `requests`/`policies`/`constraints`, so a
 *  `ctx.call` from an action answered `call-undeclared`. This reads the row's manifest text and composes the SAME frame
 *  `registrationFrame` composes at activation; a source that is not a manifest, or a manifest with no client, answers `null`
 *  and the caller falls back to the marked partial frame. */
function fullFrameOf(source: string): ReturnType<typeof registrationFrame> {
  const text = source.trim()
  if (!text.startsWith('{')) return null
  try {
    return registrationFrame(JSON.parse(text) as Parameters<typeof registrationFrame>[0])
  } catch {
    return null
  }
}

/** The installed registry row's `client` source, read off the manifest TEXT; a non-JSON source states none (`S-20`). */
function clientSourceOf(source: string): string {
  const text = source.trim()
  if (!text.startsWith('{')) return ''
  try {
    const manifest = JSON.parse(text) as { client?: unknown }
    return typeof manifest.client === 'string' ? manifest.client : ''
  } catch {
    return ''
  }
}

async function main(): Promise<void> {
  console.error(`[provident-main] node ${process.versions.node} electron ${process.versions.electron} crypto=${typeof globalThis.crypto}`)
  // ADDITIVE SEAM (docs/specs/ci-ui-leg.md §4): honour a user-data override
  // BEFORE the security store is created, so a controlled temp profile can be
  // booted. `app.setPath('userData', …)` must run before `app.whenReady()`
  // resolves — `main()` itself runs inside `app.whenReady().then(...)`, so this
  // is in time. Absent ⇒ nothing below changes (SEAM-1): the store paths keep
  // their landed `app.getPath('userData')` derivation.
  const userDataOverride = userDataFromArgs(process.argv.slice(1), '--provident-user-data=')
  if (userDataOverride !== undefined) app.setPath('userData', userDataOverride)
  const transport = transportFromArgs(process.argv.slice(1))
  const port = portFromArgs(process.argv.slice(1))
  // **THE APP'S PUBLIC NAMESPACE IS BOOT/OPERATOR OWNED** (`UR-03a`, `D-447`): one claim per process, the flag over the
  // environment. A malformed or second claim is NAMED and the boot continues with no namespace, which refuses every
  // `capabilities.publicTools` mapping `app-namespace-unset` while the internal module tools stand.
  const namespaceClaim = createAppNamespaceClaim()
  const namespaceAnswer = namespaceClaim.claim(appNamespaceFrom(process.argv.slice(1), process.env.PROVIDENT_APP_NAMESPACE))
  if (!namespaceAnswer.ok) console.error(`[provident-main] app namespace: '${namespaceAnswer.subject}' refused — ${namespaceAnswer.reason}`)
  const appNamespace = namespaceAnswer.ok ? namespaceAnswer.namespace : null

  // **THE MAIN-SIDE VIEW/TAB DELIVERIES ARE RETIRED WITH THEIR RECORDS** (`D-362`): the profile store adopts no tab or
  // view pair and no listener; the realm's records deliver to the renderer's own clients, and the bridge's routes forward.
  // The boot repaint stays for the window's initial pair; the renderer pushes every later one.
  let repaintTitleBarOverlay: () => void = () => {}

  // ═══ `A-4` — THE SECURE CROSSING'S TWO PUSH LOOPS, HOISTED FOR THE SAME REASON THE TWO CROSSINGS' ARE (`A-1`), AND THEIR
  // PENDING SETS BUILT BEFORE THE SURFACE (`D-222`) ═══
  // Each body is the one the two `onAppStateChanged`/`onSecurityChanged` options carried: every window is told, the
  // destroyed guard stands, and the push carries NO value and NO address. **THEY LIVE HERE BECAUSE THE INSTANT THE SURFACE'S
  // DELIVERY FIRES IS NOW THE CONSTRUCTION'S**: `D-221`'s `OD-2`, landed and measured at `D-222`, adopts the crossing's four
  // listeners at `storeCreate`, so the creation's delivery reaches these two callbacks BEFORE `new BrowserWindow` — when
  // `BrowserWindow.getAllWindows()` is
  // EMPTY and a bare broadcast goes nowhere. **That is `D-221`'s *"bare broadcasts with no queue covering them"*, and the
  // pending set is the queue it named** (`D-220`'s shape, one set per channel).
  const broadcastModuleChanged = (): void => {
    for (const win of BrowserWindow.getAllWindows()) {
      if (!win.isDestroyed()) win.webContents.send(IPC_MODULE_CHANGED)
    }
  }
  const broadcastSecurityChanged = (): void => {
    for (const win of BrowserWindow.getAllWindows()) {
      if (!win.isDestroyed()) win.webContents.send(IPC_SECURITY_CHANGED)
    }
  }
  // **TWO SETS AND NEVER ONE**, one per channel: `IPC_MODULE_CHANGED` is the app-state rows' and `IPC_SECURITY_CHANGED` is
  // the record's and the exclusion pair's, and the flush sends each on its own entry because a window that missed one may
  // not have missed the other (`D-222`, `D-104`, `D-106`).
  const moduleChanged = createPendingChange(broadcastModuleChanged)
  const securityChanged = createPendingChange(broadcastSecurityChanged)

  // The manual-UI security settings (mcp-endpoint.md §6.4): persisted to userData so a restart
  // restores them. The MCP server gate is built from the persisted config (read+dispatch ON by
  // default on first run).
  //
  // ═══ `A-1`'S RULING (`docs/specs/tier4-arbitrary-storage.md` `§0A` item 1, AMENDED
  // `2026-10-11`) — THE ONE BOOLEAN'S HOME IS THE STATIC HOLDER, AND THIS MODULE HOLDS NO READER
  // AND NO WRITER OF IT ═══
  // The as-filed named-reader option is WITHDRAWN: the surface is constructed and then read
  // through its own `read()`, so no reader is constructed ahead of the read — and the LANDED boot
  // order stands unmoved in kind, the order the code below performs: the surface's construction,
  // then its own boot `read()`, then the gate's construction, then the flip — the surface's
  // `attach` of the live server — then the window's creation and its renderer load, and the enable
  // LAST. The boot read below answers the INSTANCE'S OWN record, whose `mem`
  // exclusion row boots to its declared SAFE pair, so the read is legal without any exception, and
  // `main` supplies STATE and never takes the DECISION (`F-11`).
  //
  // ═══ THE COMPOSITION'S FIRST ACT IS THE SURFACE MODULE'S (exception §2 E-3; D-16, D-17) ═══
  // The retired `security-store.ts` is gone — disregarded, not carried — and the instance the
  // settings live in is constructed INSIDE `src/main/settings-surface/`, the operator path's ONE
  // reference to it (D-18). So this file constructs no store, spells no `provident-*.json` literal
  // for one (the surface module owns the file names — C-4), and reads the boot record through the
  // surface's own `read()`. The holder's ONE writer is that module (ASM-4, settled at L1 rev 3);
  // `mcp.applyExclusion` now only ENFORCES.
  // **THE REGISTRY IS LATE-BOUND BECAUSE THE ORDER DEMANDS IT** (`AN-30`'s fix (a)): this surface is constructed before the
  // gate and before the census, while the registry needs the census's records — so the instance is handed a THUNK whose
  // answer stands by the time any write can ask it. The read never asks: a stored grant is carried, never filtered at boot.
  let moduleRegistry: DeclarationRegistry | null = null
  /** **THE PANE AND ZONE DOMAINS, ASKED WHERE EACH INSTANT NEEDS THEM** (`AN-31`'s fix (a); `docs/L3/view-record/composed-domains-signatures.md` §1):
   *  the creation repair runs inside `createProfileStore`, long before the registry stands, so it reads the FOUNDATION's
   *  literals; every admission after the boot, and the additive `standMissingFamilies()` pass, read the composed set. **A THUNK
   *  and never a held set**, so one answer serves both instants without a second authority. */
  /** **THE TWO LATE-BOUND FACTS OF `D-332`** — the registry's recomposition and the gate's ENABLED groups. Both answer after
   *  the objects that own them stand: the registry is built over the boot census, the gate after the registry (it composes
   *  the group rule), and the boot census itself runs BEFORE either — so a thunk, answering `null` until its owner stands,
   *  is the only lawful shape. */
  let onCensusChanged: (() => void) | null = null
  let liveGroupFacts: (() => readonly string[]) | null = null
  /** **THE GATE'S RULE, REPLACED WITH THE REGISTRY'S** (`D-333`, `AN-43`): late-bound because the MCP server stands after the
   *  registry; `onCensusChanged` calls it with the recomposed rule. */
  let applyGroupRule: ((rule: GroupRule) => void) | null = null
  const settingsSurface = createSettingsSurface({
    userDataDir: app.getPath('userData'),
    groups: () => moduleRegistry?.declaredGroups() ?? [],
    // **THE APP-STATE ROWS' CHANGE PUSH** (`D-104`; `D-82`'s `V3`): the secure crossing's third address delivers inside
    // `writeAppState`, the surface hands the change to this broadcast, and the renderer's own listener answers with a
    // re-read — so a module row's change REACHES the renderer instead of waiting to be asked for. It carries NO value and
    // NO address, exactly as the two crossing pushes beside it carry none: the push is a SIGNAL and the read is the
    // consumer's. Every window is told, because every window is a realm that renders the registry (`IPC_MODULE_GET`'s own
    // answer is per-window and this is what tells a window it is stale).
    // **AND SINCE `D-222` THIS CALL IS THE PENDING SET'S, NOT A BARE BROADCAST**: the fan-out is `broadcastModuleChanged`
    // (`A-4`), and before `IPC_READY` the same call RECORDS `IPC_MODULE_CHANGED` instead of sending it — because the
    // creation's delivery now fires at the construction, when no window exists and a broadcast would be dropped.
    onAppStateChanged: () => {
      moduleChanged.push()
      // **AND THE CENSUS CHANGED, SO THE DECLARATIONS DID** (`D-332`): the registry is recomposed and the executor
      // re-classifies against the fresh facts. Late-bound, so the construction's own delivery is a no-op.
      onCensusChanged?.()
    },
    // **THE SECURITY RECORD'S CHANGE PUSH** (`D-106`; the rule `D-104` read as the architecture): the surface's delivery body
    // fires for `['operator-settings']` and for the `mem` `['operator-exclusion']` pair — the two addresses the instance's one
    // subscription has always bound and whose deliveries never crossed to the renderer — and every window is told, so the
    // operator's pane re-reads instead of being re-asked after every click. It carries NO value and NO address, exactly as the
    // three pushes beside it carry none: the push is a SIGNAL and the read is the consumer's.
    // **AND THIS ONE IS THE PENDING SET'S ON ITS OWN TERMS** (`D-222`): `IPC_SECURITY_CHANGED` is a SEPARATE entry from the
    // app-state channel, so a window that missed one is not credited with the other; the fan-out is
    // `broadcastSecurityChanged` (`A-4`) and before `IPC_READY` the call records rather than sends.
    onSecurityChanged: () => {
      securityChanged.push()
    },
    // **THE PORT IS THE EXCLUSION'S DELIVERY'S CONSEQUENCE** (`D-123`; `D-82` clause 2). This callback is called INSIDE the
    // instance's delivery body, after the gate has been re-patched from the same reading, and it hands the state it landed
    // as to the ONE consumer that owns a socket. **IT IS NOT THE TRANSITION'S EDGE AND THAT IS THE POINT**: the invariant's
    // repair writes the pair from inside a write that never passes through `transition`, so a hook at the transition site
    // would miss exactly the landing the invariant exists for. `followExclusion` reconciles an HTTP listener and touches
    // no stdio transport — measured fatal there (`D-122`).
    onExclusionChanged: (state) => { mcp.followExclusion(state) },
  })
  // **THE BOOT ORDER (D-65), IN THREE ACTS.** (1) COLLECT: every module that imposes a constraint declares it — the tab
  // record's SIX are gathered here (`tabsConstraintDeclarations` returns six: `tabs-must-stand`, `order-names-its-tabs`,
  // `exactly-one-active`, `tab-has-title`, `tab-has-content`, `tab-has-lastActiveAt`), and a module that wanted a listener
  // would declare one beside them. **THE SECOND IS THE ONE TESTED AT THIS STORE'S OWN CREATION** (`D-83`): the holder below
  // is bound only after `createProfileStore` answers, so every WRAPPED body abstains at that instant and the two unwrapped
  // ones are the two that can repair a seat the profile FILE brought broken — the clause-3 repair the renderer's deleted
  // boot step could not be. (2) CONSTRUCT: the app's ONE store, built here with the BATCHED constraints, so the pass is armed before
  // anything can write. (3) LISTENERS DRIVE: the surfaces read and write that store, and a commit's listeners carry the flow
  // from there. **AND THE LISTENERS COME FROM THE CONSTRUCTION ITSELF**: the two crossings build their `entries` before this
  // call and its `listeners:` array adopts them, so the CREATION's own repairs deliver to them — the initial render's event
  // (`D-219`, `D-216`, `D-217`). Before this pass that array was empty and every registration was taken after the instance
  // existed, which is why the creation's writes reached nobody (`D-218`).
  const storeHolder: { current: ReturnType<typeof createProfileStore> | null } = { current: null }
  // ═══ THE BOOT'S ONE STORE CONSTRUCTION, AND THE ONE REFUSAL THAT MUST BE LEGIBLE (D-80) ═══
  // `createProfileStore` REFUSES rather than degrades: a `filePath` that can never be OCCUPIED — a directory
  // standing where the file goes, an absent parent, an existing file that is not writable, a read-only mount,
  // a denied create — throws the store's own `FilePathUnreachable` and returns NO instance (`guide §8.2`,
  // measured 2026-11-02 over a directory at `<userData>/provident-profile.json`). **D-79/D-80 collapsed the
  // `data` surface onto THIS handle and DELETED its construction**, so no surface is left that could answer
  // that refusal as `store-unreachable` (`src/main/data/mapper.ts`'s own translation arm): the refusal now
  // reaches the boot, and nothing downstream of it can translate one.
  //
  // **WHAT THE CATCH BELOW IS, EXACTLY — AND WHAT IT IS NOT.** It is **FATALITY MADE LEGIBLE**: the app still
  // dies here, at the same instant, with the same exit code as before, and the failure now NAMES what failed,
  // the store's own `status`, the path involved and the consequence. It SWALLOWS NOTHING, substitutes no
  // default, retries nothing and constructs no second instance to work around the first. **THE QUESTION THIS COMMENT ONCE
  // LEFT OPEN — WHETHER THE APP SHOULD DEGRADE INTO A STATED, WINDOW-VISIBLE STATE — IS ANSWERED: IT DOES NOT** (`D-416`'s
  // ruling, `D-80`'s policy kept), and the
  // measurement that makes it a product call rather than a wording one is the ORDER, which `D-19`'s boot
  // sequence fixes and this file keeps: this construction is the boot's SECOND act, and `const win = new
  // BrowserWindow` is its ELEVENTH, so at the instant this throws **NO WINDOW EXISTS** and a stated message can
  // reach a log and never a user (the offset is deliberately not cited: the site is the name, `D-41`).
  const profileFilePath = join(app.getPath('userData'), PROFILE_FILE_NAME)
  let centralStore: ReturnType<typeof createProfileStore>
  try {
    centralStore = createProfileStore({
      filePath: profileFilePath,
    })
  } catch (refusal) {
    const shape = refusal as { status?: unknown; message?: unknown } | null
    const status = typeof shape?.status === 'string' ? shape.status : 'no `status` member, so this is not a store refusal'
    const reason = typeof shape?.message === 'string' ? shape.message : String(refusal)
    throw new Error(
      `the profile store could not be CONSTRUCTED at boot, so the profile cannot be opened and the app cannot run: ` +
      `status '${status}' at '${profileFilePath}' — the store's own words: "${reason}". ` +
      `Nothing degraded, defaulted or retried, and no second instance was constructed: this boot is over (D-80).`,
      { cause: refusal },
    )
  }
  // ═══ THE STORE FACADE (`D-311`, `docs/L3/module-channel/design.md` §3) ═══
  // The app's ONE store is handed to every consumer as the module channel's facade: `listen`/`register` are the binding
  // and `write`/`delete`/`addConstraint` are the writer's entrance, so an app write that fires a module listener marks a
  // turn. **THE TRANSPORT IS `S-12`'S ELEVENTH BRIDGE MEMBER**: its main end sends the message to the live renderer and
  // answers the client act's request over the ONE member — no `RpcMethod`, no second route (`C-15`, `D-307`).
  let moduleBindings: () => readonly Activation[] = (): readonly Activation[] => []
  let channelWindow: BrowserWindow | null = null
  /** **THE CHANNEL'S MESSAGES ARE HELD UNTIL THE REALM'S CHANNEL LISTENER STANDS** (`S-26`'s measured race): the boot
   *  census activates before the page loads, so a module's registration frame pushed at activation was DISCARDED, and a
   *  write whose delivery landed between the renderer's channel start and `IPC_READY` reached a realm with no client half
   *  registered — five entries fired into nothing. **ORDER IS THE WHOLE OF THE FIX**: the queue keeps the order main
   *  pushed in (a registration before its deliveries), and the flush at `IPC_READY` runs BEFORE the census re-send, so a
   *  held registration is evaluated first and a held delivery finds the body it names. After the flush every push is the
   *  bare send it always was. */
  let channelArmed = false
  const channelPending: BrokerEvent[] = []
  /** The realm's events arrive here; the channel's `onEvent` registers the router's receiver (`D-370`). */
  let channelIncoming: ((envelope: BrokerEvent) => void) | null = null
  const moduleTransport: ChannelTransport = {
    send: (envelope): void => {
      if (!channelArmed) {
        channelPending.push(envelope)
        return
      }
      channelWindow?.webContents.send(IPC_CHANNEL_EVENT, envelope)
    },
    onEvent: (handler): (() => void) => {
      channelIncoming = handler
      return () => { if (channelIncoming === handler) channelIncoming = null }
    },
  }
  ipcMain.on(IPC_CHANNEL_EVENT, (_event, envelope: BrokerEvent) => { channelIncoming?.(envelope) })
  // **THE SSR TWIN IS LAZY, AND THE MIRROR ONLY RUNS WHILE IT IS ACTIVE** (`D-461`): a main-half `ctx.node` creates it; the
  // channel then mirrors every displayed renderer apply into the twin. Before activation the mirror is a no-op.
  let ssrHost: SsrHost | null = null
  /** **THE WINDOW SESSION'S CALLER IS READ AT EACH CALL** (FR-FOUNDATION-01, D-26): assigned once the auth service stands; the
   *  channel's `caller` thunk and the menu/keyboard paths read it at the turn, never a captured session. */
  let windowSessionCaller: (() => InvocationCaller | null) | null = null
  /** **THE MCP STREAM TAP** (`FR-PROVIDENT-MCP-01`): the server stands after the channel, so the module-event tap reads it
   *  at the event's turn; a module event emitted before the server exists is simply not streamed. */
  let streamServer: ProvidentMcpServer | null = null
  const moduleChannel: ModuleChannel = createModuleChannel({
    store: centralStore,
    transport: moduleTransport,
    bindings: () => moduleBindings(),
    // **THE CALL'S DOOR AND ITS ALLOW-LIST** (`D-371`): the executor's ONE `invoke` is the body, and the census row's
    // admitted `requests` are the names a page may reach. Both are read at the call, never captured from a listing.
    invoke: (toolName, args, caller) => modulePort.invoke(toolName, args, caller),
    // **A CLIENT-HALF `ctx.call` CARRIES THE LIVE WINDOW SESSION** (`D-26`): with no session the caller is null and the
    // executor mints no handle, so a capability-mode service refuses the call at the door.
    caller: () => windowSessionCaller?.() ?? null,
    onEvent: (module, name, data) => { streamServer?.publishModuleEvent(module, name, data) },
    requests: (name) => (moduleSurface.get(name)?.capabilities?.requests ?? []).map((request) => request.tool),
    // **THE CLIENT HALF'S STORAGE ROUTE ANSWERS FROM THE SAME TABLE ITS MAIN HALF HOLDS** (`C-18`, `D-426`): the executor's
    // live record is read by name at the call, so no second table stands and a module that was deactivated has none.
    storageFor: (name) => modulePort.storageOf(name),
    // **THE DISPLAYED APPLY MIRRORS INTO THE ACTIVE SSR TWIN** (`D-461`): no host, no mirror.
    renderFor: (nodeId, mutations) => {
      if (ssrHost === null) return
      ssrHost.apply(nodeId, mutations)
    },
    // **THE FINAL FOREST MIRRORS INTO THE SAME TWIN** (`D-483`): the foundation's renderer has already applied it; the
    // lazy host applies the same authored forest to its own target so a main-half `ctx.node` reads the same content.
    renderForestFor: (nodeId, forest) => {
      // **THE TWIN STARTS ON THE FIRST RENDER INTENT** (`D-483`): the same lazy host the main half's `ctx.node` would
      // create is brought up here, so the foundation's forest has a twin target from phase 1 rather than only after a
      // main-half reader happens to ask.
      ssrHost ??= createSsrHost({ envelope: demoEnvelope() })
      ssrHost.mirrorForest(nodeId, forest)
    },
    // **THE BROKER JOURNAL FOLLOWS THE ONE `maxJournalLength` BUDGET** (`D-376`): the same setting the renderer's
    // secure-panels journal reads; a later set re-sizes it at the setter below.
    journalLimit: settingsSurface.read().maxJournalLength,
    // **THE CLIENT ACTS' SESSION GATE** (`D-579`/A5): the store/storage acts and module event delivery read the current
    // roles and the module's whole declaration. Both are late-bound; no act runs between this construction and the boot.
    auth: {
      roles: () => authService.roles(),
      capabilitiesFor: (name) => moduleSurface.get(name)?.capabilities,
    },
  })
  ipcMain.handle(IPC_CHANNEL_JOURNAL, (_event, query: JournalQuery | undefined) => moduleChannel.journal(query))

  /** **THE ADMIN REGISTRY'S TWO CHANNELS** (`D-644`): the list is the operator's own registry, and the dispatch is answered by
   *  the registry with MAIN's authority — the session's roles and the re-authentication instant, never the renderer's claim. */
  ipcMain.handle(IPC_ADMIN_LIST, () => ({ routes: adminRegistry.routes(), panels: adminRegistry.panels() }))
  ipcMain.handle(IPC_ADMIN_DISPATCH, (_event, input: unknown) => {
    const asked = (input ?? {}) as { readonly path?: unknown; readonly method?: unknown }
    const live = authService.status()
    const reauthAt = authService.reauthAt()
    return adminRegistry.dispatch({
      path: typeof asked.path === 'string' ? asked.path : '',
      method: typeof asked.method === 'string' ? asked.method : '',
      ...(live.session.identity == null ? {} : { principalRef: live.session.identity.subject }),
      roles: authService.roles(),
      ...(reauthAt === undefined ? {} : { reauthAt }),
    })
  })
  const appStore = moduleChannel.surface
  storeHolder.current = appStore
  const persisted = settingsSurface.read()
  // **`docs/specs/secure-exclusion.md` `§2.1` item 4 — THE ORDERING ENVELOPE, STEP 2 IS MOVED BY `S-8`**: the gate is
  // CONSTRUCTED AFTER THE REGISTRY (below, beside the census) and not here, because its group rule is the composed set —
  // the registry needs the census's records, so the gate follows them. The exclusion record is still INITIALIZED to its
  // boot terminal `'mcp-enabled'` AT THIS object's construction and never read from a file (`D-19`); what moves is
  // WHERE, and the reason is the rule's own input. The boot read that feeds it stays here.
  const backend = new RendererBackend()

  // ═══════════════════════════ TIER 1 — THE CHANNEL + THE INSTANCE'S RECORD (G2 `U-STORE-PERSIST`,
  // `docs/specs/store-persist.md` §2.7/§2.8) ═══════════════════════════
  // Tier 1's carrier is the instance's app-state record (`['operator-app-state']`, `file`), served
  // through the surface's `state()` and written by its one `commit` (E-1; L1 §3). This file spells
  // no file name for it: the instance module owns the one it reads and the store owns the one it
  // writes — and it spells no `provident-*.json` literal at all.
  //
  // ═══ WHAT STOOD HERE, WHY IT IS GONE, AND WHAT HAPPENS TO THE FILE IT READ (D-78's second clause,
  // the user's ruling, carried here as `D-81`) ═══
  // The Q-5 MIGRATION arm stood at this point until 2026-11-02: `const legacyModulesPath =
  // join(app.getPath('userData'), 'provident-modules.json')`, `createModuleStore({ path:
  // legacyModulesPath })`, its `.list()`, a loop projecting each record into a `file.modules.<id>`
  // row through `rowsWith`, ONE `settingsSurface.commit` of the composed rows, and a closing
  // `rmSync(legacyModulesPath, { force: true })`. D-78 measured what it was for and held it: a
  // one-way migration input, reachable on EVERY boot, and — because the JSON outranks a standing row
  // at the one boot it is read — not dead. **The ruling then given is the disposition the tabs rows
  // got (D-75): *"There is no migration … Do not build a boot migration."*** So the arm is DELETED,
  // `src/main/module-store.ts` with it, and the rows are the registry for the product's whole life:
  // every read and every write below goes through `settingsSurface.state()` / `.commit()` and no
  // other source exists.
  //
  // **AN EXISTING `<userData>/provident-modules.json` IS NOT DELETED. THE BOOT LEAVES IT ON DISK,
  // UNREAD.** That is deliberate and it is the half of the old arm most likely to be missed: the
  // `rmSync` above is what used to remove the file, and with the arm gone nothing in this tree opens,
  // parses, rewrites or unlinks that name — it is not READ, so its records reach no row, and it is
  // not REMOVED, so a profile that carried one keeps it byte-for-byte. This is D-75's own rule for the
  // tabs rows, *"stop projecting, not delete"*, applied to the module registry: the app stops
  // looking, and the profile is the operator's to tidy. A boot MUST NOT fail on such a file (measured
  // 2026-11-02: the built bundle starts over a scratch profile carrying one, ignores it, leaves it in
  // place), which is why no probe, no guard and no `try`/`catch` stands here either.

  /** THE REPLACE-OR-APPEND RULE: the rows in their order, the row named `key` replaced by
   *  `{name: key, value}`, else appended. It REPLACES rather than appends because the whole-map
   *  write refuses two rows naming one name as a VALUE, so an append would refuse the whole commit —
   *  and a refused commit is a module the operator installed and cannot see (design §4; interface §6
   *  `ASM-L2-6`). **THE MIGRATION THAT FIRST MADE THIS RULE MANDATORY IS GONE (D-81) AND THE RULE IS
   *  NOT**: `modulePayloadWith` is the live caller and the duplicate-name refusal is still driven at
   *  the instance's own verb (`tests/unit/settings-carrier-retirement/main-source.test.ts` `MS-4`). */
  function rowsWith(rows: readonly SettingsAppStateRow[], key: string, value: unknown): SettingsAppStateRow[] {
    const next: SettingsAppStateRow[] = []
    let replaced = false
    for (const row of rows) {
      if (row.name !== key) next.push(row)
      else {
        next.push({ name: key, value })
        replaced = true
      }
    }
    if (!replaced) next.push({ name: key, value })
    return next
  }

  // ══ THE MODULE REGISTRY'S ROWS ARE THE WHOLE STORY (§2.8 item 2 — BOTH writer classes re-pointed to
  // the instance's app-state record): the MCP `module.*` handlers (writer class 2, received through the
  // server's `moduleStore` option) and the operator `IPC_MODULE_SET_DISABLED` toggle (writer class
  // 1) both mutate THIS surface, whose every mutation issues ONE commit of the whole composed rows
  // list — a single authority, so after a `module.update` + a `setDisabled` on the same module the
  // record and the served rows AGREE. The readers (`module.list`, `status().loaded`, the realm's `IPC_MODULE_GET`
  // answer) read the same rows — **and the router that once stood beside them is gone WHOLE**: the transport's dynamic
  // half is the executor's port and the census is not a name source any more (`docs/L3/mcp-surface/design.md` §3, §5). ══
  const moduleRecordsOf = (): ModuleRecord[] => {
    const out: ModuleRecord[] = []
    for (const row of settingsSurface.state().rows) {
      if (!row.name.startsWith('file.modules.')) continue
      const entry: unknown = row.value
      if (entry !== null && typeof entry === 'object' && !Array.isArray(entry)) out.push(entry as ModuleRecord)
    }
    return out
  }
  const modulePayloadWith = (key: string, rec: ModuleRecord): SettingsAppStateRow[] =>
    rowsWith(settingsSurface.state().rows, key, rec)
  const moduleSurface: ModuleStore = {
    get(name: string): ModuleRecord | undefined {
      const entry: unknown = settingsSurface.state().rows.find((row) => row.name === `file.modules.${name}`)?.value
      if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) return undefined
      return entry as ModuleRecord
    },
    list(): ModuleRecord[] {
      return moduleRecordsOf()
    },
    status(): ModuleStoreStatus {
      const loadedNames: string[] = []
      const quarantinedNames: string[] = []
      const answer = settingsSurface.state()
      for (const row of answer.rows) {
        if (!row.name.startsWith('file.modules.')) continue
        const rec = row.value as ModuleRecord
        if (rec === null || typeof rec !== 'object' || Array.isArray(rec)) continue
        // boot re-verification: the hash is ALWAYS re-derived from the record's own source
        if (rec.hash !== sha256(rec.source)) quarantinedNames.push(rec.name)
        else if (rec.disabled !== true) loadedNames.push(rec.name)
      }
      // THE CORRUPT FLAG IS THE IMPORT ANSWER'S, never a second reader: a corrupt retired carrier or
      // a store that never stood (`legacy === 'corrupt' || storage === 'unreachable'`) — a landed
      // import is not a corruption (L1 §4; interface §5 `ASM-L2-3`).
      return { corrupt: answer.legacy === 'corrupt' || answer.storage === 'unreachable', quarantined: quarantinedNames, loaded: loadedNames }
    },
    put(record: ModuleRecord): ModuleRecord {
      // F2 (adversarial) — put() validates its input like the disk path: never crash, never
      // persist a malformed record. The collision rule (§2.8 item 4): a module id colliding
      // with a RESERVED top-level settings key is refused reason:'reserved-namespace'.
      if (record === null || typeof record !== 'object') throw new Error('module put: record must be an object')
      if (typeof record.name !== 'string' || record.name === '') throw new Error('module put: name required')
      if (typeof record.version !== 'string' || record.version === '') throw new Error('module put: version required')
      if (typeof record.source !== 'string' || record.source === '') throw new Error('module put: source required')
      if (RESERVED_NAMESPACES.includes(record.name)) {
        throw new Error(`module put: '${record.name}' collides with a reserved settings namespace — refusal reason:'reserved-namespace', never a silent overwrite`)
      }
      const rec: ModuleRecord = {
        name: record.name,
        version: record.version,
        source: record.source,
        hash: sha256(record.source),
        capabilities: record.capabilities,
        installedAt: record.installedAt ?? new Date().toISOString(),
        disabled: record.disabled === true,
        quarantined: false,
      }
      // ONE commit of the whole composed list, and no receipt crosses a member's answer.
      settingsSurface.commit(modulePayloadWith(`file.modules.${rec.name}`, rec))
      return { ...rec, capabilities: rec.capabilities }
    },
    remove(name: string): boolean {
      const key = `file.modules.${name}`
      const held = settingsSurface.state().rows
      if (!held.some((row) => row.name === key)) return false
      settingsSurface.commit(held.filter((row) => row.name !== key))
      return true
    },
    setDisabled(name: string, disabled: boolean): void {
      const rec = moduleSurface.get(name)
      if (rec === undefined) return
      const next: ModuleRecord = { ...rec, disabled }
      settingsSurface.commit(modulePayloadWith(`file.modules.${name}`, next))
    },
  }
  // ═══ THE AUTH SERVICE (`D-567`/A2): MAIN-ONLY AUTHENTICATION AND THE ONE SESSION (`D-569`) ═══
  // It reads the app-owned descriptor and the account file, resolves the role set for the current session, and answers the
  // bridge's acts. The renderer receives a snapshot and never a token; the module projection below reads `roles()`.
  // **THE VAULT IS THE OS STORE OR THE EXPLICIT PASSPHRASE** (`D-570`/A4): a `basic_text`/absent keyring is refused by the
  // port, never silently used. The passphrase is the operator's opt-in for a host without a keyring.
  // **THE OPERATOR'S SERVICE POLICY IS READ ONCE, AT BOOT** (`D-599`, FR-25): a malformed file is named and treated as empty;
  // a lifecycle then does not start until the operator enables and approves it. A module can never write this file.
  let servicePolicy = readServiceConfig(app.getPath('userData'))
  if (servicePolicy.refusal !== undefined) console.error(`[provident-main] services: ${servicePolicy.refusal}`)
  const vault = createVault({
    userDataDir: app.getPath('userData'),
    safeStorage: electronSafeStorage,
    passphrase: process.env['PROVIDENT_VAULT_PASSPHRASE'],
  })
  const authService: AuthService = createAuthService({
    appRoot: appRootOf(import.meta.url),
    userDataDir: app.getPath('userData'),
    osUser: userInfo().username,
    modules: () => moduleSurface.list().map((row) => ({ name: row.name, capabilities: row.capabilities })),
    log: (line, detail) => console.error(`[provident-main] auth: ${line}`, detail),
    // The provider flow's external user-agent is the system browser (RFC 8252); the main process owns the opener.
    openUrl: (url) => shell.openExternal(url),
    vault,
  })

  // **THE WINDOW ORIGIN'S CALLER** (FR-FOUNDATION-01): the live session id, the builtin role set and an opaque principal
  // hashed from the provider + subject (never the raw subject). A signed-in session mints the handle; a guest with no
  // session does not, which is exactly the no-handle refusal a listener/delivery also meets.
  let lastWindowSessionId: string | undefined = authService.status().session.sessionId
  windowSessionCaller = (): InvocationCaller | null => {
    const session = authService.status().session
    if (!session.authenticated || session.sessionId === undefined) return null
    const identity = session.identity
    return {
      principalId: identity === undefined ? 'window' : createHash('sha256').update(`${identity.provider}:${identity.subject}`, 'utf8').digest('hex'),
      roles: [...session.roles],
      kind: 'human',
      transport: 'window',
      sessionId: session.sessionId,
      boundary: 'ui',
      correlationId: randomUUID(),
    }
  }
  /** **THE EFFECTIVE TOOL SET** (`D-567`/`D-569`): a tool whose module gate the session fails is not subscribed. The
   *  channel's `syncTools` is the ONE subscription surface, so the filtering belongs here, not in a second table. The port
   *  is late-bound: the auth subscription stands before `createModuleExecutor`, and an activation during its construction
   *  must not read a binding still in its temporal dead zone. */
  let modulePortRef: ReturnType<typeof createModuleExecutor> | null = null
  const bareModuleTool = (name: string): string => (name.startsWith('module:') ? name.slice(name.indexOf('.') + 1) : name)
  const effectiveToolNames = (): readonly string[] => {
    const roles = authService.roles()
    return (modulePortRef?.activations() ?? []).flatMap((activation) => {
      const capabilities = moduleSurface.get(activation.name)?.capabilities ?? {}
      return activation.tools.filter((tool) => authAllows(capabilities, 'tools', bareModuleTool(tool), roles))
    })
  }
  /** **THE MODULE VIEW A SESSION MAY SEE** (`D-567`): the stored census keeps the full declaration; the bridge and the
   *  agent's `module.list` read this projection. A `setup: 'required'` module is withheld entirely while the app is open. */
  const visibleModuleRecord = (record: ModuleRecord): ModuleRecord => {
    if (record.capabilities === undefined) return record
    return { ...record, capabilities: visibleCapabilities(record.capabilities, authService.status()) }
  }
  /** **THE AGENT'S MODULE READ IS THE SESSION'S VIEW** (`D-567`): the writes (`put`/`remove`/`setDisabled`) stay the full
   *  surface; only `get`/`list` are projected, so `module.install` is unchanged and `module.list` cannot overstate a session. */
  const publishedModuleSurface: ModuleStore = {
    ...moduleSurface,
    get: (name) => {
      const record = moduleSurface.get(name)
      return record === undefined ? undefined : visibleModuleRecord(record)
    },
    list: () => moduleSurface.list().map(visibleModuleRecord),
  }
  // The auth change is the re-drive: the renderer's census is re-read, the tool subscriptions follow the new role set, and
  // the snapshot is pushed to every window. The push is a signal + the snapshot, never a token.
  authService.subscribe((state: AuthStatus) => {
    // **A WINDOW SESSION THAT ENDS IS REVOKED ON EVERY LIVE SERVICE** (D-22): the old id is gone before the renderer sees
    // the new snapshot, so a token minted under it cannot outlive the session that authorised it.
    const nextWindowSession = state.session.sessionId
    if (lastWindowSessionId !== undefined && nextWindowSession !== lastWindowSessionId) {
      void revokeCapabilitySubject({ kind: 'session', value: lastWindowSessionId }, 'session-ended')
    }
    lastWindowSessionId = nextWindowSession
    for (const win of BrowserWindow.getAllWindows()) {
      if (!win.isDestroyed()) win.webContents.send(IPC_AUTH_CHANGED, state)
    }
    moduleChanged.push()
    moduleChannel.syncTools(effectiveToolNames())
  })
  // **A SEALED REFRESH TOKEN IS THE ONE RESTORE ROUTE** (A4): a failed refresh removes the entry and leaves the guest state.
  void authService.restore().catch((error) => {
    console.error('[provident-main] auth: restore failed', error instanceof Error ? error.message : String(error))
  })
  // ═══ THE EXECUTOR'S HOST, ITS ONE PORT, AND NOTHING BESIDE THEM ═══
  // **THE LINE THAT STOOD HERE WAS `const moduleRouter = new CapabilityRouter()` + `syncModuleRouter(moduleRouter,
  // moduleSurface)`, AND WHAT REPLACES IT IS NOT A ROUTER BUT THE EXECUTOR**: `module-system`'s
  // `createModuleExecutor` is the object that ANSWERS the dynamic half — its `activations()` is the published names and
  // its `invoke` is the one route to a handler — so the transport is handed a PORT and this composition hands the
  // executor its HOST (`docs/L3/mcp-surface/design.md` §3's last two bullets, §5; `docs/L2/module-system/interface.md`
  // §11; L1 §2's `module-system` row). **THE HOST IS FOUR MEMBERS AND THIS FILE IS THEIR ONLY SOURCE**:
  //   · `store` is the boot's OWN `createProfileStore` instance, never a second one and never the census below: the
  //     executor's registry is its own activation table and `ModuleHost.store` is the PROFILE store (`C-16`, `D-312`);
  //   · `appVersion` is the ONE authority the resolver judges, IMPORTED rather than spelled — this file states no number
  //     (L1 §4 `C-11`; `docs/L2/module-system/execution.md` §8);
  //   · `log` is the module's own contained evidence, written to the main-process console and never fatal (`D-105`);
  //   · `sendRegistration` is `C-15`'s registration frame, and ITS WIRE is the half that does not stand at this head —
  //     see the docblock below rather than a second channel.
  // **AND THE CENSUS ABOVE IS NOT RENAMED INTO IT**: `moduleSurface` is the INSTALLED rows (`module.list`, `status()`),
  // the executor's registry is its activation table — two facts, two stores, and a delivery is written once to each
  // (`design.md` §5; D-43).
  /** **`C-15`'S REGISTRATION FRAME, SENT BY THE ONE SENDER THIS COMPOSITION OWNS — AND THE WIRE IT RIDES IS `S-12`'s, WHICH
   *  HAS NOT LANDED.** The payload is `module-system`'s and it crosses as DATA: `{module, client}`, the module's name and
   *  its `client` source STRING, minted at activation and on the realm's boot read
   *  (`docs/L1/modularity.md` §4 `C-15`; `docs/L2/module-system/execution.md` §9). **THE SENDER IS THIS FILE'S AND THE
   *  MEMBER IT PUSHES OVER IS NOT**: `S-12` declares the bridge's ELEVENTH member — a realm-side handler registration,
   *  one main-side sender beside the four crossing signals, `D-307`'s second kind on the channel's ONE message — and
   *  that step is `app-shell`'s, with its LOCKSTEP half in `src/renderer/secure-panels.ts`'s `declare global`
   *  re-declaration (`secure-panels`' seat: a half-widening FAILS) and three census rows in other seats' batteries
   *  (`ISO-4` twice, `S-11`). None of those is this pass's write, so the frame is RECORDED and the debt NAMED rather than
   *  routed over a second, invented channel: `src/shared/module-channels.ts` (the message and its kinds) and
   *  `src/renderer/module-channel-client.ts` (the realm's receipt and fan-out) are `module-channel`'s paths and do not
   *  stand either. **NOTHING IS SILENTLY DROPPED**: the frame's arrival is stated here, with the module's name and the
   *  source's LENGTH and never the source, so a boot log says what the executor delivered and to what. */
  const sendRegistration = (frame: RegistrationFrame): void => {
    // `S-12`'s wire is the transport's; the channel's `pushRegistration` is the ONE sender (`C-15`).
    moduleChannel.pushRegistration(frame)
  }
  /** **THE TRANSPORT'S ONE RE-PUBLICATION, LATE-BOUND** (`D-330`): the executor is constructed before the MCP server, and
   *  the sink it calls is that server's `syncPublishedTools`. A holder, not a second wiring: the sink answers `undefined`
   *  until the server stands, which is exactly the boot census's own instant (its activations precede the server and are
   *  read by the construction). */
  let publishDynamic: (() => void) | null = null
  // **THE MAIN-SIDE SSR HOST IS LAZY AND OPTIONAL** (`D-454`): a module's main half only pays for the shim + runtime when
  // it actually calls `ctx.node`; the host is a separate, root-only SSR document, never the renderer's graph.
  /** **THE APP BRANDING'S MAIN HALF** (`D-497`, `D-602`): the executor names the last-active module's `capabilities.app`; this
   *  applies the process name, the window title, the Windows application user model id and the window/dock icon, and
   *  reverts each to the foundation default when the declaration is `null`. The renderer paints the in-bar
   *  name/icon/loading from the same capability on its own side. */
  let appliedBranding: ModuleAppDeclaration | null = null
  let customWindowIcon = false
  const applyAppBranding = (): void => {
    const name = appliedBranding?.name ?? APP_DEFAULT_NAME
    try { app.setName(name) } catch { /* pre-ready or a platform refusal: the window title still moves below */ }
    try { process.title = name } catch { /* a hostile platform is the same absence */ }
    // **THE WINDOWS APPLICATION USER MODEL ID** (`D-602`): the platform's own taskbar/notification identity, applied from the
    // same declaration as the name/icon and REVERTED to the foundation's id when the declaring module leaves. The write is
    // Windows-only and the call is a no-op elsewhere; a censused value is re-judged here because a seeded row never passed
    // admission, and a refused value falls back to the default rather than handing the platform an empty id.
    const requestedId = appliedBranding?.appUserModelId
    const refusal = requestedId === undefined ? null : appUserModelIdRefusal(requestedId)
    if (refusal !== null) console.error(`[provident-main] app: appUserModelId refused (${refusal})`)
    try { app.setAppUserModelId(refusal === null && requestedId !== undefined ? requestedId : APP_DEFAULT_USER_MODEL_ID) } catch { /* a platform without the call keeps its own identity */ }
    const win = channelWindow
    if (win === null || win.isDestroyed()) return
    try { win.setTitle(name) } catch { /* a destroyed window between the read and the call */ }
    try {
      const icon = appliedBranding?.icon
      if (typeof icon === 'string' && icon.startsWith('data:image/')) {
        const image = nativeImage.createFromDataURL(icon)
        if (!image.isEmpty()) {
          win.setIcon(image)
          customWindowIcon = true
          // **THE DOCK IS THE PLATFORM'S OWN SIGNAL** (`D-497`): `app.dock` exists only where the OS keeps a dock icon,
          // so its presence — never a platform-name literal — is what decides whether to mirror the window icon there.
          if (app.dock !== undefined) app.dock.setIcon(image)
        }
      } else if (customWindowIcon) {
        win.setIcon(nativeImage.createEmpty())
        customWindowIcon = false
      }
    } catch { /* an image the platform refuses leaves the previous one; the bar's data-URL mark still paints */ }
  }
  /** **THE MODULE AUTH SUBSCRIPTIONS, RELEASED WITH THE MODULE** (`D-581`): a withdrawn module's `onChange` handlers do not
   *  outlive its activation. */
  const moduleAuthReleases = new Map<string, Set<() => void>>()
  const authForModule = (module: string): ModuleAuth => ({
    roles: () => authService.roles(),
    has: (role) => authService.roles().includes(role),
    onChange: (handler) => {
      const off = authService.subscribe((state) => { handler(state.session.roles) })
      const held = moduleAuthReleases.get(module) ?? new Set<() => void>()
      held.add(off)
      moduleAuthReleases.set(module, held)
      return () => {
        if (!held.delete(off)) return
        off()
        if (held.size === 0) moduleAuthReleases.delete(module)
      }
    },
  })
  // **THE CONTENT STORE** (FR-PROVIDENT-ELECTRON-01, `D-634`): one store under `<userData>/content`, its four canonical
  // subdirectories created on first write. The reconstruction is STARTED here and NOT awaited: it reads what a previous run
  // left, rebuilds the index and quarantines a unit whose hash no longer matches, and no boot step waits on a repair.
  const contentStore = createContentStore({ root: join(app.getPath('userData'), 'content') })
  void contentStore.reconstruct()
  // **THE SCOPED SUITE CREDENTIAL AND THE INGESTION ROUTE** (FR-PROVIDENT-ELECTRON-01, `D-636`/`D-637`): the credential file
  // lives beside the agent tokens under `<userData>/auth`, the provider writes through the content store's `putGraph`, and
  // the route is mounted on THIS host's own MCP listener and nowhere else (`D-632`: no public surface exists).
  const scopedCredentials = createScopedCredentialStore({ userData: app.getPath('userData') })
  const ingestionProvider = createIngestionProvider({ content: contentStore })
  const ingestionRoute = createIngestionRoute({ credentials: scopedCredentials, provider: ingestionProvider })
  // **THE ADMIN REGISTRY, ON THIS HOST'S OWN IPC** (FR-PROVIDENT-ELECTRON-01, `D-644`): the operator chose the desktop shape, so
  // the registry is dispatched over IPC and there is no admin route. Every attempt is one row on the ONE audit trail
  // (`auth/audit.jsonl`), and the authority — the roles and the re-authentication instant — is read from the auth service at the
  // handler, so the renderer supplies a path and a method and nothing else.
  const adminRegistry = createAdminRegistry({
    audit: (row) => {
      const act = row.operation === 'dispatch' || row.operation === 'dispatch-refused'
        ? 'admin.dispatch'
        : row.operation === 'register-route' || row.operation === 'register-panel' ? 'admin.register' : 'admin.unregister'
      appendAuthAudit(app.getPath('userData'), {
        at: new Date(row.at).toISOString(),
        act,
        by: { kind: 'session', subject: row.principalRef },
        outcome: row.outcome === 'committed' ? 'ok' : 'refused',
        ...(row.refusal === undefined ? {} : { reason: row.refusal }),
        ...(row.routeId === undefined ? {} : { id: row.routeId }),
      })
    },
  })
  const moduleHost: ModuleHost = {
    store: appStore,
    authFor: authForModule,
    appVersion,
    // **THE MAIN HALF'S STORE ASKS THE WRITER WHETHER A TURN IS IN FLIGHT** (`D-467`): a listener body's write is
    // `reentrant-call`; a tool handler's and an activation's are the ordinary journaled turns.
    reentrant: () => moduleChannel.reentrant(),
    appNamespace,
    appBranding: (branding) => {
      appliedBranding = branding
      applyAppBranding()
    },
    nodeFor: (module, descriptor) => {
      ssrHost ??= createSsrHost({ envelope: demoEnvelope() })
      return ssrHost.nodeFor(module, descriptor)
    },
    // **THE HOST'S ONE STORAGE FACTORY** (`C-18`, `D-403`): the app's user-data directory, under which the door places
    // `<root>/modules/<module>/<name>`. The module never names a path; it names a root the operator reviewed. **THE FACTORY
    // IS HERE, NOT IN `activation.ts`**, so the activation graph (which the renderer's bundle reaches) imports no fs.
    storageFor: (manifest) => storageTable(manifest.capabilities, { root: app.getPath('userData'), module: manifest.name }),
    // **THE CONTENT DOOR IS THE STORE'S OWN, BOUND TO THE MODULE** (FR-PROVIDENT-ELECTRON-01, `D-634`): one store under
    // `<userData>/content`, built before the first activation, its index rebuilt from the tree by `reconstruct()` (a unit
    // whose hash no longer matches is QUARANTINED, never silently served). The door stamps `sourceModule` and reads only the
    // module's own units; the public projection reaches the same store through `provider`, where the visibility gate is.
    contentFor: (module) => contentStore.doorFor(module),
    // **THE HOST'S ONE PICKER** (`C-23`, `D-413`): Electron's own dialog, shown over the app — the module names the dialogue, the
    // operator picks, and the table holds the grant. A cancel answers an empty list, which is a CANCEL and not an error.
    dialogueFor: (manifest) => dialogueTable(manifest.capabilities, {
      open: async (kind) => {
        // **THE THREE KINDS, AND THE SAVE FORM IS ELECTRON'S OWN** (`D-420`): a `save` dialogue shows the operator's save
        // dialog and answers the ONE path chosen (an empty list is still a cancel); the other two keep the open dialog.
        if (kind === 'save') {
          const answer = await dialog.showSaveDialog({})
          return answer.canceled || answer.filePath === undefined || answer.filePath === '' ? [] : [answer.filePath]
        }
        const answer = await dialog.showOpenDialog({
          // **A `directory` PICK IS ONE ROOT** (`D-421`): the dialogue's grant is the picked root and the handle's paths are
          // relative to it, so the dialog offers one directory; a `file` pick may still choose several.
          properties: kind === 'directory' ? ['openDirectory'] : ['openFile', 'multiSelections'],
        })
        return answer.canceled ? [] : answer.filePaths
      },
    }),
    sendRegistration,
    // **THE SERVICE SUPERVISOR'S HOST DATA** (`D-599`, FR-25): the roots a `cwd` resolves against, the operator policy read
    // above, and the vault read an override's `auth.secretRef` uses. The supervisor starts/waits/stops the declared lifecycle.
    serviceFor: (manifest) => createServiceSupervisor({
      module: manifest.name,
      capabilities: manifest.capabilities,
      config: servicePolicy.config,
      roots: { app: appRootOf(import.meta.url), userData: app.getPath('userData') },
      emit: (name, data) => moduleChannel.eventsFor(manifest.name).emit(name, data),
      log: (line, detail) => console.error(`[provident-main] module: ${manifest.name}: ${line}`, detail),
      readSecret: (key: string) => vault.open(key),
      // **THE CONTROL KEY'S PRIVATE HALF** (FR-FOUNDATION-01): the panel seals it under `control:<kid>`; the runtime reads
      // it only on the way to a `controlAuth`. The public half is the operator file's.
      readControlKey: (kid: string) => vault.open(`control:${kid}`),
    }),
    log: (line: string, detail?: unknown): void => {
      console.error(`[provident-main] module: ${line}`, detail)
    },
    // **THE ACTIVATION SINK** (`D-330`): every change to the activator set — an install, a deactivation, a move —
    // re-publishes the live surface from the set, so a `disabled` row and a provision move take effect at their OWN
    // instant instead of at an unrelated composition's.
    onActivationChanged: () => {
      // **THE ROLE SET FOLLOWS THE MODULE SET** (`D-567`): a newly active module may declare a role or ask for setup.
      authService.refresh()
      // **THE TOOL SUBSCRIPTIONS FOLLOW THE SET** (`D-371`) **AND THE SESSION'S GATES** (`D-569`): one per effective
      // `module:<n>.<t>`, and no stale one.
      moduleChannel.syncTools(effectiveToolNames())
      // **AND THE EVENT SUBSCRIPTIONS FOLLOW IT TOO** (`D-375`): a module no longer active loses its `on` handlers.
      const activeNames = new Set((modulePortRef?.activations() ?? []).map((activation) => activation.name))
      moduleChannel.syncModules([...activeNames])
      for (const [name, releases] of moduleAuthReleases) {
        if (activeNames.has(name)) continue
        for (const release of releases) release()
        moduleAuthReleases.delete(name)
      }
      publishDynamic?.()
    },
    // **THE SIXTH KEY'S SEAM** (`D-375`): the main ctx's `events` is the channel's bus, bound per module.
    events: {
      emit: (module, name, data) => moduleChannel.eventsFor(module).emit(name, data),
      on: (module, name, fn) => moduleChannel.eventsFor(module).on(name, fn),
    },
    // **THE CO-EFFECT FACTS AT THE RAISE** (`D-331`): the app's three stores answered in one thunk — the ACTIVE modules and
    // the addresses their listeners provisioned (the executor's own set), the registry's declared panes and groups, and the
    // foundation's groups. A move that changes any of them re-resolves its dependents against THIS answer.
    facts: () => {
      const active = modulePort.activations()
      return {
        modules: active.map((activation) => ({ name: activation.name, version: activation.version })),
        addresses: active.flatMap((activation) => activation.listeners.map((listener) => listener.address)),
        panes: [...(moduleRegistry?.declaredPaneIds() ?? DECLARED_PANE_IDS)],
        // **THE ENABLED SET, NOT THE DECLARED ONE** (`D-332`): a group co-effect is satisfied when the group is ON.
        groups: liveGroupFacts?.() ?? [],
        // **THE REGISTRY'S PLACEHOLDER DOMAIN, READ AND NOT HARD-CODED** (`D-12b`, `D-351`): it was `[]`, so a module
        // declaring a placeholder co-effect could never activate. **THE FOUNDATION'S FOUR ARE NOT IN THIS ANSWER YET**:
        // `PLACEHOLDER_IDS` lives in the renderer's isolated-graph module, and seeding them into the main registry is a
        // named follow-up — a module that depends on another MODULE's placeholder activates from this line; one that
        // depends on the foundation's four still waits for that seed.
        placeholders: [...(moduleRegistry?.declaredPlaceholders() ?? [])],
      }
    },
  }
  /** **THE ONE PORT THE TRANSPORT IS HANDED** — `install` is the delivery's activation, `activations()` the published names
   *  and `invoke` the door a composed name's call returns through. One object, two answers, so the published set and the
   *  callable set can never describe two registries (`docs/L3/mcp-surface/design.md` §3, §5; `ASM-1`). */
  const modulePort = createModuleExecutor(moduleHost)
  modulePortRef = modulePort
  // **THE WRITER'S BINDING READER IS THE EXECUTOR'S PUBLIC `activations()`**, attached now that both objects stand: the
  // facade's handler records a firing by HANDLE, and the writer reads the activation that publishes it to learn the module
  // and whether the declaration names a `main` half (`docs/L3/module-channel/design.md` §3).
  moduleBindings = (): readonly Activation[] => modulePort.activations()
  /** **THE BOOT CENSUS IS A DELIVERY, AND IT RUNS BEFORE THE TRANSPORT COMPOSES ITS SET** (`D-316`): the rows the census
   *  loads are already installed-source records, so they enter the executor as the ONE table delivery it already declares
   *  (`docs/L2/module-system/interface.md` §2) rather than through a second activation path. A quarantined or disabled row
   *  is never in `status().loaded`, so the boot activates exactly what the census admits; a refused row is answered by the
   *  executor AS A VALUE and logged, never fatal (D-105). **THE ORDER IS THE POINT**: the composition reads
   *  `activations()` at construction (`registerTools`'s dynamic arm), so a census activated after `new
   *  ProvidentMcpServer` would be listed only after the next re-publish — the gap this route closes. */
  // **THE SHIPPED MODULES ARE SEEDED BEFORE THE CENSUS READS** (`S-26`'s shape (a), `D-326`; `S-28`'s subtraction route):
  // `npm run build` emits one JSON manifest per module under `dist/modules/`, and each is written as ONE census row when the
  // profile does not already hold it. **IDEMPOTENT BY NAME**: a standing row is skipped, so a disabled or updated module is
  // never re-seeded over. A malformed artifact is NAMED and the boot continues (`D-105`).
  {
    // **THE APP-OWNED DESCRIPTOR IS READ HERE, BEFORE THE SEED** (`UR-06`, `D-448`): `app.modules.json` may name
    // `modulesDir`, mark shipped rows `disable`d on a FRESH profile only, and choose `update: never|on-change`. A
    // malformed descriptor is NAMED and the boot continues with the default directory; a path outside the app root is
    // `app-modules-path-refused` and the default stands. The descriptor is deployment config, never a module capability.
    // **THE APP ROOT IS THE BUNDLE'S OWN, NOT `app.getAppPath()`**: this entry is spawned as
    // `electron dist/main/main.mjs` by the Electron battery, and Electron reports the SCRIPT's directory as the app path in
    // that shape. The package root is two directories above this artifact (`dist/main` -> the package), the same root the
    // old `new URL('../modules', import.meta.url)` reached for `dist/modules`. The descriptor lives at that root.
    const appRoot = appRootOf(import.meta.url)
    // **THE DEPTH ASSERTION, NAMED** (FR-20 P1, `D-538`): the census root is the bundle's two-level parent. If that root
    // carries no package.json, the reading below would silently fall back to an empty or wrong module dir; say so instead.
    if (!rootCarriesPackage(appRoot)) {
      console.error(`[provident-census] root-refused=${appRoot} — the bundle's two-level root carries no package.json`)
    }
    const census = appCensusFrom(appRoot)
    for (const refusal of census.refusals) {
      console.error(`[provident-main] app census: '${refusal.name}' refused — ${refusal.reason}`)
    }
    const artifacts = readModuleArtifacts(census.directory)
    // **THE ONE MACHINE-READABLE LINE** (FR-20 P1): stderr, never stdout — stdout is the stdio MCP transport's JSON-RPC
    // channel. `scripts/compose-runtime.mjs` writes the same digest and module map into `runtime/assembly.json`, so a
    // deployment diffs the boot against the tree it composed.
    console.error(
      `[provident-census] root=${appRoot} dir=${census.directory} descriptor=${census.descriptor.modulesDir} modules=${artifacts.length} digest=${moduleCensusDigest(artifacts)}`,
    )
    const freshProfile = moduleSurface.list().length === 0
    const seeded = seedModuleCensus(moduleSurface, artifacts, {
      update: census.descriptor.update,
      disable: census.descriptor.disable,
      fresh: freshProfile,
    })
    for (const refusal of seeded.refused) {
      console.error(`[provident-main] module seed: '${refusal.name}' refused — ${refusal.reason}`)
    }
    if (seeded.seeded.length > 0) console.error(`[provident-main] module seed: ${seeded.seeded.join(', ')}`)
    // **AN UPDATED ARTIFACT IS NAMED TOO** (`D-16`, `D-352`): a changed module is replaced in place, so the boot says so.
    if (seeded.updated.length > 0) console.error(`[provident-main] module seed: updated ${seeded.updated.join(', ')}`)
    if (seeded.disabled.length > 0) console.error(`[provident-main] module seed: disabled on a fresh profile — ${seeded.disabled.join(', ')}`)
  }
  const bootCensus = moduleSurface.status().loaded
    .map((name) => moduleSurface.get(name))
    .filter((record): record is ModuleRecord => record !== undefined)
  if (bootCensus.length > 0) {
    const verdicts = modulePort.install({
      kind: 'table',
      entries: bootCensus.map((record) => ({ name: record.name, source: record.source })),
    })
    for (const verdict of verdicts) {
      if (verdict.status === 'rejected') {
        console.error(`[provident-main] boot census: '${verdict.name}' refused — ${verdict.reason ?? '(no reason)'}`)
      }
    }
  }
  /** **THE REGISTRY IS CONSTRUCTED HERE, ONCE, OVER THE FOUNDATION'S LITERALS AND THE CENSUS'S OWN RECORDS** (`S-6`, `S-9`;
   *  `docs/L3/declaration-registry/design.md` §2): `ALL_TOOLS` is the tool domain's foundation half, the placeholder domain is
   *  main's to compose empty (`C-4`), and each census record is a carrier whose `capabilities` the projection reads. **THE
   *  BOOT NAMES WHAT IT REFUSED** (`D-105`): a duplicate id is a value and is logged here, never thrown. */
  const groupCarriers = bootCensus.map((record) => ({ name: record.name, capabilities: record.capabilities ?? {} }))
  /** **THE COMPOSED ZONE SET AT THIS INSTANT** (`D-433`): the foundation's four plus every carrier's own zones. A pane
   *  outside it is dropped from the pane domain and NAMED; the stored declaration is untouched, so a later carrier's zone
   *  seats it on the next composition. */
  const zonesOf = (carriers: readonly DeclarationCarrier[]): string[] =>
    [...DECLARED_ZONE_IDS, ...carriers.flatMap((carrier) => zoneIdsOf(carrier.capabilities))]
  const paneZoneDrops = (carriers: readonly DeclarationCarrier[], zones: readonly string[]): void => {
    for (const carrier of carriers) {
      for (const drop of droppedPaneZones(carrier, zones)) {
        console.warn(`[provident-main] pane '${drop.module}:${drop.paneId}' dropped — pane-zone-undeclared '${drop.zone}'`)
      }
    }
  }
  const bootZones = zonesOf(groupCarriers)
  paneZoneDrops(groupCarriers, bootZones)
  const registry = createRegistry(
    { pane: DECLARED_PANE_IDS, zone: DECLARED_ZONE_IDS, group: TOOL_GROUP_IDS, tool: ProvidentMcpServer.ALL_TOOLS, placeholder: FOUNDATION_PLACEHOLDER_IDS },
    groupCarriers.flatMap((carrier) => declarationsOf(carrier, bootZones)),
  ).registry
  moduleRegistry = registry
  /** **THE REGISTRY'S SOURCE** (`D-332`): a census change recomposes the registry over the LOADED rows and re-classifies
   *  the executor's modules against the fresh declarations. **ONE SIGNATURE GUARD**, so an unrelated app-state write costs a
   *  string compare and nothing else. **WHAT THIS DOES NOT REBUILD IS THE GATE'S GROUP RULE** — that rule is composed once at
   *  boot (`S-8`); a group declared by a POST-BOOT module is not in it (`AN-43`). */
  let lastCensusSignature = ''
  const censusSignature = (): string => {
    const rows = moduleSurface.status().loaded.map((name) => moduleSurface.get(name)).filter((record) => record !== undefined)
    return JSON.stringify(rows.map((record) => [record.name, record.version, record.capabilities ?? {}]))
  }
  lastCensusSignature = censusSignature()
  onCensusChanged = () => {
    const signature = censusSignature()
    if (signature === lastCensusSignature) return
    lastCensusSignature = signature
    const rows = moduleSurface.status().loaded
      .map((name) => moduleSurface.get(name))
      .filter((record): record is ModuleRecord => record !== undefined)
    const recomposedCarriers = rows.map((record) => ({ name: record.name, capabilities: record.capabilities ?? {} }))
    const recomposedZones = zonesOf(recomposedCarriers)
    paneZoneDrops(recomposedCarriers, recomposedZones)
    const rebuilt = createRegistry(
      { pane: DECLARED_PANE_IDS, zone: DECLARED_ZONE_IDS, group: TOOL_GROUP_IDS, tool: ProvidentMcpServer.ALL_TOOLS, placeholder: FOUNDATION_PLACEHOLDER_IDS },
      recomposedCarriers.flatMap((carrier) => declarationsOf(carrier, recomposedZones)),
    )
    for (const refusal of rebuilt.refused) {
      console.warn(`[provident-main] declaration: '${refusal.subject}' refused — ${refusal.reason}`)
    }
    moduleRegistry = rebuilt.registry
    // **AND THE GATE'S RULE, WHICH WAS COMPOSED AT BOOT** (`D-333`, `AN-43`): a group a POST-BOOT module declares must be in
    // the live rule, or its tools fall to the `module` group and its own group can never gate them. ONE composition, the
    // same inputs the boot used, over the rows that stand now.
    const nextRule = composedGroupRule(
      foundationGroupRule,
      rebuilt.registry.declaredGroups(),
      rows.map((record) => ({ name: record.name, capabilities: record.capabilities ?? {} })),
    )
    for (const refusal of nextRule.refused) {
      console.error(`[provident-main] group domain: '${refusal.subject}' refused — ${refusal.reason}`)
    }
    applyGroupRule?.(nextRule.rule)
    modulePort.reclassify()
  }
  /** **THE GATE'S COMPOSED RULE, BUILT FROM THE SAME TWO INPUTS** (`S-8`, `group-domain.md` §3): the registry's set for
   *  `groups()`, and the carriers' `capabilities.groups` for the membership. **THE BOOT NAMES WHAT IT REFUSED** (`D-105`):
   *  an overstated membership or a tool in two groups is a value, logged here and never thrown. */
  const composed = composedGroupRule(foundationGroupRule, registry.declaredGroups(), groupCarriers)
  for (const refusal of composed.refused) {
    console.error(`[provident-main] group domain: '${refusal.subject}' refused — ${refusal.reason}`)
  }
  // **THE EXCLUSION RECORD IS INITIALIZED TO `'mcp-enabled'` AT THIS CONSTRUCTION SITE** (`D-19`, `§2.1` item 4): the
  // gate's constructor sets the boot terminal, no file is read for the state, and this object's construction is where
  // that happens — the gate itself moved here (`S-8`) and the initialization moved with it.
  const gate = new SecurityGate({ token: persisted.token, enabled: persisted.enabled, allowGuest: persisted.allowGuest, groups: composed.rule })
  // **THE SECOND INSTANT OF THE VIEW REPAIR** (`AN-31`'s fix (a)): the creation's pass wrote the foundation's records inside
  // `createProfileStore`; this pass mints the records the composed set names and the families still lack — the module panes
  // and zones the census declared — and it adds nothing where nothing is missing. A value is logged, never thrown (`D-105`).
  // **THE TAB-TEMPLATE POINT'S OWNER PASS** (`S-19`'s owed call site, `AN-35`'s shape (a)): a template's key is seated by
  // writing its ROW, and `order-names-its-tabs`' `'seat'` repair does the ordering — so the module contributes the facts and
  // this module performs the write (`ASM-TT-1`). Its constraints are registered through the store's own `addConstraint`
  // (`S-23`'s inverse). A value is logged, never thrown (`D-105`).
  // THE ONE-LINE OPTIONS PASS (§2.8 item 3): the server's construction options receive the
  // re-pointed module surface — the module tools' REPLY SHAPES are UNCHANGED.
  // **AND THE `data` SURFACE IS HANDED THE BOOT'S OWN STORE** (D-79, D-80): `centralStore` was constructed above
  // (`:132`), and without this handle the surface opens a SECOND instance on the same
  // `provident-profile.json` — its own register, its own journal, one file, and every flush from it discards what the
  // other instance wrote (measured 2026-11-02). Two instances are the ruling's whole number, so the handle is passed
  // and the surface constructs nothing — **and now it CANNOT**: `DataSurfaceOptions.store` is required and the
  // fallback construction is deleted, so this line is the surface's only source of an instance (D-80).
  // **THE DECLARED ROOTS ARE ONE ARRAY AND TWO SURFACES READ IT** (`D-355`, `D-357`): the profile surface guards a
  // write at a crossing's root, and the same pairs cross to the renderer so its realm surface guards the same roots
  // when the families move (Stage 1). One spelling here, so the two guards cannot drift (D-53).
  const dataDeclaredRoots = [...tabsDeclaredRoots(), ...viewDeclaredRoots()]
  /** **EVERY MODULE FAMILY'S ROOT JOINS THE REALM'S DECLARED SET** (`D-469`): the agent may read a family and, where the
   *  declaration says `module+agent`, write it. The census is read per call, so a family installed after boot is routable
   *  at its own root without a restart. The family's tier is its declaration's (`durable` asks for `file`). */
  const moduleFamilyRoots = (): readonly DataDeclaredRoot[] =>
    moduleSurface.list().flatMap((record) =>
      (record.capabilities?.families ?? []).flatMap((family) => {
        const root = typeof family?.root === 'string' ? family.root : ''
        if (root === '') return []
        return [{ address: [root] as const, tier: family.durable === true ? 'file' as const : 'mem' as const }]
      }))
  // **THE REALM ARMS ONCE ITS DATA/VIEW HANDLERS STAND** (`D-359`): a boot with no renderer answers `no-store-host` at once.
  let realmArmed = false
  ipcMain.on(IPC_REALM_ARMED, () => { realmArmed = true })
  const profileDataSurface = createDataSurface({ profileDir: app.getPath('userData'), store: appStore, declaredRoots: [] })
  // **THE WIDENED ANSWER SITE** (`D-355`): the `host` member dispatches to the profile surface or to the renderer's
  // store behind one main→renderer pair. The port is the composition's transport only; the id, the bounded wait and the
  // two named refusals are the module's (`src/main/data/realm-port.ts`).
  const dataSurface = createDataRouter({
    profile: profileDataSurface,
    // **A GETTER, NOT A SNAPSHOT** (`D-469`): the module families are read at the call, so a late install's root is routable.
    realmRoots: () => [...dataDeclaredRoots, ...moduleFamilyRoots()],
    realm: createRealmDataPort({
      canSend: () => realmArmed && channelWindow !== null && !channelWindow.isDestroyed(),
      send: (request) => channelWindow?.webContents.send(IPC_REALM_DATA_REQUEST, request),
      onReply: (handler) => {
        ipcMain.on(IPC_REALM_DATA_REPLY, (_event, reply: RealmDataReply) => handler(reply))
      },
    }),
  })
  // **THE VIEW COMMITS' PAIR** (`D-359`): the bridge's four moved-family routes forward to the renderer's realm record; the
  // payload and the answer are the record's own.
  const realmTabsPort = createRealmTabsPort({
    canSend: () => realmArmed && channelWindow !== null && !channelWindow.isDestroyed(),
    send: (request) => channelWindow?.webContents.send(IPC_REALM_TABS_REQUEST, request),
    onReply: (handler) => {
      ipcMain.on(IPC_REALM_TABS_REPLY, (_event, reply: RealmTabsReply) => handler(reply))
    },
  })
  const realmViewPort = createRealmViewPort({
    canSend: () => realmArmed && channelWindow !== null && !channelWindow.isDestroyed(),
    send: (request) => channelWindow?.webContents.send(IPC_REALM_VIEW_REQUEST, request),
    onReply: (handler) => {
      ipcMain.on(IPC_REALM_VIEW_REPLY, (_event, reply: RealmViewReply) => handler(reply))
    },
  })
  // **AND THE SURFACE IS NAMED ONCE HERE BECAUSE THE FIVE ROUTES ARE ANSWERED FROM IT** (`D-112`; `interface.md` §5): the
  // handlers below and the server's option are the SAME object, so a bridge request and a `provident.data.*` tool call
  // reach one adapter and cannot carry two answers. Nothing else about the options pass moves — it is still ONE line, the
  // exception's `E-3` claim, with `dataSurface` passed by name instead of constructed in it.
  // **AND `modulePort` REPLACES `router` ON THE SAME LINE** (`design.md` §2's two option rows): the transport's dynamic
  // half is the PORT and no router is passed, so no second source stands behind the composition (`ASM-1`).
  const mcp = new ProvidentMcpServer({
    backend, transport, port, gate, moduleStore: publishedModuleSurface, modulePort, dataSurface,
    // **THE TOOL GATE READS THE MODULE'S WHOLE DECLARATION** (`D-579`): the census store above is the app session's view,
    // while an MCP connection's authority is its own (stdio operator; HTTP token-or-guest).
    authCapabilities: (name) => moduleSurface.get(name)?.capabilities,
    // **A PER-USER AGENT TOKEN IS THE HTTP CONNECTION'S AUTHORITY** (A5b; scoped in 0.2.1): the auth service verifies the
    // bearer and answers its roles plus tool-group scope; no match (or no bearer at all) falls back to the security gate's
    // own token, then guest. The scheme is read case-insensitively (FR-24 `P10`), so `bearer`/`BEARER` are the same credential.
    httpAgentRoles: (headers) => {
      const bearer = bearerToken(headers as never)
      return bearer === undefined ? null : authService.agentAuthority(bearer)
    },
    // **THE AGENT'S READ OF THE BROKER** (`D-374`): the channel's one journal, read at the request's turn.
    brokerJournal: (query) => moduleChannel.journal(query),
    // **THE AGENT'S WINDOW ACTS** (`D-431`): the menus route's ONE switch, with the action named by the tool. `trusted: true`
    // is the MCP arm's own admission — the tool's schema has already narrowed the name to the four non-destructive acts, and
    // `menuRoleAnswer` performs the same operations a person's click does. No key, no synthetic event, no graph node.
    windowAct: (action) => menuRoleAnswer(action, true),
    // **THE ONE NON-PUBLIC INGESTION ROUTE** (`D-637`): `POST /channel/ingest/<module>/pushGraph`, behind a scoped suite
    // credential, on the loopback listener this composition already owns.
    ingestion: ingestionRoute,
  })
  streamServer = mcp
  // THE SINK'S OTHER HALF (`D-330`): the ONE re-registration act, named at the site that owns the server.
  publishDynamic = () => {
    mcp.syncPublishedTools()
  }
  // **THE CROSSING'S FACTS AND THE POST-GATE PASS** (`D-332`): the enabled set is the LIVE gate's (`applyGatePatch` replaces
  // the instance), and the boot census — which ran before the gate — is re-classified now that the group facts can answer.
  // A module whose group co-effect names an enabled group activates here; one naming a disabled group stays admitted and
  // inactive, and the `security.set` handler's own re-classify moves it when the group flips.
  liveGroupFacts = () => [...mcp.gate.enabled]
  applyGroupRule = (rule: GroupRule) => {
    mcp.setGroupRule(rule)
  }
  modulePort.reclassify()
  // `§0A` item 1 (the `A-1` ruling) — NO RE-POINT IS OWED HERE ANY MORE. The landed `R-2` re-point
  // existed because the store consulted a reader `main` had to keep aimed at the LIVE server
  // (`mcp-server.ts`'s `get gate()`). Neither half of that exists now: the retired store is gone
  // (D-16), and the STATIC HOLDER's ONE writer is the surface module constructed above — not the
  // server's `applyExclusion`, which only ENFORCES. So there is nothing to re-point, no window in
  // which the record and the operator could disagree, and no second home and no second writer.

  // The manual-UI settings IPC: the surface module owns the config and re-patches the MCP server's
  // tool-gating from its own subscription when the record changes; the three handlers below only
  // delegate to it. This is manual-UI-ONLY — it is NOT reachable over an MCP tool (the MCP tool
  // handlers never route to it), so an agent cannot grant itself capabilities.

  /* ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
   * THE TIER-1 CHANNEL HANDLERS ARE DELETED FROM THIS SITE (`D-93`; `D-78`'s purge, `D-90`'s clause (3)).
   *
   * **WHAT STOOD HERE — TWO HANDLERS, ELEVEN LINES AND A SIXTEEN-LINE PROJECTION LOOP BETWEEN THEM.** `STORE_FILE_GET` was
   * the Y-1 boot hand-off: it copied `settingsSurface.state().rows` into a `{name, value}[]` for the renderer's frozen
   * store to hydrate from. `STORE_FILE_PUT` was the Y-2 commit wire: it parsed the incoming STABLE-JSON translation of the
   * frozen graph, walked `Object.keys(...)` keeping every spelling that `startsWith('file.')`, and made ONE
   * `settingsSurface.commit(projected)` of them — the renderer's `file.*` projection persisted into the secure crossing's
   * `['operator-app-state']` rows. That projection is the "legacy content inside an intended store" `D-78`'s inventory named,
   * and both handlers existed for it alone.
   *
   * **WHAT SURVIVES, AND WHY IT IS NOT THE SAME SUBJECT.** `settingsSurface.state()` and `settingsSurface.commit()` STAY
   * BESIDE THIS HEADSTONE AND ARE NOT THIS PASS'S TO DELETE: they are ALSO the MODULE REGISTRY's path — every read and
   * every write of the `ModuleStore` object literal below goes through them (`state().rows`, `commit(rowsWith(...))`,
   * `commit(modulePayloadWith(...))`, the remove arm, `attach(mcp)`), which is `D-81`'s landed arrangement. `D-90`'s clause
   * (3) measured this before it ruled: *"Nothing on the main side exists only for it except the two handlers, the
   * projection loop and the two preload members"*. So the deletion is those and exactly those.
   *
   * **AND NOTHING ON THE MAIN SIDE EVER READ WHAT THE PROJECTION WROTE**: the rows landed at `['operator-app-state']` and
   * were served back only to the renderer's own store, which the renderer has now stopped reading. The secure crossing's
   * three declarations (`operator-record` · `operator-settings` · `operator-app-state`) stand, and the address keeps its
   * real writers — the module registry's.
   * ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════ */

  // PAR-9 — the GET response record is EXTENDED ADDITIVELY by the declared `exclusion` member (the
  // landed `write` member's precedent below): the member is NEVER absent on a read.
  // **THE CARRIER IS THE SURFACE MODULE'S ANSWER (exception §2 E-3; D-17).** The gate-6 `F-1`
  // hazard the landed wording worked around — a handler closing over a since-REPLACED gate instance
  // — stays closed STRUCTURALLY and one layer further out: `read()` mints both additive members
  // from ONE reading of the instance's row, so `read` (`null` iff the answer was minted while the
  // pair stands at `mcp-enabled`, the closed refusal otherwise) and `exclusion` cannot carry two
  // states in one response. They remain mutual inverses on one axis and NEITHER is substituted for
  // the other (`§3.4`). THIS FILE NOW READS NO STORE AND NO HOLDER: the surface module holds the
  // one reference and patches the gate through this file's own sink methods (ASM-4 — and the HOLDER
  // that clause named, `src/main/tier4-state.ts`, is DELETED at `D-117`, its projection having been
  // read by no file under `src/`), while `mcp.gate` remains the ENFORCEMENT path's accessor. `main`
  // supplies STATE, never the DECISION.
  // THE TAB RECORD'S TWO CHANNELS (L2 §2): a whole-record read takes no argument, and a commit names its tab.
  // The surface's shape arm answers `malformed-row` before any store verb; nothing here inspects the argument.
  ipcMain.handle(IPC_TABS_READ, () => realmTabsPort.request('read', []))
  ipcMain.handle(IPC_TABS_COMMIT, (_event, row: unknown) => realmTabsPort.request('commit', [row]))
  ipcMain.handle(IPC_TABS_REMOVE, (_event, id: unknown) => realmTabsPort.request('remove', [id]))
  // **THE VIEW RECORD'S SIX CHANNELS (D-87, D-91, D-97, D-132, L2 §2)**: a whole-view read takes no argument; a pane commit names
  // a pane id and a geometry and never a path; a zone commit names
  // a zone id and the members it carries, and the crossing composes the family; **the appearance commit hands the ACT —
  // the setting the authored control produced and the caller-held attribute name — and composes NOTHING**, because the
  // crossing's own pair resolves it inside that commit and the declaration never crosses this channel; and the drag pair
  // hands the gesture's placement and its ending — one whole value at `temp`, and a delete that ends it. The surface's shape
  // arms answer `malformed-pane`/`malformed-zone`/`malformed-theme` before any store verb; nothing here
  // inspects an argument.
  ipcMain.handle(IPC_VIEW_READ, () => realmViewPort.request('read', []))
  ipcMain.handle(IPC_VIEW_PANE_COMMIT, (_event, id: unknown, geometry: unknown) => realmViewPort.request('commitPane', [id, geometry]))
  ipcMain.handle(IPC_VIEW_ZONES_COMMIT, (_event, id: unknown, zone: unknown) => realmViewPort.request('commitZones', [id, zone]))
  ipcMain.handle(IPC_VIEW_THEME_COMMIT, (_event, token: unknown, attributeName: unknown) => realmViewPort.request('commitTheme', [token, attributeName]))
  ipcMain.handle(IPC_VIEW_DRAG_COMMIT, (_event, id: unknown, geometry: unknown) => realmViewPort.request('commitDrag', [id, geometry]))
  ipcMain.handle(IPC_VIEW_DRAG_CLEAR, () => realmViewPort.request('clearDrag', []))
  // ═══ THE FIVE `data.*` ROUTES' ANSWER SITES (`D-112`; `docs/L2/central-data/interface.md` §5) ═══
  // Each hands the caller's argument object to the module's adapter UNTOUCHED and answers §2's shape verbatim, so the
  // bridge route and the `provident.data.*` tool of the same name are ONE answer site — the property the MCP
  // registrations already state from their own side (`src/main/mcp-server.ts`'s five rows). Nothing here inspects an
  // argument: the surface's own arms refuse a malformed call BY NAME, and a `main.ts` that validated first would be a
  // second authority over the register's declared members (`interface.md` §1).
  // **NO CHANGE PUSH IS TAKEN HERE, AND THAT IS THE ROUTE'S SHAPE RATHER THAN AN OMISSION** (`types.ts`'s constant block
  // carries the reason): a write at a declared family root is delivered by THAT family's listener, and this module renders
  // nothing, so no `data.*` delivery exists to register. **AND NO FRAME GUARD IS ADDED, WHICH IS THE SAME RULE READ ON THE
  // SITES BESIDE THEM**: every handler in this file — the tab record's three, the view record's six, the secure crossing's
  // four and the module registry's two — discards its `IpcMainInvokeEvent` and checks no sender, so a guard here would be
  // the only one in the file and would make one crossing stricter than its siblings; `bridge-route.test.ts` asserts the
  // absent member and the absent guard together, over comment-elided code.
  ipcMain.handle(IPC_DATA_READ, (_event, args: unknown) => dataSurface.read(args))
  ipcMain.handle(IPC_DATA_WRITE, (_event, args: unknown) => dataSurface.write(args))
  ipcMain.handle(IPC_DATA_DELETE, (_event, args: unknown) => dataSurface.delete(args))
  ipcMain.handle(IPC_DATA_LIST, (_event, args: unknown) => dataSurface.list(args))
  ipcMain.handle(IPC_DATA_JOURNAL, (_event, args: unknown) => dataSurface.journal(args))
  // **THE UNDO'S SIXTH CHANNEL** (`D-427`): the operator's authored history view calls it; the surface answers, and the
  // handler composes nothing.
  ipcMain.handle(IPC_DATA_ROLLBACK, (_event, args: unknown) => dataSurface.rollback(args))
  // **THE REALM IMAGE PAIR** (`D-354` §2a; `D-357`): the profile holds the renderer store's whole image at the reserved
  // record `['realm']`. The read answers the literal or `null`; the save answers the store's own `{success, message}`.
  // Neither handler inspects a frame, exactly as the five `data.*` sites beside them (`BR-10`'s sibling rule).
  ipcMain.handle(IPC_REALM_IMAGE_READ, () => readRealmImage(appStore))
  ipcMain.handle(IPC_REALM_IMAGE_SAVE, (_event, image: unknown) => saveRealmImage(appStore, image))
  // **THE OVERLAY'S PUSH** (`D-354` §2c, `D-359`): the renderer owns the theme, so it hands the resolved pair. A malformed
  // or absent pair writes nothing and throws nothing; a destroyed window is the push loops' own guard.
  // **THE REALM VIEW DELIVERY REACHES THE PRELOAD'S `view.onChanged`** (`D-359`): the renderer sends on a realm-only channel
  // and main re-broadcasts on the view crossing's existing one, so a driver's subscription sees a moved record.
  ipcMain.on(IPC_REALM_VIEW_CHANGED, () => {
    if (channelWindow !== null && !channelWindow.isDestroyed()) channelWindow.webContents.send(IPC_VIEW_CHANGED)
  })
  // **THE REALM TAB DELIVERY REACHES THE PRELOAD'S `tabs.onChanged`** (`D-361`).
  ipcMain.on(IPC_REALM_TABS_CHANGED, () => {
    if (channelWindow !== null && !channelWindow.isDestroyed()) channelWindow.webContents.send(IPC_TABS_CHANGED)
  })
  ipcMain.handle(IPC_REALM_OVERLAY, (_event, pair: unknown) => {
    if (pair === null || typeof pair !== 'object') return
    const color = (pair as { color?: unknown }).color
    const symbolColor = (pair as { symbolColor?: unknown }).symbolColor
    if (typeof color !== 'string' || typeof symbolColor !== 'string') return
    if (channelWindow !== null && !channelWindow.isDestroyed()) channelWindow.setTitleBarOverlay({ color, symbolColor })
  })
  // **THE OPERATOR'S SERVICE STATUS IS A READ** (`D-599`/`D-601`, FR-25): admin-gated, state/endpoint/exit/probe/digest/logs.
  ipcMain.handle(IPC_SERVICE_STATUS, () => authService.status().session.roles.includes('admin') ? serviceStatus() : [])
  // **THE IN-APP APPROVAL WRITE** (`D-601`): the isolated settings panel's one act. Admin-gated in MAIN, never by a renderer
  // claim; the policy file is written atomically, the live supervisors re-read it, and the answer is the fresh status.
  ipcMain.handle(IPC_SERVICE_POLICY, async (_event, payload: { module?: unknown; service?: unknown; action?: unknown } | undefined) => {
    if (!authService.status().session.roles.includes('admin')) {
      return { status: 'refused', reason: 'auth-forbidden', message: 'only an admin may change the service policy' }
    }
    const module = typeof payload?.module === 'string' ? payload.module : ''
    const service = typeof payload?.service === 'string' ? payload.service : ''
    const action = payload?.action
    if (action !== 'enable' && action !== 'disable' && action !== 'approve') {
      return { status: 'refused', reason: 'service-config-malformed', message: 'the action is enable, disable or approve' }
    }
    const declaration = moduleSurface.get(module)?.capabilities?.services?.find((held) => held.name === service)
    if (declaration === undefined) {
      return { status: 'refused', reason: 'service-unknown', message: `no admitted module '${module}' declares '${service}'` }
    }
    const acted = servicePolicyAction(servicePolicy.config, module, declaration, action)
    if (acted.refusal !== undefined) {
      return { status: 'refused', reason: 'service-config-malformed', message: acted.refusal }
    }
    const wrote = writeServiceConfig(app.getPath('userData'), acted.config)
    if (!wrote.ok) {
      return { status: 'refused', reason: 'service-config-malformed', message: wrote.reason }
    }
    servicePolicy = { config: acted.config }
    void refreshServicePolicy(acted.config)
    return { status: 'answered', services: serviceStatus() }
  })
  // **THE CAPABILITY POLICY'S PANEL ACT** (FR-FOUNDATION-01, D-26): approve the service-level snapshot (the host computes the
  // digest) and provision the operator control key (the public half in the file, the private half sealed in the vault). No MCP
  // tool reaches either arm; the admin session is read in MAIN.
  ipcMain.handle(IPC_SERVICE_CAPABILITY, async (_event, payload: { service?: unknown; action?: unknown; audience?: unknown; scope?: unknown; keyIdRef?: unknown; allowedModules?: unknown } | undefined) => {
    const session = authService.status().session
    if (!session.roles.includes('admin')) {
      return { status: 'refused', reason: 'auth-forbidden', message: 'only an admin may approve a capability policy' }
    }
    const service = typeof payload?.service === 'string' && payload.service !== '' ? payload.service : ''
    if (service === '') return { status: 'refused', reason: 'service-config-malformed', message: 'the service name is required' }
    const approvedBy = session.identity?.subject ?? 'admin'
    const approvedAt = new Date().toISOString()
    if (payload?.action === 'provision-control-key') {
      const pair = generateControlKeyPair()
      const kid = `control-${service}-${randomUUID().slice(0, 12)}`
      const sealed = await vault.seal(`control:${kid}`, pair.privateKey)
      if (!sealed) return { status: 'refused', reason: 'auth-not-configured', message: 'the vault refused the control key' }
      const next = withControlKey(servicePolicy.config, service, {
        kid,
        publicKey: pair.publicKey,
        notBefore: approvedAt,
        approvedBy,
        approvedAt,
      })
      const wrote = writeServiceConfig(app.getPath('userData'), next)
      if (!wrote.ok) return { status: 'refused', reason: 'service-config-malformed', message: wrote.reason }
      servicePolicy = { config: next }
      void refreshServicePolicy(next)
      return { status: 'answered', services: serviceStatus() }
    }
    if (payload?.action === 'rotate-capability-key') {
      const rotated = await rotateCapabilityKey(service)
      if (!rotated.ok) return { status: 'refused', reason: 'capability-control-unavailable', message: rotated.reason ?? 'the live runtime refused the rotation' }
      return { status: 'answered', services: serviceStatus() }
    }
    if (payload?.action === 'approve') {
      const audience = typeof payload.audience === 'string' ? payload.audience : ''
      const scope = typeof payload.scope === 'string' ? payload.scope : ''
      const keyIdRef = typeof payload.keyIdRef === 'string' ? payload.keyIdRef : ''
      const allowedModules = Array.isArray(payload.allowedModules) && payload.allowedModules.every((entry) => typeof entry === 'string')
        ? (payload.allowedModules as string[])
        : null
      if (audience === '' || scope === '' || keyIdRef === '' || allowedModules === null) {
        return { status: 'refused', reason: 'service-config-malformed', message: 'audience, scope, keyIdRef and the module allowlist are required' }
      }
      const acted = capabilityPolicyAction(servicePolicy.config, service, { audience, scope, keyIdRef, allowedModules, approvedBy, approvedAt })
      if (acted.refusal !== undefined || acted.config === undefined) {
        return { status: 'refused', reason: 'service-config-malformed', message: acted.refusal ?? 'the policy is malformed' }
      }
      const wrote = writeServiceConfig(app.getPath('userData'), acted.config)
      if (!wrote.ok) return { status: 'refused', reason: 'service-config-malformed', message: wrote.reason }
      servicePolicy = { config: acted.config }
      void refreshServicePolicy(acted.config)
      return { status: 'answered', services: serviceStatus() }
    }
    return { status: 'refused', reason: 'service-config-malformed', message: 'the action is approve or provision-control-key' }
  })
  // **THE SECURITY RECORD'S READ** (`D-106`): the one GET; its answer is `settingsSurface.read()`'s, which carries
  // `exclusion` beside the record (the SET handler below carries it beside the receipt).
  ipcMain.handle(IPC_SECURITY_GET, () => settingsSurface.read())
  ipcMain.handle(IPC_SECURITY_SET, (_event, patch: { token?: string | null; groups?: string[]; disable?: string[]; allowGuest?: boolean; maxJournalLength?: number | null }) => {
    // THE RECEIPT'S ADDITIVE DELIVERY (§2.3 items 2/4 — the C-11 NON-BREAKING reading, G3
    // 2026-10-03): the ANSWER is the post-state settings extended by the declared member `write` —
    // `{ ...settings, write }`, a SUPERSET of the old resolution (a reader typed to the old shape
    // continues to typecheck and reads identically). The `write` member is NEVER absent on a SET
    // answer: the surface just performed a write (totality, P-SE-TP-1). `§2.1` item 3 `T-5` /
    // `PAR-9` — the SET is NOT a transition site: the answer carries the SAME additive `exclusion`
    // member BESIDE the landed `write`, minted from the same post-state reading, so the state is
    // untouched by an unrelated write.
    //
    // AND THIS HANDLER RE-PATCHES NO GATE: the re-patch rides the surface module's OWN subscription,
    // inside the write, so the gate already holds the granted groups when this answer is minted and
    // no second edge exists (D-17; design §3, §6).
    const answer = settingsSurface.set(patch)
    // **THE CROSSING'S SOURCE** (`D-332`): the write re-patched the gate, so the group facts moved — re-classify. One call;
    // the classification's difference is what performs.
    modulePort.reclassify()
    return answer
  })

  // `docs/specs/secure-exclusion.md` §2.4 item 4 / PAR-8 — THE TRANSITION'S OWN CHANNEL. It is
  // SEPARATE from the settings write, so the transition and the settings write stay two
  // distinguishable operations (`T-5` is observable rather than inferred) and `set(patch)`'s
  // declared domain stays unmoved. THE ANSWER IS TOTAL OVER THE DECLARED DOMAIN and the surface
  // module mints it: the two legal tokens apply the transition — the instance's ONE `mem` write,
  // whose committed delivery makes the EPOCH BUMP and the in-flight invalidation land inside
  // `mcp.applyExclusion`, and whose self-transition is the legal no-op that bumps nothing (an epoch
  // bump on a no-op would be a denial-of-service surface) — while EVERY outside value — a boolean,
  // a number, an object, an array, `undefined`, `null`, an unknown string, a case-variant, a
  // whitespace-padded string — is REFUSED AS A VALUE naming `reason:'malformed-state'`, never a
  // throw and never a silent no-op that looks applied. THE ANSWER CARRIES NO RECEIPT MEMBER:
  // `write` is declared on `set` alone (ASM-L2-4).
  ipcMain.handle(IPC_SECURITY_EXCLUSION, (_event, state: unknown) => settingsSurface.transition(state))

  // **THE PANE'S OWN CHANNEL** (`D-123`; `D-82` clause 4 — *client-driven writes are driven by external events*). The realm
  // writes what its own overlay did — one boolean, the predicate the mechanism already computes — and NOTHING HERE DECIDES
  // ANYTHING: no port is touched on this path, no exclusion is written here, and a malformed argument is refused as a value
  // by the surface. The lockout is the crossing's constraint, and the port is the exclusion's delivery's consequence.
  ipcMain.handle(IPC_SECURITY_PANE, (_event, open: unknown) => settingsSurface.pane(open))

  // U8 → Q-5 — the module management IPC (module-feature-list.md §4). Manual-UI only: the
  // module registry is operator-owned (the settings-backed surface above); an agent never
  // reaches it over MCP.
  const moduleBridgeResult = () => {
    const status = moduleSurface.status()
    return {
      corrupt: status.corrupt,
      quarantined: status.quarantined,
      loaded: status.loaded,
      // **THE INACTIVE PAIR** (`D-337`): the executor's admitted-but-unsatisfied set, so the roster can paint
      // "waiting on a provider" instead of a module with no tools and no explanation (`AN-42`).
      inactive: modulePort.inactive(),
      modules: moduleSurface.list().map((raw) => {
        const r = visibleModuleRecord(raw)
        return {
          name: r.name,
          version: r.version,
          capabilities: r.capabilities,
          disabled: r.disabled,
          quarantined: r.quarantined,
        }
      }),
    }
  }
  ipcMain.handle(IPC_MODULE_GET, () => moduleBridgeResult())
  // ═══ THE AUTH BRIDGE'S FIVE ROUTES (`D-567`/A2): authentication is main's, the renderer sends a credential once and
  // receives a snapshot; no token and no hash crosses. A malformed payload answers the service's own invalid-credentials
  // refusal rather than throwing at the IPC boundary (`D-105`).
  ipcMain.handle(IPC_AUTH_STATUS, () => authService.status())
  ipcMain.handle(IPC_AUTH_LOGIN, (_event, payload: { username?: unknown; password?: unknown } | undefined) =>
    authService.loginLocal(
      typeof payload?.username === 'string' ? payload.username : '',
      typeof payload?.password === 'string' ? payload.password : '',
    ))
  ipcMain.handle(IPC_AUTH_LOGIN_OS, () => authService.loginOs())
  ipcMain.handle(IPC_AUTH_LOGIN_PROVIDER, (_event, payload: { providerId?: unknown } | undefined) =>
    authService.loginProvider(typeof payload?.providerId === 'string' ? payload.providerId : ''))
  ipcMain.handle(IPC_AUTH_PROVIDER_SECRET, (_event, payload: { providerId?: unknown; secret?: unknown } | undefined) =>
    authService.setProviderSecret(
      typeof payload?.providerId === 'string' ? payload.providerId : '',
      typeof payload?.secret === 'string' ? payload.secret : '',
    ))
  ipcMain.handle(IPC_AUTH_PROVIDER_SECRETS, () => authService.providerSecrets())
  ipcMain.handle(IPC_AUTH_AGENT_ISSUE, (_event, payload: { label?: unknown; groups?: unknown; expiresInDays?: unknown } | undefined) =>
    authService.issueAgentToken(
      typeof payload?.label === 'string' ? payload.label : undefined,
      {
        ...(payload?.groups === undefined ? {} : { groups: payload.groups as readonly string[] }),
        ...(typeof payload?.expiresInDays === 'number' ? { expiresInDays: payload.expiresInDays } : {}),
      },
    ))
  ipcMain.handle(IPC_AUTH_AGENT_LIST, () => authService.agentTokens())
  ipcMain.handle(IPC_AUTH_AGENT_REVOKE, (_event, payload: { id?: unknown } | undefined) =>
    authService.revokeAgentToken(typeof payload?.id === 'string' ? payload.id : ''))
  ipcMain.handle(IPC_AUTH_VAULT_ARM, () => authService.vaultArm())
  ipcMain.handle(IPC_AUTH_PASSPHRASE, (_event, payload: { passphrase?: unknown } | undefined) => {
    const passphrase = typeof payload?.passphrase === 'string' ? payload.passphrase : ''
    if (passphrase === '') return false
    return authService.setVaultPassphrase(createVault({
      userDataDir: app.getPath('userData'),
      safeStorage: electronSafeStorage,
      passphrase,
      forcePassphrase: true,
    }))
  })
  ipcMain.handle(IPC_AUTH_ADMIN, () => {
    for (const win of BrowserWindow.getAllWindows()) {
      if (!win.isDestroyed()) win.webContents.send(IPC_AUTH_ADMIN)
    }
    return true
  })
  ipcMain.handle(IPC_AUTH_SETUP, (_event, payload: { username?: unknown; password?: unknown } | undefined) =>
    authService.setupLocal(
      typeof payload?.username === 'string' ? payload.username : '',
      typeof payload?.password === 'string' ? payload.password : '',
    ))
  ipcMain.handle(IPC_AUTH_LOGOUT, () => authService.logout())
  ipcMain.handle(IPC_MODULE_SET_DISABLED, (_event, payload: { name?: string; disabled?: boolean }) => {
    if (typeof payload?.name === 'string' && payload.name !== '') {
      // WRITER CLASS 1 (§2.8 item 2) — the operator's `disabled` TOGGLE re-pointed to the
      // store's file tier (the single writer site for the disabled flag).
      moduleSurface.setDisabled(payload.name, payload.disabled === true)
      // **THE ACT MOVES THE SET, AND THE SINK PUBLISHES IT** (`D-330`): `disabled` means WITHDRAWN from the executor (the
      // row stays installed), so disabling is `deactivate` and re-enabling is an `install` from the row's own source —
      // one activation path and its inverse. The executor's announcement re-publishes the live surface, so a disabled
      // module's tools leave the listing AND refuse a call at this instant, not an unrelated composition's.
      if (payload.disabled === true) {
        modulePort.deactivate(payload.name)
      } else {
        const held = moduleSurface.get(payload.name)
        if (held !== undefined) modulePort.install({ kind: 'source', source: held.source })
      }
      // ═══ THE SECOND TABLE IS STILL GONE, AND THE SINK NOW REPLACES THE CALL IT WAS OWED INSTEAD OF THE ROUTER ═══
      // `syncModuleRouter(moduleRouter, moduleSurface)` used to re-sync a ROUTER from the census, so a disabled module's
      // tools dropped out of a second table and out of the live server's set. **THERE IS NO SECOND TABLE**: the published
      // dynamic half IS the executor's `activations()`, and the executor now ANNOUNCES every move of that set (`D-330`) —
      // `ModuleHost.onActivationChanged` — which this file wires to the transport's ONE re-publication. So the toggle's act
      // is the census write AND the executor act above, and the live set moves at THIS instant: a disabled module's tools
      // leave the listing and refuse a call (`invoke` reads the standing map at the turn). The census reading the realm
      // paints is unchanged — `module.list` and `status().loaded` are what a toggle is FOR, and both read the row above.
      console.error(`[provident-main] module '${payload.name}' ${payload.disabled === true ? 'disabled' : 'enabled'} in the census — no router re-sync stands: the executor's live set is activations(), and its out-of-band sink is OWED (S-5's third caller)`)
    }
    return moduleBridgeResult()
  })

  // ═══ THE MENUS ROUTE — ONE CHANNEL, ONE HANDLER, ELEVEN ADMITTED, SEVEN REFUSED, AND THE ADMITTED ONES EXECUTE ═══
  // (`S-10`, `D-181`, `D-196`; `docs/L2/app-shell/interface.md` §5, `docs/L3/app-shell/signatures.md` §2–§3.) The pane
  // renders EIGHTEEN items and THIS route admits ELEVEN. **THE REFUSAL IS ENFORCED HERE AND NOWHERE ELSE**: the pane's
  // `disabled` marks are a courtesy, and a renderer-side veto would be a guard an agent's `provident.dispatch` could
  // bypass, while an admitted set in `main` cannot be — so this site is where the grant stops. **THE ROUTE SITS UNDER NO
  // GATE GROUP AND NO STORE**: it is a preload member the realm calls over its own bridge channel, it is NOT added to
  // `security.ts`'s `TOOL_GROUPS` and NOT to the default grant's `dispatch` surface, and it reads no record, no tier and
  // no address. Its reachability is the bridge's, exactly as every sibling member's is (`D-181`, `D-123`).
  //
  // **THE SETS ARE LITERAL, DISJOINT AND TOTAL OVER `D-181`'S EIGHTEEN, AND THERE IS NO PREFIX TEST**: `zoom` is refused
  // while `zoomin`/`zoomout` are admitted, and `selectall` is one word. The refused set is tested BEFORE any other arm.
  const MENU_ADMITTED_ROLES = ['undo', 'redo', 'cut', 'copy', 'paste', 'delete', 'selectall', 'resetzoom', 'zoomin', 'zoomout', 'togglefullscreen'] as const   // ELEVEN
  const MENU_REFUSED_ROLES = ['quit', 'close', 'reload', 'forcereload', 'toggledevtools', 'minimize', 'zoom'] as const                                          // SEVEN

  /** **THE TWO ARMS THAT END THE CALLER'S OWN WINDOW RUN ONE TURN PAST THE ANSWER, AND THE PROBE IS WHY** (`D-237`).
   *  `ipcMain.handle(IPC_MENU_ROLE, …)` is reached by `ipcRenderer.invoke` from the frame that owns the window being
   *  destroyed, so an act that tears that window down SYNCHRONOUSLY INSIDE THE HANDLER destroys the frame before the
   *  reply can be delivered: the caller's `menu(role)` promise then never settles — no `admitted`, no refusal, nothing to
   *  write into the receipt — and the click is answered by `undefined`. **MEASURED, NOT ASSUMED**, on the smallest honest
   *  probe (`/tmp/menu-close-probe`, Electron 44.4.5, `close` on the caller's own window): the reply settled in **0 of 3**
   *  runs for the synchronous form, **1 of 3** deferred by `setImmediate` and **0 of 3** by `queueMicrotask`, and **3 of 3**
   *  for a plain `setTimeout(…, 0)` — the same figures for `quit` (0/3 synchronous, 3/3 deferred). **SO THE PRIMITIVE IS A
   *  TIMER AND NOT A MICROTASK OR AN IMMEDIATE**: the answer crosses a PROCESS BOUNDARY, so it is not a microtask — a
   *  microtask drains before the reply has left this process at all; and `setImmediate` runs in the same loop iteration,
   *  inside the check phase, which measured as a race the renderer usually LOST. One timer turn is the smallest thing the
   *  probe found that was reliably long enough, and the timer is never what makes the act happen — a lost race costs the
   *  RECEIPT and never the act, because the act is scheduled unconditionally.
   *
   *  **THE COST IS STATED, NOT HIDDEN**: the handler answers `admitted` BEFORE these two acts run, so a failure in a
   *  deferred act can no longer come back as a refusal — the declared vocabulary carries three words and no fourth
   *  (`D-196`) — and it is said on the main-process console instead. `reload`/`forcereload` are NOT deferred: the probe
   *  measured their replies settling even in the synchronous form (3/3, `dt≈2ms`), because a reload replaces the document
   *  asynchronously rather than destroying the frame, so they keep today's shape. */
  function deferPastReply(act: () => void): void {
    setTimeout((): void => {
      try {
        act()
      } catch (failure) {
        console.error(`[provident-main] menus: a deferred act failed AFTER its answer was sent: ${failure instanceof Error ? failure.message : String(failure)}`)
      }
    }, 0)
  }

  /** **THE TOTAL ANSWER — R1 TYPE → R2 REFUSED → R3 ADMITTED → R4 UNKNOWN — AND THE ADMITTED ROLE EXECUTES** (`D-196`
   *  supersedes the design's `G-5`): an admitted role is PERFORMED on the live window's `webContents` — the same-named
   *  method for `undo`/`redo`/`cut`/`copy`/`paste`/`delete`/`selectall`, `setZoomLevel(0)` for `resetzoom`, the platform's
   *  own half-step for `zoomin`/`zoomout`, and `setFullScreen(!isFullScreen())` for `togglefullscreen` — and `admitted` is
   *  answered ONLY once that operation returned — **EXCEPT FOR THE TWO THAT END THE CALLER** (`quit`, `close`; `D-237`,
   *  `deferPastReply` below), which answer `admitted` one turn BEFORE they act, because acting synchronously inside this
   *  handler destroyed the frame that was waiting on the answer and the probe measured that answer never landing at all.
   *  **A THROWING OPERATION IS A FAILURE ANSWER, NEVER AN ADMISSION**: the
   *  declared vocabulary carries three words and no fourth, so a failed operation answers `role-not-admitted` with the
   *  operation's own words in `message`, and `admitted` stays reserved for the case where the act happened — the two
   *  deferred acts excepted, whose failure can only be said on the main-process console because their answer has already
   *  crossed. Nothing here
   *  checks a sender or inspects a frame: the admitted set is the bound (`D-121`).
   *
   *  **AND THE SEVEN'S ANSWER NOW HAS TWO ARMS, WHICH IS THE USER'S RULING AND NOT A WIDENING OF THE SET** (`D-196`,
   *  restated verbatim: *"A person's click works; an agent's dispatch stays refused"*). The distinguishing signal is
   *  `event.isTrusted`, which Chromium sets TRUE only for real user input: a SYNTHETIC event — `dispatchEvent`, which is how
   *  `provident.dispatch` runs an authored handler body — can NEVER set it true. **So a trusted gesture is a person and an
   *  untrusted one is a machine, and that is a real boundary and not a convention.** The signal cannot cross IPC by itself
   *  (it is a DOM property of an Event and this handler never sees one), so `src/main/preload.ts` witnesses it at the only
   *  place it exists and hands this function a plain second argument: `trusted`. **AN ABSENT, MALFORMED OR FALSY SECOND
   *  ARGUMENT IS UNTRUSTED**, so a realm with an older preload, a hand-rolled `ipcRenderer.invoke` and every agent path keep
   *  today's answer byte for byte — the refusal message below is UNCHANGED, and an agent dispatching `close` still reads
   *  `refused close` by name. Only a real gesture on the item carrying that role reaches the seven's acts. */
  function menuRoleAnswer(
    role: unknown,
    trusted: boolean,
  ): { status: 'admitted'; role: string } | { status: 'refused'; role: string; reason: 'role-not-admitted' | 'role-unknown' | 'role-malformed'; message: string } {
    // R1 — THE TYPE TEST. A non-string is refused AS A VALUE naming what arrived, never thrown.
    if (typeof role !== 'string') {
      return { status: 'refused', role: '', reason: 'role-malformed', message: `a menus role must be a string; this call carried ${role === null ? 'null' : typeof role}` }
    }
    // **A MODULE'S OWN MENU ITEM IS ITS OWN TOOL, UNDER THE SAME TWO-GATE** (`UR-04`'s replacement, `D-449`): a dependent
    // module contributes a `.menu-item` whose `props.role` is `module:<name>.<tool>`; a trusted click reaches this arm and
    // the executor's ONE door, while an agent's synthetic dispatch never earns `trusted` and is refused here. The tool
    // must be PUBLISHED by a standing activation and the `module`+`code` pair must be on, exactly as an MCP call.
    if (role.startsWith('module:')) {
      if (!trusted) {
        return { status: 'refused', role, reason: 'role-not-admitted', message: `the module menu item '${role}' needs a trusted gesture; an agent's equivalent is the tool call itself` }
      }
      if (!modulePort.activations().some((activation) => activation.tools.includes(role))) {
        return { status: 'refused', role, reason: 'role-unknown', message: `the module tool '${role}' is not published by a standing activation` }
      }
      if (!moduleToolAllowed(role, gate.enabled, { executable: true, rule: gate.groupRule })) {
        return { status: 'refused', role, reason: 'role-not-admitted', message: `the module tool '${role}' requires module AND code groups` }
      }
      try {
        const answer: unknown = modulePort.invoke(role, undefined, windowSessionCaller?.() ?? undefined)
        // **AN ASYNC TOOL'S REJECTION IS CONTAINED TOO** (`D-449`): the door catches a synchronous throw, but a handler
        // that answers a rejected Promise has no caller to carry it here, so the menu's own arm reports it and the app
        // continues. The click's answer stays `admitted` — the act was started, and the tool's answer is its own.
        if (answer !== null && typeof answer === 'object' && typeof (answer as { readonly then?: unknown }).then === 'function') {
          void (answer as Promise<unknown>).then(undefined, (failure: unknown) => {
            console.error(`[provident-main] menus: the module tool '${role}' rejected after its answer: ${failure instanceof Error ? failure.message : String(failure)}`)
          })
        }
      } catch (failure) {
        const why = failure instanceof Error ? failure.message : String(failure)
        return { status: 'refused', role, reason: 'role-not-admitted', message: `the module menu item '${role}' reached its tool and it threw: ${why}` }
      }
      return { status: 'admitted', role }
    }
    // R2 — THE SEVEN, TESTED BEFORE ANY OTHER ARM: `quit`/`close` kill the app and the MCP port the agent is speaking on;
    // `reload`/`forcereload` wipe every renderer transient; `toggledevtools` is an agent-visible devtools toggle; and
    // `minimize`/`zoom` are window state the corpus already refused for authored controls. Refused BY NAME, so a refusal
    // can be read back role by role while the app still answers on its transport. **AN UNTRUSTED CALLER STOPS HERE**,
    // which is every agent and every synthetic event; a TRUSTED one falls through to the act below with its role admitted
    // by the gesture rather than by the set.
    const refusedRole = (MENU_REFUSED_ROLES as readonly string[]).includes(role)
    if (refusedRole && !trusted) {
      return { status: 'refused', role, reason: 'role-not-admitted', message: `the role '${role}' is not admitted: it would end the app, the MCP port or this realm's transients, or move window state the app keeps out of reach` }
    }
    // R3 — THE ELEVEN. What is not one of them falls through to R4 rather than being guessed at. On the trusted arm the
    // seven are already past R2 and are admitted by the gesture, so this test is asked of every OTHER role.
    if (!refusedRole && !(MENU_ADMITTED_ROLES as readonly string[]).includes(role)) {
      // R4 — NEITHER SET: named, never silent and never a throw.
      return { status: 'refused', role, reason: 'role-unknown', message: `the role '${role}' is neither one of the eleven admitted roles nor one of the seven refused ones` }
    }
    // R3'S ACT — the app's one window, resolved at CALL time because this handler is registered before that window exists.
    const target = BrowserWindow.getAllWindows().find((candidate) => !candidate.isDestroyed())
    if (target === undefined) {
      return { status: 'refused', role, reason: 'role-not-admitted', message: `the role '${role}' is admitted, but no live window was there to perform it on` }
    }
    const contents = target.webContents
    try {
      switch (role) {
        case 'undo': contents.undo(); break
        case 'redo': contents.redo(); break
        case 'cut': contents.cut(); break
        case 'copy': contents.copy(); break
        case 'paste': contents.paste(); break
        case 'delete': contents.delete(); break
        case 'selectall': contents.selectAll(); break
        case 'resetzoom': contents.setZoomLevel(0); break
        // THE HALF-STEP IS THE PLATFORM'S OWN DEFAULT for these roles, not a figure chosen here (`D-196`).
        case 'zoomin': contents.setZoomLevel(contents.getZoomLevel() + 0.5); break
        case 'zoomout': contents.setZoomLevel(contents.getZoomLevel() - 0.5); break
        // A TOGGLE DESPITE THE NAME: fullscreen is a presentation of the window and ends nothing.
        case 'togglefullscreen': target.setFullScreen(!target.isFullScreen()); break
        // ── THE SEVEN, AND THIS ARM IS REACHED ONLY BY A REAL GESTURE ─────────────────────────────────────────────
        // Each is the operation the role NAMES, and nothing here re-tests the caller: the gate is the `trusted` argument
        // above, which only `src/main/preload.ts` can set and only from an `isTrusted` event on the item carrying the role.
        // **`quit` AND `close` END WHAT THEY END ONE TURN AFTER THE ANSWER, AND NOT SYNCHRONOUSLY WITHIN THIS HANDLER**
        // (`D-237`): both destroy the frame that is WAITING on this very invoke's reply, and measured synchronously the
        // reply never landed (0 of 3 runs), so the click was answered by nothing at all. `deferPastReply`, above, states
        // the probe's figures, the primitive and the cost. The other five of the seven are NOT deferred: none of them
        // destroys the caller — a reload replaces the document asynchronously and its reply settled even synchronously —
        // and deferring them would move no deadline while costing the failure answer their arms still owe.
        case 'quit': deferPastReply(() => { app.quit() }); break
        // ═══ A FORK DECISION NOTE AT THE `close` ROLE — THE ROLE CLOSES **THE WINDOW**, AND WHAT FOLLOWS IS NOT ITS DECISION ═══
        // **`close` CLOSES THE WINDOW AND NOTHING ELSE.** This arm asks the one window to close: it does not quit, does not end
        // the MCP endpoint, and does not write, clear or re-read a record. **WHAT HAPPENS NEXT IS THE COMPOSITION'S DECISION AND
        // NOT THIS ROLE'S**, and THIS app has already made it — at `window-all-closed`, below: this app has exactly ONE window,
        // so closing it empties `getAllWindows()`, that handler runs, and it QUITS, taking the process and the transport with the
        // window (`D-232`, `D-235` — a person clicking `Close` sees exactly that). **A FORK THAT WANTS `Close` TO LEAVE THE APP
        // RUNNING IN THE BACKGROUND** — a tray icon, a hidden window, a headless MCP-only mode serving an agent with nothing on
        // screen — **MUST CHANGE THAT HANDLER, NOT THIS ARM**, and the `win.on('closed')` handler lower down with it, because
        // that one quits as well: the role answers one question in both worlds and this site stays the platform's own `close()`,
        // so a fork editing HERE would be deciding at the site that does not hold the decision.
        // **AND `Quit` AND `Close` STOP MEANING THE SAME THING ONCE A FORK TAKES THAT SHAPE**: `quit` ends the process, `close`
        // would then end only the window — so a fork must decide whether `Quit` stays in the menus pane at all, and whether a
        // `Close` that no longer ends anything still belongs beside it. Both are its decisions, taken in its own composition;
        // neither is a flag this role carries. **THE MIRROR OF THIS NOTE STANDS AT `window-all-closed`, below, with what a fork
        // must verify before it can take that shape** — the two are ONE decision and nobody should have to find one from the other.
        // **AND THIS ARM IS SCHEDULED, NOT SYNCONOUS** (`D-237`): the `close()` it asks for runs one timer turn after this
        // handler's answer, because the window it closes is the caller's and the caller is waiting for that answer. The ROLE
        // still answers one question — it closes the window and nothing else — and a fork's decision above is unmoved by WHEN
        // the call happens; what moves is that a person's click now also lands its `admitted` receipt before the window goes.
        case 'close': deferPastReply(() => { target.close() }); break
        case 'reload': contents.reload(); break
        case 'forcereload': contents.reloadIgnoringCache(); break
        case 'toggledevtools': contents.toggleDevTools(); break
        case 'minimize': target.minimize(); break
        // `zoom` toggles the window's maximized state, which is what the platform's own role does.
        case 'zoom': if (target.isMaximized()) target.unmaximize(); else target.maximize(); break
      }
    } catch (failure) {
      const why = failure instanceof Error ? failure.message : String(failure)
      return { status: 'refused', role, reason: 'role-not-admitted', message: `the role '${role}' was admitted for execution and its operation FAILED: ${why}` }
    }
    return { status: 'admitted', role }
  }

  ipcMain.handle(IPC_MENU_ROLE, (_event, role: unknown, trusted: unknown) => menuRoleAnswer(role, trusted === true))

  /** **THE KEYBOARD'S ONE TABLE AND ITS TWO ARMS** (`D-432`): a canonical chord is looked up in the CENSUS's own
   *  declarations and the foundation's four. The foundation arm is the menus switch (`menuRoleAnswer(role, true)`); a
   *  module arm is the module's OWN published tool, invoked through the executor — the agent's `module:<name>.<tool>`.
   *  **NO AGENT ROUTE REACHES THIS FUNCTION**: the only caller is the renderer's `key` preload member, and the listener
   *  has already refused a non-trusted event. A chord nobody declared is `ignored`; a module no longer active is a
   *  `key-inactive` refusal; a non-canonical chord is `key-malformed`. */
  /** **THE KEY ACT AWAITS A MODULE TOOL'S ASYNC ANSWER** (`D-493`): the rendered key's IPC reply carries the tool's
   *  settled value (or its `handler-threw` refusal) and never a pending thenable, which Electron's reply cannot carry. */
  const keyAct = async (chord: unknown): Promise<KeyActAnswer> => {
    const normalized = normalizeChord(chord)
    if (normalized === null) {
      return { status: 'refused', chord: typeof chord === 'string' ? chord : '', reason: 'key-malformed', message: 'a key act names a canonical chord' }
    }
    const role = foundationRoleFor(normalized)
    if (role !== null) {
      return { status: 'handled', chord: normalized, act: 'foundation', role, answer: menuRoleAnswer(role, true) }
    }
    const rows = moduleSurface.status().loaded
      .map((name) => moduleSurface.get(name))
      .filter((row): row is NonNullable<ReturnType<typeof moduleSurface.get>> => row !== undefined)
    for (const row of rows) {
      const binding = (row.capabilities?.keys ?? []).find((entry) => entry.key === normalized)
      if (binding === undefined) continue
      if (!modulePort.activations().some((activation) => activation.name === row.name)) {
        return { status: 'refused', chord: normalized, reason: 'key-inactive', message: `the module '${row.name}' is not active, so its key is inert` }
      }
      return { status: 'handled', chord: normalized, act: 'module', module: row.name, tool: binding.tool, answer: await modulePort.invoke(`module:${row.name}.${binding.tool}`, undefined, windowSessionCaller?.() ?? undefined) }
    }
    return { status: 'ignored', chord: normalized }
  }
  ipcMain.handle(IPC_KEY_ACT, (_event, chord: unknown) => keyAct(chord))

  // The MCP stdio transport is spawned by a client (the battery, a test, or an
  // agent). When that client disconnects, stdin closes. Exit so a test run does
  // NOT leave an orphaned Electron app instance open on the machine — otherwise
  // every test spawn leaves a live BrowserWindow behind.
  if (transport === 'stdio') {
    process.stdin.on('end', () => {
      console.error('[provident-main] stdin closed — MCP client disconnected; exiting')
      void mcp.close().finally(() => { stopServicesThenExit(0) })
    })
    process.stdin.on('error', () => {
      void mcp.close().finally(() => { stopServicesThenExit(0) })
    })
  }

  // `docs/specs/secure-exclusion.md` §2.4 item 5(a) — THIS HANDLER STAYS UNCHANGED AND
  // UNCONDITIONAL, and the rationale is recorded HERE, OUTSIDE the body, on purpose: the row that
  // reads the handler's own body asserts it carries NO state-clearing token at all, so the body
  // below is left byte-for-byte the landed one. `markReady()` is the renderer's ARRIVAL signal,
  // not the operator's CONSENT signal; a gate re-armed on readiness would be re-armed by the very
  // party the gate exists to constrain (the `G-7` hazard), so no readiness path ever derives from
  // or clears the operator's disabled state.
  //
  // ═══ `A-6` — THE SECURE CROSSING'S TWO PENDING SETS ARE FLUSHED HERE, AND THE ORDER IS THE WHOLE OF THIS PASS'S CLAIM
  // (`D-222`, on `D-220`'s terms; `A-4`, above, is where the sets are built) ═══
  // **`markReady()` → TABS → VIEW → `IPC_MODULE_CHANGED` → `IPC_SECURITY_CHANGED`, AND BOTH HALVES OF THE ORDER MATTER.**
  // (1) **AFTER `markReady()`**: the two pushes' consumers are the realm's own listeners, and each answers with a RE-READ over
  // its own bridge route (`IPC_MODULE_GET`, `IPC_SECURITY_GET`) — an invoke the backend dispatches only once it is ready
  // (`RendererBackend`'s readiness gate) — so a flush issued BEFORE `markReady()` would hand the realm a signal whose read the
  // backend has not armed: the same drop `A-5` removes, one step later. (2) **AFTER THE TWO ARMS**: `D-220`'s order (tabs, then
  // view) is left byte-unmoved and the two change pushes are APPENDED rather than inserted, so no existing arrival's order
  // moves. (3) **IN THE CHANNELS' OWN ORDER OF FIRE** — the app-state rows' first, the security record's second — which is the
  // order the creation delivered them (`D-104`, `D-106`). Each set clears whether or not it held anything, so a realm that
  // reloads is owed no second creation delivery and the next change reaches it immediately. **THIS RATIONALE STANDS OUTSIDE
  // THE BODY FOR THE SAME REASON THE ONE ABOVE DOES**: the row reads the body, and the body carries no exclusion token.
  //
  // ═══ `A-7` — THE PLATFORM'S THREE BUTTONS ARE REPAINTED ON THIS SAME ARRIVAL, AND THIS TURN IS THE CREATION'S OWN
  // APPEARANCE DELIVERY (`D-247`'s residual; `A-7` at the sink is the live half) ═══
  // The two arms above are where the construction's held deliveries become one push to the realm; the window exists from
  // here on, so this is the FIRST instant at which the record's pair can reach `titleBarOverlay`'s native buttons. **NO
  // TIMER, NO POLL AND NO SECOND READ PATH**: it is the flush's turn, the same arrival the renderer's own re-read turns on —
  // so a WARM profile (a record already stating `dark`, no click at all) paints its buttons here rather than waiting for a
  // theme change that may never come, and a reloaded realm is owed the same turn for the reason `arm` is unconditional
  // (`D-219`, `D-216`). It runs LAST, after both flushes, so no existing arrival's order moves (`A-6`'s clause (2), read at
  // its own body). **AND IT STANDS OUTSIDE THIS BODY'S RATIONALE FOR THE REASON ABOVE**: the row reads the body.
  ipcMain.on(IPC_READY, () => {
    // **READY IS THE ARM** (`D-359`): the renderer's realm data/view handlers are registered before it sends this, so a
    // request that follows the ready handshake has a host even if the separate armed message is still in flight.
    realmArmed = true
    backend.markReady()
    // ═══ `A-5` — THE FLUSH RIDES THE REALM'S ARRIVAL, NOT `attachWindow` (`D-219` (i), `D-218`; §4) ═══
    // `attachWindow` runs immediately after `new BrowserWindow` and BEFORE `win.loadFile(...)`, so at that instant the renderer
    // process does not exist, `webContents.send` is discarded, and a flush there would empty the queue into nothing —
    // the defect this pass removes, re-created by hand. **THE INSTANT TAKEN IS `IPC_READY`**, the app's own arrival signal:
    // the renderer sends it and registers every delivery handler SYNCHRONOUSLY IN THE SAME TURN, and main's push is a LATER
    // MACROTASK on that loop, so the delivery cannot be dispatched before that turn finishes and it finds every
    // `ipcRenderer.on` standing. **ONE ARM PER CROSSING, TABS FIRST**: the tab record's delivery lands first so the layout
    // paint's turn finds a held tabs reading rather than `null`.
    // `S-26` — THE MODULE CHANNEL'S HELD MESSAGES, IN MAIN'S OWN ORDER, BEFORE THE CENSUS RE-SEND BELOW.
    channelArmed = true
    for (const envelope of channelPending.splice(0)) channelWindow?.webContents.send(IPC_CHANNEL_EVENT, envelope)
    // `A-6` — the secure crossing's two pending sets, beside the two arms and after `markReady()` (rationale outside the body).
    moduleChanged.flush()
    securityChanged.flush()
    // `A-7` — the appearance repaint rides this same arrival (its rationale stands outside the body, as above).
    repaintTitleBarOverlay()
    // ═══ THE REALM'S BOOT READ (`S-20`, `C-15`) ═══
    // The census activated BEFORE the window existed, so its registration frames were dropped by the transport. Re-send
    // them now that the renderer's channel listener stands: one frame per ACTIVE module that carries a `client` source.
    for (const activation of modulePort.activations()) {
      const record = moduleSurface.get(activation.name)
      const client = record === undefined ? '' : clientSourceOf(record.source)
      if (client === '') continue
      // **THE FULL FRAME WINS** (`UR-01`): the activation's `requests`/`policies`/`constraints` are re-sent whole. The marked
      // partial frame is the fallback for a source that no longer parses, and the realm MERGES it into the standing row.
      const full = record === undefined ? null : fullFrameOf(record.source)
      moduleChannel.pushRegistration(full ?? { module: activation.name, client, partial: true })
    }
    console.error('[provident-main] renderer ready — MCP backend armed')
  })
  ipcMain.on(IPC_REPLY, (_event, reply: RpcReply) => {
    backend.handleReply(reply)
  })
  // N4 (live-notification-review.md) — the app-graph-changed push from the
  // renderer. Maps it into a resource-updated notification over the stdio MCP
  // server (N2: HTTP is stateless → no-op). Sourced ONLY from the app Runtime
  // re-render; SecurePanels never emits here.
  ipcMain.on(IPC_NOTIFY, (_event, payload: NotifyPayload) => {
    void mcp.notifyGraphChanged()
  })

  // `D-19` STEP 3 — THE CLOSE (`tier4-arbitrary-storage.md` `§2.5` item 4 / `§0A` item 4, AMENDED
  // `2026-10-11` by the gate-4 repair contract's `D-vii`; `§3c`'s `S2-ADV-01` limb (b)): the flip
  // lands HERE — **AFTER THE HANDLERS AND BEFORE THE WINDOW IS CREATED OR LOADED** — as the surface
  // module's `attach`, which is the composition's SECOND ACT and the ONLY gate edge (exception §2
  // E-3; D-17): it subscribes FIRST, writes the holder from the boot record, re-patches the gate
  // from that same record and lands the boot terminal `'mcp-enabled'`. The gate was constructed
  // with its boot terminal, so that last act is a SELF-TRANSITION — the landed `T-3` arm: a legal
  // NO-OP that bumps no epoch and invalidates nothing. It is written explicitly because the ORDER is
  // the clause: `{MCP-DISABLED, TIER-4-CLOSED}` is reachable ONLY inside this window and is not a
  // legal steady pair, and a design in which the MCP enables while the state still says store-open
  // FAILS. **`D-vii`'s own repair, stated at the bytes:** the landed boot created the window and
  // LOADED the renderer (`win.loadFile(...)`, below) BEFORE this flip, so a renderer turn in that
  // gap could take its carrier read with the holder still `STORE-OPEN` and paint the INVERSE of the
  // steady pair with nothing re-sourcing it. The close therefore MOVES AHEAD of the window's
  // creation/load; `D-19`'s order `construction → boot read → gate → flip → window → renderer
  // load → mcp.start()` is PRESERVED UNMOVED (the boot read still precedes the flip, and the
  // enable below still follows it), and nothing else in the boot is re-ordered. From here the two
  // axes move together, and NOTHING ELSE IN THIS FILE RE-PATCHES OR RE-TRANSITIONS THE GATE.
  settingsSurface.attach(mcp)

  // ═══ THE NATIVE MENU LEAVES, AND THIS IS EXACTLY WHAT A USER LOSES (`S-10`, `D-181`, `D-188`, `D-195`) ═══
  // The menubar is removed HERE, ONCE, immediately BEFORE the window that would draw it exists, because the menus pane
  // CONTAINS the menus now and a pane beside a live native bar would draw them twice (`D-180` §iii). The call authors
  // nothing — it REMOVES — which is what `D-195` ruled and `tests/menu-template.test.ts`'s `X-5` was re-grained to admit,
  // on this ONE path and in this ONE form.
  //
  // **WHAT THE REMOVAL COSTS, SAID PLAINLY BECAUSE A READER SHOULD NOT HAVE TO REDISCOVER IT**: TEN accelerators leave
  // with the template and NOT ONE is re-bound (`C-6`; no accelerator, no global shortcut and no key listener is added
  // here): Ctrl+Q (quit) · Ctrl+W (close) · Ctrl+R (reload) · Shift+Ctrl+R (force reload) · Ctrl+Shift+I (devtools) ·
  // Ctrl+M (minimize) · Ctrl+0 · Ctrl+= · Ctrl+- · F11. So after this act **Ctrl+Q DOES NOTHING**, Ctrl+W does not
  // close the window, Ctrl+R cannot rescue a stuck renderer, Ctrl+Shift+I cannot open devtools and F11 cannot fullscreen;
  // a pane item needs a CLICK and restores none of them. What survives is the EDIT keys (undo/redo, cut, copy, paste,
  // select-all), which were never the template's: the renderer handles them over a focused element, menu or no menu.
  // The app's own quit paths from here are the platform's overlay close button (the WINDOW's, not authored), this file's
  // `closed` handler and `window-all-closed` — and the silence is UNMEASURED by the four legs (no row reads the
  // application menu and no leg sends a keystroke), so it is a recorded gap and never an implied guarantee.
  Menu.setApplicationMenu(null)

  const win = new BrowserWindow({
    width: 980,
    height: 720,
    // ═══ ONE OPTION PAIR, ON THE ONE WINDOW, AND NOTHING ELSE IN THIS LITERAL MOVES (`S-3`, `C-1`, `D-179`, `D-247`) ═══
    // The platform draws its own window controls OVER the page and the page owns the whole window. **AND THE OBJECT IS THE
    // SHEET'S OWN BASE PAIR, NOT AN AUTHORED FIGURE** (`A-7`, `D-247`): the bare `true` this literal carried left colour and
    // symbol colour to the platform, which is precisely the strip the user reported — three LIGHT buttons over a dark bar,
    // native and unreachable from any stylesheet. `BrowserWindow` takes `true` or `{color, symbolColor}` in the installed
    // `44.4.5` typings, and `win.setTitleBarOverlay(...)` moves the pair at runtime, so the pair that stands HERE is what the
    // page shows at this instant: **no `theme` attribute has been painted yet, because only a DELIVERY applies one**
    // (`D-97`, `D-98`), so the sheet's base rules are the page's ground and the overlay starts on the same `#fff`. The
    // record's own pair replaces it on the delivery that paints the page dark (`A-8`), so the bar and its buttons move
    // together rather than one being right and the other a theme late. No `height` — the bar's own geometry is the
    // platform's (`ASM-L3-3`). Still no authored control, no `frame`, no window IPC: those are `D-178` §2's.
    titleBarStyle: 'hidden',
    titleBarOverlay: { ...TITLE_BAR_OVERLAY_LIGHT },
    webPreferences: {
      preload: join(here, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })
  channelWindow = win
  backend.attachWindow(win)
  applyAppBranding()

  // ═══ `A-8` — THE PAINTER, ASSIGNED WHERE BOTH OF ITS SUBJECTS STAND: THE RECORD AND THE WINDOW (`D-247`) ═══
  // It reads the appearance family through the surface's own route — a READ, which writes nothing (`D-82` clause 4) —
  // and writes the platform's two colours. **THE DESTROYED GUARD IS THE PUSH LOOPS' OWN** (`A-1`): a delivery can land
  // between the window's close and the app's quit, and `setTitleBarOverlay` on a destroyed window throws. The repaint runs
  // AFTER the push (`A-7`), so a throw here would still have cost only the buttons; the guard is what keeps it from costing
  // even those quietly.
  repaintTitleBarOverlay = (): void => {
    if (win.isDestroyed()) return
    // **THE THEME IS THE RENDERER'S FROM `D-359`** (`D-362`): the boot paints the sheet's authored pair; every later pair
    // arrives on `realm.setOverlay` from the appearance application.
    win.setTitleBarOverlay({ ...TITLE_BAR_OVERLAY_LIGHT })
    // **AND THE CALL IS LOGGED, BECAUSE IT IS THE ONLY SELF-REPORT THIS SURFACE CAN MAKE.** The installed `44.4.5` typings
    // expose `setTitleBarOverlay` and **NO `getTitleBarOverlay` AT ALL** — there is no reading of the pair once set — and
    // the buttons are drawn natively ABOVE the page, so a rendered-HTML read, a screenshot and `desktopCapturer` have all
    // failed to return them here (`D-247`). So this line is **evidence BY CONSTRUCTION**: it names the arguments `main`
    // handed the platform, together with the record members they were derived from — never a claim about pixels.
    console.error(
      `[provident-main] title bar overlay: color=${TITLE_BAR_OVERLAY_LIGHT.color} ` +
        `symbolColor=${TITLE_BAR_OVERLAY_LIGHT.symbolColor} (initial pair; the renderer pushes later pairs)`,
    )
  }

  const rendererHtml = join(here, '..', 'renderer', 'index.html')
  await win.loadFile(rendererHtml)

  // `D-19` STEP 4 — ENABLE: the MCP is enabled LAST, with the close already landed above, so no
  // reader ever observes the pre-flip value (`D-vii`).
  await mcp.start()
  // **AND THE LISTENER IS RECONCILED TO THE RECORD IT NOW SERVES** (`D-123`): the boot's start above is the enable's act,
  // and this one line makes the port a CONSEQUENCE of the record rather than a fact beside it — so a boot whose exclusion
  // already stands closed (an operator's transition inside the window-load gap) lands a closed port and not an open one.
  mcp.followExclusion(settingsSurface.read().exclusion)

  win.on('closed', () => {
    channelWindow = null
    void mcp.close()
    app.quit()
  })
}

/** **SERVICES STOP BEFORE AN UNHOOKED EXIT** (`D-605`, FR-27 §2): `app.exit` runs neither `before-quit` nor `will-quit`, and
 *  the stdio client-close arms and the fatal catch both leave that way. The helper owns the one-shot guard and the
 *  supervisor's own grace is the bound. */
const stopServicesThenExit = createStopThenExit(stopAllServices, (code) => { app.exit(code) })

app.whenReady().then(() => {
  // **THE FOUNDATION'S WINDOWS IDENTITY IS SET BEFORE ANY WINDOW** (`D-602`): a module's branding updates it at activation and
  // a deactivation reverts to this id, and the taskbar groups the first window under whatever id stands when it is created.
  // The call is Windows-only; a platform without it is the same absence.
  try { app.setAppUserModelId(APP_DEFAULT_USER_MODEL_ID) } catch { /* a platform without the call keeps its own identity */ }
  void main().catch((e) => {
    console.error('[provident-main] fatal:', e)
    stopServicesThenExit(1)
  })
})

// ═══ A FORK DECISION NOTE AT `window-all-closed` — THIS HANDLER IS WHERE `Close` STOPS BEING A WINDOW AND BECOMES THE APP ═══
// The `close` role's arm above closes ONE WINDOW and says nothing about the app; the question a person actually asked — does
// `Close` leave the app in the background or take everything down — is answered HERE, and answered by the COMPOSITION rather
// than by the role (`D-232`, `D-235`). **TWO SHAPES ARE LAWFUL, AND THEY COST DIFFERENTLY.**
// **(a) QUIT — WHAT THIS APP DOES.** One window is one app, so the window going means the process going and the MCP endpoint
// with it. Nothing has to survive an empty `getAllWindows()` and nothing is owed to a caller who has no window left to answer.
// **(b) KEEP RUNNING AND KEEP THE MCP ENDPOINT ALIVE** — a tray icon, a hidden window, a headless MCP-only mode. **That is the
// shape this project's own goal argues for** — an agent surface with no window to render into — and it is a REAL DESIGN STEP
// RATHER THAN A FLAG, so a fork taking it must VERIFY at least these three before it can claim it: (i) **the store and the
// backend do not depend on a window existing** — the backend's crossings deliver into QUEUES rather than straight into windows
// for exactly this class of instant (`D-219`, `D-222`), so the pending set, not a window, is what a creation's delivery meets;
// (ii) **the four fan-outs above tolerate ZERO windows** — both crossings' push loops and both secure crossing's broadcast loops
// already iterate `getAllWindows()` and send only to a window that is not destroyed, so the empty set is a NO-OP and not a
// throw, and that is a measured property a fork inherits rather than rebuilds; and (iii) **the AGENT SURFACE STAYS REACHABLE
// WITH NO WINDOW TO RENDER INTO** — the graph, the tools and the transport must still answer when there is no realm to dispatch
// into, which is the whole point of this project, is UNPROVEN here precisely because this app never runs windowless, and is
// therefore where a fork taking (b) should expect to build rather than to switch something on. **AND THE `win.on('closed')`
// HANDLER ABOVE QUITS TOO** and is not this handler's: a fork taking (b) changes BOTH, or the first window that closes ends the
// process before this one is ever consulted. **THE THIRD THING A FORK WILL ASK**: once (b) stands, `Quit` and `Close` are NOT
// the same — `Quit` ends the process and `Close` only the window — so the menus pane's two items become two separate decisions,
// and a fork must decide whether `Quit` stays in the menu at all and whether a `Close` that no longer ends anything still
// belongs there beside it. **The mirror of this note stands at the `close` role's arm**: the two are ONE decision, stated at
// both sites where it is made.
app.on('window-all-closed', () => {
  app.quit()
})
// **THE CHILDREN STOP WITH THE APP** (`D-599`, FR-25): the quit is delayed once, every supervisor stops inside its grace, and
// the second quit passes through. A service that ignores SIGTERM is killed by the supervisor's bound, never by a hang here.
let servicesStopped = false
app.on('will-quit', (willQuit) => {
  if (servicesStopped) return
  willQuit.preventDefault()
  servicesStopped = true
  void stopAllServices().finally(() => { app.quit() })
})