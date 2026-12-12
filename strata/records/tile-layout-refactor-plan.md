# Tile layout refactor — branch `tile-layout`, phase 1 (pure model) started

**Status:** IN PROGRESS on branch `tile-layout` (from `478a4e2`); phase 1 (the pure tile model and layout engine) landed.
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
window            vertical
├─ top            zone      size 80
├─ middle         layout    horizontal
│  ├─ left        zone      size 220
│  ├─ stage       stage     (undefined → the remainder)
│  └─ right       zone      size 180
└─ bottom         zone      size 60
```

At `1200×900`, the middle is `760` high; the stage is `800` wide and `760` high. `TL-1` pins this; `TL-3`/`TL-4` pin the
minimum/overflow rule; `TL-5` pins a nested axis; `TL-6` pins document order.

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

## Open decisions for phase 2/3

- The tile module's name (`tiles` vs `layout`) and whether `workspace` also requires it.
- Whether `size`/`minSize` are numbers in the module declaration or references to the panes/zones records (the current
  records are the live authority for a user's resize).
- How a user resize writes the tile `size` (the panes/zones record remains the agent route; the tile is the layout read).
- The root `window` tile's id and whether the Electron shell's own chrome is outside it.

## Acceptance (phase 1, landed)

- `TL-1` — the current setup lays out as `top 80 / middle 760 / bottom 60`, and `left 220 / stage 800 / right 180`, all
  spanning their parent's cross axis.
- `TL-2` — undefined siblings split the remainder.
- `TL-3` — a share below `minSize` gives the minimum and marks the parent overflow.
- `TL-4` — defined lengths over the parent overflow; no squeeze.
- `TL-5` — a nested tile's own axis governs its children.
- `TL-6` — `flattenTiles` is document order.

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[{"path":"strata/records/tile-layout-refactor-plan.md","d":"D-509","why":"D-509: the tile-layout refactor plan and phase 1"}]}
```
