# L3 — `menus-module`: the menus pane leaves the foundation — the acceptance conversion, and its census re-read

- **Layer:** L3 · **Module:** `menus-module` · **Unit:** `modularity` (`U7`'s `S-26`) · **Branch:** `main` · **Rev:** 5 — **THE MODULE'S CHROME IS THE HOST'S NOW** (`D-386`): `composePaneTemplates` owns the container, head row, grip and drops, collapse and resize strip, so the module contributes TWO CONTENT PIECES — a title under `title-slot-pane-menus` and its body content under `body-slot-pane-menus` — and its authored id set is four. The §2 table below is the `S-26` landing's reading and is kept as that; §2b carries the delta. **REV 4** — **THE SEED IS FORWARD-ONLY BY VERSION** (`D-16`, `D-352`): an artifact seeds over a standing row only when its version is NEWER; an equal version skips, an older one is the operator's newer install and is untouched, and a disabled row is never re-seeded over. Rev 3 was **LANDED** (`CH-50`): the pane's whole authored forest is `src/modules/menus/index.ts`, the foundation declares neither the pane nor its nodes, and `M-26` is filed and green. Rev 2 was **THE HOME IS DECIDED AND ITS PLUMBING LANDED** (`D-326`, `CH-49`); rev 1 was **NEW**.
- **Inputs:** `docs/L1/modularity.md` §3 `S-26`, §4 `C-5`/`C-6`/`C-9`, §6 `M-26`; `src/modules/menus/index.ts`; `src/shared/demo-envelope.ts` (the section's ABSENCE); `src/shared/view-shape.ts` (`DECLARED_PANE_IDS`); `docs/L3/module-system/pane-declaration{,-signatures}.md` rev 2; `docs/L3/renderer-wiring/composed-census.md`
- **Write scope:** `docs/L3/menus-module/` (brief §3); `src/**` read-only at this layer (`D-3`) · **Status:** LANDED (`CH-50`) — the conversion, the census re-reads and the battery stand; the four legs are green on a clean tree.

## 1. The subject

- **THE MENUS PANE IS A MODULE** (`S-26`): the container, its head row, its grip and four drops, its collapse control, its body, the resize strip, the four menus, the nineteen items, the overlay's opener and the receipt carrier are ONE manifest's contribution. **THE FOUNDATION KEEPS THE COMPOSITION POINT AND THE ACTS THAT ADDRESS THE PANE BY NAME** — the `top` zone, the sheet's classes, the menus route, the receipt write, the resize gesture's address book and the move drag's censuses. Those are addresses, not content.
- **IT CERTIFIES** (`D-306`): the machinery `U1`…`U6` built is exercised by moving a real surface through it. `S-17`, `S-18` and `S-21` all stand, and the two owed app call sites (`CH-47`, `CH-48`) are this step's first consumers.

## 2. The census — `S-26`'s figures, re-read at the landing

| Figure | `S-26`'s claim | Re-read at the landing | Where it went |
|---|---|---|---|
| the pane node | one | **one** — `css.id`/`props.id` `pane-menus`, and it carries `props.pane` (the census's operand, `S-18`) | `src/modules/menus/index.ts`, `paneNode()` |
| head rows | two | **two** — `menus-head` (the row) and `menus-body` (the scroll box); the declaration names ONE head, `menus-head` | the same forest |
| menus | four | **four** — File, Edit, View, Window; no declaration member | the same forest |
| items | eighteen (roles) | **eighteen roles and NINETEEN `.menu-item` nodes** — the opener is the nineteenth and carries no role (`D-232` §3) | the same forest |
| the route | eleven admitted | **eleven** — the shared `menu-item` pair on exactly those; the seven refused carry none and no `disabled` mark | the same forest; admission is `main`'s, unmoved |
| refusals | seven | **seven** — `main`'s admitted set and its sentence are UNCHANGED; the module moves authorship, not admission | `src/main/main.ts`'s route, untouched |
| the receipt carrier | one | **one** — `menus-receipt`, no `content` | the same forest; its writer is `renderer.ts`'s (an address) |

- **EVERY FIGURE IS A RE-READ, NEVER A NUMBER THIS PAGE SETS** (`S-28`'s lesson, `D-146`): `M-26(ii)` compares the PRE-MOVE envelope's set with the post-move contribution's **by name, in both directions** — 12 ids, 18 roles, 11 handled roles and 28 labels, each a fixture taken at `e210a36` before the deletion.

## 2b. The content-only shape (`D-386`) — the census, re-read again

- **THE MODULE AUTHORS FOUR IDS, ALL CONTENT**: `menus-head` (the TITLE, its `content` is the pane's name), `menus-body` (the body content's root), `menus-receipt` and `overlay-open`. The container, the head row, the grip and its four drops, the collapse control and the resize strip are `composePaneTemplates`' — composed under the `top` zone with derived ids, not authored here (`D-379`, `D-382`).
- **TWO CONTRIBUTIONS AND NOT ONE**: `ctx.graph` is the only placement act, so the title and the body content are two records under the two host slots. `M-26(i)` composes the template FIRST (as `startModuleShape` does), then contributes, then reads the census; `M-26(ii)` asserts the four-id authored set by name.
- **THE CENSUS'S FIVE ANSWERS ARE DERIVED**: `nodeId 'pane-menus'` (the container keeps the record's address, `D-385`), `headId 'pane-head-pane-menus'` (the status's head row), `bodyId 'body-slot-pane-menus'` (the painted scroll body), `collapseId 'collapse-pane-menus'`, `gripId 'move-pane-menus'`, `stripId 'resize-pane-menus'`.
- **THE STRIP IS THE PANE'S FIRST CHILD AND ITS AXIS TOKEN ENDS IN THE AXIS** (`pane-menus-vertical`): the sheet's `[axis$=…]` line and pill rules read the suffix, and the strip's containing block, lane and rank are the ones §2's measurements set (`src/renderer/index.html`'s headstone at that block).

## 3. The module's shape, as landed

- **THE SOURCE** (`D-326`): `src/modules/menus/index.ts`, whose default export is the manifest — `{name: 'menus', version: '1.0.0', capabilities: {panes: [...]}, client}`. The forest is TypeScript data and `client` is the function string that serialises it into `ctx.graph({parent: 'top', nodes: [...]})`; the build emits `dist/modules/menus.json` and the boot seeds it (`CH-49`).
- **THE DECLARATION** (`S-17`): ONE entry — `{paneId: 'pane-menus', zone: 'top', head: 'menus-head', body: 'menus-body'}`. **`zone` IS `'top'` AND REV 2's `'left'` IS CORRECTED**: the record already stores `zone: 'top'` and `ASM-MM-4`'s whole claim is that the surface does not move; a declaration stating `'left'` would be a latent re-zone on a profile whose record lacks the member. **THE RECORD ID MOVED WITH THE PANE** (`ASM-MM-1`): `DECLARED_PANE_IDS` is `[pane-a, pane-inspector]` and the module declares `pane-menus`, so the registry admits exactly one author (`C-4`, `C-5`).
- **THE CONTRIBUTION** (`C-6`): the forest under the `top` zone, with `props.pane` on the container; the census finds the container by that operand and the head/collapse/grip by declaration and class (`ASM-CC-2`).
- **THE ROUTE** (`C-10`): the module authors the item's `menu-item`/`click` NAME and its no-op body; `renderer.ts`'s `startMenusItems` installs the live body over the same pair, and `main` refuses the seven. **THE MENUS TURN IS RE-RUN AFTER A COMPOSITION** — its census is the item CLASS and the items now arrive after boot.
- **THE RECEIPT CARRIER** moves whole and its address is unchanged; `renderer.ts`'s writer addresses `menus-receipt` by name (`C-5`: one author per address).

## 4. What does not move — and the four consequences that DID

- **THE ZONE AND THE PANE'S PLACE IN IT** (`C-6`): the `top` zone's node stays the foundation's. **ITS CHILD ORDER DOES MOVE, STATED**: `Runtime.contribute` APPENDS (`D-317`), so the pane stands after `pane-inspector` until a gesture orders it. The engine's arrangement and the record's `index` are the user's own ordering acts; this landing does not invent a prepend.
- **`main`'S ADMITTED SET AND THE SEVEN REFUSALS' SENTENCES** (`D-196`): unmoved.
- **THE SHEET**: no class, id or attribute *name* changes; the one authored addition is `props.pane` on the container (the census's operand). **`MENUS_AFFORDANCE_ID` (`menus-vertical`) STAYS THE FOUNDATION'S ADDRESS**: it is the resize gesture's entry in `PANE_DRAG_HANDLES`, and the node it names is the module's — the same two-spellings rule every handle follows.
- **THE RE-LOAD RE-BINDS EVERY BOOT-TIME LISTENER** (`CH-50`, `D-327`): `Runtime.contribute` re-loads the authored page, which detaches every element `main()` wired. The app now re-binds one list after a changing contribution (`rebindBootListeners`: the menus turn, the `+`, the move drag, both collapse installers, the appearance and overlay attaches, and every gesture handle), keyed **per element** rather than per id, and the ghost target is resolved **per use**. **`S-26`'s census could not have been a copy without this**: a pane composed by a module would have rendered with dead controls.
- **AND THE CHANNEL HOLDS ITS MESSAGES UNTIL THE REALM'S LISTENER STANDS** (`D-327`): a registration pushed at activation before the page loaded was discarded, and a delivery could arrive before its module's client half — five entries fired into nothing (`M-11` measured it). Main now queues channel messages and flushes them, in its own order, at `IPC_READY`, before the census re-send.

## 5. The battery — `M-26`

- **FILED AND GREEN** in `tests/integration/menus-module/conversion.test.ts`, four unmarked gating arms (`D-40`). **GRAIN: INTEGRATION** (`D-324`) — the declaration, the client's contribution and the census in one process; the rendered surface and a person's click are the live legs' (`AL-1`, `AL-6`, `AL-7`, `AL-10`, all green).
- **ARM (i)** — the pane's five ids resolve from the module (container by `props.pane`, head/body by declaration, collapse/grip under the head), and the two lookups answer from `composedPanes`.
- **ARM (ii)** — the census is equal by name, in both directions: ids, roles, the handled eleven and the labels.
- **ARM (iii)** — authorship moved, admission did not: the handled eleven and the unhandled seven, and no `disabled` mark anywhere. **ITS SENTENCE ARM IS `AN-37`**: `menuRoleAnswer` is a closure inside `main()`, and `AL-6`/`AL-7` are its instrument.
- **ARM (iv)** — one author per address: the foundation's set no longer names the pane and a second declaration is `declaration-duplicate`, by name.
- **WHAT NO ROW HERE CAN SEE**: the painted menus, a click and a drag — `AL-*` and the `npm run panes`/`npm run ui` legs carry those.

## 6. Assumptions, and what the landing corrected

- **`ASM-MM-1`** — the record id moves to the module in the same edit: KEPT (`DECLARED_PANE_IDS` two, the module one).
- **`ASM-MM-2`** — the module contributes the forest and the foundation keeps the zone: KEPT.
- **`ASM-MM-3`** — the route is by NAME through the installed body: KEPT.
- **`ASM-MM-4`** — the conversion is invisible on the surface: KEPT IN IDS, CLASSES AND LABELS; **CORRECTED IN ONE PLACE**: the `top` zone's child order moves (§4) because the merge appends.
- **A DEFECT FOUND AND FIXED IN THE SEED** (`CH-50`): a seeded census row carried no `capabilities`, so main's registry read no pane and the family was never minted — `M-26-SEED(v)` is that arm. **AND THE SEED IS FORWARD-ONLY BY VERSION** (`D-16`'s fix, `D-352`): `seedModuleCensus` skips an equal version, replaces a NEWER artifact in place (`updated`), never downgrades a newer standing row, and never touches a disabled one — so an edited shipped module lands without a profile reset and the operator's newer install survives a restart (`D-326`'s clause, kept forward-only).

## 7. Debts this page does not discharge

- **`docs/L2/menus-module/interface.md` rev 1 is FILED** (the module's surface, declaration, contribution and battery).
- **`S-27` (the demo contents) and `S-28` (the first subtraction)** are separate steps; this page converts ONE pane and touches no card.
- **`AN-37`** — the refusal sentence's reach; **`AN-38`** — a module pane's resize strip is bound by the foundation's address book and its re-bind (no declaration member names it); **`AN-39`** — the zone's child order for a composed pane (the append).
- **The move sources** (`S-24` §3) remain named and unraised.

```boundary-declared
{"unit":"modularity","layer":"L3","module":"menus-module","writes":[{"path":"docs/L3/menus-module/design.md","d":"D-386","why":"rev 5 - the content-only shape: four authored ids, two contributions, the derived census answers and the strip's placement"},{"path":"tests/integration/overlay-application.test.ts","d":"D-386","why":"the harness reads both graph payloads and re-parents them under the zone"},{"path":"tests/unit/renderer-wiring/preview-seat.test.ts","d":"D-386","why":"the harness reads both payloads; the strip is the composed census's"},{"path":"tests/e2e/app-layout/app-layout.test.ts","d":"D-386","why":"the AL rows read the host's derived ids"}]}
```
