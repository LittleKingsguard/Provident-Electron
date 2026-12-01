# `AN-49` — six receipt members are declared by PROSE, not by typed lines: the typed surface the census pass owes

- **To:** `provident-storeroom` (owner) · **Version read:** 2.1.2 (lock 2.1.2)
- **From:** the `modularity` unit, `Provident-Electron` · **Filed:** 2026-11-30 · **Status:** **ANSWERED at `2.2.0`** (`D-349`; the package's `D-209`) — a MINOR that adds **eleven typed receipt members**, the shapes this document asked for, and **moves no runtime byte**; the `Listener` half remains ANSWERED BY DECLARATION (`D-208`, `2.1.2`) and was not asked for
- **Authority in this tree:** `AN-49` (`strata/records/modularity-cleanup.md`), `AN-1`/`D-348` (the behaviour the members carry), `C-2` (`docs/L1/modularity-rows.md` — the channel reads these maps), `D-5` (a package finding is recorded, never patched)

## ANSWER (2026-12-01, `2.2.0`) — the typed lines landed, and the runtime did not move

**THE CHOICE.** The owner took the request whole, as a MINOR (`D-209`): **eleven typed members** beside the ones the records carried —

| Record | Added |
|---|---|
| `WriteRecord` | `discarded`, `log`, `bodyFailures`, `returnedValues` (beside `op`, `watched`, `triggered`) |
| `DeleteRecord` | `log`, `bodyFailures`, `returnedValues` (beside its six) |
| `RollbackRecord` | `discarded`, `log`, `bodyFailures`, `returnedValues` (beside `opId`, `undoneOps`, `restoredTo`) |

**THE SHAPES ARE THE PROSE'S OWN** — `discarded` the `{ opId, addresses }[]` witness, `log` `readonly LogEntry[]`, `bodyFailures` the handle-keyed map of `{ status: 'ListenerBodyRejected', message, address }`, `returnedValues` the handle-keyed map of settled values — and **the prose clauses stand byte-for-byte, read through the dated typed-line clause** (`RCA-8(g)` annotate-beside), which is the acceptance §6 asked for.

**AND THE RUNTIME IS UNMOVED**, which is the compliance this unit checked rather than assumed: all eleven stay non-enumerable own accessors, so `Object.keys(write(...))` is still the three declared members, and **this tree's surface census (`tests/storeroom-surface.test.ts` `S-1.1`/`S-1.2`) reads the same fifteen own members and the same symbol counts at `2.2.0`**. The package's own census moved where it should: its three declared-member rows re-cut to seven / nine / seven, with the runtime `Object.getOwnPropertyNames` rows standing as the control.

**WHAT CHANGED HERE.** The pin moved to `^2.2.0` on both packages (a literal move — a `^2.x.y` caret already admitted the minor), and `S-1.3` carries the reason. **No reader changed**: `readMap` and `commitLog` still narrow structurally, and the release states that every consumer reading these members through a cast continues to compile. **Dropping the casts is a follow-up and not a debt** — it costs one narrowing each and no row of ours reds either way.

**THE ROW IS CLOSED.** `AN-49` → **ANSWERED at `2.2.0`**.

## 1. The need

A receipt's runtime members are read by every consumer of a passing act: the channel here composes its `return`, `empty`, `refused` and `threw` arms from `returnedValues` and `bodyFailures`, and it forwards `log`. **Six of those members are declared in the package's own `.d.ts` by DOCBLOCK and not by a typed line**, so a TypeScript consumer cannot read them without a cast — while the docblock's prose is exact about shape and semantics, and says in three places that a future pass owes the typed line.

**The runtime is correct and nothing is asked of it.** This request is the declaration catching up with the shipped behaviour, the same shape as `AN-2`'s answer: the package says what it does, and a consumer can then rely on it.

## 2. The surface as published at 2.1.2

| Record | Typed members | Declared only by prose |
|---|---|---|
| `WriteRecord` (`index.d.ts:731`) | `op`, `watched`, `triggered` | **`discarded`, `log`, `bodyFailures`, `returnedValues`** |
| `DeleteRecord` (`:940`) | `address`, `tiers`, `triggered`, `op`, `commit`, `discarded` | **`log`** |
| `RollbackRecord` (`:1085`) | `opId`, `undoneOps`, `restoredTo` | **`log`** |

The device is the same on all six: a non-enumerable own accessor defined at the settle, `Object.keys` of the record unchanged, and the prose clause carrying the member's name, shape and semantics. The package states the reason at each site:

> **"AND WHY IT IS A DOCBLOCK AND NOT A TYPED LINE — the same sentence `discarded` and `log` above carry, for the same reason: the census that asserts this record's declared member set at three (`tests/e2e/blind-entry-module.test.mjs`'s `WriteRecord` cell and `tests/e2e/surface.test.mjs`) is outside this pass's write scope, so a typed member would redden a green leg without moving the runtime at all. A future pass that owns the census owes it the typed line."**

**The `Listener` half is NOT part of this request.** `Listener`'s docblock already declares the position (`D-208`/`AN-1`): *"the return is outside this function type's declared contract and is carried anyway … `void` is kept because a value-returning function is assignable to it and the package, not the caller, reads the answer; the runtime datum is declared at `returnedValues` and not by widening this position."* That is a settled choice, not a gap — this unit's `AN-49` row records the same reading.

## 3. Symptom (measured on `2.1.2`)

- `Object.getOwnPropertyNames(write(['a'], 'file', 1))` reads **seven** names; the declared member set is **three**. The difference is the four prose-only members, invisible to a compiler.
- A TypeScript file reading `record.returnedValues` — the natural read this host's channel makes — **does not compile**: the member does not exist on the type.
- Every consumer therefore narrows by hand: this tree's `readMap` (`src/main/module-channel/writer.ts`) takes the receipt as `unknown` and reads `returnedValues`/`bodyFailures` through `Record<string, unknown>` casts, and `commitLog` (`src/main/storeroom.ts`) does the same for `log`. **A cast is not evidence, and each one is a place the declaration could silently drift from the runtime.**

## 4. Reproduction, as it stands

1. In any TS project with `provident-storeroom` installed: `import type { WriteRecord } from 'provident-storeroom'`.
2. `declare const r: WriteRecord; r.returnedValues` → **`TS2339: Property 'returnedValues' does not exist on type 'WriteRecord'`**, though the property is there at run time on every receipt and its prose declares its exact shape.
3. The same for `r.bodyFailures`, `r.discarded`, `r.log`; and for the other two records' `log`.

## 5. Suspected cause

The typed line was deferred to protect a green leg: the census rows that pin the member set at three (`tests/e2e/blind-entry-module.test.mjs`'s `WriteRecord` cell, `tests/e2e/surface.test.mjs`) live outside the pass that added the members, so a typed line would have reddened a battery no pass could edit. The deferral is **explicit and honest** — it says a future pass owes the line — which is why this request asks for the pass, not for a design decision.

## 6. The requested surface

**Add the six typed `readonly` members**, each with the shape its own prose already gives, and **move the census rows in the same landing** so the member set the tests pin is the member set the declaration carries:

| Record | Member | Declared shape (from the prose) |
|---|---|---|
| `WriteRecord` | `discarded` | `readonly { opId: string | null; addresses: readonly Address[] }[]` |
| `WriteRecord` | `log` | `readonly LogEntry[]` |
| `WriteRecord` | `bodyFailures` | the handle-keyed map the prose names: one entry per rejecting body, `{ status: 'ListenerBodyRejected'; message: string; address: Address }` |
| `WriteRecord` | `returnedValues` | the handle-keyed settled-value map: one entry per handle whose body returned a value, the entry being that value |
| `DeleteRecord` | `log` | `readonly LogEntry[]` |
| `RollbackRecord` | `log` | `readonly LogEntry[]` |

**Acceptance:** the census rows move with the typed lines in one edit; **no runtime byte moves** (the members stay non-enumerable own accessors, so `Object.keys` and every deep-equality over a receipt are unmoved); the existing prose clauses stand **by reference** (`RCA-8(g)` annotate-beside) rather than being deleted, so the reason the deferral existed stays readable; and a consumer's `record.returnedValues` compiles without a cast.

**An alternative that would also close it, and is NOT preferred:** declare the four accessors as members of an intersection type or a `type` alias the record `extends`, if the census's own rules make a widened `interface` unwelcome. Any shape is acceptable that puts the names in the compiler and keeps the runtime untouched.

## 7. What this tree does, and what it will do on receipt

**Does.** Every reader is structural and casts: `readMap` (`src/main/module-channel/writer.ts`) narrows the receipt to `Record<string, unknown>` and reads `returnedValues`/`bodyFailures` by handle; `commitLog` (`src/main/storeroom.ts`) is the one declared reader of `log`. No behaviour depends on the declaration, so nothing here waits — and **no reader of this tree is changed by the answer's arrival**.

**On receipt.** The casts can be dropped in a follow-up (a one-line narrowing each, no row of ours red), and the seam's declared surface names the members instead of narrowing around them. `C-2`'s arms and `M-11`'s six entries are unmoved either way.

**What this tree will NOT do.** It will not declare a second copy of the receipt shape to work around the missing lines (`D-5`, `D-340`), and it will not patch the package.

## 8. `D-5`'s four fields, in one table

| Field | This request |
|---|---|
| **Symptom** | six receipt members are declared by prose and not by typed lines, so a TS consumer cannot read `returnedValues`, `bodyFailures`, `discarded` or `log` without a cast, while the runtime carries all six on every receipt |
| **Reproduction** | §4: `r.returnedValues` on a `WriteRecord` answers `TS2339`; `Object.getOwnPropertyNames` reads seven against a declared three |
| **Suspected cause** | the census that pins each record's member set at three lives outside the adding pass's write scope, so the typed line was deferred and the deferral says a future pass owes it |
| **Proposed fix shape** | §6: add the six `readonly` members with the shapes their prose gives, move the census rows in the same landing, keep the prose by reference, and move no runtime byte |
