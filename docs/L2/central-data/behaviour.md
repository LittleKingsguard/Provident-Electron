# L2 — `central-data`: the behaviour

- **Layer:** L2 · **Unit:** `central-data-management` · **Branch:** `strata` (D-6) · **Rev:** 14 — **THE DECLARED UNDO IS A DRIVEN ACT** (`D-427`): a write or delete answers a cursor; `rollback {cursor}` answers `rolled-back` and the row the act left stands where it stood before it; the undo is itself a `kind:'rollback'` window entry. **Rev 13** — **THE WIDENED ROUTE'S TWO HOSTS** (`D-355`, `D-357`): `host` dispatches to the profile or the renderer's store, a realm write/delete is `read-only`, the pair's timeout and no-host arms are values, and the realm image round-trips through `['realm']`. **REV 12 CARRIED ITS OWN FENCE** (`D-346`): the ancestry rule's four arms are folded into the `repaired`/`repair-run` bullet so the declaration fits the 150-line ceiling, and no pass needs the ledger to declare this page again. Rev 11 was **THE ANCESTRY IS A CONSTRAINT'S INVARIANT AND NEVER A WRITE'S ACT** (`D-346`): §2's `parent-absent` row now names the rule and the repair that enforces it, and one bullet records the four measured arms. Rev 10 was **the delete-of-absent receipt now carries its WHOLE member set**: §1's `delete` row and §6's row gain `repaired:false` and `log:[]` beside the four members they always had, because `DataDeleteAnswer` declares both and the surface's `emptyReceipt` writes both — a row that stopped at `cursor:null` named a receipt the answer does not return (D-103, D-145). Rev 9 — **§1's `[]` row and §2's two `read` rows now state the LANDED answer**: a passing read answers the store's own NODE — the empty register as `{_tier}`, a leaf as `{_tier, value}`, a container with its members inline — where these rows still spelled a bare value and an empty `{}` (D-134, D-145, D-143). Rev 8 — **the pass that judged the write is on the answer**: §2's write table gains the repaired and the clean arms and the delete table gains the delete's own pass, and a closing bullet states the two verbs that run a pass against the three that carry neither member (D-103); Rev 7 — **the tier is the caller's and a declared root's tier is not** (D-101): §2's write table gains the `mem` row, §7 separates the volatile SPELLING from the `mem` TIER, and a closing bullet states what a `mem` write is visible to; Rev 6 — §1 is re-derived: with `DataSurfaceOptions.store` REQUIRED and the surface's fallback construction DELETED there is no caller that supplies none, so §1 now states one table for the state the product has (an OPEN register holding nothing, whose one name stands at zero length) and §9's last row carries the cold tier (a name removed under a live store); §5's construction clause and §10's `ASM-L2-7` are re-grained beside them (D-80); Rev 5 — §1's construction paragraph now carries the clause that the APP takes none of those constructions: the composition supplies the boot's instance, so the reading's rule governs a caller that supplies none (D-79); Rev 4 — §1's construction clause now states the reading's rule (`occupied` constructs, `absent`/`unreachable` do not, `write` unconditionally, `journal` never) where it implied the first *write*; Rev 3 — one statement re-grained against the tree and no design: a read-only profile does not cost “no filesystem act” — every operation takes one reachability reading first (`probe()` in `src/main/data/store.ts`); rev 2 and behind are read through this one
- **Status:** DESIGN — the expected behaviour of the six `provident.data.*` tools, stated as observable outcomes; the integration battery is filed against this file (D-1 §4)
- **Inputs:** `docs/L2/central-data/interface.md` (§1-§7 fix the surface), `persistence.md` §9, L1 rev 4 §3/§4/§5, `docs/L1/central-data-census-exception.md` §1/§7, D-5/D-11/D-12/D-13, the package's shipped guide and declaration at this head (read, never edited — D-5)
- **Ceiling:** 150 lines, class max (D-1)
- **Citations:** `guide §n` is `node_modules/provident-storeroom/README.guide.md`, the package's shipped consumer guide; it is read here and never edited (D-5)

## 1. A first-ever profile serves nothing — and its store is OPEN, not absent
| Drive | Answer |
|---|---|
| `createDataSurface({ profileDir, store })` with the boot's instance | one name at zero length, no byte written by this module, no `.tmp` and no sidecar (D-13, D-80) |
| `list` | `{ status:'read', prefix:null, paths:[], count:0 }` (D-11) |
| `read` on any path | `{ status:'absent', path }` — absence is an answer, never an empty success (D-11) |
| `read { path: [] }` | `{ status:'read', kind:'branch', path:[], value:{_tier} }` — the store's OWN empty register node, one token from the three and never a `{}` this module spells, because every node of a passing answer is an OBJECT carrying its own `_tier` (§2a; D-134, D-80, D-145) |
| `delete` on any path but `[]` | the empty receipt §6 spells member for member — `removed:false`, `tiers:[]`, `cursor:null`, **`repaired:false`, `log:[]`** — reached without a store refusal (D-11, D-103) |
| `journal` | `{ status:'read', from:0, through:0, floor:0, entries:[], count:0 }` (D-12) |

- **THE TABLE ABOVE IS THE STATE THE PRODUCT HAS, AND THE STATE IT REPLACED IS GONE** (D-80). Until this row's rev 6 the
  surface could be stood with no instance and constructed one at the reading's verdict, so a profile with **no file at all**
  was answerable and the file's absence was the cold tier. `DataSurfaceOptions.store` is now **REQUIRED** and the fallback
  construction is **DELETED**: the composition hands `createDataSurface` the boot's own instance (`src/main/main.ts:132` →
  `:302`), that construction creates the one name exclusively, and the reading therefore answers **`occupied`** over an
  EMPTY file. Every answer above is unmoved, because a reading at a path that holds no row is `absent` whether the register
  is empty or the file is new — what moved is the FILE, and the row that used to assert its absence asserts its zero length
  (D-79, D-80).
- **AND THE COLD TIER DID NOT DISAPPEAR; IT MOVED TO §9.** `absent` is still one of the reading's three words and still
  answers the table above without consulting the store, so the reachable state is the one `behaviour.md` §9's last row
  declares: the profile's name **removed** under a live process. The distinction the two rows now carry is exact — *cold*
  is a name that does not stand and nothing forbids it, *a path absent* is a name that holds no row — and only the first of
  those ever was, or is, the surface's business (D-80).

## 2. A write commits through the store and is re-served

| Drive | Expected |
|---|---|
| `write { path:['window', 'tabs', 0, 'title'], value:'x' }` where the parent stands | `{ status:'committed', path, cursor:1 }`; the store's `file`-tier write is the durability unit (`guide §9.2`; D-13) |
| `read` at the same path | `{ status:'read', kind:'row', path, value:{_tier:'file', value:'x'} }` — a `row` is a LEAF node standing at that exact address, the literal it wraps being the value written (D-11, D-134) |
| `list` | the path appears once; `count` is the number of rows that answered (D-11) |
| a second `write` at the same path | committed with the next cursor; `read` serves the new value; `list.count` unchanged (D-11) |
| `write` beneath a parent that does not stand | `{ status:'refused', reason:'parent-absent', message }` and nothing lands: **a nested write NEVER creates its parent** (`guide §4`; D-11). **THE ANCESTRY A TREE NEEDS IS DECLARED AND REPAIRED BY CONSTRAINTS** (`D-346`): a root stands because its owner's `*-must-stand` pair minted it at the construction's first ask and re-stands it inside any later commit (`repaired:true`/`repair-run` below), so this refusal is the signal that the ancestry is UNDECLARED and never a request for auto-create |
| `write` where a different container kind stands | `refused`, `reason:'container-kind-conflict'`: the store never converts a container (`guide §4`; D-11) |
| `write { path:[], … }` | `refused`, `reason:'root-not-writable'` — no one-call write of the whole profile (D-12) |
| `write { path, value }` at an ordinary path, and at `tier` outside the store's three tokens | the same call as `tier:'file'`, so no existing caller changes; and `refused`, `reason:'malformed-arguments'`, the member and the domain named (D-101) |
| `write { path, value, tier:'mem' }` | `{ status:'committed', path, cursor, repaired, log }` at the `mem` tier — the row is this INSTANCE's, survives no restart, and leaves the profile byte-identical (D-101) |
| a `write` whose value a declared pair REWROTE inside the same commit | `{ status:'committed', …, repaired:true, log }`, the `log` carrying an entry of `kind:'repair-run'` that NAMES the pair — the value that stands is the repair's and not the caller's (`D-79`'s dishonest `committed`; D-103) |
| a `write` whose pairs all PASSED | `{ status:'committed', …, repaired:false, log }` — a log with entries and NO `repair-run` among them, which is what makes the two arms distinguishable (D-103) |
| `write` or `delete` at a root a crossing declares, at any tier but the family's | `refused`, `reason:'declared-tier'`, the sentence naming the root, the family's tier and the tier the call asks for; the family's own `read()` is unmoved (D-101) |
| `read` at a path where only children stand | `{ status:'read', kind:'branch', path, value }`, the OBJECT node whose members are inline beside `_tier` (D-11, D-134) |
| `read { path, tier }` where nothing stands AT that tier | `{ status:'absent', path }` — a tier-narrowed read that finds nothing is an ABSENCE and never a store fault, so `TierNotFound` does not reach a caller as `store-refused` (D-101) |

- **THE TWO ARMS ABOVE ARE THE WHOLE OF `repaired`, AND THE DISCRIMINATOR IS AN ENTRY AND NEVER A LENGTH** (D-103): a repaired commit answers FOUR entries (`constraint-check` · `repair-run` · `constraint-check` · `commit`), a clean one over the same store answers one entry per pair asked plus the commit, and a write over a store carrying NO pair answers ONE (`commit`) — so `[]` is the answer of no pass at all, which is why a row reading *"the log is empty"* would report `false` on every arm. **`read`, `list` and `journal` carry NEITHER member**: a read consults no constraint, so there is no pass for the answer to report, and *"every act that ran a constraint pass"* is the reading this surface takes (`interface.md` §3; D-103). **THE ANCESTRY RULE, MEASURED AT BOTH ENDS** (`D-346`; `tests/integration/central-data/ancestry.test.ts` `ANC-1`…`ANC-4`): a nested write under a root whose pair stands LANDS and creates nothing (`ANC-1`); over a store carrying no pair the same write refuses `parent-absent` and the root stays absent (`ANC-2`); the pair RE-STANDS a root a delete removed, inside that delete's own commit (`ANC-3`); and an undeclared intermediate refuses with the store's sentence naming the keys that do stand (`ANC-4`). **So the tree is stood and re-stood by constraints, and a write's only relation to it is to REQUIRE it.**
- **WHAT A `mem` WRITE IS VISIBLE TO** (D-101): the instance that wrote it, at `mem` and by an unqualified read (the lowest persistence present — the store's own rule); **no other instance over the same bytes, and no restart**; and **no byte of it in the profile**, the `mem` register being the instance's and no save carrying it (`D-84` measured that at the view record's own family). `committed` stays this surface's word for a change that LANDED — a `mem` write lands in the register and not in the file, and a caller that needs durability names `file`.

## 3. The next process serves the same rows

- A fresh surface over the same `filePath` constructs the store at its first operation and boots from the bytes: the same
  `read` answers and the same `list` (`path`, `count`) answer (`guide §9.2`; D-13).
- That process's `journal` starts empty — `through:0`, `entries:[]` — because the change sequence is the process's own and
  the store's journal is not readable (`guide §5.4`; D-12).
- Nothing from the first process's volatile attempts appears, because nothing volatile was ever written (§7).
- A row deleted with the `file` tier stays deleted across the boot: a `file`-tier delete saves its own op (`guide §9.3`; D-12).

## 4. A malformed write is refused with a reason word and changes nothing

| Drive | Answer |
|---|---|
| `arguments` not a plain object, or an own key outside `{path, value}` | `refused`, `reason:'malformed-arguments'`, the key or member named in `message` (D-11) |
| `value` absent, or `path` sparse / negative / fractional / above `2^53 − 1` | the same word, the member named (D-11) |
| `value` carrying `null`, `undefined`, a function, a symbol, a cycle, a `Map`, a class instance, an accessor, or depth over `126` | `refused`, `reason:'value-not-admitted'` — the package's boundary walk refuses the whole value before any store verb (`guide §10`; D-11) |
| a path whose first segment begins `mem.`, `temp.` or `secure.` | `refused`, `reason:'volatile-path'` (§7; D-13) |
| `journal { cursor:'x' }` / `{ cursor:-1 }` | `refused`, `reason:'malformed-arguments'` (D-11) |

- Every one of these answers **normally**: no throw, no protocol error, and the row that stood at the path is still served by
  `read` with its bytes unchanged (D-11).
- A refused call mints no cursor and adds no journal entry: the sequence records committed changes only (D-12).

## 5. A failing write leaves no tear and no residue

- A write whose `file`-tier save cannot land answers `{ status:'refused', reason:'write-failed', message }`; the store's own
  journal rollback has already run and the profile's bytes are byte-identical to the bytes that stood before (`guide §9.4`; D-11).
- No `.tmp` file, no lock, no sidecar and no second name is written at any point — this module writes no byte of the profile itself, so a tear has no producer at this layer (D-13); and a **name that cannot be occupied** answers `{ status:'refused', reason:'store-unreachable', message }` on every data tool, **`journal` included**, creating nothing: no instance, no file, no byte. It is the READING that answers, taken at the top of every operation and ahead of the instance, so it costs no store call, **and since D-80 this module attempts no construction it could be refused at**, so this arm is the reading's alone (`guide §8.2`; D-11, D-80).

## 6. Delete and journal are observable, in order, with a cursor — and nothing reverses

| Drive | Expected |
|---|---|
| `delete { path }` where a row stands | `{ status:'committed', path, removed:true, tiers:['file'], cursor:2, repaired, log }`; then `read` → `absent` and `list` loses the path (D-11) — and a delete whose commit a pair repaired answers `repaired:true` with the `repair-run` entry naming it, so `removed:true` beside `repaired:true` says the row went and something was re-minted in the same commit (D-103) |
| `delete { path }` where **no row stands at the address** — nothing there, or only rows beneath it | `{ status:'committed', path, removed:false, tiers:[], cursor:null, repaired:false, log:[] }` — the complete `DataDeleteAnswer`, never the five members a reader stopping at `cursor:null` would carry: no cursor is minted, no journal entry is added, no byte moves, the rows beneath the address are untouched, and **`repaired:false` beside `log:[]` says no pair judged anything because no store act ran** (`src/main/data/types.ts`'s `DataDeleteAnswer`, `src/main/data/surface.ts`'s `emptyReceipt`; D-11, D-12, D-103; ASM-L2-6) |
| `journal` (no cursor) | every committed change of this process, oldest first, each `{ cursor, kind:'write'|'delete', path, changedTo }`; `count` is their number (D-12) |
| `journal { cursor:2 }` | only the changes after position 2; `from` echoes the requested cursor and entries keep ascending cursors (D-12) |
| `journal { cursor: 99 }` or a cursor below the retained floor | `refused`, `reason:'cursor-unknown'`, and the answer carries the window's own `floor` and `through` so a caller re-anchors (D-12) |
| `rollback { cursor }` on a write's or delete's cursor | `{ status:'rolled-back', cursor, opId, path, undoneOps, restoredTo, cursorAfter }` — the store's own record, the subtree restored at the act's own tier, and the undo itself appended as `kind:'rollback'` (`D-427`) |
| `rollback { cursor }` on a cursor below the retained floor, or one never minted | `{ status:'refused', reason:'cursor-unknown', message, floor, through }` — the window's own bounds, exactly as `journal`'s (`D-12`, `D-427`) |
| any OTHER reversal (no `undo`, no `replay`, no `revert`) | no such member exists; `rollback` is the one declared undo, and constraint mutation and listener registration stay off this surface (D-12) |

- **The delete-of-absent arm is the correction of a citation, and the correction is the measurement.** `guide §5.3` declares *"a delete that removes nothing is a SUCCESS — it answers `tiers: []` rather than throwing"*, and that is **not true of the shipped tree at `57c5825`**: the store throws `AddressNotFound` at both the whole-target and the `file`-tier spellings, and `tiers: []` is reachable only where the address stands at another tier. The receipt above is still the answer D-11 owes, so the module reaches it **without a store refusal reaching the caller** — whatever it does to know that no row stands is L3's, and no `AddressNotFound` is ever served as an answer, a `store-refused` ledger or a throw (D-11; exception §7, where the package side is filed upstream and never patched — D-5).
- The branch arm is **declared and not driven by an L2 row**: a delete names one row, so it never performs the store's whole-target removal, and a subtree is never wiped by a call that named no row (D-12; ASM-L2-6). `journal` observes; it reverses nothing. Its entries carry no value, so a caller reads a value with `read` and never out of a journal (D-12). **AND THE EMPTY RECEIPT'S LAST TWO MEMBERS ARE MEASURED, NOT DECORATION** (D-103): `repaired:false` says no pair judged anything and `log:[]` says no store act ran, so a reader who stops at `cursor:null` reads a receipt the surface never answers — the two members are on `DataDeleteAnswer` and in `emptyReceipt`'s one literal (`src/main/data/types.ts`, `src/main/data/surface.ts`; `interface.md` §3).

## 7. Volatile spellings never land in the persisted file

- A write, read or delete at a path whose first segment begins `mem.`, `temp.` or `secure.` answers `volatile-path`; nothing is
  created, nothing is removed, and `list` is unmoved (the `isVolatile` guard and its `refusal('volatile-path')` arms in `src/main/data/args.ts`; D-13).
- **AND THE SPELLING IS NOT THE TIER** (D-101): `'mem.cache'` is a KEY NAME this surface refuses because no such key was ever
  written, while `tier:'mem'` is a lawful choice a caller now makes and the surface writes — so the refusal above no longer rests
  on the claim that this surface "holds the durable profile only" (false since the tier became the caller's), but on the fact that a silently dropped volatile row is exactly what the retired projection did (D-13).
- After a session that attempted all four of the app's tier spellings, the profile's bytes carry no `mem.`, `temp.` or `secure.`
  spelling — asserted as an absence over the bytes, never as a parse of the store's image (D-13; L1 rev 4 §5 S-8).
- The refusal is a value, so the attempt is visible to the agent instead of being silently dropped the way the retired
  projection dropped it (D-11, D-13).

## 8. While the exclusion tier is open

- Every `data.*` call already dispatched answers the invocation-turn refusal value
  `{ status:'refused', reason:'exclusion-closed', message }`, with the server-authored message and no store call: the wrapper
  sits at the registration boundary, ahead of the adapter (`src/main/mcp-server.ts:94-108,830-831`; D-11).
- No profile byte moves and no store is constructed at that turn (D-11).
- `exclusion-closed` is the server's channel token and not a reason word of this module's vocabulary; `tier4-closed` is the
  tier-4 reader's inverse token — the token is declared at `src/main/mcp-server.ts:42-57` and minted by the settings
  surface at the `TIER4_CLOSED_REFUSAL` constant and the `read` body's `open ? TIER4_CLOSED_REFUSAL : null` arm in `src/main/settings-surface/index.ts`, where the reader that answers it lives now that
  `src/main/security-store.ts` is deleted — and it does not appear on this surface (D-16; L1 rev 4 §4).
- The registry toggle that also runs at the transition is the landed gate's business and this module adds no second mechanism
  (`src/main/mcp-server.ts:649-660`; D-11).

## 9. Two profiles are disjoint; a foreign image answers cold and recovers by declaration

| Drive | Expected |
|---|---|
| two surfaces over two `profileDir`s | two registers: a write through one is never served by the other; their `list`s and `journal`s are disjoint (D-13) |
| a profile seeded with the store's own empty image (`{}`) | `list` answers `count:0`, `read` answers `absent`, and the next `write` answers `committed` — the bytes then carry that row (`guide §4, §9.3`; D-13) |
| a `profileDir` under which the profile's file name **cannot be occupied** (a regular file at that directory, a dangling symlink, an unwritable directory, or a directory standing at the file's own name) | every one of the five tools, **`journal` included**, answers `{ status:'refused', reason:'store-unreachable', message }`, with the instance never consulted and nothing created — the reading is taken at a NAME, so it answers this whether or not an instance was handed in (`guide §8.2`; D-11, D-80) |
| an **absent but writable** name under a LIVE store — the profile's file removed between two operations | not the arm above: `list`, `read` and `delete` answer the cold tier and `journal` answers its window unmoved, while the instance still holds the rows it was given; the next `write` commits and the store's own save re-creates the name with the register it held (D-13, D-80; ASM-L2-7) |
| a foreign, unparsable profile image is seeded | `list` answers the cold tier (`count:0`), `read` answers `absent`, and the next `write` answers `committed` and replaces the bytes — **measured at `57c5825`: the store boots cold and the foreign bytes stand untouched until that `file`-tier save** (`persistence.md` §9 P-1; D-13, D-5) |
| the profile file removed between two operations | the next `read` answers the cold tier again and the next `write` re-creates the file: this module's file is its own and holds no state it must be told about (D-13) |

- **The two unreachable arms are one rule in two spellings**, and the split above is the rule: §5's *"a `storeCreate` that refuses answers `store-unreachable` on every data tool"* is served by a reachability reading that costs no store instance, so `journal` answers it too — a window is not "empty" where the profile can never be built, and one fact is told once rather than five ways (D-11). `tests/integration/central-data/profile-file.test.ts` drives the occupied-name arm across all five tools; the absent-name arm is the cold tier until a write constructs (D-13; ASM-L2-7). **AND THE MODULE NEVER UNLINKS, TRUNCATES, PARSES OR REWRITES THE PROFILE FILE**: it cannot and does not "repair" a foreign image; the recovery is the store's boot plus the next committed save, and where the boot itself refuses the answer is the refusal — stateable by this consumer and declared by no package clause, the declaration gap `persistence.md` §9 records as finding P-1 (D-5).

## 9a. The widened route: two hosts, one vocabulary, and the realm image (`D-355`, `D-357`)

- **`host` DISPATCHES AND NOTHING ELSE**: an omitted member is `'profile'`, a value outside `'profile' | 'realm'` is `malformed-arguments` naming the member, `'realm'` with no renderer store (or one not yet armed) answers `no-store-host`, and a silent renderer answers `realm-timeout` after the bounded wait — both as values, never a throw or a hang. **FROM STAGE 4 THE PROFILE DECLARES NO MOVED ROOT** (`D-362`): the realm owns all five render-driving roots — `panes`/`zones`/`theme`/`drag`/`tabs` — and a write or delete there is the realm arm's; the profile's `declaredRoots` is `[]`. The same five answer shapes cross with `host:'realm'`, the profile arm is byte-identical for every caller that omits the member, and the bridge's `view.commit*` routes forward to the same realm record. **THE IMAGE IS THE STORE'S WHOLE DURABILITY** (`D-354` §2a): the profile holds the renderer store's image at `['realm']` (`file`), the renderer reads it before construction and hands every `file`-tier commit back through the save call; an empty or absent image seeds nothing, and the profile write is the image's and not a second record's.
## 10. Assumptions

| id | Assumption | Rejected alternative |
|---|---|---|
| ASM-L2-6 | a `delete` names **one row**: at an address where no row stands it answers the empty receipt and removes nothing, even where rows stand beneath it (D-11, D-12) | the store's whole-target arm, which removes every version at the target and everything downstream of each in one call the agent never named and nothing reverses (D-12) |
| ASM-L2-9 | a `read` narrowed to a tier where nothing stands answers `absent`, so `TierNotFound` is an absence and is never served as `store-refused` (D-101) | leaving it in the escape arm, which reports a lawful question as a store fault and would make `delete`'s probe and `read` disagree about one absence |
| ASM-L2-7 | the unreachability reading precedes the store instance, so a name that cannot be occupied refuses all five tools while an absent name stays the cold tier — and, since D-80, no operation of this module constructs: the instance is the caller's and is required (D-13, D-79, D-80) | reading both as the cold tier, which serves `absent` for a directory the store can never be built under and drops the refusal the integration battery drives (D-11) |
```boundary-declared
{"unit":"modularity","layer":"L2","module":"central-data","writes":[{"path":"docs/L2/central-data/behaviour.md","d":"D-427","why":"rev 14: the rollback drive and the cursor-unknown arm"}]}
```
