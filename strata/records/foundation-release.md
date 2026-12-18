# Foundation package release — `provident-electron@0.1.1`

> **Superseded 2026-12-18:** **`0.2.1` is `latest`** (published `2026-12-18T01:14:24Z`): FR-24's auth patch — persisted
> scoped agent tokens, the audit trail, no painted bearer, named 401s and the stdio boundary (`D-584`) — with FR-22's
> temp+fsync+rename storage write and stated refusal, and FR-23's declared-page descriptor, pane-body descendant mount and
> dispatch-retry statement (`D-585`). See `strata/records/foundation-021-publication.md` and
> `strata/records/downstream-021-verification.md`; the earlier readings are
> `strata/records/foundation-020-publication.md` and `strata/records/foundation-012-publication.md`. All releases stay
> installable.
> See `strata/records/foundation-modular-build-sdk.md` and `strata/records/foundation-sdk-publication.md`.

**Status:** **PUBLISHED AND PUSHED** (`latest`, 2026-12-13T15:29:02Z) · **Tag:** `v0.1.1` → `e0e8d85` · **Remote:**
`origin/main` = `e0e8d85`, the annotated tag `d9ab19c` → `e0e8d85` · **Source:** the user's *"Prepare for 0.1.1 patch"*,
*"Ready the git tag/push and update records"* and *"Pushed"*.

## The published state

| Version | Registry reading | Content |
|---|---|---|
| **0.1.1** | **`latest`**; tarball 200; `repository` + `prepack` present | **12 files / 1,593,623 bytes packed / 7,315,434 unpacked** — the foundation |
| 0.1.0 | tarball **200** (the earlier 404 was propagation); **deprecated**: *“broken publish — use 0.1.1”* | 2,337 files / 128,793,539 — the whole repository |
| 0.0.0-stage | tarball 200; **deprecated**: *“placeholder stub — use 0.1.1”* | 2 files / 340 — a stub |

`npm pack provident-electron@0.1.1` confirms the set: `LICENSE`, `README.md`, `package.json`, `dist/main/{main.mjs,
preload.cjs, standalone.mjs, battery-host.mjs}`, `dist/renderer/{renderer.js, index.html}`,
`dist/modules/{menus.json, tiles.json, workspace.json}` — **no `demo.json`**. The 12-file count and the 7,315,434 unpacked
size are the release check's own numbers.

## Why 0.1.1 existed

`0.1.0` was published from the **main worktree** (`main` at `77a5f50`), whose `package.json` carried none of the release
fields, so npm packed the **whole repository**: 2,337 files / 128.8 MB, no `files`/`repository`/`prepack`, and the `main`
entry point in a gitignored `dist` that was not in the tarball. Its tarball returned 404 at the first check (propagation),
which is why the check read “not installable”. `0.1.1` is the corrected, first installable release; `0.1.0` is
**deprecated**.

## The package

| Field | Value |
|---|---|
| `name` / `version` | `provident-electron` / **`0.1.1`** |
| `main` | `dist/main/main.mjs` |
| `files` | `["dist", "README.md", "LICENSE"]` |
| `prepack` | `npm run build:foundation` |
| `repository` / `homepage` / `bugs` | `github.com/LittleKingsguard/Provident-Electron` |
| `publishConfig` | `{"access":"public"}` |
| `license` | AGPL-3.0, with `LICENSE` in the tarball |
| dependencies | `provident-ssr ^0.8.1`, `provident-storeroom ^2.2.1`, the wasm sibling, the MCP SDK |

`engines` and `exports` stay **absent** (the project's config row pins both absent; this is an Electron app package).

## The artifact set and the check

`npm run build:foundation` cleans and rebuilds the whole downstream tree and excludes only the `demo` sample:

```
dist/main/main.mjs · preload.cjs · standalone.mjs · battery-host.mjs
dist/renderer/renderer.js · index.html
dist/modules/menus.json · tiles.json · workspace.json      (NO demo.json)
README.md · LICENSE · package.json
```

The **release check** (`node scripts/release-foundation.mjs`) builds the foundation, asks npm for the tarball the `files`
whitelist would publish (`npm pack --dry-run --json --ignore-scripts`), and refuses a pack that misses one of the twelve
required files or carries `dist/modules/demo.json`, `src/`, `tests/`, `scripts/`, `strata/`, `docs/`, `archive/`, `demo/`,
`gemma4 scenario tests/` or `node_modules/`.

**READING (2026-12-13, `0.1.1`):** `FOUNDATION RELEASE CHECK: GREEN` — tarball `provident-electron-0.1.1.tgz`, **12
files**, **1,593,623 bytes packed / 7,315,434 unpacked**; 12/12 required present; the sample absent; no source/test/doc
path. The registry's `0.1.1` row matches.

## The tag and the push — LANDED

- **`v0.1.1`** is an annotated tag at `e0e8d85` (object `d9ab19c`); the release package source is `1ffd60a` (CH-273).
- **Pushed.** `origin/main` is `e0e8d85`; `refs/tags/v0.1.1` is the annotated object `d9ab19c` peeling to `e0e8d85`. The push
  carries the cleanup, the release preparation, the 0.1.1 patch and this record. The remote is SSH
  (`git@github.com:LittleKingsguard/Provident-Electron.git`); `git ls-remote` confirms both refs.
- The `v0.1.1` tag message states the published tarball and the 0.1.0 deprecation.

## Remaining housekeeping

- **`0.0.0-stage`** — **deprecated** *“placeholder stub — use 0.1.1”*; the stub remains published (2 files / 340 bytes).
- **`0.1.0`** — deprecated; the whole-repo tarball serves. A 72-hour unpublish remains the operator's option:
  `npm unpublish provident-electron@0.1.0 --force`.
- The tag and the main push are **landed**; the only remaining act is any registry unpublish the operator chooses.

## The script-key census

The release carries the one `prepack` key from `D-532`; the 0.1.1 patch and this record add **no** script key. The seven
census arrays stand.

## What this record does not do

It does not unpublish `0.1.0` or the `0.0.0-stage` stub. It does not change the app's runtime or the Electron legs'
readings. The record-update commit that adds this paragraph is local until the operator pushes it; the `v0.1.1` tag stays
at `e0e8d85`.
