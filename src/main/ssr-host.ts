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
  return {
    runtime,
    render: (envelope) => runtime.loadEnvelope(envelope as never),
    apply: (nodeId, mutations) => runtime.applyCommand({
      kind: 'state-slice', node: nodeId, mutation: Array.isArray(mutations) ? mutations : [mutations],
    } as never),
    nodeFor: (module, descriptor) => {
      if (descriptor.module !== module) return null
      return runtime.liveNodeHandle(descriptor.nodeId)
    },
  }
}
