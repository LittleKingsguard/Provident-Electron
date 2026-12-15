// src/shared/tile-nodes.ts — **THE HOST'S NODE FACTORY FOR A RUNTIME-MINTED STRUCTURAL TILE** (`D-522`). A tile the boot
// envelope never authored has no node; `redriveTileStructure` mints one through the engine's `layer-apply` op, and this
// file is the ONE authored shape it mints. The output is DATA (`type`/`css`/`props`), never hand-written DOM, so
// `provident.dispatch`, `get_rendered_html` and `get_markdown` see a minted tile exactly as they see a boot one.
//
// **THE GENERIC ZONE FORM IS THE STAGE'S CLASS, AND THAT IS A CHOICE, NOT A DEFECT** (`D-522`, the design's open question
// 1): the four zones' forms are sheet classes (`pane-in-top` …). A new id has no class, and inventing a class per zone
// would be authored CSS the host cannot write. The stage's `pane-in-stage` is already the sheet's generic form for a pane
// with no zone-specific lane; a minted zone provides it, so a pane that moves in still resolves a form and the sheet keeps
// one generic rule instead of a generated one.
import type { TileAxis, TileDeclaration } from './tiles.js'

/** The class a minted zone provides to the panes under it. */
export const TILE_GENERIC_ZONE_CLASS = 'pane-in-stage'

export interface TileNodeShape {
  /** The `NodeBaseData` the `layer-apply` op mints. It carries no `children` and no `component`: the engine mints one flat
   *  node here, its children are minted under it by the same turn, and a component binding is the separate op. */
  readonly node: Readonly<Record<string, unknown>>
  /** The zone's provider binding, bound by the turn's `component-bind` op. Absent for every other kind. */
  readonly component?: Readonly<Record<string, unknown>>
}

/** A lane's cursor is its own vocabulary: a collapse control points, a vertical strip resizes columns, and the two
 *  horizontal strips resize rows. The three spellings match `ZONE_DRAG_HANDLES` and the collapse controls. */
const laneCursorOf = (id: string): string => (id.endsWith('-collapse') ? 'pointer' : id.endsWith('-vertical') ? 'col-resize' : 'row-resize')

/** **THE COLLAPSE CONTROL'S OVERLAY BOX** (`D-560`): a `14px` square against its parent's bottom edge, flush with the edge
 *  whose zone it collapses (`right` for the four lanes). The parent (`appRootStyle`/`arrangementStyle`) is `position:
 *  relative`, and the plan gives the lane no axis space, so the control costs no column. */
export function overlayLaneStyleOf (id: string): Record<string, string> {
  const base: Record<string, string> = {
    position: 'absolute',
    width: '14px',
    height: '14px',
    'z-index': '2',
    cursor: 'pointer',
  }
  if (id === 'left-collapse') return { ...base, left: '0', bottom: '0' }
  if (id === 'top-collapse') return { ...base, right: '0', top: '0' }
  return { ...base, right: '0', bottom: '0' }
}

export function tileNodeOf(tile: TileDeclaration, parentAxis: TileAxis): TileNodeShape {
  const id = tile.id
  if (tile.kind === 'layout') {
    return {
      node: {
        type: 'div',
        css: { id, style: { display: 'flex', 'flex-direction': tile.axis === 'horizontal' ? 'row' : 'column' } },
        props: { id },
      },
    }
  }
  if (tile.kind === 'zone') {
    // The zone's arrangement axis is the parent's, never its own: a zone under a vertical parent scrolls x, one under a
    // horizontal parent scrolls y. The paint states the same pair on every delivery; this is the first frame's value.
    const scroll = parentAxis === 'vertical' ? 'overflow-x' : 'overflow-y'
    return {
      node: { type: 'div', css: { id, style: { [scroll]: 'auto' } }, props: { id } },
      component: { reference: 'zone-format', value: [TILE_GENERIC_ZONE_CLASS] },
    }
  }
  if (tile.kind === 'stage') {
    return { node: { type: 'div', css: { id, style: { flex: '1 1 0', overflow: 'auto' } }, props: { id } } }
  }
  if (tile.overlay === true) {
    return { node: { type: 'div', css: { id, style: overlayLaneStyleOf(id) }, props: { id } } }
  }
  // chrome — the admission refuses a chrome tile with children, and the turn refuses an id outside the host's lanes, so
  // this arm is only the four strips and four collapse controls (or a lane the host named).
  return {
    node: {
      type: 'div',
      css: { id, style: { flex: `0 0 ${String(tile.size ?? 14)}px`, cursor: laneCursorOf(id) } },
      props: { id },
    },
  }
}
