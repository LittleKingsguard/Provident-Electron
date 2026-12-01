// tests/unit/theme-overlay.test.ts — the native title bar's pair, read off the appearance declaration (`D-247`, `D-354`
// §2c, `D-359`). The renderer owns the theme after Stage 1, so this mapping is shared and one object is sent through
// `realm.setOverlay`. The row is pure: it drives the mapping, not a window.
import { describe, expect, it } from 'vitest'

import { TITLE_BAR_OVERLAY_DARK, TITLE_BAR_OVERLAY_LIGHT, titleBarOverlayFor } from '../../src/shared/title-bar.js'

describe('theme-overlay · the pair a declaration asks for', () => {
  it('dark asks for the dark pair; light, a placeholder and a removal ask for the light pair', () => {
    expect(titleBarOverlayFor({ declaration: { value: 'dark', removal: false } })).toEqual({ ...TITLE_BAR_OVERLAY_DARK })
    expect(titleBarOverlayFor({ declaration: { value: 'light', removal: false } })).toEqual({ ...TITLE_BAR_OVERLAY_LIGHT })
    expect(titleBarOverlayFor({ declaration: { value: '', removal: true } })).toEqual({ ...TITLE_BAR_OVERLAY_LIGHT })
  })

  it('every answer is a fresh object, so no caller can move a constant by holding one', () => {
    const first = titleBarOverlayFor({ declaration: { value: 'dark', removal: false } })
    ;(first as { color: string }).color = '#000'
    expect(TITLE_BAR_OVERLAY_DARK.color).toBe('#1b222b')
    expect(titleBarOverlayFor({ declaration: { value: 'dark', removal: false } }).color).toBe('#1b222b')
  })
})
