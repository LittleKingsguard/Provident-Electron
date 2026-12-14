# `provident-electron@0.1.4` is published — the D-39 preflight scope fix is on npm

**Status:** **PUBLISHED AND PUSHED** · **Date:** 2026-12-14 · **Package:** `provident-electron@0.1.4` ·
**Registry publish time:** `2026-12-14T02:07:53.738Z` · **Tag:** `v0.1.4` (`292d62a`) → `e535e34` ·
**Source:** the user's *"Now validating on npm, wait for publish availability and confirm status"*.

## The registry reading (measured)

| Reading | Value |
|---|---|
| `dist-tags.latest` | **`0.1.4`** |
| versions present | `0.0.0-stage`, `0.1.0`, `0.1.1`, `0.1.2`, `0.1.3`, **`0.1.4`** |
| tarball | `…/provident-electron-0.1.4.tgz` → **HTTP 200** (available on the first probe) |
| files / unpacked | **20** / **7,418,810 bytes** (1,627,529 packed) |
| shasum / integrity | `46565d035b172a4c83183934891cedc50d41a617` / `sha512-DkupB/Qh4PzQPbJ73xX4qsxK1ntEJbZ8EbgqS3aOKcHrsk8gV+1MZVqSa+0RJvewjTR5y4i9TnpHw0LUbOb4YA==` |
| `bin` | `provident-build-modules`, `provident-preflight`, `provident-reset` |
| `exports` | `.`, `./build`, `./reset`, `./types`, `./dist/*`, `./battery`, `./preflight`, `./package.json` |

## Verified from the published tarball

Extracted into a `node_modules` holding nothing else:

- **20 files**, the foundation set (no `demo.json`, no `runtime/`, no source/test/script/corpus/doc path);
- `provident-electron/battery` → `declareCapabilities` / `capabilityViolation` / `waitFor` / `guardChild` all functions;
- `provident-electron/preflight` → `preflightStatic` / `preflightBoot` / `preflight` all functions;
- `provident-electron/build` → `buildModules` is a function; `provident-electron/reset` → `containmentProblem` /
  `resetProfile` both functions;
- a fixture importing `ModuleManifest` / `ModuleCapabilities` / `TileDeclaration` from `provident-electron/types` compiles
  under `moduleResolution: bundler` with `types: []`.

## What 0.1.4 carries over 0.1.3

- **D-39 / `D-543`** — the packaged preflight scans the app's **entry graph**, never descends into `node_modules`, checks
  the declared dependencies, anchors strictly inside a materialized deployment's own `node_modules`, and names an
  app-declared optional skip. The two false positives (`@cfworker/json-schema`, `re2`) are gone; the storeroom class still
  fails in seconds (A5 both ways).
- **`D-542`** — the downstream status reconciliation and the guide refresh for the released surface.
- No package field changes from 0.1.3.

## The git state

`origin/main` = **`e535e34`**; the annotated tag `refs/tags/v0.1.4` = `292d62a` peeling to `e535e34`. `0.1.3` and the
earlier versions remain installable; nothing was deprecated or unpublished.

## After the publish

The only downstream step left is dropping the consumer's local preflight now that the package's gate is correct; its
`DEFECTS.md` D-39 status moves from "FIXED in the 0.1.4 tree" to "FIXED in 0.1.4 (published)". The tree's `README.md` now
names `0.1.4` as the current release; that README text post-dates the published tarball by this record only.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"README.md","d":"D-545","why":"D-545: the current release is 0.1.4 (published), with 0.1.3's contents named"},
{"path":"strata/records/foundation-014-publication.md","d":"D-545","why":"D-545: this publication record"}
]}
```
