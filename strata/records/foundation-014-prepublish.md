# `provident-electron@0.1.4` — prepared for publish

**Status:** READY TO PUBLISH (operator's `npm publish --access public`; OTP) · **Date:** 2026-12-14 ·
**Version:** `0.1.4` · **Base:** `0.1.3` (`latest`, published 2026-12-14T00:28:04Z) · **Source:** the user's *"Clean docs and
make ready for publish"*.

## What 0.1.4 carries over 0.1.3

- **D-39 / `D-543`** — the packaged preflight's static half scans the app's **entry graph** (`main/main.mjs`,
  `main/preload.cjs`, `renderer/renderer.js`), never descends into `node_modules`, checks the app's declared
  `dependencies`, anchors strictly inside a materialized deployment's own `node_modules`, and skips an app-declared optional
  specifier **by name**. The two false positives (`@cfworker/json-schema`, `re2`) are gone; the storeroom class still fails
  in seconds. A5 verified both ways on the consumer's materialized `runtime/`.
- **`D-542`** — downstream status reconciliation (DEFECTS D-28/D-29/D-35/D-3; FR headers; the two status tables) and the
  guide refresh for the released surface (twenty manifest members, `addresses` + `tiles`, the artifact set, the package
  subpaths).
- No package field changes: `main: dist/main/main.mjs`, `files: ["dist", "README.md", "LICENSE"]`,
  `prepack: npm run build:foundation`, the `types`/`exports`/`bin` map and the optional `esbuild` peer are as in 0.1.3.

## The tarball (release check, re-run after the doc edits)

```
provident-electron@0.1.4 — foundation release check
  ✓ tarball: provident-electron-0.1.4.tgz — 20 file(s), 1,627,529 bytes packed / 7,418,810 unpacked
  ✓ required artifacts: 20/20 present
  ✓ the sample is absent; no source, test, script, corpus, doc or archive path is packed
FOUNDATION RELEASE CHECK: GREEN
```

The 20 files: `package.json`, `README.md`, `LICENSE`; `dist/main/{main.mjs, preload.cjs, standalone.mjs, battery-host.mjs}`;
`dist/renderer/{renderer.js, index.html}`; `dist/modules/{menus,tiles,workspace}.json` (no `demo.json`); `dist/types/`
×4; `dist/bin/{build-modules,preflight,reset,battery-harness}.mjs`. No `runtime/`, `scripts/`, `src/`, `tests/`, `strata/`,
`docs/` or `archive/` path is packaged.

## The four legs

| Leg | Reading |
|---|---|
| `npm test` | **3,517 passed / 2 skipped of 3,519** (236 files) |
| `npm run typecheck` | clean |
| `npm run typecheck:tests` | clean |
| `npm run build` | clean; compose `digest=11f54432…` (4 modules) |
| `battery` | **185 / 0** |
| `panes` | **8/8** |
| `divergence` | **9/0**, EXT **8/0** |
| `ui` | **12/12** |

## Publish

```sh
cd /var/home/rarasey/Projects/Provident-Electron     # `main` at the prepublish commit
npm publish --access public                          # prepack rebuilds the foundation; OTP required
git tag -a v0.1.4 -m "provident-electron 0.1.4 — D-39 preflight scope fix + doc cleanup" <commit>
git push origin v0.1.4
```

After the registry reads `latest: 0.1.4`: tag and push, verify the tarball serves 200 (a ~45 s propagation window is
normal), verify `provident-electron/types` / `/build` / `/preflight` / `/reset` / `/battery` resolve from the installed
package, and record the reading in a `foundation-014-publication.md` + decision row. The consumer's D-39 status then moves
from "FIXED in the 0.1.4 tree" to "FIXED in 0.1.4 (published)", and its local preflight can be dropped.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"README.md","d":"D-544","why":"D-544: the current release is 0.1.3, the tree 0.1.4 prepared, and the preflight line is the entry graph"},
{"path":"docs/guides/forking.md","d":"D-544","why":"D-544: the package install line is version-neutral and names the prepared 0.1.4"},
{"path":"strata/records/foundation-014-prepublish.md","d":"D-544","why":"D-544: this prepublish record"}
]}
```
