# The downstream replica's open issues — re-read at `D-406` (`D-407`)

**Source.** `strata/records/modularity-downstream-open-review-2026-12-01.md` (the `DEFECTS.md` re-read at `618ac3e`), re-read
against this head. **This page decides nothing new about the downstream**; it moves each entry's STATUS and names the row or
commit that moved it, so the next pass reads one table instead of a month of decisions.

## 1. The set at `618ac3e`, and where each entry stands now

| Downstream | State at this head | The row that moved it |
|---|---|---|
| **D-1** a client half cannot call its own main half | **CLOSED** | `D-367`: `ctx.call(tool)` is the client ctx's sixth key, the caller's OWN declared tool, `call-foreign` for another module's |
| **D-2** no sanctioned storage/filesystem | **CLOSED** | `D-403` (`C-18`): `capabilities.storage[]`, `ctx.storage(name)`, the jailed handle, `ST-1`–`ST-7` |
| **D-3** no module-declared data family | **CLOSED** | `D-405` (`C-19`): `capabilities.families[]`, the host's one repair over the realm store, `FM-1`–`FM-7` |
| **D-4** no stylesheet contribution | **CLOSED for the sheet** | `D-406` (`C-20`): `capabilities.styles[]`, one `<style>` node per sheet, `STY-1`–`STY-4`; **a token contract is a named deferral** |
| **D-5** the stage is a foundation placeholder | **ANSWERED** | `D-397`: the stage's own id (`stage`) and the placeholder retired; `S-19`/`S-20`: a template's `stage` action is the page the stage shows; `D-404`: a post-boot module's template seats. **The stage container stays one per app by design** — a module owns the PAGE, not the shell — so no `capabilities.stage` is minted |
| **D-6** dynamic tabs | **HALF** | data half closed at `D-361` (the realm's tab record); post-boot templates closed at `D-404`; **`ctx.tabs` is OPEN** |
| **D-7** module panes second-class | **ANSWERED** | FR-07: the derived strip list (`D-384`/`D-396`), the composed placement loop (`D-381`), the focus member (`D-391`), the host's chrome (`D-383`–`D-386`) |
| **D-8** zones are a closed four | **PARTLY** | `D-392`/`D-395`: a module declares its own zone inside the stage, typed; **the foundation's four stay closed, and a module zone states no axis (`AN-53`, deferred)** |
| **D-9** no native menu/dialog/IPC route | **OPEN** | a policy decision and a new surface; nothing landed |
| **D-11** the settings surface takes no contribution | **HALF** | `D-402`: the roster's second instant (a post-boot group's toggle exists); **`capabilities.settings` is OPEN** |
| **D-14** no module-to-module API | **ANSWERED AS THE EVENT BUS** | `D-375`: `ctx.emit`/`on` on both halves; **a cross-module `call` is refused by design** (`call-foreign`) and is a policy question, not a missing door |
| **D-20** no app-owned pre-seed | **OPEN (INFO)** | the operator's `module.setDisabled` exists; an app-owned artifact is not provided |
| **D-10a** the app namespace as written | **REFUSED** | `D-351`: `module:<name>.<tool>` is the contract; a public-name mapping is a capability decision |

**AND THE ROWS THAT CLOSED BEFORE THIS WINDOW STAY CLOSED**: D-12a/D-12b (`D-351`/`D-363`), D-13 (`D-352`), D-15–D-19
(`D-351`–`D-353`), D-10b/D-10c (`D-351`/`D-363`).

## 2. What is actually left, and the order it is worth taking

1. **`D-11`'s settings half** — `capabilities.settings[]`: a module's own section, row or control on the settings surface,
   painted by the pane the roster already renders. The nearest of the remaining, and the last thing the settings surface
   cannot take.
2. **`D-6`'s `ctx.tabs`** — a tab API (open, close, order) for a module, on the realm's own tab record. The record is the
   realm's; the door is what is missing.
3. **`D-9` and `D-20`** — policy items (a native dialog surface; an app-owned pre-seed artifact), each needing a ruling before
   a capability.
4. **`AN-53`** — a module zone's axis, with the residuals; **`AN-54`** — the suite's e2e lock grouping, with the residuals.

**NO ENTRY IN THIS TABLE IS A BLOCKER ANY MORE**: D-1, D-2, D-3 and D-4 were the downstream's blockers, and each is closed
with its own declaration, its own inverse and its own battery.

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[{"path":"strata/records/modularity-downstream-recheck-2026-12-03.md","d":"D-407","why":"NEW - the downstream register re-read at D-406: every entry's state, the row that moved it, and the four items actually left"}]}
```
