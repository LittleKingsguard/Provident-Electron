# L2 — `module-system` (families): one declared record family, and the host owns the repair

- **Layer:** L2 · **Module:** `module-system` · **Unit:** `modularity` · **Branch:** `main` · **Rev:** 2 — **THE DURABILITY MEMBER LANDS AND THE AGENT'S WRITE IS REFUSED BY RULING** (`D-422`/`D-423`): a family may declare `durable`, placed at `file` only where the register is, and skipped-and-named otherwise; `provident.data.read` answers a module family while `write`/`delete` answer `read-only`. **THE CAPABILITY LANDS** (`C-19`, `D-405`): the downstream's `D-3` BLOCKER (*"a module still cannot express display, documents, links or templates as a record family"*) answered on the `C-17` pattern — declaration as allow-list, host owns the substrate, inverse at deactivate
- **Ceiling:** 150 lines (class max); replaced, never appended (D-1, D-2) · **Citations:** a site and never an offset (D-41)
- **Write scope:** `docs/L2/module-system/` and `tests/integration/module-system/` (brief §3); `src/**` is read-only at this layer and neither package is ever modified (D-3, D-5)
- **Status:** LANDED — the declaration, the admission (both halves), the host's repair, the two instants, the durability member and the battery are on the tree; **the agent READS a family and may not write it** (`D-422`), and the declaration chooses durability (`D-423`).

## 1. The intent, and the one rule it fixes

**A MODULE THAT CANNOT DECLARE A RECORD FAMILY CANNOT OWN ANY DATA OF ITS OWN** (`D-3`): the realm's five roots are the foundation's, `capabilities.families` did not exist, and a module could write only where someone else had already declared a family. So a document store, a link list or a display record had no home a module could name.

- **The module names a ROOT and its INITIAL RECORD; the host mints it.** `capabilities.families[]` is the allow-list, exactly as `services[]` and `storage[]` are: the address a module writes under at run time is one the operator reviewed in the manifest.
- **The module never ships a repair.** The store's repair is a function and a function is not manifest data (`AN-36`), so **the host authors ONE repair** — *"the declared record stands when the root holds none"* — and a module cannot substitute a body of its own. That is the difference between this door and the foundation's family-specific repairs.
- **Every use has an inverse.** The pair is installed per declaration and removed at deactivate; the module's bytes stay, because a family is data the module owns.

## 2. The declaration — `capabilities.families[]`

| Member | Type | What admission does with it |
|---|---|---|
| `root` | `string` | lowercase, no `.` or `:` (the module's own namespace); **not one of the foundation's five** (`panes`/`zones`/`theme`/`drag`/`tabs`); **one author per address across the set** |
| `record` | record, optional | the initial value the host's repair mints; absent is `{}`; **a non-object is refused** (a family is a record) |

- **THE FIVE ADMISSION REFUSALS ARE VALUES NAMING THEIR SUBJECT** (`D-105`): `family-malformed` for no root, a bad root, a foundation root (`root:foundation`), a duplicate (`root:duplicate`) and a non-record initial value (`root:record`).
- **AND THE CROSS-MODULE HALF IS THE INSTALL GATE'S** (`index.ts`): admission sees one manifest and a collision is a fact about a SET, so the second claimant of a standing root is refused `family-malformed: root:taken` before the resolver sees it (`C-5`'s one author per address).
- **THE TABLE IS THE DECLARATION'S, NOT THE CALL'S**: a root the manifest does not carry is never minted, and a module writes under a root only because it declared it.

## 3. The mint — a host constraint at the family's root

- **ONE PAIR PER DECLARED FAMILY**: `{address: [root], id: 'family-<module>-<root>'}`. The id names the module and the root, so two modules cannot collide and one module cannot add one family twice.
- **THE REPAIR JUDGES ONLY THE ROOT**: a value at the root that is not a plain object is absence; the repair writes the DECLARED record through the context's own `write` route (the registration instant's three positions, `D-73`), answering the store's credited shape. **A WRITE BENEATH THE ROOT IS THE MODULE'S OWN SHAPE AND IS NEVER JUDGED** — a generic host repair has no opinion about a module's members.
- **THE TIER IS `mem`**, and it is measured: a `file` child under a `mem` register is refused by the store (*"'…' outranks its parent anchor's tier"*), and the realm's register is `file` only when its `saveCall` is supplied — so `file` would refuse construction on a realm with no save bridge. The family stands beside `zones`, the realm's other `mem` family, in the image the store saves as a whole.
- **BOTH INSTANTS, ONE CALL**: the boot's declarations and every later frame go through the same `standFamilies` — install the pair a module declared and remove the pair of one whose module left. A re-sent census with the same families costs no store call.

## 4. Where the family lives, and what is not in this slice

- **THE REALM STORE** (`src/renderer/renderer.ts`), because that is the store a module's client half writes (`ctx.store`), and the census rows that carry `capabilities.families` are the renderer's. The renderer derives the set from the shape's LOADED rows (`familyDeclarationsOf`) and stands the pairs over its store.
- **THE AGENT READS IT AND MAY NOT WRITE IT** (`D-422`): `provident.data.*` reads and writes the roots `realm-data.ts` declares (`declaredRoots`/`writableRoots`); a read at a module family's root crosses no family ownership and answers the family, while `write`/`delete` answer `read-only` and the realm's `writableRoots` keeps its fixed five. The module owns its family; the agent's view of it is a separate widening with its own review, and this page says so rather than implying it.
- **THE DECLARATION CHOOSES DURABILITY** (`D-423`): `durable: true` asks for a `file` family, lawful only where the register is `file`; a host that cannot place it SKIPS the family and names the skip rather than minting a `mem` one under a durable declaration. Absent is `mem`, the realm's default beside `zones`.
- **NOT A CLIENT DOOR.** The family is written through `ctx.store`; no new ctx member, no new IPC route.

## 5. The battery — `tests/integration/module-system/families.test.ts`

- **`FM-1`** a declared family is minted by the host in a REAL store, and the module writes and reads under it.
- **`FM-2`** an absent `record` mints `{}`, and a re-registration finds the family standing and mints nothing.
- **`FM-3`** the repair's three positions: an absent root mints, a standing record is left alone, and a LEAF write is never repaired.
- **`FM-4`** the derivation is the LOADED set's, in row order, skipping a foundation root; an absent shape is `[]`.
- **`FM-5`** admission's five refusals, each by name, and a sound declaration admitted.
- **`FM-6`** one author per root: a second module naming a standing root is refused by the install gate and does not activate.
- **`FM-7`** the inverse removes the pair and keeps the bytes; a deleted family is not re-minted by a pair that no longer stands.

## 6. Assumptions, each with the alternative it rejected

- **`ASM-MS-F1` — a family is a record root the host mints, and the declaration is `{root, record?}`.** Rejected: a module-supplied repair (a function cannot cross — `AN-36`), and a declaration carrying a path or a tier (each a second authority beside the store's own).
- **`ASM-MS-F2` — one generic repair, judging the root and nothing below it.** Rejected: per-member validation, which would make the host the author of a shape the module owns.
- **`ASM-MS-F3` — the DEFAULT root is `mem`, beside `zones`, and `durable: true` is the declared exception.** Rejected: `file` under a possibly-`mem` register, measured to refuse the construction.
- **`ASM-MS-F4` — the agent READS a module root and does not WRITE it** (`D-422`). Rejected: widening `writableRoots`, which would let the agent compose a module's data through `data.*` instead of the module's own tools and events.e read/write policy.

```boundary-declared
{"unit":"modularity","layer":"L2","module":"module-system","writes":[{"path":"docs/L2/module-system/families.md","d":"D-429","why":"the agent read and the durability member are landed; the stale deferrals corrected"}]}
```
