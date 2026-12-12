// src/modules/tiles/index.ts — **THE CURRENT WINDOW LAYOUT AS A TILE MODULE** (branch `tile-layout`, phase 2; `D-510`).
// Panes, zones and stages are tile kinds. This module owns the STRUCTURAL tree only: the window, its top/middle/bottom
// bands, the middle's left/stage/right split, and the host chrome's lanes. The `workspace` module keeps the pane/zone
// content and the chrome NODES; the demo contributes the stage pages; the host binds the ids.
//
// **NO CONTENT AND NO `entry`/`client`.** A declaration-only module is lawful: it installs, activates and carries
// `capabilities.tiles` into the census. The host application of the boxes is phase 3; until then the envelope still paints
// the current structure and this declaration is the target the conversion moves to.
//
// **THE CHROME IS DECLARED, NOT JUST RESERVED** (`D-517`): each strip and collapse control is a `chrome` leaf at its real
// place in the child order, sized `14`. The tree therefore states the lanes' order and thickness the same way it states the
// zones', and the layout engine reserves them as ordinary sized children; there is no scalar `reserved` left to drift from
// the envelope's markup. The chrome's NODES remain the host's — this module never authors them.
import type { ModuleManifest } from '../../shared/types.js'
import { DEFAULT_ZONE_SIZES } from '../../shared/view-shape.js'
import type { TileDeclaration } from '../../shared/tiles.js'

/** The record's own default for a declared zone — the ONE source the creation repair and this declaration share. */
const zoneSize = (id: string): number | undefined => DEFAULT_ZONE_SIZES.find((entry) => entry.id === id)?.size

/** The one thickness every strip and collapse control carries (`D-194`/`OWED-1`'s `14px`). */
const CHROME = 14

/** A chrome lane. `id` is the HOST node's id, so the declaration names the lane rather than describing it. */
const chromeLane = (id: string): TileDeclaration => ({ id, kind: 'chrome', size: CHROME })

/** **THE CURRENT SETUP**: a vertical window of top `140`, the top lane pair, middle (the row), the bottom lane pair and
 *  bottom `60`; the row is horizontal, with left `120`, its lane pair, the stage (the remainder, floor `320`), the right
 *  lane pair and right `90`. The stage's and the middle's floors are the tiles' self-declared minimums: when the window
 *  cannot hold them, the parent overflows and scrolls rather than squeezing. */
const windowTree: TileDeclaration = {
  id: 'window',
  kind: 'layout',
  axis: 'vertical',
  children: [
    { id: 'top', kind: 'zone', size: zoneSize('top') },
    chromeLane('top-collapse'),
    chromeLane('zone-top-horizontal'),
    {
      id: 'arrangement',
      kind: 'layout',
      axis: 'horizontal',
      minSize: 240,
      children: [
        { id: 'left', kind: 'zone', size: zoneSize('left') },
        chromeLane('left-collapse'),
        chromeLane('zone-left-vertical'),
        { id: 'stage', kind: 'stage', minSize: 320 },
        chromeLane('zone-right-vertical'),
        { id: 'right', kind: 'zone', size: zoneSize('right') },
        chromeLane('right-collapse'),
      ],
    },
    chromeLane('zone-bottom-horizontal'),
    { id: 'bottom', kind: 'zone', size: zoneSize('bottom') },
    chromeLane('bottom-collapse'),
  ],
}

const manifest: ModuleManifest = {
  name: 'tiles',
  version: '1.0.0',
  capabilities: { tiles: [windowTree] },
}

export default manifest
