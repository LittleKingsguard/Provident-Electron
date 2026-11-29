// tests/integration/demo-contents/conversion.test.ts — `M-27`, the row `S-27` files (`docs/L3/demo-contents/design.md` §5).
// UNMARKED and GATING (`D-40`). GRAIN: INTEGRATION (`D-324`) — the declaration, the client's contribution and the census in
// one process; the rendered pages and the counter are the live legs' (`AL-1`, `AL-2`, `AL-10`).
//
// **THE PRE-MOVE SET IS A FIXTURE, TAKEN BEFORE THE MOVE**: the ids and handler names below were read off
// `demoEnvelope()`'s two terminal pages at `16bd8e9`, immediately before the foundation's section was replaced by the
// `demo-contents` placeholder (`D-328`). The set is compared BY NAME in both directions.
import { describe, expect, it } from 'vitest'

import { createRegistry, declarationsOf } from '../../../src/shared/registry/index.js'
import { DECLARED_PANE_IDS, DECLARED_ZONE_IDS, DEFAULT_PANE_ID } from '../../../src/shared/view-shape.js'
import { TOOL_GROUP_IDS, type PaneDeclaration } from '../../../src/shared/types.js'
import { CapabilityRouter } from '../../../src/renderer/extensions.js'
import { composePaneCensus, composedPaneCensus, nodeIdForPane, headIdForPane, bodyIdForPane } from '../../../src/renderer/renderer.js'
import manifest from '../../../src/modules/demo/index.js'
import { demoContribution } from '../../demo-contents-fixture.js'

const PRE_MOVE_IDS = [
  'tabs-landing-page', 'counter-card', 'counter', 'inc', 'dec', 'reset',
  'gutter-card', 'gutter-pane', 'gutter-head', 'gutter-grab',
  'gutter-grab-top', 'gutter-grab-bottom', 'gutter-grab-left', 'gutter-grab-right',
  'gutter-collapse', 'gutter-body', 'gutter-horizontal', 'gutter-target', 'gutter-status',
  'echo-card', 'echo-input', 'echo-out', 'theme-card', 'theme-dark', 'theme-light', 'theme-setting',
  'tabs-error-page',
] as const
const PRE_MOVE_HANDLERS = [
  'tabs-landing-page-open', 'inc', 'dec', 'reset', 'pane-move', 'pane-collapse',
  'gutter-drag', 'echo', 'theme-set', 'tabs-error-page-open',
] as const

interface Shape {
  readonly css?: { readonly id?: string }
  readonly props?: Readonly<Record<string, unknown>>
  readonly handlers?: readonly { readonly name?: string }[]
  readonly children?: readonly Shape[]
}
const walk = (node: Shape, visit: (node: Shape) => void): void => {
  visit(node)
  for (const child of node.children ?? []) walk(child, visit)
}

const paneDeclaration = (): PaneDeclaration => (manifest.capabilities.panes ?? [])[0] as PaneDeclaration

describe('demo-contents · the acceptance conversion (`S-27`, `D-328`)', () => {
  it('M-27(i) · THE STAGE PANE\'S FIVE IDS RESOLVE FROM THE MODULE', () => {
    const router = new CapabilityRouter()
    expect(router.registerModule('demo', manifest.client).registered).toBe(true)
    const census = composePaneCensus(router, [{ module: 'demo', pane: paneDeclaration() }])
    expect(census.refused, 'the forest carries every id the declaration names and the two control classes').toEqual([])
    expect(census.added).toEqual([DEFAULT_PANE_ID])
    const entry = composedPaneCensus().get(DEFAULT_PANE_ID)
    expect(entry?.nodeId, 'the CONTAINER is found by `props.pane`').toBe('gutter-pane')
    expect(entry?.headId).toBe('gutter-head')
    expect(entry?.bodyId).toBe('gutter-body')
    expect(entry?.collapseId).toBe('gutter-collapse')
    expect(entry?.gripId).toBe('gutter-grab')
    expect(nodeIdForPane(DEFAULT_PANE_ID)).toBe('gutter-pane')
    expect(headIdForPane(DEFAULT_PANE_ID)).toBe('gutter-head')
    expect(bodyIdForPane(DEFAULT_PANE_ID)).toBe('gutter-body')
  })

  it('M-27(ii) · THE CENSUS IS EQUAL BY NAME, IN BOTH DIRECTIONS — ids and the ten handler names', () => {
    const nodes = demoContribution.nodes as readonly Shape[]
    const ids = new Set<string>()
    const handlers = new Set<string>()
    for (const node of nodes) walk(node, (n) => {
      if (typeof n.css?.id === 'string') ids.add(n.css.id)
      for (const h of n.handlers ?? []) if (typeof h.name === 'string') handlers.add(h.name)
    })
    expect(ids, 'every pre-move id stands and no id is invented').toEqual(new Set(PRE_MOVE_IDS))
    expect(handlers, 'the ten authored handler names, and no eleventh').toEqual(new Set(PRE_MOVE_HANDLERS))
    // THE PANE'S OWN OPERAND IS THE ONE AUTHORED ADDITION (`ASM-DC-3`).
    let carriers = 0
    for (const node of nodes) walk(node, (n) => { if (n.props?.['pane'] === DEFAULT_PANE_ID) carriers += 1 })
    expect(carriers, 'the container, the four drops and the collapse control name the record').toBe(6)
  })

  it('M-27(iii) · THE BODIES MOVED AND THE ACTS DID NOT — the counter\'s writes are the module\'s strings, the names the wiring\'s', () => {
    const nodes = demoContribution.nodes as readonly Shape[]
    const bodies: { id: string; name: string; body: string }[] = []
    for (const node of nodes) walk(node, (n) => {
      for (const h of (n as { handlers?: readonly { name?: string; body?: string }[] }).handlers ?? []) {
        if (typeof h.name === 'string' && typeof h.body === 'string') bodies.push({ id: String(n.css?.id ?? ''), name: h.name, body: h.body })
      }
    })
    const inc = bodies.find((entry) => entry.name === 'inc')
    expect(inc?.body, 'the counter\'s increment is an authored FUNCTION STRING').toContain('function (ctx')
    expect(inc?.body.length ?? 0).toBeGreaterThan(0)
    // THE WIRING'S NO-OPS STAY NO-OPS: the pane's own pairs name the installs the wiring makes over them.
    for (const name of ['pane-move', 'pane-collapse', 'gutter-drag', 'tabs-landing-page-open']) {
      const entry = bodies.find((row) => row.name === name)
      expect(entry?.body, `'${name}' is the declared no-op the wiring installs over`).toContain('void ctx')
    }
  })

  it('M-27(iv) · ONE AUTHOR PER ADDRESS — the foundation stops declaring `pane-a`, and a second declaration is refused by name', () => {
    expect(DECLARED_PANE_IDS, 'the stage pane left the foundation\'s set at `S-27`').not.toContain(DEFAULT_PANE_ID)
    const carriers = [
      { name: 'demo', capabilities: { panes: [paneDeclaration()] } },
      { name: 'shadowing-demo', capabilities: { panes: [{ paneId: DEFAULT_PANE_ID, head: 'x-head', body: 'x-body' }] } },
    ]
    const composed = createRegistry(
      { pane: DECLARED_PANE_IDS, zone: DECLARED_ZONE_IDS, group: TOOL_GROUP_IDS, tool: [], placeholder: [] },
      carriers.flatMap((carrier) => declarationsOf(carrier as never)),
    )
    expect(composed.refused, 'the collision is a VALUE naming its subject').toEqual([
      { status: 'refused', reason: 'declaration-duplicate', subject: DEFAULT_PANE_ID },
    ])
  })
})
