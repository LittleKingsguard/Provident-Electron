# `AN-1` — a synchronous main half's return is carried only when a sibling suspends: the all-synchronous arm installs no `returnedValues`

- **To:** `provident-storeroom` (owner) · **Version read:** 2.1.1 (lock 2.1.1)
- **From:** the `modularity` unit, `Provident-Electron` · **Filed:** 2026-11-30 · **Status:** **ANSWERED at `2.1.2`** (`D-348`) — **`(i)` PUBLISH THE SYNC VALUE**, landed as the Node arm's `settledAnswerSync`/`syncSettle` with no `Promise` built; the package's own docblocks name `D-208` / `AN-1`
- **Authority in this tree:** `AN-1` (`strata/records/modularity-cleanup.md`), `C-2` (`docs/L1/modularity-rows.md` — the channel's five-arm envelope read off the receipt), `D-310` (the receipt's datum adopted), `D-311` (the channel is the writer, so the receipt is its own), `D-5` (a package finding is recorded, never patched)

## ANSWER (2026-11-30, `2.1.2`) — `(i)` PUBLISH THE SYNC VALUE, WITH NO PROMISE BUILT

**THE CHOICE.** The owner took **`(i)`**, and it is the shape §6 asked for, constraint included. `deliver` now hands the all-synchronous set to `syncSettle(invoked)`, which marks each non-thenable return `{status: 'fulfilled', value: returned}` in a local index loop — **no `Promise`, no `await`, no thenable, no scheduler** — and `settledAnswerSync` installs the same two data through the one `installSettled` the awaited arm uses. `returnedValues` therefore carries a synchronous body's value, and `failures` stays the frozen empty constant on that arm (a synchronous throw leaves `deliver` as a throw, so no rejection can be observed there).

**THE THREE MEASUREMENTS NOW AGREE.** Re-run at `2.1.2`: one synchronous listener answers `{h-sync: {direct:true}}`; one async listener answers its own handle; and the two in one set answer both. The datum is **body-scoped at last**, and the request's §3 table becomes one rule.

**THE PACKAGE'S OWN RECORD SAYS SO.** `returnedValues`' docblock gains the clause *"the all-synchronous arm carries its values from 2026-11-30 — `D-208` / `AN-1`"*, and reads the sentence this request §5 quoted (*"the same fact whether no settle ran at all or a settle found none"*) **through** it: the empty constant means *no body returned a value* and no longer means *no body suspended*. The owner's row is `D-208`.

**THE ONE RESIDUAL, NAMED AND NOT OWED.** `Listener` is still declared `(address: Address) => void`: a body's return value remains outside the **declared** type while the runtime carries it. That is the same device `returnedValues` itself already had (a docblock rather than a typed member, because the member census lives outside the owner's write scope), and the docblock now says so at its own site. **It is a type-surface debt, not a behaviour gap**, and no row of this tree reads the type to decide what crosses.

**WHAT CHANGED HERE.** The channel needed no code change: `readMap` already reads the map uniformly, so a main half's direct return now arrives as the `return` arm's data. `M-11` gained its SIXTH arm — a synchronous main half — and `ret`'s thenable became one spelling of two; `C-2`'s cell says both; `empty` is now the `undefined`-returner's silence exactly. The pins moved to `^2.1.2` on both packages, per the coupling rule.

**THE ROW IS CLOSED.** `AN-1` → **ANSWERED at `2.1.2`**; the sweep condition fired (*"the channel's `return` arm may accept the sync form, and the row's thenable becomes one arm of two"*) and was taken in the same landing.

## 1. The need

A host's channel composes one message per write turn, and each entry's outcome is read off the receipt: `return` for a handle whose body returned a value, `empty` for the undefined-returner's declared silence. **That distinction is the design's, and it is the receipt's to carry** — `D-149` item 2, the package's own ruling, is *"answer gains a datum keyed by handle, one entry per listener that RETURNED A VALUE"*.

**The gap is on the all-synchronous arm.** When no body in the delivered set suspends, no settle runs, and the datum answers the frozen empty map — so a body that **did** return a value is indistinguishable from one that returned nothing.

## 2. The surface as published at 2.1.1

| Site | What it does |
|---|---|
| `src/entry/delivery.mjs:318-322` (`deliver`) | invokes every binding and appends `{handle, address, returned}` — **the synchronous return IS collected** |
| `src/entry/delivery.mjs:337-350` (`settle`) | asks whether ANY `returned` is a thenable (`typeof answered.then === 'function'`); **if none is, it answers `null` and no settle is built** (`PIN-6`) |
| `src/entry/delivery.mjs:412-508` (`bodyFailures`, `returnedValues`) | only on the settle path: ONE `Promise.allSettled` over every invoked return, then a handle-keyed map of the fulfilled, non-`undefined` values |
| `index.d.ts:866-897` (`returnedValues`' docblock) | *"one entry per handle whose body RETURNED A VALUE"* … *"the same fact whether no settle ran at all or a settle found none"* |
| `index.d.ts:661` (`Listener`) | `(address: Address) => void` — a body's return value is outside the **declared** type and is collected anyway |

## 3. Symptom (measured on `2.1.1`)

A bare store, two listeners on one address, one write each:

| Delivered set | `returnedValues` |
|---|---|
| one **synchronous** returner | `{}` |
| one **async** returner | `{h-async: {async:true}}` |
| **sync and async in the same set** | `{h-sync: {direct:true}, h-async: {async:true}}` |

**So the datum is not body-scoped — it is SET-scoped.** The same synchronous body, on the same write, answers `return` or `empty` depending on whether an unrelated sibling suspended. The row's shorthand ("the channel's `return` arm is async-only") understates this: the gate is at the set, not at the body.

## 4. Reproduction, as it stands

1. `storeCreate({filePath, journalLength, listeners: [], constraints: []})`.
2. `listen('h', [['an1']])`; `register('h', () => ({direct: true}))`.
3. `write(['an1'], 'file', 1)` → `record.returnedValues` is `{}`, on every arm of the record.
4. Add a second listener whose body is `async () => ({async: true})` and write again → `returnedValues` now names BOTH handles, the synchronous one included.

## 5. Suspected cause

The settle was built as the **suspension point**, and its two `null` arms were read as "nothing to wait for" — which is true — and therefore as "nothing to report", which does not follow. `settle` returns `null`, `settledAnswer` installs nothing, and the empty constant stands. The docblock then states a per-body rule on a datum whose installation is per-set, and its own second sentence ("the same fact whether no settle ran at all or a settle found none") declares the conflation rather than resolving it. A synchronous return being outside `Listener`'s declared type is the third leg: nothing in the type says a body may answer a value, while the runtime collects one.

## 6. The two resolutions

**`(i)` PUBLISH THE SYNC VALUE — the fix shape this unit's row names.** On the all-synchronous arm, compose `returnedValues` from `invoked[i].returned` directly (skipping `undefined`), with `bodyFailures` staying the frozen empty map — no rejection can be observed on that arm, because a synchronous throw pre-empts the act and never reaches the loop. **The constraint is that `PIN-6`'s no-suspension property is preserved**: the datum is installed by a branch, never by an `await`, and no `Promise` is built. Acceptance: the three measurements of §3 answer the same map in all three rows; the docblock's two sentences become true together; `Listener`'s declared type either widens to `=> unknown` or the return is declared as the runtime's own datum surface.

**`(ii)` DECLARE THE GATE.** Narrow the docblock and the type to *"one entry per handle whose body returned a THENABLE that settled to a value; a synchronous return is outside the contract"*, and say that the all-synchronous arm's `{}` means *"no body suspended"* rather than *"no body returned"*. Acceptance: the docblock states one rule, the type agrees, and `D-149` item 2's *"one entry per listener that RETURNED A VALUE"* is superseded by name rather than quietly contradicted.

**This unit's preference is `(i)`**, because `D-149` item 2's wording is the ruling and the design's `C-2` adopted it (*"`return` with `data` read from the receipt's `returnedValues` — one entry per handle whose body RETURNED A VALUE"*), and because `(ii)` makes a module's main half depend on a sibling's timing. It is the owner's call.

## 7. What this tree does, and what it will do on receipt

**Does.** The channel reads the receipt as shipped (`src/main/module-channel/writer.ts`'s `readMap`): a handle in `returnedValues` is `return` (or `refused: 'not-transport-safe'`), an absent handle is `empty` — a named arm and a value, never a throw. The app's own witnesses are thenables (`M-11`'s five arms, `CH-1`/`CH-2`), so the published spelling is the one this tree drives. **The design's `C-2` cell currently carries the docblock's unqualified sentence**, and `AN-1` is the row that keeps that visible.

**On receipt.** If `(i)` lands, the channel's `return` arm accepts the synchronous form with **no app code change** — `readMap` reads both maps uniformly — and the row's thenable becomes one arm of two, with a sixth witness row for a sync-returning main half. If `(ii)` lands, `C-2`'s cell is re-grained to the declared gate and no code moves. Either way no row of this tree waits, and neither package is modified (`D-5`).

## 8. `D-5`'s four fields, in one table

| Field | This request |
|---|---|
| **Symptom** | on an all-synchronous delivered set the receipt's `returnedValues` is `{}`, so a body that returned a value is indistinguishable from an `undefined`-returner; with one thenable sibling the same body's value is carried — the datum is set-scoped, not body-scoped |
| **Reproduction** | §4: one sync listener → `{}`; one async listener → `{h-async: …}`; both in one set → `{h-sync: …, h-async: …}` |
| **Suspected cause** | `settle` answers `null` on the all-synchronous arm (correctly, for suspension) and `settledAnswer` therefore installs nothing; the docblock states a per-body rule over a per-set installation, and `Listener`'s declared type admits no return value |
| **Proposed fix shape** | §6: `(i)` install the map on the all-synchronous arm without building a promise, or `(ii)` declare the thenable gate and supersede `D-149` item 2 by name |
