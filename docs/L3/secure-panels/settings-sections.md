# L3 — `secure-panels` (settings sections): the two ids, the pinned-set argument, and the rebuild that is the instant

- **Layer:** L3 · **Module:** `secure-panels` · **Unit:** `modularity` · **Branch:** `main` · **Rev:** 1 — **THE STRUCTURE `C-21` ORDERS** (`D-408`; the design is `docs/L2/secure-panels/settings-sections.md` rev 1)
- **Inputs:** `docs/L1/modularity-rows.md` §4 `C-21`, `docs/L2/secure-panels/settings-sections.md` §1–§6, `src/shared/settings-door.ts`, and `src/renderer/secure-panels.ts`'s placeholder merge (`S-21`)
- **Write scope:** `docs/L3/secure-panels/` (brief §3); `src/**` read-only at this layer (D-3) · **Status:** LANDED — the door, the frame, the pinned set, the fill filter, the second instant and the battery are on the tree.

## 1. The shape, in three names

- **`src/shared/settings-door.ts`** — the pure half: `declaredSettings`, `settingsDeclarationsOf(shape)` (LOADED rows only, valid id, non-empty label), `settingsRegionIdOf(module, id)` and `settingsSectionIdOf(module, id)`. **THE TWO IDS ARE ONE SPELLING** the pane and any fill target share, so a module never writes a parent id of its own.
- **`SecurePanels`'s frame** — `paneEnvelope(roster, sections)` appends one `group-row` group per section inside `settings-pane`: a `label` carrying the module's heading and a `div` whose `props.id` is the region. **NO NEW CLASS AND NO NEW SHEET RULE** (`journal-length`'s precedent).
- **`SecurePanels`'s pinned set** — `this.pinned = [...PLACEHOLDER_IDS, ...regions]`, recomputed at every composition and passed to `mergeIntoEnvelope` and to the fill. **`fillPlaceholders` keeps its one walk**; only the set it consults widens.

## 2. The instants, and the guard

- **THE CONSTRUCTOR** reads `opts.settings` and composes the boot document.
- **`recomposeSettings(sections)`** compares the held and handed sets by `module|id|label`; **an unchanged set returns `{added: [], removed: []}` and rebuilds NOTHING** (the supervisor's identity is the witness, the roster's own guard at `D-402`); a changed set updates `this.settings` and `this.pinned`, then `standDocument()` + `render()` + `refresh()`. A relabel rebuilds (the heading is painted) and names no added/removed id.
- **THE RENDERER** re-derives the set at the boot, at every registered frame and in the census reconcile (`settingsDeclarationsOf`), hands it to the pane, and admits a fill whose parent is one of the declared regions in the same turn. **THE PANE'S JOURNAL RESETS ON A REBUILD** — the stated cost, inherited from the roster's instant and the fill's.

## 3. What the battery drives, and what it does not

`SE-1`–`SE-4` (`tests/integration/secure-panels/settings.test.ts`) drive the REAL pane under the shim: the frame and its heading, the fill under a declared region, the skip of an undeclared parent by name, the derivation and the admission, and the second instant with its no-rebuild guard.

**NOT DRIVEN HERE**: the renderer's own `recomposeSettings` call sites (read off the source and the derivation, as the roster's and the panes' instants are), and a rendered-surface measure of a section's paint — that is the `panes`/`ui` legs' grain, and this slice adds no new surface.

## 4. Assumptions, each with the alternative it rejected

- **`ASM-SP-S4` — the pinned set is an ARGUMENT, not a module-level constant.** Rejected: adding the declared regions to `PLACEHOLDER_IDS`, which is the foundation's closed four and is read by other modules.
- **`ASM-SP-S5` — the frame reuses `group-row`.** Rejected: a new class and sheet rule for one surface, which would be a presentation decision taken without a measurement.
- **`ASM-SP-S6` — a section's removal is the pane's rebuild, not a per-node withdrawal.** Rejected: withdrawing the region's children one by one, which would leave the heading and the region's id standing with no declaration behind them.

```boundary-declared
{"unit":"modularity","layer":"L3","module":"secure-panels","writes":[{"path":"docs/L3/secure-panels/settings-sections.md","d":"D-408","why":"NEW - the section door's structure: the two ids, the pinned-set argument, the instants and the guard, and the battery's grain"}]}
```
