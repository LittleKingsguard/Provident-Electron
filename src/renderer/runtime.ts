// src/renderer/runtime.ts — the provident-ssr producing process that lives in
// the Electron renderer. It keeps the live Supervisor graph + the DOM render,
// and exposes the MCP-facing operations (synthetic dispatch, rendered-HTML
// visibility, target listing, node state) as plain methods.
//
// This is the P1 producing-process-keeps-graph pattern from the Phase B
// synthetic-event contract (docs/specs/ssr-synthetic-event.md §2.1) — the
// graph co-exists with the emitted HTML, and the host can dispatch AFTER
// rendering.
import {
  translateLegacy,
  Supervisor,
  EventBridge,
  DomAdapter,
  SSRFragmentAdapter,
  MarkdownAdapter,
  renderProducingProcess,
  focusedSliceFor,
  reverseTranslate,
  serializeSlice,
  loadState,
  createLinkHub,
  reRegisterDefPrototypes,
  reconcileParentTargets,
  dropPayload,
  emitElements,
  Node,
  type RenderOp,
  type LegacyInitialData,
  type LegacyNodeData,
  type RenderOptions,
  type SerializedRenderDoc,
  type Payload,
} from 'provident-ssr'
import type { CompiledState } from 'provident-ssr/core/types.js'
import type { CompileMode } from 'provident-ssr/core/supervisor.js'
import type {
  DispatchRequest,
  DispatchResult,
  RenderedHtmlResult,
  MarkdownResult,
  ListTargetsResult,
  NodeStateResult,
  NodeInfo,
  Census,
  DispatchTarget,
  LoadResult,
  LoadPayload,
  OpResult,
  ExportResult,
  ValidateResult,
  TeardownResult,
  CodeGetResult,
  CodeSetResult,
  CodeCreateResult,
  CodeDeleteResult,
  CodeValidateResult,
  CodeLoadBatchResult,
  JournalResult,
} from '../shared/types.js'
import type { TranslatedWarning } from 'provident-ssr/core/translate.js'
import type { GraphContribution, LiveNodeHandle } from '../shared/module-contract.js'

export interface RuntimeOptions {
  mount: HTMLElement
  envelope: LegacyInitialData
  /** Maximum journal entries before auto-condense (undefined = never condense).
   *  Passed to the provident-ssr Supervisor constructor. */
  maxJournalLength?: number
  /** THE ORDERED PRE-BUILD READER (`S-14`, `S-15`): the module-system resolver's answer, consumed ONCE at CONSTRUCTION
   *  and merged into the authored template BEFORE `translateLegacy` (`C-6`). The runtime sorts nothing. */
  contributions?: () => readonly GraphContribution[]
  /** **WHETHER THIS RUNTIME IS THE DISPLAYED RENDER** (`D-461`): a live handle's `apply` refuses a runtime that is only a
   *  digital twin or an SSR mirror, with a verbose error instead of a false `applied`. Default `true`; the headless SSR host
   *  passes `false`. */
  displayed?: boolean
  /** **THE CROSS-CHANNEL MIRROR** (`D-461`): after a displayed `apply` lands, the host may mirror the same `(nodeId,
   *  mutations)` to an active SSR twin. Absent is no mirror. */
  onApplyMirror?: (nodeId: string, mutations: unknown) => void
}

/** What `withdraw` answers (`S-23`'s runtime half, `D-318`): the authored ids it removed, and whether the document moved. */
export interface WithdrawalResult {
  readonly removed: readonly string[]
  readonly changed: boolean
}

/** What `contribute` answers (`S-20`): the authored ids it composed, the contributions it refused BY NAME, and whether
 *  the document actually moved. **`changed` IS NOT `added.length > 0`**: a contributed forest that carries no authored
 *  id still reaches the document, and deriving the flag from ids would silently drop it (`AN-6`'s measurement). */
export interface ContributionResult {
  readonly added: readonly string[]
  readonly skipped: readonly string[]
  readonly changed: boolean
}

/** **A CONTAINER COPY, NOT A STORE CLONE** (`D-452`/`D-455`): the render path must not use `structuredClone` on a module's
 *  authored forest. This copies object/array CONTAINERS while PRESERVING every leaf by reference — functions, live handles
 *  and shared values included — so a contribution's closure is not severed. Only the store/data crossings clone. */
function copyContainers<T>(value: T, seen: WeakMap<object, unknown> = new WeakMap()): T {
  if (value === null || typeof value !== 'object') return value
  if (value instanceof Date || value instanceof RegExp || value instanceof Map || value instanceof Set) return value
  const held = seen.get(value as object)
  if (held !== undefined) return held as T
  if (Array.isArray(value)) {
    const out: unknown[] = []
    seen.set(value as object, out)
    for (const entry of value) out.push(copyContainers(entry, seen))
    return out as T
  }
  const out: Record<string, unknown> = {}
  seen.set(value as object, out)
  for (const key of Object.keys(value as Record<string, unknown>)) out[key] = copyContainers((value as Record<string, unknown>)[key], seen)
  return out as T
}

/** **THE AUTHORED HANDLER'S EVENT SNAPSHOT** (`FR-29` R1, `D-627`): the real DOM event's read-only facts plus a bound
 *  `preventDefault` — never the live `Event`, whose target and methods are not portable. It is appended as the LAST member of
 *  the handler's args, so a value-bearing control's `args[0]` stays the value and a `contenteditable`/key event reaches the body
 *  as `args[0]`. `isComposing` and `key` are the two facts the live-markdown arm needs. */
export interface DomEventView {
  readonly type: string
  readonly key?: string
  readonly code?: string
  readonly isComposing?: boolean
  readonly keyCode?: number
  readonly shiftKey?: boolean
  readonly altKey?: boolean
  readonly ctrlKey?: boolean
  readonly metaKey?: boolean
  readonly repeat?: boolean
  readonly isTrusted?: boolean
  readonly defaultPrevented: boolean
  readonly value?: string
  preventDefault(): void
}

export function domEventView(event: Event): DomEventView {
  const keyboard = event as KeyboardEvent
  const target = event.target as { readonly value?: unknown } | null
  return {
    type: event.type,
    ...(typeof keyboard.key === 'string' ? { key: keyboard.key } : {}),
    ...(typeof keyboard.code === 'string' ? { code: keyboard.code } : {}),
    ...(typeof keyboard.isComposing === 'boolean' ? { isComposing: keyboard.isComposing } : {}),
    ...(typeof keyboard.keyCode === 'number' ? { keyCode: keyboard.keyCode } : {}),
    ...(typeof keyboard.shiftKey === 'boolean' ? { shiftKey: keyboard.shiftKey } : {}),
    ...(typeof keyboard.altKey === 'boolean' ? { altKey: keyboard.altKey } : {}),
    ...(typeof keyboard.ctrlKey === 'boolean' ? { ctrlKey: keyboard.ctrlKey } : {}),
    ...(typeof keyboard.metaKey === 'boolean' ? { metaKey: keyboard.metaKey } : {}),
    ...(typeof keyboard.repeat === 'boolean' ? { repeat: keyboard.repeat } : {}),
    ...(typeof event.isTrusted === 'boolean' ? { isTrusted: event.isTrusted } : {}),
    defaultPrevented: event.defaultPrevented,
    ...(target !== null && target !== undefined && 'value' in target ? { value: String(target.value) } : {}),
    preventDefault: () => event.preventDefault(),
  }
}

export class Runtime {
  private supervisor: Supervisor
  private readonly displayed: boolean
  private readonly mirrorApply: ((nodeId: string, mutations: unknown) => void) | undefined
  /** **THE ONE LIVE CLIENT SURFACE THE MODULE HANDLE EXPOSES** (`D-458`): stable for the runtime's life, its `apply`
   *  routes through `applyCommand` (apply + drain + render), and `getState` reads the current supervisor. */
  private liveClient: LiveNodeHandle['clientAPI'] | null = null
  private readonly adapter: DomAdapter
  private ssr = new SSRFragmentAdapter()
  private readonly mount: HTMLElement
  private rootNode: Node
  private nodes: Node[]
  private readonly prevStates = new Map<string, CompiledState[]>()
  /** **THE APPLY BATCH** (`D-487`): while a caller holds a batch open, `applyCommand` still applies + compiles its dirty
   *  slice into `prevStates` but DEFERS the one `render()` to `endBatch()`. A turn that issues many commands — the render
   *  pipeline's destroy/mint/move/component-bind sequence, or the after-apply action install and shape re-drive — then
   *  costs ONE render instead of one per command. A batch is a depth, so nested holders compose; a batch that issues no
   *  command renders nothing. */
  private batchDepth = 0
  private batchPending = false
  private domPrevMap: Map<string, unknown> | null = null
  private ssrPrevMap: Map<string, unknown> | null = null
  private bootstrapped = false
  private readonly maxJournalLength: number | undefined
  /** The opt-in data-node-id (REQ-GAP-3/A2 + REQ-GAP-8): every emitted element
   *  carries its engine nodeId in BOTH views so an MCP agent reading the
   *  rendered HTML can trace each element back to its producing graph node. */
  private readonly renderOptions: RenderOptions = { nodeIdAttribute: true }
  /** A5 — the authored-id index, rebuilt on every load/teardown: css.id →
   *  nodeId and props.id → nodeId. A destroyed node's id is NEVER in the
   *  index (the tombstone-shadow hazard is avoided) — resolution checks the
   *  index first, then falls back to `getNode` (nodeId/wire). */
  private cssIndex = new Map<string, string>()
  private propsIndex = new Map<string, string>()
  /** The content payloads (roots + payload metadata/userData) of the current
   *  graph — built at load, consumed by teardown's dropPayload + userData
   *  clear, so a teardown returns to a root-only graph. */
  private payloads: Payload[] = []
  /** The ENVELOPE (the code/data source of truth) the graph was last derived
   *  from — the code-CRUD surface reads/writes it (mcp-endpoint.md §4). */
  private envelope: LegacyInitialData | null = null
  /** The last translate's additive warnings channel (R10) — surfaced through
   *  load/validate/op/teardown so a CSP-eval-block or a handler-body-invalid
   *  is MCP-visible, never a silently dead page. */
  private warnings: TranslatedWarning[] = []
  /** The pre-build composition's warnings, kept so a later load still names them (`S-14`). */
  private prebuildWarnings: TranslatedWarning[] = []

  constructor(opts: RuntimeOptions) {
    this.mount = opts.mount
    this.maxJournalLength = opts.maxJournalLength
    this.displayed = opts.displayed !== false
    this.mirrorApply = opts.onApplyMirror
    const composed = this.composeContributions(opts.envelope, opts.contributions)
    this.prebuildWarnings = composed.warnings
    // THE AUTHORED DOCUMENT (`D-317`, `ASM-PR-3`): the composed envelope the graph was derived from is also the
    // `code.*` CRUD's document from boot, and `contribute`'s merge base — one document, never two (`D-129`).
    try {
      this.envelope = copyContainers(composed.envelope)
    } catch {
      this.envelope = null
    }
    const translated = translateLegacy(composed.envelope)
    this.warnings = [...(translated.warnings ?? []), ...composed.warnings]
    this.rootNode = translated.root
    this.nodes = translated.nodes
    this.supervisor = new Supervisor({ events: new EventBridge(), maxJournalLength: opts.maxJournalLength })
    for (const n of translated.nodes) this.supervisor.registerNode(n)
    this.adapter = new DomAdapter(opts.mount, { onEvent: this.handleDomEvent })
    this.payloads = this.buildPayloads(translated.content, opts.envelope.content)
    this.rebuildIdIndex()
  }

  /** THE RUNTIME COMPOSITION (`S-20`, `D-317`): merge `contributions` into the stored AUTHORED document through the SAME
   *  routine the constructor's pre-build uses, then re-load it through the construction path — so the authored
   *  `handlers` survive (the serializer round-trip would drop all thirty, measured). A fully-skipped call leaves the
   *  graph and the document untouched and names its skips; nothing here throws. **The caller re-drives its paints**: the
   *  re-load renders the merged page, and a delivery's paint is that seat's turn. */
  contribute(contributions: readonly GraphContribution[]): ContributionResult {
    const base = this.envelope
    if (base === null) return { added: [], skipped: contributions.map((entry) => entry.parent), changed: false }
    const merged = this.composeContributions(base, () => contributions)
    this.noteWarnings(merged.warnings)
    if (!merged.changed) return { added: [], skipped: merged.skipped, changed: false }
    this.loadEnvelope(merged.envelope)
    return { added: merged.added, skipped: merged.skipped, changed: true }
  }

  /** **THE FOREST REPLACE** (`D-464`): in ONE document load, take back the ids the caller's previous render added and compose
   *  its next forest under the same parent. It is `withdraw` and `contribute` over one composed document — the engine's
   *  merge/withdraw path, never a raw child mutation — so the last render wins and a forest that reuses an id is a
   *  replacement rather than a duplicate. Total: an engine refusal is named in `warnings` and a value is always answered. */
  replace(
    ids: readonly string[],
    contributions: readonly GraphContribution[],
  ): { readonly added: readonly string[]; readonly removed: readonly string[]; readonly skipped: readonly string[]; readonly changed: boolean } {
    const base = this.envelope
    if (base === null) return { added: [], removed: [], skipped: contributions.map((entry) => entry.parent), changed: false }
    let composed: LegacyInitialData
    try {
      composed = copyContainers(base)
    } catch {
      this.noteWarnings([{ code: 'withdrawal-envelope-uncloneable', path: 'envelope' } as TranslatedWarning])
      return { added: [], removed: [], skipped: contributions.map((entry) => entry.parent), changed: false }
    }
    const removed = this.pruneAuthored(composed, ids)
    const merged = this.mergeInto(composed, contributions)
    this.noteWarnings(merged.warnings)
    if (removed.length === 0 && !merged.merged) return { added: [], removed: [], skipped: merged.skipped, changed: false }
    this.loadEnvelope(composed)
    return { added: merged.added, removed, skipped: merged.skipped, changed: true }
  }

  /** THE INVERSE'S DOCUMENT HALF (`S-23`, `D-318`): remove every authored node carrying one of `ids` from the stored
   *  document and re-load it — the construction path, so the authored `handlers` survive as they do for `contribute`. It is
   *  the mirror of the merge: what a contribution ADDED, a withdrawal TAKES BACK, and nothing else. A fully-missing id set
   *  leaves the document and the graph untouched; the answer names what actually left. */
  withdraw(ids: readonly string[]): WithdrawalResult {
    const base = this.envelope
    if (base === null || ids.length === 0) return { removed: [], changed: false }
    let composed: LegacyInitialData
    try {
      composed = copyContainers(base)
    } catch {
      this.noteWarnings([{ code: 'withdrawal-envelope-uncloneable', path: 'envelope' } as TranslatedWarning])
      return { removed: [], changed: false }
    }
    const removed = this.pruneAuthored(composed, ids)
    if (removed.length === 0) return { removed: [], changed: false }
    this.loadEnvelope(composed)
    return { removed, changed: true }
  }

  /** Remove every authored node carrying one of `ids` from a composed document, in document order (`withdraw`/`replace`). */
  private pruneAuthored(composed: LegacyInitialData, ids: readonly string[]): string[] {
    const wanted = new Set(ids)
    const removed: string[] = []
    const prune = (node: LegacyNodeData): void => {
      if (node.children === undefined) return
      const kept: LegacyNodeData[] = []
      for (const child of node.children) {
        const childId = typeof child.css?.id === 'string' ? child.css.id : (typeof child.props?.['id'] === 'string' ? child.props['id'] as string : null)
        if (childId !== null && wanted.has(childId)) {
          removed.push(childId)
          continue
        }
        prune(child)
        kept.push(child)
      }
      node.children = kept
    }
    if (composed.template?.root !== undefined) prune(composed.template.root)
    for (const payload of composed.content ?? []) for (const root of (payload as { readonly content?: readonly LegacyNodeData[] }).content ?? []) prune(root)
    return removed
  }

  /** The one warning channel (`AN-9`): a fresh skip is named once, and every warning is kept for the reader. */
  private noteWarnings(warnings: readonly TranslatedWarning[]): void {
    if (warnings.length === 0) return
    const named = new Set(this.prebuildWarnings.map((entry) => `${String(entry.code)}\u0000${String(entry.path)}`))
    const fresh = warnings.filter((entry) => !named.has(`${String(entry.code)}\u0000${String(entry.path)}`))
    this.prebuildWarnings = [...this.prebuildWarnings, ...fresh]
    this.warnings = [...this.warnings, ...warnings]
  }

  /** THE ONE MERGE IMPLEMENTATION (`S-14`, `S-15`, `S-20`; `C-6`): each contribution's nodes join the authored template
   *  under its `parent`'s children, in the caller's order, BEFORE `translateLegacy`. A reader throw, an uncloneable
   *  envelope/node and a missing parent are NAMED in the warnings and skipped — never a throw and never a silent drop.
   *  PURE: it never mutates `envelope`, never loads, and answers whether anything was added.
   *
   *  **THE CONTAINER COPY REPLACES THE STORE CLONE** (`D-452`/`D-455`): the render path is not a store crossing. A module's
   *  `ctx.graph` forest may carry live functions, handles and state; `copyContainers` preserves those leaves by reference
   *  instead of refusing them as uncloneable or detaching their closures. The event path's `ctx.node` handle is the live
   *  reference for a rendered pane/stage. Only the store/data crossings clone. */
  private composeContributions(
    envelope: LegacyInitialData,
    reader?: () => readonly GraphContribution[],
  ): { envelope: LegacyInitialData; warnings: TranslatedWarning[]; added: string[]; skipped: string[]; changed: boolean } {
    if (reader === undefined) return { envelope, warnings: [], added: [], skipped: [], changed: false }
    let contributions: readonly GraphContribution[]
    try {
      contributions = reader()
    } catch {
      return { envelope, warnings: [{ code: 'contribution-reader-threw', path: 'contributions' }], added: [], skipped: ['contributions'], changed: false }
    }
    let composed: LegacyInitialData
    try {
      composed = copyContainers(envelope)
    } catch {
      return { envelope, warnings: [{ code: 'contribution-envelope-uncloneable', path: 'envelope' }], added: [], skipped: contributions.map((entry) => entry.parent), changed: false }
    }
    const merged = this.mergeInto(composed, contributions)
    return { envelope: composed, warnings: merged.warnings, added: merged.added, skipped: merged.skipped, changed: merged.merged }
  }

  /** The merge loop both `composeContributions` and `replace` use: each contribution's nodes join its parent's children, in
   *  the caller's order; a missing parent or an uncloneable forest is NAMED and skipped, never thrown (`S-14`, `S-15`). */
  private mergeInto(
    composed: LegacyInitialData,
    contributions: readonly GraphContribution[],
  ): { readonly added: string[]; readonly skipped: string[]; readonly warnings: TranslatedWarning[]; readonly merged: boolean } {
    const warnings: TranslatedWarning[] = []
    const added: string[] = []
    const skipped: string[] = []
    let merged = false
    for (let index = 0; index < contributions.length; index += 1) {
      const contribution = contributions[index]
      const parent = this.findAuthoredParent(composed, contribution.parent)
      if (parent === null) {
        warnings.push({ code: 'contribution-parent-missing', path: `contributions[${index}].parent` })
        skipped.push(contribution.parent)
        continue
      }
      let nodes: LegacyNodeData[]
      try {
        nodes = copyContainers(contribution.nodes) as unknown as LegacyNodeData[]
      } catch {
        warnings.push({ code: 'contribution-nodes-uncloneable', path: `contributions[${index}].nodes` })
        skipped.push(contribution.parent)
        continue
      }
      parent.children = [...(parent.children ?? []), ...nodes]
      added.push(...this.authoredIdsOf(nodes))
      merged = true
    }
    return { added, skipped, warnings, merged }
  }

  /** Every authored id in a contributed forest, in document order — `css.id` first, then `props.id`, recursing. */
  private authoredIdsOf(nodes: readonly LegacyNodeData[]): string[] {
    const ids: string[] = []
    for (const node of nodes) {
      const cssId = node.css?.id
      const propsId = node.props?.['id']
      if (typeof cssId === 'string') ids.push(cssId)
      else if (typeof propsId === 'string') ids.push(propsId)
      if (node.children !== undefined) ids.push(...this.authoredIdsOf(node.children))
    }
    return ids
  }

  /** THE PARENT LOOKUP SPANS THE WHOLE AUTHORED DOCUMENT, not only `template.root` (`AN-26`): the app's envelope carries
   *  most of its nodes in `content` payloads, so a parent named there was invisible to the merge — the contribution was
   *  named `contribution-parent-missing` and skipped, and `M-2b`'s own node never reached the tree. The template is tried
   *  first, then each content payload's forest in the document's order. */
  private findAuthoredParent(envelope: LegacyInitialData, id: string): LegacyNodeData | null {
    const inTemplate = this.findAuthoredNode(envelope.template?.root, id)
    if (inTemplate !== null) return inTemplate
    for (const payload of envelope.content ?? []) {
      for (const root of (payload as { readonly content?: readonly LegacyNodeData[] }).content ?? []) {
        const found = this.findAuthoredNode(root, id)
        if (found !== null) return found
      }
    }
    return null
  }

  /** The authored node carrying `id` on `css.id` or `props.id` — the same two spellings the live id index resolves. */
  private findAuthoredNode(root: LegacyNodeData | undefined, id: string): LegacyNodeData | null {
    if (root === undefined) return null
    if (root.css?.id === id) return root
    const propsId = root.props?.['id']
    if (typeof propsId === 'string' && propsId === id) return root
    for (const child of root.children ?? []) {
      const found = this.findAuthoredNode(child, id)
      if (found !== null) return found
    }
    return null
  }

  /** **THE ONE POST-DISPATCH RENDER STRATEGY — A REAL DOM EVENT AND THE MCP DISPATCH TOOL TAKE THE SAME PATH**
   *  (`D-487`; the downstream's D-32: a click's paint was 1.2–2.0 s while the same switch through `provident.dispatch`
   *  was ~90 ms). `dispatchAndReport` settles the pass-2 cascade, then the render baseline is refreshed FOR THE DIRTIED
   *  NODES ONLY — `getResolvedStates(id)`, the supervisor's non-draining mirror — and `render()` re-emits from
   *  `prevStates`. **WHY THE DIRTY SLICE IS THE WHOLE OF IT**: `renderProducingProcess` diffs each compiled state against
   *  the previous map, and the states of every node the dispatch did not touch keep their IDENTITY; merging the WHOLE
   *  pass-2 map (the retired `mergePass2()` arm) replaced every node's state with a fresh array, so the diff had to walk
   *  and re-emit the entire graph — measured at `diffMinimal` 390 ms + `emitOne` 254 ms + `emitElements` 212 ms on a warm
   *  click. Refreshing only the dirtied ids is what the MCP `dispatch()` route has always done, and it is now the ONE
   *  strategy for both causes: the DOM listener calls this helper and `dispatch()` calls it too. */
  private async dispatchAndRender(nodeId: string, eventName: string, extra: readonly unknown[] = [], options: { readonly requestId?: string } = {}): Promise<{ readonly results: readonly unknown[]; readonly dirtied: string[] }> {
    const report = await this.supervisor.dispatchAndReport(nodeId, eventName, options, ...(extra as never[]))
    // THE DIRTY SLICE'S FRESH STATES — and nothing else. `getResolvedStates` never drains (the report's caller already
    // took the snapshot), so a node outside the dispatch keeps the state identity the diff short-circuits on.
    for (const id of report.dirtied) {
      const resolved = this.supervisor.getResolvedStates(id)
      if (resolved.length > 0) this.prevStates.set(id, resolved)
    }
    this.render()
    return report
  }

  /** Wire real DOM events (browser interaction) to the same graph dispatch the MCP synthetic path uses — and to the SAME
   *  render strategy (`D-487`): `dispatchAndRender` above is the one path, so a human's click and an agent's
   *  `provident.dispatch` cannot render differently. A rejection is CONTAINED here, because this is an event listener and
   *  an unhandled rejection would be a turn nobody sees. */
  private handleDomEvent = (wire: string, domEvent: Event): void => {
    const node = this.supervisor.getNode(wire)
    if (!node) return
    const eventName = domEvent?.type ?? String(domEvent ?? '')
    const extra: unknown[] = []
    if (domEvent?.target && 'value' in domEvent.target) extra.push(String((domEvent.target as HTMLInputElement).value))
    if (domEvent !== undefined && domEvent !== null) extra.push(domEventView(domEvent))
    void this.dispatchAndRender(node.id, eventName, extra).catch((error: unknown) => {
      console.error(`[provident-runtime] the DOM event render turn failed: ${error instanceof Error ? error.message : String(error)}`)
    })
  }

  private setStates(actionable: CompiledState[]): void {
    const byNode = new Map<string, CompiledState[]>()
    for (const s of actionable) {
      const id = (s as unknown as { nodeId: string }).nodeId
      const arr = byNode.get(id) ?? []
      arr.push(s)
      byNode.set(id, arr)
    }
    for (const [id, arr] of byNode) {
      if (!this.supervisor.getNode(id)?.isInTree) continue
      this.prevStates.set(id, arr)
    }
  }

  private render(): { els: unknown[]; ops: RenderOp[] } {
    if (!this.bootstrapped) {
      // Placement-routed (a node with a content-role anchor) → the
      // path-enumeration pass (compilePath per node); else the default
      // root compile. (runtime-host.md §3.1 R-new — the adversarial fix.)
      if (this.isPlacementRouted()) {
        const actionable: CompiledState[] = []
        for (const n of this.nodes) actionable.push(...(n.compilePath().actionable as CompiledState[]))
        this.setStates(actionable)
        this.supervisor.recordResolved(actionable as never)
      } else {
        const cr = this.rootNode.compile(this.nodes)
        this.setStates(cr.actionable)
        this.supervisor.recordResolved(cr.actionable as never)
      }
      this.bootstrapped = true
    } else {
      this.mergePass2()
    }
    const actionable: CompiledState[] = []
    for (const states of this.prevStates.values()) actionable.push(...states)
    const byNode = new Map(this.supervisor.allNodes().map((n) => [n.id, n]))
    // Prune prevStates entries whose node was destroyed AND evicted from the
    // registry (the self-evicting sweep — REQ-GAP-11): renderProducingProcess
    // keeps a state whose nodeById lookup is undefined, so a destroyed node's
    // stale state would otherwise re-emit forever. Drop it here so the render
    // reflects the live graph.
    for (const id of [...this.prevStates.keys()]) {
      if (!byNode.has(id)) this.prevStates.delete(id)
    }
    const liveActionable: CompiledState[] = []
    for (const states of this.prevStates.values()) liveActionable.push(...states)
    // The canonical re-emit loop (REQ-GAP-5/8, 0.1.2): the exported
    // renderProducingProcess with the opt-in nodeIdAttribute threaded through.
    // The caller owns each per-tree prevMap (null on first render); the loop
    // prunes destroyed/not-in-tree nodes and never drains takePass2States.
    this.adapter.beginBatch()
    const dom = renderProducingProcess(liveActionable as never, byNode as never, this.adapter, this.domPrevMap as never, this.renderOptions)
    this.adapter.endBatch()
    this.domPrevMap = dom.prevMap as unknown as Map<string, unknown>
    // Same actionable + options → identical els; the SSR adapter mirrors the
    // same element set (PAR-5 parity) through its own prevMap.
    const ssr = renderProducingProcess(liveActionable as never, byNode as never, this.ssr, this.ssrPrevMap as never, this.renderOptions)
    this.ssrPrevMap = ssr.prevMap as unknown as Map<string, unknown>
    return { els: dom.els, ops: dom.ops }
  }

  private mergePass2(): void {
    const pass2 = this.supervisor.takePass2States()
    for (const [id, arr] of pass2) {
      if (!this.supervisor.getNode(id)?.isInTree) continue
      this.prevStates.set(id, arr)
    }
  }

  /** True when any node carries a content-role anchor (placement-routed) —
   *  such a tree must bootstrap via the path-enumeration `compilePath` pass,
   *  not the default `rootNode.compile` (runtime-host.md §3.1 R-new). */
  private isPlacementRouted(): boolean {
    return this.nodes.some((n) => n.anchors.some((a) => a.role === 'content'))
  }

  /** Bootstrap render — called once after the mount is available. */
  bootstrap(): void {
    this.render()
  }

  // ---- target resolution -------------------------------------------------

  private resolveTarget(target: DispatchTarget | string): string | null {
    if (typeof target === 'string') {
      // A plain string: try nodeId, then css.id, then props.id.
      return this.resolveString(target)
    }
    if (target.kind === 'nodeId' || target.kind === 'wire') {
      const ref = target.kind === 'nodeId' ? target.nodeId : target.wire
      const n = this.supervisor.getNode(ref)
      return n && !n.destroyed && n.isInTree ? n.id : null
    }
    if (target.kind === 'cssId') {
      const n = this.nodeByCssId(target.cssId)
      return n ? n.id : null
    }
    return null
  }

  // ---- id-index (A5) ------------------------------------------------------

  private rebuildIdIndex(): void {
    this.cssIndex = new Map()
    this.propsIndex = new Map()
    for (const n of this.supervisor.allNodes()) {
      // A5/adversarial: only IN-TREE, not-destroyed nodes are addressable — a
      // destroyed/unplaced ghost must never resolve via the index (a torn-down
      // node id must NOT be targetable).
      if (n.destroyed || !n.isInTree) continue
      const cssId = (n.css as { id?: string })?.id
      if (cssId !== undefined) this.cssIndex.set(cssId, n.id)
      const propsId = (n.props as { id?: string })?.id
      if (propsId !== undefined) this.propsIndex.set(propsId, n.id)
    }
  }

  /** Wrap the per-node content roots (TranslatedTree.content or loadState's
   *  content nodes) into a Payload-like handle the teardown path can drop,
   *  carrying the translate-scoped userData for the legacy clear (R8). */
  private buildPayloads(contentNodes: Node[], userData?: unknown): Payload[] {
    return [{ id: 'p0', roots: [...contentNodes], userData }]
  }

  private resolveString(s: string): string | null {
    const direct = this.supervisor.getNode(s)
    if (direct && !direct.destroyed && direct.isInTree) return s
    const byCss = this.cssIndex.get(s) ?? this.nodeByCssId(s)?.id
    if (byCss) return byCss
    const byProps = this.propsIndex.get(s) ?? this.nodeByPropsId(s)?.id
    if (byProps) return byProps
    return null
  }

  private nodeByCssId(cssId: string): Node | undefined {
    const fromIndex = this.cssIndex.get(cssId)
    if (fromIndex !== undefined) {
      const n = this.supervisor.getNode(fromIndex)
      if (n && !n.destroyed && n.isInTree) return n
    }
    return this.supervisor
      .allNodes()
      .find((n) => !n.destroyed && n.isInTree && (n.css as { id?: string })?.id === cssId)
  }

  private nodeByPropsId(id: string): Node | undefined {
    const fromIndex = this.propsIndex.get(id)
    if (fromIndex !== undefined) {
      const n = this.supervisor.getNode(fromIndex)
      if (n && !n.destroyed && n.isInTree) return n
    }
    return this.supervisor
      .allNodes()
      .find((n) => !n.destroyed && n.isInTree && (n.props as { id?: string })?.id === id)
  }

  /** REQ-GAP-3 — THE ONE GRAPH READ the renderer-side affordance wiring owes: resolve the
   *  DOM ELEMENT the engine emitted for a graph node, from the AUTHORED id. The id space is
   *  the one the index already builds: an engine `nodeId` first, then an authored `css.id`,
   *  then an authored `props.id` — and the element is found by walking the live mount's own
   *  `data-node-id` attributes (the opt-in attribute every emitted element carries). TOTAL:
   *  an unresolvable id, a mount that is not a node and a child list that is not array-like
   *  all answer `null`, and neither the graph nor the mount is touched. */
  elementForNodeId(id: string): unknown | null {
    if (typeof id !== 'string' || id.length === 0) return null
    const resolved = this.resolveTarget(id)
    if (resolved === null) return null
    const holder = this.mount as unknown as { children?: unknown } | null | undefined
    const roots = holder === null || holder === undefined ? undefined : holder.children
    if (roots === null || roots === undefined || typeof (roots as ArrayLike<unknown>).length !== 'number') return null
    const queue: unknown[] = []
    const list = roots as ArrayLike<unknown>
    for (let i = 0; i < list.length; i += 1) queue.push(list[i])
    while (queue.length > 0) {
      const candidate = queue.shift()
      if (candidate === null || candidate === undefined || typeof candidate !== 'object') continue
      const element = candidate as { getAttribute?: unknown; children?: unknown }
      if (typeof element.getAttribute === 'function') {
        let carried: unknown
        try {
          carried = (element.getAttribute as (name: string) => unknown)('data-node-id')
        } catch {
          carried = undefined
        }
        if (carried === resolved) return candidate
      }
      // The children container is read INSIDE a gate too: this method is pinned TOTAL (`§R.2`
      // R-9 — "TOTAL (never throws)"), and a throwing `children` accessor (a hosted object, a
      // Proxied holder) would otherwise escape the walk.
      let kids: unknown
      try {
        kids = element.children
      } catch {
        kids = undefined
      }
      if (kids === null || kids === undefined || typeof (kids as ArrayLike<unknown>).length !== 'number') continue
      const childList = kids as ArrayLike<unknown>
      for (let i = 0; i < childList.length; i += 1) queue.push(childList[i])
    }
    return null
  }

  // ---- host capabilities (runtime-host.md §2/§3) --------------------------

  /** A2 — replace the current graph from a legacy envelope. Tears down the
   *  existing content, sets/clears the translate-scoped userData (R8), then
   *  translate → register → compile → recordResolved → render. Captures the
   *  envelope (the code-CRUD source of truth) + the translate warnings (R10). */
  loadEnvelope(envelope: LegacyInitialData, opts?: { userData?: unknown }): Census {
    this.tearDownGraph()
    const env = copyContainers(envelope)
    if (opts?.userData !== undefined) {
      // R8 — inject the userData into the envelope's FIRST content payload so
      // translate captures it into the legacy bridge's supervisor.userData.
      if (!Array.isArray(env.content)) env.content = []
      if (env.content.length === 0) env.content.push({ content: [] })
      env.content[0].userData = opts.userData
    }
    const translated = translateLegacy(env)
    this.rootNode = translated.root
    this.nodes = translated.nodes
    this.supervisor = new Supervisor({ events: new EventBridge(), maxJournalLength: this.maxJournalLength })
    for (const n of translated.nodes) this.supervisor.registerNode(n)
    this.payloads = this.buildPayloads(translated.content, translated.userData)
    this.envelope = env
    this.warnings = [...(translated.warnings ?? []), ...this.prebuildWarnings]
    this.rebuildIdIndex()
    this.resetRenderState()
    this.render()
    return this.census()
  }

  /** A1 — snapshot/restore load: loadState → seeds → Node(d, hub) (template
   *  root first, content after) → reconcileParentTargets → register per node →
   *  compile → recordResolved → render. */
  loadDoc(doc: SerializedRenderDoc): Census {
    this.tearDownGraph()
    const seeds = loadState(doc)
    const hub = createLinkHub()
    const nodes = seeds.map((s) => new Node(s, hub))
    reconcileParentTargets(nodes)
    // 0.2 Feature 1a — re-register the def prototypes (the `defPrototypes`
    // census section) on the loadState hub so a rows-bearing doc re-mints
    // (the `rows-prototype-unresolved` caveat flips for round-tripped docs).
    reRegisterDefPrototypes(doc as never, hub, nodes as never)
    this.rootNode = nodes[0]
    this.nodes = nodes
    this.supervisor = new Supervisor({ events: new EventBridge(), maxJournalLength: this.maxJournalLength })
    for (const n of nodes) this.supervisor.registerNode(n)
    this.payloads = this.buildPayloads(nodes, undefined)
    this.envelope = null
    this.warnings = [...this.prebuildWarnings]
    this.rebuildIdIndex()
    this.resetRenderState()
    this.render()
    return this.census()
  }

  /** MCP `provident.load` (battery §3): dispatch to the A2/A1/A3 load paths
   *  and return the census + both render views + the translate warnings (R10).
   *  `userData` (R8) rides only the envelope path. */
  load(req: LoadPayload): LoadResult {
    let census: Census
    if (req.kind === 'envelope') {
      census = this.loadEnvelope(req.envelope as LegacyInitialData, req.userData !== undefined ? { userData: req.userData } : undefined)
    } else if (req.kind === 'doc') {
      census = this.loadDoc(req.doc as never)
    } else if (req.kind === 'commands') {
      // A3 — a command ARRAY, each applied singly (no requestIds — R7).
      const commands = req.commands ?? []
      for (const cmd of commands) this.applyCommand(cmd as never)
      census = this.census()
    } else {
      throw new Error(`unknown load kind: ${String((req as { kind?: unknown }).kind)}`)
    }
    return {
      census,
      renderedHtml: this.renderedHtml(),
      ssrHtml: this.ssrHtml(),
      warnings: this.warnings,
    }
  }

  /** **THE BATCH'S TWO ENDS** (`D-487`): a holder wraps a turn that issues many `applyCommand`s. The commands apply and
   *  compile their slices as they always did; only the render is deferred, and `endBatch` at depth zero renders once. The
   *  members are total and idempotent at the ends: an unmatched `endBatch` at depth zero renders any pending work and never
   *  throws, and a batch that issues nothing writes nothing. */
  beginBatch(): void {
    this.batchDepth += 1
  }

  endBatch(): void {
    if (this.batchDepth > 0) this.batchDepth -= 1
    if (this.batchDepth > 0) return
    if (!this.batchPending) return
    this.batchPending = false
    this.render()
  }

  /** **THE ONE RENDER GATE `applyCommand` USES**: deferred inside a batch, immediate outside it. */
  private commitRender(): void {
    if (this.batchDepth > 0) {
      this.batchPending = true
      return
    }
    this.render()
  }

  /** A3 — a single managed-channel op: resolve the string `node` to a Node,
   *  supervisor.apply → flush() → drain takePass2States once → render. */
  applyCommand(cmd: { kind: string; node?: string; target?: string; [k: string]: unknown } | null | undefined): { status: string; dirtied?: string[]; minted?: string[] } {
    // F1/F10 — a non-object command (null/undefined/primitive) is a hostile or
    // malformed op: reject cleanly, never throw.
    if (cmd === null || cmd === undefined || typeof cmd !== 'object') {
      return { status: 'rejected' }
    }
    // If the op names a string `node` that does NOT resolve, reject cleanly
    // (never throw — a raw string must not reach `source.clone()` for the
    // node-less clone-instance op). Adversarial A3 fix.
    if (typeof cmd.node === 'string' && !this.resolveTarget(cmd.node)) {
      return { status: 'rejected' }
    }
    // S-1 / D-179 — the SAME arm applied to a mint's `target`: a string `target`
    // that does NOT resolve is rejected cleanly, at the `node`-string guard's own
    // place and ahead of `supervisor.apply` (never throw — the engine requires a
    // live Node object for a mint, so a raw string must reach it no more than a
    // raw `node` may reach `source.clone()`).
    if (typeof cmd.target === 'string' && !this.resolveTarget(cmd.target)) {
      return { status: 'rejected' }
    }
    // F1 — a NON-string, non-Node `node` value (number/object) would reach the
    // engine raw and throw (`source.clone` on the raw value); reject it.
    if (cmd.node !== undefined && typeof cmd.node !== 'string' && typeof cmd.node !== 'object') {
      return { status: 'rejected' }
    }
    // F5 — an OBJECT `node`/`source` that is not a real registered Node (a plain
    // object like `{foo:1}`) would pass the typeof gate but crash on
    // `.clone()`/`.source` in the engine. Resolve object node/source against the
    // registry; reject if not a live Node (never throw out of applyCommand).
    if (cmd.node !== undefined && typeof cmd.node === 'object' && !this.isRegisteredNode(cmd.node)) {
      return { status: 'rejected' }
    }
    // S-1 / D-179 — the object arm of the same guard: a `target` that is an
    // OBJECT but not a real registered Node (a plain object masquerading as one)
    // is refused here rather than reaching the engine raw, by the SAME predicate
    // the `node`/`source` F5 arm reads.
    if (cmd.target !== undefined && typeof cmd.target === 'object' && !this.isRegisteredNode(cmd.target)) {
      return { status: 'rejected' }
    }
    if (cmd.source !== undefined && typeof cmd.source === 'object' && !this.isRegisteredNode(cmd.source)) {
      return { status: 'rejected' }
    }
    // S-1 / D-179's rule, member for member, for the ONE structural op that names
    // a second node: `move` carries its destination as `to.parent` (types.d.ts's
    // `MoveOp`), and the engine reads it as a LIVE Node — `supervisor.js` does
    // `const toParent = op.to.parent; findCycle(node, toParent)` and then
    // `toParent.familyLinkFor()`, so a wire string (`WireMoveOp`'s
    // `to: {parent: NodeRef}`) reaches it no more than a raw string `node` may
    // reach `source.clone()`. A malformed `to`, an unresolvable `parent` string
    // and a plain object masquerading as a Node are each refused HERE, with a
    // bare `{status:'rejected'}` and never a throw, exactly like the arms above.
    if (cmd.kind === 'move') {
      const destination = cmd['to']
      if (destination === null || typeof destination !== 'object' || Array.isArray(destination)) {
        return { status: 'rejected' }
      }
      const parent = (destination as { parent?: unknown }).parent
      if (typeof parent === 'string') {
        if (!this.resolveTarget(parent)) return { status: 'rejected' }
      } else if (parent === undefined || typeof parent !== 'object' || !this.isRegisteredNode(parent)) {
        return { status: 'rejected' }
      }
    }
    // F6 — a `state-slice`/`rows-mint`-style op whose `mutation` is missing or
    // not an array would crash `for (const m of op.mutation)`. Reject cleanly.
    if (cmd.kind === 'state-slice' && !Array.isArray(cmd.mutation)) {
      return { status: 'rejected' }
    }
    if (cmd.kind === 'layer-apply' && !Array.isArray(cmd.mutation)) {
      return { status: 'rejected' }
    }
    // HOST-OP-REJECT / U-ENGINE-PIN §2.3 (AMENDED — ruling 1, "pass removals
    // through") — the predicate is SHAPE-ONLY: a malformed mutation SHAPE is
    // rejected WHOLE (bare `{status:'rejected'}`, never a throw, no partial
    // application, graph unchanged). A VALUE-shaped write is never refused here:
    // an `undefined` / `null` / ABSENT `value` on `props.<key>` / `css.<key>`
    // (or the colon twins) is a legitimate attribute REMOVAL in the engine and
    // is APPLIED — the mechanism that makes it safe is the shim completion
    // (`ShimElement.removeAttribute`), NOT a host rejection. Kind-scoped
    // exactly like the guards above; the COMMAND SURFACE only (handler-
    // originated writes reach `supervisor.apply` directly and are outside it).
    if ((cmd.kind === 'state-slice' || cmd.kind === 'layer-apply') && !Runtime.mutationPropsValid(cmd.mutation)) {
      return { status: 'rejected' }
    }
    const payload: { kind: string; node?: Node; [k: string]: unknown } = { ...cmd } as never
    if (typeof cmd.node === 'string') {
      const id = this.resolveTarget(cmd.node)
      const n = id ? this.supervisor.getNode(id) : undefined
      if (n) payload.node = n
    }
    // S-1 / D-179 — the `node` substitution above, member for member, for a
    // mint's `target`: a string resolves through the SAME resolver, and the live
    // Node is what `supervisor.apply` receives, so a caller names the mint's
    // target the way it already names a write's node.
    if (typeof cmd.target === 'string') {
      const id = this.resolveTarget(cmd.target)
      const n = id ? this.supervisor.getNode(id) : undefined
      if (n) payload.target = n
    }
    // AND THE SAME SUBSTITUTION FOR THE MOVE'S DESTINATION (the guard above's
    // write arm): the string resolves through the SAME resolver and the live Node
    // is what `supervisor.apply` receives, on a FRESH `to` object so the caller's
    // own command is never mutated. This is the whole of the runtime addition the
    // relocation needs — the engine already expresses the re-parent (`MoveOp`),
    // and `to.parent` is the one member `applyCommand` did not resolve, since
    // only `node` and `target` had a string arm before it.
    if (cmd.kind === 'move') {
      const destination = cmd['to'] as { parent?: unknown; [k: string]: unknown }
      if (typeof destination.parent === 'string') {
        const id = this.resolveTarget(destination.parent)
        const n = id ? this.supervisor.getNode(id) : undefined
        if (n) payload['to'] = { ...destination, parent: n }
      }
    }
    const result = this.supervisor.apply(payload)
    const dirty = (result.dirtied ?? []).filter((id) => this.supervisor.getNode(id)?.isInTree)
    // THE MODE IS THE SUPERVISOR'S OWN (`S-16`, `C-7`, `D-314`): `'path'` compiles each member of the focused slice with
    // `compilePath()`; `'family'` keeps `node.compile` byte-for-byte. Never the pass-2, whose states arrive in a microtask
    // after the command's synchronous answer.
    const compileMode: CompileMode = this.supervisor.getCompileMode()
    for (const id of dirty) {
      const node = this.supervisor.getNode(id)
      if (!node) continue
      const slice = this.focusedSlice(node)
      const cr = compileMode === 'path'
        ? { actionable: slice.flatMap((member) => member.compilePath().actionable as CompiledState[]) }
        : node.compile(slice, { focusNodeId: node.id })
      const grouped = new Map<string, CompiledState[]>()
      for (const s of cr.actionable) {
        const arr = grouped.get(s.nodeId) ?? []
        arr.push(s)
        grouped.set(s.nodeId, arr)
      }
      for (const [gid, arr] of grouped) {
        if (this.supervisor.getNode(gid)?.isInTree) this.prevStates.set(gid, arr)
      }
    }
    this.commitRender()
    const out: { status: string; dirtied?: string[]; minted?: string[] } = { status: result.status }
    if (result.dirtied) out.dirtied = result.dirtied as string[]
    if (result.minted) out.minted = result.minted as string[]
    // **THE ID INDEX IS REBUILT ONLY WHEN THE COMMAND CAN HAVE MOVED AN ID** (`D-487`): a `state-slice` that paints a style,
    // a class, a collapsed/status attribute or a handler body cannot change `css.id`/`props.id`, and a `move` keeps both.
    // Rebuilding the whole index after every write was a measured ~30 ms (`rebuildIdIndex`/`stateFrom`, downstream D-32's
    // click profile), paid again for each of the action-install writes and the layout paint's several nodes. A mint, a
    // destroy, or a mutation that names an `id`-bearing path still rebuilds, so resolution can never lag a structural move.
    if ((Array.isArray(result.minted) && result.minted.length > 0) || payload.kind === 'destroy' || Runtime.mutationTouchesIdentity(payload)) {
      this.rebuildIdIndex()
    }
    return out
  }

  private focusedSlice(node: Node): Node[] {
    return focusedSliceFor(node, () => this.supervisor.allNodes())
  }

  /** U-ENGINE-PIN §2.3 (AMENDED — ruling 1) — the SHAPE-ONLY predicate.
   *  Returns `false` (⇒ reject the whole batch) if `mutation` is not an array,
   *  or if any element is not a non-null object, misses `targetProp` / carries a
   *  non-string `targetProp`. These are the predicate's ONLY reject class.
   *
   *  It does NOT inspect `value`, and therefore REFUSES NO VALUE-SHAPED WRITE:
   *  every nullish / absent `value` on an attribute-path namespace — and every
   *  defined value, every falsy literal, every array/object value, every other
   *  namespace (`content`, `handlers`, `on:*`, `data:*`, a bare attribute name)
   *  and every spelling (`props.<key>`, `css.<key>`, `props:<key>`, `css:<key>`,
   *  bare) — passes through to the engine. The engine owns those paths and the
   *  shim completion makes the engine's `removeAttribute` paths safe (§2.2.6,
   *  §3.7).
   *
   *  The scope is the COMMAND SURFACE (`provident.op` / `applyCommand` here, plus
   *  the pane channel in `src/renderer/secure-panels.ts`): handler-originated
   *  writes reach `supervisor.apply` directly and are OUTSIDE this predicate, and
   *  no attempt is made to wrap or patch the engine to widen it (a REJECTED
   *  option, §2.3/§1). */
  /** **CAN THIS COMMAND HAVE MOVED AN `id`?** (`D-487`): the conservative read behind the index-rebuild gate. A mutation
   *  that names an `id` member — `id`, `css.id`, `props.id`, the colon twins, or a whole `props`/`css` replace — returns
   *  `true`, and so does a malformed shape (the gate leans to a rebuild). Everything else is an id-preserving write. */
  private static mutationTouchesIdentity(cmd: { readonly kind?: unknown; readonly mutation?: unknown }): boolean {
    if (cmd.kind !== 'state-slice' && cmd.kind !== 'layer-apply') return false
    const mutation = Array.isArray(cmd.mutation) ? cmd.mutation : []
    for (const entry of mutation) {
      const prop = (entry as { readonly targetProp?: unknown } | null | undefined)?.targetProp
      if (typeof prop !== 'string') return true
      const tail = prop.includes(':') ? prop.split(':').pop() ?? prop : prop
      const last = tail.split('.').pop() ?? tail
      if (last === 'id' || tail === 'props' || tail === 'css') return true
    }
    return false
  }

  private static mutationPropsValid(mutation: unknown): boolean {
    if (!Array.isArray(mutation)) return false
    for (const m of mutation) {
      if (m === null || typeof m !== 'object') return false
      const target = (m as { targetProp?: unknown }).targetProp
      if (typeof target !== 'string') return false
    }
    return true
  }

  /** F5 — is this object a real registered (not-destroyed) Node, not a plain
   *  object masquerading as one? Used to reject a hostile/malformed op before
   *  the engine calls `.clone()`/`.source` on it. */
  private isRegisteredNode(obj: unknown): boolean {
    if (obj === null || typeof obj !== 'object') return false
    const n = obj as Node
    return typeof n.id === 'string' && this.supervisor.getNode(n.id) === n && !n.destroyed
  }

  /** The current graph's legacy export — no mutation. */
  exportLegacy(): LegacyInitialData {
    // Exclude destroyed nodes from the export (the retention walk keeps them
    // in the family, but a re-translate would resurrect them as live — a
    // census mismatch on the export→validate round-trip). Only in-tree,
    // not-destroyed content nodes are exported.
    const live = this.nodes.slice(1).filter((n) => !n.destroyed && n.isInTree)
    const rev = reverseTranslate(this.rootNode, { content: live })
    return {
      ...rev,
      content: rev.content ?? [],
      clientConfig: { runInstantiation: true, runRendering: true },
    }
  }

  /** The current graph's serialized export — no mutation. */
  exportSerialized(): SerializedRenderDoc {
    return serializeSlice(this.rootNode, this.nodes, { adapter: 'dom', persistence: false })
  }

  /** Re-load an export into a THROWAWAY graph (a fresh Supervisor + hub; never
   *  the live one) and compare census. Never throws on a malformed export. */
  validateExport(kind: 'legacy' | 'serialized', exp: unknown): { valid: boolean; censusMatch: boolean; warnings: unknown[] } {
    // F4 — a kind other than 'legacy'|'serialized' is invalid (never a silent
    // serialized parse). H6 — a non-legacy/non-serialized kind → valid:false.
    if (kind !== 'legacy' && kind !== 'serialized') {
      return { valid: false, censusMatch: false, warnings: [] }
    }
    try {
      let nodes: Node[]
      let hub = createLinkHub()
      if (kind === 'legacy') {
        const translated = translateLegacy(exp as LegacyInitialData)
        nodes = translated.nodes
      } else {
        const seeds = loadState(exp as SerializedRenderDoc)
        nodes = seeds.map((s) => new Node(s, hub))
        reconcileParentTargets(nodes)
      }
      const throwaway = new Supervisor({ events: new EventBridge(), maxJournalLength: this.maxJournalLength })
      for (const n of nodes) throwaway.registerNode(n)
      const cr = nodes[0].compile(nodes)
      throwaway.recordResolved(cr.actionable)
      const theirs = {
        registered: throwaway.allNodes().length,
        inTree: throwaway.allNodes().filter((n) => !n.destroyed && n.isInTree).length,
        unplaced: throwaway.allNodes().filter((n) => !n.destroyed && n.state === 'unplaced').length,
        destroyed: throwaway.allNodes().filter((n) => n.destroyed).length,
        prototypes: throwaway.allNodes().filter((n) => n.state === 'prototype').length,
      }
      const ours = this.census()
      return { valid: true, censusMatch: theirs.inTree === ours.inTree && theirs.registered === ours.registered, warnings: [] }
    } catch {
      return { valid: false, censusMatch: false, warnings: [] }
    }
  }

  /** C3/C4 — tear down every in-tree child of root (supervisor destroy per
   *  node), drop content payloads, clear userData, then settle-gate (R6), then
   *  re-render. Returns the post-teardown census (inTree === 1). Idempotent. */
  teardown(): Census {
    this.tearDownGraph()
    return this.census()
  }

  /** MCP `provident.teardown` — the interface-driven reset (C4): teardown →
   *  settle-gate (R6: `hasPendingWork()` false) → re-render → root-only proof.
   *  Returns the post-teardown census + the root-only render + warnings.
   *  ASYNC (R6): the destroy cascade may leave pending pass-2 work; the
   *  settle-gate is AWAITED so the returned census reflects provable
   *  quiescence, never a pre-settle snapshot. */
  async teardownResult(): Promise<TeardownResult> {
    await this.settleGate()
    const census = this.teardown()
    await this.settleGate()
    return { census, renderedHtml: this.renderedHtml(), warnings: this.warnings }
  }

  /** R6 test seam — whether the supervisor has undrained pass-2 work (the
   *  battery + the settle-gate assert this is false after a teardown). */
  hasPendingWork(): boolean {
    return this.supervisor.hasPendingWork()
  }

  /** R6 — the settle-gate: drain pending work to provable quiescence before
   *  the render is trusted (the battery asserts `hasPendingWork() === false`).
   *  The engine's public flush + hasPendingWork (0.1.3). */
  private async settleGate(): Promise<void> {
    let guard = 0
    while (this.supervisor.hasPendingWork()) {
      if (guard++ > 1000) break
      await this.supervisor.flush()
      this.mergePass2()
    }
  }

  /** MCP `provident.op` — apply a single managed-channel op, drain pass-2
   *  once (R9), re-render, return status + both views + warnings (R10). */
  op(cmd: unknown): OpResult {
    const result = this.applyCommand(cmd as never)
    return {
      status: result.status,
      ...(result.dirtied !== undefined ? { dirtied: result.dirtied } : {}),
      ...(result.minted !== undefined ? { minted: result.minted } : {}),
      renderedHtml: this.renderedHtml(),
      ssrHtml: this.ssrHtml(),
      warnings: this.warnings,
    }
  }

  /** MCP `provident.journal` — drive the engine's journal reversibility
   *  surface (`Supervisor.undo()`/`redo()`/`replay()`, provident-ssr 0.2.1
   *  UndoRedoReport). The engine returns a report (`status`/`scheduledDirtied`/
   *  `stackTopKind`/`redoTopKind`/`baseBoundary`); the host then AWAITS the
   *  flush + drains pass-2 (the report's `scheduledDirtied` is the pending-flush
   *  set — settled states need `flush()` + `takePass2States()`, undo-redo-report
   *  §2.5), re-renders, and returns both views + warnings. J3 — a base-restoring
   *  journal op swaps the graph's node objects, so the render baseline + id
   *  index are rebuilt from the live graph (never a stale focused-slice cache).
   *  J7 — no requestId: undo/redo/replay are intrinsically non-idempotent. */
  async journal(action: 'undo' | 'redo' | 'replay'): Promise<JournalResult> {
    if (action !== 'undo' && action !== 'redo' && action !== 'replay') {
      throw new Error(`unknown journal action: ${String(action)}`)
    }
    const report = this.supervisor[action]()
    // J3 — the journal op may have swapped node objects (base-restore) or
    // dirtied a set; drain the settled pass-2 states + rebuild the id index
    // from the live graph so the re-render reflects the post-op state. The
    // host's own `nodes`/`rootNode` caches are refreshed from the supervisor
    // too — a base-restoring op replaces the node objects, and export/validate/
    // shapeSig read those caches (adversarial J3 finding).
    await this.settleGate()
    this.nodes = [...this.supervisor.allNodes()]
    const root = this.nodes.find((n) => n.id === this.rootNode.id)
    if (root) this.rootNode = root
    this.rebuildIdIndex()
    this.render()
    return {
      status: report.status,
      scheduledDirtied: report.scheduledDirtied,
      ...(report.stackTopKind !== undefined ? { stackTopKind: report.stackTopKind } : {}),
      ...(report.redoTopKind !== undefined ? { redoTopKind: report.redoTopKind } : {}),
      baseBoundary: report.baseBoundary,
      renderedHtml: this.renderedHtml(),
      ssrHtml: this.ssrHtml(),
      warnings: this.warnings,
    }
  }

  /** MCP `provident.export` — the graph's legacy/serialized export + a census
   *  snapshot. No mutation. */
  export(format: 'legacy' | 'serialized'): ExportResult {
    const value = format === 'legacy' ? this.exportLegacy() : this.exportSerialized()
    return { export: value, census: this.census() }
  }

  /** MCP `provident.validate` — validate an export against a THROWAWAY graph
   *  (never the live one) + compare census + tree-signature parity (R3: only
   *  structural parity for def/seam-bearing exports). */
  validate(kind: 'legacy' | 'serialized', exp: unknown): ValidateResult {
    const verdict = this.validateExport(kind, exp)
    let treeSigMatch = false
    try {
      const ourSig = this.shapeSig()
      const theirSig = this.validateSig(kind, exp)
      treeSigMatch = verdict.valid && ourSig === theirSig
    } catch {
      treeSigMatch = false
    }
    return { valid: verdict.valid, censusMatch: verdict.censusMatch, treeSigMatch, warnings: verdict.warnings }
  }

  /** The engine auto-mints a per-translate `props.id` (e.g. `preempt-node-node-1`)
   *  that differs across a legacy round-trip. Strip it (and any `node-N`
   *  minted id) so the shape digest is stable — R3 "structural parity only". */
  private structuralProps(props: Record<string, unknown> | undefined): string {
    if (!props) return ''
    const o: Record<string, unknown> = {}
    for (const k of Object.keys(props)) {
      if (k === 'id' && typeof props[k] === 'string' && /^(preempt-node-|node-)/.test(props[k] as string)) continue
      o[k] = this.sortVal(props[k])
    }
    return JSON.stringify(o)
  }

  private sortVal(v: unknown): unknown {
    if (Array.isArray(v)) return v.map((x) => this.sortVal(x))
    if (v !== null && typeof v === 'object') {
      const o: Record<string, unknown> = {}
      for (const k of Object.keys(v as Record<string, unknown>).sort()) o[k] = this.sortVal((v as Record<string, unknown>)[k])
      return o
    }
    return v
  }

  /** A deterministic shape digest of a rendered structure (never the raw
   *  fragment — a 4095-element tree serializes to ~180MB). Folds the EMITTED
   *  element tree (type + structural props + children digests) — the upstream
   *  `shapeSigOfTrees` pattern. Engine-minted auto ids (`node-N`,
   *  `preempt-node-*`) are stripped so the digest is stable across a legacy
   *  round-trip (R3 "structural parity only"). */

  private foldElements(els: Array<{ wire?: unknown; type?: unknown; props?: Record<string, unknown>; parent?: unknown; forkKey?: unknown }>, kids: Map<string, Array<{ wire?: unknown; type?: unknown; props?: Record<string, unknown> }>>): string {
    const sort = (v: unknown): unknown => {
      if (Array.isArray(v)) return v.map(sort)
      if (v !== null && typeof v === 'object') {
        const o: Record<string, unknown> = {}
        for (const k of Object.keys(v as Record<string, unknown>).sort()) o[k] = sort((v as Record<string, unknown>)[k])
        return o
      }
      return v
    }
    const foldEl = (e: { wire?: unknown; type?: unknown; props?: Record<string, unknown> }): string => {
      const props = e.props ? this.structuralProps(e.props) : ''
      const ch = (kids.get(String(e.wire)) ?? []).map(foldEl).join('')
      return `${String(e.type)}:${props}:${ch.length ? this.hash64(ch) : ''};`
    }
    const roots = els.filter((e) => !e.parent || !String(e.parent))
    return this.hash64(roots.map(foldEl).join(''))
  }

  private emitTree(nodes: Node[], supervisor: Supervisor): Array<{ wire?: unknown; type?: unknown; props?: Record<string, unknown>; parent?: unknown; forkKey?: unknown }> {
    const cr = nodes[0].compile(nodes)
    supervisor.recordResolved(cr.actionable)
    const byNode = new Map(supervisor.allNodes().map((n) => [n.id, n]))
    return emitElements(cr.actionable as never, byNode as never) as never
  }

  /** A deterministic shape digest of the LIVE graph (never the raw fragment).
   *  Emits the live graph to its element tree and folds it. */
  private shapeSig(): string {
    const els = this.emitTree(this.nodes, this.supervisor)
    const kids = new Map<string, Array<{ wire?: unknown; type?: unknown; props?: Record<string, unknown> }>>()
    for (const e of els) {
      if (e.parent) {
        const arr = kids.get(String(e.parent)) ?? []
        arr.push(e)
        kids.set(String(e.parent), arr)
      }
    }
    return this.foldElements(els, kids)
  }

  /** The THROWAWAY graph's shape sig for a candidate export — never the live
   *  graph; a throwaway copy used only for the parity compare. */
  private validateSig(kind: 'legacy' | 'serialized', exp: unknown): string {
    const hub = createLinkHub()
    const seedNodes = kind === 'legacy'
      ? translateLegacy(exp as LegacyInitialData).nodes
      : loadState(exp as never).map((s) => new Node(s, hub))
    reconcileParentTargets(seedNodes)
    const sup = new Supervisor({ events: new EventBridge(), maxJournalLength: this.maxJournalLength })
    for (const n of seedNodes) sup.registerNode(n)
    const els = this.emitTree(seedNodes, sup)
    const kids = new Map<string, Array<{ wire?: unknown; type?: unknown; props?: Record<string, unknown> }>>()
    for (const e of els) {
      if (e.parent) {
        const arr = kids.get(String(e.parent)) ?? []
        arr.push(e)
        kids.set(String(e.parent), arr)
      }
    }
    return this.foldElements(els, kids)
  }

  /** Deterministic FNV-1a 64-bit hash (the upstream hash64 — path-fork-data.js). */
  private hash64(str: string): string {
    let h = 0xcbf29ce484222325n
    for (let i = 0; i < str.length; i += 1) {
      h ^= BigInt(str.charCodeAt(i))
      h = (h * 0x100000001b3n) & 0xffffffffffffffffn
    }
    return h.toString(16).padStart(16, '0')
  }

  // ---- internal teardown helpers -----------------------------------------

  private tearDownGraph(): void {
    // Destroy EVERY in-tree non-root node (family children + content-owned),
    // not just the root's direct children — otherwise they linger as
    // resolvable `unplaced` ghosts (the adversarial A2 fix). Use the destroy
    // op so nodes are truly destroyed (evicted from the registry + the
    // id-index drops them).
    for (const n of this.supervisor.allNodes()) {
      if (n.destroyed || n.id === this.rootNode.id || !n.isInTree) continue
      this.supervisor.apply({ kind: 'destroy', node: n })
    }
    for (const p of this.payloads) dropPayload(p)
    this.payloads = []
    // Re-render from an empty actionable set: the kept prevMaps make
    // diffMinimal emit removal ops for every prior element, emptying the mount
    // to the root-only graph (the root stays in-tree, inTree === 1).
    this.prevStates.clear()
    this.render()
    this.rebuildIdIndex()
  }

  /** Reset the render baseline to a fresh graph (called on every load). The
   *  prevMaps are caller-owned per-tree state; reusing them across a graph
   *  reload collapses the emit (the adapter's diff keys no longer exist). The
   *  SSRFragmentAdapter also retains stale state across a reload, so it is
   *  recreated. Also reset bootstrapped so the next render runs the compile
   *  pass again.
   *
   *  Dropping the baseline also drops the removals the diff would have emitted
   *  for elements of the DISCARDED graph, so the mount is reconciled here first
   *  (§3a RED-5(ii)). */
  private resetRenderState(): void {
    this.bootstrapped = false
    this.domPrevMap = null
    this.ssrPrevMap = null
    this.ssr = new SSRFragmentAdapter()
    this.prevStates.clear()
    this.reconcileMount()
  }

  /** `§3a RED-5(ii)` — the load path reconciles the mount BEFORE the new tree
   *  is emitted: every direct child still carrying `data-node-id` (this
   *  runtime's opt-in `renderOptions`, above) belongs to a graph that has
   *  already been discarded and is detached here, so a re-derivation can never
   *  leave a previous root mounted ALONGSIDE the new one.
   *
   *  Why it is needed: `tearDownGraph()` empties the mount through the diff —
   *  but a runtime that was never bootstrapped has no baseline to diff against,
   *  so that pass runs the compile pass instead and MOUNTS the graph it is
   *  about to discard. The baseline is then dropped by `resetRenderState()`
   *  above, so the new render emits only creates and the stale root survives
   *  (measured: `{"childCount":2,"count":2,...}` on
   *  `new Runtime(...) → loadEnvelope(...)` with no bootstrap).
   *
   *  It cannot change the live boot path: `renderer.ts` bootstraps before any
   *  load, and on a bootstrapped runtime `tearDownGraph()`'s diff-emptying
   *  leaves the mount with no engine-emitted child, so there is nothing to
   *  detach. The `teardown()` path never calls this (the mount is empty and the
   *  root stays in the graph — `M-11`/`M-12`). A child with NO `data-node-id`
   *  is the caller's own sibling and is never touched. */
  private reconcileMount(): void {
    const holder = this.mount as unknown as { children?: ArrayLike<unknown> } | null
    const kids = holder === null || holder === undefined ? null : holder.children
    if (kids === null || kids === undefined) return
    for (const child of Array.from(kids)) {
      if (child === null || typeof child !== 'object') continue
      const element = child as { getAttribute?: (name: string) => unknown; remove?: () => void }
      if (typeof element.getAttribute !== 'function' || typeof element.remove !== 'function') continue
      let nodeId: unknown
      try {
        nodeId = element.getAttribute('data-node-id')
      } catch {
        continue
      }
      if (typeof nodeId !== 'string' || nodeId.length === 0) continue
      try {
        element.remove()
      } catch {
        // An element that refuses to detach itself: the render that follows is
        // unaffected (the baseline was already dropped), so this is not fatal.
      }
    }
  }

  // ---- code / data CRUD (mcp-endpoint.md §4 — envelope authoring) ---------

  /** Validate the path grammar (F3): each dot-segment must be a bare key or a
   *  well-formed `key[i]` index form. A trailing `]`, an unclosed `[`, a `]`
   *  before its `[`, an empty segment (`a..b`), or a leading/trailing dot is
   *  rejected BEFORE any read/write — otherwise a malformed segment is silently
   *  treated as a literal property name and corrupts the envelope. */
  private assertValidPath(path: string): void {
    if (typeof path !== 'string' || path === '') throw new Error('code: path must be a non-empty string')
    if (path[0] === '.' || path[path.length - 1] === '.') throw new Error(`code: malformed path '${path}'`)
    const segs = path.split('.')
    for (const seg of segs) {
      if (seg === '') throw new Error(`code: malformed path '${path}'`)
      const opens = (seg.match(/\[/g) ?? []).length
      const closes = (seg.match(/\]/g) ?? []).length
      if (opens !== closes) throw new Error(`code: malformed path '${path}'`)
      if (closes > 0) {
        // must be exactly one `[...]` suffix with a non-negative integer
        const m = /^([^[\]]+)\[(\d+)\]$/.exec(seg)
        if (!m) throw new Error(`code: malformed path '${path}'`)
      }
    }
  }

  private envelopeParent(path: string): { parent: unknown; key: string | number } | null {
    return this.envelopeParentIn(this.envelope, path)
  }

  /** B3 (loadbatch-review.md) — resolve a path against a GIVEN envelope (the
   *  batch clone), so a later op can reference a path created by an earlier op
   *  in the same batch. */
  private envelopeParentIn(env: unknown, path: string): { parent: unknown; key: string | number } | null {
    this.assertValidPath(path)
    let cur: unknown = env
    const segs = path.split('.')
    for (let i = 0; i < segs.length - 1; i += 1) {
      const seg = segs[i]
      if (cur == null || typeof cur !== 'object') return null
      cur = this.segment(cur, seg)
      if (cur === undefined) return null
    }
    const last = segs[segs.length - 1]
    if (cur == null || typeof cur !== 'object') return null
    const m = /^([^[]+)\[(\d+)\]$/.exec(last)
    if (m) {
      const arr = (cur as Record<string, unknown>)[m[1]]
      if (!Array.isArray(arr)) return null
      return { parent: arr, key: Number(m[2]) }
    }
    return { parent: cur, key: last }
  }

  /** Resolve a single path segment against an object: a bare key or a
   *  `key[i]` array-index form. Returns the resulting value (or undefined). */
  private segment(obj: unknown, seg: string): unknown {
    const m = /^([^[]+)\[(\d+)\]$/.exec(seg)
    if (!m) return (obj as Record<string, unknown>)[seg]
    const val = (obj as Record<string, unknown>)[m[1]]
    if (!Array.isArray(val)) return undefined
    return val[Number(m[2])]
  }

  /** `provident.code.get` — read the envelope subtree/entry at `path` (raw
   *  JSON; no graph touch). */
  codeGet(path: string): CodeGetResult {
    if (path === '' || path === '.') return { path, value: this.envelope }
    const loc = this.envelopeParent(path)
    if (!loc) throw new Error(`code.get: unresolved path '${path}'`)
    const value = (loc.parent as Record<string, unknown>)[loc.key]
    return { path, value }
  }

  /** `provident.code.set` — set the envelope value at `path`. */
  codeSet(path: string, value: unknown): CodeSetResult {
    if (this.envelope === null) throw new Error('code.set: no envelope loaded (A1 doc loads have no legacy envelope)')
    const loc = this.envelopeParent(path)
    if (!loc) throw new Error(`code.set: unresolved path '${path}'`)
    ;(loc.parent as Record<string, unknown>)[loc.key] = value
    return { ok: true, path, wrote: value }
  }

  /** `provident.code.create` — append a new entry to the ARRAY at `path`
   *  (e.g. push a hook name, a handler, a content node). The path resolves to
   *  an ARRAY. */
  codeCreate(path: string, entry: unknown): CodeCreateResult {
    if (this.envelope === null) throw new Error('code.create: no envelope loaded')
    const loc = this.envelopeParent(path)
    if (!loc) throw new Error(`code.create: unresolved path '${path}'`)
    const value = (loc.parent as Record<string, unknown>)[loc.key]
    if (!Array.isArray(value)) throw new Error(`code.create: '${path}' is not an array`)
    ;(value as unknown[]).push(entry)
    return { ok: true, path, appendedAt: (value as unknown[]).length - 1 }
  }

  /** `provident.code.delete` — delete an array element at `path`.
   *
   *  Two addressing forms (mutually exclusive — F2):
   *  1. `path` resolves to an ARRAY (e.g. `template.root.hooks`) + an `index`
   *     argument → splice that index.
   *  2. `path` resolves to a specific array element (e.g. `hooks[1]`, where the
   *     last segment is `[i]` and the resolved parent is the array) → splice
   *     that element; a provided `index` is ignored (the path already selected
   *     it — never double-splice).
   *
   * F1 — a path-index element is bounds-checked exactly like the `index`
   *   argument (an out-of-range/negative element index throws `/out of range/`,
   *   never a silent `{ok:true, removed:undefined}`).
   */
  codeDelete(path: string, index?: number): CodeDeleteResult {
    if (this.envelope === null) throw new Error('code.delete: no envelope loaded')
    const loc = this.envelopeParent(path)
    if (!loc) throw new Error(`code.delete: unresolved path '${path}'`)
    const parent = loc.parent as Record<string, unknown>
    // Form 2 — the path selected a specific array ELEMENT (`...hooks[1]`):
    // loc.key is the numeric index and loc.parent is the array.
    if (typeof loc.key === 'number' && Array.isArray(parent)) {
      const k = loc.key
      if (!Number.isInteger(k) || k < 0 || k >= (parent as unknown[]).length) {
        throw new Error(`code.delete: '${path}' index ${k} out of range`)
      }
      const removed = (parent as unknown[]).splice(k, 1)[0]
      return { ok: true, removed }
    }
    const value = parent[loc.key]
    // Form 1 — `path` resolves to an ARRAY property + an `index` argument.
    if (Array.isArray(value)) {
      if (index === undefined) throw new Error(`code.delete: '${path}' needs an index`)
      // F8 — an out-of-range (or negative) index must not silently splice the
      // end of the array (a negative index is a JS from-the-end splice that
      // would corrupt the envelope). Reject instead of a wrong `removed`.
      if (!Number.isInteger(index) || index < 0 || index >= (value as unknown[]).length) {
        throw new Error(`code.delete: '${path}' index ${index} out of range`)
      }
      const removed = (value as unknown[]).splice(index, 1)[0]
      return { ok: true, removed }
    }
    // F2 — a path that selected an element but resolved to a NON-array value
    // (e.g. a scalar, or an array already consumed by the path-index form) is
    // ambiguous; reject rather than silently delete an arbitrary key.
    if (typeof loc.key === 'number' || Array.isArray(parent)) {
      throw new Error(`code.delete: '${path}' resolved to a non-array element; provide a valid index`)
    }
    const removed = value
    delete parent[loc.key]
    return { ok: true, removed }
  }

  /** `provident.code.validate` — schema-validate an envelope WITHOUT building
   *  the graph (translate boundary checks; report TranslatedTree.warnings). */
  codeValidate(envelope?: unknown): CodeValidateResult {
    const env = (envelope ?? this.envelope) as LegacyInitialData | null
    if (env === null || env === undefined) throw new Error('code.validate: no envelope to validate')
    try {
      const translated = translateLegacy(structuredClone(env))
      const warnings = translated.warnings ?? []
      const bad = warnings.some((w) => w.code === 'handler-body-eval-blocked' || w.code === 'handler-body-invalid')
      return { valid: !bad, warnings, shape: `${translated.nodes.length} nodes / ${translated.content.length} content` }
    } catch {
      return { valid: false, warnings: [{ code: 'envelope-mismatch' }], shape: '' }
    }
  }

  /** `provident.code.load` — apply an edited envelope to the LIVE graph (the
   *  A2 `load` path: teardown → translate → register → compile → render).
   *
   *  F7 — a structurally-invalid edited envelope (e.g. `children` set to a
   *  non-array) is REJECTED up front (P-C4: "a malformed edit is rejected with
   *  the framework's own codes, never applied silently") instead of silently
   *  loading a root-only graph. The offending code surfaces in the error. */
  codeLoad(envelope?: unknown): LoadResult {
    const env = (envelope ?? this.envelope) as LegacyInitialData | null
    if (!env) throw new Error('code.load: no envelope to load')
    const pre = this.codeValidate(env)
    const bad = (pre.warnings as Array<{ code?: string }>).find((w) =>
      w.code === 'handler-body-eval-blocked' ||
      w.code === 'handler-body-invalid' ||
      w.code === 'children-shape-invalid' ||
      w.code === 'payload-shape-obsolete' ||
      w.code === 'node-shape-invalid' ||
      w.code === 'envelope-mismatch')
    if (bad) {
      throw new Error(`code.load: envelope invalid (${bad.code}); not applied`)
    }
    this.loadEnvelope(env)
    return {
      census: this.census(),
      renderedHtml: this.renderedHtml(),
      ssrHtml: this.ssrHtml(),
      warnings: this.warnings,
    }
  }

  /** `provident.code.loadBatch` (loadbatch-review.md B1-B8) — stage N `code.*`
   *  envelope ops and perform ONE re-derive.
   *
   *  B2 (all-or-nothing): the ops apply to a `structuredClone` of the envelope;
   *  on ANY op failure the clone is discarded and the live `this.envelope` is
   *  UNTOUCHED (no half-applied state). Only on full success is the clone
   *  committed + re-derived once.
   *  B3 (ordering with dependencies): ops apply SEQUENTIALLY to the clone, so a
   *  later op can reference a path created by an earlier op.
   *  B4 (schema): a malformed op (unknown kind / bad shape) is rejected.
   *  B5 (return): the re-derive `LoadResult` + a per-op status array.
   *  B7 (no-envelope): throws "no envelope loaded" when `this.envelope` is null
   *  (A1 doc loads). */
  codeLoadBatch(ops: Array<{ op: string; path: string; value?: unknown; entry?: unknown; index?: number }>): CodeLoadBatchResult {
    if (this.envelope === null) throw new Error('code.loadBatch: no envelope loaded (A1 doc loads have no legacy envelope)')
    if (!Array.isArray(ops)) throw new Error('code.loadBatch: ops must be an array')
    // B2 — apply to a clone; commit only on full success.
    const clone = structuredClone(this.envelope) as LegacyInitialData
    const applied: Array<{ op: string; path: string; status: 'applied' }> = []
    for (const op of ops) {
      if (op === null || typeof op !== 'object') throw new Error(`code.loadBatch: malformed op (${String(op)})`)
      const kind = op.op
      if (kind === 'set') {
        const loc = this.envelopeParentIn(clone, op.path)
        if (!loc) throw new Error(`code.loadBatch: unresolved path '${op.path}'`)
        ;(loc.parent as Record<string, unknown>)[loc.key] = op.value
      } else if (kind === 'create') {
        const loc = this.envelopeParentIn(clone, op.path)
        if (!loc) throw new Error(`code.loadBatch: unresolved path '${op.path}'`)
        const value = (loc.parent as Record<string, unknown>)[loc.key]
        if (!Array.isArray(value)) throw new Error(`code.loadBatch: '${op.path}' is not an array`)
        ;(value as unknown[]).push(op.entry)
      } else if (kind === 'delete') {
        const loc = this.envelopeParentIn(clone, op.path)
        if (!loc) throw new Error(`code.loadBatch: unresolved path '${op.path}'`)
        const parent = loc.parent as Record<string, unknown>
        if (typeof loc.key === 'number' && Array.isArray(parent)) {
          const k = loc.key
          if (!Number.isInteger(k) || k < 0 || k >= (parent as unknown[]).length) {
            throw new Error(`code.loadBatch: '${op.path}' index ${k} out of range`)
          }
          ;(parent as unknown[]).splice(k, 1)
        } else {
          const value = parent[loc.key]
          if (Array.isArray(value)) {
            if (op.index === undefined) throw new Error(`code.loadBatch: '${op.path}' needs an index`)
            if (!Number.isInteger(op.index) || op.index < 0 || op.index >= (value as unknown[]).length) {
              throw new Error(`code.loadBatch: '${op.path}' index ${op.index} out of range`)
            }
            ;(value as unknown[]).splice(op.index, 1)
          } else {
            delete parent[loc.key]
          }
        }
      } else {
        throw new Error(`code.loadBatch: unknown op '${String(kind)}'`)
      }
      applied.push({ op: kind, path: op.path, status: 'applied' })
    }
    // B2 — commit the clone + re-derive once (P-C4 validation inside codeLoad).
    this.envelope = clone
    const result = this.codeLoad(clone)
    return { ...result, ops: applied }
  }

  // ---- MCP-facing operations ---------------------------------------------
  async dispatch(req: DispatchRequest): Promise<DispatchResult> {
    const nodeId = this.resolveTarget(req.target)
    if (nodeId === null) {
      throw new Error(`unresolved target: ${JSON.stringify(req.target)}`)
    }
    // The shared 0.1.1 dispatch-report surface (ssr-synthetic-event.md §3):
    // dispatchAndReport resolves + guards identically to dispatchEvent, awaits
    // the public flush() internally, derives `dirtied` (apply().dirtied ∪
    // pass-2 keys), and applies the opt-in bounded requestId dedup (echo
    // semantics — a duplicate returns the FIRST caller's report).
    // **THE RENDER IS THE ONE STRATEGY (`D-487`)**: `dispatchAndRender` refreshes the baseline for the dirtied nodes only
    // and re-emits — the same path a real DOM event takes, so the two causes cannot diverge (P4: the graph mutated, the
    // fragment is untouched until the host explicitly re-renders).
    const report = await this.dispatchAndRender(
      nodeId,
      req.event,
      req.args ?? [],
      req.requestId !== undefined ? { requestId: req.requestId } : {},
    )
    return {
      results: report.results.map((r) => (r instanceof Error ? { error: { message: r.message, name: r.name } } : r)),
      dirtied: report.dirtied,
      renderedHtml: this.renderedHtml(),
      ssrHtml: this.ssrHtml(),
    }
  }

  renderedHtmlResult(): RenderedHtmlResult {
    return {
      renderedHtml: this.renderedHtml(),
      ssrHtml: this.ssrHtml(),
      census: this.census(),
    }
  }

  /** 0.2 Feature 2 — the MCP `provident.get_markdown` result: the markdown
   *  text + the census snapshot. */
  markdownResult(): MarkdownResult {
    return { markdown: this.markdown(), census: this.census() }
  }

  private renderedHtml(): string {
    // The fragment is emitted VERBATIM: there is NO post-compile transform hook
    // (docs/L1/modularity.md §4 C-10, D-231, D-235). A module's renderer code is
    // reached through the host-side name → function table at dispatch, never by
    // rewriting the emitted fragment.
    return this.mount.innerHTML
  }

  private ssrHtml(): string {
    // Both views read the same un-transformed emission, so the MCP agent's
    // ssrHtml cannot diverge from the operator's DOM (C-10).
    return this.ssr.toString()
  }

  /** 0.2 Feature 2 — the MarkdownAdapter endpoint (`provident.get_markdown`):
   *  re-emit the CURRENT graph through a fresh MarkdownAdapter (the simplified
   *  text-only output document for agentic consumers). The adapter is a pure
   *  op-stream consumer (D15) — it renders the same actionable set the DOM/SSR
   *  views use, but emits markdown text (non-interactive: on:* and data:*
   *  props are dropped, D7). A fresh adapter per call (D10 — instance-bound
   *  prevMap; never reuse a stale one). */
  markdown(): string {
    const actionable: CompiledState[] = []
    for (const states of this.prevStates.values()) actionable.push(...states)
    const byNode = new Map(this.supervisor.allNodes().map((n) => [n.id, n]))
    const md = new MarkdownAdapter()
    renderProducingProcess(actionable as never, byNode as never, md, null, this.renderOptions)
    // Emitted verbatim, for the same reason as the DOM and SSR views (C-10).
    return md.toString()
  }

  listTargets(): ListTargetsResult {
    const nodes: NodeInfo[] = []
    for (const n of this.supervisor.allNodes()) {
      // Only in-tree, not-destroyed nodes are ADDRESSABLE — a torn-down
      // unplaced/destroyed node must not appear as a dispatch target (the
      // ghost-tree adversarial fix).
      // **ONE STATE READ PER NODE** (`D-491`): `isInTree` is `state === 'in-tree'`, so asking both re-ran the engine's
      // uncached `stateFrom` walk twice for every node. The state is read once and the two answers are derived from it.
      const state = n.destroyed ? 'destroyed' : n.state
      if (state !== 'in-tree') continue
      const cssId = (n.css as { id?: string })?.id
      const propsId = (n.props as { id?: string })?.id
      nodes.push({
        nodeId: n.id,
        ...(cssId !== undefined ? { cssId } : {}),
        ...(propsId !== undefined ? { propsId } : {}),
        type: n.type,
        content: n.content,
        state,
        inTree: true,
        handlers: (n.handlers as Array<{ name?: string; event?: string; phase?: string }> | undefined)?.map((h) => ({
          ...(h.name !== undefined ? { name: h.name } : {}),
          ...(h.event !== undefined ? { event: h.event } : {}),
          ...(h.phase !== undefined ? { phase: h.phase } : {}),
        })) ?? [],
      })
    }
    return { nodes }
  }

  /** **THE LIVE RENDER HANDLE FOR A PANE/STAGE DESCRIPTOR'S NODE** (`D-453`): the authored id resolves through the same
   *  id index `nodeState` uses, and the answer is the supervisor's OWN handler context — `tree` and `clientAPI` — plus the
   *  resolved live node id. It is a REFERENCE, never a clone; a node that does not stand answers `null`. */
  /** **THE MODULE'S APPLY IS THE RUNTIME'S WRITE/RENDER TURN** (`D-458`): `supervisor.clientAPI.apply` queues a handler-turn
   *  write and needs a flush/render the event callback does not own. This is the actual live surface, one object per runtime:
   *  `apply` routes `(nodeRef, mutations)` through `applyCommand` (apply + drain + render, synchronous), and `getState` reads
   *  the current supervisor. A held handle and a fresh handle expose the SAME object, so no caller gets a turn-scoped copy. */
  private liveClientSurface(): LiveNodeHandle['clientAPI'] {
    if (this.liveClient !== null) return this.liveClient
    const runtime = this
    this.liveClient = {
      apply: (nodeRef: string, mutation: unknown) => {
        const rejected = (code: string, message: string): unknown => ({ status: 'rejected', error: { code, message } })
        if (!runtime.displayed) {
          return rejected('not-displayed', 'this live handle belongs to an SSR/digital-twin runtime, not the displayed render; resolve the handle on the main-window client half')
        }
        const node = runtime.resolveString(nodeRef) ?? (typeof nodeRef === 'string' ? nodeRef : '')
        const held = node === '' ? undefined : runtime.supervisor.getNode(node)
        if (held === undefined || held.destroyed || !held.isInTree) {
          return rejected('node-not-displayed', `the node '${String(nodeRef)}' does not stand in the displayed runtime; no render was attempted`)
        }
        const mutations = Array.isArray(mutation) ? mutation : [mutation]
        let answer: { readonly status?: string; readonly dirtied?: readonly string[] }
        try {
          answer = runtime.applyCommand({ kind: 'state-slice', node, mutation: mutations } as never)
        } catch (error) {
          return rejected('apply-threw', `the runtime refused the apply before rendering: ${error instanceof Error ? error.message : String(error)}`)
        }
        if (answer.status !== 'applied') {
          return rejected('apply-not-applied', `the runtime answered '${String(answer.status)}' for '${node}'; the displayed graph was not rendered`)
        }
        if (!Array.isArray(answer.dirtied) || !answer.dirtied.includes(node)) {
          return rejected('apply-not-rendered', `the apply answered 'applied' but did not dirty '${node}'; the displayed graph was not rendered`)
        }
        // **THE TWIN IS ADDRESSED BY THE AUTHORED ID, NOT THE RENDERER'S LIVE ID** (`D-461`): the main twin has its own
        // node numbering, so the mirror carries the stable authored address the twin can resolve.
        const live = held as unknown as { readonly css?: { readonly id?: unknown }; readonly props?: Readonly<Record<string, unknown>> }
        const mirrorId = typeof live.css?.id === 'string' ? live.css.id : typeof live.props?.['id'] === 'string' ? live.props['id'] as string : node
        runtime.mirrorApply?.(mirrorId, mutations)
        return answer as never
      },
      getState: (nodeRef: string) => runtime.supervisor.handlerContext.clientAPI.getState(nodeRef),
    } as unknown as LiveNodeHandle['clientAPI']
    return this.liveClient
  }

  /** **A PAGE-SCOPED LIVE HANDLE** (`D-504`): resolve an authored id ONLY inside one page's forest. Runtime pages may reuse
   *  authored ids (every document's editor is `stage-rich`), so the global id index cannot answer which one the caller
   *  means; the page is the scope. The answer is the SAME `LiveNodeHandle` shape, with the exact wire id in `nodeId`, so
   *  `clientAPI.apply(handle.nodeId, …)` lands on that page's node and `handle.tree` can walk from it. */
  liveNodeHandleIn(pageId: string, authoredId: string): LiveNodeHandle | null {
    if (typeof pageId !== 'string' || pageId === '' || typeof authoredId !== 'string' || authoredId === '') return null
    const pageWire = this.resolveString(pageId)
    if (pageWire === null) return null
    const page = this.supervisor.getNode(pageWire)
    if (page === undefined || page.destroyed || !page.isInTree) return null
    const matches = (node: typeof page): boolean => {
      const cssId = (node.css as { id?: unknown })?.id
      const propsId = (node.props as { id?: unknown })?.id
      return cssId === authoredId || propsId === authoredId
    }
    if (matches(page)) return this.liveNodeHandle(page.id)
    try {
      for (const node of this.supervisor.handlerContext.tree.descendantsOf(page)) {
        if (node.destroyed || !node.isInTree) continue
        if (matches(node)) return this.liveNodeHandle(node.id)
      }
    } catch {
      return null
    }
    return null
  }

  liveNodeHandle(target: string): LiveNodeHandle | null {
    const runtime = this
    const initial = this.resolveString(target)
    if (initial === null) return null
    const node = this.supervisor.getNode(initial)
    if (node === undefined || node.destroyed || !node.isInTree) return null
    // **THE HANDLE IS PERSISTENT, NOT TURN-SCOPED** (`D-456`): `loadEnvelope`/`contribute` replace the supervisor, so a handle
    // that captured one supervisor's `tree`/`clientAPI` would be stale after a later composition — the defect the downstream's
    // FR-14 A-11 measured. These accessors resolve the CURRENT runtime on every read; the descriptor's authored id is resolved
    // through the runtime's id index each time. A removed node still answers the last live id, and its `clientAPI` refuses by
    // the engine's own error; the caller can re-resolve to check.
    return {
      get nodeId() { return runtime.resolveString(target) ?? initial },
      get tree() { return runtime.supervisor.handlerContext.tree },
      get clientAPI() { return runtime.liveClientSurface() },
    }
  }

  /** **THE ANCESTOR READING FOR A MOUNT PARENT** (FR-23 §3, `D-585`): is `target` a live node at or beneath `ancestor`?
   *  Ids, css ids and props ids resolve through the same index the doors use; a destroyed or out-of-tree node is not a
   *  descendant. Total: an unresolved endpoint answers false, never a throw. */
  containsNode(ancestor: string, target: string): boolean {
    const from = this.resolveString(ancestor)
    const at = this.resolveString(target)
    if (from === null || at === null) return false
    if (from === at) return true
    const node = this.supervisor.getNode(from)
    if (node === undefined || node.destroyed || !node.isInTree) return false
    try {
      for (const descendant of this.supervisor.handlerContext.tree.descendantsOf(node)) {
        if (descendant.id === at && !descendant.destroyed && descendant.isInTree) return true
      }
    } catch {
      return false
    }
    return false
  }

  nodeState(target: DispatchTarget | string): NodeStateResult {
    const nodeId = this.resolveTarget(target)
    if (nodeId === null) throw new Error(`unresolved target: ${JSON.stringify(target)}`)
    const states = this.supervisor.getResolvedStates(nodeId)
    // The engine's CompiledState.anchors carry LIVE circular Node/Link refs —
    // a raw snapshot violates the JSON-safe contract (types.ts NodeStateResult
    // "states: unknown[] — JSON-safe"). Project each state into a snapshot
    // whose anchors become plain {role, targetId, value} data (never the Node
    // graph), so get_node_state survives JSON serialization over MCP.
    const projected = states.map((s) => this.projectedState(s as CompiledState))
    return { nodeId, states: projected as unknown[], census: this.census() }
  }

  /** Build a JSON-safe compiled-state mirror: every scalar/binding field is
   *  carried verbatim; the `anchors` array is projected to plain data (a live
   *  Node anchor resolves to its id + value, never the circular Node/Link
   *  refs the engine keeps). */
  private projectedState(s: CompiledState): Record<string, unknown> {
    const anchors = (s.anchors ?? []).map((a) => {
      const targetNode = (a.target as { isNode?: boolean; id?: string } | null)?.isNode
        ? (a.target as { id?: string }).id
        : typeof a.target === 'string'
          ? a.target
          : String(a.target ?? '')
      return {
        role: a.role,
        target: targetNode,
        ...(a.value !== undefined ? { value: this.sortVal(a.value) } : {}),
      }
    })
    return {
      nodeId: s.nodeId,
      ...(s.pathKey !== undefined ? { pathKey: s.pathKey } : {}),
      state: s.state,
      type: s.type,
      props: s.props,
      css: s.css,
      content: s.content,
      anchors,
      parent: s.parent,
      children: s.children,
      bindings: s.bindings,
      unresolved: s.unresolved,
      ...(s.trace !== undefined ? { trace: s.trace } : {}),
    }
  }

  private census(): Census {
    const all = this.supervisor.allNodes()
    // **ONE STATE READ PER NODE, AND THE FOUR COUNTS FROM IT** (`D-491`): the four filters each re-derived `state` (and
    // `isInTree` re-derived it once more), so a census over N nodes paid N uncached `stateFrom` walks four or five times.
    // The state set is closed (`in-tree`/`unplaced`/`prototype`/`destroyed`); every count below is a partition of the same
    // one reading.
    let inTree = 0
    let unplaced = 0
    let destroyed = 0
    let prototypes = 0
    for (const n of all) {
      if (n.destroyed) {
        destroyed += 1
        continue
      }
      const state = n.state
      if (state === 'in-tree') inTree += 1
      else if (state === 'unplaced') unplaced += 1
      else if (state === 'prototype') prototypes += 1
    }
    return { registered: all.length, inTree, unplaced, destroyed, prototypes }
  }
}
