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
| **D-4** no stylesheet contribution | **CLOSED** | `D-406` (`C-20`): `capabilities.styles[]`, one `<style>` node per sheet, `STY-1`–`STY-4`; the token set is published at `D-425` (`STY-5`) |
| **D-5** the stage is a foundation placeholder | **ANSWERED** | `D-397`: the stage's own id (`stage`) and the placeholder retired; `S-19`/`S-20`: a template's `stage` action is the page the stage shows; `D-404`: a post-boot module's template seats. **The stage container stays one per app by design** — a module owns the PAGE, not the shell — so no `capabilities.stage` is minted |
| **D-6** dynamic tabs | **CLOSED** | the static/keyed half (`D-361` data, `D-404` post-boot templates, `D-409` `ctx.tabs`) and the runtime half (`D-503`: runtime target, per-row label, stage-by-target and the page mint) |
| **D-7** module panes second-class | **ANSWERED** | FR-07: the derived strip list (`D-384`/`D-396`), the composed placement loop (`D-381`), the focus member (`D-391`), the host's chrome (`D-383`–`D-386`) |
| **D-8** zones are a closed four | **CLOSED** | `D-392`/`D-395`/`D-410`: a module declares its own zone inside the stage, typed, with its own `axis`; the foundation's four stay closed |
| **D-9** no native menu/dialog/IPC route | **CLOSED** | `D-413`/`D-418` (`C-23`): the host-owned dialogue door, read and write and directory halves (`D-420`, `D-421`) |
| **D-11** the settings surface takes no contribution | **CLOSED** | `D-402` (the roster's second instant) and `D-408` (`C-21`): `capabilities.settings[]`, one framed section per declaration |
| **D-14** no module-to-module API | **ANSWERED AS THE EVENT BUS** | `D-375`: `ctx.emit`/`on` on both halves; **a cross-module `call` is refused by design** (`call-foreign`) and is a policy question, not a missing door |
| **D-20** no app-owned pre-seed | **ANSWERED** | `D-415`: a production release deploys its own module set as a build product |
| **D-10a** the app namespace as written | **REFUSED** | `D-351`: `module:<name>.<tool>` is the contract; a public-name mapping is a capability decision |

**AND THE ROWS THAT CLOSED BEFORE THIS WINDOW STAY CLOSED**: D-12a/D-12b (`D-351`/`D-363`), D-13 (`D-352`), D-15–D-19
(`D-351`–`D-353`), D-10b/D-10c (`D-351`/`D-363`).

**D-35 / FR-17 (2026-12-09) — THE RUNTIME PAGE'S AUTHORED-IDS DEFECT.** The RCA (`../Provident-Demo/RCA-runtime-tabs.md`)
found the page never vanished: runtime pages reuse authored ids, so the global DOM read answered an earlier page. The door,
row label/target, row-id namespace, page mint, focus and author ordering were measured sound. `D-504` lands the page-scoped
`ctx.node({kind:'stage', pageId, nodeId})` lookup (`Runtime.liveNodeHandleIn`); the record is
`strata/records/fr17-runtime-page-scoped-lookup.md`, with `M-9` and `PS-1` as its rows.

## 2. What is actually left, and the order it is worth taking

**NO POLICY ITEM IN THIS TABLE IS OPEN.** The four blockers closed early
(`D-1`–`D-4`), and the last policy items closed at the
`D-412` rulings and their units: the dialogue door (`D-418`/`D-420`/`D-421`), unique names (`D-414`), the build-product
pre-seed (`D-415`), the kept fail-safe (`D-416`), the focus route (`D-417`/`D-419`), the settings sections (`D-408`), the
tab door (`D-409`), the token set (`D-425`), the client storage door (`D-426`), the declared undo (`D-427`) and the
`AN-52` answer (`D-428`).

**WHAT REMAINS IS AUTHORIZED WORK, NOT A QUESTION** (`D-430`–`D-433`): the read-only register pane, the pane-zone admission
check, the keyboard plus `provident.window`, and the parity gap those two close. Services and the tab widenings are REFUSED
by ruling; the settings overlay is the one sanctioned parity exception. **`D-6` is closed whole at `D-503`**: a declared
template can now open a runtime row with a module target/label, the row's label is the module's own write through the
record, and `ctx.render.stage(target)` resolves and mints the row's page. The row/order/active state persists; a module
re-authors its active page on activation after a restart.

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[{"path":"strata/records/modularity-downstream-recheck-2026-12-03.md","d":"D-504","why":"D-504: the D-35/FR-17 page-scoped lookup lands"}]}
```
