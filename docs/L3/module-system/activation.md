# L3 — `module-system`: activation by classification — the move, the two lists, and the port that performs them

- **Layer:** L3 · **Module:** `module-system` · **Unit:** `modularity` (`U6`'s `S-24`) · **Branch:** `main` · **Rev:** 4 — **ALL THREE SOURCES ARE LANDED** (`D-332`, `CH-56`): the executor's (`D-331`), the **crossing's** (the `security.set` handler re-classifies against the LIVE gate's enabled groups) and the **registry's** (a census change recomposes the registry and re-classifies). **THE FACTS' GROUP AXIS IS THE ENABLED SET, not the declared one**, and a **post-gate pass** re-classifies the boot census now that the group facts can answer. Rev 3 was **THE MOVE'S FIRST SOURCE IS LANDED** (`D-331`, `CH-54`): the executor raises the provisions each moving module NAMED and re-resolves its dependents to a bounded fixpoint; **activation is by classification**, so an admitted module with an unsatisfied co-effect is INSTALLED AND INACTIVE, and a later provision re-activates it from its admitted manifest. **THE CROSSING'S AND THE REGISTRY'S SOURCES ARE STILL NAMED AND OWED.** Rev 2 was **LANDED, AND THE NAME MOVED ONCE** (`CH-45`, `PR-11`): the turn stands in **`src/main/modules/moves.ts`**, because `activation.ts` is the EXECUTOR'S — the module that mints the `ActiveRecord`s and runs `withdraw` — and this pass's first write aimed at that path and overwrote a tracked file before the tree was looked at; restored from HEAD, and the free name taken. Rev 1 was **NEW, AND IT IS THE SPLIT `D-1` ASKS FOR AT THE CEILING**: `design.md` stands at **148/150** and `signatures.md` at **149/150**, so `S-24`'s cells are stated HERE and neither page is appended to (`D-1`, `D-2`, `AN-15`)
- **Inputs:** `docs/L1/modularity.md` §3 `S-24`, §4 `C-4`/`C-13`, §6 `M-24`; `docs/L3/module-system/coeffects.md` rev 2 (`classifyCoeffects`, `dependentsOf`, `activationOf`); `docs/L3/module-system/inverses.md` rev 2 (`releaseAll`, `verbsOf`); `src/main/modules/index.ts` (`install`/`deactivate`/`activations`/`invoke` — **there is no `activate`**, §2)
- **Write scope:** `docs/L3/module-system/` (brief §3); `src/**` read-only at this layer (`D-3`) · **Status:** LANDED (`CH-45`, `CH-54`) — `resolveMove`/`applyMove` stand, **and the EXECUTOR'S SOURCE now raises them** (`M-30`); the move's SOURCES are owed** (§3) and no row claims a live move reached the executor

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

## 3. The move's first source — and the two still owed

- **THE EXECUTOR'S SOURCE IS LANDED** (`D-331`, `CH-54`): `install` and `deactivate` raise the provisions the moving module NAMED — its panes, groups, placeholders and listener addresses, and for the modules kind **one subject per dependency declaration that names it** (the declaration's own `name + range` spelling) — and re-resolve the dependents to a **bounded fixpoint** (eight rounds; `resolveMove` answers only the difference, so a settled set costs one empty round). **THE FACTS COME FROM THE HOST'S THUNK** (`ModuleHost.facts`), which the composition wires to the app's three stores; absent, the executor answers its own active modules and their listener addresses. **ACTIVATION IS BY CLASSIFICATION**: an admitted module with an unsatisfied co-effect is installed and inactive, its manifest held, and a later provision re-activates it (`M-30(i)`…`(iii)`).
- **THE CROSSING'S SOURCE IS LANDED** (`D-332`): `IPC_SECURITY_SET`'s handler calls `modulePort.reclassify()` after the surface's write re-patches the gate, and the facts' `groups` axis reads `mcp.gate.enabled` — the LIVE instance (`applyGatePatch` replaces it), never the declared set. A module whose group co-effect names a group the operator turns off goes inactive at the patch's own instant.
- **THE REGISTRY'S SOURCE IS LANDED** (`D-332`): a census change (an install, an update, a disable) recomposes the registry over the LOADED rows and re-classifies the executor against the fresh declarations. The recomposition is signature-guarded, so an unrelated app-state write costs a string compare. **WHAT IT DOES NOT REBUILD IS THE GATE'S GROUP RULE** (`S-8`'s boot composition): a group a POST-BOOT module declares is not in that rule (`AN-43`).
- **WHAT THE FIRST SOURCE DOES NOT SEE, SAID PLAINLY**: a module admitted but inactive has no census flag (`module.list`'s rows are the store's, and a co-effect-inactive module is installed), so the roster cannot paint "waiting on a provider" yet — named as an anomaly of this landing. (`D-318`), a group's move is a `security.set`, a pane's is a registry composition, and none of them calls a re-resolution. **`S-24` lands the turn and its port; the sources are named as owed**, with `S-25`'s re-composition the nearest and the others following the same shape (`D-322`'s rule: a consumer that must WRITE needs the additive pass, and the pass needs a caller).
- **AND THE ROW SAYS SO**: `M-24`'s arms drive `resolveMove`/`applyMove` with fakes; no arm claims a live move reached the executor.

## 4. What does not move

- **`ModuleExecutor`'S FOUR DOORS** (`install`, `deactivate`, `activations`, `invoke`) **AND ONE PROJECTION** (`reclassify`, `D-332`): no fifth door and no `activate`; activation is `install`'s, and `reclassify` is the same classification over the facts that stand now.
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
{"unit":"modularity","layer":"L3","module":"module-system","writes":[{"path":"docs/L3/module-system/activation.md","d":"D-332","why":"rev 4 \u2014 all three move sources landed: the crossing's `security.set` re-classify, the registry's recomposition, the enabled-set facts and the post-gate pass; AN-43 named"},{"path":"src/main/modules/index.ts","d":"D-332","why":"`reclassify()`: the classification over the facts that stand now, the difference applied, announce + raise","by":"L4"},{"path":"src/shared/module-contract.ts","d":"D-332","why":"`ModuleExecutor.reclassify()` \u2014 one projection beside the four doors","by":"L4"},{"path":"src/main/main.ts","d":"D-332","why":"the crossing's source at `IPC_SECURITY_SET`, the registry recomposition at the census signal, the live gate's enabled set in the facts, and the post-gate pass","by":"L4"},{"path":"tests/integration/module-system/move-source.test.ts","d":"D-332","why":"`M-30(v)`: a group/pane move re-classifies with no install, both ways, and a settle costs nothing","by":"L4"},{"path":"demo/pane-drag-demo/demo.mjs","d":"D-332","why":"the bundle is a BUILD PRODUCT (`D-118`), regenerated by its own `build.mjs`","by":"L4"}]}
```
