# `provident-electron@0.1.2` is published — FR-20 §1a is on npm

**Status:** **PUBLISHED AND PUSHED** · **Date:** 2026-12-13 · **Package:** `provident-electron@0.1.2` ·
**Registry publish time:** `2026-12-13T19:53:22.856Z` · **Tag:** `v0.1.2` (`f035ee3`) → `c82e932` ·
**Source:** the user's *"Now validated, check again"* after the operator completed the OTP-gated publish.

## The registry reading (measured, not claimed)

| Reading | Value |
|---|---|
| `dist-tags.latest` | **`0.1.2`** |
| versions present | `0.0.0-stage`, `0.1.0`, `0.1.1`, **`0.1.2`** |
| tarball | `https://registry.npmjs.org/provident-electron/-/provident-electron-0.1.2.tgz` → **HTTP 200** |
| files / packed / unpacked | **17** / 1,617,692 bytes / **7,389,056 bytes** |
| shasum / integrity | `f004615b328fb7d3e0bdc5dc2f4d68eaf844f253` / `sha512-atOXxEL+qyeqV…94cBRQupX9Emg==` |
| `types` | `dist/types/module-manifest.d.ts` |
| `exports["./types"].types` | `./dist/types/module-manifest.d.ts` |
| `bin.provident-build-modules` | `dist/bin/build-modules.mjs` |

The 17 files are the foundation set only: `package.json`, `README.md`, `LICENSE`; `dist/main/{main.mjs, preload.cjs,
standalone.mjs, battery-host.mjs}`; `dist/renderer/{renderer.js, index.html}`; `dist/modules/{menus, tiles,
workspace}.json`; `dist/types/{module-manifest, types, module-broker, tiles}.d.ts`; `dist/bin/build-modules.mjs`. No
`demo.json`, no source, test, script, corpus or doc path.

## The published unit was exercised from the TARBALL, not the workspace

`npm pack provident-electron@0.1.2 --ignore-scripts` was extracted into a temp `node_modules` **holding nothing else**, and
a fixture importing `ModuleManifest`, `ModuleCapabilities`, `PaneDeclaration`, `KeyDeclaration` and `TileDeclaration` from
`provident-electron/types` compiled clean under `moduleResolution: bundler` (`types: []`). That is FR-20's A2 shape against
the artifact a consumer actually installs; the workspace copy had already passed the same fixture and the negative mutation
(`D-536`).

## The publish path, stated honestly

The CLI run from this session failed twice with `EOTP` (npm redacts the web-auth URL when it is not on a TTY); the registry
still read `0.1.1` and carried no `0.1.2` metadata at that point. The operator completed the one-time-password step and
published. The first post-publish check reads `latest: 0.1.2`, the version present with its publish time, and the tarball
served with 200 — so this is the registry's reading, not an inference from the local build.

## The git state

`origin/main` = **`c82e932`** (the `D-536` implementation commit, fast-forwarded from `aec95b4`); the annotated tag
`refs/tags/v0.1.2` = `f035ee3` peeling to `c82e932`. `0.1.1` remains installable; `0.1.0` and `0.0.0-stage` remain
deprecated. No `0.1.x` version was unpublished.

## What stays open

FR-20 **P1** (the composed runtime tree as the foundation's own layout, with the machine-readable
`[provident-census] root=… dir=… descriptor=… modules=n digest=…` line and the depth assertion), **P2** (preflight + reset,
red-first) and **P3** (one battery skeleton over the existing Electron harness) are foundation-side asks and remain open.
§1a — the declaration subpath and the callable build — is closed.

**No new decision row.** This record completes `D-536`'s release: the operator's publish is the act that row prepared and
no design moved. The superseded note in `foundation-release.md` points here.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"strata/records/foundation-sdk-publication.md","d":"D-536","why":"D-536/FR-20 §1a: the 0.1.2 registry reading, the tarball A2 check, the publish path and the git state"},
{"path":"strata/records/foundation-release.md","d":"D-536","why":"D-536: the 0.1.1 record's superseded note now states 0.1.2 is latest and points at the publication record"}
]}
```
