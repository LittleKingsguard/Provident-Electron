// src/main/data/types.ts — the module's declared vocabulary, in one home (`design.md` §1;
// `signatures.md` §1). Nothing outside `index.ts` reaches into this file's exports: the five
// operations, their answer shapes and the five tool names are the surface `interface.md` §2
// declares, and `DATA_TOOL_NAMES` is the only member of it that is a value.
//
// IT NOW CARRIES TWO IMPORTS, AND BOTH ARE TYPES (D-79, D-80, D-103): `ProfileStore` is `store.ts`'s name for the
// seam's own return type, so the composition can hand this module the store it already owns without any file here
// spelling the package (S-9); and `LogEntry` is the SEAM's re-export of the package's own log-entry record, so the
// answer shapes below name the entries a constraint pass appended with the package's vocabulary rather than a second
// spelling of it (D-53). A type import is erased at build, so nothing of `store.ts` or of the seam reaches the bundle
// through either, and the options that name the store are REQUIRED — the surface has no way to build an instance.

import type { LogEntry } from '../storeroom.js'
import type { ProfileStore } from './store.js'

/** The store's own address shape: a DENSE array of string keys and non-negative safe-integer
 *  indices (`guide §4`, rules 1-5). A dotted string is one key that happens to carry a dot. */
export type DataPath = readonly (string | number)[]

/** **The store's three persistence tokens, and now they are THE CALLER'S** (`guide §5.2`; `D-101`). The domain
 *  is the store's own and this module adds no fourth word to it; what moved is who chooses. While the tier was
 *  a module constant the surface could not express a `mem` or a `temp` address at all, which is how one
 *  `write` call created a `file` version of a root a crossing declares at `mem`. */
export type DataTier = 'file' | 'mem' | 'temp'

/** **THE CLOSED LEDGER, FIFTEEN WORDS FROM `D-357`, AND THE TWELFTH WAS `D-101`'S** (`D-101`). `declared-tier` is a write
 *  or a delete at an address whose ROOT one of the app's two crossings declares, asking for a tier that is not
 *  the family's. It is not `volatile-path`: that word refuses a path by its SPELLING, and its sentence says
 *  this surface "holds the durable profile only" — false from the moment the tier is the caller's — so reusing
 *  it would have meant re-wording a word that still means exactly what it says. */
export type DataRefusalReason =
  | 'malformed-arguments' | 'root-not-writable' | 'volatile-path' | 'cursor-unknown' | 'store-unreachable'
  | 'address-malformed' | 'parent-absent' | 'container-kind-conflict' | 'value-not-admitted' | 'write-failed'
  | 'declared-tier' | 'store-refused'
  | 'read-only' | 'no-store-host' | 'realm-timeout'

/**
 * The closed refusal ledger: a VALUE, never a throw (`interface.md` §3; D-11). `floor` and
 * `through` ride the `cursor-unknown` arm alone, `storeStatus` the `store-refused` arm alone.
 *
 * **AND `log` IS PRESENT ON EXACTLY THE REFUSALS A STORE ANSWERED** (`D-107`, taking `D-103`'s named residue).
 * The package hands its refusal arm the same `{status, message, log, address}` shape it hands its passing arm,
 * and the two members are NOT the same member twice: the passing arm's `log` is a NON-enumerable own property
 * of the record (`Object.keys`, `JSON.stringify` and a spread all drop it, `D-103`), while the refusal's is an
 * ENUMERABLE own array that survives every one of them — so both are forwarded through the seam's ONE declared
 * reader (`commitLog`, `src/main/storeroom.ts`) and neither is forwarded raw. `[]` is an answer here and it
 * means *"the refusal was composed before any pass ran"* — a `write` at a tier its parent anchor outranks is
 * refused with `log: []` — and never *"a pass ran and appended nothing"*, which is the `D-103` reading of the
 * passing arm kept intact on this one. **THE MEMBER IS ABSENT WHERE NO STORE ANSWERED**: `malformed-arguments`,
 * `declared-tier`, `volatile-path`, `root-not-writable`, `cursor-unknown` and `store-unreachable` are this
 * module's own sentences, composed before any store was consulted, so there is no list to carry — and an
 * `[]` there would be this surface's claim about a pass that never began.
 */
export type DataLedger = {
  status: 'refused'
  reason: DataRefusalReason
  message: string
  /** **A TRANSIENT THE CALLER MAY RETRY, AND NOT AN AUTHORITY REFUSAL** (`D-85`, `D-589`): set on the timeout arms. A retry
   *  is safe for a READ; a WRITE must not be retried blindly, because the abandoned act may have landed — read the record
   *  back (or use its cursor) before deciding. */
  retryable?: boolean
  floor?: number
  through?: number
  storeStatus?: string
  path?: DataPath
  log?: readonly DataLogEntry[]
}

/**
 * **ONE ENTRY OF THE COMMIT'S LOG, AND IT IS THE PACKAGE'S OWN RECORD** (`D-103`). This alias adds no member and
 * mints no vocabulary: `LogEntry` is the declaration's name for what a constraint pass appends — *"exactly FIVE
 * members — `kind` · `id` · `message` · `opId` · `state`"*, the set CLOSED, `kind` from the kernel's four-member
 * set and `state` the kernel's `KC` token on the one `outcome` entry and `null` on the other three — and the seam
 * re-exports it so this module names the package's record through the seam and never spells the package (S-9).
 * The `Data` prefix is this surface's convention and not a new shape: every type `index.ts` exports carries it.
 */
export type DataLogEntry = LogEntry

/**
 * **THE RELEASE'S OWN NODE, AND THE ONE SPELLING OF IT** (`D-134`, `interface.md` §2a; S-9): a passing `read`
 * answers the node its store returned, so this alias is the seam's typed verb's RETURN and never a second
 * statement of the shape — `ProfileStore` is `store.ts`'s `ReturnType<typeof createProfileStore>`, so the
 * package's own type arrives here with no file spelling the package, no seam byte and no seam member minted.
 * `TierSet` is the ARGUMENT's type; the answer never carries a set, each node naming ONE token in `_tier`.
 */
export type DataReadNode = ReturnType<ProfileStore['readTiered']>

export type DataReadAnswer =
  | { status: 'read'; kind: 'row' | 'branch'; path: DataPath; value: DataReadNode }
  | { status: 'absent'; path: DataPath }
  | DataLedger

/**
 * **A PASSING `write`, AND THE TWO MEMBERS THAT MAKE IT HONEST** (`D-103`).
 *
 * `repaired` is the verdict and `log` is its evidence, in that order, and the SECOND is what the first is derived
 * from: *"repaired"* is the presence of an entry of `kind === 'repair-run'` in the act's own commit's log, and
 * **never the emptiness of a list** — the clean arm answers TWO entries over a store whose pair passed and ONE
 * over a store carrying no pair at all, so `[]` is not an answer this surface has (`D-102` recorded the opposite
 * and is superseded by pointer, `D-46`). **THIS IS WHERE `D-79`'s DISHONEST `committed` DIES**: a write the tab
 * record's declarations rewrote inside its own commit used to answer `committed` with no member naming the pass,
 * and the value that STOOD was not the one the caller sent.
 *
 * `log` is a PLAIN, ENUMERABLE array: the store's own member is non-enumerable and `Object.keys`,
 * `JSON.stringify`, `{...receipt}` and `Object.assign({}, receipt)` each DROP it, so the seam's `commitLog` copies
 * it into an array a tool answer can serialise (`src/main/storeroom.ts`). **A `read`, a `list` and a `journal`
 * carry NO `log` and NO `repaired`**: a read consults no constraint (`README.md`'s own *"★ AND READS CHECK NO
 * CONSTRAINT"* clause), so there is no pass for it to report — *"every act that ran a constraint pass"* is the
 * reading this surface takes of *"always"*, and the two verbs that run one are `write` and `delete`.
 */
export type DataWriteAnswer =
  | { status: 'committed'; path: DataPath; cursor: number; repaired: boolean; log: readonly DataLogEntry[] }
  | DataLedger

/**
 * **A PASSING `delete`, AND THE SAME TWO MEMBERS FOR THE SAME REASON** (`D-103`). A delete runs a pass of its own
 * kind (`guide §5.3`), and the tab record's root pair RE-MINTS the record inside that same delete: measured, the
 * answer `removed:false` while `read(['tabs'])` serves the record the repair wrote. `repaired: true` beside
 * `removed: false` is the pair of members that tells that truth, so the derivation is one — `repair-run` present
 * — and it is stated on both mutating verbs rather than on one.
 */
export type DataDeleteAnswer =
  | {
      status: 'committed'
      path: DataPath
      removed: boolean
      tiers: readonly DataTier[]
      cursor: number | null
      repaired: boolean
      log: readonly DataLogEntry[]
    }
  | DataLedger

export type DataListAnswer = { status: 'read'; prefix: DataPath | null; paths: readonly DataPath[]; count: number } | DataLedger

export interface DataJournalEntry {
  cursor: number
  /** **THE THIRD KIND IS THE UNDO** (`D-427`): a rollback is a committed change like its siblings, and the window records it. */
  kind: 'write' | 'delete' | 'rollback'
  path: DataPath
  /** `restored` is the rollback's own word: the addressed subtree stands at an earlier state, not at a written/absent one. */
  changedTo: 'present' | 'absent' | 'restored'
}

export type DataJournalAnswer =
  | { status: 'read'; from: number; through: number; floor: number; entries: readonly DataJournalEntry[]; count: number }
  | DataLedger

/** **THE UNDO'S ANSWER** (`D-427`): the cursor the caller named, the store's own record of what it undid and where the
 *  subtree now stands, and the window entry the act minted. **THE `opId` IS THE STORE'S AND NOT THE CALLER'S**: the cursor
 *  is the only public handle, and the surface maps it to the op inside this process. */
export type DataRollbackAnswer =
  | {
      status: 'rolled-back'
      cursor: number
      opId: string
      path: DataPath
      undoneOps: readonly string[]
      restoredTo: unknown
      cursorAfter: number
    }
  | { status: 'refused'; reason: 'cursor-unknown'; message: string; floor: number; through: number }
  | DataLedger

/**
 * **ONE ROOT A CROSSING HAS DECLARED, AND THE TIER IT IS DECLARED AT** (`D-101`). The two modules that own the
 * app's families publish their own — `tabs-record`'s `tabsDeclaredRoots` and `view-record`'s `viewDeclaredRoots`,
 * each built from the same address and tier constants its constraint batch is built from — and the composition
 * hands the union here. **THIS MODULE SPELLS NO ROOT OF ITS OWN**: a second spelling of `['focus']` or of `'mem'`
 * in `src/main/data/` would be the drift the corpus keeps catching (D-53), and a family that moves tier has to
 * move in one place.
 */
export interface DataDeclaredRoot {
  readonly address: readonly (string | number)[]
  readonly tier: DataTier
}

/**
 * Three members, and each one is READ by this module and nothing else — no member here opens a file, and none was
 * left behind by a deleted path (D-80).
 */
export interface DataSurfaceOptions {
  /**
   * The app's profile directory: the directory the READING names — `<profileDir>/provident-profile.json` is
   * `lstat`ed, `stat`ed and `access`ed by `readProfile`, never opened, and the FILE's name is this module's own
   * choice (D-13). **IT IS KEPT BECAUSE THE READING STILL READS IT AND NOTHING ELSE CAN**: the reading is taken
   * before the store is consulted and answers at a NAME (`occupied` / `absent` / `unreachable`), so it cannot be
   * derived from the instance — a store carries no address for its own file — and without the directory the
   * surface would lose §3's `store-unreachable` arm, the cold tier and the `profile` that every refusal sentence
   * names. It fed the deleted construction too; that is a second use and not the reason it stands (D-80).
   */
  profileDir: string
  /**
   * Bounds this module's own change window — the in-memory `{ cursor, kind, path, changedTo }` sequence
   * `journal.ts` retains, and nothing else. Defaults to the seam's `DEFAULT_JOURNAL_LENGTH` (ASM-L3-4). The
   * deleted construction sized the caller's store from it as well; the store's journal is set at its own creation
   * and never moves, so a supplied instance fixes this figure and this option cannot (D-79, D-80).
   */
  journalLength?: number
  /**
   * **THE ONE STORE THIS SURFACE ACTS THROUGH, AND IT IS REQUIRED** (D-80). In the app the boot's one instance is
   * passed here (`src/main/main.ts:132` → `:374`), so `data.*` acts through the NORMAL CROSSING — the instance
   * carrying the tab record's six DECLARATIONS and the view record's **four PUBLISHED ROOTS**, THREE of which a
   * declaration stands behind (`viewConstraintDeclarations` declares three, `viewDeclaredRoots` publishes four: the
   * fourth is a root no pair holds, `D-145`) — and one register stands over the one `provident-profile.json`.
   *
   * **THE OPTIONAL FORM WAS THE DEFECT THIS TYPING REMOVES.** While `store` could be omitted, this module owned a
   * construction that opened its own instance on the boot's own file — a third register and a third journal over one
   * set of bytes, whose every flush discarded what the other instance had written (measured 2026-11-02, D-79) — and
   * the fallback was kept only because four gating rows pinned a cold tier a constructed store cannot express.
   * A surface that CAN build an instance is a surface one caller away from a second store, so the fallback is deleted
   * rather than left unreachable: with `store` required there is no arm a caller can reach that constructs anything.
   *
   * **THE COLD TIER MOVED, AND IT DID NOT DISAPPEAR.** A supplied store creates its `filePath` at its own
   * construction, so the reading of a freshly booted profile answers `occupied` over an EMPTY register: `list` serves
   * `count:0`, `read` serves `{status:'absent'}` at an unwritten path, and the FILE STANDS — the state "a first-ever
   * profile with no store file" is the one this product no longer has. The cold tier is now the name being REMOVED
   * under a live process, which is `behaviour.md` §9's own row (D-80).
   */
  store: ProfileStore
  /**
   * **THE ADDRESS SPACE THIS SURFACE MAY NOT CROSS, AND IT IS REQUIRED FOR `store`'s REASON** (`D-101`): a surface
   * that is not told which roots a crossing declares cannot refuse a write that creates a second version of one,
   * and an OPTIONAL member here would leave exactly that unguarded surface reachable — one caller away from the
   * defect the guard exists to close. So the union is handed in, and the composition is what imports it.
   *
   * **IT IS THE COMPOSITION'S AND NOT THIS MODULE'S IMPORT, AND THAT IS A MEASUREMENT AND NOT A TASTE.** Reaching
   * `tabs-record`/`view-record` from `src/main/data/` would put `view-record` into the MCP stack's import closure,
   * and two GATING `tests/e2e/` rows assert that no file that closure reaches names the operator instance or its
   * addresses — a closure the crossings are deliberately outside (`D-18`; `interface.md` §5). `src/main/main.ts`
   * already imports both modules for their declarations, so this member costs that line a third comma and no
   * import at all. An EMPTY array is in domain and is the honest answer for a caller that declares no crossing:
   * it guards nothing, and it says so.
   */
  declaredRoots: readonly DataDeclaredRoot[]
}

/**
 * **THE REACHABILITY READING, AND THE REALM ARM'S STORE-ONLY FORM** (`D-357`, taking `D-80`'s reading one host over).
 * The profile surface asks whether `<profileDir>/provident-profile.json` can be occupied; the renderer's realm store
 * has no file name by domain (`C-16`), so its surface asks nothing and answers `occupied` — the declared store-only
 * mode. The reading is a value and the surface still never constructs a store (D-79, D-342).
 */
export type DataReading =
  | { kind: 'occupied' }
  | { kind: 'absent' }
  | { kind: 'unreachable'; ledger: DataLedger }

/** **WHICH STORE ANSWERS A `provident.data.*` CALL** (`D-355`): `profile` is the durable app profile and the default;
 *  `realm` is the renderer's store, read-only in Stage 0. The member is additive, so every existing caller is
 *  byte-identical. */
export type DataHost = 'profile' | 'realm'

/**
 * **THE FIVE STORE VERBS THIS SURFACE MAY DRIVE, SPELLED STRUCTURALLY** (`D-357`). The profile surface's store is the
 * Node seam's `ProfileStore`; the realm arm's is the WebAssembly arm's `StoreSurface`. Both satisfy this five-member
 * projection, and neither host's full surface is imported here — the package is named by no file under
 * `src/main/data/` (S-9).
 */
export interface DataStoreVerbs {
  read(address: DataPath, tier?: DataTier): unknown
  readLiteral(address: DataPath, tier?: DataTier): unknown
  readTiered(address: DataPath, tier?: DataTier): unknown
  write(address: DataPath, tier: DataTier, value: unknown): unknown
  delete(address: DataPath, tier?: DataTier): {
    readonly tiers: readonly DataTier[]
    /** **THE ACT'S OWN JOURNAL RECORD** (`D-43` item 3): `null` where the delete removed nothing, so nothing was destroyed
     *  and nothing can be undone. The undo route reads this op id and never re-derives one. */
    readonly op?: { readonly opId?: string } | null
  }
  /** **THE ONE REVERSAL** (`D-427`): the store's own undo, addressed by the op id a write or delete landed. */
  rollback(opId: string): { readonly opId: string; readonly undoneOps: readonly string[]; readonly restoredTo: unknown }
}

/**
 * **THE FACTORY'S HOST-NEUTRAL OPTIONS** (`D-357`): the five operations take these, and each host supplies the two
 * things it owns. The profile wrapper (`index.ts`) supplies `probe` (the file reading) and `commitLog` (the seam's
 * reader); the realm arm supplies neither, so it runs store-only with the shared reader, and `readOnly` makes the two
 * mutating verbs answer `read-only` before any byte moves. `declaredRoots` is REQUIRED for `store`'s reason (D-101).
 */
export interface DataSurfaceCoreOptions {
  store: DataStoreVerbs
  declaredRoots: readonly DataDeclaredRoot[]
  journalLength?: number
  probe?: () => DataReading
  commitLog?: (record: unknown) => readonly DataLogEntry[] | null
  readOnly?: boolean
  /** **THE ROOTS A WRITE MAY NAME** (`D-359`, Stage 1): the realm arm admits `zones`, the third view root and `drag` and still refuses
   *  `panes`/`tabs`. Absent means no root-level restriction (the profile surface's own guard is the tiers' and the
   *  crossings'). A path's FIRST segment is the root; a write or delete elsewhere answers `read-only`. */
  writableRoots?: readonly string[]
}

/** **THE REALM ARM'S TRANSPORT BEHIND THE ROUTER** (`D-355`): one bounded request over the main→renderer pair. The
 *  verb type excludes the mutating two because Stage 0 refuses those before the port is asked. */
export interface DataRealmPort {
  request(
    verb: 'read' | 'write' | 'delete' | 'list' | 'journal' | 'rollback',
    args: unknown,
    declaredRoots: readonly DataDeclaredRoot[],
  ): Promise<DataReadAnswer | DataWriteAnswer | DataDeleteAnswer | DataListAnswer | DataJournalAnswer | DataRollbackAnswer>
}

/**
 * **THE WIDENED ANSWER SITE** (`D-355`, `D-357`): the five async methods the MCP tools and the bridge routes call.
 * A `host` of `'profile'` (the default) dispatches to the profile surface; `'realm'` asks the renderer's store and, for
 * `write`/`delete`, answers `read-only` without crossing. The router is a separate value from the surface because the
 * surface is synchronous (`DataSurface`) and the profile batteries drive it so.
 */
export interface DataRouter {
  read(args: unknown): Promise<DataReadAnswer>
  write(args: unknown): Promise<DataWriteAnswer>
  delete(args: unknown): Promise<DataDeleteAnswer>
  list(args: unknown): Promise<DataListAnswer>
  journal(args: unknown): Promise<DataJournalAnswer>
  rollback(args: unknown): Promise<DataRollbackAnswer>
}

/** What the MCP server's `dataSurface` option accepts: the router in the app, a plain surface in a profile battery. */
export type DataAnswerSource = DataSurface | DataRouter

export interface DataSurface {
  read(args: unknown): DataReadAnswer
  write(args: unknown): DataWriteAnswer
  delete(args: unknown): DataDeleteAnswer
  list(args: unknown): DataListAnswer
  journal(args: unknown): DataJournalAnswer
  rollback(args: unknown): DataRollbackAnswer
}

export type DataToolName =
  | 'provident.data.read' | 'provident.data.write' | 'provident.data.delete'
  | 'provident.data.list' | 'provident.data.journal' | 'provident.data.rollback'

/** The six tool names in `interface.md` §1's declared order (`signatures.md` §1), the sixth the declared undo (`D-427`). */
export const DATA_TOOL_NAMES: readonly DataToolName[] = [
  'provident.data.read',
  'provident.data.write',
  'provident.data.delete',
  'provident.data.list',
  'provident.data.journal',
  'provident.data.rollback',
]
