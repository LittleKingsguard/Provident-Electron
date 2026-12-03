# L2 — `secure-panels` (settings sections): a declared section, a host frame, and one pinned region

- **Layer:** L2 · **Module:** `secure-panels` · **Unit:** `modularity` · **Branch:** `main` · **Rev:** 1 — **`C-21`'s SECTION DOOR** (`D-408`): a module declares a section of the settings surface; the pane frames it and pins one region; the module fills it
- **Ceiling:** 150 lines (class max); replaced, never appended (D-1, D-2) · **Citations:** a site and never an offset (D-41)
- **Write scope:** `docs/L2/secure-panels/` and `tests/integration/secure-panels/` (brief §3); `src/**` is read-only at this layer and neither package is ever modified (D-3, D-5)
- **Status:** LANDED — the declaration, the admission, the frame, the pinned region, the fill and the second instant are on the tree; the battery is `SE-1`–`SE-4`.

## 1. The intent, and the one rule it fixes

**THE SETTINGS SURFACE TOOK NO MODULE CONTRIBUTION** (`D-11`): its pane is the isolated graph `SecurePanels` composes from the roster and the security record, and the only module touch was the group roster's projection. A module with its own preference — a scope, a filter, a display choice — had no section and no control.

- **The module states a NAME and a HEADING; the host frames the section.** `capabilities.settings[] = [{id, label}]` is the allow-list. The pane authors one group per declaration — the heading, and one region whose id is `settings-<module>-<id>` — inside `settings-pane`, using the existing `group-row` class (no new class, no new sheet rule).
- **The module fills the region with its OWN nodes.** A contribution whose `parent` is the declared region seats through the SAME `ctx.graph` path a placeholder uses (`S-21`), so the control, its handler and its write are the module's — no new value store, no bridge route, no ctx member.
- **The pinned set widens by declaration, never by a pattern.** A fill lands under one of the foundation's four placeholders or one of the DECLARED regions, and nowhere else; a parent outside the set is skipped by name (`D-105`).

## 2. The declaration — `capabilities.settings[]`

| Member | Type | What admission does with it |
|---|---|---|
| `id` | `string` | lowercase, no `.` or `:` (the module's own namespace); **a duplicate is one refusal naming it** (`D-129`) |
| `label` | `string` | non-empty after trimming — a section a person cannot name is a section the pane would paint blank |

- **THE FOUR ADMISSION REFUSALS** (`style` door's shape): `settings-malformed` for no id, a bad id, a duplicate (`id:duplicate`) and an empty label (`id:label`).
- **THE READER IS THE JUDGE**: `settingsDeclarationsOf(shape)` skips exactly what `admitSettings` refuses, over the LOADED rows (`AN-33`).

## 3. The frame, the region, and the fill

- **THE FRAME**: per declaration, `settings-section-<module>-<id>` — a `group-row` group whose first child is a `label` carrying the module's heading and whose second is the pinned region `settings-<module>-<id>`. **BOTH IDS ARE `settings-door.ts`'S**, so the frame and any fill target cannot disagree.
- **THE FILL**: `mergeIntoEnvelope` and `fillPlaceholders` take the pinned set as an argument — the foundation's four PLUS the declared regions — and the renderer's frame path admits a contribution under either. **NOTHING ELSE CHANGED IN THE FILL**: the walk, the "adds children and redefines nothing" rule and the skip's name are the placeholder's (`S-21` §2–§3).
- **THE SECOND INSTANT** (`recomposeSettings`): a module installed after the pane was constructed declares a section the boot never read; the set is re-read and the document rebuilt. **THE GUARD IS THE READING** (`module|id|label`): an unchanged set costs no rebuild (the supervisor is the witness), a relabel rebuilds without naming an added/removed id, and a removed section takes its region with it.

## 4. What this does not buy, said plainly

- **No value store and no new ctx member.** The section's control is the module's node; where its value lives is the module's own decision (its `ctx.store`, a declared family, a `security.set` it is entitled to call). The pane contributes the frame and the region, not a settings record.
- **No new pane and no new sheet rule**: the frame reuses `group-row`, and the four foundation placeholders are unchanged.
- **No client-side route**: the section is framed by the renderer from the census rows; no IPC member moves.

## 5. The battery — `tests/integration/secure-panels/settings.test.ts`

- **`SE-1`** a declared section is framed (heading = the module's label, both ids authored) and its region seats the module's own control through `fillPlaceholders`.
- **`SE-2`** a fill under an undeclared region is skipped by name and reaches nothing.
- **`SE-3`** the derivation's LOADED filter and skips; admission's four refusals by name.
- **`SE-4`** the second instant: add, unchanged (no rebuild — the supervisor's identity), remove.

## 6. Assumptions, each with the alternative it rejected

- **`ASM-SP-S1` — the section is a frame plus a pinned region, filled through the placeholder path.** Rejected: a settings value store and a ctx member, which would make the pane the author of a module's setting.
- **`ASM-SP-S2` — the IDs are `settings-door.ts`'s and the module never spells a parent.** Rejected: a module-chosen parent id, which would let one module fill another's section.
- **`ASM-SP-S3` — the pinned set widens by DECLARATION and never by a pattern.** Rejected: a `settings-*` prefix rule, which would pin every id that looks like a region.

```boundary-declared
{"unit":"modularity","layer":"L2","module":"secure-panels","writes":[{"path":"docs/L2/secure-panels/settings-sections.md","d":"D-408","why":"NEW - C-21's section door on the settings surface: the declaration, the frame and region, the fill, the second instant and the battery"}]}
```
