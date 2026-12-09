// strata:marked-file rework — pins today's module machinery; the storeroom rework replaces it whole (D-30)
// tests/runtime.test.ts — the renderer Runtime's MCP-facing surface, verified
// against a DOM shim (the upstream adapters.test.ts pattern). This exercises
// the Phase B synthetic-event contract end-to-end from the Electron shell's
// side: producing-process-keeps-graph, css.id → node targeting, dispatch
// mutates the graph + re-renders, SSR re-emit parity, and the shared 0.1.1
// dispatch-report surface (Supervisor.dispatchAndReport + requestId dedup +
// the opt-in data-node-id render option).
import { describe, it, expect, beforeAll, vi } from 'vitest'
import { installShim, mountEl } from '../src/shared/dom-shim.js'
import { Runtime } from '../src/renderer/runtime.js'
import { demoEnvelope } from '../src/shared/demo-envelope.js'
import { demoEnvelopeWithContents } from './demo-contents-fixture.js'

beforeAll(() => {
  installShim()
})

describe('renderer Runtime — MCP-facing provident-ssr surface (provident-ssr 0.1.1)', () => {
  it('bootstraps the demo envelope into the mount and emits both DOM + SSR views', () => {
    const runtime = new Runtime({ mount: mountEl() as never, envelope: demoEnvelopeWithContents() as never })
    runtime.bootstrap()
    const html = runtime.renderedHtmlResult()
    expect(html.renderedHtml).toContain('counter')
    expect(html.renderedHtml).toContain('Increment')
    expect(html.ssrHtml).toContain('counter')
    expect(html.census.inTree).toBeGreaterThan(0)
  })

  it('emits the opt-in data-node-id on every rendered element (DOM + SSR)', () => {
    const runtime = new Runtime({ mount: mountEl() as never, envelope: demoEnvelopeWithContents() as never })
    runtime.bootstrap()
    const html = runtime.renderedHtmlResult()
    // the root carries its engine nodeId (REQ-GAP-3/A2: element → data-node-id
    // → Supervisor node → compiled state, for agent traceability)
    expect(html.renderedHtml).toMatch(/data-node-id="node-\d+"/)
    expect(html.ssrHtml).toMatch(/data-node-id="node-\d+"/)
    // every emitted element carries it (count == element count), both views
    const domCount = (html.renderedHtml.match(/data-node-id=/g) ?? []).length
    const ssrCount = (html.ssrHtml.match(/data-node-id=/g) ?? []).length
    expect(domCount).toBeGreaterThan(8)
    expect(ssrCount).toBe(domCount)
  })

  it('lists dispatch targets with authored css.id + props.id + handlers', () => {
    const runtime = new Runtime({ mount: mountEl() as never, envelope: demoEnvelopeWithContents() as never })
    runtime.bootstrap()
    const { nodes } = runtime.listTargets()
    const inc = nodes.find((n) => n.cssId === 'inc')
    expect(inc).toBeDefined()
    expect(inc!.type).toBe('button')
    expect(inc!.handlers.some((h) => h.event === 'click')).toBe(true)
    const counter = nodes.find((n) => n.propsId === 'counter')
    expect(counter).toBeDefined()
  })

  it('synthetic dispatch by css.id mutates the graph and re-renders both views', async () => {
    const runtime = new Runtime({ mount: mountEl() as never, envelope: demoEnvelopeWithContents() as never })
    runtime.bootstrap()
    const before = runtime.renderedHtmlResult()
    expect(before.renderedHtml).toContain('>0<')
    const result = await runtime.dispatch({ target: { kind: 'cssId', cssId: 'inc' }, event: 'click' })
    expect(result.results).toEqual([undefined])
    expect(result.dirtied.length).toBeGreaterThan(0)
    expect(result.renderedHtml).toContain('>1<')
    expect(result.ssrHtml).toContain('>1<')
    expect(runtime.renderedHtmlResult().renderedHtml).toContain('>1<')
  })

  it('reports the dirtied node id of the mutated counter (the shared dispatch-report surface)', async () => {
    const runtime = new Runtime({ mount: mountEl() as never, envelope: demoEnvelopeWithContents() as never })
    runtime.bootstrap()
    const { nodes } = runtime.listTargets()
    const counter = nodes.find((n) => n.propsId === 'counter')!
    const result = await runtime.dispatch({ target: { kind: 'cssId', cssId: 'inc' }, event: 'click' })
    expect(result.dirtied).toContain(counter.nodeId)
  })

  it('D-504 — a page-scoped handle resolves a duplicate authored id inside its own page', () => {
    const runtime = new Runtime({
      mount: mountEl() as never,
      envelope: {
        template: {
          root: {
            type: 'div',
            css: { id: 'root' },
            children: [
              { type: 'section', css: { id: 'page-a' }, children: [{ type: 'div', css: { id: 'dup' }, content: 'A' }] },
              { type: 'section', css: { id: 'page-b' }, children: [{ type: 'div', css: { id: 'dup' }, content: 'B' }] },
            ],
          },
        },
        content: [],
        clientConfig: { runInstantiation: true, runRendering: true },
      } as never,
    })
    runtime.bootstrap()
    const a = runtime.liveNodeHandleIn('page-a', 'dup')
    const b = runtime.liveNodeHandleIn('page-b', 'dup')
    expect(a, 'the first page resolves its own dup').not.toBeNull()
    expect(b, 'the second page resolves its own dup').not.toBeNull()
    expect(a!.nodeId, 'and they are two different live nodes').not.toBe(b!.nodeId)
    const contentOf = (handle: typeof a): unknown => (handle!.tree.getNode(handle!.nodeId) as unknown as { readonly content?: unknown }).content
    expect(contentOf(a), 'the first page’s node is the first page’s').toBe('A')
    expect(contentOf(b), 'the second page’s node is the second page’s').toBe('B')
    expect(runtime.liveNodeHandleIn('page-a', 'missing'), 'and an id absent from the page is null').toBeNull()
  })

  it('synthetic input dispatch carries args[0] as event.value (echo)', async () => {
    const runtime = new Runtime({ mount: mountEl() as never, envelope: demoEnvelopeWithContents() as never })
    runtime.bootstrap()
    const result = await runtime.dispatch({
      target: { kind: 'cssId', cssId: 'echo-input' },
      event: 'input',
      args: ['hello mcp'],
    })
    expect(result.results).toEqual([undefined])
    expect(result.renderedHtml).toContain('hello mcp')
    expect(result.ssrHtml).toContain('hello mcp')
  })

  it('bare-string targets resolve css.id then nodeId; unknown targets throw', async () => {
    const runtime = new Runtime({ mount: mountEl() as never, envelope: demoEnvelopeWithContents() as never })
    runtime.bootstrap()
    const { nodes } = runtime.listTargets()
    const incNodeId = nodes.find((n) => n.cssId === 'inc')!.nodeId
    const byString = await runtime.dispatch({ target: incNodeId, event: 'click' })
    expect(byString.renderedHtml).toContain('>1<')
    await expect(
      runtime.dispatch({ target: { kind: 'cssId', cssId: 'does-not-exist' }, event: 'click' }),
    ).rejects.toThrow(/unresolved target/)
  })

  it('requestId idempotency is engine-owned: a duplicate returns the first report without re-firing', async () => {
    const runtime = new Runtime({ mount: mountEl() as never, envelope: demoEnvelopeWithContents() as never })
    runtime.bootstrap()
    const first = await runtime.dispatch({ target: { kind: 'cssId', cssId: 'inc' }, event: 'click', requestId: 'r1' })
    const second = await runtime.dispatch({ target: { kind: 'cssId', cssId: 'inc' }, event: 'click', requestId: 'r1' })
    // the duplicate ECHOES the first caller's report (idempotent-echo semantics)
    expect(second.renderedHtml).toBe(first.renderedHtml)
    expect(second.dirtied).toEqual(first.dirtied)
    // the counter did NOT advance a second time
    expect(runtime.renderedHtmlResult().renderedHtml).toContain('>1<')
    expect(runtime.renderedHtmlResult().renderedHtml).not.toContain('>2<')
  })

  it('D-487 — **A BATCH APPLIES MANY COMMANDS AND RENDERS ONCE AT ITS END** — inside it the DOM still carries the previous frame, and the final render carries the last write', () => {
    const runtime = new Runtime({ mount: mountEl() as never, envelope: demoEnvelopeWithContents() as never })
    runtime.bootstrap()
    const html = (): string => runtime.renderedHtmlResult().renderedHtml
    const before = html()
    const slice = (value: string): { status: string } => runtime.applyCommand({
      kind: 'state-slice',
      node: 'counter',
      mutation: [{ targetProp: 'content', mode: 'replace', value }],
    })
    runtime.beginBatch()
    expect(slice('71').status, 'the first write applied in the batch').toBe('applied')
    expect(html(), 'the batch DEFERS the render: the DOM still carries the bootstrap frame').toBe(before)
    expect(slice('72').status, 'so does the second').toBe('applied')
    expect(html(), 'still the previous frame').toBe(before)
    runtime.endBatch()
    expect(html(), 'the batch-end render carries the LAST write').toContain('>72<')

    // NESTED BATCHES COMPOSE: the inner end does not render while the outer is open.
    runtime.beginBatch()
    runtime.beginBatch()
    slice('73')
    runtime.endBatch()
    expect(html(), 'the inner end at depth one renders nothing').toContain('>72<')
    runtime.endBatch()
    expect(html(), 'the outer end renders once').toContain('>73<')

    // TOTAL AT THE ENDS: an empty batch writes nothing, and an unmatched end at depth zero is not a throw.
    expect(() => runtime.endBatch(), 'an unmatched end at depth zero is total').not.toThrow()
    const settledHtml = html()
    runtime.beginBatch()
    runtime.endBatch()
    expect(html(), 'an empty batch renders nothing').toBe(settledHtml)
  })

  it('D-487 — **THE ID INDEX IS REBUILT ONLY WHEN A COMMAND CAN MOVE AN `id`** — a style/handler write skips it; a destroy and an id write rebuild it', () => {
    const runtime = new Runtime({ mount: mountEl() as never, envelope: demoEnvelopeWithContents() as never })
    runtime.bootstrap()
    const rebuild = vi.spyOn(runtime as unknown as { rebuildIdIndex: () => void }, 'rebuildIdIndex')
    runtime.applyCommand({ kind: 'state-slice', node: 'counter', mutation: [{ targetProp: 'css.style', mode: 'replace', value: 'color: red' }] })
    expect(rebuild, 'a style write cannot move an id and does not rebuild the index').not.toHaveBeenCalled()
    runtime.applyCommand({ kind: 'state-slice', node: 'counter', mutation: [{ targetProp: 'handlers', mode: 'replace', value: [] }] })
    expect(rebuild, 'nor does a handler-body install').not.toHaveBeenCalled()
    runtime.applyCommand({ kind: 'state-slice', node: 'counter', mutation: [{ targetProp: 'props.id', mode: 'replace', value: 'counter-renamed' }] })
    expect(rebuild, 'an id-bearing write rebuilds').toHaveBeenCalledTimes(1)
    expect(runtime.liveNodeHandle('counter-renamed'), 'and the new props.id resolves').not.toBeNull()
    runtime.applyCommand({ kind: 'destroy', node: 'inc' })
    expect(rebuild, 'a destroy rebuilds too').toHaveBeenCalledTimes(2)
    expect(runtime.liveNodeHandle('inc'), 'and the destroyed id is gone').toBeNull()
    rebuild.mockRestore()
  })

  it('nodeState returns the resolved pass-2 states for a target', () => {
    const runtime = new Runtime({ mount: mountEl() as never, envelope: demoEnvelopeWithContents() as never })
    runtime.bootstrap()
    const { nodes } = runtime.listTargets()
    const counter = nodes.find((n) => n.propsId === 'counter')!
    const state = runtime.nodeState(counter.nodeId)
    expect(state.nodeId).toBe(counter.nodeId)
    expect(state.states.length).toBeGreaterThan(0)
    expect(state.census.inTree).toBeGreaterThan(0)
  })
})