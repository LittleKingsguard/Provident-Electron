# L3 — `module-system` (tabs): the pure door, the live ownership check, and the record behind it

- **Layer:** L3 · **Module:** `module-system` · **Unit:** `modularity` · **Branch:** `main` · **Rev:** 2 — **`focus` JOINS THE DOOR** (`UR-02`, `D-441`): find-or-open the caller's own row, commit `active:true` with a fresh `lastActiveAt`, and let the record's `exactly-one-active` repair deactivate the standing row; `open` stays the background act. **Rev 1 — the structure `C-22` orders** (`D-409`; the design is `docs/L2/module-system/tabs-door.md` rev 1)
- **Inputs:** `docs/L1/modularity-rows.md` §4 `C-22`, `docs/L2/module-system/tabs-door.md` §1–§5, `src/main/tabs-record/index.ts`'s `TabsRecord` (read by site, never imported — its graph reaches `node:fs`), and `src/renderer/realm-tabs.ts`
- **Write scope:** `docs/L3/module-system/` (brief §3); `src/**` read-only at this layer (D-3) · **Status:** LANDED — the pure door, the renderer's ownership reading, the ctx member and the battery are on the tree.

## 1. The shape

- **`src/renderer/tabs-door.ts`** — the pure door: `createTabsDoor(module, record, ownerOf)`. `record` is a STRUCTURAL type (`TabsDoorRecord`: `read`/`commit`/`remove`) and is never imported from `src/main/tabs-record/` — its import graph reaches `node:fs` through the activation it compiles, and this file is on the renderer's bundle (the storage door's measured lesson, `D-403`). `ownerOf` is a function, read at every call.
- **The answer shape**: `list` answers the record's reading member for member (`order`, `landing`, `rows`); `open`/`close` answer the record's own `committed`/`refused` plus the id, or a `Refusal` by name.
- **`src/renderer/renderer.ts`** supplies `ownerOf` from `getModuleClient().shape()` — the LOADED rows and their `capabilities.templates` — and hands `createTabsDoor` the realm record (`realmTabsRecord.record`). The router passes the door as the ctx's eighth member.
- **`src/renderer/extensions.ts`** carries `tabsFor` and the ABSENT door (`unavailableTabs`): a fixture realm refuses every verb `tabs-unavailable`, so the member is never inert.

## 2. The policy, in three refusals

- `tabs-foreign` — the key belongs to a loaded module that is not the caller.
- `tabs-unknown` — no loaded module declares a template under the key.
- `tabs-unavailable` — the realm holds no record (or the record answered a refusal to `list`).

**AND NO FOURTH**: reordering and activation are not members, so there is no refusal for a verb the door does not have (`D-174`: a value nothing reads is debt).

## 3. The battery

`TB-1`–`TB-5` (`tests/integration/module-system/tabs-door.test.ts`) drive the REAL `createRealmTabsPlan` over a REAL `provident-storeroom` instance — constructed with `saveCall`, because the record's creation constraints write at the `file` tier and a `mem` register refuses them at registration (measured: the first fixture). The ownership map is a test map, so the rows measure the POLICY and the record, not the census.

**NOT DRIVEN HERE**: the renderer's live `ownerOf` (read off the source and the derivation, as the other instants are), and the stage paint's re-read after `focus` (the app's own, the tabs client).

## 4. Assumptions, each with the alternative it rejected

- **`ASM-MS-T4` — the record is a structural type, not an import.** Rejected: importing `TabsRecord`, which drags the main record's `node:fs` graph into the renderer bundle.
- **`ASM-MS-T5` — the ownership reading is an argument read at every call.** Rejected: a map captured at door construction, which a post-boot template would leave stale.
- **`ASM-MS-T6` — the opened row is `active: false`.** Rejected: `active: true`, which would need the door to choose the deactivated sibling and put it on the record's `exactly-one-active` repair.

```boundary-declared
{"unit":"modularity","layer":"L3","module":"module-system","writes":[{"path":"docs/L3/module-system/tabs-door.md","d":"D-441","why":"rev 2: focus joins the door; the record repair"}]}
```
