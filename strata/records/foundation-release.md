# Foundation package release — `provident-electron@0.1.1`

**Status:** PREPARED (not published, not tagged, not pushed) · **Date:** 2026-12-13 · **Source:** the user's *"Prepare for
0.1.1 patch"* after the publish-status check.

## Why 0.1.1

`0.1.0` **is published on the registry but is not the foundation and is not installable**:

| `0.1.0` check | Reading |
|---|---|
| packument / `dist-tags` | 200; `latest` = `0.1.0` |
| tarball | **HTTP 404** — `curl` and `npm pack` both fail; the packument is served, the tarball is not |
| content | **2,337 files / 128,793,539 bytes unpacked** — the whole repository |
| metadata | `files`, `repository`, `homepage`, `prepack` **absent**; `main: dist/main/main.mjs` (and the gitignored `dist` is not in the tarball) |

It was published from the **main worktree** (`main` at `77a5f50`), whose `package.json` has none of the release fields; the
prepared foundation lived on `release/foundation` and was never published. The `0.0.0-stage` version is a **2-file /
340-byte stub**, not the release.

`0.1.1` is the corrected, first installable release; `0.1.0` is to be **deprecated** (and may be unpublished within npm's
72-hour window if the operator prefers).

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

## The artifact set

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
path.

## The publish checklist (the operator's act)

1. `node scripts/release-foundation.mjs` — GREEN (above).
2. The floor at the patch tip: `npm test`; `typecheck`; `typecheck:tests`; `build`; `battery`; `panes`; the Electron legs
   (`divergence`, `ui`, `crossings`) as their units state.
3. `npm publish --access public` — `0.1.1`; the `prepack` rebuilds the foundation; the `files` whitelist is the tarball.
4. `npm deprecate provident-electron@0.1.0 "broken publish — use 0.1.1"`; the `0.0.0-stage` stub is deprecated or
   unpublished (it is not `latest`). Or, within 72 hours, `npm unpublish provident-electron@0.1.0 --force` and/or the
   stub, then republish `0.1.1`/`0.1.0` as the operator chooses.
5. Verify the published row/tarball, then tag `v0.1.1` and push — **only on the operator's word**.
6. A downstream takes the **whole `dist/` tree** and boots a fresh profile; `docs/guides/forking.md` §1.3 is the checklist.

## The script-key census

The release carried the one `prepack` key from `D-532`; the patch adds **no** script key (the version is data). The seven
census arrays stand.

## What this record does not do

It does not publish, tag, push, deprecate or unpublish. It does not change the app's runtime or the Electron legs'
readings. The `0.1.0` tarball remains unavailable until the registry serves it; the patch is the installable path.
