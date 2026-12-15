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
/** **`chrome` IS A LEAF LANE THE HOST PAINTS** (`D-517`): a strip or a collapse control that stands between two content
 *  tiles. It is declared here so a tree can state WHERE the host's chrome stands and how thick it is, in the same ordered
 *  child list as the content; the host keeps the nodes, and the lane is reserved by its `size` like any other child. */
export type TileKind = 'pane' | 'zone' | 'stage' | 'layout' | 'chrome'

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
  /** **AN OVERLAY LANE CLAIMS NO AXIS SPACE** (`D-560`): a chrome leaf with `overlay: true` is still in the tree's child
   *  ORDER (the host positions it against its parent's edge), but its `size` is a THICKNESS the layout does not subtract —
   *  the content tiles keep it. The zone collapse controls use this: their old full-height in-flow lane was a 14px empty
   *  column beside every zone. A resize strip stays in flow (`D-517`). */
  readonly overlay?: boolean
  /** **THE CHROME RESERVATION** (`D-514`): the total length of host-owned chrome (strips, collapse controls) that stands
   *  along this tile's CHILD axis. The layout subtracts it before splitting the children, so the content boxes and their
   *  overflow are measured against the room the content actually has; the chrome itself remains the host's nodes. */
  readonly reserved?: number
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
  // **AN OVERLAY IS IN THE ORDER AND NOT IN THE BUDGET** (`D-560`): it claims zero on the parent's axis, so the content
  // tiles split the whole room and the zone collapse control floats over the edge instead of taking a column.
  const laid = children.map((child, index) => ({ child, index })).filter(({ child }) => child.overlay !== true)
  const defined = laid.reduce((sum, { child }) => sum + (lengthOf(child.size) ?? 0), 0)
  const undefinedCount = laid.filter(({ child }) => lengthOf(child.size) === undefined).length
  const remaining = Math.max(0, main - defined)
  const share = undefinedCount === 0 ? 0 : remaining / undefinedCount
  const lengths = children.map((child) => {
    if (child.overlay === true) return 0
    const fixed = lengthOf(child.size)
    if (fixed !== undefined) return fixed
    const floor = lengthOf(child.minSize) ?? 0
    return Math.max(share, floor)
  })
  const total = laid.reduce((sum, { index }) => sum + (lengths[index] ?? 0), 0)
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
    const reserved = typeof tile.reserved === 'number' && Number.isFinite(tile.reserved) && tile.reserved > 0 ? tile.reserved : 0
    const { lengths, overflow } = childLengths(children, Math.max(0, main - reserved))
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
  /** **THE ARRANGEMENT AXIS** (`D-518`): the zone arranges its panes along the axis its parent does NOT fix, so the axis
   *  it scrolls is the fixed member's inverse. It follows the tree's parent, never the record and never a static table. */
  readonly scroll: 'overflow-x' | 'overflow-y'
  readonly size: number
}

export function zoneSizingsOf(root: TileDeclaration, sizeOf: (id: string) => number | undefined): readonly TileZoneSizing[] {
  const out: TileZoneSizing[] = []
  const walk = (tile: TileDeclaration, parentAxis: TileAxis | null): void => {
    if (tile.kind === 'zone' && parentAxis !== null) {
      const size = sizeOf(tile.id)
      if (typeof size === 'number' && Number.isFinite(size) && size >= 0) {
        out.push({
          id: tile.id,
          member: parentAxis === 'vertical' ? 'height' : 'width',
          scroll: parentAxis === 'vertical' ? 'overflow-x' : 'overflow-y',
          size,
        })
      }
    }
    const axis = tile.axis ?? 'vertical'
    for (const child of tile.children ?? []) walk(child, axis)
  }
  walk(root, null)
  return out
}

/** **THE TREE WITH THE RECORD'S LIVE SIZES** (`D-513`): a zone's `size` is the record's figure, never the declaration's
 *  default; a zone the record leaves sizeless is `undefined` (the host writes no fixed dimension). Other tiles keep their
 *  declared sizes. The result is the tree the layout engine reads; the source declaration is not mutated. */
export function resolveTileTree(root: TileDeclaration, sizeOf: (id: string) => number | undefined): TileDeclaration {
  const walk = (tile: TileDeclaration): TileDeclaration => {
    const size = tile.kind === 'zone' ? sizeOf(tile.id) : tile.size
    return {
      ...tile,
      ...(size === undefined ? { size: undefined } : { size }),
      ...(tile.children === undefined ? {} : { children: tile.children.map(walk) }),
    }
  }
  return walk(root)
}

/** One undefined tile's self-declared minimum, on the member its parent's axis makes fixed. */
export interface TileMinSizing {
  readonly id: string
  readonly member: 'min-width' | 'min-height'
  readonly size: number
}

export function tileMinsOf(root: TileDeclaration): readonly TileMinSizing[] {
  const out: TileMinSizing[] = []
  const walk = (tile: TileDeclaration, parentAxis: TileAxis | null): void => {
    if (parentAxis !== null && tile.size === undefined && typeof tile.minSize === 'number' && Number.isFinite(tile.minSize) && tile.minSize >= 0) {
      out.push({ id: tile.id, member: parentAxis === 'vertical' ? 'min-height' : 'min-width', size: tile.minSize })
    }
    const axis = tile.axis ?? 'vertical'
    for (const child of tile.children ?? []) walk(child, axis)
  }
  walk(root, null)
  return out
}

/** The ids of the boxes whose children exceed their main axis on this viewport — the parents that scroll. */
export function tileOverflowOf(root: TileDeclaration, viewport: TileViewport, sizeOf: (id: string) => number | undefined): readonly string[] {
  const laid = layoutTiles(resolveTileTree(root, sizeOf), viewport)
  return flattenTiles(laid).filter((box) => box.overflow).map((box) => box.id)
}

/** **THE STRUCTURAL DIFF** (`D-522`): what the renderer must remove, mint and leave alone when the tree moves. The
 *  renderer's ownership set is the boot ids union every id it minted; `kindOf` answers an owned id's kind after the
 *  declaration dropped it, `paneZones` are the zones a pane record still names, and `hostChrome` is the host's lane
 *  vocabulary (the four strips and four collapse controls). Refusals are named, never thrown. */
export type TileStructuralRefusal =
  | 'tile-zone-occupied'
  | 'tile-chrome-host'
  | 'tile-chrome-unknown'
  | 'tile-stage-occupied'
  | 'tile-pane-host'
  | 'tile-parent-missing'

export interface TileMint {
  readonly tile: TileDeclaration
  /** The rendered parent's id, or null for a child of the virtual root (the host maps null to the app root). */
  readonly parentId: string | null
  /** The parent's axis, which a zone's initial arrangement-axis scroll follows. */
  readonly parentAxis: TileAxis
}

export interface TileStructuralDiff {
  readonly remove: readonly string[]
  readonly mint: readonly TileMint[]
  readonly refusals: readonly { readonly reason: TileStructuralRefusal; readonly subject: string }[]
}

/** **THE STRUCTURAL TURN'S REPORT** (`D-523`): a compact, QUOTE-FREE text an agent can read off the app root's own
 *  `tile-structure` property after a tree change. `remove` / `mint` are the applied ids in their order; `refused` is
 *  `reason:subject`. No JSON quoting means the engine's attribute serialization cannot turn it into an escaped string. */
export function tileStructuralReport(diff: TileStructuralDiff): string {
  return `remove=${diff.remove.join(',')};mint=${diff.mint.map((entry) => entry.tile.id).join(',')};refused=${diff.refusals.map((refusal) => `${refusal.reason}:${refusal.subject}`).join(',')}`
}

export function tileStructuralDiff(
  root: TileDeclaration,
  present: ReadonlySet<string>,
  owned: ReadonlySet<string>,
  kindOf: (id: string) => TileKind | undefined,
  paneZones: ReadonlySet<string>,
  hostChrome: ReadonlySet<string>,
  occupiedStages: ReadonlySet<string> = new Set(),
): TileStructuralDiff {
  const declared = new Set<string>()
  const collect = (tile: TileDeclaration): void => {
    for (const child of tile.children ?? []) {
      declared.add(child.id)
      collect(child)
    }
  }
  collect(root)

  // **THE REMOVAL IS DEEPEST-FIRST, AND THE OWNED SET'S INSERTION ORDER IS THE DEPTH ORDER**: the host seeds it in the
  // boot tree's DFS order and appends each mint AFTER its parent, so reversing it is children-before-parents without a
  // second depth table. A zone a pane record names is not removable; a host chrome lane is not the tree's to delete.
  const remove: string[] = []
  const refusals: { readonly reason: TileStructuralRefusal; readonly subject: string }[] = []
  for (const id of [...owned].reverse()) {
    if (declared.has(id)) continue
    // An id already gone from the rendered tree (a detached layer, or a document reload that re-authored the boot set) has
    // nothing to remove; only a present node is detached. The present filter is what makes the turn safe to repeat.
    if (!present.has(id)) continue
    if (kindOf(id) === 'zone' && paneZones.has(id)) {
      refusals.push({ reason: 'tile-zone-occupied', subject: id })
      continue
    }
    if (kindOf(id) === 'stage' && occupiedStages.has(id)) {
      refusals.push({ reason: 'tile-stage-occupied', subject: id })
      continue
    }
    if (hostChrome.has(id)) {
      refusals.push({ reason: 'tile-chrome-host', subject: id })
      continue
    }
    remove.push(id)
  }

  // **THE MINT IS PARENTS-FIRST**: a declared child with no rendered node is minted under the parent the tree names; a
  // parent that is absent and not itself being minted refuses the subtree (`tile-parent-missing`). A pane tile is the
  // pane composition's, a new chrome lane is the host's vocabulary's; neither is a structural mint.
  const mint: TileMint[] = []
  const willPresent = new Set(present)
  const walk = (tile: TileDeclaration): void => {
    const axis: TileAxis = tile.axis ?? 'vertical'
    for (const child of tile.children ?? []) {
      if (willPresent.has(child.id)) {
        walk(child)
        continue
      }
      const parentReady = tile.id === 'window' || willPresent.has(tile.id)
      if (!parentReady) {
        refusals.push({ reason: 'tile-parent-missing', subject: child.id })
        walk(child)
        continue
      }
      if (child.kind === 'pane') {
        refusals.push({ reason: 'tile-pane-host', subject: child.id })
        walk(child)
        continue
      }
      if (child.kind === 'chrome' && !hostChrome.has(child.id)) {
        refusals.push({ reason: 'tile-chrome-unknown', subject: child.id })
        walk(child)
        continue
      }
      mint.push({ tile: child, parentId: tile.id === 'window' ? null : tile.id, parentAxis: axis })
      willPresent.add(child.id)
      walk(child)
    }
  }
  walk(root)
  return { remove, mint, refusals }
}

/** The tree's layout plan for one viewport: the zone figures, the undefined tiles' minimums, and the overflowing parents. */
export interface TileLayoutPlan {
  readonly zones: readonly TileZoneSizing[]
  readonly mins: readonly TileMinSizing[]
  readonly overflow: readonly string[]
  /** The laid-out boxes, flattened in document order — the exact sizes the host applies when the structural area is
   *  measured (the root's height excludes the shell's top bar/tabs). */
  readonly boxes: readonly TileBox[]
}

export function tileLayoutPlan(root: TileDeclaration, viewport: TileViewport, sizeOf: (id: string) => number | undefined): TileLayoutPlan {
  const boxes = flattenTiles(layoutTiles(resolveTileTree(root, sizeOf), viewport))
  return {
    zones: zoneSizingsOf(root, sizeOf),
    mins: tileMinsOf(root),
    overflow: boxes.filter((box) => box.overflow).map((box) => box.id),
    boxes,
  }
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
    tile.reserved ?? null,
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
