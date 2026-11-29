# L3 — `demo-contents`: the demo contents leave the foundation — the attach point, the pane that travels, and the census

- **Layer:** L3 · **Module:** `demo-contents` · **Unit:** `modularity` (`U7`'s `S-27`) · **Branch:** `main` · **Rev:** 1 — **NEW**: no page for this module stood (`src/modules/demo/` and `tests/integration/demo-contents/` are the map's `planned` paths). The attach point is the user's decision, `D-328`; the gap it answers is `AN-40`.
- **Inputs:** `docs/L1/modularity.md` §3 `S-27`, §4 `C-5`/`C-6`/`C-9`, §6 `M-27`; `strata/decisions.md` `D-328`; `src/shared/demo-envelope.ts` by site (`tabs-landing-page`, `tabs-error-page`, the four cards, `stageStyle`, the stage's id-less block); `src/main/modules/seed.ts` (`D-326`); `docs/L3/menus-module/design.md` rev 3 (the shape this one follows).
- **Write scope:** `docs/L3/demo-contents/` (brief §3); `src/**` read-only at this layer (`D-3`) · **Status:** DESIGN — `S-27` is OWED to L4 and lands in `U7`; no `src/**` byte carries it, so `M-27` is reserved and red for the absence it names (`D-40`).

## 1. The subject

- **THE DEMO CONTENTS BECOME A MODULE** (`S-27`): `tabs-landing-page` (the `h1`, the counter card, the gutter card, the echo card and the theme card) and `tabs-error-page` — **32 authored objects**, 27 ids, 2 `page` roles and 10 handler names — leave the foundation and become ONE module's declaration plus its contribution. The foundation keeps the STAGE, the sheet, the record and the acts that address the demo by name.
- **AND IT CARRIES A PANE**: `gutter-pane` — the stage pane `pane-a`'s node — is INSIDE the gutter card (measured). Moving the cards moves the pane, so `pane-a`'s record declaration moves with it (`AN-40`).

## 2. The census — the figures `S-27` names, and where the landing re-reads them

| Figure | `S-27`'s claim | Where the landing must read it | The rule |
|---|---|---|---|
| terminal pages | two | `tabs-landing-page`, `tabs-error-page` — the record's own terminals, `role: 'page'` | each is a node the contribution mints; the stage paint still writes `display` on them by id |
| cards | four | `counter-card`, `gutter-card`, `echo-card`, `theme-card` (all under the landing page) | the module authors them; no declaration member names a card |
| the counter | one | `counter` (`content: '0'`) and its three controls `inc`/`dec`/`reset` | the bodies are the module's strings; the values are the graph's |
| the pane | one | `gutter-pane` — `css.id`/`props.id`, and it must carry **`props.pane: 'pane-a'`** (the census's operand; it does not today) | the container is found by the operand, never by the id (`ASM-PD-2`) |
| objects | 32 | the whole subtree, re-counted off `demoEnvelope()` before the deletion | **a count, re-read**: `M-27` compares sets BY NAME, both directions |
| handler names | ten | `tabs-landing-page-open`, `inc`, `dec`, `reset`, `pane-move`, `pane-collapse`, `gutter-drag`, `echo`, `theme-set`, `tabs-error-page-open` | the module authors the names and the no-ops; the wiring installs the live bodies over them (`C-10`) |

- **EVERY FIGURE IS RE-READ, NEVER SET HERE** (`D-146`): the landing's row compares the PRE-MOVE envelope's authored set with the post-move contribution's, by id, by role and by label, in both directions.
- **AND A NODE THAT CANNOT BE FOUND IS `AN`'D** (`D-43`): the pane's `props.pane` is the one authored ADDITION this landing makes, and it is stated rather than silently added.

## 3. The shape — the placeholder, the declaration, the contribution

- **THE ATTACH POINT** (`D-328`, the user's decision): the foundation authors ONE placeholder in the stage — `demo-contents`, a `div` with `css.id` and `props.id`, **no `style`, no `content`, no handler** — and the module contributes the two pages under it. **THE STAGE KEEPS NO ID** (`D-177`/`D-185`); the merge stays on ids (`C-6`/`D-317`); the wrapper is invisible because the stage is a block with `overflow`, not a flex container.
- **THE MANIFEST**: `{name: 'demo', version: '1.0.0', capabilities: {panes: [...]}, client}` — the `menus` module's shape (`D-326`), built by `scripts/build-modules.mjs` into `dist/modules/demo.json` and seeded idempotently before the boot read.
- **THE DECLARATION** (`S-17`): ONE entry — `{paneId: 'pane-a', head: 'gutter-head', body: 'gutter-body'}` and **NO `zone`** (`C-9`'s absence rule: the stage). `DECLARED_PANE_IDS` loses `DEFAULT_PANE_ID` in the same edit (`ASM-MM-1`'s rule at the pane the stage names). **THE COMPOSED SET STILL CONTAINS `pane-a`**, so `viewPanesPlaceholder`'s stage branch answers it at the second instant — the bounds pair and no zone.
- **THE CONTRIBUTION**: the two pages, whole, under `demo-contents`. The pane's container carries `props.pane: 'pane-a'`; its head, collapse and grip are the declaration's and the class's (`ASM-CC-2`).
- **THE BODIES**: the counter's three, the echo's, the theme's two and the opener's are the module's function strings; they reach no route and write only the graph they read (`D-129`). The `pane-move`/`pane-collapse`/`gutter-drag` names are the wiring's to install over.

## 4. What does not move

- **THE STAGE, THE SHEET, THE RECORD**: the stage's box, `stageStyle`, the two terminal ids and the `page` role are the same bytes; the sheet keys `.stage` and the pages exactly as before.
- **THE ACTS**: the tabs drive (`driveTabsLandingPage`/`drivePageDisplay`), the counter's bodies' targets, the echo, the appearance application, the gutter affordance (`gutter-horizontal`), the move drag (`gutter-grab`) and the receipt (`gutter-status`) all address node ids BY NAME — the same address book, one author per address.
- **THE DRAG'S STAGE SUBJECT**: `createPaneDrag` is constructed for `DEFAULT_PANE_ID` and its ghost target is `gutter-target`; both are the module's nodes now, and the per-element re-bind (`D-327`) is what attaches them after the composition.
- **`PANE_DRAG_HANDLES`'s `gutter-horizontal` ENTRY STAYS**: it is the resize gesture's address, not the pane's content (the `menus-vertical` precedent).

## 5. The battery — `M-27`

- **RESERVED AND FILED WITH `S-27`** in `tests/integration/demo-contents/conversion.test.ts`, RED until the landing (`L1` §6, `D-40`); **GRAIN: INTEGRATION** (`D-324`) — the declaration, the client's contribution and the census in one process; the rendered pages and the counter are the live legs' (`AL-1`, `AL-2`, `AL-10`).
- **ARM (i) — THE PANE'S FIVE IDS RESOLVE FROM THE MODULE**: the composed census answers the container (`props.pane`), the head, the body, the collapse and the grip for `pane-a`.
- **ARM (ii) — THE CENSUS IS EQUAL BY NAME, BOTH DIRECTIONS**: 27 ids, 2 roles and the ten handler names, compared with the pre-move envelope's set; a node lost or invented reds by its own id.
- **ARM (iii) — THE BODIES MOVED AND THE ACTS DID NOT**: the counter/echo/theme bodies are the module's strings; the wiring's installs and the route names are unchanged, and no `disabled`-style mark is invented.
- **ARM (iv) — ONE AUTHOR PER ADDRESS**: the foundation no longer declares `pane-a`, the module does; a second declaration is `declaration-duplicate`, by name.
- **WHAT NO ROW HERE CAN SEE**: the rendered pages, a press on the counter or the theme, and a drag — `AL-*` and the `npm run panes`/`ui` legs.

## 6. Assumptions, and the alternatives refused

- **`ASM-DC-1` — the attach point is the authored `demo-contents` placeholder** (`D-328`). Rejected: an id on the stage (a stated fact reversed, the published surface grown); a path-naming contribution (a mechanism change for every module); withdrawing `S-27`.
- **`ASM-DC-2` — the stage pane travels with the gutter card**, because its node is INSIDE it. Rejected: splitting the card (the pane would be re-parented by the landing, a visible restructure); keeping the card in the foundation (S-27's "four cards" unproved).
- **`ASM-DC-3` — the pane's container gains `props.pane`** (a stated addition). Rejected: finding the container by its id (the identity `ASM-PD-2` bans).
- **`ASM-DC-4` — the demo bodies are the module's strings**, the live acts the wiring's. Rejected: moving the acts (they reach the record, the route and the composition, which are the foundation's).

## 7. Debts this page does not discharge

- **`docs/L2/demo-contents/interface.md` does not exist and is OWED** (the module is new).
- **`S-28`'s subtraction** re-reads `POST_CENSUS`, `AL-6`, `AL-7` and every authored-node count; this page's landing pays the `theme-control` census and the five foundation pane tables, and names the rows that follow.
- **`strata/modules.json`'s `planned` removal is the landing act's** (`D-321`).
- **`AN-40` carries the cascade**: `AL-1`/`AL-2`/`AL-8`/`AL-10`/`AL-12`, `gutter*`, the focus/tabs page rows, `preview-seat`, `zone-collapse`, the composed census and the two central-data families.

```boundary-declared
{"unit":"modularity","layer":"L3","module":"demo-contents","writes":[{"path":"docs/L3/demo-contents/design.md","d":"D-328","why":"this page, rev 1 \u2014 NEW: S-27's design on D-328's attach point: the demo-contents placeholder, the pane that travels with the gutter card, the census table, M-27's four arms and the cascade"},{"path":"tests/integration/demo-contents/conversion.test.ts","d":"D-328","why":"`M-27` FILED and green: the pane's five ids, the census by name in both directions, the bodies/actions split, and the duplicate declaration","by":"L4"},{"path":"demo/pane-drag-demo/demo.mjs","d":"D-328","why":"the bundle is a BUILD PRODUCT (`D-118`), regenerated by its own `build.mjs` (45 inputs)","by":"L4"},{"path":"strata/modules.json","d":"D-328","why":"`demo-contents`' `planned` markers removed: both paths are built","by":"L4"},{"path":"tests/blind-battery-verify.test.ts","d":"D-328","why":"the deep `codeGet` path gains the placeholder level (the stage's `children[0]`)","by":"L4"},{"path":"tests/blind-runtime-host.test.ts","d":"D-328","why":"the same deep path, the same extra level","by":"L4"},{"path":"tests/runtime-battery.test.ts","d":"D-328","why":"the same deep path, the same extra level","by":"L4"},{"path":"tests/integration/central-data/value-arms.test.ts","d":"D-328","why":"the composed pane domain at the two instants, the census's `PLACEHOLDER_PANES`/`PANE_FAMILY_READ` re-read","by":"L4"},{"path":"tests/integration/store-view-record/crossing.test.ts","d":"D-328","why":"the composed domain on the constraints AND the record, the creation instant's one-pane family and the standing family re-read","by":"L4"},{"path":"tests/theme-control.test.ts","d":"D-328","why":"the composed authored surface (`POST_CENSUS` 76, the placeholder term), the card region read off the composed tree, the token SET, the module path in R-4's carriers","by":"L4"},{"path":"tests/theme.test.ts","d":"D-328","why":"X-5's exempt set names `src/modules/demo/index.ts` \u2014 the theme card is the module's author","by":"L4"},{"path":"tests/unit/renderer-wiring/pane-node-map.test.ts","d":"D-328","why":"the identity arm retired by its own reason: one foundation pane cannot carry a second name","by":"L4"},{"path":"tests/unit/renderer-wiring/preview-seat.test.ts","d":"D-328","why":"the authored-handle census includes the demo module's nodes and its declared pane","by":"L4"}]}
```
