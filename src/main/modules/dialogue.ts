// src/main/modules/dialogue.ts — **THE DECLARED DIALOGUE DOOR** (`C-23`, `D-413`): the host's dialog behind a module's declared
// dialogue, and the grant the operator's pick creates.
//
// **THE GRANT IS THE PICK**: a handle may read only a path its most recent `open()` returned, so the module's reach is exactly
// what the person chose — and the grant dies with the activation (`dialogue-withdrawn`). **THE HOST OWNS THE PICKER**: this
// table takes the `open` function as an argument; `main.ts` wires Electron's `dialog.showOpenDialog`, a battery wires a fake,
// and nothing here names Electron.
import { readFile, writeFile } from 'node:fs/promises'

import type {
  DialogueHandle,
  DialogueOpenAnswer,
  DialogueReadAnswer,
  DialogueTable,
  DialogueWriteAnswer,
  Refusal,
} from '../../shared/module-contract.js'
import type { ModuleCapabilities } from '../../shared/types.js'
import { DIALOGUE_KINDS, DIALOGUE_NAME, DIALOGUE_TEXT_LIMIT, declaredDialogues } from '../../shared/dialogue-door.js'

/** **THE HOST'S ONE PICKER FUNCTION** (`D-413`): show the operator's dialog of that kind and answer the chosen paths — an
 *  empty list for a cancel. The host, not this table, decides how the dialog is shown. */
export interface DialogueHost {
  open(kind: 'file' | 'save' | 'directory'): Promise<readonly string[]>
}

const refuse = (reason: Refusal['reason'], subject: string, message: string): Refusal => ({ status: 'refused', reason, subject, message })

export function dialogueTable(capabilities: ModuleCapabilities | undefined, host: DialogueHost): DialogueTable {
  const kinds = new Map<string, 'file' | 'save' | 'directory'>()
  for (const declaration of declaredDialogues(capabilities)) {
    const name = typeof declaration?.name === 'string' ? declaration.name : ''
    if (!DIALOGUE_NAME.test(name) || !DIALOGUE_KINDS.includes(declaration.kind) || kinds.has(name)) continue
    kinds.set(name, declaration.kind)
  }
  /** One activation's grants: the paths the operator picked, per dialogue, REPLACED by each `open()`. */
  const grants = new Map<string, ReadonlySet<string>>()
  let closed = false

  const handle = (name: string): DialogueHandle => {
    const known = kinds.has(name)
    /** **THE NAME IS JUDGED BEFORE THE PICKER**: an undeclared name is `dialogue-unknown`, a closed table `dialogue-withdrawn`. */
    const gate = (): Refusal | null => {
      if (!known) return refuse('dialogue-unknown', name, `the manifest declares no dialogue '${name}'`)
      if (closed) return refuse('dialogue-withdrawn', name, `the dialogue '${name}' was closed with its module's activation`)
      return null
    }
    return {
      async open(): Promise<DialogueOpenAnswer | Refusal> {
        const refused = gate()
        if (refused !== null) return refused
        try {
          const paths = await host.open(kinds.get(name) as 'file' | 'save' | 'directory')
          grants.set(name, new Set(paths))
          return { status: 'answered', paths }
        } catch (error) {
          return refuse('dialogue-failed', name, `the host could not open the dialog (${String((error as { code?: string }).code ?? 'error')})`)
        }
      },
      async read(path: string): Promise<DialogueReadAnswer> {
        const refused = gate()
        if (refused !== null) return refused
        // **THE KIND'S VERB** (`D-420`): only a `file` dialogue reads; a `save` grant is a write target.
        if (kinds.get(name) !== 'file') return refuse('dialogue-kind-refused', `${name}:read`, `a '${String(kinds.get(name))}' dialogue does not read`)
        // **THE GRANT IS THE MOST RECENT PICK AND NOTHING ELSE** (`D-413`): a path the operator did not choose is refused
        // before any fs call, and a handle that never opened has no grant at all.
        const granted = grants.get(name)
        if (granted === undefined || typeof path !== 'string' || !granted.has(path)) {
          return refuse('dialogue-path-refused', `${name}:${typeof path === 'string' ? path : '(not a string)'}`, "a path outside the operator's most recent pick")
        }
        try {
          const text = await readFile(path, 'utf8')
          const bytes = Buffer.byteLength(text, 'utf8')
          if (bytes > DIALOGUE_TEXT_LIMIT) {
            return refuse('dialogue-body-refused', `${name}:${path}`, `the file is ${String(bytes)} bytes; the door's bound is ${String(DIALOGUE_TEXT_LIMIT)}`)
          }
          return { status: 'answered', text }
        } catch (error) {
          return refuse('dialogue-failed', `${name}:${path}`, `the host could not read the picked file (${String((error as { code?: string }).code ?? 'error')})`)
        }
      },
      /** **THE SAVE DIALOGUE'S VERB** (`D-420`): write the text at the path the operator chose in its most recent `open()`,
       *  bounded like the read. A `file`/`directory` dialogue answers `dialogue-kind-refused`, and a path outside the grant is
       *  `dialogue-path-refused` before any fs call — the operator's pick is the grant, exactly as the read's. */
      async write(path: string, text: string): Promise<DialogueWriteAnswer> {
        const refused = gate()
        if (refused !== null) return refused
        if (kinds.get(name) !== 'save') return refuse('dialogue-kind-refused', `${name}:write`, `a '${String(kinds.get(name))}' dialogue does not write`)
        if (typeof text !== 'string') return refuse('dialogue-body-refused', `${name}:${String(path)}`, 'a body is text')
        const bytes = Buffer.byteLength(text, 'utf8')
        if (bytes > DIALOGUE_TEXT_LIMIT) {
          return refuse('dialogue-body-refused', `${name}:${String(path)}`, `the body is ${String(bytes)} bytes; the door's bound is ${String(DIALOGUE_TEXT_LIMIT)}`)
        }
        const granted = grants.get(name)
        if (granted === undefined || typeof path !== 'string' || !granted.has(path)) {
          return refuse('dialogue-path-refused', `${name}:${typeof path === 'string' ? path : '(not a string)'}`, "a path outside the operator's most recent pick")
        }
        try {
          await writeFile(path, text, 'utf8')
          return { status: 'answered', bytes }
        } catch (error) {
          return refuse('dialogue-failed', `${name}:${path}`, `the host could not write the chosen file (${String((error as { code?: string }).code ?? 'error')})`)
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
