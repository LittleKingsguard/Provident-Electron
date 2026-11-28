# L3 — `module-system`: co-effects — five kinds, one classification, and a re-resolution that is not an admission

- **Layer:** L3 · **Module:** `module-system` · **Unit:** `modularity` (`U6`'s `S-22`) · **Branch:** `main` · **Rev:** 2 — **LANDED, WITH TWO FACTS THE TREE SUPPLIED** (`CH-43`): **the version grammar is the resolver's ONE comparator** (`satisfies`: `>=`, `<=`, `>`, `<`, `=`, never semver's caret), and the classification reuses it so the two answers cannot disagree; and **`dependentsOf` takes a `ReadonlyMap`**, because a map's iteration order IS the admission order the resolver answered, so the index needs no sort. Rev 1 was **NEW, AND IT IS THE SPLIT `D-1` ASKS FOR AT THE CEILING**: `design.md` stands at **148/150** and `signatures.md` at **149/150**, so `S-22`'s cells are stated HERE and neither page is appended to (`D-1`, `D-2`, `AN-15`)
- **Inputs:** `docs/L1/modularity.md` §3 `S-22`/`S-24`, §4 `C-4`/`C-13`, §5 `C4` (i), §6 `M-22`; `src/shared/module-contract.ts`'s `ModuleCoeffects` (`:38-46`, *"carried and judged by nobody until `S-22`"*); `src/main/modules/resolver.ts` (`admissionOf`, the `requires` arms); `src/main/main.ts`'s registry construction
- **Write scope:** `docs/L3/module-system/` (brief §3); `src/**` read-only at this layer (`D-3`) · **Status:** LANDED (`CH-43`) — `classifyCoeffects`, `dependentsOf` and `activationOf` stand in `src/main/modules/coeffects.ts`, and `M-22`'s four arms are green; **`activationOf`'S WIRING INTO THE EXECUTOR IS `S-24`'S** and is not claimed here

## 1. The subject, and the one distinction that decides it

- **A CO-EFFECT IS WHAT A MODULE CONSUMES, AND IT IS NOT WHAT IT REQUIRES** (`C4` (i), `S-22`): `requires` is the **manifest's admission gate** — a version floor and a dependency list, judged ONCE, when the module is admitted (`resolver.ts`'s `admissionOf`, which already answers `dependency-unsatisfied` and `application-version-unsatisfied`). **`coeffects` is the RUNTIME's question**: the modules, addresses, pane ids, groups and placeholders a module's *behaviour* depends on, re-read as those provisions come and go. **`ModuleCoeffects` says it in its own words** — *"carried and judged by nobody until `S-22`"* — and this page is the judging.
- **THE FIVE KINDS ARE THE FIVE DOMAINS AND NOT A SIXTH** (`C-4`): `modules` (admitted names and their versions), `addresses` (the store's own roots and leaves), `panes` (`declaredPaneIds()`), `groups` (`declaredGroups()`) and `placeholders` (`declaredPlaceholders()`). **Each is answered by the registry or the store and by nothing else**, so a co-effect cannot name a fact those two do not hold (`D-129`'s one authority).

## 2. Structure — the classification, and where it lives

| Name | Site | Kind | What it is |
|---|---|---|---|
| `CoeffectClass` | `src/main/modules/coeffects.ts` | NEW · exported type | `'satisfied' \| 'unsatisfied' \| 'unknown'` for ONE co-effect — a VALUE, never a throw (`D-105`) |
| `classifyCoeffects` | same | NEW · exported pure function | `(coeffects, facts) → {classes, refused}` — `facts` is the registry's five queries plus the admitted set, so the function reads nothing global and a row can drive it whole |
| `dependentsOf` | same | NEW · exported pure function | `(moved, coeffectsByModule) → readonly string[]` — the modules whose co-effects NAME the moved fact, in admission order: **the re-resolution's own index**, so a move does not re-classify the world |
| `activationOf` | `src/main/modules/coeffects.ts` | NEW · exported pure function | `(admitted, classification) → 'active' \| 'inactive'`: **an `unsatisfied` co-effect does NOT un-admit** (§3). **ITS CALLER IS `S-24`'S**: this page lands the answer and the executor's published set is that step's to move |

- **`unknown` IS NOT A THIRD OUTCOME FOR THE SAME REASON `absent` IS NOT AN ERROR** (`D-127`'s rule one layer over): a module whose declared dependency has **not been admitted yet** (or was withdrawn) is `unknown`, and `unknown` behaves as `unsatisfied` for activation — but it is **named differently**, because a reader diagnosing a module must be able to tell *"its provider is not here"* from *"its provider is here and the version is wrong"*.
- **THE FACTS ARE HANDED, NOT REACHED**: `classifyCoeffects` takes the five queries' answers as arguments, so the function is pure and the call site is the boot's own composition (`main.ts`'s registry, `S-6`'s instance). **NO SECOND REGISTRY AND NO SECOND STORE** (`ASM-DR-4`).
- **THE DEPENDENT INDEX IS THE WHOLE OPTIMIZATION AND IT IS A CORRECTNESS RULE**: a provision move re-classifies **only** the modules that name it. Re-classifying everything would be lawful but would make every move's cost the unit's size; naming only the dependents is what makes `S-24`'s activate/deactivate affordable — and it is also the claim `M-22` measures.

## 3. What a classification does, and does not, do

- **IT DOES NOT CHANGE ADMISSION** (`S-22`'s boundary): a module admitted at boot stays admitted; an `unsatisfied` co-effect answers **`inactive`**, and the published dynamic set (`activations()`, `S-5`) omits its tools until the provision returns. **THIS IS THE INVERSE OF A VERSION FLOOR**: a floor is a fact about the manifest and the host at ONE instant; a co-effect is a fact about the living set, and the module is not "wrong" when it moves.
- **IT READS THE SAME FIVE QUERIES THE REGISTRY ANSWERS** (`S-6`): `declaredPaneIds()`, `declaredGroups()`, `declaredPlaceholders()`, the admitted module rows, and the store's declared roots (`tabsDeclaredRoots()`' shape, `S-19`). **A SIXTH QUERY IS A FOUNDATION EDIT**, not a co-effect extension.
- **AND A CO-EFFECT NAMES AN ADDRESS THE MODULE DOES NOT OWN** (`C-5`): consumption is a read; ownership is `C-5`'s. A module may consume `['tabs']` and may not own it — the distinction `S-19`'s listener rule already draws for subscriptions.

## 4. What does not move

- **`requires` AND ITS TWO REFUSALS** (`dependency-unsatisfied`, `application-version-unsatisfied`): the admission gate is unmoved, and `classifyCoeffects` does not re-ask it.
- **`ModuleCoeffects`' SHAPE** (`module-contract.ts:38-46`): five optional members, no new one.
- **THE RESOLVER'S ORDER** (`S-15`/`S-16`): the contribution list is still the activation order; a classification is a per-module answer and re-orders nothing.
- **NO MCP TOOL, ROUTE OR BRIDGE MEMBER** (`D-18`): co-effects are in-process facts.

## 5. The battery — `M-22`

- **`M-22` IS FILED AND GREEN** (`CH-43`) in `tests/integration/module-system/coeffects.test.ts`: four unmarked arms, each driving the pure functions over a fact set the row builds — no boot, no registry instance and no store. **ITS GRAIN IS INTEGRATION** by `D-324`: the classification and the dependent index are pure functions over facts a row can build.
- **ARM (i) — THE FIVE KINDS, EACH `satisfied` AND EACH `unsatisfied`**: one module per kind, driven over a fact set and over its absence, and each answer names the KIND and the SUBJECT (`D-105`), never a bare boolean.
- **ARM (ii) — `unknown` IS ITS OWN CLASS**: a module consuming a module that has not been admitted answers `unknown` and is named as such; the same declaration over an admitted-but-wrong-version provider answers `unsatisfied` — **the two are told apart**, which is the whole of the third arm's value.
- **ARM (iii) — THE DEPENDENT INDEX NAMES ONLY THE DEPENDENTS**: two modules consume `pane-x` and one consumes `pane-y`; a move of `pane-x` answers exactly the two, in admission order, and the module on `pane-y` is not in the answer — **the row that makes `S-24` affordable and that a re-classify-everything implementation fails**.
- **ARM (iv) — A CO-EFFECT DOES NOT UN-ADMIT**: a module with an `unsatisfied` co-effect still answers `admitted` from the resolver and `inactive` from the classification; the two answers are read side by side, so a future implementation that folds them into one reds here.
- **WHAT NO ROW HERE CAN SEE**: the live published tool set after a move (`S-24`'s row) and a module's own behaviour (the executor's). A green here is the classification's, never the app's (brief §6, `D-27`).

## 6. Assumptions, each with the alternative it rejected

- **`ASM-CE-1` — `coeffects` is re-resolved over the registry's five queries; `requires` is not re-asked.** Rejected: folding both into one verdict (a version floor that re-opens at runtime is a fact that changes, and it does not); a second query surface (a sixth domain, `C-4`'s own limit).
- **`ASM-CE-2` — the dependent index is built by naming, not by re-classifying.** Rejected: re-classify-on-every-move (lawful, and the cost is the unit's size — `S-24` would then be unaffordable); a per-kind index without the module name (a move would have to scan the kinds anyway).
- **`ASM-CE-3` — `unknown` is a class of its own.** Rejected: collapsing it into `unsatisfied` (a reader cannot tell a missing provider from a wrong one, which is the diagnostic `D-105` exists for); making it `satisfied` (a module would activate against nothing).
- **`ASM-CE-4` — the classification is pure and the facts are handed.** Rejected: reading the registry from inside the function (a hidden global, and a row that cannot vary the facts); a class (no behaviour beyond the answer).

## 7. Debts this page does not discharge

- **`docs/L2/module-system/interface.md` rev is OWED** (the page is at 149 and its capabilities section already names `coeffects` as *"carried and judged by nobody"*): it must say who judges now.
- **`S-24`'s activate/deactivate is the CONSUMER of this classification** and is not this page's: `M-22` measures the class and the index; the published set's movement is `M-24`'s.
- **`S-23`'s inverse is what makes a provision move OBSERVABLE** (a listener handle and a constraint pair's removal identity): this page classifies a move it does not observe, and names `S-23` as the observer.
- **`M-22`'s file is the landing act's.**

```boundary-declared
{"unit":"modularity","layer":"L3","module":"module-system","writes":[{"path":"docs/L3/module-system/coeffects.md","d":"D-306","why":"this page, rev 2 \u2014 `S-22` LANDED: the resolver's one comparator recorded as the version grammar, `dependentsOf`'s map shape and why it needs no sort, `activationOf` landed with its wiring named as `S-24`'s, and `M-22`'s four arms"},{"path":"src/main/modules/coeffects.ts","d":"D-306","why":"NEW \u2014 `CoeffectClass`/`CoeffectKind`/`CoeffectFacts`, `classifyCoeffects` (three classes, `unknown` the modules kind's alone, worst class wins), `dependentsOf` (the index over a map in admission order) and `activationOf` (a second answer that never un-admits)","by":"L4"},{"path":"tests/integration/module-system/coeffects.test.ts","d":"D-306","why":"`M-22` FILED and green: the five kinds both ways, `unknown` against `unsatisfied`, the dependent index naming only the dependents per kind, and activation never un-admitting","by":"L4"}]}
```
