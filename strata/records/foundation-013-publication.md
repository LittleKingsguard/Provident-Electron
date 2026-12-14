# `provident-electron@0.1.3` is published — FR-20 P1/P2/P3 are on npm

**Status:** **PUBLISHED AND PUSHED** · **Date:** 2026-12-14 · **Package:** `provident-electron@0.1.3` ·
**Registry publish time:** `2026-12-14T00:28:04.333Z` · **Tag:** `v0.1.3` (`03db8b9`) → `0a3cd7f` ·
**Source:** the user's *"Check again"* after completing the OTP-gated publish.

## The registry reading (measured, not claimed)

| Reading | Value |
|---|---|
| `dist-tags.latest` | **`0.1.3`** |
| versions present | `0.0.0-stage`, `0.1.0`, `0.1.1`, `0.1.2`, **`0.1.3`** |
| tarball | `…/provident-electron-0.1.3.tgz` → **HTTP 200** (a ~45 s propagation window read 404 first) |
| files / packed / unpacked | **20** / 1,625,530 bytes / **7,411,863 bytes** |
| shasum / integrity | `ef395bd43651b19cc114b8fd632d327aad690739` / `sha512-spKVF9uX+hG/FAGwSqBeeN7fJ2MynVfQQLUyI9m4rgAod5VCaBGaMhM1o4csawZhav1s7cI6KPhm9D9CnPbdyA==` |
| `bin` | `provident-build-modules`, `provident-preflight`, `provident-reset` |
| `exports["./battery"]` | `./dist/bin/battery-harness.mjs` |

The 20 files are the foundation set: the four `dist/main` artifacts, the renderer pair, the three module JSONs (no
`demo.json`), the four `dist/types/*.d.ts`, the four `dist/bin` tools, plus README/LICENSE/package.json.

## Verified from the published tarball

Downloaded with `npm pack provident-electron@0.1.3 --ignore-scripts`, extracted into a `node_modules` holding nothing else:

- **20 files**, exactly the list above;
- `import('provident-electron/battery')` answers `declareCapabilities`, `capabilityViolation`, `waitFor`, `guardChild` as
  functions;
- `import('provident-electron/preflight')` answers `preflightStatic`, `preflightBoot`, `preflight` as functions;
- a fixture importing `ModuleManifest`, `ModuleCapabilities`, `TileDeclaration` from `provident-electron/types` compiles
  under `moduleResolution: bundler` with `types: []`.

## What 0.1.3 carries over 0.1.2

- **P1** — `runtime/` is the composed tree, `runtime/assembly.json` carries the digest/module map, and the boot prints
  `[provident-census] root=… dir=… descriptor=… modules=n digest=…` on stderr (`D-538`).
- **P2** — `provident-preflight` (deployment-anchored static resolution + a 15 s live boot) and `provident-reset`
  (containment-guarded) as bins and subpaths (`D-539`).
- **P3** — `provident-electron/battery` (`declareCapabilities`, `capabilityViolation`/`assertCapabilities`, `waitFor`,
  `guardChild`) with every Electron leg declaring `{transport, dom, guard}` and failing on a disagreement (`D-540`).

§1a's declarations and callable build were already in 0.1.2 and are unchanged.

## The git state

`origin/main` = **`0a3cd7f`**; the annotated tag `refs/tags/v0.1.3` = `03db8b9` peeling to `0a3cd7f`. `0.1.1` and `0.1.2`
remain installable; nothing was deprecated or unpublished.

## The tree after this pass

FR-20 §1a + P1 + P2 + P3 are landed and released. No open FR-20 item remains. The working tree equals the published
`0.1.3` (the build is reproducible from `0a3cd7f`; the demo bundle was rebuilt at that commit).

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[{"path":"strata/records/foundation-013-publication.md","d":"D-541","why":"D-541: the 0.1.3 registry reading, the published-tarball checks and the tag/push state"}]}
```
