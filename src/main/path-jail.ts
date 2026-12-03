// src/main/path-jail.ts — **THE ONE PATH JAIL, SHARED BY THE TWO DOORS THAT OPEN A DIRECTORY** (`C-18`, `C-23`): the storage
// door's manifest-declared root and the dialogue door's operator-picked one. **THE GRAMMAR IS ONE READING**: a relative path,
// dot-free, segment-bounded, depth-bounded; and **THE CONTAINMENT IS ONE READING**: the deepest existing ancestor is
// `realpath`-ed and must lie under the root's real path, so a symlink out of the root is a refusal.
//
// **THE ROOT IS THE CALLER'S AND THE RULES ARE NOT**: storage's root is `<userData>/modules/<module>/<name>`; the dialogue's is
// the directory the operator picked. Both must answer the same way for the same path, or a person's pick would be a weaker jail
// than a manifest's declaration — so the two doors cannot spell the grammar twice (`D-129`, `D-188`).
import { dirname, sep } from 'node:path'
import { realpath } from 'node:fs/promises'

/** The grammar's bounds, stated once for both doors. */
export const JAIL_SEGMENT_LIMIT = 64
export const JAIL_DEPTH_LIMIT = 8
/** One listing's bound — a refusal by name, never a silent truncation. */
export const JAIL_LIST_LIMIT = 10_000

/** ONE PATH SEGMENT. **A LEADING DOT IS REFUSED ON PURPOSE**: `.` and `..` are then unspellable, and a hidden file is a
 *  spelling neither door needs — the jail is a pattern, not a list of refused strings. */
const SEGMENT = /^[A-Za-z0-9][A-Za-z0-9._-]*$/

/** **THE JAIL, AS A READING**: a relative path split into segments, or `null` when it would leave the root. `''` is the root
 *  itself (a listing argument; a file argument refuses it — the callers say which). */
export function jail(path: unknown): readonly string[] | null {
  if (typeof path !== 'string') return null
  if (path === '') return []
  if (path.startsWith('/') || path.includes('\\') || path.includes('\0')) return null
  const parts = path.split('/')
  if (parts.length > JAIL_DEPTH_LIMIT) return null
  for (const part of parts) {
    if (part.length === 0 || part.length > JAIL_SEGMENT_LIMIT) return null
    if (!SEGMENT.test(part)) return null
  }
  return parts
}

/** **IS THE TARGET STILL BENEATH THE ROOT?** — answered by REAL paths, so a symlink cannot walk a write out of the jail. The
 *  deepest EXISTING ancestor is resolved (a target that does not exist yet is judged by its parent), and the comparison is
 *  segment-boundary-safe (`root + sep`), never a bare prefix (`/a/bc` is not under `/a/b`). */
export async function containedIn(rootReal: string, target: string): Promise<boolean> {
  let probe = target
  for (;;) {
    try {
      const real = await realpath(probe)
      return real === rootReal || real.startsWith(rootReal + sep)
    } catch {
      const parent = dirname(probe)
      if (parent === probe) return false
      probe = parent
    }
  }
}
