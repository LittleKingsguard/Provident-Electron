# L3 — `secure-panels`: the placeholder contribution — the isolated graph's own composition point, and nothing that crosses

- **Layer:** L3 · **Module:** `secure-panels` · **Unit:** `modularity` (`U5`'s `S-21`) · **Branch:** `main` · **Rev:** 1 — **NEW, AND IT IS A SIBLING OF THE `S-10` SPLIT**: `design.md` and `docs/L2/secure-panels/interface.md` each stand at **150/150**, so `S-21`'s cells are stated HERE beside `roster-and-placeholders.md` and neither standing page is appended to (`D-1`, `D-2`, `AN-15`)
- **Inputs:** `docs/L1/modularity.md` §3 `S-21`, §4 `C-4`/`C-8`/`C-13`, §6 `M-21`; `docs/L3/secure-panels/roster-and-placeholders.md` §4 (`PLACEHOLDER_IDS`, `ASM-SP-3`, `ASM-SP-4`); `docs/L3/module-system/pane-declaration.md` §2 (the declared-and-contributed split); `src/renderer/secure-panels.ts` by site (`paneEnvelope`, the constructor's `translateLegacy` call, `createIsolatedScope`)
- **Write scope:** `docs/L3/secure-panels/` (brief §3); `src/**` read-only at this layer (`D-3`) · **Status:** DESIGN — `S-21` is OWED to L4 and lands in `U5`'s sub-unit; no `src/**` byte carries it, so `M-21` stays reserved and red for the absence it names (`D-40`)

## 1. The subject, and the one line it must not cross

- **A MODULE'S NODES ENTER THE ISOLATED GRAPH WHERE THAT GRAPH'S OWN ENVELOPE IS BUILT** (`S-21`; `C-8`): `paneEnvelope(roster)` is the operator pane's authored document, and its `translateLegacy` call is the **composition point** — a SECOND point of `C-6`'s kind and never the app runtime's. The module contributes graph DATA under a **pinned placeholder id** (`PLACEHOLDER_IDS`' four), and the merge happens **before the translation**, so the nodes are in the document the pane's supervisor registers.
- **AND NOTHING CROSSES** (`C-8`, `D-18`): no `window.provident.*` handler is added, no bridge member, no IPC channel and no MCP tool. A module's node in this graph is **operator-only by construction** — the graph is a separate `GraphScope`, so the app's `dispatch`/`get_rendered_html` cannot see it, and the module gains no route to the secure crossing by standing in it.
- **THE FILL ADDS CHILDREN AND REDEFINES NOTHING** (`ASM-SP-4`): a placeholder's own content is the pane's delivery paint (`D-129`), so a module appends children under the id and never writes the id's `content`, `props` or `css`. Two writers on one node is the defect the rule exists to prevent.

## 2. Structure — the declaration, the contribution, the point

| Name | Site | Kind | What it is |
|---|---|---|---|
| `capabilities.placeholders` | `src/shared/types.ts` | MOVE · **cross-seat**: `ipc-contract`'s, typed by this step | `readonly string[]` — the ids the module FILLS, each one of `PLACEHOLDER_IDS`. **The registry already projects this member** (`declarationsOf`'s `read('placeholder', …)`), so this step types what both realms already read |
| the module's `GraphContribution` | the channel's frame (`C-15`), already landed | **the only source of nodes** | `{parent, nodes}` whose `parent` is a placeholder id. **THE SAME SHAPE `S-18`'s panes use**, one graph over: a declaration names, a contribution mints (`C-6`) |
| `paneEnvelope(roster, contributions)` | `secure-panels.ts` | MOVE · private, one parameter | Appends each contribution's nodes under its `parent` in the authored document **before `translateLegacy`**; a parent that names no authored node is a NAMED skip (`D-105`), never an invented subtree |
| `SecurePanels`' `opts` | `secure-panels.ts` | MOVE · constructor option | gains `contributions?: readonly GraphContribution[]`, handed by the SAME boot census read that supplies the roster (`S-10`'s one read), so the pane and the app graph compose from one answer |

- **THE POINT IS THE CONSTRUCTOR'S AND NOT A SUBSCRIBER'S**: `paneEnvelope` is called once, inside the constructor, and the contributions are merged there — **the envelope is still built ONCE** (`ASM-SP-1`'s landed rule, unmoved). No re-translation per answer, and no second composition for the same set.
- **A MODULE'S NODES ARE THE MODULE'S**: the contributed nodes carry the module's own ids and handlers; **the pane's `syncConfig`/`applyAppState` sweeps never address them** (they are keyed by the pane's authored ids), so the pane cannot paint into a module's subtree and a module cannot paint into the pane's.
- **THE IDS A MODULE MINTED ARE NOT IN `PLACEHOLDER_IDS`**: the four pinned ids are the FOUNDATION's authored regions and closed (`ASM-SP-3`); a module appends under one, and a contribution naming any other parent in this graph is a named skip.

## 3. What is owed, and it is named rather than hidden

- **A PLACEHOLDER FILL FROM A MODULE INSTALLED AFTER BOOT IS NOT THIS STEP'S**: `SecurePanels` is constructed before the channel's first frame, so a later frame has no composition instant in the isolated graph — the same order knot `AN-32`/`D-324` record for the roster, one graph over. **`S-21` lands the BOOT CENSUS's fill** (`D-316`'s shape: the rows the census loaded, composed at construction), and a runtime install's fill is **OWED** with its owner named: the isolated graph needs a second instant (`D-317`'s shape) and that is not written here.
- **AND THE ROW SAYS SO**: `M-21`'s arms measure the construction's fill; no arm claims a post-boot frame reaches the pane graph.

## 4. What does not move

- **THE ISOLATED GRAPH** (`createIsolatedScope`), its `window.provident.*` handler bodies (`C-8`) and the four pinned ids (`PLACEHOLDER_IDS`).
- **THE ROSTER** (`S-10`): the same constructor call, one more optional member; the envelope's toggle rows are the roster's and a placeholder fill touches none of them.
- **THE BRIDGE**: no member, no route, no second delivery (`D-18`).

## 5. The battery — `M-21`

- **`M-21` IS RESERVED AND FILED WITH `S-21`** in `tests/integration/secure-panels/placeholder-contribution.test.ts` (this module's map row claims the directory), RED until this design lands (`L1` §6, `D-40`). **ITS GRAIN IS INTEGRATION** by `D-324`: the envelope, the contribution and the translated graph are one process's facts, and the pane's own battery is `M-10`'s.
- **ARM (i) — THE FILL LANDS UNDER THE PINNED ID, BEFORE THE TRANSLATION**: a contribution whose `parent` is `module-list` puts its nodes in the translated graph as that node's CHILDREN; the pane's own node count is the envelope's plus the contribution's, BY NAME.
- **ARM (ii) — A PARENT THAT IS NOT A PLACEHOLDER IS A NAMED SKIP**: a contribution naming a pane id, or an id no authored node carries, adds nothing and reports the parent (`D-105`); **the graph is otherwise unchanged**, which the row asserts by the same by-name census.
- **ARM (iii) — THE FILL REDEFINES NOTHING**: the placeholder's `content` is what the pane's paint left it, before and after a fill — the module's children are additions and the id's own members are the pane's.
- **ARM (iv) — NOTHING CROSSES**: the contributed nodes' handlers are the module's own (a `click` body the contribution authored), and no `window.provident.*` member is reachable from them — read as `D-18`'s census (no new bridge member, no route) plus the isolated scope's own separation.
- **WHAT NO ROW HERE CAN SEE**: the rendered overlay and a person's click (`tests/e2e/secure-panels/panes-live.mjs`'s leg). A green here is the graph's, never the surface's (brief §6, `D-27`).

## 6. Assumptions, each with the alternative it rejected

- **`ASM-PC-1` — the contribution's `parent` IS a placeholder id, and the merge runs before `translateLegacy`.** Rejected: a contribution that names a node inside the placeholder's subtree by a path (the document has no stable path for a module to name); a post-translate `Runtime.contribute`-like merge in the isolated graph (it would be a second composition instant, which §3 names as owed and not taken).
- **`ASM-PC-2` — the declaration names the ids and the contribution mints the nodes.** Rejected: nodes in a manifest (graph data in a capability list, `C-6`'s own split); a declaration with no contribution (a declared fill that adds nothing is a claim no row can tell from an empty one).
- **`ASM-PC-3` — a fill adds children and never rewrites the id.** Rejected: letting a module write the placeholder's `content` (two writers on the node the pane's paint owns, `D-129`).
- **`ASM-PC-4` — a boot-census fill only; a post-boot fill is owed.** Rejected: a subscriber on the channel in the isolated graph (a second registration and a second composition point for one set); claiming the post-boot arm (it would need the second instant §3 names).

## 7. Debts this page does not discharge

- **`docs/L2/secure-panels/interface.md` rev is OWED** (still the `S-10` rev 10, unlanded): §1–§3 must name the placeholder contribution point beside the roster's.
- **`src/shared/types.ts` is `ipc-contract`'s**: `capabilities.placeholders`' typing is that file's, declared here.
- **A post-boot fill's composition instant is OWED** (§3), and its owner is the step that gives the isolated graph a second instant.
- **`M-21`'s file is the landing act's**; `M-10` is `S-10`'s and landed.

```boundary-declared
{"unit":"modularity","layer":"L3","module":"secure-panels","writes":[{"path":"docs/L3/secure-panels/placeholder-contribution.md","d":"D-306","why":"this page, rev 1 NEW, a sibling of the S-10 split: the isolated graph's own composition point (paneEnvelope's translate site, before translation), the declared-ids/contributed-nodes split, add-children-never-redefine, nothing crosses (C-8/D-18), what is owed (a post-boot fill's second instant), M-21's four arms, four assumptions and four debts; no src byte"}]}
```
