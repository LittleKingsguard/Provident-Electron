// src/shared/app-branding.ts — **THE SHELL'S BRANDING NAMES AND THE ANIMATION'S ONE GRAMMAR** (`D-497`, `D-498`). The
// envelope authors the app-name node, the renderer paints it and its loading ring, and main applies the process/window/dock
// half. The id is private to the foundation (the sheet still uses the `#app-name` literal), but the envelope, the renderer's
// branding turn and the main default all read the constant rather than three copies of one string. The animation validator
// lives here too because BOTH the admission and the renderer write the value into a style declaration: one grammar, so a
// seeded or census-carried value cannot reach the sheet by a path that skipped admission.
export const APP_DEFAULT_NAME = 'Provident-Electron'
/** **THE FOUNDATION'S WINDOWS APPLICATION USER MODEL ID** (`D-602`): the id `app.setAppUserModelId` receives while no
 *  module brands the app, and the id a deactivation reverts to. The platform is Windows-only; elsewhere the call is a
 *  no-op. A downstream that renames the foundation changes this beside `APP_DEFAULT_NAME` — it is the packaged app's
 *  taskbar/notification identity, never a path or a secret. */
export const APP_DEFAULT_USER_MODEL_ID = 'com.provident.electron'
export const APP_NAME_ID = 'app-name'
/** **THE PER-SPACE LOADING HOOK** (`D-499`): the attribute the foundation writes on a pane body or stage page whose apply
 *  is in flight (or just finished, for a slow one). It is distinct from the bar ring's `data-loading`, because the two
 *  rings are different surfaces and a module's own node carrying `data-loading` must not inherit the bar's rule. */
export const APP_SPACE_LOADING_ATTR = 'data-space-loading'

/** The shorthand's bound: an animation value is a handful of tokens, never a stylesheet. */
export const APP_ANIMATION_LIMIT = 200
/** The closed alphabet a CSS `animation` shorthand needs — identifiers, times, percentages, commas, and the two timing
 *  functions (`steps()`/`cubic-bezier()`) plus `var()`/`calc()`; no quote, semicolon, brace, angle bracket or at-sign. */
const APP_ANIMATION_ALPHABET = /^[A-Za-z0-9 ,.%()_+-]+$/

/** **THE ANIMATION SHORTHAND'S ONE JUDGE** (`D-498`): `null` admits, a string names the fault. The value is applied as the
 *  `--app-loading-animation` custom property, so a `;` or `}` here would be a second declaration and is refused; `url()`
 *  and `expression()` are the external/script positions the style door also refuses; control characters never pass. */
/** **THE APP USER MODEL ID'S ONE JUDGE** (`D-602`): `null` admits, a string names the fault. The platform's rule is an
 *  explicit id of at most 128 characters with no spaces; the alphabet is held to the reverse-DNS shapes the platform's own
 *  documentation recommends (`Company.Product[.Sub][-…]`), so a value can never carry a control character, a separator
 *  path, or a second argument's worth of text. The admission and the main write both ask this function. */
export function appUserModelIdRefusal(value: unknown): string | null {
  if (typeof value !== 'string') return 'appUserModelId'
  if (value.trim() === '') return 'appUserModelId:empty'
  if (value.length > 128) return 'appUserModelId:size'
  if (/[\u0000-\u001f\s]/.test(value)) return 'appUserModelId:whitespace'
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(value)) return 'appUserModelId:syntax'
  return null
}

export function appAnimationRefusal(value: unknown): string | null {
  if (typeof value !== 'string') return 'animation'
  const text = value.trim()
  if (text === '') return 'animation:empty'
  if (text.length > APP_ANIMATION_LIMIT) return 'animation:size'
  if (/[\u0000-\u001f]/.test(text) || !APP_ANIMATION_ALPHABET.test(text)) return 'animation:syntax'
  if (/url\s*\(/i.test(text) || /expression\s*\(/i.test(text) || /@import/i.test(text)) return 'animation:external'
  return null
}
