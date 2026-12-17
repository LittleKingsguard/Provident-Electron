# A2a — the session service, the local arms and the re-drive

**Status:** LANDED in the tree (A2a; no version bump, no release) · **Date:** 2026-12-17 · **Source:** the operator's
*"Continue"* · **Plan:** `strata/records/auth-channel-plan.md` (`D-567`), the boundary `D-569`, the rulings `D-568`.

## What A2a is, and what it deliberately is not

A2 is split on the security boundary. **A2a is the main-process half**: sessions, local and OS authentication, first-run
setup, the preload bridge, the session projection and the re-drive. **A2b is the isolated login surface and the rendered
e2e row** (the guest/public-pane, admin/gated-pane and logout sequence). A2b is **not landed**: a login form must live in
the isolated secure graph, not the agent-reachable app graph, so it is its own pass.

## The service (`src/main/auth/`)

- **`service.ts`** — `createAuthService({appRoot, userDataDir, osUser, modules, log})`. It owns the one session and resolves
  roles: `open` mode is the unconfigured app, where the local owner holds `guest`/`user`/`admin` and every declared module
  role; the first configured account or admin moves it to `enforced`, where a guest is `[guest]` and a login is
  `[guest,user]` plus `admin`/module roles. `setupRequired` is the per-module `auth.setup: 'required'` ask (`D-568`), plus a
  seeded local admin with no account yet. `subscribe` is the one change signal; `refresh` re-reads the account file and the
  module set after an activation and bumps the revision when the role set moves.
- **`config.ts`** — `app.auth.json` (`app-auth/1`) at the app root: `admin {provider,subject}`, `local.os`, a session idle
  figure. No secret. A malformed file is named and the app stays open (`D-448`'s degradation).
- **`users.ts`** — a 0600 `auth/users.json` under `userData`, written atomically; a username, per-user salt and scrypt hash
  (`N=32768, r=8, p=1`), roles and `admin`. An OS-trust row carries no password. A plaintext password is never stored or
  returned.
- **`view.ts`** — `visibleCapabilities(capabilities, status)`: the stored manifest stays whole; a gated entry is removed by
  `effectiveCapabilities`, and a setup-required module is withheld while the ask stands.

## The bridge and the re-drive

- **`src/shared/auth-channels.ts`** — five invoke names and `provident:auth:changed`.
- **`preload.ts` / `secure-panels.ts`** — `window.provident.auth` (`status`, `loginLocal`, `loginOs`, `setupLocal`,
  `logout`, `onChanged`) in lockstep in both declarations; the renderer receives `AuthStatus` and never a token or hash.
- **`main.ts`** — the bridge handlers; `authService.subscribe` pushes `IPC_AUTH_CHANGED`, `moduleChanged.push()` and
  `syncTools(effectiveToolNames())`; `effectiveToolNames` filters a module's tool subscriptions by its `tools` gate; the
  census bridge and the agent's `module.list` read `visibleModuleRecord`/`publishedModuleSurface`, while `module.install` and
  the executor keep the full record.

## Tests

`tests/integration/auth/session.test.ts` — `A2-1` (open mode and module roles), `A2-2` (setup, enforcement, hash/0600,
wrong password, logout/login), `A2-3` (seeded local admin), `A2-4` (OS arm opt-in, its own account, password login refused),
`A2-5` (a module added after boot re-drives the open roles and bumps the revision), `A2-6` (malformed descriptor stays open),
`A2-7` (the projection: open/admin see both panes, a guest sees the public one, a setup-required module is withheld).
The three standing bridge-census rows (`ISO-4` twice, the settings scenarios) now name the eleventh bridge member; the
gesture census names the four new main-side files; the demo bundle is rebuilt (`D-118`).

## Gates

`npm test` **3,556 passed / 2 skipped of 3,558**; `typecheck` / `typecheck:tests` / `build` clean (published types: 5 files,
33 names); `battery` **185/0**. A full run under host load may still time out the known 5 s `theme-control` row; that file
passes alone and no timeout was raised.

## What remains for A2b

The **isolated login/lock surface** (provident data in the secure graph, not the agent-reachable app graph), the automatic
prompt when `setupRequired`/guest, `ctx.auth.onChange` for module-authored behavior, and the rendered e2e row. No version bump
until A5.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"src/shared/auth.ts","d":"D-573","why":"D-573: the session, status, answer and provider summary types"},
{"path":"src/shared/auth-channels.ts","d":"D-573","why":"D-573: the bridge's five invoke names and the change signal"},
{"path":"src/main/auth/config.ts","d":"D-573","why":"D-573: app.auth.json's seeded admin and local arms"},
{"path":"src/main/auth/users.ts","d":"D-573","why":"D-573: the private account file and scrypt hashing"},
{"path":"src/main/auth/service.ts","d":"D-573","why":"D-573: the one session, local/os login, setup and refresh"},
{"path":"src/main/auth/view.ts","d":"D-573","why":"D-573: the session's manifest projection"},
{"path":"src/main/main.ts","d":"D-573","why":"D-573: the auth service, bridge handlers, re-drive and filtered census"},
{"path":"src/main/preload.ts","d":"D-573","why":"D-573: the auth bridge member"},
{"path":"src/renderer/secure-panels.ts","d":"D-573","why":"D-573: the ambient auth member in lockstep"},
{"path":"tests/integration/auth/session.test.ts","d":"D-573","why":"D-573: A2-1..A2-7"},
{"path":"tests/gesture-session.test.ts","d":"D-573","why":"D-573: the four new main-side files are named"},
{"path":"tests/integration/security-store-storeroom/isolation.test.ts","d":"D-573","why":"D-573: ISO-4's bridge census gains auth"},
{"path":"tests/e2e/security-store-storeroom/isolation.test.ts","d":"D-573","why":"D-573: ISO-4's bridge census gains auth"},
{"path":"tests/e2e/settings-carrier-retirement/scenarios.test.ts","d":"D-573","why":"D-573: ISO-4's bridge census gains auth"},
{"path":"demo/pane-drag-demo/demo.mjs","d":"D-573","why":"D-573: rebuilt because shared types changed (D-118)"},
{"path":"strata/modules.json","d":"D-573","why":"D-573: the auth row claims the channels file"},
{"path":"strata/records/auth-a2-session.md","d":"D-573","why":"D-573: this record"},
{"path":"strata/decisions.md","d":"D-573","why":"D-573: the A2a decision row"}
]}
```
