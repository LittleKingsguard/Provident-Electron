# `0.4.1` — the Windows application user model id joins the app-branding capability

**Status:** PREPARED (tree at `0.4.1`; publish awaits the operator's OTP) · **Date:** 2026-12-21 · **Source:** the operator's
*"Add the app.setAppUserModelId call as an exposed feature similar to the title bar element"*.

## The feature

`capabilities.app` already carries the display `name`, the `icon` and the loading declaration; the host applies the name to
the OS process name, the window title and the in-bar `#app-name`, and the icon to the window/dock. The same declaration now
carries the Windows **Application User Model ID**:

- **`src/shared/types.ts`** — `ModuleAppDeclaration.appUserModelId?: string`.
- **`src/shared/app-branding.ts`** — `APP_DEFAULT_USER_MODEL_ID = 'com.provident.electron'` (the id the foundation applies
  while no module brands the app, and the id a deactivation reverts to) and `appUserModelIdRefusal`, the ONE judge: 1–128
  characters, a reverse-DNS-shaped alphabet (letters, digits, `.`, `_`, `-`), no whitespace or control characters.
- **`src/main/main.ts`** — `applyAppBranding` calls `app.setAppUserModelId(id)` beside `setName`/`process.title`/`setTitle`,
  from the SAME last-active declaration. The censused value is re-judged at the write (a seeded row never passed
  admission); a refused value is logged and falls back to the default rather than handing the platform an empty id. The
  call is Windows-only and a no-op elsewhere.
- **`src/main/modules/admission.ts`** — `admitApp` refuses a malformed id by subject `appUserModelId`
  (`app-malformed`), as it does the name, icon and animation.

**ONE GLOBAL NAME, ID AND ICON** (`D-497`'s rule, extended): the last active declarer wins, and deactivating it reverts to
the standing declarer or to the foundation's own name/id and no icon. A module that declares only `appUserModelId` brands
the id and leaves the name/icon at the foundation's defaults, because the declaration is read whole.

## The row

`I-18b` (`tests/integration/module-system/executor.test.ts`) drives the resolver: the id reaches the host beside the name,
the last declarer owns it, a deactivation returns the standing declarer's id, and with none standing the host receives
`null` (the foundation default is main's own). It then refuses a space, an empty string, a 129-character id and a leading
punctuation mark at admission, each by `app-malformed`.

## Docs and artifact

`docs/guides/modules.md` §4 states the grammar, the Windows-only scope and the revert; `README.md`'s prepared-`0.4.1` line
names the id. The tarball carries no new file (the type and the main bundle are already required artifacts), and there is
no new dependency.

## Owed

The consumer's `astrographer-gnosis` lifecycle and the dev-bridge retirement; a protocol/mTLS adapter remains out of scope.

## Gates and artifact

See `strata/records/foundation-041-prepublish.md`.

## Scope

**THE SHARED PATHS ARE DECLARED ONCE** (`P-7`, `D-146`): this batch also edits `src/shared/types.ts`, `src/main/main.ts`,
`README.md`, `strata/decisions.md` and `demo/pane-drag-demo/demo.mjs`, which stand in the same in-flight set as
`service-policy-041-patch.md`; that record already declares them and its entries now cite `D-602` beside `D-601`.
`strata/records/foundation-041-prepublish.md` declares itself and gains this feature's bullet. A second entry for any of
those paths would inflate the declared scope, so this block carries only the paths neither record touched.

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"src/shared/app-branding.ts","d":"D-602","why":"D-602: the foundation id and the one grammar"},
{"path":"src/main/modules/admission.ts","d":"D-602","why":"D-602: the id is refused by name at admission"},
{"path":"tests/integration/module-system/executor.test.ts","d":"D-602","why":"D-602: I-18b, the resolver and the refusals"},
{"path":"docs/guides/modules.md","d":"D-602","why":"D-602: the grammar, the Windows scope and the revert"},
{"path":"strata/records/app-user-model-id-041-patch.md","d":"D-602","why":"D-602: this record"}
]}
```
