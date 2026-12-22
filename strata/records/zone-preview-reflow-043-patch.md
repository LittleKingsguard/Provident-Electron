# `0.4.3` — the zone resize's preview moves the remainder: the `right`/`bottom` "wrong side shrinks" RCA and fix

**Status:** PREPARED (tree at `0.4.3`; publish awaits the operator's OTP) · **Date:** 2026-12-22 · **Source:** the operator's
report — *"Adjusting a zone's size by the handle causes it to resize, but the wrong side shrinks. Releasing causes it to snap
back into the correct position at the chosen size"*, narrowed by *"Only happens with right sidebar and bottom zones, top/left
function correctly. Likely a positioning bug"* — and the *"Proceed"* that followed the diagnosis.

## The mechanism

The zone preview wrote **one** thing: the zone's own `width`/`height` (`zonePreviewOf`, `src/renderer/renderer.ts`). The
delivery writes the **plan's exact boxes** — the stage (the x-axis remainder) and the arrangement (the y-axis remainder) get
`flex: 0 0 <measured>px` (`CH-254`), i.e. grow 0, **shrink 0**, basis fixed. A size-only preview therefore overflows the
row/column, and flexbox takes the delta from the only shrinkable items left: the zones themselves (their painted style is just
`width`/`height`, so their default is `flex-shrink: 1`).

**Why only right/bottom.** Flex items grow toward their container's main-end. The `top`/`left` strips stand **after** their
zone, on the edge the size change moves, so the handle still follows (with a lag). The `right`/`bottom` strips stand
**before** their zone, on its main-start edge: a size write grows the box **away** from the handle (off-window), its
stage-facing edge stays pinned by the fixed remainder, and the **opposite zone** shrinks. On release `commitZones` writes the
chosen size, the next delivery re-runs the plan and gives the remainder its new basis — the stage/arrangement finally shrinks
and the strip jumps to the pointer: the snap.

## When it broke

- **`aa6f35a1` — 2026-11-12, "THE ZONES GET HANDLES"**: the strips and the one-member preview landed. Correct at the time: the
  stage and the arrangement were the authored `flex: 1 1 0` remainder, so a zone size change took its room from the stage.
- **`b22c1917` — 2026-12-12, `CH-254`, "tile phase 4b: measure the structural area and apply the arrangement/stage boxes
  exactly"**: the stage/arrangement basis became exact and non-shrinkable. From that commit the preview was fighting a layout
  it could not see. The window-resize re-drive (`D-557`) re-applies the same basis; it is not the cause.

## How it was not caught

1. **The defect cannot exist in the node shim.** `tileViewport()` answers `measured: false` without a layout, so `box === null`
   and the stage/arrangement never get the exact basis there — the shim is the pre-CH-254 world. The unit rows that drive the
   affordance (`PS-1`…`PS-6`) live in that world.
2. **Those rows assert the WRITE, not the BOX.** The pinned invariant was "the preview writes the same *member* the delivery
   paints" (`Z5`) — true. The missing invariant is "the preview's *boxes* equal the delivery's", which requires the remainder
   to move.
3. **The e2e rows read settled state.** `AL-10`/`AL-12` read the record/applied figures after a delivery; `AL-17d` reads a
   lane's declared size. No row dragged a zone strip and sampled the sibling boxes mid-gesture.
4. **The pane drag is a different box.** A pane lives inside a fixed zone, so its preview never moves the remainder; the
   pane-drag batteries cannot see this class.
5. **CH-254's own tests are arithmetic** (`tests/unit/tiles.test.ts`), not a gesture.
6. **The consumer's suite had the same blind spot**, which is why FR-28 asked for a paint receipt; a receipt proves a drive
   happened, not that the transient agreed with the plan.

## The fix

`zonePreviewOf` now moves the **remainder** with the zone, in the plan's own arithmetic: read the zone's **applied** box (the
first read of a gesture is the delivery's figure; later reads are the previous preview) and the remainder's, then write the
remainder's basis minus the same delta (`flex: 0 0 <current − delta>px`, on the stage for an x-axis zone and the arrangement
for a y-axis zone). The remainder's minimum and overflow properties are untouched — the delta is the only thing that moves. A
realm that measures nothing keeps the authored `1 1 0` give as the fallback, which is why the node suite's double still sees a
write.

## The rows

- **`PS-7`** (`tests/unit/renderer-wiring/preview-seat.test.ts`, new): a zone move previews the zone member **and** the
  remainder seam on the same axis (and never the other axis's remainder), and a pane move touches neither. **Red without the
  fix** (`expected undefined to be '1 1 0'`), green with it.
- **The zone-resize leg** (`tests/zone-resize-live.mjs`, new): a REAL CDP pointer on the app's own page, four strips, the boxes
  read **during** the gesture and after release, with a pane moved into the dragged zone and its opposite for every case. Run:
  `xvfb-run -s "-screen 0 1600x1000x24" -a node tests/zone-resize-live.mjs`. **Red-first on the pre-fix build: 20 failed
  assertions**, including the reported shape — the opposite zone shrank (`left` drag: right 130 → 112; `top` drag: bottom
  100 → 85.7), the strip lagged (151.9 against the pointer's 174), and the release snapped (the strip jumped to 174, the stage
  702 → 662). **Green with the fix:**

  ```
  ✓ ZR-2 zone-right-vertical: handle x 876 → 836 (pointer 836); stage 742 → 702; opposite 120 → 120; after 836
  ✓ ZR-4 zone-bottom-horizontal: handle y 646 → 606 (pointer 606); arrangement 456 → 416; opposite 140 → 140; after 606
  ✓ ZR-1 zone-left-vertical: handle right 134 → 174 (pointer 174); stage 702 → 662; opposite 130 → 130; after 174
  ✓ ZR-3 zone-top-horizontal: handle bottom 190 → 230 (pointer 230); arrangement 416 → 376; opposite 100 → 100; after 230
  ```

  The 1600×1000 screen is part of the instrument: in a 640×480 window the arrangement sits at the plan's `min-height`, so the
  bottom zone's growth legitimately comes from the top zone; the leg states this in its prerequisite.

## Owed after this

- The consumer's `astrographer-gnosis` adoption and row re-grain; `SIGTERM`/`SIGINT` handlers remain out (`D-605`).

## Gates and artifact

See `strata/records/foundation-043-prepublish.md`.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"src/renderer/renderer.ts","d":"D-609","why":"D-609: the zone preview moves the remainder by the same delta"},
{"path":"tests/unit/renderer-wiring/preview-seat.test.ts","d":"D-609","why":"D-609: PS-7, the preview's two writes and the pane's negative"},
{"path":"tests/zone-resize-live.mjs","d":"D-609","why":"D-609: the four real-pointer rows, red-first on the pre-fix build"},
{"path":"README.md","d":"D-609","why":"D-609: the prepared 0.4.3 line"},
{"path":"package.json","d":"D-580","why":"D-580: the version moves 0.4.2 -> 0.4.3"},
{"path":"demo/pane-drag-demo/demo.mjs","d":"D-118","why":"D-118: rebuilt because the renderer is a demo input"},
{"path":"strata/decisions.md","d":"D-609","why":"D-609: this batch's ruling"},
{"path":"strata/records/zone-preview-reflow-043-patch.md","d":"D-609","why":"D-609: this record"}
]}
```
