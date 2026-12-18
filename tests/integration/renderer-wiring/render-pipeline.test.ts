// THE FOUNDATION RENDER PIPELINE (`D-483`): a module authors a graph and emits an intent; the foundation applies it.
// UNMARKED and GATING.
import { beforeAll, describe, expect, it, vi } from 'vitest'

import { installShim, mountEl } from '../../../src/shared/dom-shim.js'
import { Runtime } from '../../../src/renderer/runtime.js'
import { createRenderPipeline } from '../../../src/renderer/render-pipeline.js'
import { CapabilityRouter } from '../../../src/renderer/extensions.js'

beforeAll(() => { installShim() })

const envelope = (): never => ({
  template: { root: { type: 'div', css: { id: 'root' }, children: [{ type: 'div', css: { id: 'host' } }] } },
  content: [],
  clientConfig: { runInstantiation: true, runRendering: true },
} as never)

const settled = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0))

const setup = (
  requires: Record<string, readonly string[]> = {},
  hooks: {
    readonly afterMutation?: (info: unknown) => void
    readonly afterApply?: (info: unknown) => void
    readonly rendered?: (space: string, owner: string, targetId: string, revision: number) => void
    readonly spaceActivity?: { begin(space: string, targetId: string): void; end(space: string, targetId: string): void }
  } = {},
) => {
  const runtime = new Runtime({ mount: mountEl() as never, envelope: envelope() })
  runtime.bootstrap()
  const handlers = new Map<string, ((event: { readonly data?: unknown }) => void)[]>()
  const subscribe = (name: string, handler: (event: { readonly data?: unknown }) => void): (() => void) => {
    const held = handlers.get(name) ?? []
    held.push(handler)
    handlers.set(name, held)
    return () => {
      const live = handlers.get(name) ?? []
      handlers.set(name, live.filter((entry) => entry !== handler))
    }
  }
  const emit = (module: string, name: string, data?: unknown): boolean => {
    for (const handler of handlers.get(`module:${module}.${name}`) ?? []) handler({ data })
    return true
  }
  const pipeline = createRenderPipeline({
    runtime,
    ownership: {
      paneBody: (module, paneId) => module === 'alpha' && paneId === 'pane-a' ? 'host' : null,
      paneExists: (paneId) => paneId === 'pane-a',
      stagePage: (module, pageId) => module === 'alpha' ? (pageId === 'foreign-page' ? null : pageId ?? 'host') : null,
      stageAnchor: (module) => module === 'alpha' ? 'host' : null,
      mintPage: (module, pageId) => module === 'alpha' ? { type: 'section', css: { id: pageId }, props: { id: pageId } } : null,
      ownsNode: (module, id) => module === 'alpha' && (id === 'host' || id === 'doc-page'),
      spaceOwner: (space) => space === 'pane:pane-a' || space === 'stage' || space === 'stage:doc-page' ? 'alpha' : null,
      spaceForParent: (module, parentId) => module === 'alpha' && parentId === 'host' ? 'pane:pane-a' : (module === 'alpha' && parentId === 'doc-page' ? 'stage:doc-page' : null),
    },
    requires: (module) => requires[module] ?? [],
    subscribe,
    emit,
    ...(hooks.afterMutation === undefined ? {} : { afterMutation: hooks.afterMutation }),
    ...(hooks.afterApply === undefined ? {} : { afterApply: hooks.afterApply }),
    ...(hooks.rendered === undefined ? {} : { rendered: hooks.rendered }),
    ...(hooks.spaceActivity === undefined ? {} : { spaceActivity: hooks.spaceActivity }),
    log: () => undefined,
  })
  const ids = (): string[] => runtime.listTargets().nodes.map((node) => node.cssId ?? '').filter((id) => id !== '')
  return { runtime, pipeline, ids }
}

describe('renderer-wiring · the foundation render pipeline (`D-483`)', () => {
  it('RP-1 · `author` emits an intent and the foundation applies the forest incrementally', async () => {
    const { runtime, pipeline, ids } = setup()
    const answer = pipeline.forModule('alpha').pane('pane-a').author([
      { type: 'div', css: { id: 'row-1' }, content: 'one' },
      { type: 'div', css: { id: 'row-2' }, content: 'two' },
    ])
    expect(answer.status, 'the module gets an ACCEPTED intent, not a render claim').toBe('accepted')
    expect(answer.revision).toBe(1)
    expect(ids(), 'nothing is written before the foundation turn').not.toContain('row-1')
    await settled()
    expect(ids(), 'the foundation applied the authored rows').toEqual(expect.arrayContaining(['row-1', 'row-2']))
    expect(runtime.renderedHtmlResult().renderedHtml, 'and the rendered surface carries them').toContain('two')
  })

  it('RP-6 · the applied REVISION reaches the descriptor hook with the page (FR-23 §1’s D): the module can settle on its own paint', async () => {
    const seen: Array<{ space: string; owner: string; targetId: string; revision: number }> = []
    const { pipeline } = setup({}, { rendered: (space, owner, targetId, revision) => seen.push({ space, owner, targetId, revision }) })
    const answer = pipeline.forModule('alpha').stage('doc-page').author([{ type: 'div', css: { id: 'doc-row' }, content: 'x' }])
    expect(answer.status).toBe('accepted')
    await settled()
    expect(seen, 'one descriptor for the apply, carrying the answer’s own revision').toEqual([
      { space: 'stage:doc-page', owner: 'alpha', targetId: 'doc-page', revision: answer.revision },
    ])
  })

  it('RP-2 · a dependent that `requires` the owner may intercept and modify the graph; the foundation applies the final forest', async () => {
    const { runtime, pipeline } = setup({ beta: ['alpha'] })
    const refused = pipeline.forModule('gamma').intercept('pane:pane-a', (forest) => forest)
    expect([refused.status, refused.reason], 'a module without the dependency edge is refused').toEqual(['refused', 'render-foreign'])
    const accepted = pipeline.forModule('beta').intercept('pane:pane-a', (forest) => [
      ...forest,
      { type: 'div', css: { id: 'beta-note' }, content: 'intercepted' },
    ])
    expect(accepted.status).toBe('accepted')
    pipeline.forModule('alpha').pane('pane-a').author([{ type: 'div', css: { id: 'row-1' }, content: 'one' }])
    await settled()
    expect(runtime.renderedHtmlResult().renderedHtml, 'the dependent’s node is in the applied graph').toContain('intercepted')
    expect(runtime.listTargets().nodes.map((node) => node.cssId), 'and both authored ids stand').toEqual(expect.arrayContaining(['row-1', 'beta-note']))
  })

  it('RP-4 · a `ctx.graph` contribution under an owned parent enters the same pipeline; a foreign parent is not taken', async () => {
    const { runtime, pipeline, ids } = setup()
    expect(pipeline.authorContribution('alpha', 'host', [{ type: 'div', css: { id: 'graph-row' }, content: 'graph' }]), 'an owned parent is an intent').toBe(true)
    expect(pipeline.authorContribution('alpha', 'outside', [{ type: 'div', css: { id: 'lost' } }]), 'a parent outside the owned space stays static').toBe(false)
    await settled()
    expect(ids()).toContain('graph-row')
    expect(runtime.renderedHtmlResult().renderedHtml).toContain('graph')
  })

  it('RP-5 · `ctx.graph` is static during evaluation and a pipeline intent after it', () => {
    const holder: { current: { graph: (contribution: { parent: string; nodes: readonly Record<string, unknown>[] }) => unknown } | null } = { current: null }
    const calls: string[] = []
    const router = new CapabilityRouter({
      graphFor: (module, contribution) => {
        calls.push(`${module}:${contribution.parent}`)
        return true
      },
    })
    router.registerModule('alpha', (ctx) => {
      holder.current = ctx as unknown as typeof holder.current
      ctx.graph({ parent: 'host', nodes: [{ type: 'div', css: { id: 'static-row' } }] })
    })
    expect(calls, 'the evaluation-time graph is the static composition').toEqual([])
    expect(router.contributions().map((record) => record.contribution.parent)).toEqual(['host'])
    holder.current?.graph({ parent: 'host', nodes: [{ type: 'div', css: { id: 'dynamic-row' } }] })
    expect(calls, 'a post-evaluation graph is handed to the pipeline').toEqual(['alpha:host'])
    expect(router.contributions().length, 'and it does not join the static composition list').toBe(1)
  })

  it('RP-6 · a component binding in an incremental forest is applied by 0.7.0 `component-bind`', async () => {
    const { runtime, pipeline } = setup()
    pipeline.forModule('alpha').pane('pane-a').author([
      {
        type: 'div',
        css: { id: 'provider' },
        component: { reference: 'zone-format', value: ['pane-in-top'] },
        children: [
          { type: 'div', css: { id: 'consumer' }, component: { reference: 'zone-format', target: 'css.classes' } },
        ],
      },
    ])
    await settled()
    const consumer = runtime.elementForNodeId('consumer') as { readonly className?: string } | null
    expect(runtime.liveNodeHandle('consumer'), 'the component-bound node is live').not.toBe(null)
    expect(consumer?.className ?? '', 'the consumer resolves the provider into its class').toContain('pane-in-top')
  })

  it('RP-7 · THE APPLY IS ONE BATCH, AND ITS TWO AFTER-TURNS SPLIT BY MEASUREMENT — `afterMutation` inside the batch, `afterApply` after its render (`D-487`)', async () => {
    const events: string[] = []
    const infos: unknown[] = []
    let endCallsAtMutation = -1
    const begin = vi.spyOn(Runtime.prototype as unknown as { beginBatch: () => void }, 'beginBatch')
    const end = vi.spyOn(Runtime.prototype as unknown as { endBatch: () => void }, 'endBatch')
    const { runtime, pipeline } = setup({}, {
      afterMutation: (info) => {
        events.push('mutation')
        infos.push(info)
        endCallsAtMutation = end.mock.calls.length
      },
      afterApply: (info) => {
        events.push('apply')
        infos.push(info)
      },
    })
    pipeline.forModule('alpha').pane('pane-a').author([
      { type: 'div', css: { id: 'row-1' }, content: 'one' },
      { type: 'div', css: { id: 'row-2' }, content: 'two' },
    ])
    await settled()
    const minted = (infos[0] as { readonly minted?: readonly string[] } | undefined)?.minted ?? []
    expect(events, 'both after-turns ran, in the declared order').toEqual(['mutation', 'apply'])
    expect((infos[0] as { readonly space?: string }).space, 'the info names the applied space').toBe('pane:pane-a')
    expect((infos[0] as { readonly targetId?: string }).targetId, 'and its target').toBe('host')
    expect(minted.length, 'and the ids the mint added').toBeGreaterThan(0)
    expect(minted).toContain((runtime.liveNodeHandle('row-1') as { readonly nodeId?: string } | null)?.nodeId)
    expect(begin.mock.calls.length, 'the apply opened a batch').toBeGreaterThan(0)
    expect(endCallsAtMutation, 'the non-measuring turn ran INSIDE the batch (end not yet called)').toBe(0)
    expect(end.mock.calls.length, 'and the batch ended before the measuring turn ran').toBeGreaterThan(0)
    begin.mockRestore()
    end.mockRestore()
  })

  it('RP-8 — D-499: each applied space brackets its own target, and a no-op turn brackets nothing', async () => {
    const seen: string[] = []
    const { pipeline } = setup({}, {
      spaceActivity: {
        begin: (space, targetId) => { seen.push(`begin:${space}:${targetId}`) },
        end: (space, targetId) => { seen.push(`end:${space}:${targetId}`) },
      },
    })
    pipeline.forModule('alpha').pane('pane-a').author([{ type: 'div', css: { id: 'row-1' }, content: 'one' }])
    await settled()
    expect(seen, 'the pane body is named on both ends of the one apply').toEqual(['begin:pane:pane-a:host', 'end:pane:pane-a:host'])
    await settled()
    expect(seen, 'a turn with no revision does not bracket again').toHaveLength(2)
  })

  it('RP-9 — D-503: a runtime page is minted under the stage and the forest applies to it; a foreign page is refused', async () => {
    const { runtime, pipeline, ids } = setup()
    const answer = pipeline.forModule('alpha').stage('doc-page').author([{ type: 'div', css: { id: 'doc-row' }, content: 'doc' }])
    expect(answer.status, 'the owned runtime page accepts the intent').toBe('accepted')
    await settled()
    expect(runtime.liveNodeHandle('doc-page'), 'the foundation minted the page shell under the stage').not.toBeNull()
    expect(ids(), 'and the forest landed inside it').toEqual(expect.arrayContaining(['doc-page', 'doc-row']))
    const foreign = pipeline.forModule('alpha').stage('foreign-page').author([{ type: 'div', css: { id: 'foreign-row' } }])
    expect([foreign.status, 'reason' in foreign ? foreign.reason : null], 'a page no row targets is refused by name').toEqual(['refused', 'render-target-unknown'])
  })

  it('RP-3 · a second intent replaces the first, and `withdrawModule` takes the rendered ids back', async () => {
    const { runtime, pipeline, ids } = setup()
    pipeline.forModule('alpha').pane('pane-a').author([{ type: 'div', css: { id: 'old-row' }, content: 'old' }])
    await settled()
    pipeline.forModule('alpha').pane('pane-a').author([{ type: 'div', css: { id: 'new-row' }, content: 'new' }])
    await settled()
    expect(ids(), 'the first forest left').not.toContain('old-row')
    expect(ids(), 'the second stands').toContain('new-row')
    const removed = pipeline.withdrawModule('alpha')
    expect(removed).toContain('new-row')
    expect(ids(), 'and the withdrawal empties the space').not.toContain('new-row')
    expect(runtime.renderedHtmlResult().renderedHtml).not.toContain('new')
  })
})
