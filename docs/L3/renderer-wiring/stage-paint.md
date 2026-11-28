# L3 — `renderer-wiring`: the stage paint — one display seat, the template's page, and the realm-side driver

- **Layer:** L3 · **Module:** `renderer-wiring` · **Unit:** `modularity` (`U5`'s `S-20`) · **Branch:** `main` · **Rev:** 2 — **LANDED, AND ONE STUB IS RE-GRAINED BY ITS LANDING** (`CH-41`): `stageNodeFor(name)` was declared as a PER-PAINT resolution; the code resolves the table ONCE at the composition instant (`composeStageTable`) and the paint reads it, because calling a module's closure inside a delivery's body is what `C-3`'s containment exists to keep out. Rev 1 was **NEW, AND IT IS THE SPLIT `D-1` ASKS FOR AT THE CEILING**: `design.md` and `signatures.md` each stand at **150/150**, so `S-20`'s cells are stated HERE and neither page is appended to (`D-1`, `D-2`, `AN-15`)
- **Inputs:** `docs/L1/modularity.md` §3 `S-19`/`S-20`, §4 `C-3`/`C-10`, §6 `M-20`; `docs/L3/store-tabs-record/tab-template.md` §2/§7; `src/renderer/renderer.ts` by site (`drivePageDisplay`, `holdTabsReading`, `startTabsClientInstrument`, `reDriveModuleShapePaints`); `src/shared/demo-envelope.ts` by site (`TABS_LANDING_PAGE_ID`, `TABS_ERROR_PAGE_ID`)
- **Write scope:** `docs/L3/renderer-wiring/` (brief §3); `src/**` read-only at this layer (`D-3`) · **Status:** LANDED (`CH-41`) — `composeStageTable`, `driveStageDisplay` and the seat census stand in `src/renderer/renderer.ts`, the driver is one turn in `holdTabsReading`'s body, `main()` hands the templates, and `M-20`'s four arms are green

## 1. The subject, and the two words that decide it

- **THE ACTIVE TAB'S TEMPLATE RESOLVES TO ITS AUTHORED PAGE THROUGH ONE BODY** (`S-20`; `D-129`, `C-10`): the tab record's active seat names a tab; that tab's template (a module's, `S-19`) names a **stage**; the stage is an **action name**, and the action — the host-side name → function table `C-10` installs — answers **the authored page's node id**. The paint then shows that page and hides the others, exactly as the two foundation pages are shown today.
- **A MODULE'S STAGE CONTENT IS GRAPH DATA AND NEVER A MINT** (`D-129`, `C-10`): the template's content is contributed nodes (`C-6`), merged before `translateLegacy`; **the stage paint writes a DISPLAY and nothing else** — it mints no element, injects no markup and composes no subtree. The one body it uses is the one already here.

## 2. Structure — one seat, three answers

| Name | Site | Kind | What it is |
|---|---|---|---|
| `composeStageTable` | `renderer.ts` | NEW · exported | `(router, templates) → {stages, refused}`: the action table's answer for each template's `stage`, resolved ONCE at the composition instant and HELD (`ASM-SP2`'s landed form) — the paint then reads a table, never a module's function, so a delivery's body cannot call one (`C-3`). A miss is a refusal naming the template's key |
| `driveStageDisplay` | `renderer.ts` | NEW · private, `drivePageDisplay`'s own shape | ONE `state-slice` on `css.style`: `display: block` for the resolved page and `display: none` for every other authored page in the seat — **the same one-command shape the two foundation pages already take**, so the paint introduces no second idiom |
| `stagePagesOf` | `renderer.ts` | NEW · private | The authored pages the seat knows: the two foundation pages (`TABS_LANDING_PAGE_ID`, `TABS_ERROR_PAGE_ID`) plus each admitted template's resolved page — the census the hide-arm walks |

- **ONE SEAT AND NOT ONE PANEL PER TEMPLATE**: the stage is a single display seat in the authored envelope (the tab area), and **exactly one page shows at a time** — the same invariant the landing/error pair already keeps. A template's page is another member of that seat, never a second seat.
- **THE RESOLUTION ORDER, AND IT IS THE RECORD'S**: the active tab's own template answers when it has one; the landing page answers otherwise. **An active tab whose template's stage does not resolve is NAMED** (the `S-19` admission already refuses an unpublished stage at composition, so this arm is the leftover: a stage published after admission, or an action the realm withdrew) and the landing page stands — a blank seat is the failure this fallback exists to prevent.
- **THE DRIVER IS `holdTabsReading`'S OWN BODY** (`D-92`, `D-117`): the reading already drives the two pages from the held record, so the stage paint is **one more turn in the same body** — no subscriber, no timer, no second delivery (`D-90`). **THAT IS WHY `M-2b`, `M-11` AND `M-13` FILE WITH THIS STEP** (§6): the realm-side driver is the one these rows were waiting for, and this page is where it is declared.

## 3. What does not move

- **`drivePageDisplay` STANDS** for the two foundation pages: the stage's hide-arm reuses it for every page in the seat, so there is one display writer and no second one beside it.
- **THE AUTHORED ENVELOPE'S TWO PAGES STAND** (`TABS_LANDING_PAGE_ID`, `TABS_ERROR_PAGE_ID`): a template adds a page; it displaces neither.
- **NO MINT, NO MARKUP, NO SECOND TABLE** (`D-129`, `C-10`): the paint writes `css.style` and reads the action table; it composes nothing.
- **NO MCP TOOL, ROUTE OR BRIDGE MEMBER** (`D-18`): the stage is in-process graph data.

## 4. The battery — `M-20`

- **`M-20` IS FILED AND GREEN** (`CH-41`) in `tests/integration/renderer-wiring/stage-paint.test.ts` (this module's map row claims the directory): four unmarked arms (`D-40`), and the fourth is `D-127`'s non-committed arm measured on the paint. **ITS GRAIN IS INTEGRATION** by `D-324`: the seat, the action table and the active seat are in-process facts, and the booted leg's own rows are `M-2b`/`M-11`/`M-13`'s (filed at this step, in `tests/e2e/module-channel/`).
- **ARM (i) — ONE PAGE SHOWS**: over a runtime whose envelope carries the two foundation pages and a contributed template page, the driver shows the resolved page and hides the other two; the counts are read off the nodes' `css.style`, never off a captured string.
- **ARM (ii) — THE ACTION TABLE IS THE ONLY DOOR**: a template whose `stage` names a published action resolves to its page; one naming nothing answers `null` and the landing page stands — **and the row states which page stood**, so the fallback is measured rather than assumed.
- **ARM (iii) — NO MINT**: the row counts the nodes before and after a stage change on the same id set; a mint would move the count, and a paint that composes nothing leaves it fixed.
- **WHAT NO ROW HERE CAN SEE**: the rendered box (the live leg's) and a person's click (the tab record's own). A green here is the driver's, never the surface's (brief §6, `D-27`).

## 5. Assumptions, each with the alternative it rejected

- **`ASM-SP1` — the stage is a display seat, and the paint is one `state-slice` per page in it.** Rejected: a mint per template (the UI-authority rule, `D-129`); one panel per template (the seat invariant and the authored envelope's own shape).
- **`ASM-SP2` — the action table resolves the stage name; the template carries no body.** Rejected: source text in a declaration (`C-10`'s second door, `S-19`'s `ASM-TT-3`); a subtree contributed per activation (the template would then be a pane, which is `S-17`'s domain and not this one).
- **`ASM-SP3` — the fallback is the landing page, and an unresolved stage is named.** Rejected: a blank seat (a failure a person sees and no row would catch); a throw (the paint runs inside a delivery's body, which contains its own throw — `C-3`).
- **`ASM-SP4` — the driver is `holdTabsReading`'s body and not a second subscriber.** Rejected: a subscription on the tab record (a second registration beside the one `D-92` owns); a poll (no timer exists anywhere in this realm's wiring).

## 6. Debts this page does not discharge

- **`M-2b`/`M-11`/`M-13`'s own batteries are `module-channel`'s** and file at this step; this page declares the driver they wait on and writes none of their rows.
- **`S-19`'s owed call site** (`tab-template.md` §8: the owner's instantiation and a template constraint's `addConstraint`) is **NOT this page's and not this step's**: the stage paint reads the action name and the active seat, never `order`.
- **The template's page is the module's CONTRIBUTION** (`C-6`): this page paints it and does not compose it; a module that contributes no page reaches the fallback and is named.

```boundary-declared
{"unit":"modularity","layer":"L3","module":"renderer-wiring","writes":[{"path":"docs/L3/renderer-wiring/stage-paint.md","d":"D-306","why":"this page, rev 2 \u2014 `S-20` LANDED: the per-paint stub re-grained to the composition-held table, `M-20`'s four arms, and the driver recorded as one turn in `holdTabsReading`'s body"},{"path":"src/renderer/renderer.ts","d":"D-306","why":"`S-20`: `composeStageTable` (the action table's only door, resolved once and held), `driveStageDisplay` (one `state-slice` per seat page, exactly one `block`), the seat census, the stage's turn in `holdTabsReading`, `startModuleShape` taking the templates, and the renderer's `main()` handing them","by":"L4"},{"path":"tests/integration/renderer-wiring/stage-paint.test.ts","d":"D-306","why":"`M-20` FILED and green: the action table as the only door with one page shown and the others hidden, a named miss that paints nothing, the command list proving no mint, and the non-committed/two-active arms writing nothing","by":"L4"},{"path":"demo/pane-drag-demo/demo.mjs","d":"D-306","why":"the bundle is a BUILD PRODUCT (`D-118`) and inlines `renderer.ts`, so the stage table's bytes reach it; regenerated by its own `build.mjs` (45 inputs)","by":"L4"}]}
```
