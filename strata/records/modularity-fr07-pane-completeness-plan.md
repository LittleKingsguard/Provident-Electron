# FR-07 — module-pane completeness (resize, placement, focus): the plan (`D-378`)

**Status:** PLAN, adopted at `D-378`. **Nothing is implemented.** The three arms are the replica's `D-7` residuals, and FR-07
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
- **Withdraw**: disabling a module removes its strips, drops and arrangement; the zone re-states without the pane.

## 2. What stands today, arm by arm

| Arm | Today | Site |
|---|---|---|
| placement | the geometry already carries module panes and `nodeIdForPane` resolves them (`composedPanes`), but **the element loop is the foundation's `DECLARED_PANE_IDS`** — so a module pane's `zone`/`index` write paints and never re-parents | `driveZoneArrangement` (`src/renderer/renderer.ts:4689-4700`) |
| resize | **three fixed strips** (`gutter-affordance`, `menus-affordance`, `inspector-vertical`); `PANE_DRAG_HANDLES` is the whole addressing list; `attachHandle` is the second attach instant, but no module pane has a strip node to attach | `PANE_DRAG_HANDLES` (`renderer.ts:659-671`), `startGutterAffordance` (`:951`, `attachHandle` at `:1578`) |
| focus | no pane-focus family; `provident.focus` is a tab act | `docs/L1/modularity.md` `S-13`, `focus-model` |
| withdrawal | the pane composition removes a module's pane nodes; no strips/drops exist to remove | `replaceModule`/`Runtime.withdraw`, the census reconcile |
| declaration | `PaneDeclaration` carries `{paneId, zone?, width?, height?, head, body, constraints?, listeners?}` — **no `resizable`, no `focusable`** | `src/shared/types.ts`'s `PaneDeclaration` |

## 3. The decisions this plan takes

### 3a. Placement — the loop's set is the composed set (Stage A)

`driveZoneArrangement` takes the geometry already; its **element map** must loop `DECLARED_PANE_IDS ∪ composedPanes.keys()`
and keep `nodeIdForPane`'s stated `null` for a pane with no node. The desired sequence already filters by `elements.has`, so
an unresolved pane is still skipped (`D-174`). **No record, family or API moves**: this is the one loop's grain, exactly
FR-07 item 2.

**The test route is the real cost**: `AL-17` drives the foundation pane's drop dispatch on the app-layout page, and the
channel's `module.install` lives in the MCP harness. **Stage A's row needs ONE boot that both installs a pane module over
MCP and reads the rendered page** — or a page-level install route (none is lawful: the bridge's `module` member is the
MCP's). The plan names this as a small harness extension (`tests/e2e/harness/live-boot.ts` gains the page handle the
app-layout harness uses), not a product change.

### 3b. Resize — the strip is FOUNDATION-COMPOSED, per resizable pane (Stage B)

FR-07 says *"the host composes the same affordance a foundation pane gets"*; the UI authority (`AGENTS.md`) forbids a
hand-written element outside the producing graph, so the strip is a **foundation-authored node**, not a module's:

- `PaneDeclaration.resizable?: boolean` — default `true` for a zone pane, absent for the stage;
- the composition (`composePaneCensus`) mints `resize-<paneId>` (a **derived, injective** id; the pane id is already
  injective) as a strip node in the pane's container, with the axis the pane's zone selects
  (`adjustableMemberNameOf`, already the gesture's thunk);
- the affordance's list is extended by the composed strips: `PANE_DRAG_HANDLES` stays the **declared** foundation list
  (`PS-1`'s census), and `gestureAddressesOf` maps `[...PANE_DRAG_HANDLES, ...composedStrips]` — the strip's `paneId` is
  the record key, its `handleId` the derived node id, its `sign` `+1` for the right-edge reason the three entries carry;
- `attachHandle` is called at boot (after the census) and after every recomposition/`replaceModule`, exactly as the
  comment at `:2175` describes; `Runtime.withdraw` removes the strip with the pane's nodes;
- **the write is the pane record's** (`commitPane(<pane>, {width|height})`), the clamp and the one-commit rule untouched.

**Rejected**: a module-authored strip (FR-07's sentence gives the host the composition, and the UI authority puts the
element in the graph); a per-pane gesture implementation (the affordance already takes `addressing` and one `attach()`).

### 3c. Focus — renderer state, one pane, no family (Stage C)

`PaneDeclaration.focusable?: boolean` (default `false`), the pane's container gets `is-focused` and a `focus`/`blur` pair;
the renderer keeps one focused pane in a single member, cleared when the pane is withdrawn or re-parented (the re-parent
releases focus — the drag's own measured reason). **No store family**: FR-07's "the host keeps one focused pane" is a
presentation state, and a family would make a transient durable.

### 3d. Withdraw — the existing path

`Runtime.withdraw(ids)` already takes a module's authored nodes; the composed strips and any focus mark are removed with
them, and the arrangement re-states the zone (`driveZoneArrangement`'s re-statement rule, `D-266`) with the pane gone.
**No second withdrawal path.**

## 4. The stages

| Stage | What lands | The battery | Exit |
|---|---|---|---|
| **A — placement** | the composed-set loop; the harness's page handle for a module-pane row | `AL-17b` (install a pane module; dispatch its drop; the record's zone/index moves and the node re-parents; withdraw restores) plus `AL-17` unmoved | D-7's placement arm closes for module panes |
| **B — resize** | `resizable`; the foundation-composed strip; the composed addressing; attach/recompose/withdraw | `AL-18` (a module pane's strip writes `width`/`height` through the record; a foundation pane's strip is unmoved; withdraw removes it) | FR-07 item 1 |
| **C — focus** | `focusable`, `is-focused`, one focused pane, the withdrawal/re-parent clear | `AL-19` (focus/blur, one at a time, withdraw clears) | FR-07 item 3 |
| **D — the docs** | the census rows (`resizable`/`focusable` in `module.list`), the L2/L3 pages, the L1 step, the ledger | the existing batteries | FR-07 closed |

**Each stage is a renderer unit with its own commit and four legs.** The composition and the gesture are
`renderer-wiring`/`store-view-record`'s pages; the declaration grammar is `module-system`'s; the battery is `app-layout`'s.

## 5. What this plan does NOT do

- It does not add a store family, a new bridge member or a new MCP tool.
- It does not change the clamp, the one-commit rule, the drag's capture/focus re-take, or the arrangement's re-statement.
- It does not migrate the foundation's authored strips; their ids and signs stay.
- It does not touch the broker.

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[{"path":"strata/records/modularity-fr07-pane-completeness-plan.md","d":"D-378","why":"NEW - the FR-07 plan: placement over the composed set, the foundation-composed strip, focus as renderer state, and the four stages"}]}
```
