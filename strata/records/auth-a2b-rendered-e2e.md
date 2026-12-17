# A2b — the rendered auth row, and the census parser the row exposed

**Status:** LANDED in the tree (the rendered e2e row; no version bump) · **Date:** 2026-12-17 · **Source:** the
operator's *"Continue"* · **Plan:** `strata/records/auth-channel-plan.md`; A2a `D-573`, A2b UI `D-574`.

## The row

`tests/e2e/auth/auth-live.test.ts` — **`AL-1`**, one boot of the built bundle, one real renderer:

1. The **open owner** sees both panes (`pane-public`, `pane-admin`) and the isolated host is closed.
2. `setupLocal` moves the app to enforced; the admin still sees both.
3. `logout` makes the guest: **`module.list` carries only `pane-public`**, the isolated `#auth-host` is `data-open="true"`,
   and the rendered card/button read **“Sign in”**.
4. The **rendered form is driven**: the test sets the two inputs, dispatches their real `input` events, clicks the rendered
   `#auth-submit`, and the panel's own DomAdapter reaches the bridge — the admin pane returns and the host closes.
5. A second `logout` is the guest state again.

**The drive is the panes leg's channel**: a driver-authored provident handler body loaded through `provident.load` and
driven by `provident.dispatch`; the bodies read the isolated host's DOM and click its real controls. **No new MCP tool,
no CDP, no renderer-eval call.** The session's census is read through the live `module.list` tool, which is main-side and
session-filtered.

## The defect the row exposed

`module.install`'s census parser (`parseCapabilities` in `src/main/mcp-server.ts`) projected the manifest's surface but
**dropped `capabilities.auth` and `capabilities.addresses`**. The executor admitted the source correctly, so the auth
grammar's tests passed; the stored census row — which `module.list`, the renderer roster and `visibleModuleRecord` read —
lost the gates. A guest therefore kept the admin pane, and the module's declared store scope vanished. The parser now
carries both by shape, beside the other members (`D-443`'s rule), and `AL-1` is the falsifier: without it the guest row
reads both panes and the row fails.

## Gates

`npm test` **3,560 passed / 2 skipped of 3,562**; `typecheck` / `typecheck:tests` / `build` clean (published types: 5 files,
33 names); `battery` **185/0**. A full run under host load may still time out the known 5 s `theme-control` row; that file
passes alone and the final run is the reading above.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"tests/e2e/auth/auth-live.test.ts","d":"D-575","why":"D-575: AL-1, the rendered auth row"},
{"path":"src/main/mcp-server.ts","d":"D-575","why":"D-575: the census parser carries auth and addresses"},
{"path":"src/renderer/auth-panels.ts","d":"D-575","why":"D-575: a fresh form on every open, no credential retained"},
{"path":"strata/modules.json","d":"D-575","why":"D-575: the auth row claims tests/e2e/auth/"},
{"path":"demo/pane-drag-demo/demo.mjs","d":"D-575","why":"D-575: rebuilt because the main/renderer sources changed (D-118)"},
{"path":"strata/records/auth-a2b-rendered-e2e.md","d":"D-575","why":"D-575: this record"},
{"path":"strata/decisions.md","d":"D-575","why":"D-575: the A2b rendered-row decision"}
]}
```
