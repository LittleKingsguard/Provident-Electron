# FR-07 — module-pane completeness (resize, placement, focus): the plan (`D-378`)

**Status:** PLAN, adopted at `D-378`, **amended at `D-379`** (the template owns the chrome) and **at `D-380`** (a post-boot pane's declaration has no second instant; **Stage A0** is added). **Nothing is implemented.** The three arms are the replica's `D-7` residuals, and FR-07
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

### 3b. Resize — the strip is part of the TEMPLATE, per composed pane (`D-379`)

FR-07 says *"the host composes the same affordance a foundation pane gets"*, and `D-379` states the stronger rule: **the
resize strip, the drag grip, the collage control, the status and the focus state are the pane TEMPLATE's** — the composition
that every module pane is populated INTO. **They are always present; a module cannot declare any of them absent.** The only
parts of a pane a module controls are its **title** and its **inner contents**, plus **whether to create a pane at all**.

- **No `resizable` member.** There is no `PaneDeclaration.resizable`; `resizable: false` is unrepresentable. The template
  composes the strip for every composed pane whose **placement** gives it an adjustable axis (`adjustableMemberNameOf`);
  a stage pane has no axis, and that absence is the TEMPLATE's rule, not the module's choice.
- **The composition** (`composePaneCensus`) mints the container, the head, the body, the collapse control, the grip, the
  status and the strip — the same node set a foundation pane carries — as a **foundation-authored node** with a derived,
  injective `resize-<paneId>` id. **A hand-written element would be outside the producing graph** (the UI authority,
  `AGENTS.md`).
- **The addressing** is `[...PANE_DRAG_HANDLES, ...composedStrips]` in `gestureAddressesOf`; the declared list and its signs
  stay (`PS-1`'s census); `attachHandle` runs at boot and after every recomposition/`replaceModule`, and
  `Runtime.withdraw` removes the strip with the pane's nodes.
- **The write is the pane record's** (`commitPane(<pane>, {width|height})`), the clamp and the one-commit rule untouched.

**Rejected**: a module-authored strip (the element is the graph's and FR-07 gives the host the composition); a
`resizable` opt-out (`D-379`: modules do not get to declare the chrome's absence).

### 3c. Focus — the template's state, one pane, no family (`D-379`)

**Every composed pane carries the focus state**, because it is part of the template, not a module opt-in: the container
receives `is-focused` and a `focus`/`blur` pair, and the renderer keeps **one** focused pane in a single member, cleared when
the pane is withdrawn or re-parented (the re-parent releases focus — the drag's own measured reason). **No `focusable`
member and no store family**: the state is presentation, and a family would make a transient durable.

### 3d. Withdraw — the existing path

`Runtime.withdraw(ids)` already takes a module's authored nodes; the composed strips and any focus mark are removed with
them, and the arrangement re-states the zone (`driveZoneArrangement`'s re-statement rule, `D-266`) with the pane gone.
**No second withdrawal path.**

## 4. The stages

| Stage | What lands | The battery | Exit |
|---|---|---|---|
| **A0 — the pane declaration's second instant** (`D-380`) | the renderer's `paneDeclarations`/registry's `declaredPaneIds` recompose from the LIVE census rows on an install, so `composePaneCensus` sees a post-boot pane and the view record's `paneIds` thunk admits its record (`panes-must-stand` no longer refuses it) | `M-18` extended: a post-boot declaration composes; the record's mint/read stands | a post-boot pane is a pane |
| **A — placement** | the composed-set loop; `AL-17b` (the module boot's six-group seed) | `AL-17b` (install a pane module; dispatch its drop; the record's zone/index moves and the node re-parents; withdraw restores) plus `AL-17` unmoved | D-7's placement arm closes for module panes |
| **B — resize** | the template's strip for EVERY composed pane (no `resizable`); the composed addressing; attach/recompose/withdraw | `AL-18` (a module pane's strip writes `width`/`height` through the record; a foundation pane's strip is unmoved; withdraw removes it) | FR-07 item 1 |
| **C — focus** | the template's `is-focused` for every pane (no `focusable`), one focused pane, the clear | `AL-19` (focus/blur, one at a time, withdraw clears) | FR-07 item 3 |
| **D — the docs** | the census rows (`resizable`/`focusable` in `module.list`), the L2/L3 pages, the L1 step, the ledger | the existing batteries | FR-07 closed |

**Each stage is a renderer unit with its own commit and four legs.** The composition and the gesture are
`renderer-wiring`/`store-view-record`'s pages; the declaration grammar is `module-system`'s; the battery is `app-layout`'s.

## 5. What this plan does NOT do

- It does not add a store family, a new bridge member or a new MCP tool.
- It does not change the clamp, the one-commit rule, the drag's capture/focus re-take, or the arrangement's re-statement.
- It does not migrate the foundation's authored strips; their ids and signs stay.
- It does not touch the broker.

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[{"path":"strata/records/modularity-fr07-pane-completeness-plan.md","d":"D-380","why":"the plan is amended: the post-boot pane declaration has no second instant; Stage A0 is added and the test route corrected"}]}
```
