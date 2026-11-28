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
import {
  bodyIdForPane,
  composePaneCensus,
  composedPaneCensus,
  headIdForPane,
  nodeIdForPane,
} from '../../../src/renderer/renderer.js'
import manifest from '../../../src/modules/menus/index.js'

/** The ids the foundation's envelope authored under `pane-menus` before the move, in document order. */
const PRE_MOVE_IDS = [
  'pane-menus',
  'menus-head',
  'menus-grab',
  'menus-grab-top',
  'menus-grab-bottom',
  'menus-grab-left',
  'menus-grab-right',
  'menus-collapse',
  'menus-body',
  'menus-vertical',
  'overlay-open',
  'menus-receipt',
] as const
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

/** The one contribution the module's client registers — driven through the REAL router, so the evaluated client is the
 *  subject and not a copy of what it would have registered. `registerModule`'s string arm is `L2` §9's payload. */
const contributed = (): { readonly nodes: readonly Shape[]; readonly router: CapabilityRouter } => {
  const router = new CapabilityRouter()
  const answer = router.registerModule('menus', manifest.client as string)
  expect(answer.registered, 'the module\'s client half evaluates as a string payload').toBe(true)
  const records = router.contributions()
  expect(records.length, 'one client, one contribution').toBe(1)
  expect(records[0]?.contribution.parent, 'the forest stands under the zone node the foundation keeps').toBe('top')
  return { nodes: records[0]?.contribution.nodes as readonly Shape[], router }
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

describe('menus-module · the acceptance conversion (`S-26`, `D-326`)', () => {
  it('M-26(i) · THE PANE\'S FIVE IDS RESOLVE FROM THE MODULE — container, head, body, collapse and grip', () => {
    const { nodes, router } = contributed()
    const census = composePaneCensus(router, [{ module: 'menus', pane: paneDeclaration() }])
    expect(census.refused, 'no refusal: the forest carries every id the declaration names and the two control classes').toEqual([])
    expect(census.added, 'the pane joins the composed set').toEqual([MENUS_PANE_ID])
    const entry = composedPaneCensus().get(MENUS_PANE_ID)
    expect(entry?.nodeId, 'the CONTAINER is found by `props.pane`, never by the id').toBe('pane-menus')
    expect(entry?.headId, 'the declared head row').toBe('menus-head')
    expect(entry?.bodyId, 'the declared scroll body').toBe('menus-body')
    expect(entry?.collapseId, 'the collapse control is the head\'s descendant by class').toBe('menus-collapse')
    expect(entry?.gripId, 'and the grip is too').toBe('menus-grab')
    // THE TWO LOOKUPS ANSWER FROM THE COMPOSED SET, WHICH IS THE PROOF THE MOVE IS REAL AND NOT A COPY: the foundation's
    // literal tables no longer carry this pane (`DECLARED_PANE_IDS` is checked in arm (iv)).
    expect(nodeIdForPane(MENUS_PANE_ID), 'the paint\'s node lookup answers the module\'s container').toBe('pane-menus')
    expect(headIdForPane(MENUS_PANE_ID), 'and the status write\'s head lookup').toBe('menus-head')
    expect(bodyIdForPane(MENUS_PANE_ID), 'and the scroll paint\'s body lookup').toBe('menus-body')
    // THE CONTAINER IS THE ONLY NODE THAT CARRIES THE CENSUS OPERAND — the grip does not, which is `ASM-CC-2`'s scope.
    let operandCarriers = 0
    for (const node of nodes) walk(node, (n) => { if (n.props?.['pane'] === MENUS_PANE_ID) operandCarriers += 1 })
    expect(operandCarriers, 'the container, the four drops and the collapse control name the record; the grip does not').toBe(6)
  })

  it('M-26(ii) · THE CENSUS IS EQUAL BY NAME, IN BOTH DIRECTIONS — ids, roles and the handled eleven', () => {
    const { nodes } = contributed()
    expect(new Set(idsOf(nodes)), 'every pre-move id stands and no id is invented').toEqual(new Set(PRE_MOVE_IDS))
    expect(new Set(rolesOf(nodes)), 'every authored role stands and none is invented').toEqual(new Set(PRE_MOVE_ROLES))
    expect(new Set(handledRolesOf(nodes)), 'the shared `menu-item` pair stands on exactly the eleven the route admits').toEqual(new Set(PRE_MOVE_HANDLED))
    // AND THE LABELS ARE THE BYTES THE USER READS: a conversion that re-words a surface is a rewrite (`ASM-MM-4`).
    const labels: string[] = []
    for (const node of nodes) walk(node, (n) => { if (typeof n.content === 'string' && n.content !== '') labels.push(n.content) })
    expect(labels, 'the menu names, the item labels and the opener\'s sentence, in order').toEqual([
      '⠿', 'top', 'bottom', 'left', 'right',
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
    expect(DECLARED_PANE_IDS, 'and the foundation\'s one pane is unmoved (the stage pane left at S-27)').toEqual(['pane-inspector'])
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
    expect(composed.registry.declaredPaneIds(), 'and the set keeps the first author\'s one entry for the id').toEqual([
      'pane-inspector', MENUS_PANE_ID,
    ])
  })
})
