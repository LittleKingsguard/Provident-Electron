// src/shared/types.ts — the IPC + MCP contract between the Electron main
// process (MCP server) and the renderer (provident-ssr graph + DOM render).
//
// This is the "Phase C" seam (the upstream project's parked cross-process
// MCP/Electron endpoint — docs/pending.md, ssr-synthetic-event.md §3): the
// payloads crossing the IPC boundary MUST be JSON-safe (structured-clone
// args). The renderer owns the producing graph; the main process owns the MCP
// server and forwards tool calls over IPC (renderer DOM + IPC bridge).

import type { ConstraintDeclaration, DeliveryPolicy, RequestDeclaration } from './module-broker.js'
import type { ModuleAuthDeclaration } from './auth.js'
import type { TileDeclaration } from './tiles.js'

/** A render target in the producing graph. Two vocabularies per the Phase B
 *  synthetic-event contract (docs/specs/ssr-synthetic-event.md §2.2):
 *  ERGONOMIC — an authored `css.id`; AUTHORITATIVE — a `nodeId`/`wire`. */
export type DispatchTarget =
  | { kind: 'cssId'; cssId: string }
  | { kind: 'nodeId'; nodeId: string }
  | { kind: 'wire'; wire: string }

/** The synthetic-event dispatch request (Phase C: idempotent requestId +
 *  structured-clone JSON args + flush-before-response). */
export interface DispatchRequest {
  /** Caller-supplied idempotency key. The ENGINE applies the opt-in bounded
   *  `requestId` dedup (ssr-synthetic-event.md §3.3): a duplicate within the
   *  window (same requestId AND same (target, event)) returns the first
   *  caller's report — the idempotent echo an MCP host wants. */
  requestId?: string
  target: DispatchTarget | string
  event: string
  args?: unknown[]
}

export interface DispatchResult {
  /** The contained `HandlerResult[]` from the shared dispatch-report surface
   *  (`Supervisor.dispatchAndReport` — ssr-synthetic-event.md §3). */
  results: unknown[]
  /** Node ids dirtied by the dispatch's apply cascade (engine-derived:
   *  `apply().dirtied ∪ keys(takePass2States())`, awaited-flush-bounded). */
  dirtied: string[]
  /** The live `#app` innerHTML after the re-render. */
  renderedHtml: string
  /** The SSR re-emit (SSRFragmentAdapter) after the re-render. */
  ssrHtml: string
}

export interface RenderedHtmlResult {
  /** The live `#app` innerHTML (the DOM view). */
  renderedHtml: string
  /** The SSR fragment re-emitted from the same graph (the build-time view). */
  ssrHtml: string
  /** Node/compile census snapshot for debugging exposure. */
  census: Census
}

/** 0.2 Feature 2 — the MarkdownAdapter endpoint result (`provident.get_markdown`):
 *  the simplified text-only output document for agentic consumers. */
export interface MarkdownResult {
  /** The markdown text re-emitted from the current graph (non-interactive:
   *  on:* and data:* props dropped). */
  markdown: string
  /** Node/compile census snapshot. */
  census: Census
}

export interface NodeInfo {
  nodeId: string
  cssId?: string
  propsId?: string
  type: string
  content?: unknown
  state: string
  inTree: boolean
  handlers: Array<{ name?: string; event?: string; phase?: string }>
}

export interface ListTargetsResult {
  nodes: NodeInfo[]
}

export interface NodeStateResult {
  nodeId: string
  /** The node's pass-2 resolved states (read-only snapshot, JSON-safe). */
  states: unknown[]
  census: Census
}

export interface Census {
  registered: number
  inTree: number
  unplaced: number
  destroyed: number
  prototypes: number
}

// ---- battery tool payloads (docs/specs/e2e-test-battery.md §3) -------------

export interface LoadResult {
  census: Census
  renderedHtml: string
  ssrHtml: string
  warnings: unknown[]
}

export interface LoadPayload {
  kind: 'envelope' | 'doc' | 'commands'
  envelope?: unknown
  doc?: unknown
  commands?: unknown[]
  userData?: unknown
}

export interface OpResult {
  status: string
  dirtied?: string[]
  minted?: string[]
  renderedHtml: string
  ssrHtml: string
  warnings: unknown[]
}

export interface ExportResult {
  export: unknown
  census: Census
}

export interface ValidateResult {
  valid: boolean
  censusMatch: boolean
  treeSigMatch: boolean
  warnings: unknown[]
}

export interface TeardownResult {
  census: Census
  renderedHtml: string
  warnings: unknown[]
}

/** J (journal-endpoint-review.md J2/J3) — the `provident.journal` result. The
 *  engine's `UndoRedoReport` (provident-ssr 0.2.1) is surfaced faithfully:
 *  `status` ('applied'|'no-op'|'base-boundary'), `scheduledDirtied` (the
 *  markPass2-SCHEDULED pending-flush set), `stackTopKind`/`redoTopKind`, and
 *  `baseBoundary`. The host re-renders after the op and returns both views +
 *  warnings. */
export interface JournalResult {
  status: 'applied' | 'no-op' | 'base-boundary'
  /** The markPass2-SCHEDULED (pending-flush) set from the engine report. */
  scheduledDirtied: string[]
  /** kind of the post-op undoStack top (next undoable), if any. */
  stackTopKind?: string
  /** kind of the post-op redoStack top, if any (replay may clear it). */
  redoTopKind?: string
  /** true when the undo cursor sits at the condensed base. */
  baseBoundary: boolean
  /** The live `#app` innerHTML after the re-render. */
  renderedHtml: string
  /** The SSR re-emit (SSRFragmentAdapter) after the re-render. */
  ssrHtml: string
  warnings: unknown[]
}

export interface CodeGetResult {
  path: string
  value: unknown
}

export interface CodeSetResult {
  ok: boolean
  path: string
  wrote: unknown
}

export interface CodeCreateResult {
  ok: boolean
  path: string
  appendedAt: number
}

export interface CodeDeleteResult {
  ok: boolean
  removed: unknown
}

export interface CodeValidateResult {
  valid: boolean
  warnings: unknown[]
  shape: string
}

/** B4 (loadbatch-review.md) — a single `code.loadBatch` op. A discriminated
 *  union: `set`/`create`/`delete`, mirroring the individual `code.*` tools.
 *  The `delete` addressing rule (path-index vs `index` arg, mutually exclusive)
 *  is pinned. */
export type CodeBatchOp =
  | { op: 'set'; path: string; value: unknown }
  | { op: 'create'; path: string; entry: unknown }
  | { op: 'delete'; path: string; index?: number }

/** B5 — the `code.loadBatch` result: the re-derive `LoadResult` + a per-op
 *  status array (or, on rejection, the failing op index + code). */
export interface CodeLoadBatchResult extends LoadResult {
  /** per-op status, in order (`applied` for each successful op). */
  ops: Array<{ op: string; path: string; status: 'applied' }>
}

// ---- module.* extension system (docs/specs/module-import-proposal.md §2/§3) --

/** A module's declared capability surface. */
/** ONE listener declaration as the MANIFEST spells it (`module-system`'s `S-11`, `C-3`): the address it watches and
 *  its two optional halves — `main` a function-STRING the entry's own `ctx.declare` repeats as a live function, `client`
 *  the realm listener's OWN name (`onDelivery`'s key). **THIS MEMBER IS THE ONE A MODULE MUST FILL TO BE BOUND AT ALL**,
 *  so it stands in the contract and not only in the executor's cast (`AN-21`). */
export interface ModuleListenerDeclaration {
  readonly address: readonly string[]
  readonly main?: string
  readonly client?: string
  /** **THE SUBSCRIPTION'S OPTIONAL TERMS** (Stage 0, `D-366`/`D-369`): timeout, retries, interval, `once`, `priority`.
   *  Carried on the declaration, never at the call site; the bounds are `BROKER_LIMITS` and a malformed policy is
   *  dropped with the listener kept (`D-12a`). **Nothing routes it yet.** */
  readonly policy?: DeliveryPolicy
}

/** ONE GROUP A MODULE DECLARES (`S-8`, `ASM-GD-3`): the id, the label the renderer's roster paints (`S-10`), and the
 *  module's OWN tools in it. **The label rides the DECLARATION and never a registry entry** — an entry is per-id and
 *  carries `{id, source, origin}` (`C-9`; `docs/L2/declaration-registry/interface.md` §2). */
export interface ModuleGroupDeclaration {
  readonly id: string
  readonly label: string
  readonly tools?: readonly string[]
}

/** **THE FOUNDATION'S GROUP DOMAIN (`C-4`, `ASM-SP-2`): the six ids WITH the labels their owner authored, in roster
 *  order.** A label is its declarer's (`C-9`), so it rides the foundation's contribution and is not a table elsewhere;
 *  `TOOL_GROUP_IDS` is this list's projection — membership, order and use unmoved, and the six ids one spelling
 *  (`docs/L3/mcp-surface/group-domain.md` §2; `docs/L3/secure-panels/roster-and-placeholders.md` §3). **THE LABELS ARE
 *  THE FOUNDATION'S OWN TEXT** and are the roster's first paint until a delivery states a grant. */
export interface FoundationGroup {
  readonly id: string
  readonly label: string
}

export const FOUNDATION_GROUPS: readonly FoundationGroup[] = [
  { id: 'read', label: 'read (get_rendered_html, get_markdown, list_targets, get_node_state, code.get, code.validate)' },
  { id: 'dispatch', label: 'dispatch (synthetic event driving)' },
  { id: 'graph', label: 'graph (load, op, export, validate, teardown)' },
  { id: 'code', label: 'code (code.set/create/delete/load — evaluates handler bodies)' },
  { id: 'module', label: 'module (module.install/update/list + module:<name>.<tool> extensions — trusted-equivalent to code)' },
  { id: 'data', label: 'data (data.read/write/delete/list/journal/rollback — the central store, and undo)' },
]

/** The six ids, unmoved in membership, order and use — the foundation's contribution to the registry and the gate's
 *  default set (`S-8`), projected from the pairs so no second spelling exists. */
export const TOOL_GROUP_IDS: readonly string[] = FOUNDATION_GROUPS.map((group) => group.id)

/** **THE METHODS A DECLARED SERVICE MAY BE CALLED WITH, AND THE ONLY ONES** (`D-350`'s `C-17`): a closed set, so a
 *  declaration's `methods` is a SUBTRACTION from it and never a vocabulary of its own. */
export type ServiceMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD'

/** The closed set as a VALUE, for the runtime and the admission — ONE spelling, never a second literal (`D-129`). */
export const SERVICE_METHODS: ReadonlySet<string> = new Set<ServiceMethod>(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD'])

/** **ONE EXTERNAL SERVICE A MODULE DECLARES** (`C-17`, `D-350`): the production app is configured to connect by a MODULE
 *  CHANGE — the manifest names the services and their endpoints, and the host resolves them. **THE MODULE NAMES A SERVICE
 *  AND NEVER A URL AT THE CALL**: the runtime resolves `name` against this declaration, so the endpoint the module can
 *  reach is the one the operator reviewed in the manifest, not one the code composes at run time. */
export type ServiceCwd = 'app' | 'userData' | 'module'

/** **ONE SERVICE'S READINESS** (`D-599`, FR-25): an optional probe after the spawn. `http` polls a path joined to the
 *  effective endpoint; `stdout` waits for a line containing `expect` (and captures the token after `prefix`, if any). The
 *  timeout is bounded; expiry is a refusal, never a hang. */
export interface ModuleServiceReady {
  readonly probe: 'http' | 'stdout'
  /** `http` only: the path joined to the endpoint. A leading `/` is the endpoint's root. */
  readonly path?: string
  /** `stdout` only: a literal the framed line must contain. */
  readonly expect?: string
  /** `stdout` only: the token's prefix on the ready line; the remainder is the injected `auth` credential. */
  readonly prefix?: string
  readonly timeoutMs: number
}

/** **ONE SERVICE'S LIFECYCLE** (`D-599`, FR-25): the declaration is the host's instruction, never a runtime string. The
 *  command is absolute (or `~`-rooted) and runs without a shell; `cwd` is a closed token; `env` merges over a reserved base;
 *  `port` substitutes `${PORT}` in the endpoint/args. The executor, the enable/approval record and the events land with it. */
export interface ModuleServiceLifecycle {
  readonly command: string
  readonly args?: readonly string[]
  readonly cwd?: ServiceCwd
  readonly env?: Readonly<Record<string, string>>
  readonly ready?: ModuleServiceReady
  readonly stop?: 'sigterm' | 'sigkill'
  readonly restart?: { readonly max: number; readonly backoffMs: number }
  readonly port?: { readonly from: 'allocated' }
}

/** **THE STDOUT CREDENTIAL'S OWN CAPTURE** (`D-605`, FR-27): independent of the readiness probe. A service that prints its
 *  credential on stdout is captured by a permanent line observer, and the door injects `header: scheme + ' ' + value` when
 *  no operator `auth` overrides it. `maxChars` bounds the captured value (default 4096); an overlong value is not a
 *  credential and is ignored. */
export interface ModuleServiceCapture {
  /** The one arm this release owns: a line on the child's stdout. */
  readonly from: 'stdout'
  /** The framing text the value follows on the line; the rest of the line (trimmed) is the credential. */
  readonly prefix: string
  /** An optional substring the line must carry before it is considered, the `ready.expect` grammar. */
  readonly expect?: string
  /** The request header the value is sent in. */
  readonly header: string
  /** The optional scheme prefixed to the value (`Bearer`), separated by one space. */
  readonly scheme?: string
  /** The captured value's bound; default 4096. */
  readonly maxChars?: number
}

/** **THE HOST-CAPABILITY MODE** (FR-FOUNDATION-01, `0.5.0`; the canonical token is `D-26`'s). It is **mutually exclusive**
 *  with `capture` and the operator's vault `auth`; a declaration naming two arms is refused, never given a precedence. */
export type ServiceAuthMode = 'host-capability'

/** **THE MANIFEST'S POLICY REQUEST** (`D-26`): the manifest asks for an audience/scope/key ring; the **operator's**
 *  service-level snapshot carries the approved allowlist and the digest. The manifest never carries `policyDigest` or
 *  `allowedModules` — a self-proof is refused by name. */
export interface CapabilityPolicyRequest {
  readonly audience: string
  readonly scope: string
  readonly keyIdRef: string
}

/** **THE OPERATOR'S SERVICE-LEVEL POLICY SNAPSHOT** (`capabilityPolicies.services[service]`): the one approved policy for a
 *  service, referenced by every module that consumes it. `allowedModules` is the service's client allowlist; `policyDigest`
 *  is the host-computed SHA-256 of `capabilityPolicyCanonicalJson`; the provenance is the operator's approval. */
export interface CapabilityPolicySnapshot extends CapabilityPolicyRequest {
  readonly allowedModules: readonly string[]
  readonly policyDigest: string
  readonly approvedAt: string
  readonly approvedBy: string
}

/** One operator-provisioned control key (the host's control public key for the bridge to verify; the host's private key
 *  lives in the operator's vault/OS keystore). The external service's bridge identity is the `bridgePublicKeys` arm. */
export interface CapabilityControlKey {
  readonly kid: string
  readonly publicKey: string
  readonly notBefore: string
  readonly notAfter?: string
  readonly approvedBy: string
  readonly approvedAt: string
}

/** **THE CONTROL RECORD** (`capabilityPolicies._control[service]`): the host control keys the bridge verifies, and — for an
 *  external service the host does not spawn — the bridge's public keys (the host verifies the bridge's hello) and the
 *  loopback control endpoint the host connects to. */
export interface CapabilityControlRecord {
  readonly controlPublicKeys: readonly CapabilityControlKey[]
  readonly bridgePublicKeys?: readonly CapabilityControlKey[]
  readonly controlEndpoint?: string
}

/** The additive top-level key `provident-services.json` carries beside the per-module `services` table. */
export interface CapabilityPolicies {
  readonly services?: Readonly<Record<string, CapabilityPolicySnapshot>>
  readonly _control?: Readonly<Record<string, CapabilityControlRecord>>
}

/** The invocation's principal class (the canonical's `kind`; `module` is not signed because a capability call requires a
 *  host-minted handle). */
export type CapabilityKind = 'human' | 'agent'
/** The trusted delivery origin (the canonical's `transport`; `window` is an origin, not a network transport). */
export type CapabilityTransport = 'stdio' | 'http' | 'window'

export interface ModuleServiceDeclaration {
  /** The module-scoped name the entry's `ctx.service(name)` resolves: lowercase, no `.` and no `:` (the module's own
   *  namespace). **A DUPLICATE NAME IS ONE REFUSAL AND NOT TWO** (`D-129`'s rule applied to this domain). */
  readonly name: string
  /** The absolute `http:`/`https:` base URL. The HOST joins a request's relative path to it and refuses anything that
   *  would leave its origin, so no declaration can be redirected into a second host. With `lifecycle.port`, the endpoint
   *  may carry the `${PORT}` token, substituted when the port is allocated. */
  readonly endpoint: string
  /** A SUBTRACTION from `ServiceMethod`: absent means the whole closed set; present means those methods and no others. */
  readonly methods?: readonly ServiceMethod[]
  /** **THE LIFECYCLE** (`D-599`): absent is the 0.3.x resolution — a service the host calls but never starts. Present is a
   *  process the host supervises; the operator enables it in `provident-services.json` before anything starts. */
  readonly lifecycle?: ModuleServiceLifecycle
  /** **THE STDOUT CREDENTIAL'S CAPTURE** (`D-605`): how the host reads the service's own credential from its stdout and
   *  which header carries it. The operator's `auth` (vault `secretRef`) wins when it stands; the capture still runs so the
   *  log ring is scrubbed. A local lifecycle is required. */
  readonly capture?: ModuleServiceCapture
  /** **THE HOST-CAPABILITY MODE** (FR-FOUNDATION-01): the host signs a per-call capability from the invocation context and
   *  injects it; the service's policy is the operator's service-level snapshot. Mutually exclusive with `capture` and the
   *  operator's vault `auth`; capability mode requires a conforming module name and a local lifecycle or an external
   *  service's control endpoint. */
  readonly auth?: ServiceAuthMode
  /** **THE POLICY REQUEST** (`D-26`): audience/scope/keyIdRef; the operator's snapshot is the approval. */
  readonly capability?: CapabilityPolicyRequest
}

/** **TWO MEMBERS LEFT THE GRAMMAR** (`D-352`): `hooks` and `transforms` were declared and parsed and **no consumer ever
 *  ran them**, so a module author read a promise the host did not keep. They are retired whole — the `OWED-6` precedent:
 *  a member with no executor is deleted, not documented around. A grammar that wants a render hook or a transform must
 *  land its consumer in the same edit that declares the member. */
/** **THE ZONE DECLARATION — THE LAST UNTYPED DOMAIN, TYPED** (`D-395`, the pass `C-4`'s rule named): a module may declare a
 *  zone of its own — a position INSIDE the stage, so a pane can be its child (`D-392`). **`size` IS REQUIRED AND IS NOT A
 *  TASTE**: `zones-must-stand` refuses a memberless record (measured: `ConstraintPassRefused`), so a declared zone must state
 *  the figure `['zones', id, 'size']` mints with; a default invented here would be a second authority beside the record. */
export interface ZoneDeclaration {
  /** The DECLARED RECORD ID: `['zones', zoneId]`'s key, and the id a pane's `zone` names. */
  readonly zoneId: string
  /** The zone's declared `size` — the figure the creation repair mints with. */
  readonly size: number
  /** **THE ZONE'S OWN ORIENTATION** (`D-410`, `AN-53`'s fix): `horizontal` arranges panes SIDE BY SIDE, so the extent a
   *  person drags is a pane's WIDTH and its strip stands in the right lane; `vertical` STACKS them, so the strip is the
   *  bottom edge. **ABSENT IS THE MEASURED FALLBACK AND NOT A GUESS**: the closed four derive it from the zone's id, and a
   *  module zone stating none keeps the horizontal-strip form it had before this member existed (the `AN-53` behaviour,
   *  preserved until its declarer states one). */
  readonly axis?: 'horizontal' | 'vertical'
}

/** **THE STORAGE DECLARATION** (`C-18`, `D-403`): one DURABLE ROOT per module, NAMED by the module and PLACED by the
 *  host. **THE MODULE NAMES A NAME AND NEVER A PATH**: the physical directory is
 *  `<the host's storage root>/modules/<module>/<name>`, so the root a module can reach at run time is the one the operator
 *  reviewed in the manifest, exactly as `C-17`'s endpoint is. **THE NAME IS THE MODULE'S OWN NAMESPACE** — lowercase, no
 *  `.` and no `:` — so a declaration can collide with nothing but itself, and a duplicate is ONE refusal naming it
 *  (`D-129`). **NO QUOTA MEMBER**: the host's bounds are constants of the door (`storage.ts`), and a per-declaration figure
 *  would be a second authority beside them with no reader. */
export interface ModuleStorageDeclaration {
  /** The module-scoped root name the entry's `ctx.storage(name)` resolves. */
  readonly name: string
}

/** **THE FAMILY DECLARATION** (`C-19`, `D-405`): one DURABLE RECORD FAMILY per module, NAMED by the module and MINTED by
 *  the host. **THE MODULE STATES THE ROOT AND ITS INITIAL RECORD, AND NEVER A REPAIR**: the store's repair is a function,
 *  and a function is not manifest data (`AN-36`) — so the host owns ONE generic repair, *"the declared record stands when
 *  the root holds none"*, and the module cannot substitute a body of its own for it. **THE ROOT IS THE MODULE'S OWN
 *  NAMESPACE** — lowercase, no `.` and no `:` — and it may not name a foundation family (`src/shared/view-shape.ts`'s
 *  published list, beside `DECLARED_ZONE_IDS`), whose owners are elsewhere (`C-5`). **`record` IS THE INITIAL VALUE AND `{}` IS THE DECLARED ABSENCE**: a family
 *  is a record, so a non-object initial value is refused at admission rather than minted and never read. */
export interface ModuleFamilyDeclaration {
  /** **WHO MAY WRITE THE FAMILY** (`D-469`, UR-09's authority): `'module'` (the default) is the module's own writes; `'module+agent'`
   *  admits the agent's `provident.data.write`/`delete` at the root through the realm arm. The host's repair is always the
   *  module's, so an agent write still meets the family's declared constraint. */
  readonly authority?: 'module' | 'module+agent'
  /** The family's root segment — `[root]` is the family's address, and the module writes under it. */
  readonly root: string
  /** The initial record the host's repair mints when `[root]` holds nothing; absent is `{}`. */
  readonly record?: Readonly<Record<string, unknown>>
  /** **THE MODULE DECLARES WHETHER THE FAMILY MUST SURVIVE A RELAUNCH** (`D-423`): `true` asks the host for a `file` family,
   *  which is lawful only on a realm whose register is `file` (a `saveCall` bridge stands). **A HOST THAT CANNOT PLACE IT
   *  DOES NOT DEGRADE SILENTLY**: the family is skipped and the skip is named, because a `mem` family declared durable would
   *  be the second authority `D-129` refuses. Absent is `mem`, the realm's default beside `zones`. */
  readonly durable?: boolean
}

/** **THE STYLE DECLARATION** (`C-20`, `D-406`): one sheet of CSS per entry, NAMED by the module and COMPOSED by the host.
 *  **THE MODULE STATES THE TEXT AND NEVER A FILE, A LINK OR A PLACEMENT**: the host composes one `<style>` node with the
 *  declaration's text and its own id, contributes it under the app root and withdraws it with the module — so the sheet is
 *  provident data like every other node (`D-305`'s UI authority), and its lifetime is the activation's. **NO EXTERNAL
 *  RESOURCE IS REACHABLE FROM THE TEXT**: `@import` and `url(` are refused at admission, because a sheet that could fetch
 *  would be an egress door the manifest never declared (`C-17`'s rule). */
export interface ModuleStyleDeclaration {
  /** The module-scoped name: lowercase, no `.` and no `:`, unique within the manifest. */
  readonly id: string
  /** The CSS text the host composes into the node; bounded, and with no external-resource position. */
  readonly text: string
}

/** **THE SETTINGS DECLARATION** (`C-21`, `D-408`): one SECTION of the settings surface per entry, NAMED and LABELLED by the
 *  module and FRAMED by the host. **THE MODULE STATES THE NAME AND THE HEADING, AND NEVER A CONTROL**: the host authors the
 *  section's frame and pins one region inside it (`settings-<module>-<id>`), and the module fills that region with its own
 *  authored nodes through the SAME `ctx.graph` path a placeholder uses (`S-21`) — so the control, its handler and its writes
 *  are the module's, and no new value store, bridge route or ctx member is minted for them. */
export interface ModuleSettingsDeclaration {
  /** The module-scoped name: lowercase, no `.` and no `:`, unique within the manifest and the pane. */
  readonly id: string
  /** The section's heading, AUTHORED by the module that owns it (`C-9`'s label rule one surface over). */
  readonly label: string
}

/** **THE DIALOGUE DECLARATION** (`C-23`, `D-413`): one host-owned file/directory dialog per entry, NAMED by the module and
 *  shown by the host. **THE MODULE NAMES A DIALOGUE AND NEVER A PATH**: the operator picks, the host answers the chosen paths,
 *  and a `file` handle reads only what that pick returned — so *File → Import…* is expressible without a path position. */
export interface ModuleDialogueDeclaration {
  /** The module-scoped name: lowercase, no `.` and no `:`, unique within the manifest. */
  readonly name: string
  /** **THE PICKER'S KIND, AND THE VERBS IT CARRIES** (`D-420`): `file` picks files and the handle READS them; `save` picks
   *  one path to write and the handle WRITES it (the operator's save dialog); `directory` picks directories, whose contents
   *  this door does not open (a picked directory is a PATH, not a root — a directory-relative slice is a later door). */
  readonly kind: 'file' | 'save' | 'directory'
}

/** ONE KEY A MODULE CLAIMS (`D-432`): a canonical chord and one of its own declared tools. */
export interface KeyDeclaration {
  /** The canonical chord (`normalizeChord`'s spelling): modifiers in the fixed order plus a letter/digit/function/named key. */
  readonly key: string
  /** The module's OWN declared tool, fired with no arguments. An undeclared tool is dropped by name at the parse. */
  readonly tool: string
}

/** **THE KEY ACT'S ANSWER** (`D-432`): the chord, the act's arm (foundation or a module's own tool), and the act's own
 *  answer; `ignored` for a chord nobody declared; a refusal VALUE for a malformed or inactive chord. */
export type KeyActAnswer =
  | { readonly status: 'handled'; readonly chord: string; readonly act: 'foundation'; readonly role: 'resetzoom' | 'zoomin' | 'zoomout' | 'togglefullscreen'; readonly answer: unknown }
  | { readonly status: 'handled'; readonly chord: string; readonly act: 'module'; readonly module: string; readonly tool: string; readonly answer: unknown }
  | { readonly status: 'ignored'; readonly chord: string }
  | { readonly status: 'refused'; readonly chord: string; readonly reason: 'key-malformed' | 'key-inactive'; readonly message: string }

/** **ONE PUBLIC ALIAS FOR ONE DECLARED TOOL** (`UR-03a`, `D-447`): the tool is the module's OWN bare name and the
 *  name is the leaf under the app's boot-owned namespace. The internal `module:<name>.<tool>` identity is unchanged; the
 *  alias is a second spelling of the same handler, and `provident.*` is never claimable. */
export interface ModulePublicToolDeclaration {
  readonly tool: string
  readonly name: string
}

/** **THE APP'S BRANDING, AS A MODULE DECLARES IT** (`D-497`): a display name for the process/title and the in-bar name, a
 *  data-URL icon for both the in-bar mark and the window/dock, and the loading indicator's configuration. The module
 *  DECLARES; the foundation applies both halves (main: process/window/dock; renderer: `#app-name` and the indicator) and
 *  reverts on deactivation. One active claim stands; the resolver's last active declarer wins. */
export interface ModuleAppDeclaration {
  /** The app's display name, 1–64 characters with no control characters. */
  readonly name?: string
  /** **THE WINDOWS APPLICATION USER MODEL ID** (`D-602`): applied with `app.setAppUserModelId` while the declaring module is
   *  active, and reverted to the foundation's own id when it deactivates. 1–128 characters, no whitespace or control
   *  characters — the platform's own rule for an explicit id. It is a Windows taskbar/notification identity and a no-op
   *  elsewhere. */
  readonly appUserModelId?: string
  /** A `data:image/png`/`jpeg`/`webp` base64 URL — the in-bar mark and the window/dock icon. */
  readonly icon?: string
  /** The loading indicator: shown automatically while renderer data/render work is in flight, then faded out. */
  readonly loading?: ModuleLoadingDeclaration
}

/** **THE LOADING INDICATOR'S CONFIGURATION** (`D-497`): the label, the delay before showing (so a fast turn does not
 *  flicker), the minimum visible time, and the fade. The foundation's activity counter drives it; a module never toggles
 *  it by hand. */
export interface ModuleLoadingDeclaration {
  readonly label?: string
  readonly delayMs?: number
  readonly minVisibleMs?: number
  readonly fadeMs?: number
  /** **THE MODULE'S OWN ANIMATION** (`D-498`): the CSS `animation` SHORTHAND applied to the foundation's loading ring
   *  (`#app-name[data-loading="true"]::after`), e.g. `pulse 1.2s ease-in-out infinite`. The `@keyframes` it names travel
   *  through the module's ordinary `styles` declaration (the one CSS door), and an omitted shorthand leaves the
   *  foundation's default spinner. The value is judged by `appAnimationRefusal` in `app-branding.ts` at BOTH admission and
   *  the renderer's write, so a census-carried value cannot reach the sheet unchecked. */
  readonly animation?: string
}

export interface ModuleCapabilities {
  tools?: string[]
  /** **THE APP'S PUBLIC ALIASES** (`UR-03a`, `D-447`): each maps one of this module's OWN declared tools to a leaf under
   *  the boot-owned app namespace. Admission refuses a missing namespace, a foundation name and a duplicate alias. */
  publicTools?: readonly ModulePublicToolDeclaration[]
  /** The listener declarations the entry's `ctx.declare` repeats (`declaredListeners`, `compare`). */
  listeners?: ModuleListenerDeclaration[]
  /** The group domain's module half (`S-8`): one entry per group the module declares, its label its own. */
  groups?: readonly ModuleGroupDeclaration[]
  /** **The pane domain's module half** (`S-17`, `C-9`): one entry per pane the module declares — the five nouns the pane
   *  API owns plus the two arrays of `S-1` declarations PLACED on it. Before `S-17` this member was read structurally by
   *  `declarationsOf` and kept by no parser, so a module's pane declarations never reached the census at all. */
  panes?: readonly PaneDeclaration[]
  /** **THE KEYBOARD'S MODULE HALF** (`D-432`): one `{key, tool}` per chord the module claims, where `tool` is one of
   *  the module's OWN declared tools. The key fires that tool; the agent's equivalent is `module:<name>.<tool>`, so
   *  parity is by construction and no key press is ever an agent act. */
  keys?: readonly KeyDeclaration[]
  /** **The zone domain's module half** (`D-392`/`D-395`): one entry per zone the module declares — a position inside the
   *  stage, with the size its record mints with. **THE FOUNDATION'S FOUR STAY `DECLARED_ZONE_IDS`** and are not declared
   *  here; this member is the module's own. */
  zones?: readonly ZoneDeclaration[]
  /** **The tab-template point's module half** (`S-19`, `C-5`): one entry per template — a key, a constraint at ITS OWN
   *  address, a subscription at the crossing's `['tabs']`, and an action NAME as the stage (`docs/L3/store-tabs-record/
   *  tab-template.md` §2). The record's own six declarations and its `order` seat do not move for any of them. */
  templates?: readonly TabTemplateDeclaration[]
  /** **The external services this module declares** (`C-17`, `D-350`): one entry per connector the host resolves and
   *  the entry's `ctx.service(name)` reaches. **THE DECLARATION IS THE ALLOW-LIST** — the call names a service, never a
   *  URL — and every use has an inverse at deactivate. Carried here as manifest data; the host's admission judges it. */
  services?: readonly ModuleServiceDeclaration[]
  /** **The durable storage roots this module declares** (`C-18`, `D-403`): one entry per named root the host places under
   *  its own modules directory. The declaration is the allow-list; a name it does not carry answers `storage-unknown`. */
  storage?: readonly ModuleStorageDeclaration[]
  /** **The host-owned dialogs this module declares** (`C-23`, `D-413`): one entry per dialogue, each a file or a directory
   *  dialog the HOST shows. The declaration is the allow-list; the operator's pick is the grant. */
  dialogues?: readonly ModuleDialogueDeclaration[]
  /** **The settings sections this module declares** (`C-21`, `D-408`): one entry per section the host frames in the settings
   *  pane, each with one pinned region the module fills with its own authored nodes. The declaration is the allow-list. */
  settings?: readonly ModuleSettingsDeclaration[]
  /** **The CSS the host composes for this module** (`C-20`, `D-406`): one entry per sheet, each a `<style>` node the host
   *  owns and withdraws with the activation. The declaration is the allow-list; there is no stylesheet path and no link. */
  styles?: readonly ModuleStyleDeclaration[]
  /** **The durable record families this module declares** (`C-19`, `D-405`): one entry per root the host mints in its own
   *  store. The declaration is the allow-list; the module writes under the root it named, and no other, and a foundation
   *  family's root is refused (`src/shared/view-shape.ts`'s list). */
  families?: readonly ModuleFamilyDeclaration[]
  /** **THE STORE ADDRESSES THIS MODULE OWNS** (`D-468`): each entry is an address PREFIX; the module and its
   *  descendants are its own data for writes and store constraints, and a module that `requires` this one inherits the
   *  set. Absent is no declared store data — a module that writes there must declare it. */
  addresses?: readonly (readonly (string | number)[])[]
  /** **The overlay's placeholder ids** (`S-21`, `C-8`): the pinned regions this module FILLS — each one of
   *  `PLACEHOLDER_IDS`. **THE IDS ARE THE DECLARATION AND THE NODES ARE THE CONTRIBUTION** (`ASM-PC-2`): a `GraphContribution`
   *  whose `parent` is one of these carries the nodes, and they are merged into the isolated graph BEFORE its translation. */
  placeholders?: readonly string[]
  /** **DEPENDENCIES ARE CONSTRAINT ROWS, NOT A POLICY ARRAY** (`D-366`): one row is one edge (`after` XOR `transform`),
   *  and a row may name a required module's handle. Stage 0 parses and admits them; the broker routes them at Stage 4. */
  constraints?: readonly ConstraintDeclaration[]
  /** **THE PAGE-CALLABLE TOOLS** (`D-367`): each must name a tool this module already declares; `retryable` is false
   *  unless its author says otherwise. Stage 0 parses and admits them; `ctx.call` lands at Stage 2. */
  requests?: readonly RequestDeclaration[]
  /** **THE APP'S BRANDING** (`D-497`): the display name, icon and loading configuration this module asks the foundation to
   *  apply while it is active. Declarative and validated at admission; the foundation owns both applications and their
   *  inverse. */
  app?: ModuleAppDeclaration
  /** **THE TILE LAYOUT** (`D-510`, branch `tile-layout`; the host application landed in `D-526`): the nested tile roots a
   *  module declares. Panes, zones, stages and chrome lanes are tile kinds; this member is the ONE layout authority the host
   *  paints from. The declaration is admitted by `admitTiles` (ids, kinds, axes, sizes and nesting); a structural change at
   *  runtime re-drives the paint, and a zone/stage/lane the tree does not name is refused by name. See
   *  `docs/guides/modules.md` §4 and `strata/records/tile-layout-refactor-plan.md`. */
  tiles?: readonly TileDeclaration[]
  /** **THE AUTH DECLARATION** (`D-567`): the module's own roles, the providers it names, the default gate and the
   *  per-surface overrides. Absent is public everywhere, the 0.1.x stance; `guest` is the public arm (`D-568`). */
  auth?: ModuleAuthDeclaration
}

/** **ONE TAB TEMPLATE A MODULE DECLARES** (`S-19`, `C-5`; `docs/L3/store-tabs-record/tab-template.md` §2): FOUR members,
 *  admitted whole — a key with no stage is a tab a person can open and cannot see, and a stage with no key is a builder
 *  nothing addresses (`D-105`'s value-and-subject rule applied to a compound). */
export interface TabTemplateDeclaration {
  /** **THE TAB'S OWN TEXT, AND ITS DECLARER'S** (`AN-35`'s shape (a), `C-9`'s label rule one row over): the tab's LABEL is
   *  AUTHORED and never derived from a key, because a label nobody wrote is the second authority `D-129` forbids. */
  readonly label: string
  /** The tab's `target` — the content reference, authored by the same hand: the row's `tab-has-content` judgement reads it. */
  readonly target: string
  /** THE TAB KEY IT INSTANTIATES, minted in the module's own namespace. **IT IS NEVER WRITTEN INTO `order` BY THE MODULE**:
   *  `['tabs', 'order']` is the record's leaf (`C-5`), so the record's own owner appends the key (`ASM-TT-1`). */
  readonly key: string
  /** An `S-1` declaration PLACED on the key: `{address, id, constraint}` at an address UNDER `['tabs', <key>]` and nowhere
   *  else. A pair at `TABS_RECORD_ADDRESS` is the record's and is refused by name. **THE BODY CROSSES AS A FUNCTION-STRING**
   *  (`AN-36`, `D-345`): the owner compiles it at admission, and a body that is neither a function nor a compilable string
   *  is refused `template-constraint-unresolved` while the key stands. */
  readonly constraint?: PaneConstraintDeclaration
  /** A SUBSCRIPTION at the crossing's own `['tabs']` — a subscriber adds no registration and no inverse (`C-5`). */
  readonly listener?: ModuleListenerDeclaration
  /** THE STAGE BUILDER'S NAME: an action the realm publishes (`ActionRecord.name`, `C-10`). **A NAME AND NEVER A BODY** —
   *  the action table is the one host-side name→function door, and a body here would be a second door. */
  readonly stage: string
}

/** ONE PANE A MODULE DECLARES (`S-17`, `C-9`; `docs/L3/module-system/pane-declaration.md` §2): `C-9`'s FIVE NOUNS as the
 *  pane API's, and TWO ARRAYS OF `S-1` DECLARATIONS PLACED ON IT (`C-5`). **THE NODE ID IS NOT A MEMBER**:
 *  `renderer-wiring`'s map answers it (`S-18`), and the operand that makes a module pane answerable is the container's
 *  authored `props.pane = paneId` (`src/shared/demo-envelope.ts:951`). */
export interface PaneDeclaration {
  /** The DECLARED RECORD ID: `['panes', paneId]`'s key, and the id the pane family is total over (`S-7`). A foundation id
   *  is the registry's own `declaration-duplicate`, refused by name there and never here (`S-6`). */
  readonly paneId: string
  /** The GEOMETRY SOURCE's zone: one of the foundation's four or a registry-declared zone id, validated where the domain
   *  can be asked. **ABSENT IS THE STAGE** (`C-9`'s absence rule). */
  readonly zone?: string
  /** The axis defaults, used ONLY by a creation with no stored record; a stated member is never rewritten. Absent means the
   *  family's own default, never `0`. **THE CREATION APPLIES THEM** (`FR-21`, `D-561`): the mint's placeholder reads these
   *  members, so a declared `height: 240` creates a 240px pane instead of the family default. */
  readonly width?: number
  readonly height?: number
  /** **THE PANE'S PLACE IN ITS ZONE** (`FR-21`, `D-561`): a non-negative integer the creation writes as the record's
   *  `index`, so a module can put a pane at the top of a rail instead of inheriting its activation order. The stored
   *  `index` remains the operator's authority after creation — a drag rewrites it and wins. Absent means the declaration's
   *  own position in the composed set. */
  readonly order?: number
  /** The authored HEAD row's node id — a node id the module's own contribution mints, never a subtree (`S-15`, `C-6`). */
  readonly head: string
  /** The authored SCROLL BODY's node id (`D-243`, `D-270`). A node id, same rule. */
  readonly body: string
  /** One address-keyed pair per element, at an address UNDER this pane's id — the store's own declaration shape, adopted and
   *  restated nowhere (`S-19`). Its ownership check belongs to the admission that installs it (`C-5`). */
  readonly constraints?: readonly PaneConstraintDeclaration[]
  /** `ModuleListenerDeclaration` at an address under the pane's id, its owner the module (`C-5`). */
  readonly listeners?: readonly ModuleListenerDeclaration[]
}

/** The store's constraint pair, by reference and not by a second spelling: the ONE construction adopts a list of these.
 *  **THE BODY HAS TWO LAWFUL SPELLINGS AND THEY ARE THE TWO HALVES OF ONE WIRE** (`AN-36`; `S-19`'s grammar rev,
 *  `D-345`): a **live function** where the caller is in-process, and a **function-STRING** where the declaration crossed
 *  a manifest — which is JSON and can carry no closure. The string is compiled at USE, by the main realm's one compiler
 *  (`src/main/modules/activation.ts`'s `compileSource`, the same one `entry` and a listener's `main` come through), and
 *  **no other value is lawful**: a data shape is refused by name at the registering pass, because the store's own domain
 *  at its second argument is a function (`Constraint`) and nothing else. */
export interface PaneConstraintDeclaration {
  readonly address: readonly (string | number)[]
  readonly id: string
  readonly constraint: unknown
}

/** **THE MENUS PANE'S SLOT IDS** (`UR-04`'s replacement, `D-449`): the four authored menu nodes a module that DECLARES
 *  the `menus` module as a dependency may contribute items under through `ctx.graph`. The ids are the pane's, and the
 *  dependency edge is the gate (a contribution from a module that does not require `menus` is refused by name). */
export const MENUS_MODULE_NAME = 'menus'
export const MENUS_SLOT = {
  file: 'menu-file',
  edit: 'menu-edit',
  view: 'menu-view',
  window: 'menu-window',
} as const
export const MENUS_SLOT_IDS: readonly string[] = Object.values(MENUS_SLOT)

/** Both members optional: `L2` §12's own manifests carry one or the other. */
export interface ModuleRequires {
  readonly modules?: readonly ModuleDependency[]
  readonly app?: string
}

/** What the module consumes, judged by the executor's classification (`S-22`): manifest data, never a ctx member. */
export interface ModuleCoeffects {
  readonly modules?: readonly ModuleDependency[]
  readonly addresses?: readonly (readonly (string | number)[])[]
  readonly panes?: readonly string[]
  readonly groups?: readonly string[]
  readonly placeholders?: readonly string[]
}

/**
 * **THE ONE MANIFEST, AND IT IS THIS FILE'S** (`D-18`'s fix, `D-351`): `module-contract.ts` re-exports it, so a reader
 * who finds the name in either file reads ONE shape. Before this, the legacy declaration here omitted `client`,
 * `requires` and `coeffects`, and the live one in the contract carried them — two manifests, one of them false.
 */
export interface ModuleManifest {
  /** No '.' and no ':' — the `module:<name>.<tool>` namespace is injective only under that rule. */
  readonly name: string
  readonly version: string
  readonly requires?: ModuleRequires
  readonly capabilities: ModuleCapabilities
  /** MAIN half: a function-STRING; absent or '' is NO half. */
  readonly entry?: string
  /** CLIENT half: a function-STRING, transport-safe DATA (`C-15`, `D-308`). */
  readonly client?: string
  /** What the module consumes — the executor classifies it (`S-22`). */
  readonly coeffects?: ModuleCoeffects
}

/** A module dependency — the elements of the contract's `requires.modules` (`C-15`, `S-4`); the resolver reads them. */
export interface ModuleDependency {
  name: string
  versionRange: string
}

/** The loaded-module contract (module-import-proposal.md §2). */


/** The `module.install`/`module.update` payload. */
export interface ModuleInstallPayload {
  name: string
  source: string
  version?: string
  force?: boolean
}

/** The `module.install`/`module.update` result. */
export interface ModuleInstallResult {
  status: 'installed' | 'updated' | 'no-op' | 'rejected'
  name: string
  version?: string
  reason?: string
}

/** A listed module (module.list). */
export interface ModuleListEntry {
  name: string
  version: string
  capabilities?: ModuleCapabilities
  disabled?: boolean
  quarantined?: boolean
}

// ---- IPC request envelope ------------------------------------------------

/** **`focusNode` IS THE DOM-FOCUS ACT** (D-417's ruling, `C-24`): the renderer resolves an authored node and moves real
 *  focus to it. Its comment stands HERE rather than inside the union because the union is read by a source parser for its
 *  member names, and a comment between two members is a token that parser must then strip (`D-41`: the declaration's own
 *  text is the reading). */
export type RpcMethod =
  | 'dispatch'
  | 'renderedHtml'
  | 'markdown'
  | 'listTargets'
  | 'nodeState'
  | 'load'
  | 'op'
  | 'export'
  | 'validate'
  | 'teardown'
  | 'code.get'
  | 'code.set'
  | 'code.create'
  | 'code.delete'
  | 'code.validate'
  | 'code.load'
  | 'code.loadBatch'
  | 'journal'
  | 'module.install'
  | 'module.update'
  | 'module.list'
  | 'focus'
  | 'focusNode'
  | 'window'
  | 'data.read'
  | 'data.write'
  | 'data.delete'
  | 'data.list'
  | 'data.journal'
  | 'data.rollback'

/** The tab record's one row, as it crosses the bridge (D-63; `docs/L2/store-tabs-record/interface.md` §2).
 *  **IT IS THE RECORD'S MEMBER AND NOT A PATH LEAF** (`D-93`): the record stands at `['tabs']` on the normal crossing as
 *  `{order, <id>: row}`, so `id` is a MEMBER KEY of one flat family and this record is its value. The `file.tabs.<id>`
 *  spelling this line used to carry was the FROZEN graph store's address, and that address space is deleted — a dotted key
 *  is a character in a member name now, not a deeper path segment (`D-92`'s deletion of the `'dotted-id'` reason). */
export interface TabsRecordRow {
  readonly id: string
  /** The tab's contained content reference — the data object it holds (constraint `tab-has-content`). */
  readonly target: string
  readonly active: boolean
  readonly error?: string
  /** The tab's title (constraint `tab-has-title`): a non-empty string, repaired to `'untitled'`. */
  readonly label?: string
  /** When the tab last became active (constraint `tab-has-lastActiveAt`): an ISO timestamp, repaired to now. */
  readonly lastActiveAt?: string
}

export interface RpcRequest {
  id: number
  method: RpcMethod
  payload: unknown
}

export interface RpcReply {
  id: number
  ok: boolean
  value?: unknown
  error?: string
}

// IPC channel names
export const IPC_INVOKE = 'provident:invoke'
export const IPC_REPLY = 'provident:reply'
export const IPC_READY = 'provident:ready'
/** N4 (live-notification-review.md) — the renderer→main "app graph changed"
 *  push channel. Sourced ONLY from the app Runtime re-render (never the
 *  isolated SecurePanels graph — an operator action must not leak to the
 *  agent through a push). The MCP server maps it into a resource-updated
 *  notification over stdio. */
export const IPC_NOTIFY = 'provident:notify'
export interface NotifyPayload {
  /** the changed resource URI (e.g. `mcp://provident/app`) */
  uri: string
}

// ---- security settings IPC (the manual-UI surface, mcp-endpoint.md §6.4) ----

/** The persisted security config the manual-UI settings pane reads/writes.
 *  Transported main→renderer→main ONLY (never an MCP tool — an agent must not
 *  be able to grant itself capabilities). */
export interface SecuritySettings {
  token: string | null
  /** **THE GUEST TIER'S OPT-IN** (`D-86`): a token-configured profile that admits a credential-less request as `guest` (the
   *  three read tools) while a presented unknown credential stays 401. False/absent keeps 0.2.x's per-profile pair. */
  allowGuest: boolean
  /** The enabled tool groups — the gate's own `ToolGroup` union, six wide; this member spells none of them
   *  (D-3: a second list would drift, and it did — four names stood here while six existed). */
  enabled: string[]
  /** Maximum journal entries before auto-condense (undefined = never condense).
   *  Passed to the provident-ssr Supervisor constructor. */
  maxJournalLength?: number
}

/** **ONE SUPERVISED SERVICE, AS THE OPERATOR READS IT** (`D-599`, FR-25): the state, the effective endpoint, the exit/probe
 *  evidence, the approval digest and the bounded log ring. Never a token and never a secret. */
export interface ServiceStatusRecord {
  readonly module: string
  readonly service: string
  readonly state: 'stopped' | 'starting' | 'ready' | 'exited' | 'refused' | 'approval-required' | 'unreachable'
  readonly mode: 'local' | 'remote'
  readonly endpoint?: string
  readonly pid?: number
  readonly exitCode?: number
  readonly reason?: string
  readonly probe?: string
  readonly digest: string
  readonly approval: 'approved' | 'disabled' | 'approval-required'
  readonly enabled: boolean
  /** The digest the operator approved (the one that stands in the policy), and the display snapshot of that config. */
  readonly approved?: string
  /** The effective command (a local lifecycle), and a short description of each check, for the settings row. */
  readonly command?: string
  readonly checks?: readonly string[]
  /** The display-only snapshot the policy wrote at approval; never read for a decision. */
  readonly approvedSnapshot?: unknown
  /** **THE CAPABILITY SECTION** (FR-FOUNDATION-01): the service-level request/policy the operator panel edits and approves,
   *  the host-computed digest, whether the module is in the allowlist, and the live ring's key ids (never a private key). */
  readonly capability?: {
    readonly audience: string
    readonly scope: string
    readonly keyIdRef: string
    readonly allowedModules: readonly string[]
    readonly policyDigest?: string
    readonly approved: boolean
    readonly reason?: string
    /** The capability ring's kid ids (rotated live, no re-approval) and the operator control keys' state. */
    readonly keys?: readonly { readonly kid: string; readonly notBefore: string; readonly notAfter?: string; readonly state: 'pending' | 'active' | 'ended' }[]
    readonly controlKeys?: readonly { readonly kid: string; readonly state: 'pending' | 'active' | 'ended'; readonly notBefore: string; readonly notAfter?: string; readonly approvedBy: string }[]
  }
  readonly logs: readonly string[]
}

export type ServicePolicyAction = 'enable' | 'disable' | 'approve'
export interface ServicePolicyRequest {
  readonly module: string
  readonly service: string
  readonly action: ServicePolicyAction
}
export type ServicePolicyAnswer =
  | { readonly status: 'answered'; readonly services: readonly ServiceStatusRecord[] }
  | { readonly status: 'refused'; readonly reason: string; readonly message?: string }

export const IPC_SERVICE_STATUS = 'provident:services:status'
export const IPC_SERVICE_POLICY = 'provident:services:policy'
/** **THE CAPABILITY POLICY'S OWN PANEL ROUTE** (`D-26`): the isolated admin panel approves the service snapshot and provisions
 *  the operator control key; no MCP tool reaches it. */
export const IPC_SERVICE_CAPABILITY = 'provident:services:capability'
export type ServiceCapabilityAction = 'approve' | 'provision-control-key' | 'rotate-capability-key'
export interface ServiceCapabilityRequest {
  readonly service: string
  readonly action: ServiceCapabilityAction
  readonly audience?: string
  readonly scope?: string
  readonly keyIdRef?: string
  readonly allowedModules?: readonly string[]
}
export type ServiceCapabilityAnswer =
  | { readonly status: 'answered'; readonly services: readonly ServiceStatusRecord[] }
  | { readonly status: 'refused'; readonly reason: string; readonly message?: string }

export const IPC_SECURITY_GET = 'provident:security:get'
export const IPC_SECURITY_SET = 'provident:security:set'
/** **THE SECURITY RECORD'S CHANGE PUSH** (`D-106`; the rule `D-104` read as the architecture — *"the renderer does not
 *  ask state, it listens. If it needs to ask, it does so within a listener."*). It carries NO request, so it has no
 *  `ipcMain.handle` site: the secure crossing's record and exclusion addresses — the two the instance's one subscription
 *  has always bound — cross the boundary as a SIGNAL, exactly as `IPC_TABS_CHANGED`, `IPC_VIEW_CHANGED` and
 *  `IPC_MODULE_CHANGED` carry theirs. The address and the value stay on the main side and the renderer's listener answers
 *  with its own re-read. **ONE CHANNEL FOR BOTH ADDRESSES, BECAUSE IT CARRIES NEITHER**: which of the two moved is the
 *  main side's business, and the realm's only correct answer to either is the whole record's read. **THIS FILE NAMES NO
 *  ADDRESS** (`ISO-5`/`ISO-6`). */
export const IPC_SECURITY_CHANGED = 'provident:security:changed'
export const IPC_MODULE_GET = 'provident:module:get'
export const IPC_MODULE_SET_DISABLED = 'provident:module:set-disabled'
/** **THE APP-STATE ROWS' CHANGE PUSH** (`D-104`; closing `D-82`'s `V3`). It carries NO request, so it has no
 *  `ipcMain.handle` site: it is the secure crossing's third address — the rows the module registry's leaves stand in —
 *  crossing the boundary as a SIGNAL, exactly as `IPC_TABS_CHANGED` and `IPC_VIEW_CHANGED` carry theirs. The address and the
 *  value stay on the main side and the renderer's listener answers with its own re-read. **THIS FILE NAMES NO ADDRESS**
 *  (`ISO-5`/`ISO-6`: the MCP stack's import closure reaches this module, so an address spelled here would be an address
 *  one MCP-reachable file could name). */
export const IPC_MODULE_CHANGED = 'provident:module:changed'
/** **THE FIVE `data.*` ROUTES' CHANNEL NAMES** (`D-112`; `docs/L2/central-data/interface.md` §5). Five REQUESTS, each
 *  carrying an argument object and each with its own `ipcMain.handle` site, exactly as the tab record's three and the view
 *  record's five do — the routes `RpcMethod` has declared since `D-11` and that no realm could reach until this file named
 *  the channels for them. **THE SIXTH NAME THE CROSSINGS BESIDE THEM CARRY IS DELIBERATELY ABSENT, AND THE ABSENCE IS THE
 *  RECORD**: a `data.*` change push. A write at a root a crossing declares changes THAT FAMILY, whose own listener already
 *  delivers (`IPC_TABS_CHANGED` / `IPC_VIEW_CHANGED`); a write anywhere else changes no family and no rendered surface at
 *  all, because this module renders nothing (`interface.md` §7) — so a signal here would either duplicate one of those two
 *  or tell a realm that nothing it can read moved. **AND IT WOULD BE A CONSUMER OF A `data.*` CHANGE, WHICH IS EXACTLY WHAT
 *  `D-107` READ THE CELL `N/A` FOR NOT EXISTING**: the clause-2 revival condition is a new address in a family's listener
 *  set, never a listener hung off `data.*`, so this pass adds the routes and adds no listener. `bridge-route.test.ts`
 *  asserts the absence over comment-elided code. **THIS FILE NAMES NO ADDRESS** (`ISO-5`/`ISO-6`). */
export const IPC_DATA_READ = 'provident:data:read'
export const IPC_DATA_WRITE = 'provident:data:write'
export const IPC_DATA_DELETE = 'provident:data:delete'
export const IPC_DATA_LIST = 'provident:data:list'
export const IPC_DATA_JOURNAL = 'provident:data:journal'
/** **THE UNDO'S ROUTE** (`D-427`): the sixth `provident:data:*` channel — the operator's authored history view calls it,
 *  exactly as it calls the other five. It is an `RpcMethod` (`data.rollback`) and it returns the surface's answer. */
export const IPC_DATA_ROLLBACK = 'provident:data:rollback'
/** **THE KEYBOARD'S ONE UI ROUTE** (`D-432`): the renderer's keydown listener sends the canonical chord; the main side
 *  looks it up in the census's own declarations and the foundation table and performs the act. **IT IS NOT AN MCP TOOL
 *  AND NOT AN `RpcMethod`**: an agent has no key press, only the action. */
export const IPC_KEY_ACT = 'provident:key'
/** **THE ADMIN REGISTRY'S TWO IPC CHANNELS** (FR-PROVIDENT-ELECTRON-01, `D-644`): the operator window reads the registry and
 *  dispatches a route; the AUTHORITY is main's (roles and the re-authentication instant come from the auth service, never from
 *  the renderer), so the payload here is the route's path and method and nothing else. */
export const IPC_ADMIN_LIST = 'provident:admin:list'
export const IPC_ADMIN_DISPATCH = 'provident:admin:dispatch'
