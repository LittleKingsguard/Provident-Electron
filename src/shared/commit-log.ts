// src/shared/commit-log.ts — **THE ONE DECLARED READER OF A COMMIT'S LOG, AND IT IS HOST-NEUTRAL FROM `D-357`**
// (`D-103`, `D-107`, `D-349`). The store's passing record carries the list as a NON-enumerable own member and its
// refusal arm carries the same list as an ENUMERABLE one; a property read finds either, and enumeration finds neither
// of the first. The Node seam (`src/main/storeroom.ts`) re-exports this reader, so the renderer's realm arm — which
// normalises through the same package over the WebAssembly instance — reads a log through the SAME implementation
// and no second `.log` read exists anywhere under `src/`.
//
// `null` is *"this record was never handed a list"* (a repair's own joined write) and `[]` is *"the record was handed
// an empty one"* (a refusal composed before any pass ran). The two are never folded, and every entry is copied so
// neither the array nor an entry aliases the store's own release (G10).

/** The package's own five-member log entry, spelled structurally so this file imports no package (D-5, D-340). */
export interface CommitLogEntry {
  readonly kind: 'constraint-check' | 'repair-run' | 'commit' | 'outcome' | 'save'
  readonly id: string | null
  readonly message: string
  readonly opId: string | null
  readonly state: string | null
}

export function commitLog(record: unknown): readonly CommitLogEntry[] | null {
  if (record === null || typeof record !== 'object') return null
  // A PROPERTY READ FINDS A NON-ENUMERABLE OWN MEMBER; enumeration does not (`Object.keys` drops it, measured).
  const carried = (record as { readonly log?: unknown }).log
  if (!Array.isArray(carried)) return null
  // COPIED ONE BY ONE, so neither the array nor an entry aliases the store's own release (G10).
  return carried.map((entry) => ({ ...(entry as CommitLogEntry) }))
}
