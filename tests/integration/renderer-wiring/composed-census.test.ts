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
import { readFileSync } from 'node:fs'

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
  paneGestureAddresses,
  forgetComposedPane,
  headIdForPane,
  installLazyPaneAffordances,
  installPaneCollapse,
  nodeIdForPane,
  paneDeclarationsOf,
  templateDeclarationsOf,
  templateSetKey,
  zoneAxisOf,
  startGutterAffordance,
  startModuleShape,
  startPaneMove,
  withdrawPaneTemplate,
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
    // **THE `top` ZONE IS THE PARENT** (`D-398`: the inspector's node is the demo module's now, so `pane-inspector` is no
    // longer a parent a boot authors).
    const runtime = boot({ parent: 'top', nodes: [forest] })
    const census = composePaneCensus(routerOver({ parent: 'top', nodes: [forest] }), [{ module: 'fixture-module', pane: declaration('pane-module') }])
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
    // **THE FOUNDATION'S CENSUS IS EMPTY SINCE `D-398`**: every pane is a module's, so these counts are the COMPOSED set's —
    // one pane, one control and one grip, with no foundation entry beside it.
    expect(installPaneCollapse(runtime).controls, 'the composed pane\'s ONE collapse control, and no foundation entry').toBe(1)
    expect(startPaneMove(runtime).grips, 'and its ONE grip').toBe(1)
  })

  it('M-18(ii) · THE COMPOSED READ IS THE ONLY ARM — the foundation declares no pane, so a contribution\'s node is what the lookups answer (`D-398`)', () => {
    // **`D-398` RETIRED THE FOUNDATION'S LAST PANE** (the inspector, now the demo module's): the read order is still
    // `foundation ?? composed`, but the foundation's arm is EMPTY. The row keeps its instrument — a contribution naming the
    // inspector — and measures the arm that remains.
    const shadow = paneForest('pane-inspector', 'top')
    boot({ parent: 'top', nodes: [shadow] })
    const composition = composePaneCensus(routerOver({ parent: 'top', nodes: [shadow] }), [
      { module: 'fixture-module', pane: { paneId: 'pane-inspector', zone: 'top', head: 'pane-inspector-head', body: 'pane-inspector-body' } },
    ])
    expect(composition.added, 'the contribution composes — there is no foundation literal to pre-empt it').toEqual(['pane-inspector'])
    expect(nodeIdForPane('pane-inspector'), 'the CONTRIBUTION\'s container answers').toBe('pane-inspector-node')
    expect(headIdForPane('pane-inspector'), 'and its head by the census').toBe('pane-inspector-head')
    expect(bodyIdForPane('pane-inspector'), 'and its body').toBe('pane-inspector-body')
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
      nodeId: 'pane-content',
      headId: 'pane-head-pane-content',
      bodyId: 'body-slot-pane-content',
      collapseId: 'collapse-pane-content',
      gripId: 'move-pane-content',
      stripId: 'resize-pane-content',
    })
    const ids = runtime.listTargets().nodes.map((node) => node.cssId ?? node.propsId)
    for (const id of ['pane-content', 'pane-head-pane-content', 'body-slot-pane-content', 'collapse-pane-content', 'move-pane-content', 'title-slot-pane-content', 'resize-pane-content', 'content-head', 'content-body', 'move-pane-content-top', 'move-pane-content-bottom', 'move-pane-content-left', 'move-pane-content-right']) {
      expect(ids, `the template and the content both stand: ${id}`).toContain(id)
    }
    // **THE HEAD'S ORDER AND THE DROPS' POSITION ARE THE TEMPLATE'S OWN FACTS** (`D-475`): the title slot stands INSIDE the
    // grip, after the glyph, so a `top`/`bottom` pane reads `⠿ Title` with the collapse control at the row's end; and each
    // drop authors `position: fixed`, without which the press's `inset` windows measure `0×0` and a release resolves no
    // drop. Both were measured on the running foundation app before they were rows here.
    const grip = runtime.elementForNodeId('move-pane-content') as { readonly parent?: unknown } | null
    const title = runtime.elementForNodeId('title-slot-pane-content') as { readonly parent?: unknown } | null
    expect(title?.parent, 'the title slot is the grip\'s child, not the head row\'s sibling').toBe(grip)
    const headEl = runtime.elementForNodeId('pane-head-pane-content') as { readonly children?: ArrayLike<unknown> } | null
    expect(headEl?.children?.[0], 'the grip is the head row\'s first child').toBe(grip)
    expect(headEl?.children?.[1], 'the collapse control stands after the grip').toBe(runtime.elementForNodeId('collapse-pane-content'))
    for (const zone of ['top', 'bottom', 'left', 'right']) {
      const drop = runtime.elementForNodeId(`move-pane-content-${zone}`) as { readonly style?: { readonly cssText?: unknown } } | null
      expect(String(drop?.style?.cssText), `the ${zone} drop is positioned, so the press's inset box resolves`).toContain('position: fixed')
    }
  })

  it('M-18(x) · A RE-LOADED PANE AFFORDANCE IS WIRED ON ITS FIRST PRESS, NOT BY A PAGE-WIDE RE-BIND (`D-480`)', () => {
    installShim()
    const runtime = new Runtime({ mount: mountEl() as never, envelope: demoEnvelope() })
    runtime.bootstrap()
    const head = { type: 'div', css: { id: 'lazy-head' }, props: { id: 'lazy-head' } }
    const body = { type: 'div', css: { id: 'lazy-body' }, props: { id: 'lazy-body' } }
    const records = [
      { module: 'lazy-module', contribution: { parent: 'title-slot-pane-lazy', nodes: [head] } },
      { module: 'lazy-module', contribution: { parent: 'body-slot-pane-lazy', nodes: [body] } },
    ]
    const router = {
      contributions: () => records,
      actions: () => [],
      modules: () => ['lazy-module'],
    } as unknown as CapabilityRouter
    const declaration = { paneId: 'pane-lazy', zone: 'top', head: 'lazy-head', body: 'lazy-body' }
    composePaneTemplates(runtime, router, [{ module: 'lazy-module', pane: declaration }])
    runtime.contribute(records.map((record) => record.contribution))
    composePaneCensus(router, [{ module: 'lazy-module', pane: declaration }])
    const grip = runtime.elementForNodeId('move-pane-lazy') as unknown as {
      readonly listeners?: Record<string, ((event: unknown) => void)[]>
      dispatchEvent?: (event: unknown) => boolean
    } | null
    expect(grip).not.toBeNull()
    expect((grip?.listeners?.['pointerdown'] ?? []), 'the grip starts with no drag listener, as a re-loaded element does').toHaveLength(0)
    const documentHandlers = new Map<string, ((event: unknown) => void)[]>()
    const previousDocument = (globalThis as Record<string, unknown>)['document']
    ;(globalThis as Record<string, unknown>)['document'] = {
      addEventListener: (type: string, handler: (event: unknown) => void): void => {
        const held = documentHandlers.get(type)
        if (held === undefined) documentHandlers.set(type, [handler])
        else held.push(handler)
      },
    }
    const replayed: unknown[] = []
    class ReplayPointerEvent {
      readonly type: string
      constructor(type: string) { this.type = type }
    }
    const previousPointerEvent = (globalThis as Record<string, unknown>)['PointerEvent']
    ;(globalThis as Record<string, unknown>)['PointerEvent'] = ReplayPointerEvent
    if (grip !== null) {
      grip.dispatchEvent = (event: unknown): boolean => {
        replayed.push(event)
        return true
      }
    }
    installLazyPaneAffordances(runtime as unknown as Runtime, { rebindOne: () => false })
    const press = documentHandlers.get('pointerdown')?.[0]
    expect(press, 'the one document-level press listener is installed').toBeDefined()
    press?.({
      isTrusted: true,
      target: grip,
      clientX: 1,
      clientY: 2,
      button: 0,
      buttons: 1,
      pointerId: 1,
      pointerType: 'mouse',
      isPrimary: true,
      stopPropagation: () => undefined,
    })
    expect((grip?.listeners?.['pointerdown'] ?? []), 'the pressed grip is the one element wired').not.toHaveLength(0)
    expect(replayed, 'the press is replayed once so the first gesture still runs').toHaveLength(1)
    ;(globalThis as Record<string, unknown>)['document'] = previousDocument
    ;(globalThis as Record<string, unknown>)['PointerEvent'] = previousPointerEvent
  })

  it('M-18(vi) · THE COMPOSED STRIP IS A GESTURE ADDRESS — the derivation answers `resize-<paneId>`, the authored literals stay first, and the composition attaches it AFTER the recomposition (`D-384` B2)', () => {
    installShim()
    const runtime = new Runtime({ mount: mountEl() as never, envelope: demoEnvelope() })
    runtime.bootstrap()
    // THE COMPOSITION STANDS BEFORE THE PANE DOES — the `S-26` second instant this stage is about.
    const gutter = startGutterAffordance(runtime)
    const before = paneGestureAddresses()
    // **NO AUTHORED LITERAL STANDS** (`D-392`, D2b-2): every strip the app renders is the composed census's, so the list is
    // the derivation's whole answer (`PANE_DRAG_HANDLES` is empty) and nothing here is a prefix.
    // **NO AUTHORED LITERAL STANDS AT ALL SINCE `D-398`** (`PANE_DRAG_HANDLES` is empty): every strip the app renders is the
    // composed census's, and earlier rows in this file have composed panes — so the list is the DERIVATION's whole answer.
    expect(before.every((entry) => !entry.handleId.includes('vertical') || entry.handleId.startsWith('resize-')), 'no entry is an AUTHORED literal').toBe(true)
    expect(before.map((entry) => entry.handleId), 'and no composed pane has this row\'s strip yet').not.toContain('resize-pane-gesture')
    // THE PANE ARRIVES: the host's template, then the module's two content records.
    const head = { type: 'div', css: { id: 'gesture-head' }, props: { id: 'gesture-head' } }
    const body = { type: 'div', css: { id: 'gesture-body' }, props: { id: 'gesture-body' } }
    const records = [
      { module: 'gesture-module', contribution: { parent: 'title-slot-pane-gesture', nodes: [head] } },
      { module: 'gesture-module', contribution: { parent: 'body-slot-pane-gesture', nodes: [body] } },
    ]
    const router = { contributions: () => records, actions: () => [], modules: () => ['gesture-module'] } as unknown as CapabilityRouter
    const pane = { paneId: 'pane-gesture', zone: 'top', head: 'gesture-head', body: 'gesture-body' }
    expect(composePaneTemplates(runtime, router, [{ module: 'gesture-module', pane }])).toEqual(['pane-gesture'])
    runtime.contribute(records.map((record) => record.contribution))
    expect(composePaneCensus(router, [{ module: 'gesture-module', pane }]).added).toEqual(['pane-gesture'])
    // THE DERIVATION, NOT A SNAPSHOT: the same call answers the new entry, with the pane's own key and the right-edge sign.
    expect(paneGestureAddresses().filter((entry) => entry.paneId === 'pane-gesture')).toEqual([{ handleId: 'resize-pane-gesture', paneId: 'pane-gesture', sign: 1 }])
    // AND THE COMPOSITION'S SECOND INSTANT ATTACHES IT — `attach()` answered, so the strip is not the inert handle `D-117` names.
    const rebound = gutter.rebindAll().filter((reading) => reading.handleId === 'resize-pane-gesture')
    expect(rebound.at(-1), 'the composed strip is attached to its pane record').toEqual({ handleId: 'resize-pane-gesture', paneId: 'pane-gesture', subject: 'pane', attached: true })
  })

  it('M-18(vii) · NO STRIP IS ADDRESSED TWICE — the derivation answers one entry per composed pane and the list\'s ids are unique (`D-384`, the dedupe; `D-392` emptied the literals)', () => {
    // **THE LITERALS ARE GONE** (`D-392`, D2b-2), so the dedupe's old subject (a legacy strip already in the authored list) has
    // no instance. What remains is the invariant it protected: the derivation must answer ONE entry per strip id, whatever a
    // legacy forest or a template contributes — a repeated id would hand one strip two closures.
    const forest = paneForest('pane-legacy', 'top') as Record<string, unknown>
    const children = [...(forest['children'] as readonly Record<string, unknown>[]), { type: 'div', css: { id: 'legacy-strip', classes: ['gutter-handle'] }, props: { id: 'legacy-strip', axis: 'legacy-strip' } }]
    const legacy = { ...forest, children }
    const router = { contributions: () => [{ module: 'fixture-module', contribution: { parent: 'top', nodes: [legacy] } }], actions: () => [], modules: () => ['fixture-module'] } as unknown as CapabilityRouter
    const runtime = boot({ parent: 'top', nodes: [legacy] })
    expect(composePaneTemplates(runtime, router, [{ module: 'fixture-module', pane: declaration('pane-legacy') }]), 'a legacy forest is never templated').toEqual([])
    composePaneCensus(router, [{ module: 'fixture-module', pane: declaration('pane-legacy') }])
    expect(composedPaneCensus().get('pane-legacy')?.stripId, 'the census answers the authored strip').toBe('legacy-strip')
    const addresses = paneGestureAddresses()
    expect(addresses.filter((entry) => entry.handleId === 'legacy-strip'), 'the legacy strip is named ONCE').toEqual([{ handleId: 'legacy-strip', paneId: 'pane-legacy', sign: 1 }])
    expect(new Set(addresses.map((entry) => entry.handleId)).size, 'and NO id is carried twice across the whole list').toBe(addresses.length)
  })

  it('M-18(viii) · THE HOST`S TEMPLATE LEAVES WITH ITS PANE — the router answers only the module`s authored ids, so the withdrawal names the chrome and its slots` content (`D-384`)', () => {
    installShim()
    const runtime = new Runtime({ mount: mountEl() as never, envelope: demoEnvelope() })
    runtime.bootstrap()
    const head = { type: 'div', css: { id: 'leave-head' }, props: { id: 'leave-head' } }
    const body = { type: 'div', css: { id: 'leave-body' }, props: { id: 'leave-body' } }
    const records = [
      { module: 'leave-module', contribution: { parent: 'title-slot-pane-leave', nodes: [head] } },
      { module: 'leave-module', contribution: { parent: 'body-slot-pane-leave', nodes: [body] } },
    ]
    const router = { contributions: () => records, actions: () => [], modules: () => ['leave-module'] } as unknown as CapabilityRouter
    const pane = { paneId: 'pane-leave', zone: 'top', head: 'leave-head', body: 'leave-body' }
    composePaneTemplates(runtime, router, [{ module: 'leave-module', pane }])
    runtime.contribute(records.map((record) => record.contribution))
    composePaneCensus(router, [{ module: 'leave-module', pane }])
    const live = (): readonly string[] => runtime.listTargets().nodes
      .flatMap((node) => [node.cssId, node.propsId])
      .filter((id): id is string => id !== undefined)
    expect(live(), 'the template and the content stand before the withdrawal').toEqual(expect.arrayContaining(['pane-leave', 'resize-pane-leave', 'leave-head', 'leave-body']))
    expect(paneGestureAddresses().filter((entry) => entry.paneId === 'pane-leave'), 'and the strip is an address').toHaveLength(1)
    // THE TWO CALLS THE ROSTER'S INVERSE MAKES, IN ITS ORDER (`D-384`): the host chrome first, then the map.
    expect(withdrawPaneTemplate(runtime, 'pane-leave').length, 'the withdrawal names what it removed').toBeGreaterThan(0)
    forgetComposedPane('pane-leave')
    const after = live()
    for (const id of ['pane-leave', 'pane-head-pane-leave', 'move-pane-leave', 'collapse-pane-leave', 'title-slot-pane-leave', 'body-slot-pane-leave', 'resize-pane-leave', 'leave-head', 'leave-body']) {
      expect(after, `the node left the document: ${id}`).not.toContain(id)
    }
    expect(nodeIdForPane('pane-leave'), 'and the census answers `null`').toBeNull()
    expect(paneGestureAddresses().filter((entry) => entry.paneId === 'pane-leave'), 'and no gesture addresses the withdrawn pane').toEqual([])
  })

  it('M-18(ix) · THE DECLARATION SET IS LIVE — a pane whose module installs after the composition is composed by the NEXT turn (`D-389`, A0/A0b)', () => {
    installShim()
    const runtime = new Runtime({ mount: mountEl() as never, envelope: demoEnvelope() })
    runtime.bootstrap()
    const client = `function (ctx) {
      ctx.graph({"parent":"title-slot-pane-late","nodes":[{"type":"div","css":{"id":"late-head"},"props":{"id":"late-head"}}]});
      ctx.graph({"parent":"body-slot-pane-late","nodes":[{"type":"div","css":{"id":"late-body"},"props":{"id":"late-body"}}]});
    }`
    const router = new CapabilityRouter()
    expect(router.registerModule('late-module', client).registered).toBe(true)
    // THE BOOT'S SNAPSHOT: no declaration for this module, so the template cannot compose and the content's slots are absent.
    const first = startModuleShape(runtime, router, 'late-module', [])
    expect(first.added, 'the content has nowhere to stand: both payloads are skipped for absent slots').toEqual([])
    expect(composedPaneCensus().has('pane-late'), 'and no pane answers').toBe(false)
    expect(paneGestureAddresses().filter((entry) => entry.paneId === 'pane-late'), 'no strip is an address').toEqual([])
    // THE CENSUS'S OWN DERIVATION, which the frame path and the reconcile both read now.
    const fresh = paneDeclarationsOf({
      modules: [{ name: 'late-module', capabilities: { panes: [{ paneId: 'pane-late', zone: 'top', head: 'late-head', body: 'late-body' }] } }],
      loaded: ['late-module'],
    })
    expect(fresh, 'the loaded row answers its one pane').toEqual([{ module: 'late-module', pane: { paneId: 'pane-late', zone: 'top', head: 'late-head', body: 'late-body' } }])
    // THE ADD HALF: the next turn composes the template, then the content, then the census.
    startModuleShape(runtime, router, 'late-module', fresh)
    expect(composedPaneCensus().get('pane-late'), 'the pane answers, with the host\'s derived ids').toEqual({
      paneId: 'pane-late',
      nodeId: 'pane-late',
      headId: 'pane-head-pane-late',
      bodyId: 'body-slot-pane-late',
      collapseId: 'collapse-pane-late',
      gripId: 'move-pane-late',
      stripId: 'resize-pane-late',
    })
    expect(paneGestureAddresses().filter((entry) => entry.paneId === 'pane-late'), 'and its strip joins the gesture list').toEqual([{ handleId: 'resize-pane-late', paneId: 'pane-late', sign: 1 }])
    const ids = runtime.listTargets().nodes.flatMap((node) => [node.cssId, node.propsId])
    expect(ids, 'the module\'s content stands in the slots').toEqual(expect.arrayContaining(['late-head', 'late-body']))
    // THE DERIVATION IS TOTAL: an unloaded row and an absent shape are the empty list, never a throw.
    expect(paneDeclarationsOf({ modules: [{ name: 'late-module', capabilities: { panes: [{ paneId: 'pane-late', head: 'x', body: 'y' }] } }], loaded: [] })).toEqual([])
    expect(paneDeclarationsOf({})).toEqual([])
  })

  it('M-18(x) · THE TEMPLATE SET IS LIVE TOO — a module that installs after boot seats the templates it declares, and an unchanged set costs no re-seat (`D-404`)', () => {
    // **THE DERIVATION** (`D-404`, the `D-389` rule one family over): the boot array was read once, so a late module's
    // templates never reached the stage table. The reader below is the ONE both the frame path and the reconcile use.
    const shape = {
      modules: [
        { name: 'late-module', capabilities: { templates: [{ label: 'Late', target: 'late-page', key: 'late', stage: 'late-stage' }] } },
        { name: 'other-module', capabilities: { templates: [{ label: 'Other', target: 'other-page', key: 'other', stage: 'other-stage' }] } },
      ],
      loaded: ['late-module', 'other-module'],
    }
    expect(templateDeclarationsOf(shape), 'the loaded rows answer their templates, in row order').toEqual([
      { label: 'Late', target: 'late-page', key: 'late', stage: 'late-stage' },
      { label: 'Other', target: 'other-page', key: 'other', stage: 'other-stage' },
    ])
    // **AN UNLOADED ROW ANSWERS NOTHING** (`AN-33`): the list is the LOADED set's, exactly as the boot's was, or a disabled
    // module's tab template would re-seat after its module left the census.
    expect(templateDeclarationsOf({ modules: shape.modules, loaded: ['other-module'] }), 'a loaded filter is not decoration').toEqual([
      { label: 'Other', target: 'other-page', key: 'other', stage: 'other-stage' },
    ])
    expect(templateDeclarationsOf({}), 'and an absent shape is the empty list, never a throw').toEqual([])
    // **THE GUARD IS THE READING** (`D-404`): the derivation answers a fresh array every call, so the wiring compares a KEY.
    // Same set → same key (no re-seat); a relabel, a retarget, a new key or a different order → a different key (re-seat).
    const base = templateDeclarationsOf(shape)
    expect(templateSetKey(templateDeclarationsOf(shape)), 'the same set reads the same key on a second read').toBe(templateSetKey(base))
    const relabelled = templateDeclarationsOf({ modules: [{ name: 'late-module', capabilities: { templates: [{ label: 'Later', target: 'late-page', key: 'late', stage: 'late-stage' }] } }], loaded: ['late-module'] })
    expect(templateSetKey(relabelled), 'a label move is a change: the realm record paints the label').not.toBe(templateSetKey(base))
    const retargeted = templateDeclarationsOf({ modules: [{ name: 'late-module', capabilities: { templates: [{ label: 'Late', target: 'elsewhere', key: 'late', stage: 'late-stage' }] } }], loaded: ['late-module'] })
    expect(templateSetKey(retargeted), 'and so is a target move').not.toBe(templateSetKey(base))
    // **AND THE WIRING IS NOT THE BOOT'S ANY MORE** — read off the source the way `PM-1` reads a relation it cannot execute:
    // the array is a `let`, both instants re-derive it, and the boot's one-shot literal is absent.
    const source = readFileSync(new URL('../../../src/renderer/renderer.ts', import.meta.url), 'utf8')
    expect(source.includes('let templateDeclarations = templateDeclarationsOf('), 'the set is a `let`, seeded by the one derivation').toBe(true)
    expect(source.includes('const templateDeclarations = censusRows.flatMap('), 'and the boot\'s one-shot literal is GONE, not shadowed').toBe(false)
    expect(source.split('templateDeclarations = templateDeclarationsOf(').length - 1, 'three reads: the boot seed, the frame path and the census reconcile').toBe(3)
  })

  it('M-18(xi) · A MODULE ZONE’S DECLARED AXIS REACHES THE STRIP’S FORM — `horizontal` (side by side) is the vertical strip, and an absent axis keeps the measured fallback (`D-410`)', () => {
    const shape = {
      modules: [
        { name: 'zones-module', capabilities: { zones: [{ zoneId: 'row-zone', size: 100, axis: 'horizontal' as const }, { zoneId: 'column-zone', size: 100, axis: 'vertical' as const }, { zoneId: 'bare-zone', size: 100 }] } },
        { name: 'other-module', capabilities: { zones: [{ zoneId: 'other-zone', size: 100, axis: 'vertical' as const }] } },
      ],
      loaded: ['zones-module', 'other-module'],
    }
    expect(zoneAxisOf(shape, 'row-zone'), 'a horizontal zone (panes side by side) drags a WIDTH').toBe('horizontal')
    expect(zoneAxisOf(shape, 'column-zone'), 'a vertical zone (panes stacked) drags a HEIGHT').toBe('vertical')
    expect(zoneAxisOf(shape, 'bare-zone'), 'a declaration that states no axis answers `null`, and the composition keeps the fallback').toBeNull()
    expect(zoneAxisOf(shape, 'nobody-zone'), 'a zone nobody declares answers `null`').toBeNull()
    expect(zoneAxisOf({ modules: shape.modules, loaded: ['other-module'] }, 'row-zone'), 'an UNLOADED row answers nothing (`AN-33`)').toBeNull()
    expect(zoneAxisOf({}, 'row-zone'), 'and an absent shape is total').toBeNull()
  })

})
