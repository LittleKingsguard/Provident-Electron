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
import { composePaneCensus, composePaneTemplates, composedPaneCensus, nodeIdForPane, headIdForPane, bodyIdForPane } from '../../../src/renderer/renderer.js'
import { installShim, mountEl } from '../../../src/shared/dom-shim.js'
import { demoEnvelope } from '../../../src/shared/demo-envelope.js'
import { Runtime } from '../../../src/renderer/runtime.js'
import workspace from '../../../src/modules/workspace/index.js'
import { demoContribution, demoContributions, workspaceContributions } from '../../demo-contents-fixture.js'

const PRE_MOVE_IDS = [
  'tabs-landing-page', 'counter-card', 'counter', 'inc', 'dec', 'reset',
  // **THE GUTTER PANE'S FOREST IS THE HOST'S NOW** (`D-392`, D2b-2): the card keeps its ZONE, the pane's title and body content
  // and the read-out — the container, head row, grip and drops, collapse and strip are `composePaneTemplates`'.
  'gutter-card', 'gutter-zone', 'gutter-head', 'gutter-body', 'gutter-target', 'gutter-status',
  // **THE INSPECTOR'S CONTENT, NOT ITS CHROME** (`D-399`, D1b): its title and body are the module's; the container, head row,
  // grip and drops, collapse and strip are the host template's.
  'inspector-head', 'inspector-body',
  'echo-card', 'echo-input', 'echo-out', 'theme-card', 'theme-dark', 'theme-light', 'theme-setting',
  'tabs-error-page',
] as const
const PRE_MOVE_HANDLERS = [
  // **THE PANE PAIRS ARE THE HOST TEMPLATE'S NOW** (`D-399`): the module authors no gutter or inspector handler; the pages',
  // counter's, echo's and theme's remain.
  'tabs-landing-page-open', 'inc', 'dec', 'reset', 'echo', 'theme-set', 'tabs-error-page-open',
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

const paneDeclaration = (): PaneDeclaration => (workspace.capabilities.panes ?? [])[0] as PaneDeclaration

describe('demo-contents · the acceptance conversion (`S-27`, `D-328`)', () => {
  it('M-27(i) · THE STAGE PANE\'S ANSWERS ARE THE HOST\'S DERIVED IDS — the module declares it in its own zone and the template composes the chrome (`D-392`, D2b-2)', () => {
    installShim()
    const runtime = new Runtime({ mount: mountEl() as never, envelope: demoEnvelope() })
    runtime.bootstrap()
    const router = new CapabilityRouter()
    expect(router.registerModule('workspace', workspace.client).registered).toBe(true)
    const declaration = paneDeclaration()
    // **THE MODULE'S OWN NODES FIRST** (`D-393`'s order): the pane stands in the module's own zone, so the zone node must land
    // before the chrome composes — and the template before the content can stand in its slots.
    runtime.contribute(workspaceContributions)
    expect(composePaneTemplates(runtime, router, [{ module: 'workspace', pane: declaration }]), 'the host composes the pane\'s chrome').toEqual([DEFAULT_PANE_ID])
    const census = composePaneCensus(router, [{ module: 'workspace', pane: declaration }])
    expect(census.refused, 'the module\'s content carries the declared head and body and the host\'s chrome stands').toEqual([])
    expect(census.added).toEqual([DEFAULT_PANE_ID])
    const entry = composedPaneCensus().get(DEFAULT_PANE_ID)
    expect(entry).toEqual({
      paneId: DEFAULT_PANE_ID,
      nodeId: DEFAULT_PANE_ID,
      headId: `pane-head-${DEFAULT_PANE_ID}`,
      bodyId: `body-slot-${DEFAULT_PANE_ID}`,
      collapseId: `collapse-${DEFAULT_PANE_ID}`,
      gripId: `move-${DEFAULT_PANE_ID}`,
      stripId: `resize-${DEFAULT_PANE_ID}`,
    })
    expect(nodeIdForPane(DEFAULT_PANE_ID), 'the container is the record\'s own id (`D-385`)').toBe(DEFAULT_PANE_ID)
    expect(headIdForPane(DEFAULT_PANE_ID), 'the status write\'s head row is the host\'s').toBe(`pane-head-${DEFAULT_PANE_ID}`)
    expect(bodyIdForPane(DEFAULT_PANE_ID), 'and the scroll paint\'s body is the host\'s slot').toBe(`body-slot-${DEFAULT_PANE_ID}`)
    expect(declaration.zone, 'the declaration names the module\'s own zone').toBe('gutter-zone')
  })

  it('M-27(ii) · THE CENSUS IS EQUAL BY NAME, IN BOTH DIRECTIONS — ids and the authored handler names', () => {
    // **EVERY PAYLOAD** (`D-392`): the pages under `demo-contents` and the pane's title/body under the host's slots.
    // **THE PAGE A BOOT RENDERS IS BOTH MODULES'** (`D-474`): the sample's pages and the foundation workspace's
    // pane/zone management. The pre-move id set is compared against the union.
    const nodes = [...demoContributions, ...workspaceContributions].flatMap((payload) => payload.nodes) as readonly Shape[]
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
    expect(carriers, 'NO content node names the record (`D-392`): the census\'s operand is the host template\'s container').toBe(0)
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
    for (const name of ['tabs-landing-page-open', 'tabs-error-page-open']) {
      const entry = bodies.find((row) => row.name === name)
      expect(entry?.body, `'${name}' is the declared no-op the wiring installs over`).toContain('void ctx')
    }
  })

  it('M-27(iv) · ONE AUTHOR PER ADDRESS — the foundation stops declaring `pane-a`, and a second declaration is refused by name', () => {
    expect(DECLARED_PANE_IDS, 'the stage pane left the foundation\'s set at `S-27`').not.toContain(DEFAULT_PANE_ID)
    const carriers = [
      { name: 'workspace', capabilities: { panes: [paneDeclaration()] } },
      { name: 'shadowing-workspace', capabilities: { panes: [{ paneId: DEFAULT_PANE_ID, head: 'x-head', body: 'x-body' }] } },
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
