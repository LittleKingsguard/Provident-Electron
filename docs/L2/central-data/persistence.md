# L2 — `central-data`: the persistence

- **Layer:** L2 · **Unit:** `central-data-management` · **Branch:** `strata` (D-6) · **Rev:** 13 — **THE REALM STORE'S IMAGE IS A SECOND DURABLE CARRIER** (`D-354` §2a, `D-357`): one `file`-tier record at `['realm']`, hydrated at renderer boot and saved back through the pair, with the realm store the only writer of the layout records and the profile the only durable file. **REV 12 RE-TOOK TWO STALE FIGURES AND GAVE ONE A WITNESS**: §4's pin now reads the reviewed **`^1.12.0`** with `D-298`'s three terms — the `require` condition, the `>=22.12.0` floor and no CJS build — and the seam's census now reads **fourteen** own symbols at construction and **fifteen** after one `write`, where it read `13` and `14`: the fourteenth is `Symbol(provident-storeroom.registration-deliver)`, `1.11.0`'s own, which `1.12.0` did not move. **NO CLAIM OF THE MODULE'S MOVED** — no written name, no tier, no refusal and no answer shape changes with either figure. **The `^1.10.0` and the `13` this page carried are KEPT AS THAT DATE'S READINGS** — Rev 11's block below stands byte-for-byte, and §4 states the older pin and the older figure as their own dates — **and both are read through this rev** (`D-46`), and `D-298` is the row that routed both figures here. **AND THE SYMBOL FIGURE'S WITNESS IS NEW**: `S-9` reads the constant and enumerates nothing, so a census one symbol behind the installed bytes agreed with itself; `tests/integration/central-data/seam-census.test.ts`'s `SC-1` enumerates a live instance and is cited here and asserted there (`D-43`). **The page grew `123 → 140` lines, every one of them `§4`'s new clauses: nothing was compressed, no clause dropped, and no other section moved.** **Rev:** 11 — **three figures re-taken at the tree and no claim of the module's moved**: §3 states that `read` copies the written value back INSIDE the store's own node, §4 carries the installed pin (`^1.10.0`) and the seam's census as it reads (`15` members over `13` symbols), and §9's close reads the row's called set as `16` with `register` off it (D-134, D-145, D-143). Rev 10 — §2's key space and §5's atomicity rows now say which tier a row is written at and that a `mem` one reaches no byte of the file, so the one written name is the `file` tier's alone (D-101); Rev 9 — §1's construction clause and §7's "no second store" row now say that **NO caller** takes a construction: `DataSurfaceOptions.store` is required and the fallback is deleted, so the one name's creation is the boot's alone and `src/main/data/` opens no profile file at all (D-80); Rev 8 — §7's "no second store" row and §1's construction clause now say that the app supplies the boot's instance and takes no construction, the construction standing only for a caller that supplies none (D-79); Rev 7 — §9's `P-3` demand reads "declare" where it read "publish", so no row of this unit's filings asks the package for code (D-24). Rev 6 — §1's and §7's retired-seed sentences now say **at most once per boot** (read at every construction whose record address carries nothing) rather than once per profile, keeping the half that holds: the import never writes the seed. Rev 5 — §1's and §8's test-row sentences now say **marked, not re-grained** (D-31): the marked rows are replaced whole, the unmarked legs are the ones maintained. Rev 4 — §1's construction clause is re-grained to the measured rule: the store is built at the first operation whose reading answered `occupied` (`write` unconditionally, `journal` never), not at the first write — a read over a standing file constructs. Rev 3 — one cite re-grained, no claim moved: the package's version names the `dependencies` block of `package.json` instead of a line range the later `panes` key moved (D-41); rev 2 and behind are read through this one
- **Status:** DESIGN — the store's own on-disk shape as this unit constrains it, and nothing else (D-13)
- **Inputs:** `docs/L2/central-data/interface.md`, `behaviour.md`; L1 rev 4 §4; `docs/L1/central-data-census-exception.md` §1/§2/§5/§7; D-5, D-12, D-13, D-15, D-46, D-298; the package's shipped declaration, README and guide at this head (read, never edited — D-5)
- **Ceiling:** 150 lines, class max (D-1)
- **Citations:** `guide §n` is `node_modules/provident-storeroom/README.guide.md`, the package's shipped consumer guide; it is read here and never edited (D-5)

## 1. The one new written name

- **`<userData>/provident-profile.json`** — the profile store's file. The **directory** arrives from the module's caller (`DataSurfaceOptions.profileDir`, which the READING reads and nothing else does) and the **name** is this module's own choice, so no other module spells it (the `createDataSurface({ profileDir: app.getPath('userData'), store: centralStore })` pass in `src/main/main.ts`'s `new ProvidentMcpServer(...)`; D-13, D-80).
- This unit adds **exactly one** written name. The other written name at steady state is not this module's: `<userData>/provident-operator-settings.json`, the instance's own file (`operator-settings`, D-16, D-19). `provident-security.json` is a **seed** since the rebuild — read **at most once per boot**, at every construction whose record address carries nothing, and **never written**, which is what makes re-reading it safe — and `<userData>/provident-settings.json` is a seed too since the carrier retirement (D-19, D-22; exception §5, discharged by `settings-carrier-retirement`; D-13).
- D-13's consequence follows and is not absorbed: the compliance battery's Family-B reading "exactly two persisted files" stops being a true standing pin the moment this file exists, and its rows divide by marks, never by a re-grain (D-31, D-30): the **unmarked** legs that still gate — `tests/store-compliance-live.mjs`'s Family-B reading among them — are maintained by this unit's test writer in the unit that adds the file, while every marked `tests/*.test.ts` row is **replaced whole** by the rework and none of its expectations is re-pointed (`tests/store-persist.test.ts` and `tests/store-security.test.ts` are `scope:"file"`, `kind:"rework"` in `strata/marks.json`; `D-13`, `D-15`, D-31).
- This module's own filesystem acts are **the existence probe and nothing else**: it creates no `.tmp`, no lock, no sidecar, no copy, no journal file and no directory of its own, and it opens no profile file (D-13, D-80).
- **THE FILE'S CREATION IS THE BOOT'S, ONCE, AND THIS MODULE NEVER CONSTRUCTS ONE** (D-80). `src/main/main.ts:132` calls `createProfileStore` with `filePath: join(app.getPath('userData'), PROFILE_FILE_NAME)` and the SIX tab-record declarations batched; that construction creates the one name exclusively and, **because that batch's `tabs-must-stand` repair acts at the registration instant, writes the landing-seated record before it returns — `160` bytes over a fresh profile, measured 2026-11-03 on the installed `1.9.1`** (`tabs-must-stand` judges `context.value` and never a handle, which is why it acts while the holder is still null; the save is the landing arm's, `D-86`) — and the composition hands the resulting instance to this surface at `:302` as `DataSurfaceOptions.store`, which is **REQUIRED**. So there is no caller without an instance, no arm of this module that constructs, and `src/main/data/` names the seam's construction in no value position: a `provident-profile.json` cannot be opened by any file here (D-79, D-80).
- **WHAT THE OPERATIONS STILL DO FIRST IS ONE READING, AND IT COSTS NO FILE**: `readProfile(profileDir)` in `src/main/data/store.ts`, taken at the top of every operation in `src/main/data/surface.ts` before the instance is consulted. It answers `occupied` / `absent` / `unreachable` at a NAME — `lstat`, `stat` and `access` only — so it creates nothing, reads no byte and throws nothing (`guide §9.1`; D-13; `behaviour.md` §1/§3; `docs/L3/central-data/design.md` §2). **`absent` and `unreachable` are still the two arms it can answer over the app's own profile**: `absent` is the name removed under the live process, whose cold tier `behaviour.md` §9 declares and whose next `write` the supplied instance re-creates; `unreachable` is the name that cannot be occupied at all, answered for all five tools with the instance untouched (D-80).
- `<userData>/provident-settings.json` is **not read, not written and not retired by this module** — L1's ASM-11 half is **delivered** by `settings-carrier-retirement`, which carries the second import-once arm at its §4 (D-22, D-19; exception §5; D-13).

## 1a. The realm image — a second durable carrier at a reserved record (`D-354` §2a, `D-357`)

- **`['realm']` IS ONE `file`-TIER RECORD, AND IT HOLDS THE RENDERER STORE'S WHOLE IMAGE** — the store's own opaque text, transported verbatim and never hand-edited (`C-16`). The renderer reads it at boot and constructs with `initialImage`; every `file`-tier commit hands its image back through the save call and `saveRealmImage` writes the one record. **AN EMPTY OR ABSENT IMAGE SEEDS NOTHING** (an empty string is refused by the store's own `cfg` gate), and **there is no second writer**: the realm store writes the layout records, the profile writes only the image, and no `.tmp`, lock or sidecar stands beside the profile's one name (`D-13`, `D-80`). The address is spelled once (`REALM_IMAGE_ADDRESS`), and the two helpers are the composition's, not a tool's.

## 2. The key space

- The register's **addresses are the key space**: a path is an array of segments, and the first segment is the namespace
  the caller names. This module mints no namespace, reserves none, and interprets no segment (D-13).
- A **row** is one value standing at one address; a **branch** is composed from the rows beneath it and is stored nowhere of
  its own. `read` distinguishes the two and `delete` speaks of a row only (`interface.md` §2; D-11).
- Three spellings are refused rather than stored: a first segment beginning `mem.`, `temp.` or `secure.` (`behaviour.md` §7;
  D-13) — **and the SPELLING is not the TIER** (`D-101`): a caller now names `'file'`, `'mem'` or `'temp'` per call, `file` being
  the default for a `write` and a `delete`, and this module adds no fourth token and no second key space.
- **`<profileDir>/provident-profile.json` is the `file` tier's image and nothing else's**: a row written at `mem` is the
  instance's register, survives no restart and appears in no byte of that name, and a row written at `temp` is shadowed by a
  `mem` write and reaches it no more than the `mem` row does (`D-101`; §5's first row).
- The empty path names the register itself: readable, never writable (`interface.md` §1; D-12).

## 3. The row shape

- A row is the store's **admitted tree and nothing else**: a string with no lone surrogate, a finite number, a boolean, a
  dense array, or a plain object — with `null` and `undefined` refused as a whole value, nesting depth over `126` refused,
  and more than `1,000,000` visited nodes refused, neither ceiling having a knob (`guide §10.1, §10.3`; D-13).
- This module adds **no wrapper, envelope or marker** around a value: what a caller writes is what the store holds, and the
  crossing's deep copy is the store's (`guide §10`; D-13). **WHAT `read` COPIES BACK IS THAT VALUE INSIDE THE STORE'S OWN NODE** —
  a leaf answering `{_tier, value}`, a container its members inline beside `_tier` — so the read's compilation adds the tier and
  nothing else, and no member of the written value is dropped (D-134, D-145).
- The row's on-disk spelling is the store's own and is never produced, parsed or repaired by this module (`guide §9.1`; D-13).

## 4. Stamping — there is no `schemaVersion` here

- The store's image carries the **register**, not a document header; this module stamps no version member and reads none
  (`guide §9.1`; D-13).
- The retired projection's `schemaVersion: '1'` was that projection's, and the projection is gone from `src/main/main.ts` (which stamps no `schemaVersion` and holds no store); it has no counterpart in this
  file, and D-13 makes it no compatibility constraint (D-13).
- The format's version is the **package's** — `provident-storeroom ^1.12.0`, the **reviewed pin** (`package.json`'s `dependencies` block; `D-298`) —
  and the seam's census pins the fifteen-member instance over **fourteen** own symbols at a **BARE** construction and fifteen after one `write`
  (`src/main/storeroom.ts`'s `STOREROOM_DECLARED_SURFACE`; D-5, D-134, D-298).
- **AND `14` IS THE BARE ARM'S FIGURE, WHICH IS THE ONE THE CENSUS IS TAKEN AT — NOT EVERY CONSTRUCTION'S** (measured 2026-11-09 on the installed
  `1.12.0`): a construction armed with a batched `constraint` reads **fifteen** own symbols at the same instant, because its registration path
  installs the store's own `Symbol(provident-storeroom.kernel)` slot before `storeCreate` answers — and the app's own boot store is that shape
  (`src/main/main.ts` passes the six tab-record and four view-record declarations), so the census's figure is a statement about
  `createProfileStore()` with no batch, which is the arm `SC-1` drives.
- **THE `^1.12.0` MOVE IS `D-298`'s, AND ITS THREE TERMS ARE THE RELEASE'S AND NOT THE RESOLVER'S DISCRETION**: the `require` condition on the one
  `exports` arm, so a CommonJS host loads the SAME ESM entry through Node's own interop; a floor that rises `>=18.0.0` → `>=22.12.0` on all six
  manifests (`platform.md` §3's node floor); and **no CJS build, no `main`, no `default`** — so no dual-package hazard, and nothing this tree ships
  changes shape for it (the package's own `RELEASE-NOTES.md` §1.12.0, read and never edited — D-5).
- **THE EARLIER PIN IS THAT DATE'S READING AND NOT A CLAIM THIS PAGE STILL MAKES** (`D-46`): `^1.10.0` stood here at `D-134`'s install — the release
  whose one addition is `readTiered` — and `^1.9.3` before it at `D-109`'s, the release that made the kernel's two instants ask one own-member
  question. Both stand as the readings of their own dates, and the `13` symbols Rev 11 reports are read through this row the same way.
- **AND THE SYMBOL FIGURE HAS A LIVE WITNESS FROM THIS PASS, WHICH IT DID NOT HAVE BEFORE** (`D-298`): `S-9` READS the constant, so a census one
  symbol behind the installed bytes agreed with itself and nothing redded. `tests/integration/central-data/seam-census.test.ts`'s `SC-1` now
  enumerates a live `createProfileStore()`'s own symbols and compares the SET to the constant, so a package that adds or drops a symbol reds
  naming the symbol — the principle `U-2` and `U-9` apply to the bundle, applied to the instance.
- A change to the shape is the store's to make; the unit that makes one records it in that unit's record, and no migration
  obligation stands (`D-13`).

## 5. Atomicity, and the residue that must not appear

| Guarantee | Where it comes from |
|---|---|
| this module writes **no byte** of the profile: zero module-level file writes, so a torn write has no producer here | D-13 |
| **only a `file`-tier write or delete has a byte in that name at all** — the `mem` and `temp` registers are the instance's, so a `committed` receipt at either of them is a landing with no file behind it and no tear to own (`D-101`) | D-84, D-101 |
| a `file`-tier write either commits — the bytes then describe the state the act left — or answers `FileCommitFailed` **after** the store's own journal rollback, with the previous bytes intact | `guide §9.2, §9.4`; D-11 |
| a `delete` at the `file` tier saves its own op, so a durable deletion stays deleted across a boot | `guide §9.3`; D-12 |
| no `.tmp`, no lock, no sidecar, no second name at any point | D-13 |
| the store's writer **mechanism** — stage → fsync → rename, or otherwise — is *not declared by the package* | finding **P-2**, §9; D-5 |

- The consequence stated plainly: the module can promise no tear at its own layer because it has no write at its own layer;
  the store's own file's atomicity is the store's declared outcome (a commit or a refusal with the old bytes intact) and its
  undeclared mechanism (`guide §9.4`; D-5).

## 6. The committed change sequence, and what a restart does to it

- The store's own journal is **in memory, bounded by `journalLength`, and not readable**: no `journalEntries()`, no
  `journalLength()`, no `clearJournal()`, and `rollback` is its only consumer — which this surface does not call
  (`guide §5.4`; D-12).
- This module therefore observes rather than reads: each commit it causes hands back the store's own `op`, which is reduced to
  `{ cursor, kind, path, changedTo }`. **No value is copied into the sequence**, and nothing in it can be replayed (`D-12`).
- The window is `4096` entries — the seam's `DEFAULT_JOURNAL_LENGTH`, the same figure the profile store opens with
  (`src/main/storeroom.ts:53`; D-12). The oldest entries fall out, `floor` moves, and a request below the floor is
  `cursor-unknown` (`interface.md` §3; D-12).
- **Across a restart the sequence is empty and starts again at 1**: a cursor naming a previous process's position is
  `cursor-unknown`, and `floor`/`through` in the refusal let a caller re-anchor (`behaviour.md` §3, §6; D-12).
- The sequence **does not survive a restart, and no sidecar carries it** (D-13). If it ever must, it lives inside the one file,
  and today the store's image exposes no reader for it (`guide §5.4`; ASM-L2-3).

## 7. What this module does not touch

- `provident-security.json` — `operator-settings`' **retired seed**, never a written name since the rebuild: read **at most once per boot** — the import runs at **every construction whose record address carries nothing**, so a second boot re-reads the same bytes — its bytes left standing, and **never written by that import**, which is exactly what makes the re-read safe; nothing here reads or writes it (the `operator-settings` row of `strata/modules.json`; D-13, D-19).
- `<userData>/provident-settings.json` — neither read, written nor retired (exception §5; D-13).
- **No second store, no second `filePath`, and no construction at all**: the composition hands this surface the boot's own
  instance (`DataSurfaceOptions.store`; `src/main/main.ts:132` → `:302`), so a `data.*` operation acts through the
  **normal crossing** and one register stands over the one file. **The fallback is deleted rather than left unreachable** —
  the option is required, so a caller that has no instance cannot stand a surface, and a surface that *can* build one is a
  surface one caller away from a second store (D-79, D-80).
- No file of the renderer's: the producing process's store (`src/renderer/store.ts`) is another module's and is read, written
  and persisted nowhere by this one (D-13). **Both names this sentence leans on are gone as of 2026-11-02: D-78's purge
  stage 1 DELETED the module, and the `store-rederive` row it cites left `strata/modules.json` with it — the map reads 21 rows.**

## 8. Migrations: none standing

- This unit owes **no migration**: the store chooses its own shape, and the existing settings bytes are not a compatibility
  constraint (D-13).
- A future shape change is read through `read` and written through `write`, never by rewriting bytes by hand (`guide §9.1`; D-13).
- The C-3 rows of L1 §8's re-grain set — that row's own form, the persisted set at **exactly two named files** — move only if this new file actually reddens
  them, and **how they move is D-31's**: the marked `tests/*.test.ts` rows among them are replaced whole by the rework and never re-pointed
  (`tests/store-persist.test.ts`, `tests/store-security.test.ts` — `kind:"rework"` in `strata/marks.json`), and the unmarked legs are the ones this unit's test writer maintains (exception §5; D-15, D-31).

## 9. Package findings — recorded, upstream-owned, never patched here (D-5)

| id | Symptom | Reproduction | Suspected root cause | Proposed fix shape |
|---|---|---|---|---|
| **P-1** | a boot over bytes that are not the store's image has **no declared answer**: a foreign, unparsable image boots **cold** and its bytes stand **untouched** until the next `file`-tier save — **symptom measured at `57c5825`** — so a consumer can state the recovery arm while the package declares neither it nor a parse-failure arm; the finding **survives as a declaration gap** | place non-image bytes at the `filePath`, call `storeCreate`, then `list`/`read` (the cold tier answers, the bytes are byte-identical) and one `write` (the bytes are replaced) | the shipped guide's boot clauses declare the creation, reachability and constraint-list arms and no parse-failure arm, and the declaration carries no such status for a boot; that the boot is cold is measured, why it carries no declared arm is not | declare the boot's parse-failure arm — its status and whether the bytes are left untouched — in the native contract and in the guide's §9.1 |
| **P-2** | the writer's mechanism is undeclared, so no consumer can state that the store's own file is torn-write-free | read `guide §9.1-§9.4`: durability, rollback and residue are declared; stage → fsync → rename is not | durability is declared as an outcome ("the last successful save's bytes") rather than as a mechanism | declare the mechanism, or explicitly disclaim atomicity, beside §9.2 |
| **P-3** | `register` cannot be called on its own: the package publishes no route by which a consumer restricted to `register` alone can observe a change, so `central-data`'s declared sixth export has no call site (ASM-5; exception §1) | `store.register('h', fn)` under a handle never passed to `listen` | the listener route is declared as `listen` **+** `register`, with `unlisten` as its withdrawal, and `register` alone names no watched address | declare `register`'s arm on an unlistened handle, or declare the pair as the one counted surface it is |

- **All three stand, and the measurement moves none of them.** P-1's symptom is now measured — the boot is cold and the bytes survive until the next `file`-tier save — which is what lets `behaviour.md` §9 state the recovery arm as a behaviour; the finding is unchanged in kind, because what the package owes is the **declaration** and the tree supplies only the observed arm (D-5). P-2 is unmoved: the mechanism is undeclared whether or not the outcome holds. These are this unit's D-5 filings for its own record; the package side is filed once, upstream-owned, in `docs/L1/central-data-census-exception.md` §7, and no clause of this document patches or proxies a package behaviour (D-5). **P-3 is also why the row's called set carries no `register`**: the figure reads **`16`** since `tier-readout` added `readTiered` as the sixth called export — five tools + five routes + six called exports — and `register`, published with no route a restricted consumer could reach alone, stays OFF that set (exception §1; D-14, D-134).
