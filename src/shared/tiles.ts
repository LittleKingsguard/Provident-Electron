// src/shared/tiles.ts — **THE TILE LAYOUT MODEL** (branch `tile-layout`, the zone/pane/stage refactor's first slice). Panes,
// zones and stages are tile KINDS; a tile may contain ordered children and is laid out inside its parent.
//
// **THE ONE RULE.** A tile owns one `axis` — the direction its CHILDREN are ordered: `horizontal` = left-to-right (a row),
// `vertical` = top-to-bottom (a column). Its children each span the parent FULLY on the other (cross) axis and are sized
// along the parent's `axis`. A child's `size` is its length on that axis; an undefined size shares the remainder equally
// with its undefined siblings, and a child whose share is below its `minSize` takes the minimum instead — which can make
// the parent overflow and scroll. The window is the root tile: it owns the viewport and its `axis` is the top level.
//
// **PURE.** No DOM, no runtime, no record: this module answers boxes. The host will apply them; tests can read them.
export type TileAxis = 'horizontal' | 'vertical'
export type TileKind = 'pane' | 'zone' | 'stage' | 'layout'

/** One declared tile. A leaf omits `children`; a container states its `axis` and children in order. */
export interface TileDeclaration {
  /** The tile's authored identity. */
  readonly id: string
  readonly kind: TileKind
  /** The direction of the tile's children. A leaf may omit it; the root must state it when it has children. */
  readonly axis?: TileAxis
  /** The tile's length along its PARENT's axis. Undefined shares the remainder. */
  readonly size?: number
  /** The floor used when this tile's share of the remainder is too small. */
  readonly minSize?: number
  /** The content reference for a leaf (a pane's head/body, a zone id, a stage page) — opaque to the layout. */
  readonly content?: Readonly<Record<string, unknown>>
  /** Ordered children; their axis is their own, not the parent's. */
  readonly children?: readonly TileDeclaration[]
}

/** One laid-out box. `overflow` is true where this box's children exceed its main axis (the parent scrolls there). */
export interface TileBox {
  readonly id: string
  readonly kind: TileKind
  readonly axis: TileAxis
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
  readonly overflow: boolean
  readonly children: readonly TileBox[]
}

export interface TileViewport {
  readonly width: number
  readonly height: number
}

const lengthOf = (value: number | undefined): number | undefined =>
  typeof value === 'number' && Number.isFinite(value) ? Math.max(0, value) : undefined

/** **THE CHILD SIZES** — defined lengths first, then the undefined set's equal share, then the per-child floor. A total
 *  beyond the parent's main length is overflow, never a squeeze: the user's rule says a too-small share falls to the
 *  self-declared minimum and the parent scrolls. */
function childLengths(children: readonly TileDeclaration[], main: number): { readonly lengths: readonly number[]; readonly overflow: boolean } {
  const defined = children.reduce((sum, child) => sum + (lengthOf(child.size) ?? 0), 0)
  const undefinedCount = children.filter((child) => lengthOf(child.size) === undefined).length
  const remaining = Math.max(0, main - defined)
  const share = undefinedCount === 0 ? 0 : remaining / undefinedCount
  const lengths = children.map((child) => {
    const fixed = lengthOf(child.size)
    if (fixed !== undefined) return fixed
    const floor = lengthOf(child.minSize) ?? 0
    return Math.max(share, floor)
  })
  const total = lengths.reduce((sum, length) => sum + length, 0)
  return { lengths, overflow: total > main }
}

/** **THE ONE LAYOUT** — a pure tree walk. The root fills the viewport; each container lays its children on its own axis. */
export function layoutTiles(root: TileDeclaration, viewport: TileViewport): TileBox {
  const width = Math.max(0, viewport.width)
  const height = Math.max(0, viewport.height)
  const walk = (tile: TileDeclaration, box: { x: number; y: number; width: number; height: number }): TileBox => {
    const axis: TileAxis = tile.axis ?? 'vertical'
    const children = tile.children ?? []
    if (children.length === 0) {
      return { id: tile.id, kind: tile.kind, axis, x: box.x, y: box.y, width: box.width, height: box.height, overflow: false, children: [] }
    }
    const main = axis === 'horizontal' ? box.width : box.height
    const cross = axis === 'horizontal' ? box.height : box.width
    const { lengths, overflow } = childLengths(children, main)
    let offset = 0
    const laid = children.map((child, index): TileBox => {
      const length = lengths[index] ?? 0
      const childBox = axis === 'horizontal'
        ? { x: box.x + offset, y: box.y, width: length, height: cross }
        : { x: box.x, y: box.y + offset, width: cross, height: length }
      offset += length
      return walk(child, childBox)
    })
    return { id: tile.id, kind: tile.kind, axis, x: box.x, y: box.y, width: box.width, height: box.height, overflow, children: laid }
  }
  return walk(root, { x: 0, y: 0, width, height })
}

/** Flatten a laid-out tree in document order — the host's one read for a node census. */
export function flattenTiles(box: TileBox): readonly TileBox[] {
  const out: TileBox[] = []
  const walk = (current: TileBox): void => {
    out.push(current)
    for (const child of current.children) walk(child)
  }
  walk(box)
  return out
}
