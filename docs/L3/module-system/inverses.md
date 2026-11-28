# L3 — `module-system`: the inverses — one handle per registration, one release per handle, and the throw as a value

- **Layer:** L3 · **Module:** `module-system` · **Unit:** `modularity` (`U6`'s `S-23`) · **Branch:** `main` · **Rev:** 2 — **LANDED, AND THE VERB IS PINNED** (`CH-44`): the table, the release and the injected verbs stand, and the listener's withdrawal is **`unlisten`** — the `listen` pair's own inverse — rather than `removeListener`, because that is `register`'s pair and it THROWS on a non-removal; the throw is still contained for the constraint arm and for any future store that refuses. Rev 1 was **NEW, AND IT IS THE SPLIT `D-1` ASKS FOR AT THE CEILING**: `design.md` stands at **148/150** and `signatures.md` at **149/150**, so `S-23`'s cells are stated HERE and neither page is appended to (`D-1`, `D-2`, `AN-15`)
- **Inputs:** `docs/L1/modularity.md` §3 `S-23`, §4 `C-3`/`C-5`, §5 `C4` (ii), §6 `M-23`; `node_modules/provident-storeroom/index.d.ts` (`listen(handle, addresses)`, `unlisten(handle)`, `addConstraint(pair, constraint)`, `removeListener(handle)` *throws* on a non-removal at `:1326`, `removeConstraint(pair)`); `src/main/tabs-record/index.ts`; `src/main/modules/` 
- **Write scope:** `docs/L3/module-system/` (brief §3); `src/**` read-only at this layer (`D-3`) · **Status:** LANDED (`CH-44`) — `createInverseTable`, `holdInverse`, `releaseAll` and `verbsOf` stand in `src/main/modules/inverses.ts`, and `M-23`'s four arms are green

## 1. The subject, and the sentence that bounds it

- **EVERY REGISTRATION THE CTX HANDS OUT ANSWERS A HANDLE, AND THE FOUNDATION HOLDS ITS INVERSE** (`S-23`; `C4` (ii)): the store already mints both — `listen(handle, addresses)` and `addConstraint(pair, constraint)` each answer an identity — so this step adds **no verb and no second authority** (§5). What it adds is the **inverse table**: who holds which handle, and which call releases it.
- **A SUBSCRIBER FIRST AND A HANDLE ONLY WHERE THE MODULE OWNS THE ADDRESS** (`C-3`, §4 `C-5`): at a crossing's own address a module's listener is a **subscription** — it adds no registration and no inverse, and the crossing's fan-out is its only destination. A handle exists **only** where the module owns the address, which is what makes the inverse table's contents lawful rather than a list of everything.
- **AT `C-3`'S GRAIN ONE LISTENER IS ONE HANDLE**: a listener's `main` and `client` halves are **ONE entry with ONE inverse** (`D-307`) — so a module that contributed both halves releases once, and a table with two rows for one handle would release the same registration twice.

## 2. Structure — the table, the release, and the containment

| Name | Site | Kind | What it is |
|---|---|---|---|
| `RegistrationInverse` | `src/main/modules/inverses.ts` | NEW · exported interface | `{ readonly handle: string; readonly kind: 'listener' \| 'constraint'; readonly subject: string }` — **the handle the authority minted and the verb that releases it** (`unlisten`/`removeListener` for a listener, `removeConstraint` for a pair). The `subject` is the address or the pair, joined, for a refusal's message |
| `holdInverse` | same | NEW · exported function | `(table, module, inverse)` — appends one row; a repeated handle is **not** appended twice (`D-129`'s one authority, one row) |
| `releaseAll` | same | NEW · exported function | `(table, module, verbs) → readonly ReleaseAnswer[]` — for each row, calls the verb **once**, **never throws**, and answers `{handle, status: 'released' \| 'refused', reason}`. **`removeListener` THROWS ON EVERY ARM THAT IS NOT A REAL REMOVAL** (`index.d.ts:1326`), so the throw is **CONTAINED AS A VALUE** (`D-105`) |
| `verbsOf` | same | NEW · exported function | `(store) → { listener(handle), constraint(pair) }` — the store's OWN verbs, narrowed to the two this table calls. **THE LISTENER'S IS `unlisten`**: it is the `listen(handle, addresses)` pair's inverse, while `removeListener` belongs to `register` and throws on a non-removal — the throw is contained anyway, so a future store that refuses still answers a value |

- **THE TABLE IS PER MODULE AND THE RELEASE IS PER MODULE** (`C-5`): deactivating one module releases that module's handles and no other's — the property that makes `S-24`'s classification-to-activation move a local operation rather than a global sweep.
- **A DOUBLE RELEASE IS A VALUE AND NOT A THROW**: `releaseAll` on an already-released module answers `refused` for each row with the authority's own reason, and **the second call changes nothing** — the arm a deactivation that runs twice (or after a partial teardown) reaches, and the one `S-23`'s cell names in its own words.
- **THE ENTRY IS REMOVED WHILE IT IS RELEASED, NOT AFTER**: a verb that throws must not leave a row the next release would call again, so the row is taken out first and the answer carries whether it landed.

## 3. What does not move

- **THE STORE'S FOURTEEN-MEMBER SURFACE** (`index.d.ts:73-74`, the `12 → 14` figure): this step calls `listen`/`unlisten`/`addConstraint`/`removeListener`/`removeConstraint` and adds no member.
- **THE CROSSING'S FAN-OUT** (`C-3`, `D-307`): a subscriber's delivery is the crossing's and its withdrawal is the local `unlisten`-shaped removal the client already returns; the table records it, it does not replace it.
- **`S-22`'S CLASSIFICATION AND `S-24`'S CONSUMER**: this page is the **observer** both need — a provision move is observable only if its registration answered a handle its holder can release.

## 4. The battery — `M-23`

- **`M-23` IS FILED AND GREEN** (`CH-44`) in `tests/integration/module-system/inverses.test.ts`: four unmarked arms over an injected verb pair — no store, no registry, no process. **ITS GRAIN IS INTEGRATION** by `D-324`: the table and the release are pure over an injected verb pair, so a row drives a fake store and no process.
- **ARM (i) — ONE HANDLE, ONE ROW, ONE RELEASE**: two registrations for one module and one for another; `releaseAll` answers the first module's two and calls the verbs once each, and the second module's row is untouched — **a repeated handle is one row**.
- **ARM (ii) — THE THROW IS A VALUE**: a verb that throws (the authority's `removeListener` arm) answers `refused` with the sentence, the OTHER rows still release, and the call does not throw — the containment `D-105` requires.
- **ARM (iii) — A DOUBLE RELEASE CHANGES NOTHING**: the second `releaseAll` for the same module answers no rows (the table is empty for it) and calls no verb; a partial teardown's leftover is the same class.
- **ARM (iv) — THE SUBSCRIBER IS NOT IN THE TABLE UNLESS IT OWNS**: a crossing subscription's row is held only where the module owns the address; a subscription at a foundation root is not recorded, which is `C-3`'s distinction read at the table.
- **WHAT NO ROW HERE CAN SEE**: the store's own effects (a released listener stops firing) — that is `S-24`'s and the live legs'. A green here is the table's, never the store's (brief §6, `D-27`).

## 5. Assumptions, each with the alternative it rejected

- **`ASM-IN-1` — the inverse is a row `{handle, kind, subject}` and the release is one call per row.** Rejected: a closure per registration (a second authority holding the verb, and a row cannot say which call it made); releasing by module name alone (the table would have to search the store's internals).
- **`ASM-IN-2` — a repeated handle is one row.** Rejected: append-always (a double release would call the verb twice, and the authority's throw would be the *second* call's).
- **`ASM-IN-3` — the release removes the row first and contains the throw as a value.** Rejected: catch-and-continue with the row left (the next release calls it again); a throw (a deactivation that runs twice would red the boot, `D-74`'s class).
- **`ASM-IN-4` — the verbs are injected, not reached.** Rejected: importing the store instance inside the module (a hidden global, and a row that cannot vary the store).

## 6. Debts this page does not discharge

- **`docs/L2/module-system/interface.md` rev is OWED**: its `capabilities`/listener section must name the inverse table beside the registration verbs.
- **`S-19`'S OWED CALL SITE IS UNBLOCKED BY THIS PAGE AND NOT WRITTEN HERE**: a template's own constraint is now registrable through `verbsOf`'s `addConstraint` — the call site is `store-tabs-record`'s landing, and this page supplies the verb.
- **`S-24`'S ACTIVATE/DEACTIVATE IS THIS PAGE'S CONSUMER**: `M-23` measures the table and the release; the published set's movement after a release is `M-24`'s.
- **`M-23`'s file is the landing act's.**

```boundary-declared
{"unit":"modularity","layer":"L3","module":"module-system","writes":[{"path":"docs/L3/module-system/inverses.md","d":"D-306","why":"this page, rev 2 \u2014 `S-23` LANDED: the verb pinned to `unlisten` (the `listen` pair's inverse, `removeListener` belonging to `register`), the four arms green, and the store's two verbs taken STRUCTURALLY so this file is no fourth import site (`central-data`'s `S-9` census counts three)"},{"path":"src/main/modules/inverses.ts","d":"D-306","why":"NEW \u2014 `RegistrationInverse`, `ReleaseAnswer`, `InverseVerbs`, the per-module table, `holdInverse` (one row per handle), `releaseAll` (take the row out, call once, contain the throw as a value) and `verbsOf` (the store's own two, no new verb)","by":"L4"},{"path":"tests/integration/module-system/inverses.test.ts","d":"D-306","why":"`M-23` FILED and green: one handle/one row/one release per module, the throw as a value with the other rows still releasing, the double release changing nothing, and the owned-only table","by":"L4"}]}
```
