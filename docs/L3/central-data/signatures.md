# L3 — `central-data`: the signatures

- **Layer:** L3 · **Unit:** `central-data-management`, carrying `tier-readout` · **Branch:** `strata` (D-6) · **Rev:** 12 — **THE ONE UNDO'S SIGNATURE** (`D-427`): `rollback(args)` is on `DataSurface`/`DataRouter`, `DataRollbackAnswer` is the answer, and `DataToolName`/`DATA_TOOL_NAMES` carry the sixth tool. **Rev 11** — **THE WIDENED DOOR'S SIGNATURES** (`D-355`, `D-357`): the `host` member, the host-neutral core options, the router and the realm port, the image helpers, and the fifteen reason words. **REV 10 CARRIED ITS OWN FENCE** (`D-346`): the header's three bullets are joined into one so the declaration fits the 150-line ceiling, and no pass needs the ledger to declare this page again. Rev 9 was **THE ANCESTRY IS ITS DECLARING FAMILY'S PAIR, NEVER THE WRITE'S ACT** (`D-346`): §3's `parent-absent` arm says so, and `behaviour.md` rev 11 carries the four measured arms. Rev 8 was **THE READ ANSWER'S `value` IS THE SEAM'S TYPED VERB'S RETURN, AND THE NODE NAME IS `DataReadNode`**: §1 gains that one alias — `ReturnType<ProfileStore['readTiered']>`, a TYPE re-export and no value — on the `read` arm of `DataReadAnswer`, §2's `surface.ts` block gains the one derivation the body compiles `kind` with (`kindOf`) and the one call's shape, and §3 re-grains `ReadTargetIsBranch` to the two probes that still ask `readLiteral`; **no other line of the surface moves** (D-134, D-53); Rev 7 — §1's `DataLedger` gained the OPTIONAL `log` (D-107); Rev 6 — `DataLogEntry` and the two widened committed arms (D-103); Rev 5 — `DataSurfaceOptions.declaredRoots` and the twelfth reason word (D-101); Rev 4 — `DataSurfaceOptions.store` REQUIRED, `StorePort.construct()` replaced (D-80) · **Ceiling:** 150 lines, class max (D-1)
- **Inputs:** `docs/L2/central-data/interface.md` **rev 14** (§1, §2, **§2a**, §3, **§9 `H-1`…`H-4`**), `behaviour.md`, `persistence.md`; L1 `tier-readout` §1/§3/§9; `strata/decisions.md` D-5/D-11/D-12/D-13/D-14/D-53/D-101/D-103/D-107/D-133/D-134; `node_modules/provident-storeroom/index.d.ts` and `README.guide.md`, read and never edited (D-5) · **Status:** DESIGN — stubs only. Every line below is a declaration and never a body; §1 is `interface.md` §2's surface restated so the unit battery can import it before any implementation exists, and a name appears here exactly where a document above declares it (D-1 §4) · **Companion:** `design.md` carries the structure, the reachability reading, the operations' pseudocode, the fourteen guardrails, the five legs and this design's five assumptions (ASM-L3-U1…U5)

## 1. The declared surface — `src/main/data/index.ts`

`index.ts` exports this surface to `src/main/mcp-server.ts` and the composition — the widened door and the realm pair's helpers are below §1's shape — and the ONE name it does not re-export being `DataDeclaredRoot`, `types.ts`'s own (`interface.md` §2; D-11, D-14, D-357):

```ts
export type DataPath = readonly (string | number)[]
export type DataTier = 'file' | 'mem' | 'temp'
export type DataLedger = { status: 'refused'; reason: DataRefusalReason; message: string; floor?: number; through?: number; storeStatus?: string; path?: DataPath; log?: readonly DataLogEntry[] }
export type DataRefusalReason =
  | 'malformed-arguments' | 'root-not-writable' | 'volatile-path' | 'cursor-unknown' | 'store-unreachable'
  | 'address-malformed' | 'parent-absent' | 'container-kind-conflict' | 'value-not-admitted' | 'write-failed'
  | 'declared-tier' | 'store-refused'
  | 'read-only' | 'no-store-host' | 'realm-timeout'
export type DataReadNode = ReturnType<ProfileStore['readTiered']>   // the seam's typed verb's RETURN, read through `ProfileStore`, so no file here spells the package (D-134, S-9)
export type DataReadAnswer = { status: 'read'; kind: 'row' | 'branch'; path: DataPath; value: DataReadNode } | { status: 'absent'; path: DataPath } | DataLedger
export type DataLogEntry = LogEntry   // the SEAM's re-export of the package's own record: kind · id · opId · message · state (D-103)
export type DataWriteAnswer = { status: 'committed'; path: DataPath; cursor: number; repaired: boolean; log: readonly DataLogEntry[] } | DataLedger
export type DataDeleteAnswer = { status: 'committed'; path: DataPath; removed: boolean; tiers: readonly DataTier[]; cursor: number | null; repaired: boolean; log: readonly DataLogEntry[] } | DataLedger
export type DataListAnswer = { status: 'read'; prefix: DataPath | null; paths: readonly DataPath[]; count: number } | DataLedger
export interface DataJournalEntry { cursor: number; kind: 'write' | 'delete'; path: DataPath; changedTo: 'present' | 'absent' }
export type DataJournalAnswer = { status: 'read'; from: number; through: number; floor: number; entries: readonly DataJournalEntry[]; count: number } | DataLedger
export interface DataDeclaredRoot { readonly address: readonly (string | number)[]; readonly tier: DataTier }
export type DataHost = 'profile' | 'realm'
export interface DataSurfaceOptions { profileDir: string; journalLength?: number; store: ProfileStore; declaredRoots: readonly DataDeclaredRoot[] }
export interface DataSurfaceCoreOptions { store: DataStoreVerbs; declaredRoots: readonly DataDeclaredRoot[]; journalLength?: number; probe?: () => DataReading; commitLog?: (record: unknown) => readonly DataLogEntry[] | null; readOnly?: boolean; writableRoots?: readonly string[] }
export interface DataSurface { read(args: unknown): DataReadAnswer; write(args: unknown): DataWriteAnswer; delete(args: unknown): DataDeleteAnswer; list(args: unknown): DataListAnswer; journal(args: unknown): DataJournalAnswer; rollback(args: unknown): DataRollbackAnswer }urnal(args: unknown): DataJournalAnswer }
export interface DataRouter { read(args: unknown): Promise<DataReadAnswer>; write(args: unknown): Promise<DataWriteAnswer>; delete(args: unknown): Promise<DataDeleteAnswer>; list(args: unknown): Promise<DataListAnswer>; journal(args: unknown): Promise<DataJournalAnswer>; rollback(args: unknown): Promise<DataRollbackAnswer> }known): Promise<DataListAnswer>; journal(args: unknown): Promise<DataJournalAnswer> }
export interface DataRealmPort { request(verb: 'read' | 'list' | 'journal', args: unknown, declaredRoots: readonly DataDeclaredRoot[]): Promise<DataReadAnswer | DataListAnswer | DataJournalAnswer> }
export type DataAnswerSource = DataSurface | DataRouter
export type DataToolName = 'provident.data.read' | 'provident.data.write' | 'provident.data.delete' | 'provident.data.list' | 'provident.data.journal' | 'provident.data.rollback'
export declare const DATA_TOOL_NAMES: readonly DataToolName[]
export declare function createDataSurface(options: DataSurfaceOptions): DataSurface
export declare function createDataRouter(options: { profile: DataSurface; realm?: DataRealmPort; realmRoots?: readonly DataDeclaredRoot[] }): DataRouter
export declare function createRealmDataPort(transport: { canSend(): boolean; send(request: unknown): void; onReply(handler: (reply: unknown) => void): void }, timeoutMs?: number): DataRealmPort
export declare function readRealmImage(store: ProfileStore): string | null
export declare function saveRealmImage(store: ProfileStore, image: unknown): { success: boolean; message: readonly string[] }
```

- **`readTiered` AS THE PACKAGE DECLARES IT, TRANSCRIBED** (`the declaration`; D-5, D-134): `readTiered(address: Address, tier?: TierSet): TieredNode`, where `TierSet` is `Tier | readonly Tier[]` — the ARGUMENT's arity, while a node's `_tier` is ONE of the three tokens and never a set — and `TieredNode` is the RETURN POSITION's own alias, three arms: `{ _tier: Tier; [member: string]: TieredNode | Tier }`, `{ _tier: Tier; value: readonly TieredNode[] }`, `{ _tier: Tier; value: number | string | boolean }`. **`ProfileStore` reaches it and the seam re-exports neither name** (H-4; D-103, D-53). And `DATA_TOOL_NAMES` is the five names in `interface.md` §1's declared order and the only member of this surface that is a value, while `journalLength` defaults to the seam's `DEFAULT_JOURNAL_LENGTH` (`4096`) and bounds this module's own window (`src/main/storeroom.ts`, named as a site and never an offset — D-41; D-12).

## 2. The module's private files — not imported by the battery

`src/main/data/` is **eight** files and only `index.ts` leaves the module; these stubs fix the seams between them (`design.md` §1; D-14, D-357):

```ts
// ---- types.ts: §1's declarations and the DATA_TOOL_NAMES value, in one home ----

// ---- args.ts ----
export type Parsed<T> = { ok: true; value: T } | { ok: false; ledger: DataLedger }
export const DATA_TIER_DOMAIN: readonly DataTier[]     // 'file' | 'mem' | 'temp', the store's own three (D-101)
export function parseRead(args: unknown): Parsed<{ path: DataPath; tier: DataTier | null }>; export function parseWrite(args: unknown): Parsed<{ path: DataPath; value: unknown; tier: DataTier }>   // read's null = the store's UNQUALIFIED read; write's absent -> 'file'
export function parseDelete(args: unknown): Parsed<{ path: DataPath; tier: DataTier }>; export function parseList(args: unknown): Parsed<{ prefix: DataPath | null }>   // delete's absent -> 'file'
export function parseJournal(args: unknown): Parsed<{ from: number }>
export function parseHost(args: unknown): { ok: true; host: DataHost } | { ok: false; ledger: DataLedger }   // omitted -> 'profile' (D-355)
export function isVolatile(path: DataPath): boolean            // 'mem.' | 'temp.' | 'secure.' (D-13)
export function pathText(path: DataPath): string               // the sort key: JSON.stringify(path) (ASM-L2-2)

// ---- store.ts ----
export const PROFILE_FILE_NAME = 'provident-profile.json'      // persistence.md §1; D-13
export type ProfileStore = ReturnType<typeof createProfileStore>   // no package type spelled (D-5)
export type ProfileReading =                                   // design.md §2: THE reading, one word
  | { kind: 'occupied' } | { kind: 'absent' }                  // can be occupied: the name stands / does not yet
  | { kind: 'unreachable'; ledger: DataLedger }                // cannot be occupied: all five answer the ledger
export function readProfile(profileDir: string): ProfileReading    // probes only: creates nothing, throws nothing; the profile wrapper passes it as `probe` and the realm arm passes none (D-357)

// ---- mapper.ts ----
export function readOutcome(caught: unknown, logOf?: (record: unknown) => readonly DataLogEntry[] | null): { kind: 'branch' } | { kind: 'absent' } | { kind: 'ledger'; ledger: DataLedger }
export function refusalLedger(caught: unknown, path?: DataPath, logOf?: (record: unknown) => readonly DataLogEntry[] | null): DataLedger
export function unreachableLedger(): DataLedger                // the reading's refusal: no store, no storeStatus
export function sentence(reason: DataRefusalReason): string     // the fixed module sentences (interface.md §3)

// ---- journal.ts ----
export type ChangeJournal = {
  append(kind: 'write' | 'delete', path: DataPath, changedTo: 'present' | 'absent'): number
  window(from: number):
    | { ok: true; from: number; floor: number; through: number; entries: readonly DataJournalEntry[] }
    | { ok: false; floor: number; through: number }
}
export function createJournal(length: unknown): ChangeJournal

// ---- surface.ts ----
function declaredRootTable(roots: readonly DataDeclaredRoot[]): ReadonlyMap<string, DataTier>   // an address's ROOT -> its tier
function declaredTierLedger(table: ReadonlyMap<string, DataTier>, path: DataPath, tier: DataTier, verb: 'write' | 'delete'): DataLedger | null   // null = ADMITTED
function logOf(record: unknown, read: ((record: unknown) => readonly DataLogEntry[] | null) | null): readonly DataLogEntry[]   // the host's reader ?? [] — the null arm is a JOINED write's and is unreachable here (D-357)
function passRepaired(log: readonly DataLogEntry[] | null): boolean   // an entry of kind 'repair-run' PRESENT — never a list's emptiness (D-103)
function kindOf(node: DataReadNode): 'row' | 'branch'         // 'row' IFF a LEAF node: two own keys, `value` among them, and `value` a PRIMITIVE (ASM-L3-U4; D-134)
export function createDataSurface(options: DataSurfaceCoreOptions): DataSurface

// ---- realm-port.ts (the EIGHTH file, D-357) ----
export function createRealmDataPort(transport: RealmDataPortTransport, timeoutMs?: number): DataRealmPort
export function readRealmImage(store: ProfileStore): string | null
export function saveRealmImage(store: ProfileStore, image: unknown): { success: boolean; message: readonly string[] }
```

`read`'s body is ONE call and ONE derivation, and its shape is this: `tier === null ? store.readTiered(path) : store.readTiered(path, tier)` — **the position OMITTED where no tier was named, never a supplied `undefined`** — the answer built as `{ status:'read', kind: kindOf(node), path: copy(path), value: node }`, `readOutcome` still classifying a caught refusal as `absent` or a ledger, and the cold arm answering `{status:'absent', path}` before any store is asked (`interface.md` §2a, §9 `H-2`; `design.md` §3; D-134, D-101). `readOutcome` (rev 1's `probeOutcome`) classifies a caught **store read** refusal and the operation composes the answer: `branch` means the caller then reads the branch — **`list`'s walk and `delete`'s standing probe only, since `read` asks the tiered verb, which reads every node kind** — `absent` means the absent answer or the empty receipt, `ledger` means the mapped refusal (§3; `guide §4`; H-4). The name moved from `probeOutcome` because `probe` now means the reachability reading, which is not a store call and has no store status. the profile wrapper's injected probe memoises nothing: it re-runs `readProfile(profileDir)` on **every** call (the realm arm supplies no probe and answers `occupied`, D-357), so the reading is fresh each time an operation takes it — which is what lets a profile name removed between two operations answer the cold tier again — and the core's `store()` is `options.store`, with no arm that builds, copies or re-points one (`design.md` §2; `behaviour.md` §9; D-80). `unreachableLedger()` is the single ledger **form** all five operations answer on the `unreachable` arm, minted fresh per refusal so no answer aliases it (G10).

## 3. The store-status mapping — the reason words are closed (fifteen from `D-357`)

Each store status this module can meet, and the one word it answers with (`interface.md` §2, §3; `guide §8.1`; D-5, D-11):

| store status | arm | reason word |
|---|---|---|
| `AddressMalformed` | any verb, where the guard already passed (a residue, not a route) | `address-malformed` |
| `AddressNotFound`, `LeafHasNoDownstream` | `write` — the parent does not stand, and **the ancestry is its declaring family's pair and never the write's act** (`D-346`) | `parent-absent` |
| `AddressNotFound`, `LeafHasNoDownstream`, **`TierNotFound`** | the `read`, `list` or `delete` probe — no refusal reaches the caller. **`TierNotFound` is here and not in the escape arm since `D-101`**, and the `read` probe meets it through the tiered verb, which refuses as `read` refuses | the `absent` answer, no rows, or the empty receipt |
| `ReadTargetIsBranch` | the `list` probe and the `delete` probe — **NOT the `read` probe, which asks `readTiered` and so can never meet it** (H-4) | the `branch` answer, or the empty receipt (ASM-L2-6) |
| `ContainerKindConflict`, `WriteParentNotLink` | `write` | `container-kind-conflict` |
| `ValueRefusedAtBoundary`, `ValueNotAdmitted` | `write` — the package's walk, before any verb | `value-not-admitted` (`guide §10`) |
| `FileCommitFailed` | `write`, `delete` — the store's rollback has already run | `write-failed` (`guide §9.4`) |
| `FilePathUnreachable`, `ConstructionArgumentMissing` | **no site of this module's since D-80** — both are construction-time statuses and this module constructs nothing; the rows stay so an instance which ever surfaces one is named rather than escaped to `store-refused` | `store-unreachable` (`guide §8.2`) |
| no store status at all — the reading's `unreachable` arm | `probe()`, before any instance: `ENOTDIR`/`EACCES`/`ELOOP` at the name, a directory or dangling symlink at it, or an unwritable parent | `store-unreachable`, `storeStatus` absent, the fixed module sentence (`unreachableLedger()`; `design.md` §2) |
| `OutOfDomainTier`, `ParentAnchorMonotonicityViolation`, `JournalOpUnknown`, `RollbackCompacted`, `ConstraintListInvalid`, `ConstraintBodyThrew`, `ConstraintRefusedAtRegistration`, `ConstraintPassRefused`, and any escape-arm string, or a thrown value carrying no string `status` (`guide §8.3`) | any verb | `store-refused`, carrying the status verbatim in `storeStatus`, or with `storeStatus` absent and a fixed module sentence |

Every arm carries `message`: the store's own generated sentence where the store refused, a fixed module sentence otherwise; `floor` and `through` ride the `cursor-unknown` arm alone (`interface.md` §3; D-12). **AND `log` RIDES EXACTLY THE REFUSALS A STORE ANSWERED** — present with the pair's `constraint-check` and the refusal's own `outcome` where a pass ran, `[]` where the refusal was composed before any pass, and ABSENT on the six arms this module mints itself before consulting a store (`interface.md` §3; D-107). **NO REFUSAL ARM CARRIES A NODE OR A TIER**, the readout being the two passing arms' (§2a; D-133).

## 4. Every answer an operation can return

The battery's rows are written against this closed set, and every operation's refusal set carries `store-unreachable` because the reading of `design.md` §2 precedes every store (`interface.md` §2, §3; `behaviour.md` §1-§6, §9; D-11). **Each of the five also ends in G1's last-resort `refusalLedger` arm**, so a thrown value that reaches this module's own `catch` answers `store-refused` from any operation, `journal` included (`design.md` §4 G1, G8):

| Operation | The answer statuses, and nothing else |
|---|---|
| `read` | `read`/`row`, `read`/`branch` (`value` the `DataReadNode`, `kind` compiled from it), `absent`; ledgers: `malformed-arguments`, `volatile-path`, `address-malformed`, `store-unreachable`, `store-refused` |
| `write` | `committed` with the minted `cursor`, `repaired` and `log`; ledgers: `malformed-arguments`, `root-not-writable`, `declared-tier`, `volatile-path`, `store-unreachable`, `parent-absent`, `container-kind-conflict`, `value-not-admitted`, `write-failed`, `address-malformed`, `store-refused` |
| `delete` | `committed` with `removed:true` and a cursor, or `removed:false` with `tiers:[]` and `cursor:null` — each beside `repaired` and `log`; ledgers: `malformed-arguments`, `root-not-writable`, `declared-tier`, `volatile-path`, `store-unreachable`, `address-malformed`, `write-failed`, `store-refused` |
| `list` | `read` with `prefix`, `paths`, `count`; ledgers: `malformed-arguments`, `address-malformed`, `store-unreachable`, `store-refused` |
| `journal` | `read` with `from`, `through`, `floor`, `entries`, `count`; ledgers: `malformed-arguments`, `cursor-unknown`, `store-unreachable` |

## 5. Assumptions this design makes, each with the alternative it rejected

| id | Assumption | Rejected alternative |
|---|---|---|
| ASM-L3-1 | `list` and `journal` never answer `volatile-path`: `list.prefix` is not narrowed, and `list` answers whatever rows stand (D-13) | refusing a volatile `prefix`, which narrows a tool `interface.md` §1 declares as answering rows — an L2 change made at L3 |
| ASM-L3-2 | the reading precedes the store instance and answers `unreachable` for all five tools, while an absent name stays the cold tier with the instance never consulted, and no operation constructs one either way (D-80; `design.md` §2) | constructing on every operation, so a read-only profile pays the exclusive file create and `journal` would answer a window where the profile can never be built |
| ASM-L3-3 | the seam gains one optional `filePath` on `ProfileStoreOptions`, and `src/main/data/` imports `createProfileStore` and never the package (D-5) | a second import of `provident-storeroom` under `src/main/data/`, which breaks the seam's declared purpose and its pinned census (D-41) |
| ASM-L3-4 | `journalLength` is honoured only where it is a positive safe integer; otherwise the seam's `DEFAULT_JOURNAL_LENGTH` stands (D-80; D-12) | passing a hostile figure through, which no construction here could throw on but which would size a window nobody declared |
| ASM-L3-5 | a thrown value with no string `status` answers `store-refused` with `storeStatus` absent (`guide §8.3`) | a further reason word for the status-less class test, which widens `interface.md` §2's closed vocabulary |
| ASM-L3-6 | `DataReadNode` is the release's `TieredNode` **reached as `ReturnType<ProfileStore['readTiered']>`** — one spelling, no seam re-export, and the answer carries `TierSet`'s three tokens only one at a time | a seam alias (`export type TieredReadNode = …` in `src/main/storeroom.ts`), which is a second spelling of a package shape and a member the census `S-9` would have to grow (D-53, D-103, D-134) |
```boundary-declared
{"unit":"modularity","layer":"L3","module":"central-data","writes":[{"path":"docs/L3/central-data/signatures.md","d":"D-427","why":"rev 12: the rollback signatures and the sixth tool name"}]}
```
