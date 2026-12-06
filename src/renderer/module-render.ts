// src/renderer/module-render.ts — **THE RUNTIME FOREST SURFACE** (`D-464`): a module replaces its own pane body or stage
// page with an authored forest, or mounts/withdraws nodes it owns. The host owns the merge because the engine's
// `children`/placement block is deliberate: every render composes through `Runtime.replace`, which prunes the previous
// forest and merges the next into ONE document load. Nothing here mints DOM, mutates children directly, or lets a module
// address another module's nodes.
//
// **A RENDER IS A VALUE, NEVER A THROW** (`D-105`'s rule, one grain over): a foreign or absent target, an unaddressable
// forest, and a render that throws are `RenderAnswer`s naming their subject. The last successful render's tracking is only
// replaced after `Runtime.replace` answered.
import type {
  GraphContribution,
  RefusalName,
  RenderAnswer,
  RenderForestNode,
  RenderSurface,
  RenderTarget,
} from '../shared/module-contract.js'

/** The one runtime member this host needs (`Runtime.replace`); a stub is a lawful fixture and never a second engine. */
export interface RenderHostRuntime {
  replace(
    ids: readonly string[],
    contributions: readonly GraphContribution[],
  ): { readonly added: readonly string[]; readonly removed: readonly string[]; readonly skipped: readonly string[]; readonly changed: boolean }
  /** The live-node read, used only to refuse a forest id that already stands (an authored node or another render's). */
  liveNodeHandle(nodeId: string): unknown | null
}

/** **WHAT THE CALLER OWNS** (`C-6`, `D-384`): its declared pane bodies and the stage page its template shows. The host is
 *  handed these as reads so the renderer's own census is the ONE owner map; the host keeps only the ids IT added. */
export interface RenderOwnership {
  /** The caller's own pane body, or `null` when it does not declare that pane. */
  paneBody(module: string, paneId: string): string | null
  /** Whether ANY module declares the pane, which distinguishes a foreign pane from an unknown one. */
  paneExists(paneId: string): boolean
  /** The stage page the caller's own template shows, or `null` when it holds none. */
  stagePage(module: string): string | null
  /** An authored node the caller owns outside its render tracking (a pane body or its stage page). */
  ownsNode(module: string, nodeId: string): boolean
}

export interface RenderHostOptions {
  readonly runtime: RenderHostRuntime
  readonly ownership: RenderOwnership
  /** Re-install the modules' actions and re-drive the paints after a document load; a throw here is contained and named. */
  readonly afterCompose?: () => void
  readonly log: (line: string, detail?: unknown) => void
}

export interface ModuleRenderHost {
  /** The surface one module's client ctx exposes (`ClientHalfCtx.render`). */
  forModule(module: string): RenderSurface
  /** Every id this module currently has rendered, nested ones included. */
  renderedIds(module: string): readonly string[]
  /** Take back everything the module rendered (deactivate, source change); answers what left the document. */
  withdrawModule(module: string): readonly string[]
}

/** **THE ABSENT SURFACE** (`D-129`'s rule): a realm with no host still answers the member and refuses every verb by name. */
export function unavailableRenderSurface(): RenderSurface {
  const refuse = (verb: string): RenderAnswer => ({
    status: 'refused',
    reason: 'render-unavailable',
    subject: verb,
    message: 'this realm has no runtime render host; the module client half is not hosted here',
  })
  const target = (verb: string): RenderTarget => ({
    render: () => refuse(verb),
    author: () => refuse(verb),
  })
  return {
    pane: (paneId) => target(`pane:${paneId}`),
    stage: () => target('stage'),
    mount: () => refuse('mount'),
    withdraw: () => refuse('withdraw'),
    intercept: () => refuse('intercept'),
  }
}

const REFUSE = (reason: RefusalName, subject: string, message: string): RenderAnswer =>
  ({ status: 'refused', reason, subject, message })

const nodeIdOf = (node: unknown): string | null => {
  if (node === null || typeof node !== 'object') return null
  const held = node as { readonly css?: { readonly id?: unknown }; readonly props?: Readonly<Record<string, unknown>> }
  const cssId = held.css?.id
  if (typeof cssId === 'string' && cssId !== '') return cssId
  const propsId = held.props?.['id']
  return typeof propsId === 'string' && propsId !== '' ? propsId : null
}

/** Every authored id in a forest, top-level ones and descendants, in document order. */
const forestIds = (forest: readonly RenderForestNode[]): string[] => {
  const ids: string[] = []
  const walk = (nodes: readonly unknown[]): void => {
    for (const node of nodes) {
      const id = nodeIdOf(node)
      if (id !== null) ids.push(id)
      const children = (node as { readonly children?: unknown }).children
      if (Array.isArray(children)) walk(children)
    }
  }
  walk(forest)
  return ids
}

/** A forest is addressable only when every TOP-LEVEL node carries its own id and no id repeats (`AN-6`'s rule, hardened:
 *  a replacement is tracked and withdrawn by id, so an id-less top-level node could never be taken back). */
const checkForest = (forest: unknown): { readonly ids: readonly string[] } | { readonly answer: RenderAnswer } => {
  if (!Array.isArray(forest)) {
    return { answer: REFUSE('render-node-unaddressable', 'forest', `the forest is ${forest === null ? 'null' : typeof forest}, not an array of authored nodes`) }
  }
  for (let index = 0; index < forest.length; index += 1) {
    const node = forest[index] as unknown
    if (node === null || typeof node !== 'object' || Array.isArray(node)) {
      return { answer: REFUSE('render-node-unaddressable', `forest[${index}]`, 'a top-level forest node must be an authored node object') }
    }
    if (nodeIdOf(node) === null) {
      return { answer: REFUSE('render-node-unaddressable', `forest[${index}]`, 'a top-level forest node must carry its own css.id or props.id; an id-less node cannot be replaced or withdrawn') }
    }
  }
  const ids = forestIds(forest)
  const seen = new Set<string>()
  for (const id of ids) {
    if (seen.has(id)) return { answer: REFUSE('render-node-unaddressable', id, `the forest names '${id}' twice; ids are the render's address`) }
    seen.add(id)
  }
  return { ids }
}

export function createModuleRenderHost(options: RenderHostOptions): ModuleRenderHost {
  /** Per module and per target (`pane:<id>`, `stage`, `mount:<parent>`), the ids the last render added. */
  const targets = new Map<string, Map<string, readonly string[]>>()
  /** Every id the module has rendered, nested ones included; the only set a mount/withdraw ownership check trusts. */
  const owned = new Map<string, Set<string>>()

  const ownedOf = (module: string): Set<string> => owned.get(module) ?? new Set<string>()

  const remember = (module: string, key: string, ids: readonly string[]): void => {
    const held = targets.get(module) ?? new Map<string, readonly string[]>()
    held.set(key, ids)
    targets.set(module, held)
    const all = owned.get(module) ?? new Set<string>()
    for (const id of ids) all.add(id)
    owned.set(module, all)
  }

  const forget = (module: string, ids: readonly string[]): void => {
    const all = owned.get(module)
    if (all !== undefined) for (const id of ids) all.delete(id)
    const held = targets.get(module)
    if (held === undefined) return
    for (const [key, standing] of held) {
      const kept = standing.filter((id) => !ids.includes(id))
      if (kept.length === 0) held.delete(key)
      else held.set(key, kept)
    }
  }

  /** **A RENDER'S THROW IS CONTAINED AND NAMED** (`A-6`): the previous tracking stands, and the caller reads a value. */
  const contain = (module: string, target: string, work: () => RenderAnswer): RenderAnswer => {
    try {
      return work()
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      options.log('render-threw', { module, target, message })
      return { status: 'contained', reason: 'render-threw', subject: target, message }
    }
  }

  const afterCompose = (module: string): void => {
    try {
      options.afterCompose?.()
    } catch (error) {
      options.log('render-after-compose-threw', { module, message: error instanceof Error ? error.message : String(error) })
    }
  }

  const replaceTarget = (
    module: string,
    key: string,
    parent: string,
    forest: readonly RenderForestNode[],
  ): RenderAnswer => contain(module, key, () => {
    const checked = checkForest(forest)
    if ('answer' in checked) {
      options.log('render-refused', { module, target: key, reason: checked.answer.reason, subject: checked.answer.subject })
      return checked.answer
    }
    const previous = targets.get(module)?.get(key) ?? []
    const previousSet = new Set(previous)
    for (const id of checked.ids) {
      if (previousSet.has(id)) continue
      if (options.runtime.liveNodeHandle(id) !== null) {
        const answer = REFUSE('render-node-unaddressable', id, `'${id}' already stands in the graph and is not this target's previous render; a render may reuse only ids it rendered`)
        options.log('render-refused', { module, target: key, reason: answer.reason, subject: id })
        return answer
      }
    }
    const answer = options.runtime.replace(previous, [{ parent, nodes: forest }])
    if (answer.skipped.includes(parent)) {
      const refused = REFUSE('render-target-unknown', parent, `the parent '${parent}' does not stand in the authored document`)
      options.log('render-refused', { module, target: key, reason: refused.reason, subject: parent })
      return refused
    }
    forget(module, previous.filter((id) => !checked.ids.includes(id)))
    remember(module, key, checked.ids)
    afterCompose(module)
    return {
      status: 'rendered',
      added: checked.ids,
      removed: previous.filter((id) => !checked.ids.includes(id)),
    }
  })

  const surfaceFor = (module: string): RenderSurface => {
    const pane = (paneId: string): RenderTarget => ({
      render: (forest) => pane(paneId).author(forest),
      author: (forest) => contain(module, `pane:${paneId}`, () => {
        const body = options.ownership.paneBody(module, paneId)
        if (body === null) {
          const reason: RefusalName = options.ownership.paneExists(paneId) ? 'render-foreign' : 'render-target-unknown'
          const answer = REFUSE(reason, paneId, reason === 'render-foreign'
            ? `pane '${paneId}' is not this module's to render`
            : `no module declares pane '${paneId}'`)
          options.log('render-refused', { module, target: `pane:${paneId}`, reason })
          return answer
        }
        if (options.runtime.liveNodeHandle(body) === null) {
          return REFUSE('render-target-unknown', body, `the pane body '${body}' does not stand in the graph`)
        }
        return replaceTarget(module, `pane:${paneId}`, body, forest)
      }),
    })
    const stage = (): RenderTarget => ({
      render: (forest) => stage().author(forest),
      author: (forest) => contain(module, 'stage', () => {
        const page = options.ownership.stagePage(module)
        if (page === null) {
          options.log('render-refused', { module, target: 'stage', reason: 'render-target-unknown' })
          return REFUSE('render-target-unknown', 'stage', 'the module holds no composed stage page; a template whose stage action answers a page id is required')
        }
        if (options.runtime.liveNodeHandle(page) === null) {
          return REFUSE('render-target-unknown', page, `the stage page '${page}' does not stand in the graph`)
        }
        return replaceTarget(module, 'stage', page, forest)
      }),
    })
    return {
      pane,
      stage,
      mount: (parentId, forest) => contain(module, `mount:${parentId}`, () => {
        if (options.ownership.ownsNode(module, parentId) || ownedOf(module).has(parentId)) {
          return replaceTarget(module, `mount:${parentId}`, parentId, forest)
        }
        const reason: RefusalName = options.runtime.liveNodeHandle(parentId) === null ? 'render-target-unknown' : 'render-foreign'
        const answer = REFUSE(reason, parentId, reason === 'render-foreign'
          ? `'${parentId}' is not this module's to mount under`
          : `no node '${parentId}' stands to mount under`)
        options.log('render-refused', { module, target: `mount:${parentId}`, reason })
        return answer
      }),
      intercept: () => REFUSE('render-unavailable', 'intercept', 'the compatibility render host does not intercept; the render pipeline does'),
      withdraw: (ids) => contain(module, 'withdraw', () => {
        if (!Array.isArray(ids) || ids.length === 0) return { status: 'rendered', removed: [] }
        const all = ownedOf(module)
        const foreign = ids.find((id) => typeof id !== 'string' || !all.has(id))
        if (foreign !== undefined) {
          const answer = REFUSE('render-foreign', String(foreign), `'${String(foreign)}' is not an id this module rendered`)
          options.log('render-refused', { module, target: 'withdraw', reason: answer.reason, subject: answer.subject })
          return answer
        }
        const answer = options.runtime.replace(ids, [])
        forget(module, ids)
        afterCompose(module)
        return { status: 'rendered', removed: answer.removed }
      }),
    }
  }

  return {
    forModule: surfaceFor,
    renderedIds: (module) => [...ownedOf(module)],
    withdrawModule: (module) => {
      const ids = [...ownedOf(module)]
      if (ids.length === 0) return []
      try {
        const answer = options.runtime.replace(ids, [])
        owned.delete(module)
        targets.delete(module)
        afterCompose(module)
        return answer.removed
      } catch (error) {
        options.log('render-withdraw-threw', { module, message: error instanceof Error ? error.message : String(error) })
        return []
      }
    },
  }
}
