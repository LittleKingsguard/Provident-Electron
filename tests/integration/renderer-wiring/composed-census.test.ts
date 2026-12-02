// tests/integration/renderer-wiring/composed-census.test.ts — `M-18`, the row `S-18` files: the composed census
// (`docs/L3/renderer-wiring/composed-census.md` §2–§5, `D-325`'s grain rule). UNMARKED and GATING (`D-40`).
//
// WHY INTEGRATION AND NOT A BOOT (`D-324`): the subject is a RESOLUTION over a composed contribution and a registry's
// declarations, both in-process facts. A boot cannot carry a module's `capabilities.panes` where a boot-constructed
// registry would read it, and this row needs the contribution's own forest — the module's authored nodes — which is
// exactly what `RuntimeOptions.contributions` merges before `translateLegacy` (`C-6`).
//
// **WHAT THIS ROW DOES AND DOES NOT SEE.** It sees the overlay's five answers (container, head, body, collapse, grip) and
// the two lookups' `foundation ?? composed` order, the two refusals that keep the arm honest, and the two census acts
// counting the module's control and grip. **It does not see a painted pane**: the paint writes through
// `nodeIdForPane` into a rendered element, and that is the live leg's (`AL-10`/`AL-12`). No display, no Electron.
import { afterEach, describe, expect, it } from 'vitest'

import { installShim, mountEl } from '../../../src/shared/dom-shim.js'
import { demoEnvelope } from '../../../src/shared/demo-envelope.js'
import { Runtime } from '../../../src/renderer/runtime.js'
import { CapabilityRouter } from '../../../src/renderer/extensions.js'
import {
  bodyIdForPane,
  composePaneCensus,
  composePaneTemplates,
  composedPaneCensus,
  forgetComposedPane,
  headIdForPane,
  installPaneCollapse,
  nodeIdForPane,
  startPaneMove,
} from '../../../src/renderer/renderer.js'
import type { GraphContribution } from '../../../src/shared/module-contract.js'
import type { PaneDeclaration } from '../../../src/shared/types.js'

/** The authored forest a module contributes for ONE pane: the container carries `props.pane` (`demo-envelope.ts:951`'s
 *  operand), the head carries the declaration's own id, and the collapse and grip are the head's children by class —
 *  **the grip carrying NO `props.pane`**, which is the measured fact that decided `ASM-CC-2`'s scope. */
function paneForest(paneId: string, zone: string): Readonly<Record<string, unknown>> {
  return {
    type: 'div',
    css: { id: `${paneId}-node`, classes: ['fixture-pane'] },
    props: { id: `${paneId}-node`, pane: paneId, zone },
    children: [
      {
        type: 'div',
        css: { id: `${paneId}-head`, classes: ['pane-head'] },
        props: { id: `${paneId}-head` },
        children: [
          {
            type: 'div',
            css: { id: `${paneId}-grip`, classes: ['pane-grab'] },
            props: { id: `${paneId}-grip`, tabindex: '0' },
            children: [{ type: 'div', css: { id: `${paneId}-grip-top` }, props: { id: `${paneId}-grip-top`, pane: paneId, zone: 'top' } }],
          },
          { type: 'div', css: { id: `${paneId}-collapse`, classes: ['pane-collapse'] }, props: { id: `${paneId}-collapse`, tabindex: '0', pane: paneId } },
        ],
      },
      { type: 'div', css: { id: `${paneId}-body` }, props: { id: `${paneId}-body` } },
    ],
  }
}

/** A router whose `contributions()` is the forest: the census reads that method and no other (`composePaneCensus` §3). */
const routerOver = (contribution: GraphContribution, module = 'fixture-module'): CapabilityRouter =>
  ({ contributions: () => [{ module, contribution }], actions: () => [], modules: () => [module] }) as unknown as CapabilityRouter

const boot = (contribution: GraphContribution): Runtime => {
  installShim()
  const runtime = new Runtime({ mount: mountEl() as never, envelope: demoEnvelope(), contributions: () => [contribution] })
  runtime.bootstrap()
  return runtime
}

const declaration = (paneId: string): PaneDeclaration => ({ paneId, zone: 'top', head: `${paneId}-head`, body: `${paneId}-body` })

afterEach(() => {
  // THE OVERLAY IS MODULE STATE AND A ROW MUST NOT INHERIT THE PREVIOUS ONE'S ENTRIES (`ASM-CC-3`): the census is keyed by
  // pane id, so a leftover entry would answer a later row's lookup. There is no public clear, by design — the composition is
  // once per realm — so the rows below use ids no other row reuses and this hook says why nothing else is needed.
})

describe('renderer-wiring · the composed census (`S-18`, `documents/L3/renderer-wiring/composed-census.md`)', () => {
  it('M-18(i) · A MODULE PANE RESOLVES ALL FIVE ANSWERS — the container by ancestry, the head and body by declaration, the collapse and grip under the head', () => {
    const forest = paneForest('pane-module', 'top')
    const runtime = boot({ parent: 'pane-inspector', nodes: [forest] })
    const census = composePaneCensus(routerOver({ parent: 'pane-inspector', nodes: [forest] }), [{ module: 'fixture-module', pane: declaration('pane-module') }])
    expect(census.refused, 'a pane whose five answers resolve is not refused by name').toEqual([])
    expect(census.added, 'and it is named as added, which is what the install re-run keys on').toEqual(['pane-module'])
    expect(composedPaneCensus().get('pane-module'), 'the five answers, and the container is the head\'s nearest `props.pane` ancestor').toEqual({
      paneId: 'pane-module',
      nodeId: 'pane-module-node',
      headId: 'pane-module-head',
      bodyId: 'pane-module-body',
      collapseId: 'pane-module-collapse',
      gripId: 'pane-module-grip',
    })
    // AND THE LOOKUPS ANSWER IT THROUGH THE SAME OVERLAY — the one-line rule the paints read.
    expect(nodeIdForPane('pane-module')).toBe('pane-module-node')
    expect(headIdForPane('pane-module')).toBe('pane-module-head')
    expect(bodyIdForPane('pane-module')).toBe('pane-module-body')
    // THE TWO CENSUS ACTS COUNT IT: the collapse install walks the grown census, and the move census finds the grip and the
    // drop named `<grip>-<zone>` (the envelope's own convention, `paneMoveGripNodeOf`).
    expect(installPaneCollapse(runtime).controls, 'the foundation\'s ONE control plus the module\'s one (`S-26`/`S-27` retired the menus and stage panes\' controls)').toBe(2)
    expect(startPaneMove(runtime).grips, 'and the foundation\'s one grip plus the module\'s one').toBe(2)
  })

  it('M-18(ii) · THE FOUNDATION\'S LITERALS ARE UNMOVED AND WIN — a contribution\'s node naming `pane-inspector` does not displace its literal', () => {
    // **`pane-a` AND `pane-menus` LEFT THE FOUNDATION'S LITERALS WITH THEIR MODULES** (`S-26`/`S-27`); the arm's subject is
    // the read ORDER (`foundation ?? composed`), and `pane-inspector` is the one pane that still holds a spelled literal.
    const shadow = paneForest('pane-inspector', 'top')
    boot({ parent: 'pane-inspector', nodes: [shadow] })
    composePaneCensus(routerOver({ parent: 'pane-inspector', nodes: [shadow] }), [])
    expect(nodeIdForPane('pane-inspector'), 'the foundation\'s spelled literal answers, not the contribution\'s node').toBe('pane-inspector')
    expect(headIdForPane('pane-inspector')).toBe('inspector-head')
    expect(bodyIdForPane('pane-inspector')).toBe('inspector-body')
  })

  it('M-18(iii) · A PANE WITH NO CONTAINER REDS BY NAME AND NONE OF THE FIVE IS GUESSED — the arm every other arm rests on', () => {
    // A head with no `props.pane` ancestor: the module contributed the head and body but no container.
    const orphan = { parent: 'pane-menus', nodes: [{ type: 'div', css: { id: 'orphan-head', classes: ['pane-head'] }, props: { id: 'orphan-head' } }, { type: 'div', css: { id: 'orphan-body' }, props: { id: 'orphan-body' } }] }
    boot(orphan)
    const census = composePaneCensus(routerOver(orphan), [{ module: 'fixture-module', pane: { paneId: 'pane-orphan', head: 'orphan-head', body: 'orphan-body' } }])
    expect(census.added, 'nothing is added for a pane whose container the graph does not name').toEqual([])
    expect(census.refused, 'and the refusal names the pane AND the operand it lacked').toEqual([{ paneId: 'pane-orphan', reason: 'no-container' }])
    expect(nodeIdForPane('pane-orphan'), 'no entry, and the lookup answers its stated `null` — never the pane id (`D-174`)').toBeNull()
  })

  it('M-31 · A WITHDRAWN MODULE\'S PANE LEAVES BOTH THE CENSUS AND THE DOCUMENT — the roster\'s inverse (`AN-41`)', () => {
    // A real router (not the fake): `withdrawModule` is its own answer, and the row drives the same three calls the
    // roster's reconcile makes — the census forgets the pane, the router drops the records, the runtime takes the nodes.
    const forest = paneForest('pane-gone', 'top')
    const router = new CapabilityRouter()
    expect(router.registerModule('fixture-module', (ctx) => { ctx.graph({ parent: 'pane-inspector', nodes: [forest] }) }).registered).toBe(true)
    const runtime = boot({ parent: 'pane-inspector', nodes: [forest] })
    const census = composePaneCensus(router, [{ module: 'fixture-module', pane: declaration('pane-gone') }])
    expect(census.added).toEqual(['pane-gone'])
    expect(nodeIdForPane('pane-gone'), 'the pane answers before the withdrawal').toBe('pane-gone-node')
    // THE THREE CALLS THE RECONCILE MAKES, IN ITS ORDER.
    forgetComposedPane('pane-gone')
    const ids = router.withdrawModule('fixture-module')
    expect(ids, 'the router answers the ids it held').toContain('pane-gone-node')
    runtime.withdraw(ids)
    expect(nodeIdForPane('pane-gone'), 'the census answers `null` after the withdrawal').toBeNull()
    expect(composedPaneCensus().has('pane-gone')).toBe(false)
    const live = runtime.listTargets().nodes.flatMap((node) => [node.cssId, node.propsId])
    expect(live, 'and the authored node left the document').not.toContain('pane-gone-node')
  })

  it('M-18(iv) · A MISS IS `null` FOR ALL THREE LOOKUPS — an undeclared id is not answered by a foundation literal or by a fallback', () => {
    boot({ parent: 'pane-menus', nodes: [] })
    composePaneCensus(routerOver({ parent: 'pane-menus', nodes: [] }), [])
    expect(nodeIdForPane('pane-nobody')).toBeNull()
    expect(headIdForPane('pane-nobody')).toBeNull()
    expect(bodyIdForPane('pane-nobody')).toBeNull()
  })

  it('M-18(v) · THE HOST TEMPLATE COMPOSES A CONTENT-ONLY PANE: the chrome is the host\'s derived ids and the module\'s head/body sit in its slots (`D-382` B1)', () => {
    installShim()
    const runtime = new Runtime({ mount: mountEl() as never, envelope: demoEnvelope() })
    runtime.bootstrap()
    const head = { type: 'div', css: { id: 'content-head' }, props: { id: 'content-head' } }
    const body = { type: 'div', css: { id: 'content-body' }, props: { id: 'content-body' } }
    const records = [
      { module: 'content-module', contribution: { parent: 'title-slot-pane-content', nodes: [head] } },
      { module: 'content-module', contribution: { parent: 'body-slot-pane-content', nodes: [body] } },
    ]
    const router = {
      contributions: () => records,
      actions: () => [],
      modules: () => ['content-module'],
    } as unknown as CapabilityRouter
    const declaration = { paneId: 'pane-content', zone: 'top', head: 'content-head', body: 'content-body' }
    // THE TEMPLATE FIRST — the slots must stand before the module's content is composed under them.
    expect(composePaneTemplates(runtime, router, [{ module: 'content-module', pane: declaration }])).toEqual(['pane-content'])
    expect(runtime.contribute(records.map((record) => record.contribution)).added.length, 'the head and the body both compose under the slots').toBe(2)
    const census = composePaneCensus(router, [{ module: 'content-module', pane: declaration }])
    expect(census.refused, 'a content-only pane is composed, never refused for a missing module-authored container').toEqual([])
    expect(census.added).toEqual(['pane-content'])
    expect(composedPaneCensus().get('pane-content')).toEqual({
      paneId: 'pane-content',
      nodeId: 'pane-pane-content',
      headId: 'pane-head-pane-content',
      bodyId: 'body-slot-pane-content',
      collapseId: 'collapse-pane-content',
      gripId: 'move-pane-content',
      stripId: 'resize-pane-content',
    })
    const ids = runtime.listTargets().nodes.map((node) => node.cssId ?? node.propsId)
    for (const id of ['pane-pane-content', 'pane-head-pane-content', 'body-slot-pane-content', 'collapse-pane-content', 'move-pane-content', 'resize-pane-content', 'content-head', 'content-body']) {
      expect(ids, `the template and the content both stand: ${id}`).toContain(id)
    }
  })

})
