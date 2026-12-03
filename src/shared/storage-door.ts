// src/shared/storage-door.ts — **THE STORAGE DECLARATION'S ONE READER, AND THE TABLE A HOSTLESS REALM ANSWERS WITH**
// (`C-18`, `D-403`). This file is PURE: no fs, no node builtin, no host — which is why it lives in `shared/` and not beside
// the main-side table. **THE RENDERER'S BUNDLE REACHES THE ACTIVATION GRAPH** (measured: `src/renderer/realm-tabs.ts` imports
// a value from `src/main/tabs-record/index.ts`, which imports `compileSource` from `activate`), so a node-builtin import
// anywhere on that graph breaks the browser build; the door's declaration reading and its absent arm therefore stand here,
// and only the host's own `storage.ts` (imported by `main.ts` alone) touches a disk.
import type { ModuleCapabilities, ModuleStorageDeclaration } from './types.js'
import type { Refusal, StorageHandle, StorageList, StorageRead, StorageRemove, StorageTable, StorageWrite } from './module-contract.js'

/** A DECLARED NAME IS THE MODULE'S OWN NAMESPACE — lowercase, no `.` and no `:` (`C-17`'s rule one door over). */
export const STORAGE_NAME = /^[a-z][a-z0-9-]*$/

/** The declarations the manifest carries, read structurally and in order (`D-41`). */
export function declaredStorage(capabilities: ModuleCapabilities | undefined): readonly ModuleStorageDeclaration[] {
  return capabilities?.storage ?? []
}

/** **THE NAMES THE MANIFEST DECLARES, DEDUPLICATED AND GRAMMAR-CHECKED** — the one reading both the host's table and the
 *  absent arm start from, so a name cannot resolve in one and vanish in the other. */
export function storageNames(capabilities: ModuleCapabilities | undefined): readonly string[] {
  const names: string[] = []
  for (const declaration of declaredStorage(capabilities)) {
    const name = typeof declaration?.name === 'string' ? declaration.name : ''
    if (STORAGE_NAME.test(name) && !names.includes(name)) names.push(name)
  }
  return names
}

/** **THE ABSENT ARM: A HOST THAT PLACED NO ROOT.** A fixture, or a realm with no storage host, still resolves the DECLARED
 *  names — the grammar is the manifest's — and refuses every verb `storage-unavailable`: an absence, never an inert member
 *  (`D-129`), and never a fabricated directory. */
export function unavailableStorageTable(capabilities: ModuleCapabilities | undefined): StorageTable {
  const names = storageNames(capabilities)
  const refuse = (name: string): Refusal => ({
    status: 'refused',
    reason: 'storage-unavailable',
    subject: name,
    message: `the host carries no storage root, so '${name}' is not placed`,
  })
  const handle = (name: string): StorageHandle => {
    const known = names.includes(name)
    const answer = (): Refusal =>
      known
        ? refuse(name)
        : { status: 'refused', reason: 'storage-unknown', subject: name, message: `the manifest declares no storage root '${name}'` }
    return {
      read: async (): Promise<StorageRead> => answer(),
      write: async (): Promise<StorageWrite> => answer(),
      list: async (): Promise<StorageList> => answer(),
      remove: async (): Promise<StorageRemove> => answer(),
    }
  }
  return { names, handle, close: (): void => undefined }
}
