// tests/unit/tiles.test.ts — **THE TILE MODEL'S FIRST SLICE** (branch `tile-layout`). Pure boxes, no DOM: the current
// top-level/middle split is expressed as a tile tree and the layout answers each tile's box. The rows are the model's
// contract: defined lengths claim first, undefined siblings share the remainder, a too-small share falls to the child's
// minimum and the parent overflows (scrolls) rather than squeezing.
import { describe, expect, it } from 'vitest'

import { activeTileRoot, flattenTiles, layoutTiles, resolveTileTree, tileLayoutKey, tileLayoutPlan, tileStructuralDiff, tileStructuralReport, zoneSizingsOf, type TileBox, type TileDeclaration } from '../../src/shared/tiles.js'

const byId = (root: TileBox, id: string): TileBox => {
  const found = flattenTiles(root).find((box) => box.id === id)
  if (found === undefined) throw new Error(`no tile '${id}'`)
  return found
}

/** **THE CURRENT SETUP, AS A TILE TREE.** The window is a vertical tile: top, middle, bottom. The middle is a horizontal
 *  tile: left, stage, right. The top/bottom/left/right are sized; the middle and the stage are not. */
const current: TileDeclaration = {
  id: 'window',
  kind: 'layout',
  axis: 'vertical',
  children: [
    { id: 'top', kind: 'zone', size: 140 },
    {
      id: 'middle',
      kind: 'layout',
      axis: 'horizontal',
      minSize: 240,
      children: [
        { id: 'left', kind: 'zone', size: 120 },
        { id: 'stage', kind: 'stage', minSize: 320 },
        { id: 'right', kind: 'zone', size: 90 },
      ],
    },
    { id: 'bottom', kind: 'zone', size: 60 },
  ],
}

describe('tile layout — the pure model (branch tile-layout)', () => {
  it('TL-1 — the current three-band setup lays out as vertical top/middle/bottom, and the middle as horizontal left/stage/right', () => {
    const box = layoutTiles(current, { width: 1200, height: 900 })
    expect([box.width, box.height], 'the window fills the viewport').toEqual([1200, 900])
    expect([byId(box, 'top').height, byId(box, 'middle').height, byId(box, 'bottom').height], 'the defined bands claim their lengths; the undefined middle takes the rest').toEqual([140, 700, 60])
    expect(byId(box, 'top').y, 'the bands are ordered top-to-bottom').toBe(0)
    expect(byId(box, 'middle').y).toBe(140)
    expect(byId(box, 'bottom').y).toBe(840)
    expect([byId(box, 'left').width, byId(box, 'stage').width, byId(box, 'right').width], 'the middle’s defined sides claim widths; the stage takes the rest').toEqual([120, 990, 90])
    expect([byId(box, 'left').x, byId(box, 'stage').x, byId(box, 'right').x], 'and are ordered left-to-right').toEqual([0, 120, 1110])
    expect([byId(box, 'left').height, byId(box, 'stage').height, byId(box, 'right').height], 'each child spans the middle fully on the cross axis').toEqual([700, 700, 700])
    expect(box.overflow, 'the setup fits').toBe(false)
  })

  it('TL-2 — undefined siblings evenly split the remainder', () => {
    const tree: TileDeclaration = {
      id: 'window', kind: 'layout', axis: 'vertical',
      children: [{ id: 'one', kind: 'zone' }, { id: 'two', kind: 'stage' }],
    }
    const box = layoutTiles(tree, { width: 500, height: 600 })
    expect([byId(box, 'one').height, byId(box, 'two').height]).toEqual([300, 300])
    expect([byId(box, 'one').y, byId(box, 'two').y]).toEqual([0, 300])
    expect(box.overflow).toBe(false)
  })

  it('TL-3 — a remainder too small for the declared minimum gives the minimum and overflows (scrolls), never squeezes', () => {
    const tree: TileDeclaration = {
      id: 'window', kind: 'layout', axis: 'vertical',
      children: [
        { id: 'one', kind: 'zone', minSize: 400 },
        { id: 'two', kind: 'stage', minSize: 400 },
      ],
    }
    const box = layoutTiles(tree, { width: 500, height: 600 })
    expect([byId(box, 'one').height, byId(box, 'two').height], 'each undefined child takes its floor').toEqual([400, 400])
    expect(box.overflow, 'the parent scrolls rather than squeezing below the floor').toBe(true)
  })

  it('TL-4 — defined lengths that exceed the parent overflow too; a defined length is never shrunk', () => {
    const tree: TileDeclaration = {
      id: 'window', kind: 'layout', axis: 'vertical',
      children: [{ id: 'one', kind: 'zone', size: 400 }, { id: 'two', kind: 'zone', size: 400 }],
    }
    const box = layoutTiles(tree, { width: 500, height: 600 })
    expect([byId(box, 'one').height, byId(box, 'two').height]).toEqual([400, 400])
    expect(box.overflow).toBe(true)
  })

  it('TL-5 — a leaf fills its parent; a nested tile’s own axis governs its children', () => {
    const leaf = layoutTiles({ id: 'window', kind: 'stage', axis: 'vertical' }, { width: 640, height: 480 })
    expect([leaf.width, leaf.height, leaf.children.length]).toEqual([640, 480, 0])
    expect(leaf.overflow).toBe(false)
    const nested: TileDeclaration = {
      id: 'window', kind: 'layout', axis: 'horizontal',
      children: [{ id: 'left', kind: 'zone', size: 100 }, {
        id: 'right', kind: 'layout', axis: 'vertical', children: [{ id: 'top', kind: 'zone', size: 50 }, { id: 'rest', kind: 'stage' }],
      }],
    }
    const box = layoutTiles(nested, { width: 900, height: 600 })
    expect([byId(box, 'left').width, byId(box, 'right').width], 'the outer horizontal axis sizes the two children').toEqual([100, 800])
    expect([byId(box, 'right').height, byId(box, 'left').height], 'and each spans the full height').toEqual([600, 600])
    expect([byId(box, 'top').height, byId(box, 'rest').height], 'the nested vertical axis sizes its own children').toEqual([50, 550])
    expect([byId(box, 'top').width, byId(box, 'rest').width], 'and each spans the right tile fully').toEqual([800, 800])
  })

  it('TL-7 — the active tree is the last LOADED module that declares one, and its window root wins', () => {
    const other: TileDeclaration = { id: 'other-window', kind: 'layout', axis: 'vertical' }
    const shape = {
      modules: [
        { name: 'first', capabilities: { tiles: [current] } },
        { name: 'second', capabilities: { tiles: [other] } },
        { name: 'third', capabilities: {} },
      ],
      loaded: ['first', 'second'],
    }
    expect(activeTileRoot(shape)?.id, 'the later loaded declarer wins').toBe('other-window')
    expect(activeTileRoot({ modules: shape.modules, loaded: ['first'] })?.id, 'an unloaded later module is ignored').toBe('window')
    expect(activeTileRoot({ modules: shape.modules, loaded: [] }), 'no loaded declarer answers null').toBeNull()
  })

  it('TL-10 — the plan reads the record’s sizes, names the minimums, and marks the parents that overflow', () => {
    const sizes = new Map([['top', 140], ['bottom', 60], ['left', 120], ['right', 90]])
    const sizeOf = (id: string): number | undefined => sizes.get(id)
    const roomy = tileLayoutPlan(current, { width: 1200, height: 900 }, sizeOf)
    expect(roomy.zones.map((entry) => [entry.id, entry.size])).toEqual([['top', 140], ['left', 120], ['right', 90], ['bottom', 60]])
    expect(roomy.mins, 'the arrangement and the stage declare their floors').toEqual([
      { id: 'middle', member: 'min-height', size: 240 },
      { id: 'stage', member: 'min-width', size: 320 },
    ])
    expect(roomy.overflow, 'a roomy viewport overflows nothing').toEqual([])
    const tight = tileLayoutPlan(current, { width: 300, height: 400 }, sizeOf)
    expect([...tight.overflow].sort(), 'the window and the arrangement both overflow').toEqual(['middle', 'window'])
    const resized = resolveTileTree(current, (id) => (id === 'top' ? 100 : sizes.get(id)))
    expect(layoutTiles(resized, { width: 1200, height: 900 }).children[0]?.height, 'the record’s live figure reaches the layout').toBe(100)
    expect(layoutTiles(resolveTileTree(current, (id) => (id === 'top' ? undefined : sizes.get(id))), { width: 1200, height: 900 }).children[0]?.height, 'a sizeless record is not defaulted by the declaration').toBe(420)
  })

  it('TL-13 — a collapsed zone takes ZERO extent in the plan, so the remainder moves to its sibling', () => {
    const sizes = new Map([['top', 140], ['bottom', 60], ['left', 120], ['right', 90]])
    const plan = tileLayoutPlan(current, { width: 1200, height: 900 }, (id) => (id === 'left' ? 0 : sizes.get(id)))
    expect(plan.zones.find((entry) => entry.id === 'left')?.size, 'the collapsed rail states no room').toBe(0)
    expect(plan.boxes.find((box) => box.id === 'stage')?.width, 'the stage takes the collapsed side’s room').toBe(1110)
  })

  it('TL-12 — the plan’s boxes are the exact arrangement/stage sizes the host applies when the area is measured', () => {
    const withChrome: TileDeclaration = {
      ...current,
      reserved: 56,
      children: [
        { id: 'top', kind: 'zone', size: 140 },
        { ...(current.children?.[1] as TileDeclaration), reserved: 56 },
        { id: 'bottom', kind: 'zone', size: 60 },
      ],
    }
    const sizes = new Map([['top', 140], ['bottom', 60], ['left', 120], ['right', 90]])
    const plan = tileLayoutPlan(withChrome, { width: 1200, height: 900 }, (id) => sizes.get(id))
    expect(plan.boxes.find((box) => box.id === 'middle')).toMatchObject({ height: 644 })
    expect(plan.boxes.find((box) => box.id === 'stage')).toMatchObject({ width: 934, height: 644 })
  })

  it('TL-11 — a chrome reservation shrinks the content split without becoming a child tile', () => {
    const withChrome: TileDeclaration = {
      ...current,
      reserved: 56,
      children: [
        { id: 'top', kind: 'zone', size: 140 },
        { ...(current.children?.[1] as TileDeclaration), reserved: 56 },
        { id: 'bottom', kind: 'zone', size: 60 },
      ],
    }
    const box = layoutTiles(withChrome, { width: 1200, height: 900 })
    expect([byId(box, 'middle').height, byId(box, 'stage').width], 'the row and the stage lose the 56px chrome lanes').toEqual([644, 934])
    expect(flattenTiles(box).map((entry) => entry.id), 'the chrome is reserved, not authored as a child').not.toContain('strip')
  })

  it('TL-14 — DECLARED CHROME LANES occupy the same boxes as the scalar reservation, with no `reserved` left to drift', () => {
    // The module's spelling since `D-517`: each strip/collapse control is a `chrome` leaf at its real position, sized `14`.
    const lane = (id: string): TileDeclaration => ({ id, kind: 'chrome', size: 14 })
    const declared: TileDeclaration = {
      id: 'window',
      kind: 'layout',
      axis: 'vertical',
      children: [
        { id: 'top', kind: 'zone', size: 140 },
        lane('top-collapse'),
        lane('zone-top-horizontal'),
        {
          id: 'middle',
          kind: 'layout',
          axis: 'horizontal',
          minSize: 240,
          children: [
            { id: 'left', kind: 'zone', size: 120 },
            lane('left-collapse'),
            lane('zone-left-vertical'),
            { id: 'stage', kind: 'stage', minSize: 320 },
            lane('zone-right-vertical'),
            { id: 'right', kind: 'zone', size: 90 },
            lane('right-collapse'),
          ],
        },
        lane('zone-bottom-horizontal'),
        { id: 'bottom', kind: 'zone', size: 60 },
        lane('bottom-collapse'),
      ],
    }
    const scalar: TileDeclaration = {
      ...current,
      reserved: 56,
      children: [
        { id: 'top', kind: 'zone', size: 140 },
        { ...(current.children?.[1] as TileDeclaration), reserved: 56 },
        { id: 'bottom', kind: 'zone', size: 60 },
      ],
    }
    const declaredBox = layoutTiles(declared, { width: 1200, height: 900 })
    const scalarBox = layoutTiles(scalar, { width: 1200, height: 900 })
    expect([byId(declaredBox, 'middle').height, byId(declaredBox, 'stage').width], 'the lanes reserve the same 56px').toEqual([644, 934])
    expect([byId(declaredBox, 'middle').height, byId(declaredBox, 'stage').width], 'and the same as the scalar reservation').toEqual([byId(scalarBox, 'middle').height, byId(scalarBox, 'stage').width])
    expect(flattenTiles(declaredBox).filter((box) => box.kind === 'chrome').length, 'the lanes are boxes, not a subtraction').toBe(8)
    expect(byId(declaredBox, 'zone-top-horizontal').y, 'each lane stands at its own place in the order').toBe(140 + 14)
  })

  it('TL-9 — the tree key is stable for the same tree and moves on a size, axis or child change', () => {
    const base = tileLayoutKey(current)
    expect(tileLayoutKey(current), 'the same declaration is the same key').toBe(base)
    expect(tileLayoutKey(null), 'no tree is the empty key').toBe('')
    const resized: TileDeclaration = { ...current, children: [{ id: 'top', kind: 'zone', size: 141 }, ...(current.children ?? []).slice(1)] }
    expect(tileLayoutKey(resized), 'a size move changes the key').not.toBe(base)
    const turned: TileDeclaration = { ...current, axis: 'horizontal' }
    expect(tileLayoutKey(turned), 'an axis move changes the key').not.toBe(base)
    const child: TileDeclaration = { id: 'layout-window', kind: 'layout', axis: 'vertical' }
    expect(tileLayoutKey(child), 'a child move changes the key').not.toBe(base)
  })

  it('TL-8 — a zone’s fixed member follows its PARENT’s axis, and a sizeless record is omitted', () => {
    const sizes = new Map([['top', 140], ['bottom', 60], ['left', 120], ['right', 90]])
    const sizings = zoneSizingsOf(current, (id) => sizes.get(id))
    expect(sizings.map((entry) => [entry.id, entry.member, entry.size])).toEqual([
      ['top', 'height', 140],
      ['left', 'width', 120],
      ['right', 'width', 90],
      ['bottom', 'height', 60],
    ])
    expect(sizings.map((entry) => entry.scroll), 'the scroll axis is the arrangement axis, the fixed member’s inverse').toEqual([
      'overflow-x', 'overflow-y', 'overflow-y', 'overflow-x',
    ])
    expect(zoneSizingsOf(current, (id) => (id === 'top' ? undefined : sizes.get(id))).map((entry) => entry.id), 'a record with no size is not defaulted').toEqual(['left', 'right', 'bottom'])
  })

  it('TL-16 — the structural diff removes owned ids the tree dropped (deepest-first), mints the missing (parents-first), and refuses by name', () => {
    const hostChrome = new Set(['top-collapse', 'zone-top-horizontal', 'left-collapse', 'zone-left-vertical', 'zone-right-vertical', 'right-collapse', 'zone-bottom-horizontal', 'bottom-collapse'])
    const boot = ['top', 'middle', 'left', 'stage', 'right', 'bottom']
    const kinds = new Map<string, TileDeclaration['kind']>([
      ['top', 'zone'], ['middle', 'layout'], ['left', 'zone'], ['stage', 'stage'], ['right', 'zone'], ['bottom', 'zone'],
      ['dropped', 'layout'], ['dropped-child', 'zone'], ['top-collapse', 'chrome'],
    ])
    const present = new Set(boot)
    const owned = new Set([...boot, 'dropped', 'dropped-child'])
    const kindOf = (id: string): TileDeclaration['kind'] | undefined => kinds.get(id)

    // A dropped layout and its child: children-before-parents in the removal, and only PRESENT ids are detached.
    const dropped = tileStructuralDiff(current, new Set([...present, 'dropped', 'dropped-child']), owned, kindOf, new Set(), hostChrome)
    expect(dropped.remove, 'the dropped subtree leaves child first').toEqual(['dropped-child', 'dropped'])
    expect(dropped.mint).toEqual([])
    expect(tileStructuralDiff(current, present, owned, kindOf, new Set(), hostChrome).remove, 'an already-absent owned id is not detached again').toEqual([])

    // A new layout WITH a child: the layout is minted under the virtual root, the child under the layout, parent axis carried.
    const fifth: TileDeclaration = {
      ...current,
      children: [...(current.children ?? []), { id: 'fifth', kind: 'layout', axis: 'horizontal', children: [{ id: 'sixth', kind: 'zone' }] }],
    }
    const added = tileStructuralDiff(fifth, present, owned, kindOf, new Set(), hostChrome)
    expect(added.mint.map((entry) => [entry.tile.id, entry.parentId, entry.parentAxis])).toEqual([
      ['fifth', null, 'vertical'],
      ['sixth', 'fifth', 'horizontal'],
    ])

    // The zone a pane record names is not removable; a host chrome lane is not the tree's to delete.
    const occupied = tileStructuralDiff(current, new Set([...present, 'dropped', 'dropped-child']), owned, kindOf, new Set(['dropped-child']), hostChrome)
    expect(occupied.remove, 'the occupied zone stays').toEqual(['dropped'])
    expect(occupied.refusals).toEqual([{ reason: 'tile-zone-occupied', subject: 'dropped-child' }])
    const lane = tileStructuralDiff(current, new Set([...present, 'top-collapse']), new Set([...owned, 'top-collapse']), kindOf, new Set(), hostChrome)
    expect(lane.refusals, 'a host lane is refused, not detached').toContainEqual({ reason: 'tile-chrome-host', subject: 'top-collapse' })

    // A declared chrome id outside the host vocabulary is refused; a declared pane is the pane composition's, not a mint.
    const unknownChrome: TileDeclaration = { id: 'window', kind: 'layout', axis: 'vertical', children: [{ id: 'weird', kind: 'chrome', size: 14 }] }
    expect(tileStructuralDiff(unknownChrome, new Set(), new Set(), () => undefined, new Set(), hostChrome).refusals).toEqual([
      { reason: 'tile-chrome-unknown', subject: 'weird' },
    ])
    const paneTree: TileDeclaration = { id: 'window', kind: 'layout', axis: 'vertical', children: [{ id: 'pane-x', kind: 'pane' }] }
    expect(tileStructuralDiff(paneTree, new Set(), new Set(), () => undefined, new Set(), hostChrome).refusals).toEqual([
      { reason: 'tile-pane-host', subject: 'pane-x' },
    ])

    // A refused parent refuses the subtree: the pane's child has no parent to stand under.
    const orphanTree: TileDeclaration = {
      id: 'window', kind: 'layout', axis: 'vertical',
      children: [{ id: 'pane-x', kind: 'pane', axis: 'vertical', children: [{ id: 'child', kind: 'zone' }] }],
    }
    expect(tileStructuralDiff(orphanTree, new Set(), new Set(), () => undefined, new Set(), hostChrome).refusals).toEqual([
      { reason: 'tile-pane-host', subject: 'pane-x' },
      { reason: 'tile-parent-missing', subject: 'child' },
    ])
  })

  it('TL-18 — a stage with contributed pages is refused removal, like a populated zone; an empty stage is removable', () => {
    const noStage: TileDeclaration = { id: 'window', kind: 'layout', axis: 'vertical', children: [{ id: 'top', kind: 'zone' }] }
    const kinds = new Map<string, TileDeclaration['kind']>([['stage', 'stage'], ['top', 'zone']])
    const kindOf = (id: string): TileDeclaration['kind'] | undefined => kinds.get(id)
    const owned = new Set(['stage'])
    const present = new Set(['stage'])
    const refused = tileStructuralDiff(noStage, present, owned, kindOf, new Set(), new Set(), new Set(['stage']))
    expect(refused.remove, 'the occupied stage stays').toEqual([])
    expect(refused.refusals).toEqual([{ reason: 'tile-stage-occupied', subject: 'stage' }])
    const empty = tileStructuralDiff(noStage, present, owned, kindOf, new Set(), new Set())
    expect(empty.remove, 'an empty stage is removable').toEqual(['stage'])
  })

  it('TL-17 — the structural report is a quote-free text naming the removal, the mint and each refusal', () => {
    const diff = {
      remove: ['extra'],
      mint: [{ tile: { id: 'fifth', kind: 'zone' } as TileDeclaration, parentId: null, parentAxis: 'vertical' as const }],
      refusals: [{ reason: 'tile-zone-occupied' as const, subject: 'top' }],
    }
    expect(tileStructuralReport(diff)).toBe('remove=extra;mint=fifth;refused=tile-zone-occupied:top')
    expect(tileStructuralReport({ remove: [], mint: [], refusals: [] }), 'an idle turn states its three empty lists').toBe('remove=;mint=;refused=')
  })

  it('TL-15 — a zone RE-PARENTED onto the other axis takes that axis’s member AND its scroll, with no static table', () => {
    // The same four zone ids under a HORIZONTAL window: the fixed member is width and the arrangement/scroll axis is y.
    const sideways: TileDeclaration = {
      id: 'window',
      kind: 'layout',
      axis: 'horizontal',
      children: [
        { id: 'top', kind: 'zone' },
        { id: 'bottom', kind: 'zone' },
      ],
    }
    const sizes = new Map([['top', 140], ['bottom', 60]])
    const sizings = zoneSizingsOf(sideways, (id) => sizes.get(id))
    expect(sizings.map((entry) => [entry.id, entry.member, entry.scroll, entry.size])).toEqual([
      ['top', 'width', 'overflow-y', 140],
      ['bottom', 'width', 'overflow-y', 60],
    ])
    const plan = tileLayoutPlan(sideways, { width: 1200, height: 900 }, (id) => sizes.get(id))
    expect(plan.zones.map((entry) => [entry.id, entry.member, entry.scroll]), 'the plan carries the same derivation').toEqual([
      ['top', 'width', 'overflow-y'],
      ['bottom', 'width', 'overflow-y'],
    ])
    // The vertical spelling stays the inverse pair, so the row proves a DERIVATION and not a swapped constant.
    const all = new Map([['top', 140], ['bottom', 60], ['left', 120], ['right', 90]])
    expect(zoneSizingsOf(current, (id) => all.get(id)).map((entry) => [entry.member, entry.scroll])).toEqual([
      ['height', 'overflow-x'], ['width', 'overflow-y'], ['width', 'overflow-y'], ['height', 'overflow-x'],
    ])
  })

  it('TL-6 — flattenTiles is document order, parents before children', () => {
    const box = layoutTiles(current, { width: 1200, height: 900 })
    expect(flattenTiles(box).map((entry) => entry.id)).toEqual(['window', 'top', 'middle', 'left', 'stage', 'right', 'bottom'])
  })

  it('TL-19 — an OVERLAY chrome lane is in the child order but claims no axis space (D-560)', () => {
    const tree: TileDeclaration = {
      id: 'row',
      kind: 'layout',
      axis: 'horizontal',
      children: [
        { id: 'left', kind: 'zone', size: 100 },
        { id: 'stage', kind: 'stage' },
        { id: 'control', kind: 'chrome', size: 14, overlay: true },
      ],
    }
    const box = layoutTiles(tree, { width: 300, height: 100 })
    expect([byId(box, 'left').width, byId(box, 'stage').width, byId(box, 'control').width]).toEqual([100, 200, 0])
  })
})
