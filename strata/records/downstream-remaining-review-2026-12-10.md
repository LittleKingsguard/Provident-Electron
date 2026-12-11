# Downstream remaining review — D-29, D-28, D-36, D-3/UR-09 (2026-12-10)

**Status:** REVIEWED — none blocks the replica; one docs gap fixed, three dispositions recorded. **Source:** the user's
remaining-from-downstream list, after the FR-18/FR-19 lane. **No `src/**` byte changed.**

| Downstream item | Our disposition | Why |
|---|---|---|
| **D-29** (MED) host-composed pane chrome (`move-*`, `collapse-*`, `resize-*`) carry no graph handlers; `provident.dispatch`/`list_targets` cannot reach them, the panes record is the agent route | **ACCEPTED BY DESIGN — no code** | The chrome is the foundation's host-composed surface (`D-384`..`D-386`), not a module's authored content. Its acts are the host's own listeners (real operator clicks, proven live), and the **panes record is the agent route**: the agent sets `zone`/`index`/`width`/`height`/`collapsed` through the store, which is the one authority. Adding graph handlers would duplicate that authority and expose chrome moves to synthetic dispatch. The operator's real click remains the UI route; the record is the agent route. No second handler is warranted. |
| **D-28** (LOW, docs) the guide never states the DOM→handler argument rule | **FIXED** | `docs/guides/modules.md` §3.1 now states: value-bearing controls (`input`/`textarea`/`select`) pass `value` as `args[0]`; a **contenteditable passes no value argument**; a click passes none; a synthetic `provident.dispatch` passes exactly its request args. Read `value` defensively when one handler serves both. |
| **D-36** (LOW, engine) Gnosis wire uses snake_case while its contract comments say camelCase; the replica tolerates both | **NO FOUNDATION ACTION — downstream-owned** | The Gnosis wire is the replica's own; this foundation has no Gnosis surface. The replica already tolerates both spellings; a rename is a downstream module change, not a foundation defect. Keep it in the downstream catalogue. |
| **D-3 partial / UR-09** the family shape/authority landed; the remaining host-owned family authority policy never landed and is not needed | **CLOSED — NOT REQUIRED** | `capabilities.families` and the host repair landed (`D-405`), and `authority: module+agent` landed (`D-469`). The remaining “host-owned family authority policy” has no consumer in the replica and no requirement in this corpus; it stays unbuilt by decision, not by omission. |

## D-29, stated more fully

The foundation composes a module pane's container and chrome with derived ids (`pane-<id>`, `move-<id>`,
`collapse-<id>`, `resize-<id>`, `status-<id>`) and host listeners (`D-384`–`D-386`). The chrome is provident graph data,
but its **acts are host acts**, not module actions: the operator's click moves/collapses/resizes through the host listener,
and the agent's equivalent is the panes record (`workspace`/`panes`), not a synthetic graph dispatch. The user measured the
operator path live; the agent route is the store. That is the intended two-route shape, not a missing resolver. If a later
request wants synthetic chrome dispatch, the fix shape is to route the synthetic act through the **same pane record**, not
to add a second graph handler that could disagree with it.

## D-28, the rule now stated

A real DOM event on a value-bearing control passes its `value` as the handler's first argument; a contenteditable has no
`value`, so it passes none; a click passes none; a synthetic dispatch passes the request's own args. A handler that reads
`value` must tolerate `undefined`/absence when it also serves a contenteditable or a click.

## Scope

`docs/guides/modules.md` (the DOM→handler rule), `strata/decisions.md` (this review's row), `strata/records/handover.md`
(the UR-09 note), and this record. No code, no package, no MCP/IPC surface.

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[{"path":"strata/records/downstream-remaining-review-2026-12-10.md","d":"D-508","why":"D-508: the downstream remaining-findings review"}]}
```
