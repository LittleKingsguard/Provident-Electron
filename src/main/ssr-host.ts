// src/main/ssr-host.ts — **THE MAIN-SIDE SSR HOST** (`D-454`): a headless provident-ssr `Runtime` under the DOM shim, so a
// module's MAIN half can resolve a live node handle when the app's main host has no DOM. This is the same construction the
// battery host uses (`src/main/battery-host.ts`), lifted to the app composition for parity with the Node webhost arm.
//
// **IT IS NOT THE RENDERER'S GRAPH.** The renderer owns the app's authored envelope and its composed contributions; this
// host is a SEPARATE, root-only SSR runtime with its own document. A descriptor naming a node that exists in this host
// resolves; a renderer pane/stage descriptor does not magically cross processes. The value is parity: a module written for
// the Node SSR host can call `ctx.node` from its main half and get the same `tree`/`clientAPI` shape, instead of a member
// that is present but always `null`.
import { installShim, mountEl } from '../shared/dom-shim.js'
import { Runtime } from '../renderer/runtime.js'
import type { LiveNodeHandle, RenderNodeDescriptor } from '../shared/module-contract.js'

/** A root-only envelope: the same bare `template.root` the battery host boots, with no app content. */
function rootOnlyEnvelope(): unknown {
  return {
    template: { root: { type: 'app', props: { id: 'provident-ssr-root' } } },
    content: [],
    clientConfig: { runInstantiation: true, runRendering: true },
  }
}

export interface SsrHost {
  /** The live runtime this host owns. A host consumer may load its own envelope when it needs a different document. */
  readonly runtime: Runtime
  /** **WHEN ASKED, RENDER THE SAME GRAPH DOCUMENT** (`D-460`): a host consumer can load the composed document into the
   *  digital-twin runtime; the answer is the runtime's own census. */
  render(envelope: unknown): ReturnType<Runtime['loadEnvelope']>
  /** **THE MIRROR'S APPLY** (`D-461`): the twin is not the displayed render, so this internal apply bypasses the displayed
   *  handle's guard and drives the twin's own `applyCommand`. */
  apply(nodeId: string, mutations: unknown): unknown
  /** Resolve a pane/stage descriptor to the live handle, or `null` when the descriptor is foreign or the node is absent. */
  nodeFor(module: string, descriptor: RenderNodeDescriptor): LiveNodeHandle | null
  /** **THE RENDER FOREST'S TWIN** (`D-483`): apply the foundation's final forest under the same authored target id, minting
   *  the target in this root-only document when it does not stand. This is the mirror a main-half reader resolves through
   *  `ctx.node`, never a second displayed root. */
  mirrorForest(nodeId: string, forest: unknown): readonly string[]
}

export interface SsrHostOptions {
  /** The document to boot; absent is the root-only envelope. */
  readonly envelope?: unknown
  readonly maxJournalLength?: number
}

/** **THE ONE MAIN-SIDE SSR CONSTRUCTION**: install the shim, build the runtime, boot it. The app composition owns the
 *  instance; a module never constructs one (the host is the embedding's, `D-434`'s one-store rule read at the render host). */
export function createSsrHost(options: SsrHostOptions = {}): SsrHost {
  installShim()
  const runtime = new Runtime({
    mount: mountEl() as never,
    envelope: (options.envelope ?? rootOnlyEnvelope()) as never,
    displayed: false,
    ...(options.maxJournalLength === undefined ? {} : { maxJournalLength: options.maxJournalLength }),
  })
  runtime.bootstrap()
  const mirroredRoots = new Map<string, readonly string[]>()
  let layerSeq = 0
  const authoredIdOf = (node: unknown): string | null => {
    if (node === null || typeof node !== 'object') return null
    const held = node as { readonly css?: { readonly id?: unknown }; readonly props?: Readonly<Record<string, unknown>> }
    const cssId = held.css?.id
    if (typeof cssId === 'string' && cssId !== '') return cssId
    const propsId = held.props?.['id']
    return typeof propsId === 'string' && propsId !== '' ? propsId : null
  }
  const childrenOf = (node: unknown): readonly unknown[] => {
    const held = (node as { readonly children?: unknown } | null | undefined)?.children
    return Array.isArray(held) ? held : []
  }
  const flatNodes = (nodes: readonly unknown[]): Record<string, unknown>[] => {
    const out: Record<string, unknown>[] = []
    const walk = (list: readonly unknown[]): void => {
      for (const node of list) {
        const { children, component, ...rest } = node as Record<string, unknown>
        void children
        void component
        out.push(rest)
        walk(childrenOf(node))
      }
    }
    walk(nodes)
    return out
  }
  const componentBindingsOf = (nodes: readonly unknown[]): Map<string, unknown> => {
    const out = new Map<string, unknown>()
    const walk = (list: readonly unknown[]): void => {
      for (const node of list) {
        const id = authoredIdOf(node)
        const component = (node as { readonly component?: unknown }).component
        if (id !== null && component !== undefined) out.set(id, component)
        walk(childrenOf(node))
      }
    }
    walk(nodes)
    return out
  }
  const applyForest = (targetId: string, forest: readonly unknown[]): readonly string[] => {
    const target = runtime.liveNodeHandle(targetId) === null
      ? runtime.applyCommand({
          kind: 'layer-apply', target: 'provident-ssr-root', layerId: `mirror-target:${targetId}`,
          sourceName: 'render-mirror', decls: [], mutation: [],
          nodes: [{ type: 'div', css: { id: targetId } }],
        } as never)
      : null
    void target
    for (const root of mirroredRoots.get(targetId) ?? []) {
      try { runtime.applyCommand({ kind: 'destroy', node: root } as never) } catch { /* the mirror is best-effort */ }
    }
    const minted = runtime.applyCommand({
      kind: 'layer-apply', target: targetId, layerId: `mirror:${targetId}:${(layerSeq += 1)}`,
      sourceName: 'render-mirror', decls: [], mutation: [], nodes: flatNodes(forest),
    } as never)
    const status = minted?.status
    if (status !== 'applied') return []
    for (const [authoredId, component] of componentBindingsOf(forest)) {
      try {
        runtime.applyCommand({
          kind: 'component-bind',
          node: authoredId,
          layerId: `mirror:${targetId}:${layerSeq}:component:${authoredId}`,
          sourceName: 'render-mirror',
          component,
        } as never)
      } catch {
        // the twin is best-effort; the displayed render already carries the binding
      }
    }
    const move = (list: readonly unknown[]): void => {
      for (const node of list) {
        const parent = authoredIdOf(node)
        if (parent === null) continue
        for (const child of childrenOf(node)) {
          const childId = authoredIdOf(child)
          if (childId === null) continue
          try { runtime.applyCommand({ kind: 'move', node: childId, to: { parent } } as never) } catch { /* best-effort */ }
        }
        move(childrenOf(node))
      }
    }
    move(forest)
    const roots = forest.map(authoredIdOf).filter((id): id is string => id !== null)
    mirroredRoots.set(targetId, roots)
    return roots
  }
  return {
    runtime,
    render: (envelope) => runtime.loadEnvelope(envelope as never),
    apply: (nodeId, mutations) => runtime.applyCommand({
      kind: 'state-slice', node: nodeId, mutation: Array.isArray(mutations) ? mutations : [mutations],
    } as never),
    mirrorForest: (nodeId, forest) => Array.isArray(forest) ? applyForest(nodeId, forest) : [],
    nodeFor: (module, descriptor) => {
      if (descriptor.module !== module) return null
      return runtime.liveNodeHandle(descriptor.nodeId)
    },
  }
}
