// src/main/modules/inverses.ts — **THE INVERSE TABLE** (`S-23`, `C4` (ii); `docs/L3/module-system/inverses.md` §2).
//
// WHAT THIS IS. The store already MINTS both inverses — `listen(handle, addresses)` and `addConstraint(pair, constraint)`
// each answer an identity — so this file adds NO verb and no second authority. It holds the rows: which handle a module
// received, which verb releases it, and the answer when a release runs twice or the authority refuses.
//
// THE RULE THAT DECIDES THE SHAPE (`S-23`'s own cell). At `C-3`'s grain ONE LISTENER IS ONE HANDLE — a listener's `main`
// and `client` halves are ONE entry with ONE inverse (`D-307`) — so a table with two rows for one handle would release one
// registration twice. `removeListener` THROWS on every arm that is not a real removal (`index.d.ts:1326`), so **THE THROW IS
// CONTAINED AS A VALUE** here (`D-105`): a deactivation that runs twice, or after a partial teardown, answers `refused` and
// changes nothing.
/** **THE TWO MEMBERS THIS FILE CALLS, STRUCTURAL AND UNIMPORTED** (`S-23` §3, and `central-data`'s `S-9` census): the package
 *  is imported in exactly THREE files by that row's count, and this is not a fourth — the verbs are narrowed to their shape,
 *  so no value of the store reaches this module and no new import site exists. */
export interface StoreVerbs {
  readonly unlisten: (handle: string) => unknown
  readonly removeConstraint: (pair: unknown) => unknown
}

/** ONE REGISTRATION'S INVERSE: the handle the authority minted, the verb's kind, and the subject a refusal names. */
export interface RegistrationInverse {
  readonly handle: string
  readonly kind: 'listener' | 'constraint'
  /** The address (a listener) or the pair (a constraint), joined — for the refusal's own sentence, never for a lookup. */
  readonly subject: string
}

/** ONE RELEASE'S ANSWER: what was released, whether it landed, and — where it did not — the authority's own reason. */
export interface ReleaseAnswer {
  readonly handle: string
  readonly kind: 'listener' | 'constraint'
  readonly subject: string
  readonly status: 'released' | 'refused'
  readonly reason?: string
}

/** **THE VERBS, NARROWED TO THE TWO THIS TABLE CALLS AND INJECTED** (`ASM-IN-4`): a row drives a fake, the production
 *  caller passes `verbsOf(store)`, and nothing here reaches an instance. */
export interface InverseVerbs {
  readonly listener: (handle: string) => void
  readonly constraint: (pair: string) => void
}

/** The table: per module, its rows in the order they were taken. A module's release is ITS rows and no other's (`C-5`). */
export type InverseTable = Map<string, RegistrationInverse[]>

export function createInverseTable(): InverseTable {
  return new Map()
}

/** **ONE HANDLE, ONE ROW** (`ASM-IN-2`): a repeated handle is not appended — a double release would call the verb twice,
 *  and the authority's throw would be the SECOND call's. Answers whether the row was added. */
export function holdInverse(table: InverseTable, module: string, inverse: RegistrationInverse): boolean {
  const held = table.get(module) ?? []
  if (held.some((row) => row.handle === inverse.handle)) return false
  held.push(inverse)
  table.set(module, held)
  return true
}

/** **THE RELEASE: ONE CALL PER ROW, THE ROW TAKEN OUT FIRST, THE THROW A VALUE** (`ASM-IN-3`). A row is removed while it is
 *  released, so a verb that throws cannot leave a row the next release calls again; every other row still releases; and the
 *  call itself never throws (`D-74`'s class). A module with no rows answers `[]` — a second release changes nothing. */
export function releaseAll(table: InverseTable, module: string, verbs: InverseVerbs): readonly ReleaseAnswer[] {
  const rows = table.get(module)
  if (rows === undefined || rows.length === 0) {
    table.delete(module)
    return []
  }
  table.delete(module)
  const answers: ReleaseAnswer[] = []
  for (const row of rows) {
    try {
      if (row.kind === 'listener') verbs.listener(row.handle)
      else verbs.constraint(row.handle)
      answers.push({ handle: row.handle, kind: row.kind, subject: row.subject, status: 'released' })
    } catch (error) {
      answers.push({
        handle: row.handle,
        kind: row.kind,
        subject: row.subject,
        status: 'refused',
        reason: error instanceof Error ? error.message : String(error),
      })
    }
  }
  return answers
}

/** **THE STORE'S OWN VERBS, AND NO NEW ONE** (`S-23` §3): a listener's withdrawal is `unlisten` (the `listen` pair's
 *  inverse) and a pair's is `removeConstraint`. The narrowing keeps the two the table calls and nothing else. */
export function verbsOf(store: StoreVerbs): InverseVerbs {
  return {
    listener: (handle) => {
      store.unlisten(handle)
    },
    constraint: (pair) => {
      store.removeConstraint(pair as never)
    },
  }
}
