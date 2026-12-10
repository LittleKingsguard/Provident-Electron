# FR-19 — a RUNTIME settings fill must reach the module action; the fill turn is the install turn

**Status:** LANDED (`D-506`; the payload's body shadow measured at `D-507`) — a post-evaluation settings fill re-enters
`fillPlaceholders` and the action install ·
**Priority:** P1 · **Source:** the downstream's `foundation-requests/FR-19-runtime-settings-fill-actions.md`, `DEFECTS.md`
D-37 (REOPENED / PARTIALLY RESOLVED) and `FOUNDATION-UPDATE.md` EIGHTIETH. **No upstream package byte changed.**

## The measurement that reopened D-37

`CH-244` (`D-505`) landed the operator control’s action resolution, but the live row still failed: a real input event on
`settings-topk` left `workspace.topK` at **10**, and the module’s status node and the host line were both empty. The lane
was present; the action did not run.

**Cause, read out of `dist/renderer/renderer.js`.** `SecurePanels.installModuleActions()` runs in the constructor, in
`fillPlaceholders(contributions)`, and on roster/settings recomposition. A client half can only contribute at runtime
(`ctx.graph({parent:'settings-astrographer-app-search', …})`); those nodes seat through the placeholder walk, but that path
never goes through `fillPlaceholders`, so the install pass is never re-run once the nodes stand. Two aggravating details:
the constructor’s pass reads `actions: () => securePanelsActions?.() ?? []` before `securePanelsActions` is assigned
(after `new SecurePanels(...)`), and the pass only rewrites handlers on nodes it finds in `supervisor.allNodes()`.

## SECOND MEASUREMENT — the actual fill payload (`D-507`)

The downstream's OC-4 still failed after `D-506`. The deployed `runtime/modules/astrographer-app.json`'s fill carries:

```js
{ type: 'input', css: { id: 'settings-topk' }, props: { id: 'settings-topk', placeholder: '10' },
  handlers: [{ name: 'settings-topk', event: 'input', body: 'function (ctx) { void ctx; }' }] }
```

**A `body` is the module's own and the host never replaces it.** The no-op body shadows the `settings-topk` action, so the
control runs nothing; the action install correctly leaves a bodyed handler untouched. `SE-8`'s fixture fill is
`{ name: 'prefs-apply', event: 'click' }` with **no body**, and its fixture module owns no panes and shares no authored ids
with a main-graph node — so it did not cover the real payload.

The two recorded hypotheses are not the cause: (1) the isolated installer walks only `this.supervisor` and uses engine ids,
so a duplicate authored id in the main graph cannot redirect it; (2) the module's pane bodies are `settings-list` etc., not
the settings region, so `authorContribution`/`spaceForParent` does not claim the fill. The module-side fix is to remove the
placeholder body (a host-resolved handler is bodyless); the host now warns by node and name when a body shadows an action
(`D-507`, `SE-9`). The module's action `ctx` is the main graph, so its `setContent(..., 'settings-status', ...)` cannot paint
the isolated fill's status node; the host line is the section's display.

## The landing (`D-506`)

- **The runtime fill re-enters the fill turn.** `graphFor` first offers the contribution to the render pipeline; if it is
  not an owned render space, the pane’s `acceptContribution(module, contribution)` is asked. It accepts only a parent that
  is a settings section **of the calling module**, and then calls the SAME `fillPlaceholders([contribution])` a boot fill
  uses — so `standDocument` + `installModuleActions` + render re-run after the new nodes stand. A foreign module’s fill is
  refused and left to the static path; it is not seated in the section.
- **The action table is live from the start.** `moduleRouter` is declared before the pane and the pane’s reader is a
  closure over that same binding; after the router is constructed the renderer calls `panels.refreshActions()`, so a node
  already standing gets its body. The constructor’s first pass can still see no router, but no fill stands at that instant;
  a fill (boot or late) always runs after the reader is live.
- **The installer still walks the standing nodes and still scopes by the section module.** A same-name action from another
  module is unreachable; host controls with bodies are untouched.

## Acceptance rows

- **SE-8** (`tests/integration/secure-panels/settings.test.ts`) — a late `acceptContribution` for the section owner seats,
  its bodyless handler runs the module action, a refusal shows on `settings-status-…`, and a later success clears the line.
  A foreign module’s `acceptContribution` returns `false` and seats nothing.
- **RW-M0** (`tests/integration/renderer-wiring/module-shape.test.ts`) — a post-evaluation `ctx.graph` reaches `graphFor`;
  a consumed settings fill is NOT also appended to the static contribution records, while a refused one is.
- **SE-5..SE-7** remain the composition-time rows (scoping, async throw, host-control body untouched).
- **SE-9** — the refusal/clear behavior is SE-8’s second dispatch.
- **SE-10** — cross-module scoping holds on the late path: SE-8’s foreign `acceptContribution` is `false`, and SE-5’s
  same-name action from another module never runs.
- The downstream’s live OC-4 (control → module action → store read through the module’s tool; repaint without reload;
  agent dispatch/list_targets still closed; security controls untouched) is the replica’s to re-run against the deployed
  foundation.

## Invariants, unchanged

The agent still cannot dispatch the operator graph; the security controls remain host-only; the host pins no value store.
The host’s status line is the only host write; the module’s own status node and UI repaint remain the module’s.

## Scope

`src/renderer/renderer.ts` (the early `moduleRouter` binding, `graphFor`’s pane branch, `refreshActions` after the router),
`src/renderer/secure-panels.ts` (`acceptContribution`, `refreshActions`), the two test rows, the guide, and the `D-118`
bundle. No new MCP/IPC surface and no record member.

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[{"path":"strata/records/fr19-runtime-settings-fill-actions.md","d":"D-507","why":"D-507: the second measurement — the fill handler's body shadows the action"}]}
```
