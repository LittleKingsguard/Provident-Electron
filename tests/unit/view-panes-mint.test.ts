// tests/unit/view-panes-mint.test.ts — **FR-21: THE DECLARATION'S SIZE AND PLACE AT THE MINT** (`D-561`).
//
// The panes family is created from the composed declarations; the placeholder is the ONE creation value. It takes the
// declared `width`/`height` and writes the declared order as the record's `index`; an absent feed keeps the family's own
// default and writes no `index`, so every caller that predates the feed mints exactly as it did.
import { describe, expect, it } from 'vitest'

import { viewPanesPlaceholder } from '../../src/shared/view-shape.js'

describe('the panes mint — FR-21 (D-561)', () => {
  it('VPM-1 — a declared width/height and order reach the created record', () => {
    const family = viewPanesPlaceholder(
      ['pane-a', 'pane-x'],
      (id) => (id === 'pane-x' ? 'right' : undefined),
      (id) => (id === 'pane-x' ? { width: 200, height: 240 } : undefined),
      (id) => (id === 'pane-x' ? 1 : undefined),
    )
    expect(family['pane-x'], 'the declared figure is the record, not the 100 default').toMatchObject({
      width: 200,
      height: 240,
      zone: 'right',
      index: 1,
    })
    expect(family['pane-a'], 'the stage pane keeps the default on both axes and no order').toMatchObject({ width: 100, height: 100 })
    expect(Object.hasOwn(family['pane-a'] as object, 'index')).toBe(false)
  })

  it('VPM-2 — an absent size feed keeps the family default; a partial figure fills only its stated axis', () => {
    const family = viewPanesPlaceholder(['pane-x'], () => 'top', () => ({ height: 240 }), () => undefined)
    expect(family['pane-x']).toMatchObject({ width: 100, height: 240, zone: 'top' })
    expect(Object.hasOwn(family['pane-x'] as object, 'index')).toBe(false)
  })

  it('VPM-3 — a malformed order or figure is ignored rather than written', () => {
    const family = viewPanesPlaceholder(
      ['pane-x'],
      () => 'top',
      () => ({ width: Number.NaN, height: -4 }),
      () => 1.5,
    )
    expect(family['pane-x']).toMatchObject({ width: 100, height: 100, zone: 'top' })
    expect(Object.hasOwn(family['pane-x'] as object, 'index')).toBe(false)
  })
})
