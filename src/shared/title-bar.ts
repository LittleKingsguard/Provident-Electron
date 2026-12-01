// src/shared/title-bar.ts — **THE NATIVE TITLE BAR'S PAIR, READ OFF THE APPEARANCE DECLARATION** (`D-247`, `D-354`
// §2c, `D-359`). The mapping lived in `src/main/main.ts` while main owned the theme. From Stage 1 the renderer owns it,
// so the two surfaces that paint the theme — the sheet's `[theme="dark"]` rules and the window's overlay — read ONE
// declaration and ONE mapping, and the renderer hands the pair to main through the `realm.setOverlay` route.
//
// **NO `height` IS SPELLED** (`ASM-L3-3`, `OWED-5`): the strip's figure is the platform's; this file carries the two
// colours only. A fresh object every call, so no caller can move a constant by holding one.

export interface ThemeOverlayPair {
  readonly color: string
  readonly symbolColor: string
}

export const TITLE_BAR_OVERLAY_LIGHT: ThemeOverlayPair = { color: '#fff', symbolColor: '#1b2430' }
export const TITLE_BAR_OVERLAY_DARK: ThemeOverlayPair = { color: '#1b222b', symbolColor: '#e8edf4' }

/** **THE PAIR A RECORD ASKS FOR, READ OFF THE DECLARATION THE PAGE ITSELF PAINTS.** `theme-must-stand` writes the
 *  mechanism's derivation, the renderer applies `declaration.value`, and this keys on the SAME member the sheet's
 *  `[theme="dark"]` keys on. **A PLACEHOLDER OR A REMOVAL ANSWERS THE LIGHT PAIR** — the page's authored ground, not a
 *  default: the sheet's base rules stand when no attribute is declared. */
export function titleBarOverlayFor(theme: {
  readonly declaration: { readonly value: string; readonly removal: boolean }
}): ThemeOverlayPair {
  const dark = theme.declaration.removal === false && theme.declaration.value === 'dark'
  return dark ? { ...TITLE_BAR_OVERLAY_DARK } : { ...TITLE_BAR_OVERLAY_LIGHT }
}
