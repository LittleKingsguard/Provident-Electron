# Tile layout refactor — branch `tile-layout`, phase 1 (pure model) started

**Status:** IN PROGRESS on branch `tile-layout` (from `478a4e2`); phase 1 (the pure tile model and layout engine), phase 2
(the declaration, admission, the `tiles` module and the demo dependency) phase 3a (the host reads the active tree for
the zone axes/membership) phase 3b/B (the declaration-authoritative envelope with a runtime re-drive) and phase 3c (the min/overflow plan), phase 4a (the chrome reservation), phase 4b (the measured box sizes), phase 5a (the
collapsed-aware plan), phase 5b (the declared chrome lanes; literal absolute placement refused), phase 6a (the
parent-derived scroll axis, with a post-boot tree proven at the boundary) and phase 6b-1 (the declaration/envelope
consistency row), phase 6b-2 (the tree's runtime authority over the rendered structural order) and phase 7 (runtime
addition and removal of structural nodes) landed. The envelope's structural-code retirement remains open, blocked by the
boot order the B choice avoids; the add/remove design is `strata/records/tile-runtime-structure-design.md` and its
implementation is `D-522`, phase 8 (the structural turn's report on the app root) is `D-523`, phase 9 (the chrome lane's tree-owned thickness and
D-523's row re-grain) is `D-524`, phase 10 (the arrangement's own axis) is `D-525`, phase 11 (the envelope retirement design) is `D-526`, its implementation is `D-527`, and phase 12 (the occupied-stage refusal and the revisioned mint layer) is `D-528`.
**Source:** the user's 2026-12-12 direction — panes, zones and stages become tile subtypes; tiles nest; the current setup
becomes a module separate from and a dependency of the demo.

## The model

- A **tile** has an `id`, a `kind` (`pane` | `zone` | `stage` | `layout`), an optional `axis` (`horizontal` = children
  order left-to-right, `vertical` = top-to-bottom), an optional `size` and `minSize`, and ordered `children`.
- A tile's **size** is its length along its **parent's** axis. Every tile spans its parent fully on the other (cross) axis.
- The **window** is the root tile; its `axis` is the top level.
- At each parent: children with a defined `size` claim it first; the undefined siblings share the remainder equally. A
  child whose share is below its `minSize` takes the minimum instead, and the parent then **overflows and scrolls** rather
  than squeezing the child.
- The layout is pure (`src/shared/tiles.ts`): `layoutTiles(root, viewport)` answers `TileBox`es with `x/y/width/height`,
  an `overflow` flag and the ordered children; `flattenTiles` is document order. No DOM, no runtime, no store.

## The current setup, mapped

```
window                vertical
├─ top                zone      size 140
├─ top-collapse       chrome    size 14
├─ zone-top-horizontal chrome   size 14
├─ middle             layout    horizontal, minSize 240
│  ├─ left            zone      size 120
│  ├─ left-collapse   chrome    size 14
│  ├─ zone-left-vertical chrome size 14
│  ├─ stage           stage     (undefined → the remainder), minSize 320
│  ├─ zone-right-vertical chrome size 14
│  ├─ right           zone      size 90
│  └─ right-collapse  chrome    size 14
├─ zone-bottom-horizontal chrome size 14
├─ bottom             zone      size 60
└─ bottom-collapse    chrome    size 14
```

At `1200×900` the eight `14px` chrome lanes reserve `56` on the root and `56` on the row, so the middle is `644` high and
the stage `934` wide, `644` high. The four zone sizes are
`DEFAULT_ZONE_SIZES` (`top 140`, `bottom 60`, `left 120`, `right 90`), the record's own defaults — the declaration states the
same defaults and the record remains the live authority. `TL-1` pins this; `TL-3`/`TL-4` pin the
minimum/overflow rule; `TL-5` pins a nested axis; `TL-6` pins document order.

## Phase 2 — the declaration, the module and the dependency (`D-510`)

- `ModuleCapabilities.tiles` carries `readonly TileDeclaration[]`; `admitTiles` judges ids (module namespace, unique across
  the tree), kinds, axes (required when children exist), finite non-negative sizes, depth ≤ 16 and nodes ≤ 512, answering
  `tiles-malformed` with its subject. The MCP projection keeps the roots by shape for the census.
- `src/modules/tiles/index.ts` is a declaration-only manifest (`version 1.0.0`) whose tree is the setup above; its zone
  sizes are read from `DEFAULT_ZONE_SIZES` (the record's own defaults), the stage floor is `320`, the row floor `240`.
- `src/modules/demo/index.ts` declares `requires.modules: [{name:'tiles', versionRange:'1.0.0'}]`.
- `scripts/build-foundation.mjs` and `tests/unit/foundation-build.test.ts` require the `tiles` artifact alongside `menus`
  and `workspace`; the foundation build still excludes only `demo`.
- `TL-M1`/`TL-M2` prove the module's tree and the malformed refusals. **The host applies no box yet**: the envelope still
  paints the current structure; phase 3 moves it.

## Phase 3a — the host reads the active tree (`D-511`)

`activeTileRoot(shape)` selects the last LOADED module's `window` root (else its first root). `zoneSizingsOf(root, sizeOf)`
walks the tree and answers each zone's fixed member from its PARENT's axis (`height` under a vertical parent, `width` under
a horizontal one) and the record's own `size` — a sizeless record is omitted, never defaulted. `driveLayoutRegions` now
takes its zone axis and membership from that tree when one is active, and keeps the foundation's four-axis table when no
tree is present. The record is still the only figure; the tree decides the structure. `TL-7`/`TL-8` pin the selection and
the sizing. The stage/arrangement still take the flex remainder and the strips still carry their 14px lanes, so the
absolute-box conversion and chrome re-homing are phase 3b/4.

## Phase 3b/B — the declaration-authoritative envelope (`D-512`)

The user chose **B** over the bootstrap move: the envelope keeps the structural nodes for the boot, and `capabilities.tiles`
is the single layout authority. `tileLayoutKey(root)` is a canonical identity over ids/kinds/axes/sizes/minimums/child
order; the renderer keeps the last key and, when the active tree's key moves on a census delivery, re-runs
`driveLayoutRegions` at that instant. A re-sent census with the same tree is a no-op. The chrome (strips/collapse
controls) stays host-side, so the `window.provident` bodies never enter a module; the module's declaration can change a
zone's axis/size/children at runtime and the host follows.

**The structural-node move was attempted and reverted**: a `tiles` client contribution is refused by `admitSource` when it
carries the strips' host bodies (`window.provident`), and a post-boot structural contribution reloads the runtime after
content/style composition (the e2e `M-7`/`M-8`/`M-9` regressions). B avoids both: the envelope owns the boot nodes, the
declaration owns the layout, and the runtime re-drive is the adaptability.

## Phase 3c — the min/overflow plan (`D-513`)

`resolveTileTree(root, sizeOf)` replaces a zone's declared size with the record's live figure (a sizeless record stays
undefined); `tileMinsOf` names every undefined tile's self-declared minimum on the member its parent's axis fixes;
`tileOverflowOf` lays the resolved tree out on the viewport and names the parents whose children exceed their axis;
`tileLayoutPlan` returns all three. `driveLayoutRegions` applies the stage's `min-width`, the arrangement's `min-height` and
`overflow:auto` when its row overflows, and the app root's `overflow:auto` when the window's column overflows. The
arrangement now authors the id `arrangement` (`D-513`), the first reader it has ever had; the theme census's root-order row
moves with it. The normal window writes the same base styles it already met, so the rendered layout is unchanged; a tight
one scrolls.

## Phase 4a — the chrome reservation (`D-514`)

`TileDeclaration.reserved` is the total host-owned chrome length along a layout tile's CHILD axis. The layout engine
subtracts it before splitting the children, so the content boxes and their overflow are measured against the room the
content actually has; the chrome itself remains the host's nodes. The module tree reserves `56` on the root (the four
14px strips/collapse lanes) and `56` on the arrangement (its four). At `1200×900` the row is `644` high and the stage `934`
wide, and the min/overflow plan now accounts for the lanes. `TL-11` and `TL-M1` pin it.

## Phase 4b — the measured box sizes (`D-515`)

`tileLayoutPlan.boxes` carries the laid-out tree. `driveLayoutRegions` measures the STRUCTURAL AREA — the app root's
client height minus the `top` zone's offset from it — rather than the whole window, and applies the arrangement's exact
height and the stage's exact width as the flex items' basis (`flex: 0 0 <box>`). The authored child order and the chrome
reservations supply the placement; the exact sizes supply the geometry. In a layout-less realm the measurement is absent,
so the exact sizes are skipped and the window fallback keeps the previous flex behaviour. `TL-12` pins the box values;
the app-layout e2e (19/19) and the full suite are green.

## Phase 5a — the collapsed-aware plan (`D-516`)

A zone's record `size` is the EXPANSION's memory, not the collapsed rail's box. The plan's `sizeOf` now answers `0` for a
zone the collapse derivation says is collapsed; the zone paint still writes `auto`/`hidden` and no figure, and the plan's
exact arrangement/stage sizes are computed against the room the collapsed rail actually leaves. `TL-13` pins it; the
app-layout e2e remains 19/19 (the AL-10 no-figure rule is untouched). This is the prerequisite the absolute placement
needed: the plan can now describe the collapsed boxes without writing the record's figure over them.

## Phase 5b — the declared chrome lanes (`D-517`)

`TileKind` gains `chrome`: a leaf lane the host paints. The module tree now declares all eight strips/collapse controls at
their real positions and `14` thick, so the tree states the chrome's order and thickness instead of the scalar `reserved`
that could drift from the envelope's markup; the scalar stays for a tree that cannot name its lanes (`TL-11`) and is no
longer used by the shipped tree. `admitTiles` refuses a chrome tile with children. **Literal `position: absolute` was
refused**, not deferred: a collapsed zone's extent is `auto` (the head row's own thickness), which is precisely what
`AL-10` requires, and no pre-layout plan can know it; an absolute write would replace it with `0` or the record's expansion
memory, and a measure-after-layout pass would be a second geometry authority beside the flex flow. The tree therefore
declares order and lengths, the host's flex flow computes the live extents, and the exact arrangement/stage flex bases
(`D-515`) and the min/overflow members (`D-513`) cover the declaration facts. `TL-14` pins declared lanes to the same
`644`/`934` boxes as the reservation; the app-layout e2e stays 19/19.

## Phase 6a — the parent-derived scroll axis, and the post-boot tree at the boundary (`D-518`)

`TileZoneSizing` gains `scroll`, the arrangement axis and the fixed member's inverse, derived by the same walk that
derives the member; `driveLayoutRegions` uses it when a live tree names the zone and keeps `LAYOUT_ZONE_AXES` only as the
no-tree fallback. The boot writes the same values the static table carries, so nothing visible moves; a runtime tree that
re-parents a zone now writes the right scroll with the right member. The new battery row `AL-17c` proves the re-drive at a
process boundary: it installs a probe module after boot whose `capabilities.tiles` is a horizontal `window` over `top` and
`bottom`, and reads the `top` zone's painted style as `width: 140px; overflow-y: auto` with the boot's `height` and
`overflow-x` gone. The row shares `AL-17b`'s `late` boot and grant, so the battery's six-boot economy stands and it reads
20/20. `TL-15` pins the derivation (and the plan's copy), `TL-8` both axes on the boot tree, and `TL-M1` the shipped
declaration's agreement with the host's four-axis table.

## Phase 6b-1 — the declaration/envelope consistency row (`D-519`)

While the envelope still authors the boot nodes (`D-512`), the tree and the envelope are two spellings of one structure.
`TL-M3` reads both: it filters the envelope's authored nodes to the tile ids and asserts the same order, exactly one author
per id, and each chrome lane's declared `size` equal to its authored `flex: 0 0 <size>px`. No source or bundle changes; the
row is the invariant a later derivation (phase 6b-2) must preserve, and it makes the duplication safe to carry until the
bootstrap-order design lands.

## Phase 6b-2 — the tree's runtime authority over the rendered order (`D-520`)

`redriveTileStructure` runs on a tile-key change, before the paint, and walks the tree. For each layout tile it reads the
rendered child sequence (`app-surface` for the virtual `window` root, the tile's own id otherwise) and, where that sequence
disagrees with the declared children that resolve a node, re-anchors every present child in the declared order with the
engine's `move` — the all-or-nothing rule the pane arrangement already measured, because an authored rank can outrank a
fresh anchor. Agreement costs nothing; an unreadable parent or a child with no element moves nothing. At boot the envelope's
order is the tree's, so nothing moves. `AL-17c`'s second arm updates the probe to a tree whose strip precedes `top` and reads
the flipped rendered order with the axis paint intact. Adding or removing a structural node still needs the bootstrap-order
design; full envelope retirement remains open (`D-512`, `D-517`, `D-519`).

## Verification at this head (2026-12-12)

The refactor is functionally complete on branch `tile-layout`: the tree is the layout authority over zone axis and
membership, chrome lanes, minimums and overflow, the collapsed extent, the measured arrangement/stage sizes, and the
rendered structural order; the envelope remains the boot-time node author (the B choice). The readings:

| Leg | Reading |
|---|---|
| `npm test` | **3,496 passed / 2 skipped of 3,498**, zero red |
| `npm run typecheck` | `0` errors |
| `npm run typecheck:tests` | `0` errors |
| `npm run build` | exit `0` |
| `tests/e2e/app-layout` | **21/21**, including `AL-17c`'s two arms (post-boot tree re-drives the axes and the rendered order) and `AL-17d` (runtime mint, detach, re-attach and the two refusals) |
| `npm run battery` | **184 checks, 0 failures** |
| `npm run panes` | **7/7** (`P-1`…`P-7`) |
| `npm run crossings` | 28 rows, **10 failures** — all in the store-crossing family (`X-1`/`X-2`/`X-4`/`X-8`, `V-1`/`V-4`/`V-5`/`V-7`/`V-8`/`V-10`); none names a tile, zone, stage or layout row. The observed `panes` family carries the four zones plus `gutter-zone`, so the layout is present; the reds are the realm/mem-vs-profile state the render-store migration (`D-359`…`D-362`) left for their own unit |
| `npm run divergence` | red before the app runs on Node 26: `src/shared/demo-envelope.ts` imports `./app-branding.js`, which Node's type stripping resolves literally rather than to the `.ts` source. With a temporary `.js`→`.ts` resolver hook (not a repo file) the leg proceeds and reds at the DOM-shim host's `provident.dispatch` for `inc`, which is authored by the `demo` module (`D-328`) and is not composed into the module-less battery host. Both are pre-existing and harness/leg-owned, not the tile work |
| `npm run ui` | cannot take a measurement: its `§5` precondition requires `npm run divergence` green, which the paragraph above explains |

The refactor's named items are landed: the envelope's structural **list** is now the shared tree's, only the shell and
the per-id node bodies remain authored, and the stage-with-pages limit is a named refusal. `docs/L1/app-layout.md` is owed
the `AL-17c` and `AL-17d` entries by its own layer.

## Phase 7 — runtime addition and removal (`D-521` design, `D-522` implementation)

The design record `strata/records/tile-runtime-structure-design.md` chooses a live `layer-apply` mint (`layerId:
tile:<id>`, idempotent) plus a `detach` removal, over a document reload (the `D-512` measured failure) and over pre-declared
spare nodes. `tileStructuralDiff` (pure) answers the present-only removals deepest-first, the missing mints parents-first,
and the named refusals; `tileNodeOf` is the one authored shape; `syncTileStructure` batches the detach/mint/reorder and
then paints. Ownership is the boot ids union the host's minted ids, with the parent map that lets a dropped id still be read
as present. The implementation answered the design's questions: the generic zone form is the sheet's existing
`pane-in-stage`; a declared `pane` tile is refused (`tile-pane-host`); `detach` is measured as absent through the parent
list; one batch render suffices. The **paint** is the reconciler — a module update's document reload can wipe minted nodes
while the tree key stands, so every committed layout paint runs the structural turn; the diff is empty when the tree and
the rendered structure agree. **`TL-16`** pins the diff and its five refusals, **`TL-M4`** the factory shapes, **`AL-17d`**
the mint/detach/re-attach and the occupied-zone and unknown-chrome refusals; the app-layout battery is 21/21. A stage with
contributed pages is still the design's open limit (not exercised by the row).

## Phase 8 — the structural turn's report (`D-523`)

`tileStructuralReport` projects the diff as `remove=<ids>;mint=<ids>;refused=<reason:subject,...>`, and the structural
turn writes it to the app root's own `props.tile-structure` in the same batch as the moves and the paint. No new node, no
new census row: an agent reads `provident.get_node_state` and sees why a tree change was refused. `TL-17` pins the
formatter; `AL-17d` reads the property at the landed turns — a detached boot tile and the minted marker, then
`tile-zone-occupied:top` and `tile-chrome-unknown:weird-lane`. The applied lists are turn-scoped (a later idle paint
rewrites them empty), so the row reads them at the landed render.

## Phase 9 — the lane thickness and the report re-grain (`D-524`)

The layout paint walks the tree's `chrome` tiles and writes each lane's `css.style` from `tileNodeOf`: the same
`flex: 0 0 <size>px` and cursor the mint factory uses. The boot lanes re-state `14`; a runtime `20px` reaches
`zone-top-horizontal` (`AL-17d`'s fifth arm). D-523's applied-list claim is re-grained: the turn's `remove`/`mint` lists are
timing-dependent across a module update's document reload, so the row reads the stable **refusals**
(`tile-zone-occupied:top`, `tile-chrome-unknown:weird-lane`) while `TL-17` pins the formatter's three lists. The root's
axis is deliberately not painted onto the app root (the top bar is outside the tile tree); the arrangement's runtime axis
flip stays a stated limit.

## Phase 10 — the arrangement's own axis (`D-525`)

The arrangement's paint composes `flex-direction` from the declaration's own `axis` in the same whole-value write as its
exact height, minimum and overflow; a leaf layout is skipped and the root's axis stays the shell's. The boot states `row`
(unchanged); `AL-17d`'s sixth arm flips the arrangement to `vertical` with the boot `left`/`stage`/`right` children and reads
`flex-direction: column`. The zone members follow the new parent axis (`D-518`). A future second container would want the
generic orientation block; the current envelope's one non-root layout is the arrangement.

## Phase 11 — the envelope retirement (`D-526` design, `D-527` implementation)

The tree moved to `src/shared/tile-tree.ts`; the `tiles` module imports and publishes it, and `demo-envelope.ts` builds the
app root's structural children and the arrangement's from the same tree with `structuralNodeOf`/`structuralChildrenOf`.
The layout is the arrangement container, a zone takes the parent-axis style and its provider, the stage carries the measured
carrier, and the chrome lanes are the existing factories selected by id suffix. The shell stays authored; the boot order,
the chrome handlers, the zone providers and the authored census are unchanged. The hand-written structural list and order
are gone. `TL-M3` keeps the two spellings one structure, `TL-M5` pins the builder's per-kind shapes, and the app-layout
battery (21/21) and `theme-control` (61/61) are the boot/node-body guard. The runtime structural turn and its paint
reconciler are unmoved.
## Phase 12 — the occupied stage and the revisioned mint (`D-528`)

A stage with contributed pages is refused removal (`tile-stage-occupied`): the renderer marks it occupied when its node has
more than the measured carrier or a stage pane is present, and the diff refuses it like a populated zone; an empty stage
stays removable. The stage refusal exposed a re-mint defect: a detached node's `layer-apply` layer id outlives it, so a
same-id re-mint is a no-op. The mint now revisions its layer id (`tile:<id>:<n>`) and the component binding on the same
suffix, the pipeline's own pattern; a detached id re-mints. `TL-18` pins the refusal/removal, `AL-17d` reads the refusal in
the report, and the app-layout battery is 21/21.

## The Electron legs cleaned (`D-530`)

The three pre-existing reds the branch had been reporting are re-grained or fixed on their own terms: the **divergence**
leg resolves its direct TS imports, composes the sample's authored forest into the shim, and compares the shared authored
subtree as a subset with the module/host delta declared (`R13 9/0`, EXT 4/0); the **UI** leg's two live boots omit
`--in-process-gpu` and take its measurement (`UI 12/12, R0-R4`); the **crossings** leg reads the realm/view model — the boot
settle, the rendered page display, the active error row, `{height}` for `commitPane`, `top` for `commitZones`, the four
zones' defaults, and the profile's realm image — (`28 rows, 0 failures`). The four legs, `battery` and `panes` stand.

## The module boundary

- A new foundation module, **`tiles`**, owns the structural tile tree (the top/middle/bottom and left/stage/right bands) and
  declares it as `capabilities.tiles`. The **demo** declares `requires.modules: [{name:'tiles', versionRange:'…'}]`; the
  demo's stage pages continue to contribute under the stage tile.
- The existing **`workspace`** module keeps the pane/zone content and chrome (gutter, inspector, resize/collapse); the tile
  tree names the zone/pane ids and the host binds them by id. The `tiles` module is the layout authority; `workspace` is
  the pane content authority. Neither authors the other's nodes.
- The foundation's `demo-envelope` stops authoring the structural zone/stage tree in the integration phase; it authors the
  generic root/window tile host. The foundation build keeps `tiles` (and `workspace`, `menus`) when the demo is excluded.
- **No hand-written DOM**: the host computes `layoutTiles` and writes each tile's box through the graph (`css.style` /
  record), so `provident.dispatch` / `get_rendered_html` / `get_markdown` still see every tile.

## Phases

1. **Pure model** (this commit): `src/shared/tiles.ts`, `tests/unit/tiles.test.ts`, the current setup's boxes. No app
   integration, no module yet.
2. **Declaration and admission**: `capabilities.tiles` in the shared contract, an admission/parse projection (ids, axis,
   size/minSize, nesting, duplicate ids), `src/modules/tiles/index.ts` declaring the tree above, and the demo's `requires`
   entry. The host carries the declaration in the census; the envelope still renders until phase 3.
3. **Host application and conversion**: the host computes the tree's boxes from the window extent and writes them as graph
   state; the structural nodes move out of `demo-envelope` into `tiles`; the stage/zone/pane records and the drag/collapse
   controls map to tile `size`/`minSize`; the stage's pages remain the demo's contribution.
4. **Retire the old layout path**: remove the zone/pane/stage sizing code it replaces, update the e2e/legs (panes, display),
   the guide and the records; all four legs plus the Electron legs green.

**Superseded by the B choice**: steps 3's structural-node move and step 4's layout-path retirement are not this branch's
plan. The envelope keeps the boot nodes and `capabilities.tiles` is the layout authority (`D-512`); the declaration now
describes the chrome lanes too, and literal absolute placement was refused because a collapsed zone's extent is
content-derived (`D-517`). Retiring the envelope's structural code stays open until a bootstrap-order design replaces it.

## Open decisions for phase 2/3

- The tile module's name (`tiles` vs `layout`) and whether `workspace` also requires it.
- Whether `size`/`minSize` are numbers in the module declaration or references to the panes/zones records (the current
  records are the live authority for a user's resize).
- How a user resize writes the tile `size` (the panes/zones record remains the agent route; the tile is the layout read).
- The root `window` tile's id and whether the Electron shell's own chrome is outside it.

## Acceptance (phase 1, landed)

- `TL-1` — the current setup lays out as `top 140 / middle 700 / bottom 60`, and `left 120 / stage 990 / right 90`, all
  spanning their parent's cross axis.
- `TL-2` — undefined siblings split the remainder.
- `TL-3` — a share below `minSize` gives the minimum and marks the parent overflow.
- `TL-4` — defined lengths over the parent overflow; no squeeze.
- `TL-5` — a nested tile's own axis governs its children.
- `TL-6` — `flattenTiles` is document order.

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[{"path":"strata/records/tile-layout-refactor-plan.md","d":"D-530","why":"D-530: the Electron legs cleaned"}]}
```
