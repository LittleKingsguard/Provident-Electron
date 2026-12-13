# Tile envelope retirement — design for one structure and one author

**Status:** IMPLEMENTED at `D-527` (branch `tile-layout`, not merged) · **Date:** 2026-12-12 · **Source:** the user's *"Continue"* after
phase 10; the last open refactor item (`D-512`, `D-517`, `D-519`, `D-520`).

The runtime tree is authoritative over axes, sizes, minima, chrome lanes, collapse, order, the set of structural nodes,
the arrangement's container axis and the chrome lane thickness. The **boot** structure is still authored by
`src/shared/demo-envelope.ts`, and the tree is a second description of it. `D-512`'s B choice kept the envelope as the boot
author because a module contribution cannot carry the strips' host bodies and a post-boot structural reload breaks
composition. This record designs the retirement of the **duplicated structural code** without that reload and without
moving the boot order.

## What is duplicated

The app root's structural children — `top`, the four chrome lanes around it, `arrangement`, the bottom lanes, `bottom` —
and the arrangement's children — `left`, its lanes, `stage`, the right lanes, `right` — are written as node literals in
`demo-envelope.ts`. The same ids, order and kind live in `src/modules/tiles/index.ts`'s `windowTree`. `TL-M3` pins the two
spellings to one structure; the duplication is now a guarded invariant rather than an unguarded one, but it is still two
authors.

## The options

**A. Structure-first runtime mint.** The envelope authors only the shell (app root, top bar, tabs row, overlay); the host
mints the structural nodes from the module tree before the pane composition. This is the strongest "one author", but it
moves the boot order (the pane composition must wait for the mint), needs the chrome handlers in the mint factory, leaves
the first frame an empty shell, and re-grains the authored-census rows that read `demoEnvelope()`'s nodes. High risk; the
design that previously tried a post-boot structural move was reverted.

**B. Shared tree + envelope builder (recommended).** Move the current tree to `src/shared/tile-tree.ts`; the `tiles`
module imports and publishes it (its `capabilities.tiles` is unchanged). `demo-envelope.ts` imports the same tree and
builds the structural nodes with the existing per-id factories, recursing over the tree's children. The shell stays
authored; the boot order is unchanged; the chrome handlers, the zone providers and the stage's carrier stay the same
functions. The hand-written structural **order and node list** retire; the nodes are the builder's output. The authored
census rows still see the same nodes.

**C. Build-time codegen of the structural literals.** A script imports the tree and emits the structural node literals into
a generated file (the `D-118` demo-bundle pattern). The envelope keeps its literals, generated. No runtime shared import;
more build machinery and a second generated artifact to keep current. It removes the duplication at build time but keeps
the envelope as a second author in the source tree.

## The recommended design (B)

### The one tree

`src/shared/tile-tree.ts` exports the current setup — the module's `windowTree` verbatim, with `DEFAULT_ZONE_SIZES` as its
zone figure. `src/modules/tiles/index.ts` imports it and keeps its manifest shape:

```ts
import { WINDOW_TREE } from '../../shared/tile-tree.js'
const manifest = { name: 'tiles', version: '1.0.0', capabilities: { tiles: [WINDOW_TREE] } }
```

The module still **declares** the layout; the shared constant is the data both the module and the envelope read. No
shared→modules import and no module→envelope import.

### The envelope builder

`demo-envelope.ts` keeps the shell (top bar, tabs row, app root, overlay) and the per-id presentation factories
(`zoneFormatProviderOf`, `zoneStripNodeOf`, `zoneCollapseNodeOf`, the zone/stage styles). A new private builder walks
`WINDOW_TREE`:

- **root**: the app root's children are the top bar, then `WINDOW_TREE.children` mapped in order. The virtual `window` is
  never a node.
- **layout**: the arrangement container (`id: arrangement`, `arrangementStyle`), its children mapped recursively.
- **zone**: the zone div with `css.id`/`props.id` and `zoneFormatProviderOf(id)`.
- **stage**: the stage div (`STAGE_ID`, `stageStyle`) with the measured-figures carrier; contributions still arrive under
  the stage id.
- **chrome**: `zoneCollapseNodeOf(id, zoneId)` for a collapse id, `zoneStripNodeOf(id, stripStyle)` for a strip id. The
  factory tables are the same; a new chrome id outside them is a build-time refusal (the tree's eight lanes are the host's).
- A stage's or zone's extra children (the stage carrier) are the factory's, not the tree's; the tree describes **tiles**,
  and the builder adds the host's instrument nodes at the ids it knows.

The builder returns the same node identities, classes, handlers and order the literals did. The app root's first child
(the top bar) and the demo shell's overlay sibling are the shell's and are not tiles.

### The rows and the census

- `TL-M3` becomes the builder's equality with the tree (it already reads the authored envelope against the module's tree).
- The authored census in `tests/theme-control.test.ts` reads `demoEnvelope()`'s nodes; the builder produces the same ids,
  classes and order, so the census figures and the delta terms are unchanged. If a node body moves, the census names it.
- `AL-1`/`AL-10`/`AL-12`/`AL-13` and the app-layout battery are the boot/rendered guard; the four legs and the battery stand.
- `src/modules/tiles/index.ts` gains the `src/shared/tile-tree.ts` import; its `TL-M1` tree is the same object.

### What stays

- The runtime structural turn (`D-522`) — mint/remove/reorder/report — is unchanged.
- The envelope still authors the shell and the per-id presentation; it no longer authors the structural **list**.
- The chrome handlers and the zone providers remain the same functions; no new mint factory is needed for the boot.
- The module remains a dependency of the demo and the declaration-only `tiles` module.

### Risks

- The builder must reproduce every node body exactly (classes, handlers, components, the stage carrier, the arrangement
  style). A missed node reds the authored census or `AL-1`; that is the guard, not a silent change.
- The tree's root is virtual; the builder's app-root children must keep the top bar first and the tree's order after it.
- The module's tree and the builder's input are the same object, so `TL-M3`'s two-spelling comparison becomes a tautology at
  the source level; the row's rendered/census readings still guard the builder.
- No boot-order, loading-frame or pane-composition change; the risk A carries is not taken.

## Not this design

- The structure-first runtime mint (A) and the build-time codegen (C) are recorded as the alternatives; neither is chosen.
- The envelope's shell code (top bar, tabs row, overlay) is not a tile tree and is not retired.
- The runtime add/remove design (`D-521`/`D-522`) and the paint reconciler are unmoved.

## Acceptance rows (to be written with the implementation)

- `TL-M5` (integration): the builder's structural subtree equals `WINDOW_TREE` by id, kind, order and chrome thickness.
- `TL-M3` re-read: the authored envelope and the module tree still describe one structure.
- The app-layout battery and the four legs remain the boot guard; `theme-control`'s authored census is the node-body
  guard.
