# The render-driving records move to the renderer's store — a migration plan (`D-354`)

**What this is.** The user's ruling, and the analysis that has to precede the code: **panes, tabs and zones leave the main-side profile store and live in the renderer's store** — the one `createRealmStore` builds (`D-343`), which is the same wasm arm the client half's `ctx.store` is. The profile keeps its own records; the render-driving three are the render host's.

**Why now.** The renderer's store is standard: `initSync` + `createRealmStore` at boot, the surface's fifteen members, `M-29`'s parity, and `2.1.1`'s plain-data answer (`AN-47`). The renderer *reads* the layout over the bridge (`IPC_VIEW_READ`, `IPC_TABS_READ`) and *writes* it back (`IPC_VIEW_PANE_COMMIT`, `IPC_VIEW_ZONES_COMMIT`, `IPC_TABS_COMMIT`, `IPC_TABS_REMOVE`) — a round-trip for data nothing but the paint consumes.

## 1. What moves, and what does not

| Record | Today | After |
|---|---|---|
| `['panes']` (`file`) | `view-record`'s family, main; creation repair `panes-must-stand` | the realm store; the repair runs there |
| `['zones']` (`mem`) | `view-record`'s family, main; `zones-must-stand` | the realm store; the repair runs there |
| `['tabs']` (`file`) | `tabs-record`'s six declarations and the `order`/`landing` seats, main | the realm store; the six declarations and the owner's pass run there |
| `['theme']` (`file`) | `view-record`'s third family | **NOT this ruling's** — it is render-driving too, but the user named three; it stays until ruled |
| `['drag']` (`temp`) | `view-record`'s unpaired root | stays (a transient, no record) |
| the profile, settings, module registry, operator settings | main | **unmoved** |

## 2. The two questions the move must answer before a line of it lands

**(a) Durability.** The realm store has **no `filePath`** by domain (`C-16`); its whole durability is `saveCall` + `initialImage`. Panes and tabs are `file` today and must survive a restart. The shape I recommend:

1. The **profile** holds the realm store's image as a **record** — one string at a reserved address (`['realm']`, `file`) — written by a main-side handler and read at renderer boot. One durable file, the realm image inside it.
2. The renderer constructs its store with `initialImage` = that record and a `saveCall` that **posts the image to a new bridge route** (`provident:layout:save`), which main writes at `['realm']`. Two new bridge members (read/save), named and tested like the eleven.
3. **No second writer**: the realm store is the only writer of the layout records; the profile write is the image's, not a record's.

**(b) The agent's view of the layout.** `provident.data.*` reads the **main** profile store and today sees `['panes']`/`['zones']`/`['tabs']` through the declared roots (`main.ts`'s `declaredRoots`). Once the records move, **those roots leave the main data surface** and an agent loses its record-level reading of the layout — the UI/MCP equivalence the replica's matrix row is about. The move therefore **opens** a gap unless a **realm read route** lands with it: a `provident.layout.*` (or a `data.*` delegation) that asks the renderer's store over the bridge. **The ruling's acceptance should name which**: my recommendation is a **read-only realm route**, not a federated `data.*`, so the data surface stays the profile's and the layout gets its own named surface.

## 3. What the move closes, and what it opens

| Defect / gap | Closed by the move? |
|---|---|
| **`D-1` — the UI's own data (the BLOCKER's core)** | **Yes.** A pane, tab or zone write is the renderer's own store act; the UI reads and writes locally and the bridge round-trip leaves the render path. The **main-only** data (a replica's documents/engine) is still FR-02/03's and is not this move. |
| **`D-6` — dynamic tabs** | **Yes, its data half.** The tab record is local, so a client tabs API is a local write plus the owner's repair (`standTabTemplates`, `order-names-its-tabs`), and the **post-boot template seating** moves to the renderer, where the census already arrives. The API surface (`ctx.tabs`) is still a design add. |
| **`D-7` — placement** | **Partly.** A record `zone`/`index` write is local, so the paint reads it without a bridge turn; the **re-parent itself is still a graph attach**, and the **resize strip** is still the affordance's missing second instant. Neither is closed by the move. |
| **the two-store policy question** (the replica's cross-cutting #3) | **Answered.** Render-driving state is the render host's; the profile keeps its own and the realm's image. |
| **the bridge round-trip on every layout write** | **Gone** for layout; the channel remains the module data's. |
| **`D-11` roster / `D-12b` residual / `D-2`/`D-3`/`D-4`/`D-5`/`D-8`/`D-9`/`D-10`/`D-14`/`D-20`** | **No.** Their data is not the three records (groups are the registry's; storage/families/styles/stage/zones-as-capability/menus/settings/census are separate). |
| **NEW: the agent's layout reading** | **Opened** unless the read route in §2(b) lands with it. |
| **NEW: the realm image's size and save cadence** | **Opened**: the image is the whole store; a save per write is the store's own cadence, and the profile write is one record's. |

## 4. The stages, in order, each with its own rows

1. **Stage 0 — the routes (no record moves).** The realm image read/save pair, the agent's realm read route, and their rows (the image round-trips across a restart; the read route answers a pane/tab/zone shape; a save with no route refuses by name). *Closes nothing; opens nothing; it is the ground.*
2. **Stage 1 — `zones`.** The smallest family: the declaration and `zones-must-stand` move to the realm construction; the zone paint reads locally; `IPC_VIEW_ZONES_COMMIT` retires. Rows: the four zones minted in the realm; a size write lands locally; a restart restores.
3. **Stage 2 — `panes`.** `panes-must-stand`, the module panes' second instant (the census is renderer-side already), the drag/placement paints. Rows: the foundation's panes at the realm creation; a module pane minted when its frame arrives; a `zone` write re-parents. *This is where `D-7`'s placement half gets its data half.*
4. **Stage 3 — `tabs`.** The six declarations, the `order`/`landing` seats, `standTabTemplates`; `IPC_TABS_*` retire (the client half's `ctx.store` is the same store). Rows: the order/landing/row shape; a template seated post-boot; a close removes the row and the order key. *This is where `D-6`'s data half closes.*
5. **Stage 4 — the retirement.** The main-side view/tabs record modules lose the three families; the `data.*` declared roots shrink; the bridge's layout routes retire in favour of the read route; the census/figures/carriers re-grain. **No partial state may ship between stages**: each stage's leg is four legs green and a suite on a clean tree.

## 5. What must be true before Stage 1

- **The realm store's image round-trips** a restart through the profile record, with no second writer.
- **The agent's layout reading** is answered by the read route, so the move does not silently delete a surface.
- **The tier reading is unchanged**: `panes`/`tabs` remain `file` (durable through the image), `zones` remains `mem`; `declared-tier` still refuses an outside writer at the wrong tier — now on the realm surface.
- **The two-instant shape survives**: the creation repair at the realm construction, the additive second pass when the census stands; the renderer already holds the census and the registry.

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[{"path":"strata/records/modularity-render-store-migration.md","d":"D-354","why":"NEW - the migration plan: the three render-driving records move to the realm store, with the durability and agent-reading questions named"}]}
```
