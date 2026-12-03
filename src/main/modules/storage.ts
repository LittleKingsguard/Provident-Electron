// src/main/modules/storage.ts — **THE DECLARED STORAGE DOOR** (`C-18`, `D-403`): a module's manifest names the durable
// roots it may write, and the host — not the module — places the directory, jails every path to it, bounds the body and
// closes the handles when the module is deactivated.
//
// **THE DECLARATION IS THE ALLOW-LIST, AND THERE IS NO PATH POSITION.** A `ctx.storage(name)` resolves against the
// manifest; a name it does not carry is `storage-unknown`; a path is RELATIVE to the host's root and the host joins it,
// refusing any segment that would leave it. So the disk a module can reach is the one the operator reviewed, exactly as
// `C-17`'s endpoint is the one the manifest names.
//
// **EVERY USE HAS AN INVERSE** (`S-23`'s rule at this door): the table is per activation, `close()` is idempotent, and a
// handle answers `storage-withdrawn` after it — a deactivated module cannot write one byte more. **THE FILES PERSIST**:
// durability is the capability, so the inverse ends the ACCESS and never the data.
import { createHash } from 'node:crypto'
import { lstat, mkdir, readFile, readdir, realpath, rm, writeFile } from 'node:fs/promises'
import { dirname, join, sep } from 'node:path'

import type {
  Refusal,
  StorageHandle,
  StorageList,
  StorageRead,
  StorageRemove,
  StorageTable,
  StorageWrite,
} from '../../shared/module-contract.js'
import type { ModuleCapabilities } from '../../shared/types.js'
import { STORAGE_NAME, storageNames } from '../../shared/storage-door.js'

/** **THE HOST'S BOUNDS, STATED ONCE.** A file body, a path segment, the depth of a path and one listing's size — each a
 *  REFUSAL by name when passed, never a silent truncation. **NO FIGURE IS THE DECLARATION'S**: a per-root quota would be a
 *  second authority beside these constants with no reader (`D-129`, `D-174`). */
export const STORAGE_FILE_LIMIT = 1024 * 1024
export const STORAGE_SEGMENT_LIMIT = 64
export const STORAGE_DEPTH_LIMIT = 8
export const STORAGE_LIST_LIMIT = 10_000

export type { StorageTable }

const refuse = (reason: Refusal['reason'], subject: string, message: string): Refusal => ({
  status: 'refused',
  reason,
  subject,
  message,
})

/** ONE PATH SEGMENT. **A LEADING DOT IS REFUSED ON PURPOSE**: `.` and `..` are then unspellable, and a hidden file is a
 *  spelling this door does not need — the jail is stated by a pattern rather than by a list of refused strings. */
const SEGMENT = /^[A-Za-z0-9][A-Za-z0-9._-]*$/

/** **THE JAIL, AS A READING**: a relative path split into segments, or `null` when it would leave the root. `''` is the
 *  root itself and is a legal LISTING argument (and an illegal file argument — the callers say which). */
export function jail(path: unknown): readonly string[] | null {
  if (typeof path !== 'string') return null
  if (path === '') return []
  if (path.startsWith('/') || path.includes('\\') || path.includes('\0')) return null
  const parts = path.split('/')
  if (parts.length > STORAGE_DEPTH_LIMIT) return null
  for (const part of parts) {
    if (part.length === 0 || part.length > STORAGE_SEGMENT_LIMIT) return null
    if (!SEGMENT.test(part)) return null
  }
  return parts
}

/** **IS THE TARGET STILL BENEATH THE ROOT?** — answered by REAL paths, so a symlink a module somehow planted (or a
 *  directory moved under it) cannot walk the write out of the jail. The deepest EXISTING ancestor is resolved (a target
 *  that does not exist yet is judged by its parent), and the comparison is segment-boundary-safe (`root + sep`), never a
 *  bare prefix (`/a/bc` is not under `/a/b`). */
async function contained(rootReal: string, target: string): Promise<boolean> {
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

/** A STABLE SUBJECT FOR A FS ERROR, so a refusal names the operation and the path without leaking a host path. */
const digest = (text: string): string => createHash('sha1').update(text).digest('hex').slice(0, 12)

/** **THE TABLE IS BUILT BY THE HOST, NOT FROM THE CALL** (`C-17`'s rule): a declaration admission would refuse is skipped by
 *  the shared reader, so a hand-written profile cannot smuggle a root past the install gate — the name simply does not
 *  resolve. **A HOST THAT PLACED NOTHING DOES NOT BUILD THIS TABLE** (`src/shared/storage-door.ts`'s arm answers instead), so
 *  this function may take the root as a certainty.
 */
export function storageTable(
  capabilities: ModuleCapabilities | undefined,
  options: { readonly root: string; readonly module: string },
): StorageTable {
  const roots = new Map<string, string>()
  for (const name of storageNames(capabilities)) {
    roots.set(name, join(options.root, 'modules', options.module, name))
  }
  let closed = false
  const realOf = new Map<string, string>()

  /** The root's REAL path, created on first use. Cached after the first success; a failure is the caller's refusal. */
  const ensureRoot = async (name: string): Promise<string | null> => {
    const base = roots.get(name)
    if (base === undefined) return null
    const held = realOf.get(name)
    if (held !== undefined) return held
    try {
      await mkdir(base, { recursive: true })
      const real = await realpath(base)
      realOf.set(name, real)
      return real
    } catch {
      return null
    }
  }

  const handle = (name: string): StorageHandle => {
    const known = roots.has(name)
    /** **THE NAME IS JUDGED BEFORE THE DISK** (`C-18`'s allow-list): an undeclared name is `storage-unknown` on every verb,
     *  and a declared one is `storage-withdrawn` once the activation is gone — neither ever reaches a path or an fs call. */
    const gate = (): Refusal | null => {
      if (!known) return refuse('storage-unknown', name, `the manifest declares no storage root '${name}'`)
      if (closed) return refuse('storage-withdrawn', name, `the storage root '${name}' was closed with its module's activation`)
      return null
    }
    const guard = async (path: unknown, allowRoot: boolean): Promise<{ readonly real: string; readonly abs: string } | Refusal> => {
      const parts = jail(path)
      if (parts === null || (!allowRoot && parts.length === 0)) {
        return refuse('storage-path-refused', `${name}:${typeof path === 'string' ? path : '(not a string)'}`, 'a path is relative, dot-free, and inside the declared root')
      }
      const real = await ensureRoot(name)
      // **A ROOT THE HOST COULD NOT PLACE IS A FAILURE, NOT AN ABSENCE** (`C-18`): the host built this table, so a create or
      // a `realpath` that threw is its own error and the module must not read it as "no root declared".
      if (real === null) return refuse('storage-failed', name, 'the host could not place the declared root')
      const abs = join(real, ...parts)
      if (!(await contained(real, abs))) {
        return refuse('storage-path-refused', `${name}:${parts.join('/')}`, 'the resolved path leaves the declared root')
      }
      return { real, abs }
    }

    return {
      async read(path: string): Promise<StorageRead> {
        const refusedNow = gate()
        if (refusedNow !== null) return refusedNow
        const at = await guard(path, false)
        if ('status' in at) return at
        try {
          return { status: 'answered', text: await readFile(at.abs, 'utf8') }
        } catch (error) {
          if ((error as { code?: string }).code === 'ENOENT') return { status: 'answered', text: null }
          return refuse('storage-failed', `${name}:read:${digest(at.abs)}`, `the host could not read the file (${String((error as { code?: string }).code ?? 'error')})`)
        }
      },

      async write(path: string, text: string): Promise<StorageWrite> {
        const refusedNow = gate()
        if (refusedNow !== null) return refusedNow
        if (typeof text !== 'string') return refuse('storage-body-refused', `${name}:${String(path)}`, 'a body is text')
        const bytes = Buffer.byteLength(text, 'utf8')
        if (bytes > STORAGE_FILE_LIMIT) {
          return refuse('storage-body-refused', `${name}:${String(path)}`, `the body is ${String(bytes)} bytes; the door's bound is ${String(STORAGE_FILE_LIMIT)}`)
        }
        const at = await guard(path, false)
        if ('status' in at) return at
        try {
          await mkdir(dirname(at.abs), { recursive: true })
          // **A SECOND CONTAINMENT READ, AFTER THE mkdir**: the parent that did not exist is now real, and a symlink
          // planted between the two reads must not be followed out of the jail.
          if (!(await contained(at.real, at.abs))) {
            return refuse('storage-path-refused', `${name}:${String(path)}`, 'the resolved path leaves the declared root')
          }
          await writeFile(at.abs, text, 'utf8')
          return { status: 'answered', bytes }
        } catch (error) {
          return refuse('storage-failed', `${name}:write:${digest(at.abs)}`, `the host could not write the file (${String((error as { code?: string }).code ?? 'error')})`)
        }
      },

      async list(path?: string): Promise<StorageList> {
        const refusedNow = gate()
        if (refusedNow !== null) return refusedNow
        const at = await guard(path ?? '', true)
        if ('status' in at) return at
        try {
          const entries = await readdir(at.abs, { withFileTypes: true })
          if (entries.length > STORAGE_LIST_LIMIT) {
            return refuse('storage-limit-refused', `${name}:${String(path ?? '')}`, `the listing has ${String(entries.length)} entries; the door's bound is ${String(STORAGE_LIST_LIMIT)}`)
          }
          return { status: 'answered', names: entries.map((entry) => entry.name) }
        } catch (error) {
          if ((error as { code?: string }).code === 'ENOENT') return { status: 'answered', names: [] }
          return refuse('storage-failed', `${name}:list:${digest(at.abs)}`, `the host could not list the directory (${String((error as { code?: string }).code ?? 'error')})`)
        }
      },

      async remove(path: string): Promise<StorageRemove> {
        const refusedNow = gate()
        if (refusedNow !== null) return refusedNow
        const at = await guard(path, false)
        if ('status' in at) return at
        try {
          await lstat(at.abs)
        } catch (error) {
          if ((error as { code?: string }).code === 'ENOENT') return { status: 'answered', removed: false }
          return refuse('storage-failed', `${name}:remove:${digest(at.abs)}`, `the host could not inspect the path (${String((error as { code?: string }).code ?? 'error')})`)
        }
        try {
          await rm(at.abs, { recursive: true, force: true })
          return { status: 'answered', removed: true }
        } catch (error) {
          return refuse('storage-failed', `${name}:remove:${digest(at.abs)}`, `the host could not remove the path (${String((error as { code?: string }).code ?? 'error')})`)
        }
      },
    }
  }

  return {
    names: [...roots.keys()],
    handle,
    close: (): void => {
      closed = true
    },
  }
}
