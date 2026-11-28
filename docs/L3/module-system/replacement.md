# L3 — `module-system`: component-scoped replacement — before a compile, and the fact where it stops

- **Layer:** L3 · **Module:** `module-system` · **Unit:** `modularity` (`U6`'s `S-25`) · **Branch:** `main` · **Rev:** 2 — **LANDED, AND THE ORDER WAS ALREADY THE CHANNEL'S** (`CH-46`): `replaceModule` stands in `src/renderer/renderer.ts` with `ModuleShapeInstall.withdrawn`, and the channel's `evaluate` calls it instead of performing withdraw-then-compose inline — so the step's contract is named where it was only implied. `M-25` files THREE arms: the fourth is the bound's STATEMENT and the page says so. Rev 1 was **NEW, AND IT IS THE SPLIT `D-1` ASKS FOR AT THE CEILING**: `design.md` stands at **148/150** and `signatures.md` at **149/150**, so `S-25`'s cells are stated HERE and neither page is appended to (`D-1`, `D-2`, `AN-15`)
- **Inputs:** `docs/L1/modularity.md` §3 `S-25`, §4 `C-7`/`C-13`, §5 `C4` (iv) and the four `H-` rows, §6 `M-25`; `src/renderer/runtime.ts` (`contribute`, `withdraw` — `D-318`); `docs/L3/renderer-wiring/module-shape.md`; `strata/records/modularity-handoffs.md` (the dispositions, L0's)
- **Write scope:** `docs/L3/module-system/` (brief §3); `src/**` read-only at this layer (`D-3`) · **Status:** LANDED (`CH-46`) — `replaceModule` and the answer's `withdrawn` member stand, `M-25`'s three arms are green, and **the bound is stated and not tested** (§5)

## 1. The subject, and the sentence that bounds it

- **RE-COMPOSITION FOR ONE MODULE IS LAWFUL BEFORE A COMPILE** (`C4` (iv), `C-7`): the graph is an in-process composed document until a node is compiled, and a module's replacement inside that window is **withdraw then contribute** — the two members `D-318` already ships, in that order, so no id the withdrawn forest carried is left standing when the new one merges.
- **REPLACING A COMPILED SUBTREE HAS NO INVERSE IN THE PACKAGE** (`C4` (iv)): that is a **FACT** carried here and not a request — `H-1`'s discharge answered the RE-EMIT (`PATH-DOMAIN-RE-MINT`, `D-314`) and not the inverse, so a compiled subtree's removal has nothing to call. The host's answers are (a) replace **before** the compile, which this step lands, and (b) re-load the document, which is a **different** operation (`Runtime`'s bootstrap) and is **not claimed here**.
- **AND THE WINDOW IS THE UNIT'S, NOT A NEW ONE**: a replacement stands between the composition instant and the compile that renders it; `S-24`'s activation turn re-installs a module's source, and `S-25` re-composes its nodes — **two halves of one replacement**, which is why they are adjacent steps.

## 2. Structure — one pair, one order, one bound

| Name | Site | Kind | What it is |
|---|---|---|---|
| `replaceModule` | `src/renderer/renderer.ts` | NEW · exported function | `(runtime, router, module) → {withdrawn, added, skipped}` — **`Runtime.withdraw` OVER THE MODULE'S OWN IDS, THEN `composeModuleGraph` AND `startModuleShape`** (one module's turn). The withdrawn ids are the ones `D-318` already answers; no id is re-derived here |
| `ModuleShapeInstall` | `module-shape-signatures.md` §1 | MOVE · the answer | gains the `withdrawn` list the replacement performed, so a caller reads one answer rather than two (`D-70`: a member with a reader) |
| the compile bound | — | **A STATED FACT** | `replaceModule` is called **between** compiles; a caller that has already compiled the subtree gets the package's silence, and the row says so rather than promising an inverse |

- **THE ORDER IS THE WHOLE CORRECTNESS** (`D-318`'s own reason): a contribution merged before its predecessor is withdrawn leaves two forests owning the same ids, and the runtime's id check would skip the new one rather than replace it. **WITHDRAW FIRST, THEN COMPOSE** — the arm a reversed implementation reds on.
- **ONE MODULE AND NOT THE SET** (`C4` (iv)'s word *component-scoped*): the turn names one module; a caller replacing several calls it several times, in the resolver's order, so the composition's own order is never a second sort (`D-304`).

## 3. The handoff requests this unit owes, and where they are recorded

- **§5 IS CANONICAL AND CARRIES THE FOUR** (`H-1`…`H-4`) with `D-5`'s fields; `OWED-7` says the **dispositions** are L0's act, not this layer's, and they are now recorded in `strata/records/modularity-handoffs.md` — **`H-1` DISCHARGED** (`D-314`), **`H-2` WITHDRAWN** (`D-313`), **`H-3` SUPERSEDED** (`D-310`), **`H-4` ANSWERED** (`D-310`). **NO NEW FILING IS MADE**: nothing is raised upstream by this step, and the record says so in the same words `OWED-7` uses.
- **AND THIS PAGE ADDS NO HANDOFF OF ITS OWN**: the compiled-subtree fact is carried in §1 and is **not** a request — `H-1`'s discharge settled the upstream question, and re-opening it as a request would contradict the release that answered it (`D-314`).

## 4. What does not move

- **`Runtime.contribute`/`withdraw`** (`D-318`): the two members the turn calls, unchanged.
- **THE RESOLVER'S ORDER AND `startModuleShape`'S TURNS** (`S-15`, `S-20`): a replacement re-uses them; it adds no third composition point.
- **THE COMPILE** (`C-7`): `applyCommand`'s mode-honouring compile is unmoved, and this page never compiles.
- **NO MCP TOOL, ROUTE OR BRIDGE MEMBER** (`D-18`).

## 5. The battery — `M-25`

- **`M-25` IS FILED AND GREEN** (`CH-46`) in `tests/integration/module-system/replacement.test.ts`, **THREE arms** — the fourth is §5's stated bound and the page does not file a row for it. **ITS GRAIN IS INTEGRATION** by `D-324`: the runtime, a contribution and a withdrawal are one process's facts.
- **ARM (i) — WITHDRAW THEN COMPOSE, AND THE NEW FOREST WINS**: a module contributes a node, is replaced by one with the same parent and a different id; after the turn the old id is ABSENT and the new one stands — **the arm a compose-first implementation reds on**, because its new ids would be skipped (`D-318`).
- **ARM (ii) — ONE MODULE'S IDS AND NO OTHER'S**: a second module's nodes are untouched by the first's replacement — the `component-scoped` claim, measured.
- **ARM (iii) — THE ANSWER NAMES BOTH HALVES**: `withdrawn` and `added` are both read off one answer, so a caller cannot see half a replacement (`D-70`).
- **ARM (iv) — THE BOUND IS STATED, NOT TESTED**: the row states that a COMPILED subtree's replacement has no inverse and **does not assert a behaviour for it** — a row that pretended to would be testing the package's silence as if it were ours.
- **WHAT NO ROW HERE CAN SEE**: the rendered result of a replacement (the live legs') and the compile's own mode (`M-16`'s). A green here is the composition's, never the surface's (brief §6, `D-27`).

## 6. Assumptions, each with the alternative it rejected

- **`ASM-CR-1` — withdraw first, then compose.** Rejected: compose then withdraw (the new forest's ids would be skipped by the runtime's id check, and the module would vanish rather than replace); one merged contribution (the runtime's contribution is append-only, `D-318`).
- **`ASM-CR-2` — one module per call.** Rejected: a set (the order would be a second sort, and a partial failure would leave a half-replaced document).
- **`ASM-CR-3` — the compiled-subtree limit is a FACT and not a row.** Rejected: asserting the package's silence as a behaviour (a row that tests nothing the host controls); re-raising it as a request (`H-1`'s discharge, `D-314`).
- **`ASM-CR-4` — the dispositions are recorded by L0 and this page points at them.** Rejected: copying the four rows into an L3 page (the layers' write scopes would cross, `D-3`).

## 7. Debts this page does not discharge

- **`docs/L2/module-system/interface.md` rev is OWED**: its activation section must name replacement beside activation.
- **`M-25`'s file is the landing act's.**
- **`S-24`'S MOVE SOURCES ARE STILL OWED** (`activation.md` §3) and a replacement is a **caller** of that turn rather than a source: a source that replaces must exist before replacement is reachable in the app, and that is named there.
- **THE COMPILED-SUBTREE LIMIT IS THE PACKAGE'S** and this page records it; a future release that ships an inverse changes `H-1`'s record and not this page.

```boundary-declared
{"unit":"modularity","layer":"L3","module":"module-system","writes":[{"path":"docs/L3/module-system/replacement.md","d":"D-306","why":"this page, rev 2 \u2014 `S-25` LANDED: `replaceModule` with the answer's `withdrawn` member, the channel's `evaluate` calling it instead of performing the pair inline, and `M-25`'s three arms with the bound stated"},{"path":"src/renderer/renderer.ts","d":"D-306","why":"`replaceModule` (withdraw then compose, one module per call, the compiled-subtree bound documented as the package's fact), `ModuleShapeInstall.withdrawn`, and the channel's `evaluate` calling the one entry","by":"L4"},{"path":"tests/integration/module-system/replacement.test.ts","d":"D-306","why":"`M-25` FILED and green over the REAL Runtime: withdraw-then-compose measured on the document, one module's ids only, and a first install as the same call with an empty withdrawal","by":"L4"},{"path":"demo/pane-drag-demo/demo.mjs","d":"D-306","why":"the bundle is a BUILD PRODUCT (`D-118`) and inlines `renderer.ts`; regenerated by its own `build.mjs` (45 inputs)","by":"L4"}]}
```
