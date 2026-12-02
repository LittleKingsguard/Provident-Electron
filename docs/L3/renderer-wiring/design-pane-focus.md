# L3 — `renderer-wiring`: the pane's focus — one member, one mark, and no family

- **Layer:** L3 · **Module:** `renderer-wiring` · **Unit:** `modularity` (FR-07 item 3, Stage C) · **Branch:** `main` · **Rev:** 1 —
  **NEW** (`D-391`): the template's focus state — `focusPane`/`blurPane`/`installPaneFocus` and the one member, with `F-1`…`F-3`.
- **Inputs:** `docs/L1/modularity.md` §3 `S-18`; the plan `strata/records/modularity-fr07-pane-completeness-plan.md` §3c/§4;
  `src/renderer/renderer.ts` (`composedPanes`, `nodeIdForPane`, `applyCommand`'s `state-slice`, `driveZoneArrangement`);
  the template `docs/L3/renderer-wiring/composed-census.md` rev 7.
- **Write scope:** `docs/L3/renderer-wiring/` (brief §3); `src/**` is read-only at this layer (`D-3`) · **Status:** LANDED
  (`CH-134`) — the member, the mark, the listener pair and the three clears stand on a green tree.

## 1. The subject, and what it is NOT

- **IT IS THE TEMPLATE'S, NOT A MODULE'S OPT-IN** (`D-379`): every composed pane carries the state, and **no `focusable` member
  exists** — a pane cannot decline the mark, because the mark is about the HOST's container and not about the module's content.
- **PRESENTATION, SO NOT A FAMILY** (`D-379` §3c): one module-level member (`focusedPane: string | null`) holds the answer.
  A store family would make a transient durable, a second authority beside the sheet's `[is-focused="true"]`, and a record a
  withdrawn pane would have to be scrubbed from. **NO BRIDGE MEMBER, NO MCP TOOL, NO FAMILY** —
  `tests/census.test.ts`'s and `tests/zones.test.ts`'s no-new-surface rows keep the shape honest from the other side.

## 2. The acts

```
focusPane(runtime, paneId)     // ONE focused pane: the previous mark is cleared FIRST, then this one is written
blurPane(runtime, paneId)      // only the MEMBER can clear — a blur from any other pane is not a state change
focusedPaneId()                // the member, for a row
installPaneFocus(runtime)      // one focusin/focusout pair per COMPOSED pane, idempotent per element
```

- **THE MARK IS `props.is-focused` ON THE HOST'S CONTAINER**, written through the `state-slice` arm the status paint already uses
  (`D-257`'s precedent), and **removed by `undefined`** rather than a `"false"` string: the sheet reads an absence
  (`[is-focused="true"]`), and a value that is sometimes present and sometimes `"false"` is the two-spellings defect (`D-129`).
  A refused write is REPORTED in `D-117`'s register, never inferred from a sheet that did not light.
- **A PANE WITH NO CONTAINER IS NOT FOCUSABLE** (`nodeIdForPane`'s stated `null`): the act returns before it clears another
  pane's mark for a pane no sheet can light (`D-174`). The row `F-3` measures that ordering.

## 3. The pair, and the three clears

- **`focusin`/`focusout` BUBBLE**, which is what makes the pair the PANE's rather than each control's: the grip and the collapse
  carry `tabindex="0"` (`D-237`), and focusing either focuses its pane — no control is made focusable to opt in.
- **THE CLEARS ARE THREE, AND EACH IS A DIFFERENT CAUSE**:
  1. **one at a time** — `focusPane` clears the previous mark before writing the new one, so two containers can never stand
     marked together;
  2. **the withdrawal** — `forgetComposedPane` clears the member and the element record, because the container is leaving
     (`D-384`'s withdrawal path is the one path);
  3. **the re-parent** — the arrangement's own move turn clears the focused pane after a landed move: **the re-parent releases
     focus**, the drag's measured reason, so the mark must not follow the box into its new zone.
- **A NULL `relatedTarget` IS THE CLEAR; A NON-NULL ONE IS `contains`' QUESTION** — inside keeps, outside clears — and **where
  `contains` is absent the move is UNMEASURABLE and the mark stands** (`D-127`'s stated absence). The layout-less shim carries
  no `contains` (its no-new-surface rows forbid one; measured, not assumed), so the node realm takes that arm and the real DOM
  takes the branch.

## 4. The battery — `F-1`…`F-3`, and what is NOT `AL-19`

- **THE PLAN'S `AL-19` IS NOT CLAIMABLE, AND THE REASON IS AN INSTRUMENT GAP RATHER THAN A WEAKER ROW**: no MCP route moves DOM
  focus. `provident.dispatch` runs a node's HANDLER for an event name; `code.*` edits the envelope; and a driver envelope
  TEARS the app's graph down (`AN-46`). A rendered `focusin` cannot be produced from outside the page, so a `tests/e2e/**` row
  would measure a handler it fired itself and call it the browser's. **THE SUBSTITUTE IS THE SEAM ITSELF**:
  `tests/integration/renderer-wiring/pane-focus.test.ts` fires the very listeners the wiring attached, on the elements the
  graph resolved.
- **`F-1` — ONE FOCUSED PANE**: two composed panes, one install (two attachments), a `focusin` marks its container, a second
  pane's MOVES the mark and clears the first, an unjudgeable `focusout` keeps it, and a null one clears it.
- **`F-2` — THE WITHDRAWAL CLEARS**: a focused pane the census forgets leaves no member and no lookup.
- **`F-3` — A PANE WITH NO CONTAINER IS NOT MARKED**: `focusPane('pane-nobody')` leaves the marked pane standing, and a blur
  from a non-member changes nothing.
- **TWO CONTROLS ARE MEASURED**: removing the one-at-a-time clear reds `F-1`; removing the withdrawal's clear reds `F-2`.

## 5. Assumptions, and what this page does not claim

- **`ASM-PF-1` — the member is module-level and the mark is the container's.** Rejected: a per-runtime map (two runtimes in
  one process would disagree about "one focused pane"); a family (durability for a transient).
- **`ASM-PF-2` — the pair is bubbling and the container is not made focusable.** Rejected: `tabindex` on every container (a tab
  stop per pane, and a pane that can be focused with nothing inside it).
- **WHAT NO ROW HERE SEES**: a real browser's focus order, the sheet's `[is-focused]` styling, and the `contains` INSIDE arm.
  The first two are the `ui`/`panes` legs' and the sheet's; the third is named above. A green here is the member and the mark
  over a composed census, never a rendered surface (brief §6).

```boundary-declared
{"unit":"modularity","layer":"L3","module":"renderer-wiring","writes":[{"path":"docs/L3/renderer-wiring/design-pane-focus.md","d":"D-391","why":"NEW - the template's focus: one member, one mark, the listener pair the three clears and F-1..F-3 with their controls"},{"path":"src/renderer/renderer.ts","d":"D-391","why":"focusPane/blurPane/installPaneFocus/the member, the withdrawal and re-parent clears"},{"path":"tests/integration/renderer-wiring/pane-focus.test.ts","d":"D-391","why":"F-1..F-3: the pair, one at a time, the clears and the no-container refusal"},{"path":"demo/pane-drag-demo/demo.mjs","d":"D-391","why":"the bundle provenance moved with the renderer; regenerated"}]}
```
