# L3 — `menus-module`: the menus pane leaves the foundation — the acceptance conversion, and its census re-read

- **Layer:** L3 · **Module:** `menus-module` · **Unit:** `modularity` (`U7`'s `S-26`) · **Branch:** `main` · **Rev:** 2 — **THE HOME IS DECIDED AND ITS PLUMBING LANDED** (`D-326`, `CH-49`): a module's source is `src/modules/<name>/index.ts` default-exporting its manifest, `scripts/build-modules.mjs` emits `dist/modules/<name>.json`, and the boot seeds the census from it **idempotently by name** before the boot read. `M-26-SEED` measures the seed. **`S-26` is therefore a PURE AUTHORING MOVE** now: the pane's forest into that file. Rev 1 was **NEW**: no page for this module stands, so this is not a split but a first statement; `strata/modules.json` already reserves `src/modules/menus/` and `tests/integration/menus-module/` as **planned**
- **Inputs:** `docs/L1/modularity.md` §3 `S-26`, §4 `C-5`/`C-6`/`C-9`, §6 `M-26`; `src/shared/demo-envelope.ts` by site (`MENUS_PANE_RECORD_ID:862`, `MENUS_PANE_NAME:981`, `MENUS_HEAD_ID:1068`, `MENUS_COLLAPSE_ID:1071`, `MENUS_BODY_ID:1109`, `MENUS_GRAB_ID:860`, `menusPaneStyle:1187`, the pane node at `:1357`, the shared item body at `:585`); `docs/L3/module-system/pane-declaration{,-signatures}.md` rev 2; `docs/L3/renderer-wiring/composed-census.md` rev 2
- **Write scope:** `docs/L3/menus-module/` (brief §3); `src/**` read-only at this layer (`D-3`) · **Status:** DESIGN, HOME LANDED (`CH-49`) — the module artifact build, the boot seed and `M-26-SEED` stand; `S-26`'s conversion itself is the remaining authoring move, and the census row is filed with it (`D-40`)

## 1. The subject, and why it is last

- **THE MENUS PANE BECOMES A MODULE** (`S-26`): the node, its two head rows, its four menus, its eighteen items, the eleven-role route, the seven refusals and the receipt carrier **all leave the foundation** and become a module's declaration plus its contribution. **THE FOUNDATION KEEPS THE COMPOSITION POINT AND NOTHING OF THE PANE'S CONTENT** — that is the acceptance claim: the machinery built by `U1`…`U6` is exercised by moving a real surface through it, and no synthetic case can make that claim for it.
- **AND IT IS LAST BECAUSE IT CERTIFIES** (`D-306`'s clause, `U7`'s own row): the conversion is lawful only once the pane declaration (`S-17`), the composed census (`S-18`) and the overlay's placeholder rule (`S-21`) stand — all three are landed or landed-to-mechanism, and **the two owed app call sites (`S-19`'s instantiation, `S-21`'s fill) are this step's first consumers**, not its preconditions: a module pane needs the census to answer its five ids, and its fill needs the overlay's merge.

## 2. The census — the figures `S-26` names, and the rule that they are RE-READ

| Figure | `S-26`'s claim | Where the landing must read it | The rule |
|---|---|---|---|
| the pane node | one | `src/shared/demo-envelope.ts:1357` (`css: {id:'pane-menus'}`) — **the foundation's node leaves with the pane** | a node the module contributes carries `props.pane = 'pane-menus'` (`S-18`'s operand) or the census refuses it by name |
| head rows | two | `MENUS_HEAD_ID:1068` and the second head the pane authors | `S-17`'s `head` names ONE; a second head is the module's own content, not the grammar's |
| menus | four | the authored `menus-menu` forest | each is a node the contribution mints; none is a declaration member |
| items | eighteen | the authored item nodes (`:585`'s shared body is the **one** body the eleven admitted items dispatch) | **a count, and counts are re-read**: `M-26` compares the module's item set with the pre-move envelope's, BY NAME |
| the route | eleven admitted roles | the shared body at `:585` and `main`'s admitted set (`D-196`) | **the agent's refusal is `main`'s and is UNMOVED** — the module moves the route's AUTHORSHIP, not its admission |
| refusals | seven | the foundation's own refusals for this surface | each keeps its sentence; a conversion that re-words one has changed a surface the user reads |
| the receipt carrier | one | the pane's carrier row | it moves whole and its address is unchanged (`C-5`: one author per address) |

- **EVERY FIGURE IS A CLAIM THE LANDING RE-READS, NEVER A NUMBER THIS PAGE SETS** (`S-28`'s lesson at `M-28`, `D-146`): this table states what `S-26` asks for and where; the landing's row compares the **pre-move** envelope's authored set with the **post-move** module's contributed set, by name, in both directions — an item lost, an item invented, a role added and a role dropped each red **by its own id**.
- **AND A FIGURE THE LANDING CANNOT FIND IS `AN`'D, NOT ASSUMED**: the corpus's rule for a count that moves (`D-43`), applied to the largest census this unit has.

## 3. The module's shape — a declaration, a contribution, and nothing else

- **THE DECLARATION** (`S-17`'s grammar): `capabilities.panes` carries **one** entry — `paneId: 'pane-menus'`, `zone: 'left'`, the axis defaults, `head: MENUS_HEAD_ID`, `body: MENUS_BODY_ID`. **THE RECORD ID IS THE FOUNDATION'S AND MOVES WITH THE PANE**: the registry admits it as the module's because the foundation stops declaring it in the same edit (`C-4`'s one-time change, read at the pane domain).
- **THE CONTRIBUTION** (`C-6`): the authored forest under `pane-menus`' **parent** (the zone node), with `props.pane` on the container so `S-18`'s census answers it. **THE MODULE MINTS; THE FOUNDATION COMPOSES** — the envelope keeps the composition point and the zone the pane stands in.
- **THE ROUTE** (`C-10`): the item body is installed by **name** through the action table (`installModuleActions`), the one host-side name→function door — the shared body at `:585` becomes the module's action, and **no source text enters graph data**.
- **THE RECEIPT CARRIER**: a row the module's own listener writes at its own address (`C-5`); the foundation's carrier row leaves with it.

## 4. What does not move

- **THE ZONE AND THE PANE'S PLACE IN IT** (`C-6`): the zone's authored node stays the foundation's; the pane is contributed under it.
- **`main`'S ADMITTED SET AND THE SEVEN REFUSALS' SENTENCES** (`D-196`): the module moves authorship, not admission.
- **THE SHEET AND THE RENDERED SURFACE**: no CSS class, id or attribute changes; **the conversion is invisible to the user**, which is what makes it a conversion rather than a rewrite (and what `M-26` can measure by comparing rendered ids).
- **NO MCP TOOL, ROUTE OR BRIDGE MEMBER** (`D-18`).

## 5. The battery — `M-26`

- **`M-26` IS RESERVED AND FILED WITH `S-26`** in `tests/integration/menus-module/conversion.test.ts` (this module's map row claims the directory), RED until this design lands (`L1` §6, `D-40`). **ITS GRAIN IS INTEGRATION** by `D-324`: the declaration, the contribution and the census are in one process, and the rendered surface is the live leg's.
- **ARM (i) — THE PANE'S FIVE IDS RESOLVE FROM THE MODULE** (`S-18`): the composed census answers the container, both heads' one, the body, the collapse and the grip for `pane-menus`, and **the foundation's literal tables no longer name them** — the arm that proves the move rather than a copy.
- **ARM (ii) — THE CENSUS IS EQUAL, BY NAME, IN BOTH DIRECTIONS**: the pre-move envelope's authored ids for this pane and the post-move contribution's are compared as SETS — an item lost, an item invented, a role added and a role dropped each red by its id (**counts are re-read, never asserted**).
- **ARM (iii) — THE ROUTE'S AUTHORSHIP MOVED AND ITS ADMISSION DID NOT**: the eleven roles dispatch through the module's action name, and a role outside `main`'s admitted set is refused with the FOUNDATION's sentence, unmoved.
- **ARM (iv) — ONE AUTHOR PER ADDRESS** (`C-5`): the foundation no longer declares `pane-menus`, and the module does; a second declaration of the id by either is refused by name — the registry's `declaration-duplicate` and no second net.
- **WHAT NO ROW HERE CAN SEE**: the rendered menus and a person's click (`tests/e2e/app-layout/` and the live leg). A green here is the conversion's data, never the surface's (brief §6, `D-27`).

## 6. Assumptions, each with the alternative it rejected

- **`ASM-MM-1` — the pane's record id moves from the foundation's declaration to the module's in the SAME edit.** Rejected: both declaring it (a duplicate refused by name, and one address with two authors, `C-5`); the module taking a new id (the record and the sheet both name `pane-menus`, and a rename is a different change).
- **`ASM-MM-2` — the module contributes the forest and the foundation keeps the zone.** Rejected: the module contributing the zone too (the zone is the layout's, and a module moving it would own a foundation root); the foundation keeping the pane and the module contributing only items (the pane would still be the foundation's — not the acceptance claim).
- **`ASM-MM-3` — the route is the action table's, by name.** Rejected: source text in the declaration (`C-10`'s second door); a per-item handler (eighteen entries where one body serves eleven).
- **`ASM-MM-4` — the conversion is invisible on the surface.** Rejected: any id, class or attribute change (the user reads the surface, and a conversion that renames is a rewrite the acceptance does not ask for).

## 7. Debts this page does not discharge

- **`docs/L2/menus-module/interface.md` does not exist and is OWED** (the module is new): its manifest, its declaration and its contribution are that page's.
- **`strata/modules.json`'s `planned` removal is the landing act's** (`D-321`: a planned path that is built owes its own marker removal).
- **`S-27` (the demo contents) and `S-28` (the first subtraction) are separate steps**: this page converts ONE pane and does not touch the four cards.
- **`S-19`'s and `S-21`'s app call sites are this step's first consumers** and are still owed (`activation.md` §3, `placeholder-contribution.md` §3): the conversion cannot land before its pane's census answers and its fill merges, and if either is still missing, **this step is BLOCKED and says so** rather than converting blind.

```boundary-declared
{"unit":"modularity","layer":"L3","module":"menus-module","writes":[{"path":"docs/L3/menus-module/design.md","d":"D-326","why":"this page, rev 2 \u2014 the source home decided (D-326) and its plumbing landed, so S-26 is a pure authoring move; the census table and the module's three parts stand from rev 1"},{"path":"scripts/build-modules.mjs","d":"D-326","why":"NEW \u2014 the module artifact build: each `src/modules/<name>/index.ts` bundled and its default export written as `dist/modules/<name>.json`; no modules is not an error","by":"L4"},{"path":"src/main/modules/seed.ts","d":"D-326","why":"NEW \u2014 `seedModuleCensus` (idempotent by name, a malformed artifact named) and `readModuleArtifacts` (files only, sorted); the boot's seed route","by":"L4"},{"path":"src/main/main.ts","d":"D-326","why":"the seed runs BEFORE the census read, so the boot activates exactly what the seed wrote; refusals and seeds logged as values","by":"L4"},{"path":"package.json","d":"D-326","why":"`npm run build` ends with `node scripts/build-modules.mjs`, so the artifact set is a build product of the same command","by":"L4"},{"path":"tests/integration/module-system/seed.test.ts","d":"D-326","why":"`M-26-SEED` FILED and green: seeded-once/skipped-standing, idempotent, two named malformed reasons with the sound one still seeding, and the reader's missing-dir/file-only arms","by":"L4"},{"path":"demo/pane-drag-demo/demo.mjs","d":"D-326","why":"the bundle is a BUILD PRODUCT (`D-118`) and the build script's edit moved the tree's build; regenerated by its own `build.mjs` (45 inputs)","by":"L4"}]}
```
