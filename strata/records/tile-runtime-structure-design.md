# Tile runtime structural changes — design for adding and removing structural nodes

**Status:** IMPLEMENTED at `D-522` (branch `tile-layout`, not merged) · **Date:** 2026-12-12 · **Source:** the user's choice of
*"Design add/remove nodes"* after `D-520` and the branch's verification record (`CH-260`).

The tree is authoritative over zone axis and membership, chrome lanes, minima and overflow, the collapse extent, the
measured arrangement/stage sizes and the rendered structural order. It is **not** authoritative over the SET of structural
nodes: the envelope authors them at boot, so a tree that declares a new id has no node to size or move, and a tree that
drops an id leaves its node standing. `D-512`/`D-517`/`D-519`/`D-520` name this as the one blocked capability. This record
is the design for closing it; it writes no source and no test.

## What the code gives us (measured at this head)

- **A live mint exists.** `Runtime.applyCommand` passes `layer-apply` through with `{target, layerId, sourceName, decls,
  mutation, nodes}`; it mints a flat forest under a target, registers the per-node origin layer, and **re-applying the same
  `layerId` is a no-op**. `component-bind` attaches a provider/consumer binding to a live node; `move` re-parents; `detach`
  and `destroy` exist. `src/renderer/render-pipeline.ts` uses exactly this sequence for its incremental mints
  (`layer-apply` → `component-bind` → `move`), and its `withdraw` uses `destroy`.
- **The document-load path is the one to avoid.** `Runtime.contribute`/`replace`/`withdraw` compose the authored document and
  reload it. `D-512` measured why that is not the runtime path: a reload tears the graph down and re-composes module content
  and styles after the point the boot established them.
- **The pane records are the pane set.** `driveZoneArrangement` moves a pane into the zone its record names. A zone with
  panes is therefore not a free structural node; its removal would orphan or destroy live panes.
- **The chrome is the host's.** The four strips and four collapse controls are keyed by id in `ZONE_DRAG_HANDLES` and the
  collapse tables. A new chrome id has a box but no gesture.
- **A zone's form is a class.** The four zones provide `pane-in-top` … by a `component` value; the sheet keys its zone
  blocks on those classes. A new id has no class.

## The options

**A. Live mint + detach (recommended).** `layer-apply` mints the missing nodes, `component-bind` gives a zone its generic
form, `detach` removes a node without destroying its subtree, and `move` re-attaches and orders. No document reload. Needs
host-side node factories, an ownership set and named refusals.

**B. Document reload.** Compose the new envelope and `contribute`/`replace` it. Simple to author, but it reloads the graph
and loses the boot's composition, focus and scroll — the failure `D-512` already measured. Rejected.

**C. Pre-declared spare nodes.** Author a superset of structural nodes and toggle them. Avoids minting, but caps the
structure at what was authored, adds dead nodes, and cannot adapt to a tree's ids. Rejected.

## The recommended design

### Ownership

`tileOwnedIds` is the boot envelope's structural ids (the `tiles` module's ids) **union** every id the host minted. Only an
id in that set may be removed. The top bar, the tabs row, module-contributed nodes and pane nodes are never in the set. The
set does not shrink on removal, so a re-declared id is lawful and re-attaches. The host keeps two sources: `authored`
(the boot ids, whose nodes are in the document) and `minted` (the ids its own layers created); the diff reads the union.

### The node factory

`tileNodeOf(tile)` answers the authored data shape of the kind:

| Kind | Shape |
|---|---|
| `layout` | `div`, `css.id`/`props.id`, `display: flex`, `flex-direction` from the axis |
| `zone` | `div`, `css.id`/`props.id`, the arrangement-axis overflow; `component: {reference: 'zone-format', value: ['pane-in-zone']}` for a new id, the existing class for the four |
| `stage` | `div`, `css.id`/`props.id`, `flex: 1 1 0`, `overflow: auto` |
| `chrome` | the four host lanes only: `div`, `css.id`/`props.id`, `flex: 0 0 <size>px`, the lane's cursor; a new id is refused |

The host authors this as data and the engine renders it, which is the UI authority's shape. No hand-written DOM.

### The diff

`tileStructuralDiff(tree, rendered, owned, paneZones)` answers three ordered lists:

1. **remove** — owned ids no longer declared, **deepest first**. Refused where a pane record names the zone
   (`tile-zone-occupied`) or the id is a host chrome lane (`tile-chrome-host`).
2. **mint** — declared ids with no rendered node, **parents first**. Refused where the parent is absent
   (`tile-parent-missing`) or a chrome id is outside the host's four (`tile-chrome-unknown`).
3. **keep/order** — the present ids, which the existing `redriveTileStructure` move pass states.

### The turn

On a tree-key change, inside one `beginBatch` … `endBatch` (one render):

1. **remove** — `detach` each refused-free subject, deepest first;
2. **mint** — `layer-apply` each missing node under its parent with `layerId: tile:<id>`, then `component-bind` a zone's
   provider, then `move` each child under its authored parent;
3. **reorder** — `redriveTileStructure`'s move pass (`D-520`);
4. **end the batch**, then **paint** (`driveLayoutRegions`) and re-drive the panes.

A same-tree census does nothing. Every refusal is a value in the turn's report and a console warning, never a throw.

### Removal semantics

`detach`, not `destroy`. A removed structural node keeps its registered subtree — panes, contributed stage pages — so a
later tree that re-declares the id re-attaches it with `move`. This is what makes removal reversible without re-running the
pane composition. A zone named by a pane record is **not removable**; an empty zone, an EMPTY stage and a layout are. A stage with contributed
pages is refused like a populated zone (`tile-stage-occupied`, `D-528`). A host chrome lane is not removable.

### Limits, stated

- A new zone wears `pane-in-zone`; it does not get a generated class. The sheet must carry that generic rule (one authored
  CSS addition, not a write per zone).
- A new stage is empty; a module can contribute to it by id if it knows the id.
- A new chrome lane is refused; the four host lanes are the chrome.
- A structural change re-renders and may drop focus or scroll; the design accepts and records it (the pane arrangement
  already blurs a moved pane, `D-391`).
- Pane composition is not re-run for a new zone; panes move in through their records and `driveZoneArrangement`.

### Risks the implementation must measure

- **Layer idempotence.** `layerId: tile:<id>` is the identity; the same id must never mint twice, and an id must never be
  reused for a different kind.
- **Out-of-tree nodes.** A `detach`ed node stays registered. `elementForNodeId`, the pane loops and the paint must treat an
  out-of-tree node as absent; a row must prove that a detached zone's panes do not keep a live paint address.
- **Boot nodes re-added.** A boot-authored node removed by `detach` is re-attached by `move`, never re-minted; a second mint
  would be a duplicate id.
- **The runtime surface.** `TabsPageRuntime` gains optional `beginBatch`/`endBatch`; the `layer-apply`/`detach` arms travel
  through `applyCommand`'s record, as `move` and `state-slice` already do.

## Acceptance rows (to be written with the implementation)

- `TL-16` (unit): the diff's remove/mint/keep order and the three refusals (`tile-zone-occupied`, `tile-chrome-unknown`,
  `tile-parent-missing`), over a tree pair and a pane-zone set.
- `TL-M4` (integration): the factory's shapes for `layout`/`zone`/`stage`/`chrome`, including the generic zone binding.
- `AL-17d` (e2e): a post-boot tree with a fifth empty zone mints it in its declared place; a tree without it detaches it;
  re-declaring returns it; a populated zone's removal is refused; an unknown chrome id is refused. The row shares
  `AL-17c`'s `late` boot and grant.
- `AL-1`/`AL-10`/`AL-17c` remain the regression rows for the boot skeleton, the zone paint and the two existing runtime
  arms.

## What this does not do

- It does not retire the envelope's structural code; the envelope stays the boot author.
- It does not generate a class per new zone.
- It does not re-run pane composition for a new zone.
- It does not add gestures to a new chrome lane.
- It does not make `destroy` the removal path; `destroy` is the pipeline's for module-owned mints, and a structural tile's
  subtree is the host's to keep.

## Open questions for the implementing layer

1. Is `pane-in-zone` the right generic class, or should a new zone use `pane-in-stage`'s form until the design names one?
2. Does `detach` leave the node's element readable by `elementForNodeId` at this engine pin? The row must measure it before
   the loops rely on absence.
3. ~~Should a stage with contributed pages be removable at all, or refused like a populated zone?~~ ANSWERED at `D-528`:
   refused (`tile-stage-occupied`).
4. Is the batch's one render enough for a mint that also moves children, or does the engine need the pipeline's exact
   `layer-apply` → bindings → moves order per node?
