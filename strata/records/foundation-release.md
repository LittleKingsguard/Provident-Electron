# Foundation package release — `provident-electron@0.1.0`

**Status:** PREPARED (not published, not tagged, not pushed) · **Date:** 2026-12-13 · **Source:** the user's *"Prepare for
a package release of the foundation"*.

## The package

`provident-electron@0.1.0` is the **first** release: `npm view provident-electron` answered **404** at preparation time, so
this is not a bump. The package is the prebuild baseline — an Electron shell for `provident-ssr` apps with the MCP surfaces —
not a library import.

| Field | Value |
|---|---|
| `name` / `version` | `provident-electron` / `0.1.0` |
| `main` | `dist/main/main.mjs` |
| `files` | `["dist", "README.md", "LICENSE"]` |
| `prepack` | `npm run build:foundation` |
| `repository` / `homepage` / `bugs` | `github.com/LittleKingsguard/Provident-Electron` |
| `publishConfig` | `{"access":"public"}` |
| `license` | AGPL-3.0, with `LICENSE` in the tarball |
| dependencies | `provident-ssr ^0.8.1`, `provident-storeroom ^2.2.1`, the wasm sibling, the MCP SDK |

`engines` and `exports` stay **absent**: this is an Electron app package, and the project's config row (`engine-pin-version`)
pins both absent. The Node floor is the dependencies' own; the downstream runs the Electron runtime.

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
`gemma4 scenario tests/` or `node_modules`.

**READING (2026-12-13):** `FOUNDATION RELEASE CHECK: GREEN` — tarball `provident-electron-0.1.0.tgz`, **12 files**,
**1,593,527 bytes packed / 7,315,205 unpacked**; 12/12 required present; the sample absent; no source/test/doc path.

## The publish checklist (the operator's act)

1. `node scripts/release-foundation.mjs` — GREEN.
2. The floor at the release tip: `npm test` **3,496 passed / 2 skipped of 3,498**; `typecheck`; `typecheck:tests`; `build`
   (the release check's foundation build is the package's `dist`); `battery` 184/0; `panes` 7/7; `divergence` 9/0 (EXT
   4/0); `ui` 12/12; `crossings` 28/0.
3. `npm publish --access public` — the `prepack` rebuilds the foundation first; the `files` whitelist is the tarball.
4. Verify the published row and the tarball (`npm view provident-electron@0.1.0`, `npm pack provident-electron@0.1.0`), then
   tag `v0.1.0` and push **only on the operator's word**.
5. A downstream takes the **whole `dist/` tree** — replacing only `dist/modules` keeps the old renderer — and boots a fresh
   profile; `docs/guides/forking.md` §1.3 is the checklist.

## The script-key census, extended deliberately

The package release adds **one** `scripts` key — `prepack` — because a publish that did not build the foundation could pack
the normal (demo-carrying) `dist`. The project's rule is that the `scripts` key set is a **loop instrument** and is
extended, never treated as a lower bound (`D-38`): the seven census arrays (`ui-leg-contract`, `focus-model`, `overlay`,
`theme`, `container`, `menu-template`, and `theme-control`'s read of the first) carry `prepack` beside the landed keys and
stay gating. `release-foundation.mjs` is invoked directly, so it adds **no** second key.

## What this record does not do

It does not publish, tag or push. It does not add `engines`/`exports` (the config row pins them absent). It does not change
the app's runtime, the foundation artifacts, or the Electron legs' readings.
