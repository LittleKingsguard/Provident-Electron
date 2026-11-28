# L3 — `module-system`: activation by classification — the move, the two lists, and the port that performs them

- **Layer:** L3 · **Module:** `module-system` · **Unit:** `modularity` (`U6`'s `S-24`) · **Branch:** `main` · **Rev:** 2 — **LANDED, AND THE NAME MOVED ONCE** (`CH-45`, `PR-11`): the turn stands in **`src/main/modules/moves.ts`**, because `activation.ts` is the EXECUTOR'S — the module that mints the `ActiveRecord`s and runs `withdraw` — and this pass's first write aimed at that path and overwrote a tracked file before the tree was looked at; restored from HEAD, and the free name taken. Rev 1 was **NEW, AND IT IS THE SPLIT `D-1` ASKS FOR AT THE CEILING**: `design.md` stands at **148/150** and `signatures.md` at **149/150**, so `S-24`'s cells are stated HERE and neither page is appended to (`D-1`, `D-2`, `AN-15`)
- **Inputs:** `docs/L1/modularity.md` §3 `S-24`, §4 `C-4`/`C-13`, §6 `M-24`; `docs/L3/module-system/coeffects.md` rev 2 (`classifyCoeffects`, `dependentsOf`, `activationOf`); `docs/L3/module-system/inverses.md` rev 2 (`releaseAll`, `verbsOf`); `src/main/modules/index.ts` (`install`/`deactivate`/`activations`/`invoke` — **there is no `activate`**, §2)
- **Write scope:** `docs/L3/module-system/` (brief §3); `src/**` read-only at this layer (`D-3`) · **Status:** LANDED (`CH-45`) — `resolveMove` and `applyMove` stand in `src/main/modules/moves.ts` and `M-24`'s four arms are green; **the move's SOURCES are owed** (§3) and no row claims a live move reached the executor

## 1. The subject, and the two steps it consumes

- **THE CLASSIFICATION DRIVES ACTIVATION** (`S-24`; `S-22`, `S-23`): a **move** — a provision or a withdrawal — is named as `{kind, subject}`; `dependentsOf` answers the modules that name it; each is re-classified (`classifyCoeffects`) and answered `active`/`inactive` (`activationOf`); and **only the CHANGES are performed**. A move that changes nothing performs nothing.
- **A DEACTIVATION IS TWO ACTS AND AN ACTIVATION IS ONE**: deactivating releases the module's inverses (`releaseAll`, `S-23`) **and** withdraws its standing record (`deactivate`, `src/main/modules/index.ts`) — in that order, because a released listener must not outlive the record that armed it; activating re-installs the module's source (`install`, the ONLY door the executor has — **`ModuleExecutor` carries no `activate`**, and this page adds none).
- **THE GRAPH PHASE RE-RUNS OVER THE RE-COMPOSED ENVELOPE** (`S-24`'s own words; `C-7`): a module's contributed nodes leave the document by `Runtime.withdraw` and re-enter by `contribute` — the two members `D-318` already ships — so a deactivation's graph half is **the same re-drive the install path uses**, never a third composition point.

## 2. Structure — one pure resolver, one port

| Name | Site | Kind | What it is |
|---|---|---|---|
| `resolveMove` | `src/main/modules/moves.ts` | NEW · exported pure function | `(move, {coeffects, facts, admitted, active}) → {deactivate, activate}` — the dependents, their new classes, and **the difference against the current set**, in the dependent order. No side effect and no global (`ASM-CE-4`'s rule, one step over) |
| `applyMove` | same | NEW · exported function | `(lists, port) → {released, deactivated, activated}` — for each deactivation: `releaseAll` then `port.deactivate`; for each activation: `port.reinstall`. **THE PORT IS THE EXECUTOR'S TWO MEMBERS AND THE HOST'S ONE**, narrowed so a row drives fakes and the app passes its own instances |
| `ProvisionMove` | same | NEW · exported interface | `{kind: CoeffectKind, subject: string}` — **the move's SHAPE and not its source** (§3) |

- **THE DIFFERENCE IS THE WHOLE ANSWER** (`M-24(ii)`): a module already `inactive` that stays `inactive` is named in neither list, so a move cannot re-release a table that is already empty (`S-23`'s `releaseAll` would answer `[]` anyway — the difference makes it not be called at all, which is what a partial teardown needs).
- **`deactivate`'S VERDICT IS A VALUE AND NOT A THROW** (`D-105`): the executor's own `DeactivationVerdict` is carried into the answer; a refused withdrawal is named beside the released rows, never raised.
- **AN ACTIVATION'S REINSTALL NEEDS THE SOURCE, AND THE PORT SUPPLIES IT**: the executor installs from a delivery and this page does not read the store — `port.reinstall(name)` is the host's own answer, so the module's source never crosses this file.

## 3. What is owed, and it is the unit's one missing source

- **THE MOVE'S SOURCE IS NOT THIS STEP'S** (`S-24`'s cell names the classification and not the event): this page answers *"given a move, what changes"*, and **nothing in the tree yet raises one** — a module's withdrawal is `module.update`'s (`D-318`), a group's move is a `security.set`, a pane's is a registry composition, and none of them calls a re-resolution. **`S-24` lands the turn and its port; the sources are named as owed**, with `S-25`'s re-composition the nearest and the others following the same shape (`D-322`'s rule: a consumer that must WRITE needs the additive pass, and the pass needs a caller).
- **AND THE ROW SAYS SO**: `M-24`'s arms drive `resolveMove`/`applyMove` with fakes; no arm claims a live move reached the executor.

## 4. What does not move

- **`ModuleExecutor`'S FOUR MEMBERS** (`install`, `deactivate`, `activations`, `invoke`): no fifth and no `activate`; activation is `install`'s.
- **THE CLASSIFICATION AND THE TABLE** (`S-22`, `S-23`): this page calls them and changes neither.
- **THE PUBLISHED SET** (`activations()`, `S-5`): it already reads the standing records, so a `deactivate` removes a module's tools **without a new publication path**.
- **NO MCP TOOL, ROUTE OR BRIDGE MEMBER** (`D-18`).

## 5. The battery — `M-24`

- **`M-24` IS FILED AND GREEN** (`CH-45`) in `tests/integration/module-system/activation.test.ts`: four unmarked arms over a fake port and a table built by the row. **ITS GRAIN IS INTEGRATION** by `D-324`: both functions are pure over a port, so a row drives fakes and no process.
- **ARM (i) — A MOVE NAMES ONLY ITS DEPENDENTS**: two modules name `pane-x`, one names `pane-y`; a move of `pane-x` answers exactly the two in the dependent order, and the module on `pane-y` is in neither list.
- **ARM (ii) — THE DIFFERENCE IS THE ANSWER**: a dependent already `inactive` is not asked to deactivate again, and one already `active` and still satisfied is not asked to activate — **a move that changes nothing answers two empty lists and calls nothing**.
- **ARM (iii) — A DEACTIVATION RELEASES THEN WITHDRAWS, IN THAT ORDER**: over a table with two rows, `applyMove` answers the released rows and the executor's verdict, and the port's calls are ordered `release`-before-`deactivate` — the arm a reversed implementation reds on.
- **ARM (iv) — A REFUSED WITHDRAWAL IS A VALUE**: a port whose `deactivate` answers a refusal carries it into the answer and the other modules still move — one refusal stops no other (`C-3`'s containment, one turn over).
- **WHAT NO ROW HERE CAN SEE**: the published set after a move (`M-5`'s and the live legs') and the graph's withdrawal (`D-318`'s own rows). A green here is the turn's, never the app's (brief §6, `D-27`).

## 6. Assumptions, each with the alternative it rejected

- **`ASM-AC-1` — the resolver is pure and the difference is its answer.** Rejected: performing every dependent on every move (a release of an empty table, and a reinstall of a standing record); a stateful class (a second authority beside the executor's records).
- **`ASM-AC-2` — deactivation is release-then-withdraw; activation is `install`.** Rejected: withdraw-then-release (a listener outliving its record for one turn); a fifth executor member `activate` (the executor's four are the contract, and `install` already re-activates).
- **`ASM-AC-3` — the port is injected.** Rejected: reading the executor from a global (a row cannot vary it, and this file would hold an instance).
- **`ASM-AC-4` — the move's source is not this step's.** Rejected: inventing a fifth source here (the sources are the executor's, the crossing's and the registry's, each with its own owner).

## 7. Debts this page does not discharge

- **`docs/L2/module-system/interface.md` rev is OWED**: its activation section must name the classification's turn.
- **THE MOVE'S SOURCES ARE OWED** (§3), each with its owner: `module.update`'s withdrawal (`D-318`), the crossing's `security.set`, and the registry's composition. **This is the unit's ONE missing event source and it is named once, here.**
- **`S-25`'S RE-COMPOSITION IS THE NEAREST SOURCE** and is not this page's.
- **`M-24`'s file is landed** (`CH-45`). **AND `PR-11` IS THE PROCESS LESSON**: a module's NAME may already be claimed — `src/main/modules/activation.ts` was — so a write that assumes absence must list the directory first; the red that exposed it was `index.ts`'s import of four names the overwritten file no longer exported, and the restore was `git checkout --` from HEAD before anything else was touched.

```boundary-declared
{"unit":"modularity","layer":"L3","module":"module-system","writes":[{"path":"docs/L3/module-system/activation.md","d":"D-306","why":"this page, rev 2 \u2014 `S-24` LANDED in `moves.ts` (the name `activation.ts` is the executor's, and the near-miss is `PR-11`): the difference as the answer, release-then-withdraw, the injected port and the owed move sources"},{"path":"src/main/modules/moves.ts","d":"D-306","why":"NEW \u2014 `ProvisionMove`, `ActivationPort`, `resolveMove` (the dependents and the DIFFERENCE against the active set) and `applyMove` (release then withdraw per module, re-install per activation, every verdict a value)","by":"L4"},{"path":"tests/integration/module-system/activation.test.ts","d":"D-306","why":"`M-24` FILED and green: a move names only its dependents, the difference is the answer, release-before-withdraw is measured as an order, and a refused withdrawal stops no other","by":"L4"}]}
```
