// tests/integration/module-system/tiles.test.ts — **THE TILE MODULE'S DECLARATION AND THE DEMO'S DEPENDENCY** (branch
// `tile-layout`, phase 2; `D-510`). The module is a declaration-only source: `capabilities.tiles` carries the current
// window tree, and the demo requires it by name and exact version. The layout engine is the pure one; this row proves the
// source module's tree is the current setup, not a second spelling.
import { describe, expect, it } from 'vitest'

import { admitTiles } from '../../../src/main/modules/admission.js'
import type { LoadedModule } from '../../../src/main/modules/loader.js'
import type { ModuleManifest } from '../../../src/shared/types.js'
import { flattenTiles, layoutTiles, zoneSizingsOf, type TileBox, type TileDeclaration } from '../../../src/shared/tiles.js'
import { demoEnvelope } from '../../../src/shared/demo-envelope.js'
import { tileNodeOf } from '../../../src/shared/tile-nodes.js'
import tiles from '../../../src/modules/tiles/index.js'
import demo from '../../../src/modules/demo/index.js'

const loaded = (manifest: ModuleManifest): LoadedModule => ({ manifest, origin: 'source', text: JSON.stringify(manifest) })
const loadedWith = (tiles: unknown): LoadedModule => loaded({ name: 'probe', version: '1.0.0', capabilities: { tiles } as never })

const byId = (root: TileBox, id: string): TileBox => {
  const found = flattenTiles(root).find((box) => box.id === id)
  if (found === undefined) throw new Error(`no tile '${id}'`)
  return found
}

describe('tiles — the declaration-only module and the demo dependency (`D-510`)', () => {
  it('TL-M1 · the TILES MODULE is admitted, and its tree is the current setup — the demo requires it by exact version', () => {
    expect(admitTiles(loaded(tiles)), 'the source manifest is a lawful tile declaration').toEqual({ ok: true })
    expect([tiles.name, tiles.version, tiles.entry, tiles.client], 'the module is declaration-only').toEqual(['tiles', '1.0.0', undefined, undefined])
    expect(demo.requires?.modules, 'the demo depends on the layout module').toContainEqual({ name: 'tiles', versionRange: '1.0.0' })
    const roots = tiles.capabilities.tiles ?? []
    expect(roots.map((root) => root.id), 'one root, the window').toEqual(['window'])
    const box = layoutTiles(roots[0], { width: 1200, height: 900 })
    expect([byId(box, 'top').height, byId(box, 'arrangement').height, byId(box, 'bottom').height]).toEqual([140, 672, 60])
    expect([byId(box, 'left').width, byId(box, 'stage').width, byId(box, 'right').width]).toEqual([120, 962, 90])
    expect([byId(box, 'stage').kind, byId(box, 'arrangement').kind], 'the stage and the row are tile kinds').toEqual(['stage', 'layout'])
    // **THE CHROME IS IN THE TREE** (`D-517`): each lane is a declared `chrome` leaf of `14`, so the declaration states the
    // host chrome's order and thickness instead of leaving a scalar reservation to drift from the envelope's markup.
    const chromeIds = ['top-collapse', 'zone-top-horizontal', 'left-collapse', 'zone-left-vertical', 'zone-right-vertical', 'right-collapse', 'zone-bottom-horizontal', 'bottom-collapse']
    expect(chromeIds.map((id) => byId(box, id).kind), 'every lane is a chrome tile').toEqual(chromeIds.map(() => 'chrome'))
    expect(chromeIds.map((id) => byId(box, id).children.length), 'the eight lanes are leaves').toEqual(chromeIds.map(() => 0))
    expect([byId(box, 'top-collapse').height, byId(box, 'zone-top-horizontal').height], 'the strips are 14 high; the collapse overlay claims none').toEqual([0, 14])
    expect([byId(box, 'zone-left-vertical').width, byId(box, 'right-collapse').width], 'the strips are 14 wide; the collapse overlay claims none').toEqual([14, 0])
    // **THE DECLARATION'S AXES MATCH THE HOST'S FOUR-AXIS TABLE** (`D-518`): the boot's fixed members and scroll axes are
    // the ones `LAYOUT_ZONE_AXES` names, so the tree's derivation and the no-tree fallback agree where both apply.
    const sizes: Record<string, number> = { top: 140, bottom: 60, left: 120, right: 90 }
    expect(zoneSizingsOf(roots[0], (id) => sizes[id]).map((entry) => [entry.id, entry.member, entry.scroll])).toEqual([
      ['top', 'height', 'overflow-x'],
      ['left', 'width', 'overflow-y'],
      ['right', 'width', 'overflow-y'],
      ['bottom', 'height', 'overflow-x'],
    ])
  })

  it('TL-M2 · malformed tile declarations are refused by name, never coerced', () => {
    const reason = (value: unknown): string => {
      const answer = admitTiles(loadedWith(value))
      return answer.ok ? '(admitted)' : `${answer.reason}:${answer.subject}`
    }
    expect(reason([{ id: 'x', kind: 'zone' }]), 'a leaf with no axis is lawful').toBe('(admitted)')
    expect(reason([{ id: 'x', kind: 'layout', axis: 'vertical', children: [{ id: 'y', kind: 'zone' }] }]), 'a container with children and an axis is lawful').toBe('(admitted)')
    expect(reason([{ id: 'x', kind: 'layout', children: [{ id: 'y', kind: 'zone' }] }]), 'children require an axis').toBe('tiles-malformed:x:axis')
    expect(reason([{ id: 'x', kind: 'nope' }]), 'a kind is one of the five').toBe('tiles-malformed:x:kind')
    expect(reason([{ id: 'x', kind: 'chrome', axis: 'vertical', children: [{ id: 'y', kind: 'zone' }] }]), 'a chrome lane is a leaf').toBe('tiles-malformed:x:chrome-children')
    expect(reason([{ id: 'x', kind: 'zone', size: -1 }]), 'a size is non-negative').toBe('tiles-malformed:x:size')
    expect(reason([{ id: 'x', kind: 'zone', axis: 'diagonal' }]), 'an axis is horizontal or vertical').toBe('tiles-malformed:x:axis')
    expect(reason([{ id: 'x', kind: 'zone' }, { id: 'x', kind: 'stage' }]), 'an id is unique across the tree').toBe('tiles-malformed:x:duplicate')
    expect(reason('not-an-array'), 'the roots are an array').toBe('tiles-malformed:tiles')
    expect(reason([]), 'an empty declaration is malformed').toBe('tiles-malformed:tiles')
  })

  it('TL-M3 · while the envelope still authors the boot nodes, it and the declaration are ONE structure — same ids, same order, one author each, and a lane’s declared thickness is its authored flex basis', () => {
    /** The envelope's authored node shape, read structurally: this row is about `css.id` and `css.style`, the two members a
     *  node must carry to be a structural tile's address and its lane figure. */
    interface EnvelopeNode {
      readonly css?: { readonly id?: unknown; readonly style?: unknown }
      readonly children?: readonly EnvelopeNode[]
    }
    const authored: EnvelopeNode[] = []
    const walk = (value: unknown): void => {
      if (value === null || typeof value !== 'object') return
      const node = value as EnvelopeNode
      const css = node.css
      if (css !== null && typeof css === 'object' && typeof css.id === 'string') authored.push(node)
      for (const child of node.children ?? []) walk(child)
    }
    walk((demoEnvelope() as unknown as { template: { root: unknown } }).template.root)
    const nodeCount = new Map<string, number>()
    for (const node of authored) {
      const id = (node.css as { id: string }).id
      nodeCount.set(id, (nodeCount.get(id) ?? 0) + 1)
    }

    const roots = tiles.capabilities.tiles ?? []
    const tilesById = new Map<string, TileDeclaration>()
    const tileOrder: string[] = []
    const collect = (tile: TileDeclaration): void => {
      for (const child of tile.children ?? []) {
        tileOrder.push(child.id)
        tilesById.set(child.id, child)
        collect(child)
      }
    }
    collect(roots[0])
    const structural = new Set(tileOrder)
    const envelopeOrder = authored
      .map((node) => (node.css as { id: string }).id)
      .filter((id) => structural.has(id))

    // **THE ORDER IS THE DECLARATION'S, WITH THE ENVELOPE'S NON-STRUCTURAL NODES FILTERED OUT**: the app root, the top bar,
    // the tabs row, the panes and the stage's pages are not tiles, so this row compares only the addresses the tree names.
    expect(envelopeOrder, 'the boot envelope authors the tile tree’s ids in the tile tree’s order').toEqual(tileOrder)
    // **ONE AUTHOR PER ADDRESS** (`C-5`): a second node at a tile id is a second element the paint could address by accident,
    // and a node missing at one is a lane the plan reserves for something that does not stand.
    expect([...structural].filter((id) => (nodeCount.get(id) ?? 0) !== 1), 'every tile id is authored exactly once').toEqual([])
    // **THE LANE FIGURE CROSSES THE TWO SPELLINGS** (`D-519`): the declaration's `size` and the envelope's `flex: 0 0 <size>px`
    // are the same `14`, read from the two files rather than assumed, so a lane widened in one place and not the other reds.
    const lanes = [...tilesById.values()].filter((tile) => tile.kind === 'chrome')
    expect(lanes.length, 'the module declares eight chrome lanes').toBe(8)
    for (const lane of lanes) {
      const node = authored.find((candidate) => (candidate.css as { id: string }).id === lane.id)
      const style = node?.css?.style
      const held = style !== null && typeof style === 'object' ? (style as Record<string, unknown>) : {}
      if (lane.overlay === true) {
        // **A COLLAPSE CONTROL IS AN OVERLAY** (`D-560`): its declared 14px is a BOX, not an axis claim.
        expect(held['position'], `${lane.id}: a collapse control overlays its parent`).toBe('absolute')
        expect([held['width'], held['height']], `${lane.id}: its declared ${String(lane.size)}px is the overlay's box`).toEqual([`${String(lane.size)}px`, `${String(lane.size)}px`])
      } else {
        expect(held['flex'], `${lane.id}: the declared ${String(lane.size)}px is the authored flex basis`).toBe(`0 0 ${String(lane.size)}px`)
      }
    }
  })

  it('TL-M5 · the envelope builder states each tile KIND’s shape — the zone provider, the lane class, the stage carrier and the arrangement container', () => {
    interface BuiltNode {
      readonly css?: Record<string, unknown>
      readonly props?: Record<string, unknown>
      readonly component?: Record<string, unknown>
      readonly children?: readonly BuiltNode[]
    }
    const nodes = new Map<string, BuiltNode>()
    const walk = (value: unknown): void => {
      if (value === null || typeof value !== 'object') return
      const node = value as BuiltNode
      const id = node.css?.['id']
      if (typeof id === 'string') nodes.set(id, node)
      for (const child of node.children ?? []) walk(child)
    }
    walk((demoEnvelope() as unknown as { template: { root: unknown } }).template.root)

    // A zone provides its form by position (the four `pane-in-<id>` classes); the provider is the builder's, not a literal
    // per node.
    expect(nodes.get('top')?.component, 'the top zone provides `pane-in-top`').toEqual({ reference: 'zone-format', value: ['pane-in-top'] })
    expect(nodes.get('left')?.component, 'the left zone provides `pane-in-left`').toEqual({ reference: 'zone-format', value: ['pane-in-left'] })
    expect(nodes.get('top')?.css?.['style'], 'a vertical parent makes the zone scroll x').toEqual({ 'overflow-x': 'auto' })
    expect(nodes.get('left')?.css?.['style'], 'a horizontal parent makes the zone scroll y').toEqual({ 'overflow-y': 'auto' })
    // The lanes keep the host's two classes and their own operands: a strip is a `gutter-handle`; a collapse names its zone.
    expect(nodes.get('zone-top-horizontal')?.css?.['classes'], 'a strip is a gutter handle').toEqual(['gutter-handle'])
    expect(nodes.get('top-collapse')?.css?.['classes'], 'a control is a zone-collapse').toEqual(['zone-collapse'])
    expect(nodes.get('top-collapse')?.props?.['zone'], 'the control names the zone it collapses').toBe('top')
    expect(nodes.get('right-collapse')?.props?.['zone']).toBe('right')
    // The arrangement is the container the tree's axis makes a row; the stage carries the measured carrier.
    expect(nodes.get('arrangement')?.css?.['classes']).toEqual(['arrangement'])
    expect(nodes.get('arrangement')?.css?.['style']).toMatchObject({ display: 'flex', 'flex-direction': 'row' })
    expect((nodes.get('stage')?.children ?? []).map((child) => child.css?.['id']), 'the stage carries the measured carrier').toContain('layout-measured')
  })

  it('TL-M4 · the host factory mints the four structural shapes — a layout’s axis, a zone’s parent-axis scroll and generic form, a stage’s remainder, and a lane’s thickness and cursor', () => {
    const layout = tileNodeOf({ id: 'row', kind: 'layout', axis: 'horizontal' }, 'vertical')
    expect(layout.node).toEqual({ type: 'div', css: { id: 'row', style: { display: 'flex', 'flex-direction': 'row' } }, props: { id: 'row' } })
    expect(layout.component, 'a layout provides no zone form').toBeUndefined()
    const column = tileNodeOf({ id: 'column', kind: 'layout', axis: 'vertical' }, 'horizontal')
    expect((column.node.css as { style: Record<string, string> }).style['flex-direction']).toBe('column')
    const zone = tileNodeOf({ id: 'fifth', kind: 'zone' }, 'horizontal')
    expect(zone.node).toEqual({ type: 'div', css: { id: 'fifth', style: { 'overflow-y': 'auto' } }, props: { id: 'fifth' } })
    expect(zone.component, 'a minted zone provides the generic form to its panes').toEqual({ reference: 'zone-format', value: ['pane-in-stage'] })
    expect((tileNodeOf({ id: 'sixth', kind: 'zone' }, 'vertical').node.css as { style: Record<string, string> }).style).toEqual({ 'overflow-x': 'auto' })
    const stage = tileNodeOf({ id: 'stage-2', kind: 'stage' }, 'vertical')
    expect(stage.node).toEqual({ type: 'div', css: { id: 'stage-2', style: { flex: '1 1 0', overflow: 'auto' } }, props: { id: 'stage-2' } })
    const strip = tileNodeOf({ id: 'zone-left-vertical', kind: 'chrome', size: 14 }, 'horizontal')
    expect(strip.node).toEqual({ type: 'div', css: { id: 'zone-left-vertical', style: { flex: '0 0 14px', cursor: 'col-resize' } }, props: { id: 'zone-left-vertical' } })
    expect((tileNodeOf({ id: 'top-collapse', kind: 'chrome', size: 14 }, 'vertical').node.css as { style: Record<string, string> }).style['cursor']).toBe('pointer')
    expect((tileNodeOf({ id: 'zone-top-horizontal', kind: 'chrome', size: 14 }, 'vertical').node.css as { style: Record<string, string> }).style['cursor']).toBe('row-resize')
  })
})
