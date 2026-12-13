# Foundation package release — `provident-electron@0.1.1`

**Status:** **PUBLISHED** (`latest`, 2026-12-13T15:29:02Z) · **Tag:** `v0.1.1` created locally · **Push:** prepared, not
executed · **Source:** the user's *"Prepare for 0.1.1 patch"* and *"Ready the git tag/push and update records"*.

## The published state

| Version | Registry reading | Content |
|---|---|---|
| **0.1.1** | **`latest`**; tarball 200; `repository` + `prepack` present | **12 files / 1,593,623 bytes packed / 7,315,434 unpacked** — the foundation |
| 0.1.0 | tarball **200** (the earlier 404 was propagation); **deprecated**: *“broken publish — use 0.1.1”* | 2,337 files / 128,793,539 — the whole repository |
| 0.0.0-stage | tarball 200; **not** deprecated | 2 files / 340 — a stub |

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

## The tag and the push

- **`v0.1.1`** is an annotated tag on the release record's commit; the release source is `1ffd60a` (CH-273).
- **Not pushed by this session.** The push is prepared:
  `git push origin main` and `git push origin v0.1.1` — or the tag and commit may be pushed together. `origin/main` stood at
  `017ae4f` before this pass, so the push carries the cleanup, the release preparation, the 0.1.1 patch and this record.
- The `v0.1.1` tag message states the published tarball and the 0.1.0 deprecation.

## Remaining housekeeping

- **`0.0.0-stage`** — the 2-file / 340-byte stub is still published and not deprecated.
  `npm deprecate provident-electron@0.0.0-stage "placeholder stub — use 0.1.1"` or
  `npm unpublish provident-electron@0.0.0-stage --force`.
- **`0.1.0`** — deprecated; the whole-repo tarball serves. A 72-hour unpublish remains the operator's option:
  `npm unpublish provident-electron@0.1.0 --force`.
- The tag push and the main push are the operator's remaining act.

## The script-key census

The release carries the one `prepack` key from `D-532`; the 0.1.1 patch and this record add **no** script key. The seven
census arrays stand.

## What this record does not do

It does not push. It does not unpublish or deprecate the `0.0.0-stage` stub. It does not change the app's runtime or the
Electron legs' readings.
