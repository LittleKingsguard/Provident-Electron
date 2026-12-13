// src/modules/tiles/index.ts — **THE CURRENT WINDOW LAYOUT AS A TILE MODULE** (branch `tile-layout`, phase 2; `D-510`).
// Panes, zones and stages are tile kinds. This module owns the STRUCTURAL tree only: the window, its top/middle/bottom
// bands, the middle's left/stage/right split, and the host chrome's lanes. The `workspace` module keeps the pane/zone
// content and the chrome NODES; the demo contributes the stage pages; the host binds the ids.
//
// **NO CONTENT AND NO `entry`/`client`.** A declaration-only module is lawful: it installs, activates and carries
// `capabilities.tiles` into the census. The host applies the tree's axes, sizes, minima, chrome lanes and child order at
// runtime; the envelope authors the boot nodes (`D-512`), and the module never authors them.
//
// **THE CHROME IS DECLARED, NOT JUST RESERVED** (`D-517`): each strip and collapse control is a `chrome` leaf at its real
// place in the child order, sized `14`. The tree therefore states the lanes' order and thickness the same way it states the
// zones', and the layout engine reserves them as ordinary sized children; there is no scalar `reserved` left to drift from
// the envelope's markup. The chrome's NODES remain the host's — this module never authors them.
//
// **THE TREE IS THE SHARED ONE** (`D-526`): `src/shared/tile-tree.ts` holds the declaration because the envelope builds its
// boot structural nodes from the same children. The module PUBLISHES it; the source of order and ids is one.
import type { ModuleManifest } from '../../shared/types.js'
import { WINDOW_TREE } from '../../shared/tile-tree.js'

const manifest: ModuleManifest = {
  name: 'tiles',
  version: '1.0.0',
  capabilities: { tiles: [WINDOW_TREE] },
}

export default manifest
