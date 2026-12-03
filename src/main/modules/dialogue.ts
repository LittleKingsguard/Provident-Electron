// src/main/modules/dialogue.ts — **THE DECLARED DIALOGUE DOOR** (`C-23`, `D-413`): the host's picker behind a module's declared
// dialogue, and the grant the operator's pick creates.
//
// **THE GRANT IS THE PICK**: a `file` handle reads only paths its most recent `open()` returned; a `save` handle writes the one
// path it returned; a `directory` handle reads, writes and lists RELATIVE paths under the one root it returned. **THE JAIL IS
// `src/main/path-jail.ts`'S**, the same grammar and containment the storage door uses (`C-18`), so a person's pick is never a
// weaker jail than a manifest's declaration. **EVERY USE HAS AN INVERSE**: the grant and the handle die with the activation.
//
// **THE HOST OWNS THE PICKER**: this table takes the `open` function as an argument; `main.ts` wires Electron's dialogs, a
// battery wires a fake, and nothing here names Electron.
import { mkdir, readFile, readdir, realpath, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

import type {
  DialogueHandle,
  DialogueListAnswer,
  DialogueOpenAnswer,
  DialogueReadAnswer,
  DialogueTable,
  DialogueWriteAnswer,
  Refusal,
} from '../../shared/module-contract.js'
import type { ModuleCapabilities } from '../../shared/types.js'
import { DIALOGUE_KINDS, DIALOGUE_NAME, DIALOGUE_TEXT_LIMIT, declaredDialogues } from '../../shared/dialogue-door.js'
import { containedIn, jail, JAIL_LIST_LIMIT } from '../path-jail.js'

type Kind = 'file' | 'save' | 'directory'

/** **THE HOST'S ONE DIALOG FUNCTION** (`D-413`/`D-420`): show the operator's dialog of that kind and answer the chosen paths
 *  — an empty list for a cancel. The host, not this table, decides how the dialog is shown. */
export interface DialogueHost {
  open(kind: Kind): Promise<readonly string[]>
}

const refuse = (reason: Refusal['reason'], subject: string, message: string): Refusal => ({ status: 'refused', reason, subject, message })

/** One dialogue's most recent pick: the chosen paths, and — for a `directory` grant — the one root they name, both as the
 *  operator gave it and as its real path (the jail's comparison is on the real one). */
interface Pick {
  readonly paths: ReadonlySet<string>
  readonly root: string | null
  readonly rootReal: string | null
}

export function dialogueTable(capabilities: ModuleCapabilities | undefined, host: DialogueHost): DialogueTable {
  const kinds = new Map<string, Kind>()
  for (const declaration of declaredDialogues(capabilities)) {
    const name = typeof declaration?.name === 'string' ? declaration.name : ''
    if (!DIALOGUE_NAME.test(name) || !DIALOGUE_KINDS.includes(declaration.kind) || kinds.has(name)) continue
    kinds.set(name, declaration.kind as Kind)
  }
  const picks = new Map<string, Pick>()
  let closed = false

  /** **THE DIRECTORY GRANT'S ONE READING** (`D-421`): a RELATIVE path inside the picked root, resolved under it and contained
   *  by the jail — `''` is the root itself (a listing argument; the file verbs refuse it). */
  const underRoot = async (name: string, path: unknown, allowRoot: boolean): Promise<{ readonly abs: string } | Refusal> => {
    const pick = picks.get(name)
    if (pick?.root === null || pick?.root === undefined || pick.rootReal === null) {
      return refuse('dialogue-path-refused', `${name}:${String(path)}`, "the dialogue's most recent pick named no directory")
    }
    const parts = jail(path)
    if (parts === null || (!allowRoot && parts.length === 0)) {
      return refuse('dialogue-path-refused', `${name}:${typeof path === 'string' ? path : '(not a string)'}`, 'a path is relative, dot-free, and inside the picked root')
    }
    const abs = join(pick.root, ...parts)
    if (!(await containedIn(pick.rootReal, abs))) {
      return refuse('dialogue-path-refused', `${name}:${parts.join('/')}`, 'the resolved path leaves the picked root')
    }
    return { abs }
  }

  const handle = (name: string): DialogueHandle => {
    const known = kinds.has(name)
    /** **THE NAME IS JUDGED BEFORE THE DIALOG**: an undeclared name is `dialogue-unknown`, a closed table
     *  `dialogue-withdrawn` — neither reaches the host. */
    const gate = (): Refusal | null => {
      if (!known) return refuse('dialogue-unknown', name, `the manifest declares no dialogue '${name}'`)
      if (closed) return refuse('dialogue-withdrawn', name, `the dialogue '${name}' was closed with its module's activation`)
      return null
    }
    /** **THE KIND'S VERB** (`D-420`/`D-421`): a dialogue carries the verbs its kind names and refuses the others by name. */
    const wrongKind = (verb: string): Refusal => refuse('dialogue-kind-refused', `${name}:${verb}`, `a '${String(kinds.get(name))}' dialogue does not ${verb}`)

    return {
      async open(): Promise<DialogueOpenAnswer | Refusal> {
        const refused = gate()
        if (refused !== null) return refused
        const kind = kinds.get(name) as Kind
        try {
          const paths = await host.open(kind)
          let root: string | null = null
          let rootReal: string | null = null
          if (kind === 'directory' && paths.length > 0) {
            root = paths[0] as string
            try {
              rootReal = await realpath(root)
            } catch {
              rootReal = null
            }
          }
          picks.set(name, { paths: new Set(paths), root, rootReal })
          return { status: 'answered', paths }
        } catch (error) {
          return refuse('dialogue-failed', name, `the host could not open the dialog (${String((error as { code?: string }).code ?? 'error')})`)
        }
      },
      async read(path: string): Promise<DialogueReadAnswer> {
        const refused = gate()
        if (refused !== null) return refused
        const kind = kinds.get(name)
        /** The one file path this read is about: the picked path for a `file` grant, a relative one under a `directory`. */
        let target: string | null = null
        if (kind === 'file' || kind === 'save') {
          if (kind === 'save') return wrongKind('read')
          const pick = picks.get(name)
          if (pick === undefined || typeof path !== 'string' || !pick.paths.has(path)) {
            return refuse('dialogue-path-refused', `${name}:${typeof path === 'string' ? path : '(not a string)'}`, "a path outside the operator's most recent pick")
          }
          target = path
        } else {
          const at = await underRoot(name, path, false)
          if ('status' in at) return at
          target = at.abs
        }
        try {
          const text = await readFile(target, 'utf8')
          const bytes = Buffer.byteLength(text, 'utf8')
          // **THE READ IS BOUNDED** (`C-18`'s bound, one door over): a file past it is refused by name, never truncated.
          if (bytes > DIALOGUE_TEXT_LIMIT) {
            return refuse('dialogue-body-refused', `${name}:${target}`, `the file is ${String(bytes)} bytes; the door's bound is ${String(DIALOGUE_TEXT_LIMIT)}`)
          }
          return { status: 'answered', text }
        } catch (error) {
          // **AN ABSENT FILE IS AN ANSWER, NOT AN ERROR** (`C-18`'s read arm): `null` says the file is not there.
          if ((error as { code?: string }).code === 'ENOENT') return { status: 'answered', text: null }
          return refuse('dialogue-failed', `${name}:${target}`, `the host could not read the file (${String((error as { code?: string }).code ?? 'error')})`)
        }
      },
      async write(path: string, text: string): Promise<DialogueWriteAnswer> {
        const refused = gate()
        if (refused !== null) return refused
        const kind = kinds.get(name)
        let target: string | null = null
        if (kind === 'save') {
          const pick = picks.get(name)
          if (pick === undefined || typeof path !== 'string' || !pick.paths.has(path)) {
            return refuse('dialogue-path-refused', `${name}:${typeof path === 'string' ? path : '(not a string)'}`, "a path outside the operator's most recent pick")
          }
          target = path
        } else if (kind === 'directory') {
          const at = await underRoot(name, path, false)
          if ('status' in at) return at
          target = at.abs
        } else {
          return wrongKind('write')
        }
        if (typeof text !== 'string') return refuse('dialogue-body-refused', `${name}:${String(path)}`, 'a body is text')
        const bytes = Buffer.byteLength(text, 'utf8')
        if (bytes > DIALOGUE_TEXT_LIMIT) {
          return refuse('dialogue-body-refused', `${name}:${String(path)}`, `the body is ${String(bytes)} bytes; the door's bound is ${String(DIALOGUE_TEXT_LIMIT)}`)
        }
        try {
          await mkdir(dirname(target), { recursive: true })
          // **A SECOND CONTAINMENT READ, AFTER THE mkdir** (`C-18`'s rule): the parent that did not exist is now real, and a
          // symlink planted between the reads must not be followed out of the jail.
          const pick = picks.get(name)
          if (kind === 'directory' && pick?.rootReal !== null && pick?.rootReal !== undefined && !(await containedIn(pick.rootReal, target))) {
            return refuse('dialogue-path-refused', `${name}:${String(path)}`, 'the resolved path leaves the picked root')
          }
          await writeFile(target, text, 'utf8')
          return { status: 'answered', bytes }
        } catch (error) {
          return refuse('dialogue-failed', `${name}:${target}`, `the host could not write the file (${String((error as { code?: string }).code ?? 'error')})`)
        }
      },
      async list(path?: string): Promise<DialogueListAnswer> {
        const refused = gate()
        if (refused !== null) return refused
        if (kinds.get(name) !== 'directory') return wrongKind('list')
        const at = await underRoot(name, path ?? '', true)
        if ('status' in at) return at
        try {
          const entries = await readdir(at.abs, { withFileTypes: true })
          if (entries.length > JAIL_LIST_LIMIT) {
            return refuse('dialogue-limit-refused', `${name}:${String(path ?? '')}`, `the listing has ${String(entries.length)} entries; the door's bound is ${String(JAIL_LIST_LIMIT)}`)
          }
          return { status: 'answered', names: entries.map((entry) => entry.name) }
        } catch (error) {
          if ((error as { code?: string }).code === 'ENOENT') return { status: 'answered', names: [] }
          return refuse('dialogue-failed', `${name}:${at.abs}`, `the host could not list the directory (${String((error as { code?: string }).code ?? 'error')})`)
        }
      },
    }
  }

  return {
    names: [...kinds.keys()],
    handle,
    close: (): void => {
      closed = true
    },
  }
}
