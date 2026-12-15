// src/shared/tile-tree.ts — **THE CURRENT WINDOW LAYOUT, AS ONE TREE BOTH THE MODULE AND THE ENVELOPE READ** (`D-526`).
// The `tiles` module publishes this as its `capabilities.tiles`; `demo-envelope.ts` builds the boot structural nodes from
// the same children, so the declaration and the boot nodes have one source of ORDER and IDS. The per-id node bodies (the
// zone providers, the chrome factories, the stage carrier) stay in the envelope; this file is the structure alone.
import { DEFAULT_ZONE_SIZES } from './view-shape.js'
import type { TileDeclaration } from './tiles.js'

/** The record's own default for a declared zone — the ONE source the creation repair and this declaration share. */
const zoneSize = (id: string): number | undefined => DEFAULT_ZONE_SIZES.find((entry) => entry.id === id)?.size

/** The one thickness every strip and collapse control carries (`D-194`/`OWED-1`'s `14px`). */
const CHROME = 14

/** A chrome lane. `id` is the HOST node's id, so the declaration names the lane rather than describing it. A COLLAPSE
 *  control is an OVERLAY (`D-560`): `size` is its 14px box, but the plan claims no axis space for it, so the zone keeps
 *  the column it used to lose to a full-height empty lane. A strip stays in flow. */
const chromeLane = (id: string, overlay = false): TileDeclaration => ({ id, kind: 'chrome', size: CHROME, ...(overlay ? { overlay: true } : {}) })

/** **THE CURRENT SETUP**: a vertical window of top `140`, the top lane pair, middle (the row), the bottom lane pair and
 *  bottom `60`; the row is horizontal, with left `120`, its lane pair, the stage (the remainder, floor `320`), the right
 *  lane pair and right `90`. The stage's and the middle's floors are the tiles' self-declared minimums: when the window
 *  cannot hold them, the parent overflows and scrolls rather than squeezing. */
export const WINDOW_TREE: TileDeclaration = {
  id: 'window',
  kind: 'layout',
  axis: 'vertical',
  children: [
    { id: 'top', kind: 'zone', size: zoneSize('top') },
    chromeLane('top-collapse', true),
    chromeLane('zone-top-horizontal'),
    {
      id: 'arrangement',
      kind: 'layout',
      axis: 'horizontal',
      minSize: 240,
      children: [
        { id: 'left', kind: 'zone', size: zoneSize('left') },
        chromeLane('left-collapse', true),
        chromeLane('zone-left-vertical'),
        { id: 'stage', kind: 'stage', minSize: 320 },
        chromeLane('zone-right-vertical'),
        { id: 'right', kind: 'zone', size: zoneSize('right') },
        chromeLane('right-collapse', true),
      ],
    },
    chromeLane('zone-bottom-horizontal'),
    { id: 'bottom', kind: 'zone', size: zoneSize('bottom') },
    chromeLane('bottom-collapse', true),
  ],
}
