// tests/integration/renderer-wiring/render-surface.test.ts — **THE TARGETED PANE/STAGE RENDER EVENT AND THE LIVE-NODE
// RESOLVER** (`D-453`): a composition announces the generated pane node by descriptor, and the module's own `ctx.node`
// turns that descriptor into the live `tree`/`clientAPI` handle. UNMARKED and GATING (`D-40`).
import { beforeAll, describe, expect, it } from 'vitest'

import { installShim, mountEl } from '../../../src/shared/dom-shim.js'
import { Runtime } from '../../../src/renderer/runtime.js'
import { CapabilityRouter } from '../../../src/renderer/extensions.js'
import { resolveCurrentNode, setCurrentNodeResolver, setRenderEventSink, startModuleShape } from '../../../src/renderer/renderer.js'
import type { RenderNodeDescriptor } from '../../../src/shared/module-contract.js'

beforeAll(() => { installShim() })

const envelope = (): never => ({
  template: {
    root: {
      type: 'div',
      css: { id: 'root' },
      children: [{ type: 'div', css: { id: 'host' } }],
    },
  },
  content: [],
  clientConfig: { runInstantiation: true, runRendering: true },
} as never)

const runtimeOf = (options: { displayed?: boolean; onApplyMirror?: (nodeId: string, mutations: unknown) => void } = {}): Runtime => {
  const runtime = new Runtime({ mount: mountEl() as never, envelope: envelope(), ...options })
  runtime.bootstrap()
  return runtime
}

const descriptor = (template = 'pane-alpha', nodeId = 'alpha-body'): RenderNodeDescriptor => ({
  kind: 'pane', module: 'alpha', template, nodeId,
})

describe('renderer-wiring · the pane/stage render event and `ctx.node` (`D-453`)', () => {
  it('RS-1 · `ctx.node` RESOLVES ONLY THE CALLER’S OWN DESCRIPTOR; a foreign owner, template or node answers null', () => {
    const handle = { nodeId: 'alpha-body', tree: {}, clientAPI: {} } as never
    const router = new CapabilityRouter({
      nodeFor: (module, descriptor) => module === 'alpha' && descriptor.template === 'pane-alpha' && descriptor.nodeId === 'alpha-body' ? handle : null,
    })
    router.registerModule('alpha', (ctx) => {
      expect(ctx.node(descriptor()), 'the owned descriptor answers the handle').toBe(handle)
      expect(ctx.node(descriptor('pane-other')), 'a template the caller does not own answers null').toBe(null)
      expect(ctx.node({ ...descriptor(), module: 'beta' }), 'a forged owner answers null').toBe(null)
      expect(ctx.node(descriptor('pane-alpha', 'other-node')), 'a node the caller did not render answers null').toBe(null)
    })
  })

  it('RS-2 · THE RUNTIME’S HANDLE IS A LIVE REFERENCE: it carries the handler context for an authored id', () => {
    const runtime = runtimeOf()
    const router = new CapabilityRouter()
    router.registerModule('alpha', (ctx) => {
      ctx.graph({ parent: 'host', nodes: [{ type: 'div', css: { id: 'alpha-body' } }] })
    })
    startModuleShape(runtime, router)
    const handle = runtime.liveNodeHandle('alpha-body')
    expect(handle, 'the authored id resolves through the runtime’s id index').not.toBe(null)
    expect(typeof handle?.clientAPI.apply, 'and carries the live clientAPI apply surface').toBe('function')
    expect(typeof handle?.tree.getNode, 'and the live tree read surface').toBe('function')
    expect(runtime.liveNodeHandle('no-such-node'), 'a node that does not stand answers null').toBe(null)
  })

  it('RS-4 · THE RENDER PATH TAKES A CONTRIBUTED FOREST BY REFERENCE: a live function no longer makes the contribution uncloneable', () => {
    const runtime = runtimeOf()
    const router = new CapabilityRouter()
    const live = (): number => 7
    router.registerModule('alpha', (ctx) => {
      ctx.graph({ parent: 'host', nodes: [{ type: 'div', css: { id: 'alpha-live' }, live }] })
    })
    const install = startModuleShape(runtime, router)
    expect(install.added, 'the forest with a live function is composed').toContain('alpha-live')
    expect(install.skipped, 'and the old `contribution-nodes-uncloneable` skip does not stand').toEqual([])
    expect(runtime.elementForNodeId('alpha-live'), 'the node is live in the graph').toBeTruthy()
  })

  it('RS-6 · A HELD CLIENT CTX RESOLVES THE CURRENT RENDERER RESOLVER, not the runtime captured at construction', () => {
    const first = { nodeId: 'first', tree: {}, clientAPI: {} } as never
    const second = { nodeId: 'second', tree: {}, clientAPI: {} } as never
    try {
      setCurrentNodeResolver(() => first)
      expect(resolveCurrentNode('alpha', descriptor()), 'the holder answers the first runtime').toBe(first)
      setCurrentNodeResolver(() => second)
      expect(resolveCurrentNode('alpha', descriptor()), 'and a later holder replaces it for every existing caller').toBe(second)
    } finally {
      setCurrentNodeResolver(null)
    }
  })

  it('RS-8 · A NON-DISPLAYED RUNTIME REJECTS WITH A VERBOSE ERROR, never a false applied', () => {
    const runtime = runtimeOf({ displayed: false })
    const router = new CapabilityRouter()
    router.registerModule('alpha', (ctx) => {
      ctx.graph({ parent: 'host', nodes: [{ type: 'div', css: { id: 'alpha-body' }, content: 'before' }] })
    })
    startModuleShape(runtime, router)
    const handle = runtime.liveNodeHandle('alpha-body')
    const answer = handle?.clientAPI.apply('alpha-body', [{ targetProp: 'content', mode: 'replace', value: 'x' }]) as { status?: string; error?: { message?: string } }
    expect(answer.status, 'the twin does not claim a displayed render').toBe('rejected')
    expect(answer.error?.message, 'and says why').toContain('not the displayed render')
  })

  it('RS-9 · A DISPLAYED APPLY MIRRORS THE SAME NODE AND MUTATIONS TO THE SSR CHANNEL', () => {
    const mirrors: Array<{ nodeId: string; mutations: unknown }> = []
    const runtime = runtimeOf({ onApplyMirror: (nodeId, mutations) => { mirrors.push({ nodeId, mutations }) } })
    const router = new CapabilityRouter()
    router.registerModule('alpha', (ctx) => {
      ctx.graph({ parent: 'host', nodes: [{ type: 'div', css: { id: 'alpha-body' }, content: 'before' }] })
    })
    startModuleShape(runtime, router)
    const handle = runtime.liveNodeHandle('alpha-body')
    const mutations = [{ targetProp: 'content', mode: 'replace', value: 'mirrored' }]
    handle?.clientAPI.apply('alpha-body', mutations)
    expect(mirrors, 'the displayed apply mirrors the same pair under the authored address').toEqual([{ nodeId: 'alpha-body', mutations }])
  })

  it('RS-7 · THE HANDLE’S APPLY IS A RUNTIME WRITE/RENDER TURN, not a handler-turn queue', () => {
    const runtime = runtimeOf()
    const router = new CapabilityRouter()
    router.registerModule('alpha', (ctx) => {
      ctx.graph({ parent: 'host', nodes: [{ type: 'div', css: { id: 'alpha-body' }, content: 'before' }] })
    })
    startModuleShape(runtime, router)
    const handle = runtime.liveNodeHandle('alpha-body')
    expect(handle, 'the handle stands').not.toBe(null)
    const answer = handle?.clientAPI.apply('alpha-body', [{ targetProp: 'content', mode: 'replace', value: 'event-painted' }]) as { readonly status?: string }
    expect(answer.status, 'the apply lands synchronously through the runtime').toBe('applied')
    expect(runtime.renderedHtmlResult().renderedHtml, 'and the rendered surface carries it immediately').toContain('event-painted')
  })

  it('RS-5 · THE LIVE HANDLE IS PERSISTENT ACROSS A LATER COMPOSITION, not tied to the callback’s turn', () => {
    const runtime = runtimeOf()
    const router = new CapabilityRouter()
    router.registerModule('alpha', (ctx) => {
      ctx.graph({ parent: 'host', nodes: [{ type: 'div', css: { id: 'alpha-body' } }] })
    })
    startModuleShape(runtime, router)
    const held = runtime.liveNodeHandle('alpha-body')
    expect(held, 'the first handle stands').not.toBe(null)
    router.registerModule('beta', (ctx) => {
      ctx.graph({ parent: 'host', nodes: [{ type: 'div', css: { id: 'beta-body' } }] })
    })
    startModuleShape(runtime, router)
    const fresh = runtime.liveNodeHandle('alpha-body')
    expect(fresh, 'the same authored id resolves after the later composition').not.toBe(null)
    expect(held?.clientAPI, 'the held handle reads the CURRENT clientAPI, not the old supervisor’s').toBe(fresh?.clientAPI)
    expect(held?.tree, 'and the current tree').toBe(fresh?.tree)
    expect(held?.nodeId, 'with the same live node id').toBe(fresh?.nodeId)
  })

  it('RS-3 · A COMPOSED PANE ANNOUNCES ITS BODY NODE BY DESCRIPTOR, AND THE SINK RECEIVES THE TARGETED ID', () => {
    const runtime = runtimeOf()
    const router = new CapabilityRouter()
    const calls: Array<{ kind: string; template: string; nodeId: string }> = []
    setRenderEventSink((kind, template, nodeId) => { calls.push({ kind, template, nodeId }) })
    try {
      router.registerModule('alpha', (ctx) => {
        ctx.graph({ parent: 'host', nodes: [
          { type: 'div', css: { id: 'alpha-head' } },
          { type: 'div', css: { id: 'alpha-body' } },
        ] })
      })
      startModuleShape(runtime, router, 'alpha', [{ module: 'alpha', pane: { paneId: 'pane-alpha', head: 'alpha-head', body: 'alpha-body' } as never }])
      expect(calls, 'the pane descriptor names the pane template and the module’s own body node').toContainEqual({
        kind: 'pane', template: 'pane-alpha', nodeId: 'alpha-body',
      })
    } finally {
      setRenderEventSink(null)
    }
  })
})
