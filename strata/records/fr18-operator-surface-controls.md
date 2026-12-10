# FR-18 — the operator settings surface configures a module-contributed control, not only paints it

**Status:** LANDED (`D-505`; the runtime-fill path completed at `D-506`/FR-19) — the bodyless named handler runs the
contributing module's action · **Priority:** P1 · **Source:**
the downstream's `foundation-requests/FR-18-operator-surface-controls.md`, `DEFECTS.md` D-37 (MED), and
`FOUNDATION-UPDATE.md` SEVENTY-NINTH. **No upstream package byte changed.**

## The gap the downstream measured

A settings section is framed and the module's fill is laid out, but the control is inert:

| measurement | result |
|---|---|
| the section frame | `settings-section-astrographer-app-search` **441 × 81** |
| the module's fill | `settings-astrographer-app-search` **194 × 73**, **3 children** — label, `settings-topk`, `settings-status` |
| a real input event (`value 7`) | the module's record is unchanged (`workspace.topK` stays **10**) |
| `provident.dispatch` to the control | `unresolved target: {"kind":"cssId","cssId":"settings-topk"}` — not in the main graph’s registry |

**The cause.** The operator surface is a SECOND, ISOLATED graph (`secure-panels.ts`). That isolation is deliberate: the
agent cannot reach its handlers, and the security controls are host-only. The isolated envelope carries the foundation's
handler bodies; a module-contributed node whose handler is a NAME (`{name:'settings-topk', event:'input'}`) has no resolver
there, so it is painted and dead.

## The landing (`D-505`)

- **`SecurePanelsAction`** is the pane's view of the action table: `{module, name, fn}`. The renderer hands the pane a
  LIVE reader (`() => moduleRouter.actions()`), so a module installed after the pane’s boot is reachable when its fill
  arrives.
- **`installModuleActions`** walks the isolated nodes. For a node under a settings region, the CONTRIBUTING section module
  is the only scope: a bodyless handler whose name has an action in THAT module gets a live body; a same-name action from
  another module is never reached. A handler that already carries a body (a host control, or a module-authored body) is
  untouched; a name no action publishes stays inert.
- **The action body** calls the module's own function with its captured `ctx` (the same `undefined` first argument the main
  graph and the stage builder use) and the event's args. The module's store write is its own; the host pins no value
  store.
- **Refusals are shown, not swallowed.** Each section frame gains a host-authored line `settings-status-<module>-<id>`
  beside the module's region. A returned `{status:'refused'|'rejected'|'contained'}` names its `message`/`reason`; a throw
  shows its message; a string shows its text; a plain success clears the line. The module's own status node and UI repaint
  remain the module's.
- **Async is awaited.** `settleDispatch` awaits every thenable a handler returned before `flush`/repaint, so a module action
  that calls `ctx.call` or an async store write lands before the pane shows its result.

## The two invariants, kept

(a) **The agent cannot reach the operator graph.** No MCP dispatch, alias or list target is added; the pane graph is the
same isolated scope, and `provident.dispatch`/`list_targets`/`get_rendered_html` still cannot drive it. (b) **The
operator's change reaches the module's own handler and store.** The resolved body is the module's action function; its
`ctx` is the module's, so its store write and its own UI repaint are the module's. The host writes only its status line.

**Not changed:** the security controls (`FR-11` §4) stay host-only; a module cannot declare a control that writes grants,
the token or the journal cap. The host's own controls carry bodies and are never in the ownership map.

## Acceptance rows

- **OC-1** (`SE-5`) — a section fill with a bodyless `prefs-apply` handler runs the CONTRIBUTING module's action and not
  another module's same-name action; a refused answer shows on `settings-status-prefs-module-prefs`.
- **OC-2** (`SE-6`) — an async action is awaited; its throw shows the message on the same line.
- **OC-3** (`SE-7`) — the host's `token-gen` body is unchanged by a module action of the same name.
- **OC-4** — the downstream live battery's row (`control → module action → store change` read back through the module's
  tool; repaint without reload; agent dispatch/list_targets still closed; security controls untouched) is the replica’s to
  run against the deployed foundation.

## Follow-up — the runtime fill path (`D-506`, FR-19)

The composition-time rows above were not sufficient for the real client half: its post-evaluation
`ctx.graph({parent: settings-region, …})` seats nodes through the placeholder walk but never went through
`fillPlaceholders`, so the action install never re-ran. `D-506` routes that fill to `panels.acceptContribution` (the
section owner only), which calls the fill turn and re-installs the bodies; `moduleRouter` is bound before the pane and
`refreshActions` catches a router that stands after it. `SE-8`/`RW-M0` are that path's rows.

## Scope

`src/shared/settings-door.ts` (the host status id), `src/renderer/secure-panels.ts` (the action table, install, body,
status, async settle), `src/renderer/renderer.ts` (the late-bound action reader), the settings integration rows, the
guide, and the `D-118` bundle. No new MCP/IPC surface and no record member.

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[{"path":"strata/records/fr18-operator-surface-controls.md","d":"D-506","why":"D-506: the FR-19 runtime-fill follow-up and the record's status pointer"}]}
```
