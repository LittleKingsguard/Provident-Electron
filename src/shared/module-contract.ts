// src/shared/module-contract.ts — THE CONTRACT BOTH HALVES AND BOTH HOSTS ARE WRITTEN AGAINST
// (`docs/L3/module-system/design.md` §1–§2, `docs/L3/module-system/signatures.md` §1).
//
// It carries the shapes, the two compositions (`moduleHandle` for a DECLARATION and `toolName` for the
// PUBLISHED tool, never one name doing both) and the build's ONE version accessor — and no other
// behaviour. NOTHING here reaches `window`, IPC, `ipcRenderer`, `webContents` or a bridge route: the
// passthrough is a module's only way out and its door is admission's (`C-1`, `D-304` (i)).
//
// `ModuleCapabilities`/`ModuleDependency` are `src/shared/types.ts`'s and are IMPORTED, never re-spelled
// (`ipc-contract` owns that file); the store's fifteen members are `provident-storeroom`'s and are
// reached by `import type`, so nothing of the package is bundled and no second store is constructed
// (`C-16`, `D-312`).
import type { CapabilityKind, CapabilityTransport, ModuleAppDeclaration, ModuleCapabilities, ModuleDependency, ModuleListenerDeclaration, ModuleManifest, ModuleRequires, ServiceMethod, ServiceStatusRecord, TabsRecordRow } from './types.js'
import type { HandlerContext } from 'provident-ssr'
import type { BrokerEvent, CallPolicy, ConstraintDeclaration, ModuleEvents, PolicyBinding, RequestDeclaration } from './module-broker.js'
import type { ChannelEntry } from './module-channels.js'
import type {
  Address,
  CommitCarrier,
  Constraint,
  ConstraintIdentity,
  ConstraintPair,
  DeleteRecord,
  Handle,
  Listener,
  RollbackRecord,
  Tier,
  TierSet,
  TieredNode,
  WriteRecord,
} from 'provident-storeroom'
/** THE BUILD'S OWN NUMBER — read off the manifest, never re-spelled beside it (`C-11`, `D-44`). */
import build from '../../package.json'

/** **THE MANIFEST AND ITS TWO OPTIONAL RECORDS ARE `types.ts`'S, RE-EXPORTED — ONE DECLARATION** (`D-18`'s fix,
 *  `D-351`): this file carried a second copy that omitted `client`, while the legacy copy omitted `client`, `requires`
 *  and `coeffects`. A name re-exported here still binds for every `from '.../module-contract.js'` reader (the loader,
 *  the resolver, the executor and the two shipped modules), and `types.ts` imports nothing back, so there is no cycle. */
export type { ModuleCoeffects, ModuleManifest, ModuleRequires } from './types.js'

/** `C-16`: the instance's fifteen own members, satisfied by both hosts (`D-312`). */
export interface StoreSurface {
  read(address: Address, tier?: TierSet): unknown
  readLiteral(address: Address, tier?: TierSet): unknown
  readTiered(address: Address, tier?: TierSet): TieredNode
  rollback(opId: string): RollbackRecord
  write(address: Address, tier: Tier, value: unknown, commit?: CommitCarrier): WriteRecord
  delete(address: Address, tier?: Tier): DeleteRecord
  constraints(): ConstraintPair[]
  listen(handle: Handle, addresses: readonly Address[]): Handle
  unlisten(handle: Handle): void
  addConstraint(pair: ConstraintPair, constraint: Constraint): ConstraintIdentity
  constraintOn(pair: ConstraintPair, constraint: Constraint): void
  constraintOff(pair: ConstraintPair, constraint: Constraint): void
  removeConstraint(pair: ConstraintPair): void
  register(handle: Handle, listener: Listener): void
  /** THROWS on every arm that is not a real removal — the inverse's containment exists for THIS verb. */
  removeListener(handle: Handle): void
}

/** **A MODULE-FACING STORE LISTENER** (`D-472`): the store identity is the handle, the handler NAME is the module's own word
 *  for it, and the body receives both the address that fired and that name. */
export type StoreListenerHandler = (address: readonly (string | number)[], name: string) => unknown

/** **THE MAIN HALF'S STORE** (`D-467`/`D-472`): the host store, with the direct listener's optional name and the
 *  `(address, name)` body. Every other member is the store's own, unchanged. */
export type MainHalfStoreSurface = {
  readonly [K in Exclude<keyof StoreSurface, 'listen' | 'unlisten' | 'register' | 'removeListener'>]: StoreSurface[K]
} & {
  listen(handle: string, addresses: Parameters<StoreSurface['listen']>[1], name?: string): void
  unlisten(handle: string): void
  register(handle: string, listener: StoreListenerHandler): void
  removeListener(handle: string): void
}

export type DeclarationHandle = string
export type DeliveryHandle = string

/** **THE CLIENT HALF'S ASYNC STORE SURFACE** (`D-311`, `C-16`): a client half's `store` act is an e2e REQUEST the
 *  channel executes, so every answer is a Promise of the store's own — the instance's sync `StoreSurface` above types
 *  the MAIN side and the host, never this crossing. **ALL FIFTEEN VERBS ARE PRESENT AND SCOPED.** The data verbs and store
 *  constraints are bounded by the module's declared addresses (`D-468`); the four listener verbs (`listen`, `unlisten`,
 *  `register`, `removeListener`) install a DIRECT store listener at the module's own `module:<name>:store:<key>` handle over
 *  its declared addresses (`D-470`), so an agent write to the module's data can repaint it at the store's own delivery
 *  instant. **THE WIRE ARM CANNOT CARRY A FUNCTION**, so a client with no direct store answers the four listener verbs
 *  `client-registration-refused`; the app's client half always has the renderer's store. */
export type ClientStoreSurface = {
  readonly [K in 'read' | 'readLiteral' | 'readTiered' | 'write' | 'delete' | 'rollback'
    | 'constraints' | 'constraintOn' | 'constraintOff' | 'addConstraint' | 'removeConstraint']:
    (...args: Parameters<StoreSurface[K]>) => Promise<Awaited<ReturnType<StoreSurface[K]>>>
} & {
  /** **A LISTENER'S AUTHORITY, AND ITS HANDLER NAME** (`D-472`): `listen` accepts an optional NAME (the handle is the
   *  fallback), and the handler passed to `register` is invoked with `(address, name)` so one handler — or one module —
   *  can tell WHICH of its listeners fired. The name rides the broker's `store-changed` payload too. */
  listen(handle: string, addresses: Parameters<StoreSurface['listen']>[1], name?: string): Promise<void>
  unlisten(handle: string): Promise<void>
  register(handle: string, listener: StoreListenerHandler): Promise<void>
  removeListener(handle: string): Promise<void>
}
export type ContributionHandle = string
/** The FULL published name, `module:<name>.<tool>` — never the declaration mint. */
export type ToolHandle = string

/** Every refusal is a VALUE carrying its SUBJECT; no numeric code stands beside it (`D-105`, `ASM-MS-3`). */
export interface Refusal {
  readonly status: 'refused'
  readonly reason: RefusalName
  readonly subject: string
  readonly message: string
}

export type RefusalName =
  | 'host-api-token'
  | 'declaration-overstated'
  | 'foundation-tool'
  | 'declaration-undeclared'
  /** THE DOOR's two (`L2` §11): a name no standing record publishes, and a body that threw. */
  | 'tool-unknown'
  | 'handler-threw'
  /** THE SERVICE DOOR's (`C-17`, `D-350`): admission's three and the runtime's six, each naming its subject. */
  | 'service-malformed'
  | 'service-endpoint-refused'
  | 'service-unknown'
  | 'service-method-refused'
  | 'service-path-refused'
  | 'service-timeout'
  | 'service-aborted'
  | 'service-unreachable'
  | 'service-body-refused'
  /** **THE SERVICE LIFECYCLE'S** (`D-599`, FR-25): admission's one, and the supervisor's states as named answers. */
  | 'service-lifecycle-malformed'
  | 'service-config-malformed'
  | 'service-not-ready'
  | 'service-start-failed'
  | 'service-exited'
  | 'service-port-unavailable'
  | 'service-check-failed'
  | 'service-auth-unavailable'
  | 'service-invocation-required'
  | 'service-approval-required'
  | 'service-disabled'
  | 'entry-malformed'
  /** **THE BROKER'S ADMISSION** (Stage 0, `D-366`/`D-367`): a request must name a declared tool; a constraint row is
   *  one edge, its id unique, its own handles declared, a foreign handle required, and no cycle across the graph. */
  | 'request-malformed'
  | 'request-undeclared'
  | 'constraint-malformed'
  | 'constraint-duplicate'
  | 'constraint-unknown'
  | 'constraint-unrequired'
  | 'constraint-cycle'
  | 'constraint-ambiguous'
  /** **THE STORE-CONSTRAINT SCOPE'S TWO** (`D-466`): a pair outside the caller's own data, and a pair id in a
   *  foundation-owned handle namespace (`module:` listener handles, `family-` host repairs). */
  | 'constraint-foreign'
  | 'constraint-id-refused'
  /** **A MAIN HALF'S LISTENER VERB** (`D-467`): listener registration is the declaration path (`capabilities.listeners`
   *  or `ctx.declare`), never a store `listen`/`register` from a module body. */
  | 'listener-declaration-required'
  /** **THE DECLARED-ADDRESS SCOPE** (`D-468`): a store address outside the module's own or its dependencies' declared
   *  addresses, and a malformed address declaration. */
  | 'store-foreign'
  | 'addresses-malformed'
  /** **A STORE LISTENER'S HANDLE** (`D-470`): a direct store listener must name `module:<name>:store:<key>`; another
   *  module's namespace, a declaration handle (`module:<name>#<key>`) or a family repair is not its to take. */
  | 'listener-handle-refused'
  | 'entry-threw'
  | 'dependency-cycle'
  | 'dependency-unsatisfied'
  | 'application-version-unsatisfied'
  | 'reentrant-call'
  | 'no-store-host'
  /** THE WIRE ARM's one (`D-470`): a client with no direct store cannot carry a listener body across the wire, so its four
   *  listener verbs answer this name. A direct store (the app's) installs the listener instead, scoped (`D-466`/`D-470`). */
  | 'client-registration-refused'
  /** **THE CALL'S** (Stage 2, `D-371`): the name is not in the caller's `requests`, is not the caller's own module, the
   *  route is not standing, or the answer cannot cross. Each is a VALUE naming its subject. */
  /** **THE STORAGE DOOR's** (`C-18`, `D-403`): admission's one and the runtime's six, each naming its subject — the
   *  declaration, the name at the call, the path the jail refused, the body past its bound, the handle after a deactivate,
   *  the host with no root, and the fs error the host contained. */
  /** **A DELIVERY CARRIED TWO MANIFESTS UNDER ONE NAME** (`D-414`): the gate refuses the name, never the last entry. */
  | 'module-duplicate'
  /** **THE APP NAMESPACE'S TWO** (`UR-03a`, `D-447`): no boot namespace stood, or a second owner claimed one. */
  | 'app-namespace-unset'
  | 'app-namespace-claimed'
  | 'app-namespace-malformed'
  /** **THE APP BRANDING'S** (`D-497`): a malformed name, icon data URL or loading configuration. */
  | 'app-malformed'
  /** **THE TILE TREE'S** (`D-510`): a malformed id, kind, axis, size, nesting or duplicate id in `capabilities.tiles`. */
  | 'tiles-malformed'
  /** **THE PUBLIC ALIAS'S TWO** (`UR-03a`, `D-447`): the mapping is malformed, or two modules claim one public name. */
  | 'public-tool-malformed'
  | 'public-tool-claimed'
  /** **THE DIALOGUE DOOR's** (`C-23`, `D-413`): admission's one, and the runtime's five — the name, the host, a path outside
   *  the operator's pick, a file past its bound, and the handle after a deactivate. */
  | 'dialogue-malformed'
  | 'dialogue-unknown'
  | 'dialogue-unavailable'
  | 'dialogue-path-refused'
  | 'dialogue-body-refused'
  | 'dialogue-withdrawn'
  | 'dialogue-failed'
  /** **A VERB THE DECLARED KIND DOES NOT CARRY** (`D-420`/`D-421`): `write` on a `file` dialogue, `read` on a `save` one. */
  | 'dialogue-kind-refused'
  /** **ONE LISTING'S BOUND** (`D-421`): a picked directory's entries past the door's cap are refused by name, never truncated. */
  | 'dialogue-limit-refused'
  | 'tabs-unavailable'
  | 'tabs-foreign'
  | 'tabs-unknown'
  /** **THE RUNTIME TARGET'S TWO** (`D-503`): the module-supplied target/label/id is malformed, or the declared template
   *  carries no constraint to authorize a runtime row. */
  | 'tabs-runtime-malformed'
  | 'tabs-runtime-unvalidated'
  | 'settings-malformed'
  | 'style-malformed'
  | 'family-malformed'
  | 'storage-malformed'
  | 'storage-unknown'
  | 'storage-unavailable'
  | 'storage-path-refused'
  | 'storage-body-refused'
  | 'storage-limit-refused'
  | 'storage-withdrawn'
  | 'storage-failed'
  | 'call-undeclared'
  | 'call-foreign'
  | 'call-unavailable'
  | 'call-timeout'
  | 'call-policy-refused'
  | 'call-not-retryable'
  | 'not-transport-safe'
  /** **THE RUNTIME FOREST SURFACE'S** (`D-464`): a target the caller does not own, a target that does not stand, a forest
   *  node without its own id, a render whose code threw, and a realm with no render host at all. Each names its subject. */
  | 'render-foreign'
  | 'render-target-unknown'
  | 'render-node-unaddressable'
  | 'render-threw'
  | 'render-unavailable'
  /** **THE AUTH GRAMMAR'S** (`D-567`): a malformed block/role/gate/provider, a reserved or duplicate role, a role no
   *  declaration makes reachable, a foreign role outside `requires`, an unknown gate surface/key, and a bad setup ask. */
  | 'auth-malformed'
  | 'auth-role-malformed'
  | 'auth-role-reserved'
  | 'auth-role-duplicate'
  | 'auth-role-unknown'
  | 'auth-role-unrequired'
  | 'auth-gate-malformed'
  | 'auth-gate-unknown'
  | 'auth-provider-malformed'
  | 'auth-provider-duplicate'
  | 'auth-setup-malformed'
  /** **A CONNECTION OR CLIENT ACT THE SESSION'S ROLES DO NOT ADMIT** (`D-579`/A5). */
  | 'auth-forbidden'

/** THE DOOR's TWO answers, each a VALUE naming its subject (`L2` §11, `ASM-MS-4`): `tool-unknown` for a
 *  name that does not stand — its `subject` the requested `module:<name>.<tool>` — and `handler-threw`
 *  for a body that threw, its `message` the throw's own sentence. Never a throw, never an `undefined`. */
export type InvocationRefusal = Refusal & { readonly reason: 'tool-unknown' | 'handler-threw' }

/** THE MANIFEST'S SHAPE, NAMED ONCE (`types.ts`'s `ModuleListenerDeclaration`) and re-exported here under the name the
 *  activation, the admission and the binding read — one member, never two spellings (`AN-21`). */
export type ListenerDeclaration = ModuleListenerDeclaration

/** What `declare` takes at RUNTIME — the listener arm of a `capabilities` element. */
export type CapabilityDeclaration = {
  readonly kind: 'listener'
  readonly address: readonly string[]
  readonly main?: string
  readonly client?: string
}

/** **ONE SERVICE CALL** (`C-17`, `D-350`): a closed request — the METHOD, a path RELATIVE to the declared endpoint, and
 *  an optional text body. **NO URL POSITION EXISTS**: the module names the service at the door, and the host joins this
 *  path to the declared endpoint, refusing any path that would leave its origin. */
export interface ServiceRequest {
  readonly method: ServiceMethod
  readonly path: string
  readonly body?: string
}

/** **THE HOST-MINTED INVOCATION HANDLE** (FR-FOUNDATION-01, D-21 Option A): an OPAQUE symbol bound to one active tool/action
 *  invocation. A module receives it as the handler's second argument and passes it on a service request; it can neither
 *  construct, serialize nor replay one, and the host's register — not the symbol's shape — is the authority. */
export type InvocationHandle = symbol

/** **THE AUTHENTICATED CONTEXT A HOST MINTS FOR ONE INVOCATION** — the principal, the role set the gate applied, the actor
 *  class, the trusted origin, the live session (omitted for an agent/non-session connection) and the audit correlation. The
 *  `invocation` member is the handle a module passes on `ServiceRequestOptions`. */
export interface InvocationCaller {
  readonly principalId: string
  readonly roles: readonly string[]
  readonly kind: CapabilityKind
  readonly transport: CapabilityTransport
  readonly sessionId?: string
  readonly correlationId: string
  readonly requestId?: string
  /** **THE TRUSTED TOOL-GROUP SET** (`FR-FOUNDATION-02` Runestone): the recognized agent token's groups; absent for a
   *  window/stdio operator unless the composition supplies it. It is never read from module args. */
  readonly groups?: readonly string[]
  /** **THE SESSION'S EXPIRY**, when the composition knows it; absent is not an anonymous fallback. */
  readonly sessionExpiresAt?: string
  /** **THE MUTATING TOOLS THIS CALLER MAY REACH**, when the composition pins them; absent leaves the host's gates. */
  readonly mutatingToolNames?: readonly string[]
  /** **THE UI APP ORIGIN** for a window-origin call, when the composition knows it; never a renderer claim. */
  readonly localOrigin?: string
  /** **THE EXPLICIT SYSTEM BOUNDARY** (`ui`/`mcp`/`internal`/`system`): a trusted field, never accepted from args. */
  readonly boundary?: 'ui' | 'mcp' | 'internal' | 'system'
}

/** The handler's second argument: the caller context plus the handle itself. */
export interface HostInvocationContext extends InvocationCaller {
  readonly invocation: InvocationHandle
}

/** One service request's optional context. A capability-mode service REQUIRES it; a service without the mode ignores it. */
export interface ServiceRequestOptions {
  readonly invocation?: InvocationHandle
}

/** **ONE SERVICE ANSWER** (`C-17`, `D-350`): the host's status and text body where the request landed — a non-2xx is an
 *  ANSWER (`code`) and the caller's to read — or the `Refusal`'s arm, by name, never a throw (`D-105`). */
export type ServiceAnswer =
  | { readonly status: 'answered'; readonly code: number; readonly body: string }
  | Refusal

/** **THE SUPERVISOR'S STATE, READ** (`D-599`, FR-25): the closed names a service can stand in. `endpoint` is the effective
 *  (post-substitution / post-redirect) origin; `code` is an exit code; `reason`/`probe` name a refusal or the wait. Never a
 *  token and never a secret. */
export type ServiceState =
  | 'stopped' | 'starting' | 'ready' | 'exited' | 'refused' | 'approval-required' | 'unreachable'

export interface ServiceStateView {
  readonly status: ServiceState
  readonly endpoint?: string
  readonly code?: number
  readonly reason?: string
  readonly probe?: string
}

/** **THE DOOR'S HANDLE FOR ONE DECLARED SERVICE** (`C-17`, `D-350`): `request` is the only call, and its answer is a
 *  Promise of a VALUE — the host sets the timeout, refuses a redirect, bounds the body, and aborts on deactivate.
 *  `state` (`D-599`) is the supervisor's current view: a legacy resolution answers `ready` with its endpoint. */
export interface ServiceHandle {
  request(request: ServiceRequest, options?: ServiceRequestOptions): Promise<ServiceAnswer>
  state(): ServiceStateView
}

/** **THE ACTIVATION'S SERVICE TABLE** (`C-17`, `D-350`; the lifecycle hooks are `D-599`): the names, the handles and the
 *  inverse. A HOST-built supervisor adds `start`/`stop`/`status`; the pure 0.3.x table has none. */
export interface ServiceTable {
  readonly names: readonly string[]
  handle(name: string): ServiceHandle
  abort(): void
  start?(): void | Promise<void>
  stop?(): Promise<void>
  status?(): readonly ServiceStatusRecord[]
}

/** **THE STORAGE DOOR'S FOUR ANSWERS** (`C-18`, `D-403`): each is the verb's own VALUE or the `Refusal` arm by name — never
 *  a throw and never an `undefined`. **`read` ANSWERS `text: null` FOR AN ABSENT FILE** (an absence is not an error, exactly
 *  as a 404 is the service door's answer arm), **`remove` ANSWERS `removed: false` FOR ONE THAT WAS NOT THERE**, `write`
 *  answers the bytes it landed, and `list` the entry names in the host's order. */
export type StorageRead = { readonly status: 'answered'; readonly text: string | null } | Refusal
export type StorageWrite = { readonly status: 'answered'; readonly bytes: number } | Refusal
export type StorageList = { readonly status: 'answered'; readonly names: readonly string[] } | Refusal
export type StorageRemove = { readonly status: 'answered'; readonly removed: boolean } | Refusal

/** **THE DOOR'S HANDLE FOR ONE DECLARED STORAGE ROOT** (`C-18`): a path is RELATIVE to the root the host chose, and the
 *  host owns the jail — a segment outside it is `storage-path-refused` before any fs call. Text only, bounded, and the
 *  handle answers `storage-withdrawn` once the module is deactivated. */
export interface StorageHandle {
  read(path: string): Promise<StorageRead>
  write(path: string, text: string): Promise<StorageWrite>
  list(path?: string): Promise<StorageList>
  remove(path: string): Promise<StorageRemove>
}

/** **ONE ACTIVATION'S STORAGE TABLE** (`C-18`): the declared names, a handle per name, and the inverse `withdraw` runs. A
 *  HOST builds it (`ModuleHost.storageFor`); the absent arm is `src/shared/storage-door.ts`'s, so the activation graph stays
 *  free of a node builtin. */
export interface StorageTable {
  readonly names: readonly string[]
  handle(name: string): StorageHandle
  close(): void
}

/** **THE TABS DOOR'S ANSWERS** (`C-22`, `D-409`): `list` answers the record's own reading (`order`, `landing`, `rows`), and
 *  `open`/`close` answer the act's value — the record's `committed`/`refused` plus the id — or the `Refusal` arm by name,
 *  never a throw. */
export interface TabsListAnswer {
  readonly status: 'answered'
  readonly order: readonly string[]
  readonly landing: string
  readonly rows: readonly TabsRecordRow[]
}
export type TabsActAnswer =
  | { readonly status: 'committed' | 'refused'; readonly id: string; readonly reason?: string; readonly message?: string; readonly repaired?: boolean }
  | Refusal

/** **THE CLIENT HALF'S TAB DOOR** (`C-22`): a module may READ the tab record, OPEN a tab for a template IT declared, and
 *  CLOSE a tab whose key it declared — never another module's, and never the order. **THE POLICY IS THE DOOR'S**: a
 *  foreign key answers `tabs-foreign`, a key nobody declares `tabs-unknown`, and a realm with no record `tabs-unavailable`;
 *  reordering is not a member. */
/** **A RUNTIME TARGET** (`D-503`): the module-supplied content reference and label for a row opened under a declared
 *  template key. `target` is the page node id; `id` is an optional stable suffix (the row id is `<module>:<id>`). The
 *  template's declared `constraint` is the authorization gate, and the record's own `tab-has-title`/`tab-has-content`
 *  judge the committed row. */
export interface TabsRuntimeTarget {
  readonly target: string
  readonly label?: string
  readonly id?: string
}

/** **A RUNTIME ROW'S PATCH** (`D-503`): the module's own per-row label/target write, performed by the record's owner. */
export interface TabsRuntimePatch {
  readonly label?: string
  readonly target?: string
}

export interface TabsDoor {
  list(): Promise<TabsListAnswer | Refusal>
  /** Open the module's own template as a BACKGROUND row (the record's `order` seat, `active: false`). With a runtime
   *  target, the row's id is `<module>:<id ?? target>`, its target/label are the module's data, and the declared template
   *  must carry a constraint; the template's key still authorizes the open. */
  open(key: string, runtime?: TabsRuntimeTarget): Promise<TabsActAnswer>
  /** **ACTIVATE THE MODULE'S OWN TAB** (`UR-02`, `D-441`): find the row or open the template, commit it `active: true` with
   *  a fresh `lastActiveAt`, and let the record's `exactly-one-active` repair deactivate the standing row. A foreign key is
   *  `tabs-foreign`; a key no loaded module declares is `tabs-unknown`. **NO REORDER**: the door names no position. A
   *  runtime row id (a `<module>:` prefix) is focused directly when it stands. */
  focus(key: string): Promise<TabsActAnswer>
  close(key: string): Promise<TabsActAnswer>
  /** **THE PER-ROW LABEL/TARGET WRITE** (`D-503`): a runtime row the module opened, committed through the record's owner
   *  so `tab-has-title`/`tab-has-content` still judge it. A template key is not a runtime row and answers `tabs-unknown`. */
  update(key: string, patch: TabsRuntimePatch): Promise<TabsActAnswer>
}

/** **THE DIALOGUE DOOR'S ANSWERS** (`C-23`, `D-413`): `open` answers the operator's chosen PATHS (an empty list is a
 *  CANCEL and not an error); `read` answers the picked file's text, bounded, or the `Refusal` arm by name. */
export interface DialogueOpenAnswer {
  readonly status: 'answered'
  readonly paths: readonly string[]
}
export type DialogueReadAnswer = { readonly status: 'answered'; readonly text: string | null } | Refusal
/** **THE LISTING'S ANSWER** (`D-421`): a picked directory's entries, in the host's order, or the refusal by name. */
export type DialogueListAnswer = { readonly status: 'answered'; readonly names: readonly string[] } | Refusal
/** **THE WRITE'S ANSWER** (`D-420`): the bytes the host landed at the operator's chosen path, or the refusal by name. */
export type DialogueWriteAnswer = { readonly status: 'answered'; readonly bytes: number } | Refusal

/** **THE DOOR'S HANDLE FOR ONE DECLARED DIALOGUE** (`C-23`): `open` shows the host's dialog; `read` reads a path the MOST
 *  RECENT `open()` returned and nothing else — the operator's pick is the grant, and it dies with the activation. */
export interface DialogueHandle {
  open(): Promise<DialogueOpenAnswer | Refusal>
  /** A `file` dialogue's verb, or a `directory` one's relative path: the text (`null` for an absent file), bounded
   *  (`dialogue-kind-refused` on a `save` dialogue). */
  read(path: string): Promise<DialogueReadAnswer>
  /** A `save` dialogue's verb (`D-420`): write the given text at the operator's chosen path (`dialogue-kind-refused` on
   *  another kind), bounded like the read. */
  write(path: string, text: string): Promise<DialogueWriteAnswer>
  /** A `directory` dialogue's verb (`D-421`): the entry names under a RELATIVE path inside the picked root (the root for
   *  `''`), bounded by the jail's cap; the other kinds answer `dialogue-kind-refused`. */
  list(path?: string): Promise<DialogueListAnswer>
}

/** **ONE ACTIVATION'S DIALOGUE TABLE** (`C-23`): the declared names, a handle per name, and the inverse `withdraw` runs. */
export interface DialogueTable {
  readonly names: readonly string[]
  handle(name: string): DialogueHandle
  close(): void
}

/** **ONE SESSION'S READ-ONLY AUTH VIEW, ON BOTH HALVES** (`D-581`/A5b): `roles()`/`has()` are UX; the doors enforce. */
export interface ModuleAuth {
  has(role: string): boolean
  roles(): readonly string[]
  /** Fires on every auth change with the new role set; the returned function withdraws the subscription. */
  onChange(handler: (roles: readonly string[]) => void): () => void
}

/** The absent arm: a module on a host with no auth stands as a guest and hears nothing. */
export const absentModuleAuth = (): ModuleAuth => ({
  has: () => false,
  roles: () => ['guest'],
  onChange: () => () => undefined,
})

/** **EXACTLY ten keys** (`L2` §3, `ASM-MS-1`; the fifth is `C-17`'s service door, the sixth the module event surface
 *  `D-375`, the seventh `C-18`'s storage door, `D-403`, the eighth `C-22`'s tab door, `D-409`, the ninth `C-23`'s dialogue
 *  door, `D-413`, the tenth this auth view, `D-581`): a member present-but-inert is unspellable. */
export interface MainHalfCtx {
  /** **THE HOST STORE** (`D-467`), scoped to the activation's declared addresses (`D-468`); its four listener verbs install a
   *  direct store listener whose body is handed `(address, name)` (`D-470`/`D-472`). A write inside a delivery answers
   *  `reentrant-call` rather than re-entering the turn. */
  readonly store: MainHalfStoreSurface
  /** **THE LIVE RENDER HANDLE, WHEN THE HOST HAS AN SSR RUNTIME** (`D-453`): the main half asks with the pane/stage
   *  descriptor its event carried and receives the same `tree`/`clientAPI` handle the renderer half holds. A host with no
   *  runtime answers `null`; this app's main host does. */
  node(descriptor: RenderNodeDescriptor): LiveNodeHandle | null
  declare(declaration: CapabilityDeclaration): DeclarationHandle
  /** **A HANDLER MAY ANSWER A THENABLE** (`D-493`): a sync value is returned as it always was; a handler that answers a
   *  promise is awaited by the door, and a rejection becomes the same `handler-threw` refusal a synchronous throw does. */
  /** **THE HANDLER'S SECOND ARGUMENT IS THE INVOCATION CONTEXT** (FR-FOUNDATION-01, D-21 Option A): additive, so a handler
   *  authored with one argument is unchanged; a handler that calls a capability-mode service passes `invocation.invocation`
   *  on the request. The host consumes the handle at the handler's settle. */
  tool(tool: string, handler: (args: unknown, invocation?: HostInvocationContext) => unknown | Promise<unknown>): ToolHandle
  /** **THE SERVICE DOOR** (`C-17`): `service(name)` answers a handle for a DECLARED service, and a name the manifest did
   *  not declare answers a `service-unknown` refusal AT THE CALL — the module never composes a URL. */
  service(name: string): ServiceHandle
  /** **THE STORAGE DOOR** (`C-18`, `D-403`): `storage(name)` answers a handle for a DECLARED storage root, and a name the
   *  manifest did not declare answers `storage-unknown` AT THE CALL — the module never composes a path outside its root. */
  storage(name: string): StorageHandle
  /** **THE DIALOGUE DOOR** (`C-23`, `D-413`): `dialogue(name)` answers a handle for a DECLARED dialog; `open` shows the
   *  host's own dialog and `read` reads only a path that pick returned — the operator's consent is the grant. */
  dialogue(name: string): DialogueHandle
  /** **THE MODULE-TO-MODULE BUS, ON THIS HALF** (`D-375`): `emit` broadcasts an event namespaced to this module; `on` hears
   *  any module's event. The foundation's `provident.*` names are not a module surface. */
  events: ModuleEvents
  /** **THE SESSION'S AUTH VIEW** (`D-581`): the roles, `has`, and the change subscription. UI only; the doors enforce. */
  auth: ModuleAuth
  log(line: string, detail?: unknown): void
}

/** **ONE RUNTIME FOREST NODE** (`D-464`): an authored provident node, the same shape `ctx.graph` composes. Every TOP-LEVEL
 *  node must carry its own non-empty `css.id` or `props.id`, which is what makes the forest addressable and withdrawable. */
export type RenderForestNode = Readonly<Record<string, unknown>>

/** What a runtime render did (`D-464`): the ids it added and removed, or a refusal/containment naming why. A value, never a
 *  throw — the same rule the door and every capability door follow (`D-105`). */
export interface RenderAnswer {
  readonly status: 'rendered' | 'refused' | 'contained' | 'accepted'
  readonly reason?: RefusalName
  readonly subject?: string
  readonly added?: readonly string[]
  readonly removed?: readonly string[]
  readonly message?: string
  /** **THE INTENT'S REVISION** (`D-483`): present on an `accepted` answer, and carried back on the lifecycle event that
   *  reports the applied render. The module never sees a render claim before the foundation has rendered. */
  readonly revision?: number
}

/** **A REPLACE-ONLY TARGET** (`D-464`): `render` replaces THIS target's previous runtime forest; the last render wins.
 *  **`author` IS THE PIPELINE'S VERB** (`D-483`): it records an intent and emits the owner's render event; the foundation
 *  is the only writer. `render` stays as the compatibility spelling and delegates to `author`. */
export interface RenderTarget {
  render(forest: readonly RenderForestNode[]): RenderAnswer
  author(forest: readonly RenderForestNode[], options?: { readonly revision?: number }): RenderAnswer
}

/** **ONE DEPENDENT'S GRAPH TRANSFORM** (`D-483`): the interceptor receives the owner's forest and the intent context, and
 *  returns the forest the foundation will apply. It runs only when the interceptor's module requires the owner. */
export type RenderInterceptor = (
  forest: readonly RenderForestNode[],
  context: { readonly space: string; readonly owner: string; readonly revision: number },
) => readonly RenderForestNode[]

/** **THE MODULE'S RUNTIME RENDER SURFACE** (`D-464`): the pane/stage forest replace the downstream's FR-14 A-3/A-4 asks
 *  for, plus a bounded mount and withdraw. Every node it composes is a REAL authored graph node — addressable by
 *  `provident.list_targets`/`dispatch`/`get_rendered_html`/`get_markdown` — and the host withdraws it on deactivate. A
 *  target the caller does not own is refused by name; a render that throws is contained and the previous paint stands. */
export interface RenderSurface {
  /** The caller's OWN declared pane; a foreign or unknown pane answers a refusal value. */
  pane(paneId: string): RenderTarget
  /** The stage page the caller's own template shows; no held stage answers a refusal value. **A RUNTIME PAGE** (`D-503`):
   *  pass the row's target page id to author that page; the caller must own a runtime row targeting it. A page that does
   *  not stand yet is minted by the foundation (a page shell under the stage) before the forest applies. */
  stage(pageId?: string): RenderTarget
  /** Replace what the caller mounted under a parent it owns (its pane body, its stage page, or one of its rendered
   *  nodes). Like `pane`/`stage`, the last mount under one parent wins; `withdraw(ids)` takes the rest back. */
  mount(parentId: string, forest: readonly RenderForestNode[]): RenderAnswer
  /** Remove ids this caller rendered; anything else is refused by name. */
  withdraw(ids: readonly string[]): RenderAnswer
  /** **A DEPENDENT'S INTERCEPTOR** (`D-483`): register a graph transform for a space the caller requires the owner of.
   *  The foundation runs interceptors in dependency order before it applies the owner's intent. */
  intercept(space: string, fn: RenderInterceptor): RenderAnswer
}

/** **TEN KEYS PLUS THE LIVE NODE HANDLE AND THE RUNTIME RENDER SURFACE** (`L2` §3, `ASM-MS-1`; the sixth is the call
 *  `D-371`, the seventh the module event surface `D-375`, the eighth the tab door `D-409`, the ninth the storage door
 *  `D-426`, the tenth the live node handle `D-453`, the eleventh this surface, `D-464`, and the twelfth the auth view,
 *  `D-581`). */
export interface ClientHalfCtx {
  /** A verb is an e2e REQUEST the channel executes, so its answer is a Promise and the channel owns the turn (`D-311`). */
  readonly store: ClientStoreSurface
  /** **THE LIVE RENDER HANDLE** (`D-453`): the pane/stage render event carries a descriptor; this member resolves it to the
   *  live `tree`/`clientAPI` handle, bounded to the caller's own pane or stage. A descriptor the caller does not own, or a
   *  node that no longer stands, answers `null`. */
  node(descriptor: RenderNodeDescriptor): LiveNodeHandle | null
  onDelivery(listener: string, fn: (entry: ChannelEntry) => void): DeliveryHandle
  action(name: string, fn: (ctx: never, ...args: unknown[]) => unknown): void
  graph(contribution: GraphContribution): ContributionHandle
  log(line: string, detail?: unknown): void
  /** **THE CLIENT-MAIN REQUEST FORM** (`D-1` closed, `D-367`): the caller's OWN declared tool, answered by the executor's
   *  one door. The name is a bare tool; the route is its published `module:<caller>.<tool>`, and another module's name is
   *  `call-foreign`. **A call is not a write** and it cannot be cancelled on timeout. */
  call(tool: string, args?: unknown, policy?: CallPolicy): Promise<CallAnswer>
  /** **THE MODULE-TO-MODULE BUS, ON THIS HALF** (`D-375`): `emit` broadcasts an event namespaced to this module; `on` hears
   *  any module's event, and the far side's listeners hear it too. */
  events: ModuleEvents
  /** **THE SESSION'S AUTH VIEW** (`D-581`): a read-only snapshot and the change subscription; main still enforces. */
  auth: ModuleAuth
  /** **THE TAB DOOR** (`C-22`, `D-409`): the realm's tab record, read by a module and composed only through the module's OWN
   *  declared templates — a foreign key is `tabs-foreign`, and no reorder position exists. **`focus(key)` ACTIVATES the
   *  module's own tab** (find-or-open, the record's `exactly-one-active` repair); `open` stays the background act. */
  tabs: TabsDoor
  /** **THE STORAGE DOOR, ON THIS HALF** (`C-18`, `D-426`): `storage(name)` answers a handle for a DECLARED root, and a name
   *  the manifest did not declare answers `storage-unknown` AT THE CALL. **THE VERBS ARE REQUESTS**: each rides
   *  `provident.storage` to the main side, which executes it against the SAME per-activation table the module's main half
   *  holds — the host keeps the jail, the bounds and the grant, and a withdrawn activation answers `storage-withdrawn`. */
  storage(name: string): StorageHandle
  /** **THE RUNTIME RENDER SURFACE** (`D-464`): replace a pane body or stage page with a forest, or mount/withdraw nodes the
   *  caller owns. The engine's `children`/placement block stays; the host merges through the contribution path and takes
   *  the previous forest back through `Runtime.replace`, so the last render wins. Absent (a node fixture) answers
   *  `render-unavailable` on every member, never an inert target. */
  render: RenderSurface
}

/** **ONE CALL'S ANSWER** (`D-367`): a value, or the `Refusal` arm by name — never a throw and never an `undefined`. */
export type CallAnswer =
  | { readonly status: 'answered'; readonly value: unknown }
  | Refusal

export interface GraphContribution {
  readonly parent: string
  readonly nodes: readonly Readonly<Record<string, unknown>>[]
}

/** ONE loader's two arms, closed (`L2` §2). */
export type ModuleDelivery =
  | { readonly kind: 'source'; readonly source: string }
  | { readonly kind: 'table'; readonly entries: readonly { readonly name: string; readonly source: string }[] }

export interface ModuleSource {
  readonly manifest: ModuleManifest
  readonly origin: 'source' | 'table'
}

export interface ModuleVerdict {
  readonly status: 'installed' | 'updated' | 'no-op' | 'rejected'
  readonly name: string
  readonly version: string
  readonly reason?: string
}

export interface DeactivationVerdict {
  readonly status: 'deactivated' | 'no-op' | 'rejected'
  readonly name: string
  readonly reason?: string
}

/** **THE ACTIVATION STATUS A CENSUS READ CAN PROJECT** (`D-463`): whether the module stands ACTIVE at the instant of the
 *  read, and the activation's own refusal when it does not. `loaded` is the active set, never "a row exists"; the refusal
 *  is the executor's (`entry-malformed`, `entry-threw`, an admission name, a resolver name), read at the call and never
 *  stored in the census record. A fresh refused install still answers its verdict and writes no row (`D-315`). */
export interface ModuleStatus {
  readonly loaded: boolean
  readonly refusal?: { readonly reason: RefusalName; readonly subject: string }
}

/** `{module, client}` — the payload is the manifest's own STRING (`C-15`, `D-308`). **STAGE 0 WIDENS IT** (`D-369`):
 *  the listener policies, the constraint rows and the page-callable requests ride the SAME frame, by name, so the
 *  realm can hold them at Stage 1. **Nothing routes them yet**, and an absent member is the older frame. */
export interface RegistrationFrame {
  readonly module: string
  readonly client: string
  /** **THE MENUS SLOT GATE'S TWO FACTS** (`UR-04`'s replacement, `D-449`): the module's OWN declared bare tools and its
   *  `requires`, carried by value so the realm can refuse a `menus` slot contribution from a module that does not require
   *  `menus` and a menu item naming a tool the manifest did not declare. Absent is the older frame. */
  readonly tools?: readonly string[]
  readonly requires?: ModuleRequires
  readonly policies?: readonly PolicyBinding[]
  readonly constraints?: readonly ConstraintDeclaration[]
  readonly requests?: readonly RequestDeclaration[]
  /** **THE MODULE'S DECLARED STORE ROOTS** (`D-466`): the `[root]` of each `capabilities.families` entry, carried so the
   *  client half can scope a store constraint to its own data before the first write. Absent is a frame whose module
   *  declared no family (and the older frame). */
  readonly familyRoots?: readonly (readonly string[])[]
  /** **THE MODULE'S OWN DECLARED STORE ADDRESSES** (`D-468`): the frame's fallback scope when a host has no census to
   *  resolve the dependencies' declarations; the renderer's `scopeFor` supersedes it with the effective set. */
  readonly addresses?: readonly (readonly (string | number)[])[]
  /** **A REDUCED RE-SEND, NOT THE WHOLE FRAME** (`UR-01`, `D-440`): `true` on the `IPC_READY` handshake's fallback frame, whose
   *  only members are `{module, client}`. The realm MERGES a partial frame into the standing declaration, so the activation's
   *  `requests`/`policies`/`constraints` survive the handshake; a FULL frame (no `partial`) REPLACES, so a removed request
   *  never lingers. Absent on every frame `registrationFrame` composes. */
  readonly partial?: boolean
}

export interface ListenerBinding {
  readonly address: readonly string[]
  readonly handle: string
  readonly main?: (address: readonly string[]) => unknown
}

export interface Activation {
  readonly name: string
  readonly version: string
  readonly tools: readonly string[]
  readonly listeners: readonly ListenerBinding[]
  /** **THE APP'S PUBLIC ALIASES FOR THIS ACTIVATION** (`UR-03a`, `D-447`): each `{tool, name}` is fully spelled — the
   *  internal `module:<name>.<tool>` and the public `<appNamespace>.<leaf>` — so the transport maps one to the other
   *  without composing either name a second time. Absent is the older activation shape and publishes no aliases. */
  readonly publicTools?: readonly { readonly tool: string; readonly name: string }[]
}

/** **A RENDER EVENT'S TARGET** (`D-453`): the module-targeted pane/stage render event carries this descriptor, never a live
 *  node. The module asks `ctx.node(descriptor)` for the live handle, so the event itself stays transport-safe and the
 *  handle stays local to the host's runtime. */
export interface RenderNodeDescriptor {
  readonly kind: 'pane' | 'stage'
  readonly module: string
  /** The pane id for a `pane`, the tab template key or runtime row id for a `stage`. */
  readonly template: string
  /** The authored node id the host generated for this render (the pane body / the stage page). **WITH `pageId`** (`D-504`),
   *  the authored id to resolve INSIDE that page's forest: runtime pages may reuse authored ids, so the page is the scope
   *  that makes the id unambiguous. */
  readonly nodeId: string
  /** **THE RUNTIME PAGE SCOPE** (`D-504`): the page node id a stage lookup is confined to. Omitted is the page's own
   *  descriptor (the declared/event shape); present makes `nodeId` an authored child id resolved only under this page. */
  readonly pageId?: string
  /** **THE APPLIED REVISION** (`D-592`, FR-23 §1): the `answer.revision` of the intent this descriptor reports, so a module
   *  can settle on the descriptor for ITS OWN paint rather than on whichever arrived last. Absent on a composition event,
   *  which is not an apply. */
  readonly revision?: number
}

/** **THE LIVE RENDER HANDLE** (`D-453`): the same `tree`/`clientAPI` surfaces a handler body holds, plus the resolved live
 *  node id. It is a REFERENCE into the composed runtime, not a clone; it is valid for the callback's turn and never
 *  crosses the broker. */
export type LiveNodeHandle = Pick<HandlerContext, 'tree' | 'clientAPI'> & { readonly nodeId: string }

/** The targeted event names a module subscribes to with its bare name (`ctx.events.on('pane-rendered', …)`). */
export const RENDER_EVENT_NAMES = {
  pane: 'pane-rendered',
  stage: 'stage-rendered',
} as const


/** FOUR members and NO FIFTH (`L2` §11, `ASM-MS-4`): `invoke` is what the EXECUTOR answers, so the HOST —
 *  the embedding — is never made to hold the executor's own state. */
/** **THE CO-EFFECT FACTS** (`S-22`, `D-331`): what the app holds provisioned at the instant a move is raised. It lives in
 *  the SHARED contract because the host carries the thunk and both realms read the shape — the executor's fallback answers
 *  its own modules and active listener addresses; the composition answers the app's three stores. */
export interface CoeffectFacts {
  readonly modules: readonly { readonly name: string; readonly version: string }[]
  readonly addresses: readonly (readonly (string | number)[])[]
  readonly panes: readonly string[]
  readonly groups: readonly string[]
  readonly placeholders: readonly string[]
}

/** **THE HOST'S EVENT SEAM** (`D-375`): the executor binds the module's name and hands the ctx one `events` member; the
 *  channel behind it owns the router. Absent in a node fixture, where `emit` answers `false` and `on` answers a no-op. */
export interface ModuleEventHost {
  emit(module: string, name: string, data?: unknown): boolean
  on(module: string, name: string, fn: (event: BrokerEvent) => void): () => void
}

export interface ModuleHost {
  readonly store: StoreSurface
  /** The ONE number the resolver judges (`C-11`). */
  readonly appVersion: () => string
  /** **THE APP'S PUBLIC NAMESPACE** (`UR-03a`, `D-447`): boot/operator owned and never a module's. Absent is the older
   *  host shape, on which every `capabilities.publicTools` mapping is refused `app-namespace-unset`. */
  readonly appNamespace?: string | null
  /** **THE APP BRANDING SINK** (`D-497`): the executor calls this with the last-active module's `capabilities.app`, or
   *  `null` when no active module declares one. The HOST owns the process name, the window title and the window/dock icon;
   *  a host without it simply applies no branding (a node fixture stays lawful). The call is CONTAINED by the executor. */
  readonly appBranding?: (app: ModuleAppDeclaration | null) => void
  /** **THE HOST'S LIVE-NODE RESOLVER** (`D-453`): a main-side SSR host answers the live handle for a descriptor; this
   *  app's main host has no runtime and leaves it absent, where `ctx.node` answers `null`. */
  readonly nodeFor?: (module: string, descriptor: RenderNodeDescriptor) => LiveNodeHandle | null
  readonly sendRegistration: (frame: RegistrationFrame) => void
  readonly log: (line: string, detail?: unknown) => void
  /** The module event bus, bound per activation; optional so a node fixture stays lawful. */
  readonly events?: ModuleEventHost
  /** **THE SERVICE TABLE FACTORY** (`D-599`, FR-25): the HOST builds the table (the supervisor, or the pure resolution), so
   *  this contract and the activation graph import no `node:` builtin — the `storageFor`/`dialogueFor` precedent. Absent is
   *  the pure 0.3.x table (no spawn), which keeps a node fixture lawful. */
  readonly serviceFor?: (manifest: ModuleManifest) => ServiceTable
  /** **THE SESSION'S AUTH VIEW, BOUND PER ACTIVATION** (`D-581`): absent is the guest arm. */
  readonly authFor?: (module: string) => ModuleAuth
  /** **THE HOST'S DIALOGUE TABLE FACTORY** (`C-23`, `D-413`): the host shows the dialog and holds the grant; absent, the
   *  activation hands the pure `unavailableDialogueTable`, which resolves the names and refuses every verb. */
  readonly dialogueFor?: (manifest: ModuleManifest) => DialogueTable
  /** **THE HOST'S STORAGE TABLE FACTORY** (`C-18`, `D-403`): the host places the roots and builds the table, so the
   *  activation graph imports no filesystem. **OPTIONAL**, so a node fixture stays lawful — absent, the activation hands the
   *  pure `unavailableStorageTable`, which resolves the declared names and refuses every verb (`D-129`). */
  readonly storageFor?: (manifest: ModuleManifest) => StorageTable
  /** **THE ACTIVATION SINK** (`D-330`) — called after EVERY change to the activator set: an install's activations, a
   *  `deactivate`, a move. The composition wires it to the transport's ONE re-publication (`syncPublishedTools`), so the
   *  live surface follows the set **at its own instant** instead of an unrelated composition's. **OPTIONAL**, so a node
   *  fixture with no transport stays lawful; **CONTAINED** by the executor, so a sink that throws is the host's own and
   *  never loses the act it reports. */
  readonly onActivationChanged?: () => void
  /** **THE CO-EFFECT FACTS, AT THE RAISE** (`D-331`): what the app holds provisioned — the active modules, the listener
   *  addresses, the declared panes, the groups and the placeholders — read from the THREE stores at the instant a move is
   *  raised. **OPTIONAL**: absent, the executor answers its own modules and active listener addresses and nothing else. */
  readonly facts?: () => CoeffectFacts
  /** **WHETHER A STORE TURN IS IN FLIGHT** (`D-467`): a main half's store is the host's store, and a write made from
   *  inside a delivery would re-enter the channel writer. The composition wires this to the writer's own flag, so the
   *  main-half store answers `reentrant-call` exactly while a listener body is running. Absent (a node fixture) is
   *  "no turn stands" — the lawful reading for a host with no channel. */
  readonly reentrant?: () => boolean
}

/** `L2` §11's FIVE doors: `install`, `deactivate`, `activations` and `invoke` — THE DOOR, the ONE route by
 *  which the transport reaches a `module:<name>.<tool>` handler, answering that handler's own value
 *  VERBATIM or an `InvocationRefusal` (`ASM-MS-4`, `D-105`). **AND `storageOf` IS THE SIXTH, AND IT IS A READ**
 *  (`C-18`, `D-426`): the channel's client-storage route asks the executor for the module's LIVE table so the two halves'
 *  `ctx.storage` answer from one authority — no second table, no path and no grant composed here. */
export interface ModuleExecutor {
  install(delivery: ModuleDelivery): readonly ModuleVerdict[]
  deactivate(name: string): DeactivationVerdict
  /** The published names and the declarations: NO TOOL HANDLER leaves this answer (`L2` §11). */
  activations(): readonly Activation[]
  /** THE DOOR: reads the STANDING record's handler map at the turn, so a name `deactivate` deleted is
   *  refused by value; `args` travels BY IDENTITY, with no schema and no wrapper beside it. */
  /** THE DOOR's one route. `caller` is the host's authenticated context for this invocation; absent is a host-internal or
   *  fixture call and mints no handle (a capability-mode service request then refuses). */
  invoke(toolName: string, args: unknown, caller?: InvocationCaller): unknown | Promise<unknown>
  /** **RE-CLASSIFY EVERY ADMITTED MODULE AGAINST THE FACTS THAT STAND NOW** (`D-332`): the two sources the executor
   *  cannot observe — the gate's enabled groups (the crossing's `security.set`) and the registry's recomposition — call
   *  this after their write. It activates/deactivates only the DIFFERENCE, announces a changed set, and raises the moves
   *  its own changes imply. A projection of the same classification `install` uses; no second authority. */
  reclassify(): void
  /** **THE ADMITTED-BUT-INACTIVE NAMES** (`D-337`, `AN-42`): modules the executor holds whose co-effects are unsatisfied.
   *  Installed, unpublished, and PAINTED as such by the roster — a projection of the same two sets, never a second state. */
  inactive(): readonly string[]
  /** **THE MODULE'S LIVE STORAGE TABLE** (`C-18`, `D-426`): the per-activation table the module's MAIN half holds, read by
   *  name. A module that is not active answers `undefined`, never a table a listing remembered. */
  storageOf(module: string): StorageTable | undefined
  /** **THE ACTIVATION STATUS, READ AT THE CALL** (`D-463`): the same two sets `activations()` and `inactive()` project,
   *  plus the refusal the last activation answered. A census reader (`module.list`) projects it beside the row; it is
   *  never persisted into the census record. */
  status(name: string): ModuleStatus
}

/** The DECLARATION's handle, `module:<name>#<key>`, disjoint from constraint ids (`C-3`, `D-310`). */
export function moduleHandle(module: string, key: string): string {
  return `module:${module}#${key}`
}

/** The PUBLISHED tool name, `module:<name>.<tool>` (`L2` §11, `C-3`). */
export function toolName(module: string, tool: string): string {
  return `module:${module}.${tool}`
}

/** The number the BUILD carries, read off its own manifest and never re-spelled (`C-11`, `D-44`). */
export function appVersion(): string {
  return String(build.version ?? '')
}
