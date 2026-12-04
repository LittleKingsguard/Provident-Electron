// src/main/data/surface.ts — `createDataSurface` and the five operations: ONE answer site for a
// tool call and for its bridge route (`interface.md` §2, §5; D-11).
//
// The five share one preamble and its order is the order the checks run in (`design.md` §3):
//
//   parse(args)            — the declared member set by name, then the path, tier or cursor domain
//   declaredTier()         — a write or a delete at a root a CROSSING declares, at that root's own tier (D-101)
//   probe()                — THE reading of §2, taken before any store: occupied | absent | unreachable
//   unreachable            — all five answer the reading's ledger, `journal` included, with no store
//
// An `absent` name is the COLD TIER for `read`/`list`/`delete` and the WINDOW ALONE for `journal`;
// `write` is where a store is needed and where a supplied one lands — and this surface owes no
// construction of its own: `main.ts` supplies the boot's store, the option is required, and
// `src/main/data/` opens no file at all (D-79, D-80). Every failure is a value: no operation
// throws for any argument or any store state (G1; `interface.md` §6).
//
// **THE TIER IS THE CALLER'S AND THE ADDRESS SPACE IS NOW THIS SURFACE'S (D-101).** `write`, `delete`
// and `read` each take an optional `tier` from the store's own three tokens; a `write` that omits it
// gets `file`, the tier this surface has always written, and a read or a delete that omits it gets
// the store's own unqualified verb (`args.ts`). AND THE ONE THING THE CALLER CANNOT CHOOSE is a
// DECLARED root's tier: the TWO crossings declare FIVE of them — the tab record's ONE, `['tabs']`, and
// the view record's FOUR: `['panes']`, `['zones']`, the third, which `D-98` moved to the durable tier
// and which this file therefore does not name, and the fourth, the gesture record's own transient
// family, declared at the tier that persists nowhere and the ONE entry with NO CONSTRAINT behind it
// (`D-145`) — split across the store's three tokens, and this file SPELLS none of them in code: the
// pairs arrive as `DataSurfaceOptions.declaredRoots`, so a write or a delete at one of those roots is
// admitted only at the family's own tier and is refused `declared-tier` otherwise, ahead of the
// reading and of any byte. **THE ROOT NAMES AND THE TIER WORDS STAND IN THE MODULES THAT DECLARE THEM
// AND NOWHERE HERE**: a family that moves tier moves in one place, and this guard cannot drift from it
// (D-53). **AND THE UNPAIRED ENTRY IS LAWFUL RATHER THAN AN OMISSION, AND STILL BUYS THE FAMILY'S ONE
// JUDGEMENT**: no invariant holds a gesture transient, and a repair whose subject is "no gesture has
// started" would only mint a placeholder for data whose ABSENCE is the product — yet the guard keys on
// the roots it is HANDED and not on the declared batch, so a `file` or a `mem` write at that transient
// root is refused `declared-tier` ahead of any store verb (`D-145`, `D-101`).
//
// **A PASSING `write` AND A PASSING `delete` ANSWER WITH THE COMMIT'S LOG, AND NOTHING ELSE DOES (D-103).**
// `repaired` says whether a declared pair rewrote the value inside the caller's own commit, and `log` is the
// entries that say so — the package's own `LogEntry` records, copied by the seam out of a member that is
// NON-ENUMERABLE and therefore survives no serialisation raw. **`read`, `list` and `journal` carry NEITHER**: a
// read consults no constraint (the package's shipped reading, *"★ AND READS CHECK NO CONSTRAINT"*), so there is
// no pass for it to report, and *"every act that ran a constraint pass"* is the reading this surface takes of the
// instruction whose words were *"always"*. **AND THE REFUSAL LEDGER CARRIES ONE TOO, WHERE A STORE ANSWERED IT**
// (`D-107`): the package's refusal arm hands that arm a list on every arm measured, `mapper.ts` forwards it through
// the seam's one reader, and an `[]` there means the refusal was composed before any pass ran — so the two arms now
// speak ONE vocabulary with two different members' provenance, which is what `D-103`'s asymmetry was named for.

import { parseDelete, parseJournal, parseList, parseRead, parseRollback, parseWrite, pathText } from './args.js'
import { createJournal } from './journal.js'
import { readOutcome, refusalLedger, sentence } from './mapper.js'
import type {
  DataDeclaredRoot,
  DataDeleteAnswer,
  DataJournalAnswer,
  DataLedger,
  DataListAnswer,
  DataLogEntry,
  DataPath,
  DataReadAnswer,
  DataReadNode,
  DataReading,
  DataRollbackAnswer,
  DataStoreVerbs,
  DataSurface,
  DataSurfaceCoreOptions,
  DataTier,
  DataWriteAnswer,
} from './types.js'

/** Built at the first operation that needs it, so the factory itself constructs nothing, reads
 *  nothing and touches no file (`design.md` §2; `behaviour.md` §1). */
function once<T>(make: () => T): () => T {
  let made: { value: T } | null = null
  return () => {
    if (made === null) made = { value: make() }
    return made.value
  }
}

/** **THE DECLARED ROOTS AS ONE LOOKUP, KEYED BY THE ROOT'S OWN FIRST SEGMENT** (`D-101`). A family is ONE whole
 *  value at its root (`D-87`), and every address at or below a root answers the same tier, so the root alone
 *  decides — a root's own address and every address under it are one tier, never two.
 *
 *  **THE PAIRS ARE THE CALLER'S AND NOT THIS FILE'S IMPORT** (`DataSurfaceOptions.declaredRoots`): the two
 *  modules that declare the app's families publish them, the composition hands their union here, and this module
 *  spells no root and no tier of its own — a second spelling is the drift the corpus keeps catching (D-53), and a
 *  family that moves tier has to move in one place. The import is the composition's for a second reason the GATING
 *  `tests/e2e/` isolation rows state: reaching the crossings from here would put them in the MCP stack's own
 *  closure, which those rows require to name neither the operator instance nor its addresses (`D-18`). */
function declaredRootTable(roots: readonly DataDeclaredRoot[]): ReadonlyMap<string, DataTier> {
  const table = new Map<string, DataTier>()
  for (const root of roots) {
    const first = root.address.length > 0 ? root.address[0] : undefined
    if (typeof first === 'string') table.set(first, root.tier)
  }
  return table
}

/** A write or a delete may not cross a declared family: the address's root is the CROSSING's, and so is the
 *  tier (`D-101`). The refusal has the register of the other argument arms — the call is wrong whatever the
 *  store's state — and its sentence names the root, the tier the family declares and the tier this call asks
 *  for, so a caller can correct it without reading a document. */
function declaredTierLedger(
  table: ReadonlyMap<string, DataTier>,
  path: DataPath,
  tier: DataTier,
  verb: 'write' | 'delete',
): DataLedger | null {
  const first = path.length > 0 ? path[0] : undefined
  if (typeof first !== 'string') return null
  const declared = table.get(first)
  if (declared === undefined || declared === tier) return null
  return {
    status: 'refused',
    reason: 'declared-tier',
    message: `${sentence('declared-tier')}: '${first}' is declared at '${declared}' and this ${verb} asks for '${tier}'`,
    path: [...path],
  }
}

/** Every answer carries its own array, so nothing served aliases a caller's or the module's state
 *  (G10). */
function copy(path: DataPath): DataPath {
  return [...path]
}

/** `delete` where no row stands: `committed`, nothing removed, no tier named, no cursor minted —
 *  reached with NO store refusal leaving this module (`behaviour.md` §6; ASM-L2-6; G7).
 *
 *  **AND ITS `log` IS EMPTY BECAUSE ITS ACT NEVER REACHED THE STORE** (`D-103`): this answer is built on the two
 *  arms where NO STORE CALL WAS MADE — the reading said `absent` (the profile's name was removed under the live
 *  process), or the store's own probe answered an absence so the delete itself never ran. Zero acts appended zero
 *  entries, which is exactly what `[]` says here, and `repaired:false` says no pair judged anything. **THE EMPTY
 *  ARRAY IS NOT THE CLEAN ARM'S ANSWER AND IS NOT THIS SHAPE'S ALIBI**: a `write` or a `delete` that DID reach the
 *  store always answers between one and four entries, so `[]` on these two members means *"this surface performed
 *  no store act"* and never *"the act ran and repaired nothing"* — the answer's own `removed:false` with
 *  `cursor:null` already states the same fact beside it. */
function emptyReceipt(path: DataPath): DataDeleteAnswer {
  return { status: 'committed', path: copy(path), removed: false, tiers: [], cursor: null, repaired: false, log: [] }
}

/** **THE LOG AN ANSWER CARRIES, MATERIALIZED BY THE SEAM AND COPIED AGAIN HERE** (`D-103`). `commitLog` is the ONE
 *  declared reader of the store's non-enumerable `log` member (`src/main/storeroom.ts`): it copies the array and
 *  every entry into plain data, so this answer survives `JSON.stringify`, a spread and `Object.assign` — each of
 *  which DROPS the raw member — and nothing served aliases the store's own release (G10).
 *
 *  **THE `?? []` IS A TOTAL FUNCTION'S FLOOR AND NEVER A CLAIM ABOUT THE CLEAN ARM.** `commitLog` answers `null`
 *  for a record that was handed no list at all, and the one such record in this package is a REPAIR'S OWN JOINED
 *  WRITE — the shape the tab record's `writeJoined` and the view record's `writeJoinedAt` make, and the record this
 *  module never reads: `write` and `delete` below read the TOP-LEVEL record they drove, which carries the member on
 *  every arm measured (`D-103`). So the empty arm is unreachable from this surface, and the three measured answers
 *  stand beside it: FOUR entries where a pair repaired, TWO where a pair passed, ONE over a store carrying no pair. */
function logOf(record: unknown, read: CommitLog | null): readonly DataLogEntry[] {
  return read === null ? [] : (read(record) ?? [])
}

/** **THE READER'S TYPE, NAMED WITHOUT THE SEAM** (`D-357`): the profile wrapper hands `storeroom.commitLog`, the realm
 *  arm hands the shared reader of the same name, and the surface names neither implementation. */
type CommitLog = (record: unknown) => readonly DataLogEntry[] | null

/** **THE ONE DERIVATION OF `repaired`, AND IT IS A PRESENCE AND NEVER AN ABSENCE** (`D-103`). A commit in which a
 *  declared pair refused the caller's value and a repair wrote the one that stands carries an entry of
 *  `kind === 'repair-run'` — the package's own kind, in the package's own four-member set, so no word is minted
 *  here. **THE DISCRIMINATOR IS THAT ENTRY, NOT THE LIST'S LENGTH**: the clean arm answers two entries and a write
 *  over a store with no pair answers one, so a derivation reading *"the log is empty"* would answer `false` on
 *  every arm and would have been a `D-79`-class lie wearing a member. `D-102` recorded the empty-array
 *  discriminator as the one it would have used had the member existed; this row supersedes it BY POINTER (`D-46`)
 *  on the measurement, and `D-103` is where that supersession lives. */
function passRepaired(log: readonly DataLogEntry[] | null): boolean {
  return log !== null && log.some((entry) => entry.kind === 'repair-run')
}

/** **THE ONE DERIVATION OF `kind`, AND IT IS THE NODE'S KIND AND NEVER ITS KEY COUNT** (`signatures.md` §2;
 *  `interface.md` §2a; ASM-L3-U4; D-134). A LEAF is the node the store mints at a row — `{_tier, value:<the
 *  literal>}`, two own keys with `value` among them and `value` a PRIMITIVE — and it answers `row`; every other
 *  node answers `branch`, which is an OBJECT `{_tier, …members}` with its members INLINE (an own member named
 *  `value` included, its `value` being a NODE), an ARRAY `{_tier, value:[…]}` (its `value` an ARRAY) and the
 *  empty register node `{_tier}`. A key-count discriminator (`Object.keys(n).length === 2`) would read that
 *  object node as a `row` and serve a node where the answer promises a literal. */
function kindOf(node: DataReadNode): 'row' | 'branch' {
  const own = node as unknown as Record<string, unknown>
  const keys = Object.keys(own)
  const held = own['value']
  const scalar = typeof held === 'string' || typeof held === 'number' || typeof held === 'boolean'
  return keys.length === 2 && keys.includes('value') && scalar ? 'row' : 'branch'
}

/** The row paths beneath a value: a scalar IS a row, a branch is composed from its children, and
 *  an empty container emits nothing — so a branch is never reported as a row (ASM-L2-2; `guide §4`,
 *  arms `R-2`/`R-3`/`W-4`). */
function walk(value: unknown, at: DataPath): DataPath[] {
  if (Array.isArray(value)) {
    const rows: DataPath[] = []
    for (let index = 0; index < value.length; index += 1) rows.push(...walk(value[index], [...at, index]))
    return rows
  }
  if (value !== null && typeof value === 'object') {
    const branch = value as Record<string, unknown>
    const rows: DataPath[] = []
    for (const key of Object.keys(branch)) rows.push(...walk(branch[key], [...at, key]))
    return rows
  }
  return [copy(at)]
}

/** `list`'s order: the path's own JSON text (ASM-L2-2). */
function order(left: DataPath, right: DataPath): number {
  const a = pathText(left)
  const b = pathText(right)
  return a < b ? -1 : a > b ? 1 : 0
}

export function createDataSurface(options: DataSurfaceCoreOptions): DataSurface {
  // **THE HOST-NEUTRAL PORT AND READER** (`D-357`): the profile wrapper supplies the file reading and the seam's log
  // reader; the realm arm supplies neither and runs STORE-ONLY — its probe answers `occupied` because the realm store
  // has no file name by domain (`C-16`), and its log reader is the shared one. The surface still constructs nothing.
  const port = once(() => ({
    probe: (): DataReading => (options.probe === undefined ? { kind: 'occupied' } : options.probe()),
    store: (): DataStoreVerbs => options.store,
  }))
  const readLog: CommitLog | null = options.commitLog ?? null
  const window = once(() => createJournal(options.journalLength))
  const declared = once(() => declaredRootTable(options.declaredRoots))
  /** **THE STORE'S OWN OP ID, READ OFF AN ACT'S RECORD** (`D-427`): the undo's one private handle. A record that carries
   *  none (a delete of nothing, a store arm that answered without one) yields `null`, and the entry can never be undone. */
  const opIdOf = (record: unknown): string | null => {
    const opId = (record as { readonly op?: { readonly opId?: unknown } | null } | null)?.op?.opId
    return typeof opId === 'string' && opId !== '' ? opId : null
  }
  const readOnly = options.readOnly === true
  const writableRoots = options.writableRoots === undefined ? null : new Set(options.writableRoots)

  /** The realm arm's one mutating refusal (`D-355`, Stage 0): the renderer's records are the renderer's, and an agent
   *  write to them is a later ruling. It answers before the reading and before any byte. */
  function readOnlyLedger(): DataLedger {
    return { status: 'refused', reason: 'read-only', message: sentence('read-only') }
  }

  /** **THE ROOT WHITELIST OF THE REALM ARM** (`D-359`): a write or a delete at a first segment outside the roots the realm
   *  owns answers `read-only` before the reading and before any byte. Absent means no restriction. */
  function writableAt(path: DataPath): boolean {
    if (writableRoots === null) return true
    const root = path.length > 0 ? path[0] : undefined
    return typeof root === 'string' && writableRoots.has(root)
  }

  function read(args: unknown): DataReadAnswer {
    try {
      const parsed = parseRead(args)
      if (!parsed.ok) return parsed.ledger
      const path = parsed.value.path
      // **A READ'S TIER IS A NARROWING AND NEVER A DEFAULT** (`D-101`): `null` is the store's own unqualified
      // read, and a named token narrows it to that one tier — where an address holding nothing AT THAT TIER
      // answers `absent` like any other absence (`mapper.ts`). A read crosses no family's ownership, so the
      // declared-root guard is a write's and a delete's alone.
      const tier = parsed.value.tier
      const reading = port().probe()
      if (reading.kind === 'unreachable') return reading.ledger
      // **THE COLD ARM ANSWERS AN ABSENCE AND MINTS NOTHING** (§2a; `behaviour.md` §1, §9; ASM-L3-U2): the name
      // does not stand, so no store answered — there is no node, and this module spells no tier of its own to
      // compose one with. The `[]` arm is this arm like any other address (D-80, D-134).
      if (reading.kind === 'absent') return { status: 'absent', path: copy(path) }
      const store = port().store()
      // **ONE CALL TO THE STORE'S TIERED VERB, WHICH READS EVERY NODE KIND** (`interface.md` §2a, §9 `H-2`;
      // D-134): a leaf, an object and an array all arrive as the release's own node carrying its own `_tier`,
      // so the `readLiteral`-then-`read` pair is gone and `ReadTargetIsBranch` is not a refusal this call can
      // meet. **THE TIER POSITION IS OMITTED WHERE NO TIER WAS NAMED — never a supplied `undefined`** (G11),
      // and a named token NARROWS the read: the node names what the STORE answered, never what the caller asked.
      try {
        const node = (tier === null ? store.readTiered(path) : store.readTiered(path, tier)) as DataReadNode
        return { status: 'read', kind: kindOf(node), path: copy(path), value: node }
      } catch (caught) {
        // A caught refusal is classified once, and the `branch` arm is another verb's: `list`'s walk and
        // `delete`'s standing probe still ask `read`/`readLiteral` (`interface.md` §9 `H-4`).
        const outcome = readOutcome(caught, readLog ?? undefined)
        return outcome.kind === 'ledger' ? outcome.ledger : { status: 'absent', path: copy(path) }
      }
    } catch (caught) {
      return refusalLedger(caught, undefined, readLog ?? undefined)
    }
  }

  function write(args: unknown): DataWriteAnswer {
    try {
      const parsed = parseWrite(args)
      if (!parsed.ok) return parsed.ledger
      const { path, value, tier } = parsed.value
      if (readOnly || !writableAt(path)) return readOnlyLedger()
      // THE DECLARED ROOT IS THE CROSSING'S, AHEAD OF THE READING AND OF ANY BYTE (`D-101`).
      const disagreement = declaredTierLedger(declared(), path, tier, 'write')
      if (disagreement !== null) return disagreement
      const reading = port().probe()
      if (reading.kind === 'unreachable') return reading.ledger
      // `write` always needs the store, and it is the caller's: a supplied instance recreates its
      // own file where that file was removed under the process (`behaviour.md` §9; D-80).
      const store = port().store()
      try {
        const record = store.write(path, tier, value)
        // **THE RECEIPT THE SURFACE USED TO DISCARD IS THE LOG IT NOW RETURNS** (`D-103`, `D-82`'s `V4`): the
        // store's record carries the commit's entries non-enumerably, the seam copies them, and this answer names
        // both the verdict (`repaired`) and its evidence (`log`) — so the dishonest `committed` `D-79` recorded,
        // where a caller's value was rewritten inside its own commit and the answer said only `committed`, dies
        // here. The cursor is minted BEFORE the answer is built, exactly as it was, so nothing about the window moves.
        const log = logOf(record, readLog)
        return {
          status: 'committed',
          path: copy(path),
          cursor: window().append('write', path, 'present', opIdOf(record)),
          repaired: passRepaired(log),
          log,
        }
      } catch (caught) {
        // A refused call mints no cursor and appends no entry: the store's own rollback has already
        // run, and this module adds no compensation (G2; `behaviour.md` §4).
        return refusalLedger(caught, path, readLog ?? undefined)
      }
    } catch (caught) {
      return refusalLedger(caught, undefined, readLog ?? undefined)
    }
  }

  function remove(args: unknown): DataDeleteAnswer {
    try {
      const parsed = parseDelete(args)
      if (!parsed.ok) return parsed.ledger
      const { path, tier } = parsed.value
      if (readOnly || !writableAt(path)) return readOnlyLedger()
      // A DELETE OF A DECLARED ROOT IS THE SAME CROSSING (`D-101`): the tier is the family's, and a delete that
      // named another one would report `removed:false` over a row that stands — the second half of the defect.
      const disagreement = declaredTierLedger(declared(), path, tier, 'delete')
      if (disagreement !== null) return disagreement
      const reading = port().probe()
      if (reading.kind === 'unreachable') return reading.ledger
      if (reading.kind === 'absent') return emptyReceipt(path)
      const store = port().store()
      // A delete names ONE row and never the store's whole-target arm, so it asks whether a row
      // stands before it acts: the shipped `delete` throws where nothing stands, and no
      // `AddressNotFound` leaves this module as an answer (`behaviour.md` §6; ASM-L2-6; G7). The probe
      // asks at the SAME tier the delete will name, so a row standing at another tier is that other
      // tier's row and this call's answer is the empty receipt (`D-101`).
      try {
        store.readLiteral(path, tier)
      } catch (caught) {
        const outcome = readOutcome(caught, readLog ?? undefined)
        return outcome.kind === 'ledger' ? outcome.ledger : emptyReceipt(path)
      }
      try {
        const record = store.delete(path, tier)
        const removed = record.tiers.length > 0
        const cursor = removed ? window().append('delete', path, 'absent', opIdOf(record)) : null
        // **A `delete` RUNS A PASS OF ITS OWN KIND, SO IT ANSWERS ONE TOO** (`D-103`; `guide §5.3`). The tab
        // record's root pair re-mints the record INSIDE this delete — measured at `1.9.1`, `removed:false` while
        // `read(['tabs'])` served the record the repair wrote — so `repaired:true` beside `removed:false` is the
        // pair of members that tells that truth, from the one derivation `passRepaired` holds.
        const log = logOf(record, readLog)
        return {
          status: 'committed',
          path: copy(path),
          removed,
          tiers: [...record.tiers],
          cursor,
          repaired: passRepaired(log),
          log,
        }
      } catch (caught) {
        const outcome = readOutcome(caught, readLog ?? undefined)
        return outcome.kind === 'ledger' ? outcome.ledger : emptyReceipt(path)
      }
    } catch (caught) {
      return refusalLedger(caught, undefined, readLog ?? undefined)
    }
  }

  function list(args: unknown): DataListAnswer {
    try {
      const parsed = parseList(args)
      if (!parsed.ok) return parsed.ledger
      const prefix = parsed.value.prefix
      const reading = port().probe()
      if (reading.kind === 'unreachable') return reading.ledger
      if (reading.kind === 'absent') {
        return { status: 'read', prefix: prefix === null ? null : copy(prefix), paths: [], count: 0 }
      }
      const store = port().store()
      const rows: DataPath[] = []
      if (prefix === null || prefix.length === 0) {
        rows.push(...walk(store.read([]), []))
      } else {
        try {
          store.readLiteral(prefix)
          rows.push(copy(prefix))
        } catch (caught) {
          const outcome = readOutcome(caught, readLog ?? undefined)
          if (outcome.kind === 'ledger') return outcome.ledger
          if (outcome.kind === 'branch') rows.push(...walk(store.read(prefix), copy(prefix)))
        }
      }
      rows.sort(order)
      return { status: 'read', prefix: prefix === null ? null : copy(prefix), paths: rows, count: rows.length }
    } catch (caught) {
      return refusalLedger(caught, undefined, readLog ?? undefined)
    }
  }

  function journalWindow(args: unknown): DataJournalAnswer {
    try {
      const parsed = parseJournal(args)
      if (!parsed.ok) return parsed.ledger
      // The reading IS consulted — a window is not "empty" where the profile can never be built —
      // and the store is NOT: the window remains this process's own (D-12; `behaviour.md` §9).
      const reading = port().probe()
      if (reading.kind === 'unreachable') return reading.ledger
      const retained = window().window(parsed.value.from)
      if (!retained.ok) {
        return {
          status: 'refused',
          reason: 'cursor-unknown',
          message: sentence('cursor-unknown'),
          floor: retained.floor,
          through: retained.through,
        }
      }
      return {
        status: 'read',
        from: retained.from,
        through: retained.through,
        floor: retained.floor,
        entries: retained.entries,
        count: retained.entries.length,
      }
    } catch (caught) {
      return refusalLedger(caught, undefined, readLog ?? undefined)
    }
  }

  /** **THE UNDO** (`D-427`): a cursor the window still holds names the store op the act committed, and the store's own
   *  `rollback` reverses it. **THE CURSOR IS THE ONLY PUBLIC HANDLE** — the op id never leaves this process as a caller's
   *  argument — and a cursor below the retained floor (or never minted) is `cursor-unknown` with the window's own bounds,
   *  exactly as `journal`'s. The rollback is itself a change, so the window records it and the history view can show it. */
  function rollback(args: unknown): DataRollbackAnswer {
    try {
      const parsed = parseRollback(args)
      if (!parsed.ok) return parsed.ledger
      const cursor = parsed.value.cursor
      const retained = window().window(0)
      const entry = window().entryOf(cursor)
      const opId = window().opFor(cursor)
      if (entry === null || opId === null) {
        const bounds = retained.ok ? { floor: retained.floor, through: retained.through } : { floor: retained.floor, through: retained.through }
        return { status: 'refused', reason: 'cursor-unknown', message: sentence('cursor-unknown'), ...bounds }
      }
      if (readOnly || !writableAt(entry.path)) return readOnlyLedger()
      const reading = port().probe()
      if (reading.kind === 'unreachable') return reading.ledger
      const store = port().store()
      const record = store.rollback(opId)
      const cursorAfter = window().append('rollback', entry.path, 'restored', record.opId)
      return {
        status: 'rolled-back',
        cursor,
        opId: record.opId,
        path: copy(entry.path),
        undoneOps: [...record.undoneOps],
        restoredTo: record.restoredTo,
        cursorAfter,
      }
    } catch (caught) {
      return refusalLedger(caught, undefined, readLog ?? undefined)
    }
  }

  return { read, write, delete: remove, list, journal: journalWindow, rollback }
}
