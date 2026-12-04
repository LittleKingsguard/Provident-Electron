// src/shared/key-door.ts — **THE KEYBOARD'S ONE VOCABULARY** (`C-6`, `D-432`): the four foundation chords, the
// reserved set, the canonical chord grammar and the one reader the admission, the main table and the renderer's
// pre-default check share. No behaviour beyond the grammar and the sets; no store, no DOM, no `src/main/**`.
//
// **A CHORD IS CANONICAL OR IT IS NOT A CHORD.** Modifiers are `Ctrl`, `Alt`, `Shift`, `Meta` in that order, at
// least one for a MODULE key (a bare printable key would eat typing), and the key token is a single letter, a digit,
// a function key or one of the named keys. Both the keydown listener and the stored declaration normalize through
// `normalizeChord`, so `ctrl+shift+k` and `Ctrl+Shift+K` are one chord.

export type FoundationKeyRole = 'resetzoom' | 'zoomin' | 'zoomout' | 'togglefullscreen'

/** **THE FOUR NON-DESTRUCTIVE VIEW ACTS** (`D-432`): the restoration of the menu's own keys, and the ONLY chords the
 *  host binds itself. A module may not bind one (it is reserved), and the agent reaches the act through
 *  `provident.window`, never through the chord. */
export const FOUNDATION_KEYS: readonly { readonly chord: string; readonly role: FoundationKeyRole }[] = [
  { chord: 'Ctrl+0', role: 'resetzoom' },
  { chord: 'Ctrl+=', role: 'zoomin' },
  { chord: 'Ctrl+-', role: 'zoomout' },
  { chord: 'F11', role: 'togglefullscreen' },
]

/** **THE RESERVED SET** (`D-432`): the foundation's four, the shell/destructive menu roles (`quit`, `close`,
 *  reload, force reload, devtools, minimize, window zoom), and the content roles that survive the menu's removal
 *  (`undo`/`redo`/`cut`/`copy`/`paste`/`select all`). A module key naming one is DROPPED AND NAMED, never bound. */
export const RESERVED_CHORDS: ReadonlySet<string> = new Set<string>([
  ...FOUNDATION_KEYS.map((entry) => entry.chord),
  'Ctrl+Q', 'Ctrl+W', 'Ctrl+R', 'Ctrl+Shift+R', 'Ctrl+Shift+I', 'Ctrl+M', 'Alt+F4',
  'Ctrl+Z', 'Ctrl+Y', 'Ctrl+X', 'Ctrl+C', 'Ctrl+V', 'Ctrl+A',
])

const MODIFIERS = ['Ctrl', 'Alt', 'Shift', 'Meta'] as const
const NAMED_KEYS = new Set([
  'Escape', 'Enter', 'Tab', 'Space', 'Backspace', 'Delete', 'Insert', 'Home', 'End',
  'PageUp', 'PageDown', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
])
const FUNCTION_KEY = /^F(?:[1-9]|1[0-2])$/

/** **THE ONE CANONICAL SPELLING** (`D-432`): modifiers in the fixed order, a letter upper-cased, a digit, a function
 *  key or a named key; `null` for anything else. `Ctrl++` is a second spelling of `Ctrl+=` and is canonicalized to it,
 *  so the platform's two spellings are ONE chord. */
export function normalizeChord(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  if (trimmed === '') return null
  // **`Ctrl++` IS A SPELLING OF `Ctrl+=`** (`D-432`): the final `+` is the key, not a separator, so it is named before the
  // split and canonicalized to the `=` the foundation uses.
  const held = trimmed.endsWith('+') ? `${trimmed.slice(0, -1)}Plus` : trimmed
  const parts = held.split('+').map((part) => part.trim()).filter((part) => part !== '')
  if (parts.length === 0) return null
  const keyPart = parts[parts.length - 1]
  const modifiers = new Set<string>()
  for (const part of parts.slice(0, -1)) {
    const found = MODIFIERS.find((modifier) => modifier.toLowerCase() === part.toLowerCase())
    if (found === undefined) return null
    modifiers.add(found)
  }
  let key: string
  if (/^[a-zA-Z]$/.test(keyPart)) key = keyPart.toUpperCase()
  else if (/^[0-9]$/.test(keyPart)) key = keyPart
  else if (FUNCTION_KEY.test(keyPart.toUpperCase())) key = keyPart.toUpperCase()
  else if (NAMED_KEYS.has(keyPart)) key = keyPart
  else if (keyPart === '+' || keyPart === '=' || keyPart === 'Plus') key = '='
  else if (keyPart === '-') key = '-'
  else return null
  return [...MODIFIERS.filter((modifier) => modifiers.has(modifier)), key].join('+')
}

/** **A MODULE KEY IS MODIFIED OR A FUNCTION KEY** (`D-432`): a bare letter/digit would eat the page's typing; a bare
 *  F-key is a global act and is lawful (F11 itself is reserved). The foundation's `F11` is the host's, never a module's. */
export function isBarePrintable(chord: string): boolean {
  return !chord.includes('+') && !FUNCTION_KEY.test(chord)
}

/** **THE FOUNDATION'S ROLE FOR A CHORD, OR `null`**: the one lookup the main table and the renderer's pre-default check
 *  share, so a restored key and the agent's `provident.window` act are the same act. */
/** **THE CHORDS THE PAGE MUST NOT LET THE BROWSER ALSO ACT ON** (`D-432`): the foundation's four plus every loaded row's
 *  own declared keys. The renderer's listener reads it to `preventDefault` synchronously (an async main answer would be
 *  too late), while the ACTION remains main's. */
export function liveChordsOf(
  rows: readonly { readonly capabilities?: { readonly keys?: readonly { readonly key: string }[] } }[],
): ReadonlySet<string> {
  const chords = new Set<string>(FOUNDATION_KEYS.map((entry) => entry.chord))
  for (const row of rows) for (const key of row.capabilities?.keys ?? []) chords.add(key.key)
  return chords
}

export function foundationRoleFor(chord: string): FoundationKeyRole | null {
  return FOUNDATION_KEYS.find((entry) => entry.chord === chord)?.role ?? null
}
