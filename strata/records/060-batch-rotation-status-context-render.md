# `0.6.0` batch — capability rotation, module service status, the trusted context fields and the two render seams

**Status:** LANDED (implementation; `0.6.0` remains prepared, not published) · **Date:** 2026-12-23 · **Source:** the
operator's *"Proceed with recommended order and wrap into 0.6.0 minor"* after the adjacent-FR scan.

## What landed

### D-132 — capability-ring rotation is reachable (`D-626`)

`rotateCapabilityKey(service)` looks up the live service runtime and drives `rotateRuntime`: a fresh ring kid is provisioned,
the old kid is overlapped on the control channel, and the next token is signed by the new kid. The operator panel gains
**Rotate capability key** (the existing capability IPC, admin-gated, no MCP tool). `fr-foundation-01`'s `rotateRuntime` is no
longer a dead function; `D-132`'s three readings (no caller, no handle call, no panel action) are answered.

### FR-26's state arm — `service-status` on the declaring module's bus (`D-627`)

Every `service-*` transition is followed by **`service-status`** carrying the same bounded row the operator reads
(`state`, endpoint, pid/exit, digest, approval, the token-redacted log ring). It is also emitted once at activation for every
declared record, including `approval-required`/`stopped`, so an authored row can paint pid/digest/logs without the preload and
without reading the operator panel. The TOKEN and QUIT arms remain the `0.4.2` `capture`/quit answers; this adds only the
state arm.

### Runestone FR-FOUNDATION-02 — the remaining trusted context fields (`D-628`)

`InvocationCaller`/`HostInvocationContext` gains the optional trusted members `groups`, `sessionExpiresAt`,
`mutatingToolNames`, `localOrigin` and `boundary` (`ui`/`mcp`/`internal`/`system`). The MCP caller supplies the recognized
agent token's `groups` and `boundary:'mcp'`; the window caller supplies `boundary:'ui'`; the stdio operator is `mcp`. The
fields are never accepted from module args and are copied into the per-call register. A composition that requires a field it
cannot supply still fails closed in its own resolver; the foundation supplies the door and the fields it knows.

### FR-25 / FR-29 — the two render seams (`D-629`)

- **FR-29 R1 (event pass-through)**: the DOM handler now appends a frozen event view (`type`, `key`, `code`, `isComposing`,
  modifiers, `isTrusted`, `defaultPrevented`, a bound `preventDefault()`, and the control's `value`) as the **last** argument.
  A value-bearing control keeps its value as `args[0]`; a `contenteditable`/keydown body receives the event. R2 (`when` on
  `HandlerDef`) remains `provident-ssr`'s; the FR accepts either form.
- **FR-25 (apply target)**: **left OPEN in this batch.** A first attempt to check `liveNodeHandle(state.targetId)` at apply time
  refused the app's own initial landing/error pages (their targets are not yet live at that turn), so it was reverted; the
  failure is recorded rather than shipped. The apply-turn `render-refused {space, reason}` event remains for a `layer-apply`
  that answers non-applied; the target-resolution half awaits a consumer repro on 0.6.0. The consumer's `D-95` live row stays
  its own to re-run.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"src/main/modules/capability-runtime.ts","d":"D-626","why":"D-626: rotateCapabilityKey for the live service runtime"},
{"path":"src/shared/types.ts","d":"D-626","why":"D-626: rotate-capability-key joins the capability action"},
{"path":"src/main/main.ts","d":"D-626","why":"D-626: the rotation IPC arm"},
{"path":"src/renderer/auth-admin.ts","d":"D-626","why":"D-626: the panel's Rotate capability key action"},
{"path":"src/main/modules/service-lifecycle.ts","d":"D-627","why":"D-627: the service-status event and activation row"},
{"path":"src/shared/module-contract.ts","d":"D-628","why":"D-628: the trusted context fields"},
{"path":"src/main/mcp-server.ts","d":"D-628","why":"D-628: groups/boundary in the MCP caller"},
{"path":"src/renderer/render-pipeline.ts","d":"D-629","why":"D-629: render-refused on a non-applied layer-apply (the target check was reverted)"},
{"path":"src/renderer/runtime.ts","d":"D-629","why":"D-629: the frozen DOM event view appended to handler args"},
{"path":"docs/guides/services.md","d":"D-627","why":"D-627/D-626: service-status and the rotation action"},
{"path":"docs/guides/modules.md","d":"D-628","why":"D-628/D-629: context fields, event view and render-refused"},
{"path":"tests/integration/module-system/capability-runtime.test.ts","d":"D-626","why":"D-626: the service-level rotation path"},
{"path":"tests/integration/module-system/capability-service.test.ts","d":"D-628","why":"D-628: the register preserves the trusted fields"},
{"path":"tests/integration/module-system/service-lifecycle.test.ts","d":"D-627","why":"D-627: the service-status row/no-token row"},
{"path":"tests/unit/dom-event-view.test.ts","d":"D-629","why":"D-629: EV-1/EV-2, the event snapshot"},
{"path":"README.md","d":"D-626","why":"D-626: the 0.6.0 batch named in the prepared release paragraph"},
{"path":"demo/pane-drag-demo/demo.mjs","d":"D-118","why":"D-118: rebuilt because the renderer/shared changes are demo inputs"},
{"path":"strata/decisions.md","d":"D-626","why":"D-626..D-629: the batch rulings"},
{"path":"strata/records/060-batch-rotation-status-context-render.md","d":"D-626","why":"D-626: this record"}
]}
```
