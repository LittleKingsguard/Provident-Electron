# The render-driving records move to the renderer's store — a migration plan (`D-354`)

**What this is.** The user's ruling, and the analysis that has to precede the code: **panes, tabs and zones leave the main-side profile store and live in the renderer's store** — the one `createRealmStore` builds (`D-343`), which is the same wasm arm the client half's `ctx.store` is. The profile keeps its own records; the render-driving three are the render host's.

**Why now.** The renderer's store is standard: `initSync` + `createRealmStore` at boot, the surface's fifteen members, `M-29`'s parity, and `2.1.1`'s plain-data answer (`AN-47`). The renderer *reads* the layout over the bridge (`IPC_VIEW_READ`, `IPC_TABS_READ`) and *writes* it back (`IPC_VIEW_PANE_COMMIT`, `IPC_VIEW_ZONES_COMMIT`, `IPC_TABS_COMMIT`, `IPC_TABS_REMOVE`) — a round-trip for data nothing but the paint consumes.

## 1. What moves, and what does not

| Record | Today | After |
|---|---|---|
| `['panes']` (`file`) | `view-record`'s family, main; creation repair `panes-must-stand` | the realm store; the repair runs there |
| `['zones']` (`mem`) | `view-record`'s family, main; `zones-must-stand` | the realm store; the repair runs there |
| `['tabs']` (`file`) | `tabs-record`'s six declarations and the `order`/`landing` seats, main | the realm store; the six declarations and the owner's pass run there |
| `['theme']` (`file`) | `view-record`'s third family, main; `theme-must-stand` | the realm store; the repair runs there, and the renderer's push owns the native title-bar overlay (§2c) |
| `['drag']` (`temp`) | `view-record`'s unpaired root, main; the gesture's transient | the realm store (a `temp` transient, no constraint, no repair) |
| the profile, settings, module registry, operator settings | main | **unmoved** |

## 2. The two questions the move must answer before a line of it lands

**(a) Durability.** The realm store has **no `filePath`** by domain (`C-16`); its whole durability is `saveCall` + `initialImage`. Panes and tabs are `file` today and must survive a restart. The shape I recommend:

1. The **profile** holds the realm store's image as a **record** — one string at a reserved address (`['realm']`, `file`) — written by a main-side handler and read at renderer boot. One durable file, the realm image inside it.
2. The renderer constructs its store with `initialImage` = that record and a `saveCall` that **posts the image to a new bridge route** (`provident:layout:save`), which main writes at `['realm']`. Two new bridge members (read/save), named and tested like the eleven.
3. **No second writer**: the realm store is the only writer of the layout records; the profile write is the image's, not a record's.

**(b) The agent's view of the layout — ANSWERED BY `D-355`: THE DATA SURFACE ITSELF.** `provident.data.*` reads the **main** profile store and today sees `['panes']`/`['zones']`/`['tabs']` through the declared roots (`main.ts`'s `declaredRoots`). Once the records move, **those roots leave the main surface** — so the tools **widen** instead: each of the five gains an optional `host` argument (`'profile'` by default, `'realm'` for the renderer's store), and the realm arm is a **second `createDataSurface` instance over the realm store** — the factory reused, the same five operations and answer shapes, with the FIVE moved roots (`panes`/`tabs`/`zones`/`theme`/`drag`) as its declared set at their tiers — reached by **one main→renderer request/reply pair** (id-minted, bounded by a timeout, refused `no-store-host` where no renderer store stands). **ONE VOCABULARY, TWO STORES**: no `layout.*` prefix, no duplicate tool names, and the `data` group gates both arms. **Stage 0's realm arm is READ-ONLY** (`read`, `list`, `journal`; a write answers a named `read-only` refusal): the records are the renderer's and an agent write to them is a later ruling.
- **The one factory change Stage 0 names**: `DataSurfaceOptions.profileDir` is required because the surface reads the profile's NAME (`occupied`/`absent`/`unreachable`, the cold tier, the sentence's `profile`); the realm store has **no file name**, so the realm instance runs in a declared **store-only mode** (the file reading skipped, the name-dependent refusals unreachable there) — an option, never a second surface.

**(c) `['theme']` has ONE MAIN-SIDE EFFECT AND IT MUST BE ROUTED.** The native window's title-bar overlay is repainted from the theme record today — `main.ts`'s `createViewDelivery` sink calls `repaintTitleBarOverlay()` when the theme address is delivered, and `titleBarOverlayFor` reads the record. **The renderer owns the theme after the move**, so the overlay must come from a **renderer push** (the renderer already resolves and applies the theme; it sends the overlay's `color`/`symbolColor` on a change) or from a main read of the realm arm. **The push is the shape this plan takes**: the overlay is window chrome, not a record, and the renderer is the one that knows the resolved theme.

## 3. What the move closes, and what it opens

| Defect / gap | Closed by the move? |
|---|---|
| **`D-1` — the UI's own data (the BLOCKER's core)** | **Yes.** A pane, tab or zone write is the renderer's own store act; the UI reads and writes locally and the bridge round-trip leaves the render path. The **main-only** data (a replica's documents/engine) is still FR-02/03's and is not this move. |
| **`D-6` — dynamic tabs** | **Yes, its data half.** The tab record is local, so a client tabs API is a local write plus the owner's repair (`standTabTemplates`, `order-names-its-tabs`), and the **post-boot template seating** moves to the renderer, where the census already arrives. The API surface (`ctx.tabs`) is still a design add. |
| **`D-7` — placement** | **Partly.** A record `zone`/`index` write is local, so the paint reads it without a bridge turn; the **re-parent itself is still a graph attach**, and the **resize strip** is still the affordance's missing second instant. Neither is closed by the move. |
| **the two-store policy question** (the replica's cross-cutting #3) | **Answered.** Render-driving state is the render host's; the profile keeps its own and the realm's image. |
| **the bridge round-trip on every layout write** | **Gone** for all five records; the channel remains the module data's. |
| **NEW: the native title-bar overlay** | **Opened, and routed** (§2c): the theme delivery's main-side repaint becomes a renderer push — named, not slipped. |
| **`D-11` roster / `D-12b` residual / `D-2`/`D-3`/`D-4`/`D-5`/`D-8`/`D-9`/`D-10`/`D-14`/`D-20`** | **No.** Their data is not the three records (groups are the registry's; storage/families/styles/stage/zones-as-capability/menus/settings/census are separate). |
| **NEW: the agent's layout reading** | **Opened** unless the widened `data.*` in §2(b) lands with it. |
| **NEW: the realm image's size and save cadence** | **Opened**: the image is the whole store; a save per write is the store's own cadence, and the profile write is one record's. |

## 4. The stages, in order, each with its own rows

1. **Stage 0 — the routes (no record moves).** The realm image read/save pair **and the widened `data.*`** (`D-355`): the `host` argument, the realm arm answered by a second `createDataSurface` over the realm store, the main→renderer request/reply pair, and the store-only mode. Rows: the image round-trips across a restart; `data.read({ path, host:'realm' })` answers a pane/tab/zone shape and the default arm still reads the profile; a realm write answers `read-only`; the pair times out as a value; with no renderer store it answers `no-store-host`.
   *Closes nothing; opens nothing; it is the ground.*
2. **Stage 1 — the three small families: `zones`, `theme`, `drag`.** **READ `modularity-render-store-stage1-design.md` FIRST** (`D-358`): the view record is **not browser-safe** — it value-imports the tab record's `isCommitCarrier`, which reaches `node:util` — so the realm construction cannot reuse it until the carrier predicate is injected or the families extracted. **The A/B fork is named there and awaits a ruling; no Stage 1 code is written before it.** `zones-must-stand` and `theme-must-stand` move to the realm construction; the zone paint and the theme attribute read locally; the gesture writes `['drag']` locally; `IPC_VIEW_ZONES_COMMIT`/`IPC_VIEW_THEME_COMMIT`/`IPC_VIEW_DRAG_COMMIT`/`IPC_VIEW_DRAG_CLEAR` retire; the renderer's theme push takes the title-bar overlay (§2c). Rows: the four zones and the theme minted in the realm; a size write and a theme write land locally; a drag transient lands and clears; a restart restores zones' mem/theme's file split; the overlay follows the theme.
3. **Stage 2 — `panes`.** `panes-must-stand`, the module panes' second instant (the census is renderer-side already), the drag/placement paints. Rows: the foundation's panes at the realm creation; a module pane minted when its frame arrives; a `zone` write re-parents. *This is where `D-7`'s placement half gets its data half.*
4. **Stage 3 — `tabs`.** The six declarations, the `order`/`landing` seats, `standTabTemplates`; `IPC_TABS_*` retire (the client half's `ctx.store` is the same store). Rows: the order/landing/row shape; a template seated post-boot; a close removes the row and the order key. *This is where `D-6`'s data half closes.*
5. **Stage 4 — the retirement.** The main-side view/tabs record modules lose the five families; the `data.*` declared roots shrink; the bridge's layout read/commit routes retire (the realm arm reads the records locally through its own surface); the census/figures/carriers re-grain. **No partial state may ship between stages**: each stage's leg is four legs green and a suite on a clean tree.

## 4f. Residues disposed (`D-363`, `CH-107`)

- **The alias is declared**: the preload `view`/`tabs` members are the page-level debug/driver surface; the app's route is the realm composites and the agent's is `data.*` host realm. No deletion.
- **`D-12b` closed**: `src/shared/placeholders.ts` owns the foundation's four ids; `main`'s registry foundation reads them; `secure-panels` re-exports.
- **`D-7`**: placement closed (the re-parent is delivered by `paneMoveAct`/the real preview, `AL-17`); the resize strip is FR-07's.
- **`D-11`**: the roster's second instant (the overlay graph's recomposition) is discharged to `module-system`; the module client already reads the rows.
- **`D-10c`** closes by the published name; the capability gaps are a register, not residues.

## 4e. Stage 4 landed (`D-362`, `CH-106`)

- **The main boot retires the view/tab constructions**: no surfaces, deliveries, constraint batches or second instants; the profile store adopts no view/tab pair or listener.
- **The profile declares no moved root**: `declaredRoots: []`; the realm owns the five. The agent's layout read is `host:'realm'`.
- **The bridge routes are aliases**: the app's own clients are local; the preload `view`/`tabs` routes forward for the demo/drivers, and their physical deletion is the named residue.
- **Rows**: AL-8/P-1/P-2/P-6 read the realm image record for their durable positives.

## 4d. Stage 3 landed (`D-361`, `CH-105`)

- **The tab record is the realm's**: the six declarations, `order`/`landing`, `standTabTemplates`; the module is browser-safe (the strict carrier test moved to `src/main/tabs-record/carrier.ts`, the shared projection is the default); `src/renderer/realm-tabs.ts` constructs the record before the store.
- **The tabs client is the composite's**: the local `read` is the realm record's, the delivery forwards to the client and the preload's `tabs.onChanged`; the preload's commit/remove routes stay main's until Stage 4.
- **`D-6`'s data half is closed**: the tab record is local, the repairs and the template seating run in the renderer; `ctx.tabs` remains a design add.

## 4c. Stage 2 landed (`D-360`, `CH-104`)

- **`panes` is the realm's**: the family is minted at the realm construction from the union of `DECLARED_PANE_IDS` and the census's, `commitPane` forwards through the view port, the two direct pane writes name `host:'realm'`, and the composite reads the realm reading whole.
- **The module panes' second instant**: after a frame that composed a pane, the renderer calls the realm surface's `standMissingFamilies()`.
- **`D-7`**: the placement's DATA half is closed (a `zone`/`index` write is local); the re-parent is still a graph attach and the resize strip is still FR-07's.
- **Rows**: `H-9`'s pane creation, the four-root e2e helpers, and `P-6`'s renderer second boot.

## 4b. Stage 1 landed (`D-359`, `CH-103`)

- **The three families are the realm's**: `zones`, `theme` and `drag` stand in the renderer's store, minted at its construction; `panes` stays main's until Stage 2. The realm view record is the main module's, made browser-safe by injecting the carrier predicate (`D-358` shape A).
- **`AN-52`**: the wasm arm's `cfg.listeners` do not fire; the host registers the delivery entries post-construction (`listen` then `register`), and the realm's own deliveries repaint. Recorded upstream-owned.
- **The data arm is widened**: `writableRoots` admits the three and refuses `panes`/`tabs` `read-only`; the router forwards all five verbs. The bridge's four `view.commit*` routes forward to the realm record instead of retiring — **the retirement moves to Stage 4**, recorded.
- **The image and the overlay**: the creation save answers synchronously and queues the image (the arm refuses a thenable at registration); the title bar's pair is shared and pushed by the renderer.
- **The rows are green**: `H-9`, `H-2`/`H-2b`, `theme-overlay`, and the re-grained e2e batteries (app-layout, pane-drag, tier-readout's T-8, the session snapshots).

## 4a. Stage 0 landed (`D-357`, `CH-101`)

- **The widened `data.*` is real, not declared**: each of the five tools accepts `host?: 'profile' | 'realm'` (`'profile'` default), and `createDataRouter` dispatches. The realm arm is a second `createDataSurface` instance over `createRealmStore`'s store (`src/renderer/realm-data.ts`), constructed **store-only** (`probe` absent, so no file reading) and **read-only**; a realm `write`/`delete` answers `read-only` before the pair is asked.
- **The pair is bounded and total**: `createRealmDataPort` mints an id, waits `REALM_DATA_TIMEOUT_MS` (3000), correlates the reply, and answers `no-store-host` where no renderer stands and `realm-timeout` where a silent one does. The transport is injected by `src/main/main.ts`; no file under `src/main/data/` names `ipcMain` or `webContents`.
- **The image round-trips**: `['realm']` (`file`) holds the store's whole image; `readRealmImage`/`saveRealmImage` are the composition's two acts, the renderer hydrates with `initialImage` and hands every `file` commit back through `saveCall`.
- **The rows stand**: `tests/integration/central-data/realm-host.test.ts` `H-1`…`H-8` drive the two stores, the mutating refusal, the two named arms, the correlation, the store-only surface, the image round-trip and the MCP `host` member. `npm test`, `typecheck`, `typecheck:tests` and `build` are green at the landing.

## 5. What must be true before Stage 1

- **The realm store's image round-trips** a restart through the profile record, with no second writer.
- **The agent's layout reading** is answered by the WIDENED `data.*` (`D-355`): the `host` argument with a read-only realm arm over a second `createDataSurface`, behind one main→renderer pair — so the move does not silently delete a surface and invents no `layout.*` vocabulary.
- **The tier reading is unchanged**: `panes`/`tabs` remain `file` (durable through the image), `zones` remains `mem`; `declared-tier` still refuses an outside writer at the wrong tier — now on the realm surface.
- **The two-instant shape survives**: the creation repair at the realm construction, the additive second pass when the census stands; the renderer already holds the census and the registry.
- **The title-bar overlay has its source** (§2c): the renderer's push is the one main-side effect of the theme's move, and it lands in Stage 1 with the theme.

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[{"path":"strata/records/modularity-render-store-migration.md","d":"D-363","why":"\u00a74f - residues disposed"}]}
```
