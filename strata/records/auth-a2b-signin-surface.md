# A2b — the isolated sign-in surface

**Status:** LANDED in the tree (A2b UI; the rendered e2e drive remains a leg row) · **Date:** 2026-12-17 ·
**Source:** the operator's *"Continue"* · **Plan:** `strata/records/auth-channel-plan.md` (`D-567`), A2a at `D-573`.

## Why the surface is isolated

The app graph is `provident.dispatch`/`get_rendered_html`-reachable, so a credential form authored there would put the
operator's password in front of an agent. The sign-in panel therefore lives in its own `provident-ssr` scope — the
`secure-panels` precedent — mounted in the shell's `#auth-host`; the app runtime, the MCP endpoints and the isolated pane
graph cannot see or dispatch it. The host's `data-open` attribute is shell presentation; every control and every word is
the panel's provident data.

## What landed

- **`src/shared/auth-panel.ts`** — the pure `authPanelState(status)`: open for `setupRequired`, or for a guest on an
  enforced app; the mode is `setup`/`login`; the OS arm is offered only when a provider declares it.
- **`src/renderer/auth-panels.ts`** — `AuthPanels`: an isolated `GraphScope`, the authored card (username, password,
  submit, optional OS, error line and two hidden state nodes), the `input` handlers that write the two values into the
  hidden nodes, and the submit/setup/OS bodies that call `window.provident.auth`. A refusal writes its message into the
  authored error node; an answered act closes the panel through `auth.onChanged`. **The password is never in the app
  graph and never in a rendered read.**
- **`src/renderer/index.html`** — the `#auth-host` mount and its presentation; hidden unless `data-open="true"`.
- **`src/renderer/renderer.ts`** — starts the panel on the shell host; a realm with no host or no bridge has none.
- **`tests/unit/auth/panel-state.test.ts`** — `AP-1` (open owner hidden, enforced guest shown), `AP-2` (setup ask, OS
  arm), `AP-3` (an authenticated enforced session closes it).
- The gesture census names the two new renderer paths; the demo bundle is rebuilt (`D-118`); the auth module row claims
  the panel's two files.

## What remains

The **rendered e2e row** (guest sees only the public pane, admin sees the gated pane, logout hides it again) needs a drive
that can reach an isolated graph. The MCP harness cannot, by design; the lawful drive is the **Electron `ui`/`panes` leg**
(or a dedicated leg) evaluating the renderer's `window.provident.auth` and reading the rendered boxes. That row is owed and
is not claimed here. The pure projection and re-drive are already covered by `A2-7` and the bridge tests.

## Gates

`npm test` **3,559 passed / 2 skipped of 3,561**; `typecheck` / `typecheck:tests` / `build` clean (published types: 5 files,
33 names); `battery` **185/0**.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"src/shared/auth-panel.ts","d":"D-574","why":"D-574: the sign-in surface's pure open/mode state"},
{"path":"src/renderer/auth-panels.ts","d":"D-574","why":"D-574: the isolated provident sign-in graph"},
{"path":"src/renderer/index.html","d":"D-574","why":"D-574: the shell's #auth-host mount and presentation"},
{"path":"src/renderer/renderer.ts","d":"D-574","why":"D-574: start the panel on the shell host"},
{"path":"tests/unit/auth/panel-state.test.ts","d":"D-574","why":"D-574: AP-1..AP-3"},
{"path":"tests/gesture-session.test.ts","d":"D-574","why":"D-574: the two new renderer paths are named"},
{"path":"demo/pane-drag-demo/demo.mjs","d":"D-574","why":"D-574: rebuilt because the renderer/shared sources changed (D-118)"},
{"path":"strata/modules.json","d":"D-574","why":"D-574: the auth row claims the panel's two files"},
{"path":"strata/records/auth-a2b-signin-surface.md","d":"D-574","why":"D-574: this record"},
{"path":"strata/decisions.md","d":"D-574","why":"D-574: the A2b decision row"}
]}
```
