# FR-07 — module-pane completeness (resize, placement, focus): the plan (`D-378`)

**Status:** PLAN, adopted at `D-378`, amended at `D-379`/`D-380`, **Stage A LANDED at `D-381`** (the composed-set loop + `AL-17`'s re-parent arm), **B1 LANDED at `D-383`** (the host's pane template + the two content slots, proven by `M-18(v)`), and **B2 LANDED at `D-384`** (the derived gesture list, the per-turn read, and the template's withdrawal, proven by `M-18(vi)`–`(viii)`), and **B3a LANDED at `D-385`** (the container is the pane's record id) and **B3b LANDED at `D-386`** (the menus pane is content-only, the template's chrome is rendered, the published strip name retired). **B3c** is **DEFERRED to Stage D by the user's choice** (`D-387`): the zone-less pane keeps its authored chrome, and Stage D inherits the placement answer, `pane-a`'s forest, the last authored literal and the stage's axis debt. So **B4's docs sweep is LANDED at `D-388`**, A0/A0b at `D-389`/`D-390` and C at `D-391`; **Stage D is re-scoped by `D-392` into D1 (the foundation sheds `pane-inspector`), D2 (a module-declared zone inside the stage, which retires `pane-a`'s authored chrome) and D3 (the stage's contents are the template's)**. The three arms are the replica's `D-7` residuals, and FR-07
(`Provident-Demo/foundation-requests/FR-07-pane-completeness.md`, P1) is the requirement that carries them. **The first step
of a capability unit is its design**; the stages below are each green on their own commit.

## 1. What the downstream asks (FR-07, restated)

- **Resize**: every composed pane with `resizable !== false` and an adjustable zone gets the SAME affordance a foundation
  pane gets — attached at boot, after every re-composition, removed on withdraw. The gesture writes the pane record's
  `width`/`height`; the foundation's clamp and one-commit rule are unchanged.
- **Placement**: the arrangement turn loops the **composed** pane set (foundation ∪ module panes), reads each record's
  `zone`/`index`, and places it; a write that changes either re-parents/reorders at the delivery.
- **Focus**: a `focusable` pane gets `is-focused` and a `focus`/`blur` pair; the host keeps ONE focused pane; nothing changes
  where the app does not opt in.
- **Withdraw**: disabling a module removes its strips, drops and arrangement; the zone re-states without the pane. **The only opt-out is not creating the pane.**

## 2. What stands today, arm by arm

| Arm | Today | Site |
|---|---|---|
| placement | the geometry already carries module panes and `nodeIdForPane` resolves them (`composedPanes`), but **the element loop is the foundation's `DECLARED_PANE_IDS`** — so a module pane's `zone`/`index` write paints and never re-parents | `driveZoneArrangement` (`src/renderer/renderer.ts:4689-4700`) |
| resize | **three fixed strips** (`gutter-affordance`, `menus-affordance`, `inspector-vertical`); `PANE_DRAG_HANDLES` is the whole addressing list; `attachHandle` is the second attach instant, but no module pane has a strip node to attach | `PANE_DRAG_HANDLES` (`renderer.ts:659-671`), `startGutterAffordance` (`:951`, `attachHandle` at `:1578`) |
| focus | no pane-focus family; `provident.focus` is a tab act | `docs/L1/modularity.md` `S-13`, `focus-model` |
| withdrawal | the pane composition removes a module's pane nodes; no strips/drops exist to remove | `replaceModule`/`Runtime.withdraw`, the census reconcile |
| declaration | `PaneDeclaration` carries `{paneId, zone?, width?, height?, head, body, constraints?, listeners?}` — **no `resizable`, no `focusable`**; the zone/geometry members are the TEMPLATE's and leave the module's declaration at Stage D (`D-379`) | `src/shared/types.ts`'s `PaneDeclaration` |

## 3. The decisions this plan takes

### 3a. Placement — the loop's set is the composed set (Stage A)

`driveZoneArrangement` takes the geometry already; its **element map** must loop `DECLARED_PANE_IDS ∪ composedPanes.keys()`
and keep `nodeIdForPane`'s stated `null` for a pane with no node. The desired sequence already filters by `elements.has`, so
an unresolved pane is still skipped (`D-174`). **No record, family or API moves**: this is the one loop's grain, exactly
FR-07 item 2.

**The test route, corrected at `D-380`**: the page is **not** a page handle — it is the MCP read
`provident.get_rendered_html`, which the app-layout harness already takes, and `module.install` is the same MCP client. The
real cost is the **gate seed**: the app-layout battery deliberately seeds `['read','dispatch','graph','data']` (no `module`,
no `code`), and `module.install` is two-gated. The row therefore needs a sixth app-layout group with the six-group seed (the
battery's own economy row moves `5 → 6` boots) **or** its own file. **And a post-boot install is blocked by `D-380`**:
the pane declaration set is boot-composed, so the pane's census/record never stands; Stage A's row waits on **Stage A0**.

### 3b. The pane template is the HOST's composition (`D-379`, applied at `D-382`)

The user's ruling is stronger than the strip: **the pane template — container, head row, body slot, drag grip, resize strip,
collapse control and status — is composed by the HOST, and it is always present; a module populates the TITLE and the INNER
CONTENTS and chooses only whether to create a pane.** **THE CURRENT ARCHITECTURE IS THE OPPOSITE**: a module's
contribution is its **whole pane forest** (container, head, body, collapse, grip, and — for the menus — the strip), and
`composePaneCensus` resolves the chrome out of that forest; a module can therefore omit a strip (the `M-18` fixture does).
That is why Stage B is not "add a strip node": adding one under a module-authored chrome would leave TWO authorities for
one template and a module that can still shape the rest of it.

**THE TEMPLATE, IN ONE SENTENCE:** the host composes, per declared pane, the container and the chrome with **derived ids**
(`pane-<paneId>`, `pane-head-<paneId>`, `move-<paneId>`, `collapse-<paneId>`, `title-slot-<paneId>`, `body-slot-<paneId>`,
`resize-<paneId>`), and **places** the module's head/title and body/content into the template's two slots. **THE STATUS IS
NOT A NODE**: `drivePaneHeads` writes `props.status` ON THE HEAD ROW (`D-257`), so the template's head row is the status's
carrier and the derived id is the head row's. The module's contribution narrows to those two pieces; the
`PaneDeclaration`'s `head`/`body` name CONTENT, not chrome. **The authored foundation strips retire from the address table**:
`PANE_DRAG_HANDLES` becomes a DERIVATION over the composed panes (the old `gutter-horizontal`/`menus-vertical`/
`inspector-vertical` literals are chrome the template now owns), and `gutter-handle`'s sheet rule styles the template's
strips.

**THE STAGES OF STAGE B** (the old "B — resize" row is replaced):

| Stage | What lands | The battery |
|---|---|---|
| **B1 — the template** (LANDED `D-383`) | the host composition of the chrome + the two content slots; `PaneDeclaration`'s head/body as content; the census reads the host's act (`hostTemplates`) | **`M-18(v)`**: a content-only declaration composes the template, the module's head/body land in the slots, and the census answers the derived ids; `M-18(iii)` stays `no-container` |
| **B2 — the gestures** (LANDED `D-384`) | the derived resize addresses (`paneGestureAddresses`), read per turn by the composition, attached through `rebindAll`, withdrawn by `withdrawPaneTemplate`; the relocation grip was `S-26`'s already; the record writes unchanged | **`M-18(vi)`** (the derivation + attach), **`M-18(vii)`** (the dedupe), **`M-18(viii)`** (the withdrawal), each with its measured control |
| **B3 — split at `D-385`** | **B3a** (LANDED): the template's container is the pane's record id, so `#pane-menus` survives. **B3b** (LANDED `D-386`): the menus pane is TWO content payloads, the host's chrome renders, `menus-vertical` retires and the sheet's block moves to `#resize-pane-menus`; the strip is the container's FIRST child with an axis-suffixed token. **B3c — DEFERRED** (`D-387`, the user's choice): the zone-less pane's placement is Stage D's; `pane-a` keeps its forest and the list keeps `gutter-horizontal`. The inspector is the FOUNDATION's and keeps its authored chrome | `AL-1`/`AL-10`/`AL-14`–`AL-17` green on the built bundle; `M-26(i)`/`(ii)`; `M-18(vi)`/`(vii)` re-grained |
| **B4 — the docs** (LANDED `D-388`) | the five pages' current-shape corrections, the sheet's two headstones, and the two replaced stale boundary blocks | the existing batteries; `P-7` for one declaration per path |

**B1 IS LANDED (`D-383`), AND ITS SCOPE IS MEASURED RATHER THAN ASSUMED.** `composePaneTemplates` composes the chrome under the
zone node and `startModuleShape` runs it BEFORE `composeModuleGraph`, so a content-only module's `ctx.graph` parents its head
and body under the two slots. **A LEGACY FOREST IS SKIPPED** — a module whose contribution carries the pane's `props.pane`
container still composes as it did — so no shipped module is touched by B1 and the template is exercised by `M-18(v)`.
**THREE LIMITS ARE NAMED, NOT DISCOVERED LATER**: (1) **a zone-less declaration keeps its forest** — the stage pane's parent
is the module's own container and no declaration names it, so a zone is the template's placement and Stage D owns the rest;
(2) **the strip is the container's last child**, where the legacy sidebar pane puts it inside its body (`.pane-in-left >
.pane-body > .gutter-handle`) — B3 re-grains that selector with the AL row that measures the strip's rendered position;
(3) **a withdrawn module's template is not yet withdrawn with it** — the chrome is the host's, so the inverse needs its own
arm (B2's `detached on withdraw`, one subject over).

**THE POST-BOOT ARM IS A PREREQUISITE FOR A POST-BOOT PANE** (`D-380`): the template's declaration set is boot-composed, so
A0/A0b (the live recomposition) must land before a `module.install` pane can be templated. Boot panes (the replica's shape)
come first.

### 3c. Focus — the template's state, one pane, no family (`D-379`)

**Every composed pane carries the focus state**, because it is part of the template, not a module opt-in: the container
receives `is-focused` and a `focus`/`blur` pair, and the renderer keeps **one** focused pane in a single member, cleared when
the pane is withdrawn or re-parented (the re-parent releases focus — the drag's own measured reason). **No `focusable`
member and no store family**: the state is presentation, and a family would make a transient durable.

## 4d. D2b's BLOCKER, measured — the record's zone comes from a constant (`D-393`)

**`pane-a` CANNOT MOVE INTO A DECLARED ZONE UNTIL THE RECORD'S ZONE CAN COME FROM THE DECLARATION, AND TODAY IT CANNOT.**
`viewPanesPlaceholder`'s zone-resident branch is **one constant for every pane**:

```ts
} else {
  // A ZONE-RESIDENT PANE: ... its `zone` is the member the design derives
  record['zone'] = MENUS_PANE_ZONE_ID      // 'top', for EVERY declared pane that is not the stage's
}
```

and the record's API carries **ids and not zones** at both surfaces — `ViewRecordOptions.paneIds?: () => readonly string[]`
(`src/main/view-record/index.ts:355`) and `RealmViewPlanOptions.paneIds` (`src/renderer/realm-view.ts`), which the
renderer's thunk feeds from `DECLARED_PANE_IDS` + the registry + the live declarations (`D-389`). **SO `pane-a` DECLARED IN
`gutter-zone` WOULD BE MINTED WITH `zone: 'top'`** — and ADMITTED, because `gutter-zone` would be a declared zone id; the
pane would stand in the WRONG zone and the paint's fill/scroll would follow the wrong row. This is `D-390`'s named reading
(*"the declaration's zone does not flow into the mint generally"*) now become the critical one.

**THE SPLIT, AND THE FIRST PIECE.** **D2b-1 — THE ZONE FEED** (LANDED `D-394`): a `paneZoneOf?: (id) => string | undefined` beside
`paneIds`, threaded `view-record` → `view-surface` → `realm-view`, answered by the same two callers that answer `paneIds`
(main's census/registry and the renderer's live declarations), and **defaulting to today's constant where it answers
nothing** — so every existing row stands byte-unchanged while a declaration's zone reaches its minted record. **D2b-2 — THE
MODULE'S ZONE**: `gutter-zone`'s node and provider in the card, `capabilities.zones`, `pane-a`'s declaration in that zone, its
forest narrowing to title/body (through `D-393`'s order), and §4c's re-grains.

**D2b-1 LANDED (`D-394`)**, and its row found the NEXT piece: **a module-declared zone needs a SIZE in `['zones']`** —
`zones-must-stand` refuses a memberless one (`ConstraintPassRefused`, measured with `gutter-zone` declared), and
`viewZonesPlaceholder` gives an unknown id no figure. **SO D2b-2 OPENED WITH A TYPED ZONE DECLARATION CARRYING A SIZE — LANDED `D-395`** (`ZoneDeclaration { zoneId, size }`, the
registry's extractor, `viewZonesPlaceholder(ids, sizeOf?)`, the `zoneSizeOf` feed beside `paneZoneOf`, proven by `H-9c`).
**D2b-2 IS LANDED** (`D-396`): the demo module's `gutter-zone` with `pane-a` in it, the forest retired into the host's template, the two defects the rendered arm found fixed, and §4c's sweep re-grained. **ONE LITERAL REMAINS** (`inspector-vertical`) until D1a moves the inspector's pane. **THE ALTERNATIVE ORDER IS OPEN AND INDEPENDENT**: D1a's
fixture sweep (§4b's 17 rows, five classes) touches no record API and can land first.

## 4c. D2's edit set, measured (`D-392`, D2a landed `D-393`)

**D2a LANDED THE ORDER** (`D-393`): zone → template → content, so a module-declared zone can host the host's template. **D2b
IS THE PANE**: the demo module declares a zone inside the gutter card and `pane-a` lives in it as a normal zone-resident pane.

| Site | What moves |
|---|---|
| `src/modules/demo/index.ts` | `capabilities.zones: ['gutter-zone']`; the gutter card's `#gutter-pane` becomes the zone node `#gutter-zone` with its `zone-format` provider and the card's own sizing; `pane-a`'s declaration gains `zone: 'gutter-zone'`; the pane's forest narrows to TITLE and BODY content under the host's slots (the chrome is `composePaneTemplates`') |
| `src/shared/demo-envelope.ts` | nothing new — the card's nodes are the module's already (`S-27`) |
| `src/renderer/renderer.ts` | `PANE_DRAG_HANDLES` loses `gutter-horizontal`: the list becomes PURE DERIVATION, every strip a composed one. `panePointerAxisOf` answers `'x'` for `gutter-zone` while the member is `height` — the stage's axis debt MOVES with the pane and is named, not fixed |
| `src/renderer/index.html` | the `#gutter-pane`/`#gutter-body`/`#gutter-horizontal`/`#gutter-grab`/`#gutter-collapse` selectors retarget to `pane-a`/`body-slot-pane-a`/`resize-pane-a`/`move-pane-a`/`collapse-pane-a`; `pane-in-gutter` gets the form the card's box had |
| the read-out | `#gutter-status`'s STAGE arm (`pane-a`'s stored figure) never fires: the pane states a zone, so the message names it. Its row re-grains |
| `AL-1`, `AL-10` | the gutter handle's id, the stage pane's fill/figure/scroll readings, and the no-scroll clause are the composed ids' now |
| `tests/demo-contents-fixture.ts` | already merges every payload (D1a's required piece); the card's `gutter-*` nodes leave the fixture's tree and the template's arrive at runtime, so **`theme-control`'s gutter term and totals re-grain** — the measured cascade D1a did NOT have (`theme-control` PASSED there; here it cannot, and that is the cost of the last authored chrome retiring) |
| the map | `demo-contents`' endpoints fall by the chrome's ids and the composed pane's are not authored |

**WHY IT IS NOT STARTED HERE.** It is the same shape as `D-386` (a pane's chrome retiring into the template), with one thing
that migration did not have: the pane's ZONE is a module's, so the sheet's form, the read-out's arm and `theme-control`'s
authored term all move at once. That is one pass with a whole runway, not the tail of one.

## 4b. D1's edit set, measured (`D-392`) — and why it is ONE commit

**D1 IS SPLIT, AND THE SPLIT IS WHAT MAKES IT LANDABLE.** **D1a — OWNERSHIP**: `pane-inspector`'s WHOLE FOREST moves from
`src/shared/demo-envelope.ts` into the `demo` module's contribution, UNCHANGED (the same ids, the same authored chrome), under
the `top` zone, with the module declaring it; the census's LEGACY arm resolves it exactly as it did for the menus at `S-26`,
so no template, no sheet and no row about the forest moves. **D1b — SHAPE**: the content-only treatment (`D-386`'s), retiring
the authored chrome. **D1a is the boundary's first half and is independent of D2.**

**THE EDIT SET, NAMED SO THE NEXT PASS READS A MAP AND NOT A MEMORY:**

| Site | What moves |
|---|---|
| `src/shared/demo-envelope.ts` | the inspector's subtree (`#pane-inspector`, `inspector-head`, `inspector-grab` + 4 drops, `inspector-collapse`, `inspector-body`, `inspector-vertical`) and its consts/styles go; the shared factories (`paneMoveGripNodeOf`, `paneCollapseNodeOf`) stay |
| `src/modules/demo/index.ts` | the same forest as a second contribution under `parent: 'top'`, plus `capabilities.panes`' `{paneId:'pane-inspector', zone:'top', head:'inspector-head', body:'inspector-body'}` |
| `src/shared/view-shape.ts` | `DECLARED_PANE_IDS` empties (the id constants stay: they name records, not authored nodes) |
| `src/renderer/renderer.ts` | the five literal tables go empty with the set; `PANE_DRAG_HANDLES` loses `inspector-vertical` (the census DERIVES it); `PANE_MOVE_GRIP_IDS`, `PANE_MOVE_DROP_IDS` and `PANE_COLLAPSE_IDS` empty; the boot checks compare the COMPOSED census rather than a literal length |
| `tests/theme-control.test.ts` | the NINTH declared term (7) retires and the control-bar term's `2`s become `1`s: `POST_CENSUS`, the walk's totals and the attribution strings re-grain |
| `tests/unit/renderer-wiring/pane-node-map.test.ts` | `PM-1`/`PM-2`: the five tables are EMPTY and the composed census answers — the row's subject moves to that pair |
| `tests/e2e/modularity/subtraction.test.ts` | `M-28`'s pane domain: the foundation declares NO pane |
| `tests/integration/renderer-wiring/composed-census.test.ts` | `M-18(ii)`'s foundation-literal precedence has no literal left; the composed read is the only arm |
| `strata/modules.json` | `demo-envelope`'s endpoints fall by the inspector's ids and `demo-contents`' rise by them |
| the L1/L2/L3 pages | the inspector's author is the demo module; `demo-envelope`'s census loses its pane |

**THE CASCADE, MEASURED ON A FULL PASS AND THEN REVERTED** (`D-392`, this pass's second measurement). D1a was attempted in
the working tree and the suite was run: **17 rows in 12 files red**, and they are the real cost — not the four the first
table named. **THE CLASSES** (each row's SUBJECT, not a stale number):

| Class | Rows | What each owes |
|---|---|---|
| the registry's "a module claims a FOUNDATION id is refused" | `M-6b(ii)`, `M-17(iii)`, `R-2` | with no foundation PANE, the refusal's fixture must move to a still-declared id (a ZONE), or the arm retires with the reason |
| the creation repair's family and the boot's batch | `central-data/profile-file` (`D-5` too), `M-7(b)`, `ZC-5` | the fixtures assert the foundation's ONE pane is minted; the family's boot now mints the modules' |
| the nested address under a declared root | `ANC-1`, `ANC-3`, `ANC-4` | `['panes','pane-inspector',…]` is the fixture's root; it needs a module-declared pane or a different root |
| the replacement/composition fixtures | `M-25(i)/(ii)/(iii)` | their parent/forest fixtures stand under the inspector's node |
| the handles' census | `PS-1` | the authored strip's entry is the demo module's now |
| the boundary | `B-1` | the docs' declarations, at the end of the pass |

**SO D1a IS NOT A FOUR-ROW RE-GRAIN; IT IS A FIXTURE SWEEP WHOSE ROWS EACH NEED THEIR SUBJECT RE-READ** — and the tree was
reverted to green rather than left mid-sweep. **THE ATTEMPT'S CODE IS THE MAP**: the demo module's forest and declaration, the
envelope's removal (its `top` zone's children become `[]`), `DECLARED_PANE_IDS` empty, the five tables and the handle list,
the boot checks re-grained to "every RESOLVED node wired", the fixture merging every `ctx.graph` payload under its own parent
(this one is REQUIRED whatever else lands — the module records two now), and the four rows above. **`theme-control` PASSED
under the attempt** (61/61): its census counts the fixture's tree, and the inspector's nodes are counted through the module.

**WHY IT IS NOT STARTED IN THE SAME PASS AS ITS MEASUREMENT.** It is one atomic ownership change: a half-moved pane is a
duplicate author (`C-5`) or a census refusal, and the corpus's floor is a GREEN TREE at the reported commit. The measurement
above is this pass's deliverable; D1a is the next pass's one commit, and its rows are the four here.

### 3d. Withdraw — the existing path

`Runtime.withdraw(ids)` already takes a module's authored nodes; the composed strips and any focus mark are removed with
them, and the arrangement re-states the zone (`driveZoneArrangement`'s re-statement rule, `D-266`) with the pane gone.
**No second withdrawal path.**

## 4. The stages

| Stage | What lands | The battery | Exit |
|---|---|---|---|
| **A0 — the pane declaration's second instant** (`D-380`; **LANDED `D-389`**) | `paneDeclarationsOf(shape)` is the ONE derivation: the frame reads it from the last census reading, the reconcile rebuilds the `let` and re-runs every live module's shape (the add half), and `paneIds` unions it — so the realm's repair names a post-boot pane | **`M-18(ix)`**: the boot snapshot's turn is the row's own control (no pane, no strip), then the loaded row's derivation composes the template, the content and the census; total arms for an unloaded row and an absent shape | a post-boot pane is a pane — **and `AL-17b`'s rendered arm is LANDED (`D-390`)** — the battery's sixth boot, the only grant carrying `module`+`code` |
| **A — placement** (LANDED `D-381`) | the composed-set loop | **`AL-17`'s re-parent arm** on the BOOT module pane `pane-menus` — its control reds with the old loop and greens with the composed one; the post-boot `AL-17b` moved to A0 | D-7's placement arm closes for a boot module pane |
| **B1 (landed `D-383`), B2–B4 — the template** (see §3b) | the HOST-composed chrome + content slots (`B1`); the derived addresses (`B2`); the modules' forests narrow (`B3`); the docs (`B4`) | `M-18(v)`; `AL-17`/`AL-18`; the module rows | FR-07 item 1, as the template |
| **C — focus** (LANDED `D-391`) | the template's `is-focused` for every composed pane (no `focusable`), one member, the three clears (one at a time, withdrawal, re-parent) | **`F-1`–`F-3`** — the `AL-19` arm is NOT claimable (no MCP route moves DOM focus) and the rows fire the installed listeners instead | FR-07 item 3 |
| **D — re-scoped by `D-392`** | **D1** the foundation sheds `pane-inspector` (the demo module declares it content-only, `DECLARED_PANE_IDS` empties, the five literal tables and `PANE_DRAG_HANDLES`' last literal retire). **D2** a module-declared ZONE inside the stage: the demo module declares `gutter-zone`, authors its node and provider, declares `pane-a` in it, and the host templates it there — the missing piece is the composition's ORDER (zone → template → content). **D3** (LANDED `D-397`) the stage carries its own id and the `demo-contents` placeholder retires: the active tab's template and the modules that interact with it are the stage's contents | the existing batteries re-grained by D1/D2 (AL-1/AL-10/AL-13, theme-control, `PM-1`/`PS-1`), plus the new zone's row | FR-07 closed |

**Each stage is a renderer unit with its own commit and four legs.** The composition and the gesture are
`renderer-wiring`/`store-view-record`'s pages; the declaration grammar is `module-system`'s; the battery is `app-layout`'s.

## 5. What this plan does NOT do

- It does not add a store family, a new bridge member or a new MCP tool.
- It does not change the clamp, the one-commit rule, the drag's capture/focus re-take, or the arrangement's re-statement.
- It does not migrate the foundation's authored strips; their ids and signs stay.
- It does not touch the broker.

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[{"path":"strata/records/modularity-fr07-pane-completeness-plan.md","d":"D-398","why":"D1a is marked landed; D1b (the content-only shape) remains, then the close"},{"path":"demo/pane-drag-demo/demo.mjs","d":"D-398","why":"D1a's edit: the inspector's move, the empty foundation tables and the cascade's fixture re-grains"},{"path":"src/modules/demo/index.ts","d":"D-398","why":"D1a's edit: the inspector's move, the empty foundation tables and the cascade's fixture re-grains"},{"path":"src/renderer/renderer.ts","d":"D-398","why":"D1a's edit: the inspector's move, the empty foundation tables and the cascade's fixture re-grains"},{"path":"src/shared/demo-envelope.ts","d":"D-398","why":"D1a's edit: the inspector's move, the empty foundation tables and the cascade's fixture re-grains"},{"path":"src/shared/view-shape.ts","d":"D-398","why":"D1a's edit: the inspector's move, the empty foundation tables and the cascade's fixture re-grains"},{"path":"tests/e2e/modularity/subtraction.test.ts","d":"D-398","why":"D1a's edit: the inspector's move, the empty foundation tables and the cascade's fixture re-grains"},{"path":"tests/integration/central-data/ancestry.test.ts","d":"D-398","why":"D1a's edit: the inspector's move, the empty foundation tables and the cascade's fixture re-grains"},{"path":"tests/integration/central-data/declared-root.test.ts","d":"D-398","why":"D1a's edit: the inspector's move, the empty foundation tables and the cascade's fixture re-grains"},{"path":"tests/integration/central-data/profile-file.test.ts","d":"D-398","why":"D1a's edit: the inspector's move, the empty foundation tables and the cascade's fixture re-grains"},{"path":"tests/integration/central-data/value-arms.test.ts","d":"D-398","why":"D1a's edit: the inspector's move, the empty foundation tables and the cascade's fixture re-grains"},{"path":"tests/integration/declaration-registry/composed.test.ts","d":"D-398","why":"D1a's edit: the inspector's move, the empty foundation tables and the cascade's fixture re-grains"},{"path":"tests/integration/demo-contents/conversion.test.ts","d":"D-398","why":"D1a's edit: the inspector's move, the empty foundation tables and the cascade's fixture re-grains"},{"path":"tests/integration/menus-module/conversion.test.ts","d":"D-398","why":"D1a's edit: the inspector's move, the empty foundation tables and the cascade's fixture re-grains"},{"path":"tests/integration/module-system/pane-declaration.test.ts","d":"D-398","why":"D1a's edit: the inspector's move, the empty foundation tables and the cascade's fixture re-grains"},{"path":"tests/integration/module-system/replacement.test.ts","d":"D-398","why":"D1a's edit: the inspector's move, the empty foundation tables and the cascade's fixture re-grains"},{"path":"tests/integration/renderer-wiring/composed-census.test.ts","d":"D-398","why":"D1a's edit: the inspector's move, the empty foundation tables and the cascade's fixture re-grains"},{"path":"tests/integration/store-view-record/composed-domains.test.ts","d":"D-398","why":"D1a's edit: the inspector's move, the empty foundation tables and the cascade's fixture re-grains"},{"path":"tests/integration/store-view-record/crossing.test.ts","d":"D-398","why":"D1a's edit: the inspector's move, the empty foundation tables and the cascade's fixture re-grains"},{"path":"tests/unit/declaration-registry/registry.test.ts","d":"D-398","why":"D1a's edit: the inspector's move, the empty foundation tables and the cascade's fixture re-grains"},{"path":"tests/unit/renderer-wiring/pane-node-map.test.ts","d":"D-398","why":"D1a's edit: the inspector's move, the empty foundation tables and the cascade's fixture re-grains"},{"path":"tests/unit/renderer-wiring/preview-seat.test.ts","d":"D-398","why":"D1a's edit: the inspector's move, the empty foundation tables and the cascade's fixture re-grains"},{"path":"tests/unit/renderer-wiring/zone-collapse.test.ts","d":"D-398","why":"D1a's edit: the inspector's move, the empty foundation tables and the cascade's fixture re-grains"}]}
```
