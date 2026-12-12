// src/modules/tiles/index.ts — **THE CURRENT WINDOW LAYOUT AS A TILE MODULE** (branch `tile-layout`, phase 2; `D-510`).
// Panes, zones and stages are tile kinds. This module owns the STRUCTURAL tree only: the window, its top/middle/bottom
// bands, and the middle's left/stage/right split. The `workspace` module keeps the pane/zone content and chrome; the demo
// contributes the stage pages; the host binds the ids.
//
// **NO CHROME, NO CONTENT, NO `entry`/`client`.** A declaration-only module is lawful: it installs, activates and carries
// `capabilities.tiles` into the census. The host application of the boxes is phase 3; until then the envelope still paints
// the current structure and this declaration is the target the conversion moves to.
import type { ModuleManifest } from '../../shared/types.js'
import { DEFAULT_ZONE_SIZES } from '../../shared/view-shape.js'
import type { TileDeclaration } from '../../shared/tiles.js'

/** The record's own default for a declared zone — the ONE source the creation repair and this declaration share. */
const zoneSize = (id: string): number | undefined => DEFAULT_ZONE_SIZES.find((entry) => entry.id === id)?.size

/** **THE CURRENT SETUP**: a vertical window of top `140`, middle (the row) and bottom `60`; the row is horizontal, with
 *  left `120`, the stage (the remainder, floor `320`) and right `90`. The stage's and the middle's floors are the tiles'
 *  self-declared minimums: when the window cannot hold them, the parent overflows and scrolls rather than squeezing. */
const windowTree: TileDeclaration = {
  id: 'window',
  kind: 'layout',
  axis: 'vertical',
  reserved: 56,
  children: [
    { id: 'top', kind: 'zone', size: zoneSize('top') },
    {
      id: 'arrangement',
      kind: 'layout',
      axis: 'horizontal',
      minSize: 240,
      reserved: 56,
      children: [
        { id: 'left', kind: 'zone', size: zoneSize('left') },
        { id: 'stage', kind: 'stage', minSize: 320 },
        { id: 'right', kind: 'zone', size: zoneSize('right') },
      ],
    },
    { id: 'bottom', kind: 'zone', size: zoneSize('bottom') },
  ],
}

const manifest: ModuleManifest = {
  name: 'tiles',
  version: '1.0.0',
  capabilities: { tiles: [windowTree] },
}

export default manifest
