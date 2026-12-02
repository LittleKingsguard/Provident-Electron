# The downstream replica's open issues — a re-read at `618ac3e` (`D-364`)

**Source.** `/home/rarasey/Projects/Provident-Demo/DEFECTS.md` (D-1…D-20), the Astrographer replica's report against
this foundation. It is a **downstream register** and none of it patches the foundation. This page re-reads every entry
against the current tree and says which are closed (with the row/commit that closed them), which are **open**, and where
the open site is. **No code changes in this review.**

## 1. What the downstream calls closed, and by what

| Downstream | Status | The evidence |
|---|---|---|
| **D-12a** installed census dropped `listeners`/`services`/`placeholders` | **CLOSED** (`D-351`) | the census row carries the whole declared surface; `tests/module-tools.test.ts` |
| **D-12b** `facts().placeholders` hard-coded `[]` | **CLOSED** (`D-351` + `D-363`) | `main.ts`'s `facts()` reads `moduleRegistry.declaredPlaceholders()`; the foundation's four now stand in `src/shared/placeholders.ts` and in the main registry's foundation |
| **D-13** `hooks`/`transforms` declared, never executed | **CLOSED by removal** (`D-352`) | the two members left `ModuleCapabilities`; the grammar no longer promises them |
| **D-15** token scan refuses the bare word `window` | **CLOSED** (`D-351`) | the scan refuses the bridge spellings (`window.provident`, `globalThis.provident`, brackets) and the four IPC names; a "Content-window" hint passes |
| **D-16** seed idempotent by name, not content | **CLOSED by version** (`D-352`) | a newer artifact replaces the row; an equal version is skipped; the hash is not compared (the version is the key) |
| **D-17** the guide's own `^0.1.0` example never activates | **CLOSED for the docs defect** (`D-351`) | the example is exact and the grammar says a caret reads unsatisfied; caret support itself is **not** taken |
| **D-18** two `ModuleManifest` declarations | **CLOSED** (`D-351`) | `types.ts` holds the one manifest; `module-contract.ts` re-exports it |
| **D-19** a runtime-applied object `css.style` renders empty | **CLOSED at `provident-ssr` 0.6.2** (`D-353`) | the engine normalises at the css STATE boundary; `tests/integration/producing-runtime/css-style-boundary.test.ts` |
| **D-10b** the HTTP transport drops dynamic module tools | **NOT REPRODUCED** (`D-351`) | the per-POST builder registers them; `tests/integration/mcp-surface/dynamic-http.test.ts` |
| **D-10c** the tool-name spelling (`:` vs `.`) | **DECIDED** (`D-363`) | the published `module:<name>.<tool>` is the contract; no alias is minted; a strict client's warning is the client's |

## 2. The remaining open issues, by severity and site

### BLOCKER

- **D-1 — a module's client half cannot call its own main half.** `ClientHalfCtx` is still five keys —
  `store`, `onDelivery`, `action`, `graph`, `log` (`src/shared/module-contract.ts:163-170`) — and `ctx.store` on the
  client is the realm WASM store while the main half's `store` refuses every verb `reentrant-call`
  (`src/main/modules/activation.ts`). **No `ctx.request`/RPC member exists.** The `C-17` service door is the
  **main half → external** route and does not answer this. **The two blobs remain:** the replica's client corpus and
  main corpus are separate.
- **D-2 — no sanctioned storage/filesystem capability.** `ModuleCapabilities` has `tools`, `listeners`, `groups`,
  `panes`, `templates`, `services`, `placeholders` and no `storage` (`src/shared/types.ts:275-297`). The realm store is
  the host's image, not a per-module durable root; the main store refuses. **A module cannot persist a file.**
- **D-3 — no module-declared data family.** `main.ts`'s `profileDataSurface` now declares none (Stage 4) and the realm's
  five roots are the foundation's; `capabilities.families` does not exist and `declaredRoots` is not composed from a
  module. A module still cannot express `display`, documents, links or templates as a record family.

### HIGH

- **D-4 — no CSS/stylesheet/theme-token contribution.** There is no `capabilities.styles`; `src/renderer/index.html` is
  the one sheet, and a module's only styling is authored `css.style` plus the foundation's classes. **The object
  `css.style` half of D-4/D-19 is closed at 0.6.2; the stylesheet/token capability is not.**
- **D-5 — the stage remains a foundation placeholder.** `DEMO_CONTENTS_ID` is the one stage id and the demo module fills
  it; `PLACEHOLDER_IDS` is the closed four (`src/shared/placeholders.ts` now), and none is an app-owned stage. No
  `capabilities.stage`; disabling the shipped `demo` module is an operator action, not a module capability.
- **D-6 — dynamic document tabs: the DATA half closed, the API and post-boot templates open.** The tab record is the
  realm's from `D-361`, so an app-side write is local. **`ctx.tabs` does not exist**, and the template seating is the
  **boot array**: `templateDeclarations` is built from `censusRows` once (`src/renderer/renderer.ts:2376`) and
  `standTemplates(templateDeclarations)` at `:2492`/`:2552`; a post-boot `module.install` frame carries only
  `{module, client}` and the array is not recomposed. A module can open a tab only through `provident.focus`'s target
  act, and cannot reorder/close by API.
- **D-7 — module panes are still second-class; the foundation's placement is green.** Three residuals, all
  sited: (1) **the resize strip** is the fixed `PANE_DRAG_HANDLES` list (the three foundation panes,
  `src/renderer/renderer.ts:659-671`), and `gutter-affordance` has no `attachHandle`; (2) **module-pane placement**
  loops `DECLARED_PANE_IDS` (`driveZoneArrangement`, `src/renderer/renderer.ts:4692`), so a module pane's record
  `zone`/`index` does not re-parent it — **`D-363`'s "the re-parent is delivered" is narrowed to the foundation's
  three panes by `D-364`**, and this loop's grain is the open arm; (3) **pane focus** has no family
  (`provident.focus` is a tab act). The foundation panes' placement data half and the `AL-17` relocation **are**
  green.

### MED / LOW / INFO

- **D-8 — zones are a closed four.** The four ids/axes/collapse controls are authored literals; no
  `capabilities.zones`. Astrographer uses the same four, so this is full-customisability, not a blocker.
- **D-9 — no native menu, dialog or new IPC/preload route.** `Menu.setApplicationMenu(null)`; the menus module is a
  page-level role route; no host-owned open-file/directory. A module still cannot express File → Import….
- **D-11 — the settings/security surface takes no module contribution.** There is no `capabilities.settings` (row,
  control, token field); a module group's toggle is painted from the **boot** roster (`SecurePanels` composes its
  envelope in the constructor), so a post-boot group has no toggle. The **settings contribution** and the **roster
  recomposition** are both open.
- **D-14 — no module-to-module API.** No `ctx.modules`/`call`; cross-module coordination is by authored ids or the
  shared realm store.
- **D-10a — the app namespace is refused as written.** `provident.*` is the foundation's; a module publishes
  `module:<name>.<tool>`. A public-name mapping is a capability decision, not a defect fix; it is **refused as
  written** (`D-351`).
- **D-20 — shipped modules cannot be disabled by a module; the operator path exists.** `module.setDisabled` (the
  operator's registry toggle) can disable `demo`/`menus`; an **app-owned pre-seed** (a profile artifact) is not
  provided. INFO, not a blocker.

## 3. What the remaining set has in common

The open BLOCKERs are **one class**: the module contract has no **module-scoped request/storage/family** door. `C-17`'s
service door is the pattern (declaration = allow-list, host owns the endpoint, inverse at deactivate); a single
`capabilities.storage`/`families`/`request` unit could retire D-1/D-2/D-3 together, with D-4/D-5 following as
contributions. The HIGH residuals D-6/D-7 are **renderer-side second instants** (tabs API + template re-seat; pane
strips + composed placement + focus), not contract shape. D-8/D-9/D-11/D-14 are independent contributions.

**Recommended order, if the downstream is to be unblocked:** (1) the module-scoped request door (D-1) — it is what lets
a client half reach its main half at all; (2) `capabilities.storage` (D-2) and `capabilities.families` (D-3) on the
same host-owned pattern; (3) D-7's module-pane strip/placement and D-6's `ctx.tabs`/post-boot templates, which are the
downstream's core render surface; (4) D-4/D-5/D-11, then D-8/D-9/D-14. D-10a is a policy decision and D-20 is an INFO
note.

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[{"path":"strata/records/modularity-downstream-open-review-2026-12-01.md","d":"D-364","why":"NEW - the downstream DEFECTS.md re-read at this head: closed set, open set, sites and recommended order"}]}
```
