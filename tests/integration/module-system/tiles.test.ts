// tests/integration/module-system/tiles.test.ts — **THE TILE MODULE'S DECLARATION AND THE DEMO'S DEPENDENCY** (branch
// `tile-layout`, phase 2; `D-510`). The module is a declaration-only source: `capabilities.tiles` carries the current
// window tree, and the demo requires it by name and exact version. The layout engine is the pure one; this row proves the
// source module's tree is the current setup, not a second spelling.
import { describe, expect, it } from 'vitest'

import { admitTiles } from '../../../src/main/modules/admission.js'
import type { LoadedModule } from '../../../src/main/modules/loader.js'
import type { ModuleManifest } from '../../../src/shared/types.js'
import { flattenTiles, layoutTiles, zoneSizingsOf, type TileBox } from '../../../src/shared/tiles.js'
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
    expect([byId(box, 'top').height, byId(box, 'arrangement').height, byId(box, 'bottom').height]).toEqual([140, 644, 60])
    expect([byId(box, 'left').width, byId(box, 'stage').width, byId(box, 'right').width]).toEqual([120, 934, 90])
    expect([byId(box, 'stage').kind, byId(box, 'arrangement').kind], 'the stage and the row are tile kinds').toEqual(['stage', 'layout'])
    // **THE CHROME IS IN THE TREE** (`D-517`): each lane is a declared `chrome` leaf of `14`, so the declaration states the
    // host chrome's order and thickness instead of leaving a scalar reservation to drift from the envelope's markup.
    const chromeIds = ['top-collapse', 'zone-top-horizontal', 'left-collapse', 'zone-left-vertical', 'zone-right-vertical', 'right-collapse', 'zone-bottom-horizontal', 'bottom-collapse']
    expect(chromeIds.map((id) => byId(box, id).kind), 'every lane is a chrome tile').toEqual(chromeIds.map(() => 'chrome'))
    expect(chromeIds.map((id) => byId(box, id).children.length), 'the eight lanes are leaves').toEqual(chromeIds.map(() => 0))
    expect([byId(box, 'top-collapse').height, byId(box, 'zone-top-horizontal').height], 'the root lanes are 14 high').toEqual([14, 14])
    expect([byId(box, 'zone-left-vertical').width, byId(box, 'right-collapse').width], 'the row lanes are 14 wide').toEqual([14, 14])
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
})
