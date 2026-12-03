// src/shared/dialogue-door.ts — **THE DECLARED DIALOGUE DOOR** (`C-23`, `D-413`): a module names the file/directory I/O it may
// ask the operator for, and the host opens the dialog, holds the grant and reads what the operator chose.
//
// **THE MODULE NEVER RENDERS A PICKER AND NEVER NAMES A PATH**: it names a DECLARED dialogue; the host shows the operator's own
// dialog and answers the chosen paths. **THE CONSENT IS THE GRANT**: a `file` handle may `read(path)` only a path its most
// recent `open()` returned, so the read is bounded by what the person picked and by nothing else. **EVERY USE HAS AN INVERSE**:
// the grant and the handle die with the activation (`dialogue-withdrawn`), and no capability survives it.
//
// This file is PURE (the table and the fs live in `src/main/modules/dialogue.ts`, imported by `main.ts` alone): the activation
// graph reaches the renderer's bundle, so a node builtin here would break the browser build (`D-403`/`D-409`'s lesson).
import type { ModuleCapabilities, ModuleDialogueDeclaration } from './types.js'
import type { DialogueListAnswer, DialogueReadAnswer, DialogueTable, DialogueWriteAnswer, Refusal } from './module-contract.js'

/** The declaration's name — the module's own namespace, like every other door's (`C-17`'s rule). */
export const DIALOGUE_NAME = /^[a-z][a-z0-9-]*$/

/** **THE PICKER'S TWO KINDS** (`D-413`): one file, or one directory. */
export const DIALOGUE_KINDS: readonly string[] = ['file', 'save', 'directory']

/** The read's bound, stated once: a picked file's text, `1 MiB`, UTF-8. */
export const DIALOGUE_TEXT_LIMIT = 1024 * 1024

export function declaredDialogues(capabilities: ModuleCapabilities | undefined): readonly ModuleDialogueDeclaration[] {
  return capabilities?.dialogues ?? []
}

/** **THE ABSENT ARM: A HOST WITH NO PICKER.** A fixture, or a realm with no dialogue host, still resolves the DECLARED names
 *  and refuses every verb `dialogue-unavailable`: an absence, never an inert member (`D-129`). */
export function unavailableDialogueTable(capabilities: ModuleCapabilities | undefined): DialogueTable {
  const names: string[] = []
  for (const declaration of declaredDialogues(capabilities)) {
    const name = typeof declaration?.name === 'string' ? declaration.name : ''
    if (DIALOGUE_NAME.test(name) && DIALOGUE_KINDS.includes(declaration.kind) && !names.includes(name)) names.push(name)
  }
  const refuse = (name: string, verb: string): Refusal => ({
    status: 'refused',
    reason: names.includes(name) ? 'dialogue-unavailable' : 'dialogue-unknown',
    subject: names.includes(name) ? verb : name,
    message: names.includes(name) ? 'the host carries no dialogue surface' : `the manifest declares no dialogue '${name}'`,
  })
  const handle = (name: string) => ({
    open: async (): Promise<Refusal> => refuse(name, 'open'),
    read: async (): Promise<DialogueReadAnswer> => refuse(name, 'read'),
    write: async (): Promise<DialogueWriteAnswer> => refuse(name, 'write'),
    list: async (): Promise<DialogueListAnswer> => refuse(name, 'list'),
  })
  return { names, handle, close: (): void => undefined }
}
