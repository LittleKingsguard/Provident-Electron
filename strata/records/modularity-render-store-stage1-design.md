# Stage 1 — `zones`, `theme`, `drag` to the renderer's store: the cut, and the blocker the plan did not see (`D-358`)

**What Stage 1 owes** (`strata/records/modularity-render-store-migration.md` §4): move `zones-must-stand` and
`theme-must-stand` to the realm construction; make the zone paint, the theme attribute and the gesture's `['drag']`
read and write locally; retire `IPC_VIEW_ZONES_COMMIT`, `IPC_VIEW_THEME_COMMIT`, `IPC_VIEW_DRAG_COMMIT` and
`IPC_VIEW_DRAG_CLEAR`; route the theme's title-bar overlay through the renderer's push (§2c). **`panes` stays in
main** until Stage 2.

## 1. The blocker, measured

The plan assumed the realm construction reuses the view record's declarations. **It cannot, as the module stands.**
`src/main/view-record/index.ts` value-imports `isCommitCarrier` from `src/main/tabs-record/index.ts`; that file
value-imports `node:util` (`types.isProxy`) and `provident-storeroom`. A renderer bundle importing the view record
therefore fails at resolution:

```
✘ [ERROR] Could not resolve "node:util"
    src/main/tabs-record/index.ts:25:22
```

So the three-family record is **not browser-safe**, and neither are its constraint declarations. Any Stage 1 that
"constructs the same record in the renderer" must first break that value edge.

## 2. The cut — A (recommended): inject the carrier predicate, reuse the record

**One implementation, two hosts.** The only unsafe edge is the commit-carrier class test, which is used by
`writeWholeValue`'s **landing** arm and never by its registration arm (a registration context carries its own
`write` function). The test is injected rather than imported:

1. `viewConstraintDeclarations(getStore, paneIds, zoneIds, carrierCheck)` and `writeWholeValue(…, carrierCheck)` take
   the predicate as a parameter. **`main.ts` passes `tabs-record`'s `isCommitCarrier`** (the strict `Proxy` + own
   `pending` + pair-list test), so the app's landing repairs are byte-for-byte unchanged. The renderer passes a
   **browser-safe** predicate (own `pending`, not `undefined`, an array; no `node:util`). The realm store's carrier is
   its own commit context, never a caller's Proxy, so the omitted arm costs nothing there.
2. The value import of `isCommitCarrier` leaves `view-record`; `TabsCommitCarrier` stays a **type-only** import (erased).
   The renderer can then import `createViewRecord`, `viewConstraintDeclarations` and `createViewDelivery`.
3. `createViewDelivery(sink, addresses?)` takes the **family subset** it subscribes to; `createViewDelivery` (main)
   still passes all four, and the realm passes `['zones']`, `['theme']`, `['drag']`.
4. `viewConstraintDeclarations` gains the same family subset (or a `viewRealmConstraintDeclarations` projection), so the
   realm store adopts only the three families' pairs. `panes-must-stand` stays in main's batch.

## 3. The realm construction, and the one boot-order fact

The realm store's constraints and listeners are **construction options**, exactly as the profile store's are. So the
realm view record is built in this order, before `createRealmStore`:

```
delivery  = createViewDelivery(realmSink, [zones, theme, drag])
pairs     = viewConstraintDeclarations(() => holder.current, paneIds, zoneIds, browserCarrierCheck, [zones, theme, drag])
bindings  = initSync(bytes)
store     = createRealmStore(bindings, { journalLength, initialImage, saveCall, constraints: pairs, listeners: delivery.entries })
holder.current = store
record    = createViewRecord({ store, delivery, paneIds, zoneIds })
```

**The creation repairs fire inside `createRealmStore`**, before `record` is assigned. The delivery's sink must
therefore tolerate `record === null` (queue one re-read), and the realm runs **one stated boot read** after the
record stands — the same `D-88` shape the main crossing uses, and no timer or poll. `theme-must-stand` and
`zones-must-stand` then mint the realm families, and the theme's delivery is what the appearance application applies.

## 4. The view client: a stable composite, not a second client

`view-client.ts` is untouched. Its one bridge member becomes a **composite** built in `renderer.ts` and installed
before the first `getViewClient()` call, with each route resolving its host at call time:

| Route | Host |
|---|---|
| `read()` | main `view.read()` for `panes`; realm `record.read()` for `zones` + `theme`; one `committed` answer |
| `commitPane` | main `view.commitPane` (Stage 2 moves it) |
| `commitZones` / `commitTheme` / `commitDrag` / `clearDrag` | the realm `record`, answered synchronously and wrapped in `Promise.resolve` |
| `onChanged` | main `view.onChanged` for panes **and** `delivery.subscribe` for the realm families; one withdrawal |

The composite's fallback before the realm record stands is the main route, so the ambient/no-bridge arms of
`view-client` stay exactly as they are, and the node shim keeps its `absent` reading.

**Five direct `data.write` sites move with the family.** `renderer.ts` writes `['zones', <id>, 'collapsed']` through
`dataRoute('write')` at the pane-move, pane-collapse and zone-collapse turns. They become a local realm write at the
same `mem` address — through the realm record's zone surface once it admits `collapsed`, or through the realm data
surface's `write` with `host:'realm'` (Stage 0's route, now writable for the three families). **THE SECOND IS THE
SMALLER CUT** and the one this design takes: `commitZones` does not admit `collapsed` today, and widening it is a
view-record surface change; the realm data arm already writes the exact leaf. The zone paint then reads the same
realm store, so the two cannot disagree.

## 5. The overlay push

`main.ts`'s `createViewDelivery` sink repaints the title bar when the theme address is delivered. After the move the
theme is the renderer's, so the renderer pushes the **resolved pair** — `{ color, symbolColor }`, the two members
`titleBarOverlayFor` already reads — over the existing `realm` bridge member (one new route, `setOverlay`), and main
calls `win.setTitleBarOverlay`. The push lands on the same theme application that writes the attribute; a missing
member is a value, not a throw. The view-delivery sink's theme branch is deleted in the same hunk.

## 6. The order of hunks, each with its rows

1. **The carrier injection and the family subset** — no behaviour change: main passes the strict predicate, all four
   families; the renderer bundle can now import the record. Rows: the existing view-record battery green; a new row
   proving `writeJoinedAt` still refuses a carrier with no own `pending`; the renderer build resolves (the build leg).
2. **The realm construction** — store options carry the three pairs and the three listeners; the record stands; the
   creation repairs fire. Rows: four zones and the theme minted in the realm; `zones` at `mem`, `theme` at `file`;
   the image carries zones' absence and theme's presence across a restart.
3. **The composite view client** — main panes + realm zones/theme, the five local writes, the two subscriptions. Rows:
   a size write and a theme write land locally and the paint reads them; a drag transient lands and clears; the
   main `view.read` is asked for panes only; a refusal from the realm record is still a value.
4. **The five `collapsed` writes and the overlay push** — the direct `data.write` sites move to the realm arm; the
   renderer pushes the overlay pair. Rows: a zone collapse lands in the realm; the overlay follows the theme; a
   missing `realm.setOverlay` is a value.
5. **The retirement** — the four `IPC_VIEW_*` commit channels lose their renderer callers; the preload members stay
   declared until Stage 4, so no bridge-member census moves twice. **The channels may be deleted here or at Stage 4**;
   this design recommends **leaving them declared and unanswered by the renderer** until Stage 4, because deleting
   them now would move the bridge census for a route no caller uses, and Stage 4 is the retirement.

## 7. The fork this design does not settle

**A (recommended)** — inject the carrier predicate and reuse the view record, as above. One implementation of the
three families' admissions and repairs; the only new divergence is the browser-safe carrier arm, which the realm
store's own contexts never exercise.

**B** — extract the three families into a new browser-safe `src/shared/view-families` and leave `view-record` as the
main facade. More files and a second home for the admissions, but no predicate injection and no `node:util` question
at all.

**The ruling asked for:** A or B. A is the smaller cut and keeps D-53's one-implementation rule; B is the cleaner
bundle boundary and the larger move. Nothing else in Stage 1 changes with the answer.

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[{"path":"strata/records/modularity-render-store-stage1-design.md","d":"D-358","why":"NEW - Stage 1's cut and the view-record/node:util blocker, with the one fork named"}]}
```
