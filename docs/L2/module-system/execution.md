# L2 — `module-system` (execution): activation by classification, the resolver, the one application number, and the registration frame

- **Layer:** L2 · **Module:** `module-system` · **Unit:** `modularity` · **Branch:** `main` · **Rev:** 3 — **THE APP CENSUS DESCRIPTOR IS READ BEFORE THE SEED** (`UR-06`, `D-448`): `app.modules.json` names `modulesDir`, a fresh-profile `disable` list and `update: never|on-change`; the seeder applies them over the shipped set and never over an operator-disabled row. **Rev 2 — THE ACTIVATION'S SERVICE TABLE IS PART OF §6** (`C-17`, `D-350`): built before the entry, aborted first at deactivation. Rev 1 was **NEW: THE EXECUTION HALF, SPLIT BY OWNER** (`AN-15`, `D-335`). `interface.md` keeps §0–§5 and §10–§14 (the contract and the surface); this page keeps §6–§9 — activation and its classification, the resolver, the application number and the client crossing — **with their NUMBERS UNMOVED**, so a citation's section still names the same subject (`D-41`).
- **Inputs:** `docs/L1/modularity.md` §3 `S-1`, §4 `C-4`/`C-6`/`C-11`/`C-15`; `interface.md` §1/§3/§5 (the manifest, the two ctx halves, admission); `docs/L3/module-system/{design,executor}.md`; `src/main/modules/{activation,index}.ts` and `src/main/modules/moves.ts`.
- **Write scope:** `docs/L2/module-system/` (brief §3); `src/**` read-only at this layer (`D-3`) · **Status:** LANDED — the four sections' mechanisms stand; the split moves TEXT and nothing else.

## 6. Activation, deactivation, and the inverses

- **ACTIVATION compiles `entry` and runs it with the main half's ctx**: every registration the run makes lands through that half's `declare`/`tool` (the client's `graph`/`action` belong to the realm, §3), and the resulting set is compared with `capabilities` in the SECOND direction — a registration the manifest never declared is refused by name at activation, `declaration-undeclared` (L1 §3 `S-2`, §4 `C-12`; L1 §6 (viii) names this arm the one no e2e row of that unit measures, and §12 `I-4` is where it is measured).
- **ACTIVATION IS BY CLASSIFICATION** (`S-24`, `D-331`): each admitted module is classified against the facts (modules, addresses, panes, groups — the ENABLED set, `D-332` — and placeholders); an unsatisfied co-effect is INSTALLED AND INACTIVE with its manifest held, and `reclassify()` is the projection the gate patch and the registry's recomposition call, while a move is raised for every provision a moving module names, to a bounded fixpoint. **REPLACEMENT IS WITHDRAW-THEN-COMPOSE** (`S-25`): the previous forest's ids leave before the new forest merges - the same two acts, one module over.
- **AND THE ACTIVATION'S SERVICE TABLE IS BUILT BEFORE THE ENTRY RUNS AND ABORTED FIRST AT DEACTIVATION** (`C-17`, `D-350`): one `AbortController` per activation, so an in-flight request answers `service-aborted` before any store inverse runs. **DEACTIVATION runs the store inverses in reverse order**, and each inverse is the store's own verb: a listener's two halves are ONE entry with ONE inverse, so `unlisten`/`removeListener` withdraws both, and a constraint's pair withdraws with `removeConstraint` — no new store verb and no second authority (L1 §3 `S-23`, §5 `C4` (ii), `D-307`).
- **A deactivation that runs twice, or after a partial teardown, CONTAINS the store's throw as a value**: `removeListener` throws on every arm that is not a real removal, and a contained refusal is a verdict rather than a crash (`D-105`; L1 §3 `S-23`). **And the graph phase is not this step's**: §7's order is what `S-15`'s ordered contribution list consumes, and a throwing contribution is contained and named there (L1 §3 `S-15`, §4 `C-6`).

## 7. The resolver — module ranges, cycles, the application floor, and the order

- **`requires.modules[]` is judged pairwise against the versions the registry holds**, and the judgement answers one of three values: the **activation order** (a total order over the admitted set, every dependency before its dependent, the foundation's own contributions before any module's), `dependency-cycle` when the order cannot be built, or `dependency-unsatisfied` naming the module and the range that failed — the request's own `>1.1.0` against a `1.0.0` (`D-304`, L1 §3 `S-4`).
- **`requires.app` is judged against §8's ONE number**, and a range that authority cannot satisfy is `application-version-unsatisfied`, naming the range — refused, never silently activated (L1 §4 `C-11`).
- **The order is the resolver's ANSWER and not a convention**: it is what makes *"the standard menus pane first, then the new submenu"* true, so no caller sorts (L1 §4 `C-6`, `D-304`'s ordering must-have).

## 8. The one application-version authority

- **`appVersion(): string` is declared in `src/shared/module-contract.ts`** — this seat's declaration of the site, because both readers of the number sit in `U1` and neither may own the other's file: the resolver (§7) judges against it and the MCP transport reports the same number, so the `'0.1.0'` literal beside `createServer` retires into it (L1 §4 `C-11`; `modularity-findings.md` 12; `docs/L2/mcp-surface/interface.md` §11).
- **What it must answer is the number the build carries**, which the battery reads off the build's own manifest rather than trusting a second literal (§12 `I-6`) (L1 §6's `M-5` drift-control rule, `D-44`).

## 9. The crossing to the client — `C-15`'s `registration` kind, produced here

- **The executor reads the module's `source` STRING out of its own registry row, takes the manifest's `client` member, and hands `RegistrationFrame = { module: string; client: string; tools?: string[]; requires?: ModuleRequires }` to the host's sender** at activation and on the realm's boot read; the realm evaluates that string inside the CLIENT ctx of §3 and registers each listener's `client` half on `onDelivery` (L1 §4 `C-15`, §3 `S-2b`, `D-308`).
- **The payload is DATA and a STRING**, which is what the registry row already holds — so `C-2`'s five write-turn arms are untouched, no sixth arm exists, no `RpcMethod`, no bridge route and no census member moves (L1 §1's `handleModuleTool` reading, §4 `C-15`, `D-308`).
- **`S-12`'s eleventh bridge member is `app-shell`'s and the message kind is `module-channel`'s**: this page produces one frame and states its two members; the wire, its second kind and the fan-out are those seats' (L1 §2's two rows, §3 `S-12`/`S-13`). **AND THE FRAME NOW CARRIES THE MENUS GATE'S TWO FACTS** (`UR-04`'s replacement, `D-449`): the module's own bare `tools` and its `requires`, by value, so the realm refuses a `menus` slot contribution from a module that does not require `menus` and a menu item naming an undeclared tool.


## 10. The app census descriptor — the seed's deployment config (`UR-06`, `D-448`)

- **`app.modules.json` is the APP's, read at boot from the app root and never a module capability**: `{schema:'app-modules/1', modulesDir?, disable?, update?}`. `modulesDir` defaults to `<appRoot>/dist/modules`; a path outside the app root is `app-modules-path-refused` and the default stands; a malformed descriptor is named and the boot continues. The descriptor names SHIPPED names only.
- **`disable` marks the named shipped rows on a FRESH profile only**: the boot reads `moduleSurface.list().length === 0` before seeding, writes the rows, then calls the census's own `setDisabled`; a later boot never re-disables an operator's re-enabled row. **`update:'on-change'` re-seeds a standing row when its version is newer OR its source differs at an EQUAL version**; `never` is today's forward-only skip. An operator-disabled row is never re-seeded over, whatever the artifact says (`D-16`, `D-352`).
- **The rows**: `AC-1`..`AC-5` in `tests/integration/module-system/app-census.test.ts` drive the default, the descriptor and its path refusal, fresh-only disable, `on-change` versus `never`, and the operator-disabled row.


```boundary-declared
{"unit":"modularity","layer":"L2","module":"module-system","writes":[{"path":"docs/L2/module-system/execution.md","d":"D-449","why":"\u00a79: the registration frame carries the menus gate facts"}]}
```
