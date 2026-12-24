// src/renderer/render-pipeline.ts — **THE FOUNDATION-OWNED RENDER PIPELINE** (`D-483`).
//
// A module AUTHORES a graph for a space it owns and emits an intent; it never calls `Runtime.replace` or the live
// ClientAPI. The foundation listens to `module:<owner>.render`, runs the dependency-gated interceptors in their
// registration (activation) order, and applies the final forest to the space with the engine's own incremental ops
// (`layer-apply` + `move` + `destroy`). A second module that `requires` the owner may register an interceptor and modify
// the graph before the foundation applies it.
//
// The pipeline is the ONLY writer. The compatibility `module-render` host remains for the old test arms and for a module
// fixture, but the app's `ctx.render` is this surface.
import type {
  RenderAnswer,
  RenderForestNode,
  RenderInterceptor,
  RenderSurface,
  RenderTarget,
  RefusalName,
} from '../shared/module-contract.js'

/** The runtime surface the applier needs. `applyCommand` is the engine's managed op path; `liveNodeHandle` is the
 *  ownership/duplicate check. A stub is a lawful fixture. */
export interface RenderPipelineRuntime {
  applyCommand(command: unknown): { readonly status?: unknown; readonly minted?: unknown }
  liveNodeHandle(nodeId: string): unknown | null
  /** **THE APPLY BATCH** (`D-487`): a runtime that supports it defers one `render()` to `endBatch()`, so the pipeline's
   *  destroy/mint/move/component-bind sequence (and the after-apply turn it triggers) renders ONCE. A stub without the
   *  members is the unbatched behaviour and is still lawful. */
  beginBatch?(): void
  endBatch?(): void
}

/** **WHAT THE AFTER-APPLY TURN IS TOLD** (`D-487`): the space just applied, its target and the ids the mint added. The
 *  host uses it to install module actions ONLY on the new nodes and to skip a stage render's pane/tabs re-drive. */
export interface RenderAfterApplyInfo {
  readonly space: string
  readonly targetId: string
  readonly minted: readonly string[]
}

export interface RenderPipelineOwnership {
  readonly paneBody: (module: string, paneId: string) => string | null
  readonly paneExists: (paneId: string) => boolean
  /** The module's stage page: the active runtime row's target when one is active, else its declared template page. A
   *  provided `pageId` asks for that page and answers it only when the module owns a runtime row targeting it. */
  readonly stagePage: (module: string, pageId?: string) => string | null
  /** **THE PAGE SHELL'S ANCHOR** (`D-503`): the stage node a runtime page is minted under. Absent means this realm mints
   *  no runtime page (a node fixture). */
  readonly stageAnchor?: (module: string) => string | null
  /** **THE FOUNDATION'S PAGE SHELL** (`D-503`): one authored page node with the runtime target's id, returned only for a
   *  page the module owns. The pipeline applies it under `stageAnchor` before the forest. */
  readonly mintPage?: (module: string, pageId: string) => Readonly<Record<string, unknown>> | null
  readonly ownsNode: (module: string, nodeId: string) => boolean
  /** The module that owns a space (`pane:<id>` or `stage`), or null. */
  readonly spaceOwner: (space: string) => string | null
  /** **THE SPACE A GRAPH PARENT BELONGS TO** (`D-483`): a `ctx.graph` contribution under a pane body or stage page is an
   *  authoring intent for that space; a parent outside every owned space is the static composition path and answers null. */
  readonly spaceForParent: (module: string, parentId: string) => string | null
}

export interface RenderPipelineOptions {
  readonly runtime: RenderPipelineRuntime
  readonly ownership: RenderPipelineOwnership
  /** The caller's dependency names, as the resolver/registration frame carries them. */
  readonly requires: (module: string) => readonly string[]
  /** A foundation-owned subscription on the module event bus. */
  readonly subscribe: (name: string, handler: (event: { readonly data?: unknown }) => void) => () => void
  /** Emit into the owner's module namespace; the foundation's own listener receives it on the same bus. */
  readonly emit: (module: string, name: string, data?: unknown) => boolean
  /** The lifecycle event after a successful apply. */
  readonly rendered?: (space: string, owner: string, targetId: string, revision: number) => void
  /** **THE MAIN SSR TWIN'S MIRROR** (`D-483`): the same final forest is handed to the headless host, which applies it to
   *  its own target. It is a read-only mirror of the render, never a second displayed root. */
  readonly mirror?: (targetId: string, forest: readonly RenderForestNode[]) => void
  /** **THE LOADING INDICATOR'S ACTIVITY BRACKET** (`D-497`): one incremental apply is one unit of render building. */
  readonly activity?: { begin(): void; end(): void }
  /** **THE PER-SPACE LOADING MARK** (`D-499`): the same apply, named by the space and by the pane body/stage page it writes,
   *  so the renderer can mark THAT element rather than only the app bar. A separate pair because the app ring and the
   *  element mark have different surfaces and different lifetimes. */
  readonly spaceActivity?: { begin(space: string, targetId: string): void; end(space: string, targetId: string): void }
  /** **THE NON-MEASURING TURN, INSIDE THE MUTATION'S BATCH** (`D-487`): module-action installation writes authored handlers
   *  on the minted nodes and never measures the DOM, so it belongs with the mutation's one render. It is called before
   *  `endBatch`; a stub may omit it. */
  readonly afterMutation?: (info: RenderAfterApplyInfo) => void
  /** **THE MEASURING TURN, AFTER THE BATCH'S RENDER** (`D-487`): the pane/tabs re-drive reads live boxes, so it runs once the
   *  DOM the mutation and action install wrote is in place. Told WHAT the apply minted. */
  readonly afterApply?: (info: RenderAfterApplyInfo) => void
  readonly log?: (line: string, detail?: unknown) => void
}

export interface RenderPipeline {
  forModule(module: string): RenderSurface
  withdrawModule(module: string): readonly string[]
  renderedIds(module: string): readonly string[]
  /** **A `ctx.graph` CONTRIBUTION UNDER AN OWNED PARENT IS AN INTENT** (`D-483`): merge the contributed nodes into the
   *  space's authored forest and emit the same intent the `author` verb emits. `false` means the contribution is not
   *  under a space this module owns, so the static composition path records it as before. */
  authorContribution(module: string, parentId: string, nodes: readonly RenderForestNode[]): boolean
}

interface SpaceState {
  readonly space: string
  readonly owner: string
  readonly targetId: string
  forest: readonly RenderForestNode[]
  revision: number
  appliedRevision: number
  appliedRoots: readonly string[]
}

const REFUSE = (reason: RefusalName, subject: string, message: string): RenderAnswer =>
  ({ status: 'refused', reason, subject, message })

const authoredIdOf = (node: unknown): string | null => {
  if (node === null || typeof node !== 'object') return null
  const held = node as { readonly css?: { readonly id?: unknown }; readonly props?: Readonly<Record<string, unknown>> }
  const cssId = held.css?.id
  if (typeof cssId === 'string' && cssId !== '') return cssId
  const propsId = held.props?.['id']
  return typeof propsId === 'string' && propsId !== '' ? propsId : null
}

const childrenOf = (node: unknown): readonly RenderForestNode[] => {
  const held = (node as { readonly children?: unknown } | null | undefined)?.children
  return Array.isArray(held) ? (held as readonly RenderForestNode[]) : []
}

/** Every authored id in a forest, top-level and descendants, in document order. */
const forestIds = (forest: readonly RenderForestNode[]): string[] => {
  const ids: string[] = []
  const walk = (nodes: readonly RenderForestNode[]): void => {
    for (const node of nodes) {
      const id = authoredIdOf(node)
      if (id !== null) ids.push(id)
      walk(childrenOf(node))
    }
  }
  walk(forest)
  return ids
}

const rootsOf = (forest: readonly RenderForestNode[]): string[] =>
  forest.map(authoredIdOf).filter((id): id is string => id !== null)

const checkForest = (forest: unknown): { readonly ids: readonly string[] } | { readonly answer: RenderAnswer } => {
  if (!Array.isArray(forest)) return { answer: REFUSE('render-node-unaddressable', 'forest', 'the forest is not an array of authored nodes') }
  for (let index = 0; index < forest.length; index += 1) {
    const node = forest[index] as unknown
    if (node === null || typeof node !== 'object' || Array.isArray(node)) {
      return { answer: REFUSE('render-node-unaddressable', `forest[${index}]`, 'a top-level forest node must be an authored node object') }
    }
    if (authoredIdOf(node) === null) {
      return { answer: REFUSE('render-node-unaddressable', `forest[${index}]`, 'a top-level forest node must carry its own css.id or props.id') }
    }
  }
  const seen = new Set<string>()
  for (const id of forestIds(forest)) {
    if (seen.has(id)) return { answer: REFUSE('render-node-unaddressable', id, `the forest names '${id}' twice`) }
    seen.add(id)
  }
  return { ids: [...seen] }
}

/** The flat `NodeBaseData` list `layer-apply` mints; children are moved into place after the mint. */
const flatNodes = (forest: readonly RenderForestNode[]): Record<string, unknown>[] => {
  const out: Record<string, unknown>[] = []
  const walk = (nodes: readonly RenderForestNode[]): void => {
    for (const node of nodes) {
      const { children, component, ...rest } = node as Record<string, unknown>
      void component // a component binding is the separate `component-bind` op (0.7.0), never NodeBaseData
      void children
      out.push(rest)
      walk(childrenOf(node))
    }
  }
  walk(forest)
  return out
}

/** The authored id → legacy component binding map the `component-bind` ops consume. */
const componentBindingsOf = (forest: readonly RenderForestNode[]): Map<string, unknown> => {
  const out = new Map<string, unknown>()
  const walk = (nodes: readonly RenderForestNode[]): void => {
    for (const node of nodes) {
      const id = authoredIdOf(node)
      const component = (node as { readonly component?: unknown }).component
      if (id !== null && component !== undefined) out.set(id, component)
      walk(childrenOf(node))
    }
  }
  walk(forest)
  return out
}

/** A stable layer id per space and revision; a new application mints a new layer rather than reusing an old one. */
const layerIdOf = (space: string, revision: number): string => `render:${space}:${revision}`

export function createRenderPipeline(options: RenderPipelineOptions): RenderPipeline {
  const log = options.log ?? ((): void => undefined)
  const spaces = new Map<string, SpaceState>()
  /** **THE RUNTIME PAGES THIS MODULE'S OPEN MINTS** (`D-503`): the shell is the foundation's, so `withdrawModule` takes it
   *  back too — a page with no row is not a stage the seat can show. */
  const mintedPages = new Map<string, Set<string>>()
  const interceptors = new Map<string, Array<{ readonly module: string; readonly fn: RenderInterceptor }>>()
  const owned = new Map<string, Set<string>>()
  const subscribed = new Set<string>()
  const pending = new Set<string>()
  let scheduled = false

  const ownedOf = (module: string): Set<string> => owned.get(module) ?? new Set<string>()

  const requireClosure = (module: string): Set<string> => {
    const seen = new Set<string>()
    const queue = [module]
    while (queue.length > 0) {
      const at = queue.shift() as string
      for (const dep of options.requires(at)) {
        if (seen.has(dep)) continue
        seen.add(dep)
        queue.push(dep)
      }
    }
    return seen
  }

  const ownerOf = (space: string): string | null => options.ownership.spaceOwner(space)

  const ensureSubscription = (module: string): void => {
    if (subscribed.has(module)) return
    subscribed.add(module)
    try {
      options.subscribe(`module:${module}.render`, (event) => {
        const data = event.data as { readonly space?: unknown; readonly revision?: unknown } | null | undefined
        const space = typeof data?.space === 'string' ? data.space : ''
        if (space === '') return
        const state = spaces.get(space)
        if (state === undefined || state.owner !== module) return
        if (typeof data?.revision === 'number') state.revision = Math.max(state.revision, data.revision)
        schedule(space)
      })
    } catch (error) {
      log('render-subscribe-threw', { module, message: error instanceof Error ? error.message : String(error) })
    }
  }

  const schedule = (space: string): void => {
    pending.add(space)
    if (scheduled) return
    scheduled = true
    queueMicrotask(() => {
      scheduled = false
      const work = [...pending]
      pending.clear()
      for (const at of work) apply(at)
    })
  }

  const apply = (space: string): void => {
    const state = spaces.get(space)
    if (state === undefined) return
    if (state.appliedRevision === state.revision) return
    const activity = options.activity
    const spaceActivity = options.spaceActivity
    activity?.begin()
    spaceActivity?.begin(space, state.targetId)
    try {
      let forest = state.forest
      for (const interceptor of interceptors.get(space) ?? []) {
        try {
          forest = interceptor.fn(forest, { space, owner: state.owner, revision: state.revision })
        } catch (error) {
          log('render-interceptor-threw', { space, module: interceptor.module, message: error instanceof Error ? error.message : String(error) })
        }
      }
      const checked = checkForest(forest)
      if ('answer' in checked) {
        log('render-refused', { space, reason: checked.answer.reason, subject: checked.answer.subject })
        return
      }
      // **ONE RENDER FOR THE WHOLE MUTATION** (`D-487`): the destroy/mint/move/component-bind sequence is one batch, so a
      // stage switch costs ONE render instead of one per command. The batch ends BEFORE the after-apply turn, because that
      // turn's drives MEASURE the DOM (`driveMenuWrap`, `drivePaneTitleFit`) and a deferred render would have it measuring
      // the previous frame.
      const revision = state.revision
      let mintedIds: readonly string[] = []
      options.runtime.beginBatch?.()
      try {
      // TAKE THE PREVIOUS ROOTS BACK FIRST: a reused authored id must not collide with the new mint.
      for (const root of state.appliedRoots) {
        try {
          options.runtime.applyCommand({ kind: 'destroy', node: root })
        } catch (error) {
          log('render-destroy-threw', { space, root, message: error instanceof Error ? error.message : String(error) })
        }
      }
      const layer = layerIdOf(space, revision)
      const minted = options.runtime.applyCommand({
        kind: 'layer-apply',
        target: state.targetId,
        layerId: layer,
        sourceName: 'render-pipeline',
        decls: [],
        mutation: [],
        nodes: flatNodes(forest),
      })
      const status = typeof minted?.status === 'string' ? minted.status : 'no-answer'
      if (status !== 'applied') {
        log('render-refused', { space, reason: 'render-node-unaddressable', subject: layer, status })
        try {
          options.emit(state.owner, 'render-refused', { space, reason: 'render-node-unaddressable', subject: layer, status })
        } catch {
          // a refusal delivery cannot fail the apply
        }
        return
      }
      mintedIds = Array.isArray(minted?.minted) ? (minted.minted as readonly string[]) : []
      // **THE COMPONENT BINDINGS JOIN THE MINTED NODES** (`D-484`; upstream 0.7.0's `component-bind`): the op plans the same
      // translate-shaped binding set on the live node as one removable node-local layer. `layer-apply` rejects seed anchors
      // and `NodeBaseData` has no `component`, so this is the one path that carries provider/consumer bindings incrementally.
      for (const [authoredId, component] of componentBindingsOf(forest)) {
        try {
          const bound = options.runtime.applyCommand({
            kind: 'component-bind',
            node: authoredId,
            layerId: `${layer}:component:${authoredId}`,
            sourceName: 'render-pipeline',
            component,
          })
          const boundStatus = typeof bound?.status === 'string' ? bound.status : 'no-answer'
          if (boundStatus !== 'applied') {
            log('render-component-refused', { space, node: authoredId, status: boundStatus })
          }
        } catch (error) {
          log('render-component-refused', { space, node: authoredId, message: error instanceof Error ? error.message : String(error) })
        }
      }
      // The mint is flat; move every non-root under its authored parent.
      const moveChildren = (nodes: readonly RenderForestNode[]): void => {
        for (const node of nodes) {
          const parentId = authoredIdOf(node)
          if (parentId === null) continue
          for (const child of childrenOf(node)) {
            const childId = authoredIdOf(child)
            if (childId === null) continue
            options.runtime.applyCommand({ kind: 'move', node: childId, to: { parent: parentId } })
          }
          moveChildren(childrenOf(node))
        }
      }
      moveChildren(forest)
      try {
        options.afterMutation?.({ space, targetId: state.targetId, minted: mintedIds })
      } catch (error) {
        log('render-after-mutation-threw', { space, message: error instanceof Error ? error.message : String(error) })
      }
    } finally {
      options.runtime.endBatch?.()
    }
    const roots = rootsOf(forest)
    state.forest = forest
    state.appliedRevision = revision
    state.appliedRoots = roots
    const all = ownedOf(state.owner)
    for (const id of checked.ids) all.add(id)
    owned.set(state.owner, all)
    try {
      options.afterApply?.({ space, targetId: state.targetId, minted: mintedIds })
    } catch (error) {
      log('render-after-apply-threw', { space, message: error instanceof Error ? error.message : String(error) })
    }
    options.rendered?.(space, state.owner, state.targetId, revision)
    try {
      options.mirror?.(state.targetId, forest)
    } catch (error) {
      log('render-mirror-threw', { space, message: error instanceof Error ? error.message : String(error) })
    }
    } finally {
      spaceActivity?.end(space, state.targetId)
      activity?.end()
    }
  }

  const rememberIntent = (module: string, space: string, targetId: string, forest: readonly RenderForestNode[]): RenderAnswer => {
    const checked = checkForest(forest)
    if ('answer' in checked) {
      log('render-refused', { module, space, reason: checked.answer.reason, subject: checked.answer.subject })
      return checked.answer
    }
    const prior = spaces.get(space)
    const revision = prior === undefined ? 1 : prior.revision + 1
    spaces.set(space, {
      space,
      owner: module,
      targetId,
      forest,
      revision,
      appliedRevision: prior?.appliedRevision ?? 0,
      appliedRoots: prior?.appliedRoots ?? [],
    })
    try {
      options.emit(module, 'render', { space, nodeId: targetId, revision, forest })
    } catch (error) {
      log('render-emit-threw', { module, space, message: error instanceof Error ? error.message : String(error) })
    }
    schedule(space)
    return { status: 'accepted', revision, added: checked.ids }
  }

  const targetFor = (module: string, space: string, targetId: string): RenderTarget => ({
    render: (forest) => targetFor(module, space, targetId).author(forest),
    author: (forest) => rememberIntent(module, space, targetId, forest),
  })

  const surfaceFor = (module: string): RenderSurface => {
    ensureSubscription(module)
    return {
      pane: (paneId) => ({
        render: (forest) => surfaceFor(module).pane(paneId).author(forest),
        author: (forest) => {
          const body = options.ownership.paneBody(module, paneId)
          if (body === null) {
            const reason: RefusalName = options.ownership.paneExists(paneId) ? 'render-foreign' : 'render-target-unknown'
            return REFUSE(reason, paneId, reason === 'render-foreign' ? `pane '${paneId}' is not this module's to render` : `no module declares pane '${paneId}'`)
          }
          return rememberIntent(module, `pane:${paneId}`, body, forest)
        },
      }),
      stage: (pageId?: string) => ({
        render: (forest) => surfaceFor(module).stage(pageId).author(forest),
        author: (forest) => {
          const page = options.ownership.stagePage(module, pageId)
          if (page === null) {
            return REFUSE('render-target-unknown', pageId ?? 'stage', pageId === undefined
              ? 'the module holds no composed stage page'
              : `no runtime row of this module targets '${pageId}'`)
          }
          // **A RUNTIME PAGE IS MINTED HERE** (`D-503`): the module's row owns the target, but the page node is the
          // foundation's shell. The mint is one authored node under the stage, and only when the page does not stand.
          if (options.runtime.liveNodeHandle(page) === null) {
            const anchor = options.ownership.stageAnchor?.(module) ?? null
            const shell = options.ownership.mintPage?.(module, page) ?? null
            if (anchor === null || shell === null) {
              return REFUSE('render-target-unknown', page, `no runtime page shell stands for '${page}'`)
            }
            const minted = options.runtime.applyCommand({
              kind: 'layer-apply',
              target: anchor,
              layerId: `stage-page:${page}`,
              sourceName: 'render-pipeline',
              decls: [],
              mutation: [],
              nodes: [shell],
            })
            const status = typeof minted?.status === 'string' ? minted.status : 'no-answer'
            if (status !== 'applied') {
              return REFUSE('render-node-unaddressable', page, `the runtime page shell was refused (${status})`)
            }
            const held = mintedPages.get(module) ?? new Set<string>()
            held.add(page)
            mintedPages.set(module, held)
          }
          return rememberIntent(module, pageId === undefined ? 'stage' : `stage:${page}`, page, forest)
        },
      }),
      mount: (parentId, forest) => {
        if (!(options.ownership.ownsNode(module, parentId) || ownedOf(module).has(parentId))) {
          return REFUSE(options.runtime.liveNodeHandle(parentId) === null ? 'render-target-unknown' : 'render-foreign', parentId, `'${parentId}' is not this module's to mount under`)
        }
        return rememberIntent(module, `mount:${parentId}`, parentId, forest)
      },
      withdraw: (ids) => {
        const all = ownedOf(module)
        const foreign = ids.find((id) => !all.has(id))
        if (foreign !== undefined) return REFUSE('render-foreign', foreign, `'${foreign}' is not an id this module rendered`)
        options.runtime.beginBatch?.()
        try {
          for (const id of ids) {
            try {
              options.runtime.applyCommand({ kind: 'destroy', node: id })
            } catch (error) {
              log('render-destroy-threw', { module, id, message: error instanceof Error ? error.message : String(error) })
            }
            all.delete(id)
          }
          owned.set(module, all)
        } finally {
          options.runtime.endBatch?.()
        }
        try {
          options.afterApply?.({ space: 'withdraw', targetId: '', minted: [] })
        } catch {
          // the caller's after-apply is its own
        }
        return { status: 'rendered', removed: [...ids] }
      },
      intercept: (space, fn) => {
        const owner = ownerOf(space)
        if (owner === null) return REFUSE('render-target-unknown', space, `no owner stands for space '${space}'`)
        if (owner === module) return REFUSE('render-foreign', space, 'a module does not intercept its own space')
        if (!requireClosure(module).has(owner)) {
          return REFUSE('render-foreign', space, `interception of '${space}' requires '${owner}'`)
        }
        if (typeof fn !== 'function') return REFUSE('render-node-unaddressable', space, 'an interceptor must be a function')
        const held = interceptors.get(space) ?? []
        if (!held.some((entry) => entry.module === module && entry.fn === fn)) held.push({ module, fn })
        interceptors.set(space, held)
        return { status: 'accepted', subject: space }
      },
    }
  }

  const mergeInto = (forest: readonly RenderForestNode[], nodes: readonly RenderForestNode[]): readonly RenderForestNode[] => {
    const byId = new Map<string, RenderForestNode>()
    for (const node of forest) {
      const id = authoredIdOf(node)
      if (id !== null) byId.set(id, node)
    }
    for (const node of nodes) {
      const id = authoredIdOf(node)
      if (id !== null) byId.set(id, node)
      else byId.set(String(byId.size), node)
    }
    return [...byId.values()]
  }

  return {
    forModule: surfaceFor,
    renderedIds: (module) => [...ownedOf(module)],
    authorContribution: (module, parentId, nodes) => {
      const space = options.ownership.spaceForParent(module, parentId)
      if (space === null) return false
      const current = spaces.get(space)?.forest ?? []
      const merged = mergeInto(current, nodes)
      const target = spaces.get(space)?.targetId ?? parentId
      rememberIntent(module, space, target, merged)
      return true
    },
    withdrawModule: (module) => {
      const removed: string[] = []
      options.runtime.beginBatch?.()
      try {
        for (const [space, state] of [...spaces.entries()]) {
          if (state.owner !== module) continue
          for (const root of state.appliedRoots) {
            try {
              options.runtime.applyCommand({ kind: 'destroy', node: root })
              removed.push(root)
            } catch {
              // the state is dropped regardless; a destroy that cannot resolve leaves nothing this pipeline owns
            }
          }
          spaces.delete(space)
          interceptors.delete(space)
        }
        for (const page of [...(mintedPages.get(module) ?? [])]) {
          try {
            options.runtime.applyCommand({ kind: 'destroy', node: page })
            removed.push(page)
          } catch {
            // a page the runtime already took is not a second failure
          }
        }
        mintedPages.delete(module)
      } finally {
        options.runtime.endBatch?.()
      }
      for (const [space, held] of [...interceptors.entries()]) {
        const kept = held.filter((entry) => entry.module !== module)
        if (kept.length === 0) interceptors.delete(space)
        else interceptors.set(space, kept)
      }
      owned.delete(module)
      try {
        options.afterApply?.({ space: 'withdraw', targetId: '', minted: [] })
      } catch {
        // the caller's after-apply is its own; the withdrawal is complete
      }
      return removed
    },
  }
}
