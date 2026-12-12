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

/** The census shape the host reads: the loaded rows and their tile declarations. Structural, so a test needs no module
 *  runtime and this file stays free of the module contract. */
export interface TileShape {
  readonly modules?: readonly {
    readonly name: string
    readonly capabilities?: { readonly tiles?: readonly TileDeclaration[] }
  }[]
  readonly loaded?: readonly string[]
}

/** **THE ACTIVE LAYOUT** (`D-511`): the last loaded module in census order that declares tiles, with its `window` root if
 *  it names one (else its first root). The same last-active rule as the app branding; an unloaded module never answers. */
export function activeTileRoot(shape: TileShape): TileDeclaration | null {
  const loaded = new Set(shape.loaded ?? [])
  let held: TileDeclaration | null = null
  for (const row of shape.modules ?? []) {
    if (!loaded.has(row.name)) continue
    const roots = row.capabilities?.tiles ?? []
    if (roots.length === 0) continue
    held = roots.find((root) => root.id === 'window') ?? roots[0] ?? null
  }
  return held
}

/** One zone's fixed dimension, derived from its PARENT's axis: a zone under a vertical parent claims a height, one under a
 *  horizontal parent a width. The record's size is the only figure this reads (`sizeOf`); a zone the record leaves sizeless
 *  is omitted rather than defaulted. */
export interface TileZoneSizing {
  readonly id: string
  readonly member: 'width' | 'height'
  readonly size: number
}

export function zoneSizingsOf(root: TileDeclaration, sizeOf: (id: string) => number | undefined): readonly TileZoneSizing[] {
  const out: TileZoneSizing[] = []
  const walk = (tile: TileDeclaration, parentAxis: TileAxis | null): void => {
    if (tile.kind === 'zone' && parentAxis !== null) {
      const size = sizeOf(tile.id)
      if (typeof size === 'number' && Number.isFinite(size) && size >= 0) {
        out.push({ id: tile.id, member: parentAxis === 'vertical' ? 'height' : 'width', size })
      }
    }
    const axis = tile.axis ?? 'vertical'
    for (const child of tile.children ?? []) walk(child, axis)
  }
  walk(root, null)
  return out
}

/** **THE TREE'S IDENTITY** (`D-512`): a canonical key over the ids, kinds, axes, sizes, minimums and child order. The host
 *  keeps the last key and re-applies the layout only when the active declaration actually moved — a re-sent census with
 *  the same tree costs nothing, while a module update that changes a size/axis/child re-drives it at runtime. */
export function tileLayoutKey(root: TileDeclaration | null): string {
  if (root === null) return ''
  const project = (tile: TileDeclaration): unknown[] => [
    tile.id,
    tile.kind,
    tile.axis ?? '',
    tile.size ?? null,
    tile.minSize ?? null,
    (tile.children ?? []).map(project),
  ]
  return JSON.stringify(project(root))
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
