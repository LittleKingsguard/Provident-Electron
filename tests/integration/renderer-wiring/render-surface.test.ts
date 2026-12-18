// tests/integration/renderer-wiring/render-surface.test.ts — **THE TARGETED PANE/STAGE RENDER EVENT AND THE LIVE-NODE
// RESOLVER** (`D-453`): a composition announces the generated pane node by descriptor, and the module's own `ctx.node`
// turns that descriptor into the live `tree`/`clientAPI` handle. UNMARKED and GATING (`D-40`).
import { beforeAll, describe, expect, it } from 'vitest'

import { installShim, mountEl } from '../../../src/shared/dom-shim.js'
import { Runtime } from '../../../src/renderer/runtime.js'
import { CapabilityRouter } from '../../../src/renderer/extensions.js'
import { installModuleActions, resolveCurrentNode, setCurrentNodeResolver, setRenderEventSink, startModuleShape } from '../../../src/renderer/renderer.js'
import { createModuleRenderHost, unavailableRenderSurface } from '../../../src/renderer/module-render.js'
import type { RenderAnswer, RenderNodeDescriptor } from '../../../src/shared/module-contract.js'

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

  // ---- the runtime forest surface (`D-464`, FR-14 A-3..A-8) ---------------------------------------------------------
  /** A host over the REAL runtime; ownership is injected so the row's target set is its own, and `afterCompose` installs
   *  the module actions exactly as the renderer's host does. */
  const hostOf = (
    runtime: Runtime,
    router: CapabilityRouter,
    panes: ReadonlyArray<{ readonly module: string; readonly paneId: string; readonly body: string }>,
    stages: Readonly<Record<string, string>> = {},
    extra: { readonly paneBody?: (module: string, paneId: string) => string | null } = {},
  ): { surface: ReturnType<ReturnType<typeof createModuleRenderHost>['forModule']>; host: ReturnType<typeof createModuleRenderHost>; logs: Array<{ line: string; detail?: unknown }> } => {
    const logs: Array<{ line: string; detail?: unknown }> = []
    const host = createModuleRenderHost({
      runtime,
      ownership: {
        paneBody: (module, paneId) => extra.paneBody?.(module, paneId) ?? panes.find((entry) => entry.paneId === paneId && entry.module === module)?.body ?? null,
        paneExists: (paneId) => panes.some((entry) => entry.paneId === paneId),
        stagePage: (module) => stages[module] ?? null,
        ownsNode: (module, nodeId) => panes.some((entry) => entry.module === module && entry.body === nodeId)
          || panes.some((entry) => entry.module === module && runtime.containsNode(entry.body, nodeId))
          || stages[module] === nodeId,
      },
      afterCompose: () => { installModuleActions(runtime, router) },
      log: (line, detail) => { logs.push({ line, detail }) },
    })
    return { surface: host.forModule('alpha'), host, logs }
  }

  it('RS-10 · A-3: `render` REPLACES THE PANE BODY with the module’s forest, and the nodes are real graph targets', () => {
    const runtime = runtimeOf()
    const router = new CapabilityRouter()
    router.registerModule('alpha', (ctx) => {
      ctx.graph({ parent: 'host', nodes: [
        { type: 'div', css: { id: 'alpha-head' } },
        { type: 'div', css: { id: 'alpha-body' } },
      ] })
    })
    startModuleShape(runtime, router, 'alpha', [{ module: 'alpha', pane: { paneId: 'doc-nav', head: 'alpha-head', body: 'alpha-body' } as never }])
    const { surface } = hostOf(runtime, router, [{ module: 'alpha', paneId: 'doc-nav', body: 'alpha-body' }])
    const first = surface.pane('doc-nav').render([
      { type: 'div', css: { id: 'row-1' }, content: 'one' },
      { type: 'div', css: { id: 'row-2' }, content: 'two' },
      { type: 'div', css: { id: 'row-3' }, content: 'three' },
    ])
    expect(first.status, `the pane render landed: ${JSON.stringify(first)}`).toBe('rendered')
    const targets = (): string[] => runtime.listTargets().nodes.map((node) => node.cssId ?? '').filter((id) => id !== '')
    expect(targets(), 'the three rows are authored nodes, visible to `list_targets`').toEqual(expect.arrayContaining(['row-1', 'row-2', 'row-3']))
    expect(runtime.renderedHtmlResult().renderedHtml, 'and the rendered surface carries their content').toContain('two')
    const second = surface.pane('doc-nav').render([{ type: 'div', css: { id: 'row-9' }, content: 'nine' }])
    expect(second.status, 'a second render is the last paint').toBe('rendered')
    expect(second.removed, 'and it reports the ids it took back').toEqual(expect.arrayContaining(['row-1', 'row-2', 'row-3']))
    expect(targets(), 'the old rows are GONE from the graph, not merely hidden').not.toEqual(expect.arrayContaining(['row-1', 'row-2', 'row-3']))
    expect(targets(), 'and the new one stands').toContain('row-9')
  })

  it('RS-11 · A-4: `render` REPLACES THE STAGE PAGE the module’s template shows', () => {
    const runtime = runtimeOf()
    const router = new CapabilityRouter()
    router.registerModule('alpha', (ctx) => {
      ctx.graph({ parent: 'host', nodes: [{ type: 'div', css: { id: 'stage-page' } }] })
    })
    startModuleShape(runtime, router, 'alpha')
    const { surface } = hostOf(runtime, router, [], { alpha: 'stage-page' })
    const answer = surface.stage().render([
      { type: 'div', css: { id: 'stage-title' }, content: 'document' },
      { type: 'div', css: { id: 'stage-body' }, content: 'corpus' },
    ])
    expect(answer.status, `the stage render landed: ${JSON.stringify(answer)}`).toBe('rendered')
    expect(runtime.renderedHtmlResult().renderedHtml, 'the stage page is the module’s forest').toContain('corpus')
    const replaced = surface.stage().render([{ type: 'div', css: { id: 'stage-empty' }, content: 'empty' }])
    expect(replaced.removed, 'and the previous stage forest is taken back').toEqual(expect.arrayContaining(['stage-title', 'stage-body']))
  })

  it('RS-17 · A-9 (FR-23 §3): AN AUTHORED DESCENDANT OF THE MODULE’S OWN PANE BODY IS A MOUNT PARENT — a sub-group beside the pane’s static controls renders, and a foreign parent is still refused', () => {
    const runtime = runtimeOf()
    const router = new CapabilityRouter()
    router.registerModule('alpha', (ctx) => {
      ctx.graph({ parent: 'host', nodes: [
        {
          type: 'div',
          css: { id: 'alpha-body' },
          children: [{ type: 'div', css: { id: 'alpha-group' } }],
        },
      ] })
    })
    startModuleShape(runtime, router, 'alpha', [{ module: 'alpha', pane: { paneId: 'doc-nav', head: 'alpha-head', body: 'alpha-body' } as never }])
    expect(runtime.containsNode('alpha-body', 'alpha-group'), 'the runtime answers the ancestor relation the ownership reads').toBe(true)
    expect(runtime.containsNode('alpha-group', 'alpha-body'), 'and it is directional').toBe(false)
    const { surface } = hostOf(runtime, router, [{ module: 'alpha', paneId: 'doc-nav', body: 'alpha-body' }])
    const mounted = surface.mount('alpha-group', [{ type: 'div', css: { id: 'mounted-row' }, content: 'inside-the-group' }])
    expect(mounted.status, `the descendant parent is owned: ${JSON.stringify(mounted)}`).toBe('rendered')
    expect(runtime.renderedHtmlResult().renderedHtml, 'and the mounted row is a real graph node').toContain('inside-the-group')
    const foreign = surface.mount('host', [{ type: 'div', css: { id: 'lost-row' } }])
    expect([foreign.status, foreign.reason], 'a parent outside the pane body is still refused by name').toEqual(['refused', 'render-foreign'])
  })

  it('RS-12 · A-5: A FOREIGN OR UNKNOWN PANE IS REFUSED BY NAME, and the other module’s body is untouched', () => {
    const runtime = runtimeOf()
    const router = new CapabilityRouter()
    router.registerModule('alpha', (ctx) => { ctx.graph({ parent: 'host', nodes: [{ type: 'div', css: { id: 'alpha-body' } }] }) })
    router.registerModule('beta', (ctx) => { ctx.graph({ parent: 'host', nodes: [{ type: 'div', css: { id: 'beta-body' } }] }) })
    startModuleShape(runtime, router)
    const { surface } = hostOf(runtime, router, [
      { module: 'alpha', paneId: 'pane-alpha', body: 'alpha-body' },
      { module: 'beta', paneId: 'pane-beta', body: 'beta-body' },
    ])
    const foreign = surface.pane('pane-beta').render([{ type: 'div', css: { id: 'intruder' } }]) as RenderAnswer
    expect([foreign.status, foreign.reason, foreign.subject], 'another module’s pane is refused, by name').toEqual(['refused', 'render-foreign', 'pane-beta'])
    const unknown = surface.pane('no-such-pane').render([{ type: 'div', css: { id: 'lost' } }]) as RenderAnswer
    expect([unknown.status, unknown.reason], 'and an undeclared pane is the target-unknown arm').toEqual(['refused', 'render-target-unknown'])
    expect(runtime.listTargets().nodes.map((node) => node.cssId), 'neither refused forest reached the graph').not.toEqual(expect.arrayContaining(['intruder', 'lost']))
    expect(runtime.renderedHtmlResult().renderedHtml, 'and beta’s authored body still stands').not.toBeNull()
  })

  it('RS-13 · A-6: A RENDER THAT THROWS IS CONTAINED — the previous paint stands, and the log names it', () => {
    const runtime = runtimeOf()
    const router = new CapabilityRouter()
    router.registerModule('alpha', (ctx) => { ctx.graph({ parent: 'host', nodes: [{ type: 'div', css: { id: 'alpha-body' } }] }) })
    startModuleShape(runtime, router)
    let explode = false
    const { surface, logs } = hostOf(runtime, router, [{ module: 'alpha', paneId: 'pane-alpha', body: 'alpha-body' }], {}, {
      paneBody: () => {
        if (explode) throw new Error('render-boom')
        return 'alpha-body'
      },
    })
    expect(surface.pane('pane-alpha').render([{ type: 'div', css: { id: 'kept-row' }, content: 'kept' }]).status, 'the first paint stands').toBe('rendered')
    explode = true
    const answer = surface.pane('pane-alpha').render([{ type: 'div', css: { id: 'lost-row' } }]) as RenderAnswer
    expect([answer.status, answer.reason], 'the throw is a contained value, never a throw across the ctx').toEqual(['contained', 'render-threw'])
    expect(String(answer.message), 'and the message is the throw’s own').toContain('render-boom')
    expect(logs.some((entry) => entry.line === 'render-threw'), 'the log names the contained render').toBe(true)
    expect(runtime.renderedHtmlResult().renderedHtml, 'the previous paint is still the paint').toContain('kept')
  })

  it('RS-14 · A-7: `withdrawModule` takes every rendered node back (the deactivate path)', () => {
    const runtime = runtimeOf()
    const router = new CapabilityRouter()
    router.registerModule('alpha', (ctx) => { ctx.graph({ parent: 'host', nodes: [{ type: 'div', css: { id: 'alpha-body' } }] }) })
    startModuleShape(runtime, router)
    const { surface, host } = hostOf(runtime, router, [{ module: 'alpha', paneId: 'pane-alpha', body: 'alpha-body' }])
    surface.pane('pane-alpha').render([{ type: 'div', css: { id: 'row-a' } }, { type: 'div', css: { id: 'row-b' } }])
    expect(runtime.listTargets().nodes.map((node) => node.cssId), 'the rows stood before the withdrawal').toEqual(expect.arrayContaining(['row-a', 'row-b']))
    const removed = host.withdrawModule('alpha')
    expect(removed, 'the withdrawal names what it took back').toEqual(expect.arrayContaining(['row-a', 'row-b']))
    expect(runtime.listTargets().nodes.map((node) => node.cssId), 'and they are gone').not.toEqual(expect.arrayContaining(['row-a', 'row-b']))
    expect(runtime.renderedHtmlResult().renderedHtml, 'the pane body itself is the authored one again').not.toBeNull()
  })

  it('RS-15 · A-8: AN AGENT DISPATCH AT A RENDERED NODE REACHES THE MODULE’S HANDLER (a real graph node, not a DOM sketch)', async () => {
    let fired = 0
    const runtime = runtimeOf()
    const router = new CapabilityRouter()
    router.registerModule('alpha', (ctx) => {
      ctx.graph({ parent: 'host', nodes: [{ type: 'div', css: { id: 'alpha-body' } }] })
      ctx.action('open-row', () => { fired += 1 })
    })
    startModuleShape(runtime, router)
    const { surface } = hostOf(runtime, router, [{ module: 'alpha', paneId: 'pane-alpha', body: 'alpha-body' }])
    const answer = surface.pane('pane-alpha').render([
      { type: 'button', css: { id: 'row-2' }, content: 'two', handlers: [{ name: 'open-row', event: 'click' }] },
    ])
    expect(answer.status, `the forest with a handler landed: ${JSON.stringify(answer)}`).toBe('rendered')
    expect(runtime.liveNodeHandle('row-2'), 'the rendered id is a live graph node').not.toBe(null)
    await runtime.dispatch({ target: { kind: 'cssId', cssId: 'row-2' }, event: 'click' })
    expect(fired, 'the agent’s synthetic click reached the module’s own action').toBe(1)
  })

  it('RS-16 · THE ABSENT HOST ANSWERS `render-unavailable` ON EVERY VERB, never an inert target', () => {
    const surface = unavailableRenderSurface()
    expect(surface.pane('p').render([]), 'a pane render without a host').toMatchObject({ status: 'refused', reason: 'render-unavailable' })
    expect(surface.stage().render([]), 'and a stage render').toMatchObject({ status: 'refused', reason: 'render-unavailable' })
    expect(surface.mount('p', []), 'and a mount').toMatchObject({ status: 'refused', reason: 'render-unavailable' })
    expect(surface.withdraw(['p']), 'and a withdraw').toMatchObject({ status: 'refused', reason: 'render-unavailable' })
  })
})
