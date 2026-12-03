// tests/integration/menus-module/conversion.test.ts — `M-26`, the row `S-26` files: the menus pane's conversion
// (`docs/L3/menus-module/design.md` §2's census table, §3's three parts, §5's four arms). UNMARKED and GATING (`D-40`).
//
// WHY INTEGRATION (`D-324`): the declaration, the client's contribution and the composed census are one process's facts.
// The rendered surface and a person's click are the live legs' (`AL-1`, `AL-6`, `AL-7`, `AL-10`), and this row claims
// nothing about them.
//
// **THE PRE-MOVE SET IS A FIXTURE, TAKEN BEFORE THE MOVE** (`S-26` §2's re-read rule): the ids, roles, labels and
// handled-role set below were read off `demoEnvelope()`'s `pane-menus` subtree at `e210a36`, immediately before the
// foundation's section was deleted. The set is compared BY NAME in both directions — an id lost, an id invented, a role
// added and a role dropped each red by its own value. A count is never asserted (a count is re-derived from the set).
import { describe, expect, it } from 'vitest'

import { createRegistry, declarationsOf } from '../../../src/shared/registry/index.js'
import { DECLARED_PANE_IDS, DECLARED_ZONE_IDS, MENUS_PANE_ID } from '../../../src/shared/view-shape.js'
import { TOOL_GROUP_IDS, type PaneDeclaration } from '../../../src/shared/types.js'
import { CapabilityRouter } from '../../../src/renderer/extensions.js'
import { installShim, mountEl } from '../../../src/shared/dom-shim.js'
import { demoEnvelope } from '../../../src/shared/demo-envelope.js'
import { Runtime } from '../../../src/renderer/runtime.js'
import {
  bodyIdForPane,
  composePaneCensus,
  composePaneTemplates,
  composedPaneCensus,
  headIdForPane,
  nodeIdForPane,
} from '../../../src/renderer/renderer.js'
import manifest from '../../../src/modules/menus/index.js'

/** **THE MODULE'S AUTHORED IDS AFTER `D-386` — FOUR, AND EVERY ONE IS CONTENT**: the title, the body content's root, the
 *  receipt carrier and the overlay's opener. The container, head row, grip, drops, collapse and strip are the HOST's
 *  (`composePaneTemplates`), so no chrome id stands in the module's contribution and the row asserts that absence.
 *  (`D-326`'s PRE-MOVE set is history now; the live set is what this row measures.) */
const AUTHORED_IDS = ['menus-head', 'menus-body', 'overlay-open', 'menus-receipt'] as const
/** The eighteen authored roles, in document order: the route's own two sets, unchanged. */
const PRE_MOVE_ROLES = [
  'quit',
  'undo',
  'redo',
  'cut',
  'copy',
  'paste',
  'delete',
  'selectall',
  'reload',
  'forcereload',
  'toggledevtools',
  'resetzoom',
  'zoomin',
  'zoomout',
  'togglefullscreen',
  'minimize',
  'zoom',
  'close',
] as const
/** The eleven the route admits — the ones that authored the shared handler pair; the seven refused carry none. */
const PRE_MOVE_HANDLED = [
  'undo', 'redo', 'cut', 'copy', 'paste', 'delete', 'selectall',
  'resetzoom', 'zoomin', 'zoomout', 'togglefullscreen',
] as const

interface Shape {
  readonly css?: { readonly id?: string; readonly classes?: readonly string[] }
  readonly props?: Readonly<Record<string, unknown>>
  readonly content?: unknown
  readonly handlers?: readonly { readonly name?: string; readonly event?: string }[]
  readonly children?: readonly Shape[]
}

const walk = (node: Shape, visit: (node: Shape) => void): void => {
  visit(node)
  for (const child of node.children ?? []) walk(child, visit)
}

/** **THE TWO CONTRIBUTIONS THE MODULE'S CLIENT REGISTERS, COMPOSED IN THE ORDER A BOOT USES** (`D-386`): the module's
 *  content stands under the HOST's two slots, so the template is composed FIRST (as `startModuleShape` does), then the
 *  records, then the census. Driven through the REAL router, so the evaluated client is the subject and not a copy. */
const contributed = (): {
  readonly runtime: Runtime
  readonly router: CapabilityRouter
  readonly nodes: readonly Shape[]
  readonly records: ReturnType<CapabilityRouter['contributions']>
  readonly census: ReturnType<typeof composePaneCensus>
} => {
  installShim()
  const runtime = new Runtime({ mount: mountEl() as never, envelope: demoEnvelope() })
  runtime.bootstrap()
  const router = new CapabilityRouter()
  const answer = router.registerModule('menus', manifest.client as string)
  expect(answer.registered, 'the module\'s client half evaluates as a string payload').toBe(true)
  const records = router.contributions()
  expect(records.length, 'the title and the body content are TWO contributions, under two host slots').toBe(2)
  expect(records.map((record) => record.contribution.parent), 'the two slots the host composed').toEqual(['title-slot-pane-menus', 'body-slot-pane-menus'])
  const declaration = paneDeclaration()
  composePaneTemplates(runtime, router, [{ module: 'menus', pane: declaration }])
  runtime.contribute(records.map((record) => record.contribution))
  const census = composePaneCensus(router, [{ module: 'menus', pane: declaration }])
  const nodes: Shape[] = records.flatMap((record) => record.contribution.nodes as readonly Shape[])
  return { runtime, router, nodes, records, census }
}

const idsOf = (nodes: readonly Shape[]): string[] => {
  const ids: string[] = []
  for (const node of nodes) walk(node, (n) => { if (typeof n.css?.id === 'string') ids.push(n.css.id) })
  return ids
}
const rolesOf = (nodes: readonly Shape[]): string[] => {
  const roles: string[] = []
  for (const node of nodes) walk(node, (n) => { if (typeof n.props?.['role'] === 'string') roles.push(n.props['role'] as string) })
  return roles
}
const handledRolesOf = (nodes: readonly Shape[]): string[] => {
  const roles: string[] = []
  for (const node of nodes) {
    walk(node, (n) => {
      const role = n.props?.['role']
      if (typeof role !== 'string') return
      if ((n.handlers ?? []).some((handler) => handler.name === 'menu-item' && handler.event === 'click')) roles.push(role)
    })
  }
  return roles
}

const paneDeclaration = (): PaneDeclaration => {
  const panes = manifest.capabilities.panes ?? []
  expect(panes.length, 'the manifest declares ONE pane').toBe(1)
  return panes[0] as PaneDeclaration
}

describe('menus-module · the acceptance conversion (`S-26`, `D-326`; the content-only shape `D-386`)', () => {
  it('M-26(i) · THE PANE\'S FIVE ANSWERS ARE THE HOST\'S DERIVED IDS, AND ITS CONTENT IS THE MODULE\'S TWO SLOTS (`D-386`)', () => {
    const { census, nodes } = contributed()
    expect(census.refused, 'no refusal: the host composed the chrome and the module contributed both slots').toEqual([])
    expect(census.added, 'the pane joins the composed set').toEqual([MENUS_PANE_ID])
    const entry = composedPaneCensus().get(MENUS_PANE_ID)
    expect(entry, 'the five answers plus the strip, all the host\'s').toEqual({
      paneId: MENUS_PANE_ID,
      nodeId: 'pane-menus',
      headId: 'pane-head-pane-menus',
      bodyId: 'body-slot-pane-menus',
      collapseId: 'collapse-pane-menus',
      gripId: 'move-pane-menus',
      stripId: 'resize-pane-menus',
    })
    // THE TWO LOOKUPS ANSWER FROM THE COMPOSED SET: the foundation's literal tables do not carry this pane.
    expect(nodeIdForPane(MENUS_PANE_ID), 'the container keeps the record\'s address (`D-385`)').toBe('pane-menus')
    expect(headIdForPane(MENUS_PANE_ID), 'the status write\'s head lookup').toBe('pane-head-pane-menus')
    expect(bodyIdForPane(MENUS_PANE_ID), 'and the scroll paint\'s body lookup').toBe('body-slot-pane-menus')
    // **AND THE MODULE AUTHORS NO CHROME OPERAND**: `props.pane` stands on the host's container only, never in the content.
    let moduleCarriers = 0
    for (const node of nodes) walk(node, (n) => { if (n.props?.['pane'] === MENUS_PANE_ID) moduleCarriers += 1 })
    expect(moduleCarriers, 'no content node names the record: the census operand is the host\'s').toBe(0)
  })

  it('M-26(ii) · THE MODULE\'S AUTHORED SET IS ITS CONTENT, BY NAME IN BOTH DIRECTIONS — ids, roles and the handled eleven', () => {
    const { nodes } = contributed()
    expect(new Set(idsOf(nodes)), 'the module authors FOUR ids, all content, and invents none').toEqual(new Set(AUTHORED_IDS))
    expect(new Set(rolesOf(nodes)), 'every authored role stands and none is invented').toEqual(new Set(PRE_MOVE_ROLES))
    expect(new Set(handledRolesOf(nodes)), 'the shared `menu-item` pair stands on exactly the eleven the route admits').toEqual(new Set(PRE_MOVE_HANDLED))
    // AND THE LABELS ARE THE BYTES THE USER READS, with the pane's name now the TITLE's text (`D-386`) and no glyph or
    // drop labels: those were the grip's chrome, and the grip is the host's.
    const labels: string[] = []
    for (const node of nodes) walk(node, (n) => { if (typeof n.content === 'string' && n.content !== '') labels.push(n.content) })
    expect(labels, 'the title, the menu names, the item labels and the opener\'s sentence, in order').toEqual([
      'Menus',
      'File', 'Quit',
      'Edit', 'Undo', 'Redo', 'Cut', 'Copy', 'Paste', 'Delete', 'Select All',
      'View', 'Reload', 'Force Reload', 'Toggle Developer Tools', 'Actual Size', 'Zoom In', 'Zoom Out', 'Toggle Full Screen',
      'Security & settings…',
      'Window', 'Minimize', 'Zoom', 'Close',
    ])
  })

  it('M-26(iii) · THE ROUTE\'S AUTHORSHIP MOVED AND ITS ADMISSION DID NOT — a role the module does not handle is never marked disabled', () => {
    const { nodes } = contributed()
    // THE AUTHORSHIP BOUNDARY: the module authors the handler NAME and the no-op body on the eleven; the seven refused by
    // `main` carry no handler at all. **NO ITEM CARRIES `props.disabled`** — the seven WORK for a person (`D-232`'s trusted
    // path), and the refusal is `main`'s answer written to the receipt, never a mark on the surface (`D-181`, `D-196`).
    let disabled = 0
    for (const node of nodes) walk(node, (n) => { if (n.props?.['disabled'] !== undefined) disabled += 1 })
    expect(disabled, 'no disabled mark is authored anywhere in the pane').toBe(0)
    const handled = handledRolesOf(nodes)
    for (const role of ['quit', 'reload', 'forcereload', 'toggledevtools', 'minimize', 'zoom', 'close']) {
      expect(handled, `'${role}' is refused by main and authors no handler here`).not.toContain(role)
    }
    // **WHAT THIS ROW CANNOT SEE, NAMED**: the refusal's SENTENCE is `menuRoleAnswer`'s, a closure inside `main()`, and no
    // sanctioned route reaches it from this grain. The live leg's `AL-6`/`AL-7` dispatch the refused roles and read the
    // carrier's text, and that is the sentence's instrument — `AN-37`, not an arm here.
  })

  it('M-26(iv) · ONE AUTHOR PER ADDRESS — the foundation stops declaring the id and a second declaration is refused by name', () => {
    expect(DECLARED_PANE_IDS, 'the foundation\'s pane set no longer names the menus pane (`ASM-MM-1`)').not.toContain(MENUS_PANE_ID)
    // **THE FOUNDATION'S PANE SET IS EMPTY SINCE `D-398`**: the last pane there — the inspector — left with the demo module.
    expect(DECLARED_PANE_IDS, 'the foundation declares NO pane (`D-398`)').toEqual([])
    const carriers = [
      { name: 'menus', capabilities: { panes: [paneDeclaration()] } },
      { name: 'shadowing-menu', capabilities: { panes: [{ paneId: MENUS_PANE_ID, head: 'x-head', body: 'x-body' }] } },
    ]
    const composed = createRegistry(
      { pane: DECLARED_PANE_IDS, zone: DECLARED_ZONE_IDS, group: TOOL_GROUP_IDS, tool: [], placeholder: [] },
      carriers.flatMap((carrier) => declarationsOf(carrier as never)),
    )
    expect(composed.refused, 'the second declaration of one address is a VALUE naming its subject, never an override').toEqual([
      { status: 'refused', reason: 'declaration-duplicate', subject: MENUS_PANE_ID },
    ])
    expect(composed.registry.declaredPaneIds(), 'and the set keeps the first author\'s one entry for the id (no foundation pane since `D-398`)').toEqual([
      MENUS_PANE_ID,
    ])
  })
})
