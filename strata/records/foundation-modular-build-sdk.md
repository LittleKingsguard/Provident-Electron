# FR-20 §1a — the modular-build SDK lands in `provident-electron@0.1.2`

**Status:** LANDED (not published) · **Date:** 2026-12-13 · **Package:** `provident-electron@0.1.2` ·
**Source:** the user's *"Full §1a including bin"* after the 0.1.1 release (FR-20's status table named exactly three
missing fields: `types`, `exports`, `bin`).

## What 0.1.1 lacked, and what 0.1.2 carries

| Field | 0.1.1 | 0.1.2 |
|---|---|---|
| `main` | `dist/main/main.mjs` | unchanged |
| `types` | **absent** | `dist/types/module-manifest.d.ts` |
| `exports` | **absent** | `.` → `dist/main/main.mjs`; `./types` → the declaration leaf; `./build` → the callable build; `./dist/*` preserved |
| `bin` | **absent** | `provident-build-modules` → `dist/bin/build-modules.mjs` |
| `files` | `dist`, `README.md`, `LICENSE` | unchanged — the new artifacts are under `dist/` |
| `peerDependencies` | none | `esbuild >=0.28.0`, **optional** (the bin's one build-time need) |

`0.1.2` is a patch: no runtime module, MCP tool or IPC surface moves.

## The declaration leaf

`src/shared/module-manifest.ts` re-exports the manifest block **only** — `ModuleManifest`, `ModuleCapabilities`,
`PaneDeclaration`, `TabTemplateDeclaration`, `PaneConstraintDeclaration`, `ModuleListenerDeclaration`,
`ModuleServiceDeclaration`, `ModuleStorageDeclaration`, `ModuleFamilyDeclaration`, `ModuleStyleDeclaration`,
`ModuleSettingsDeclaration`, `ModuleDialogueDeclaration`, `ModulePublicToolDeclaration`, `ModuleAppDeclaration`,
`ModuleLoadingDeclaration`, `ModuleGroupDeclaration`, `ZoneDeclaration`, `KeyDeclaration`, `ModuleRequires`,
`ModuleDependency`, `ModuleCoeffects` (FR-20's requested list) plus `TileAxis`/`TileDeclaration`/`TileKind` (the
`capabilities.tiles` member `D-510` added after the request was written). It imports only `./types.js` and `./tiles.js`;
`types.ts` imports only `./module-broker.js` and `./tiles.js`, and neither has an import — the closure is dependency-free.
The IPC/MCP envelope (`DispatchRequest`, `RpcMethod`, `IPC_*`) and `module-contract.ts` (which imports `provident-ssr`) stay
out.

`tsconfig.publish.json` (`declaration` + `emitDeclarationOnly`, `outDir dist/types`, `rootDir src/shared`, `types: []`)
emits four files: `module-manifest.d.ts`, `types.d.ts`, `module-broker.d.ts`, `tiles.d.ts`. `npm run build` appends
`tsc -p tsconfig.publish.json`, so the declarations are built by every build and by `prepack`'s `build:foundation`; **no
script key was added** (the script-key census in the marked config rows stays exact).

`scripts/check-published-types.mjs` reads the emitted closure after `tsc` and refuses (a) any non-relative specifier —
`provident-ssr`, `provident-storeroom`, `package.json`, `node:*` — and (b) a leaf that omits a name the source leaf
re-exports. The canonical list itself is pinned by `tests/unit/module-manifest.test.ts` (MM-1..MM-4).

## The callable build and its bin

`scripts/build-modules.mjs` now exports `buildModules({src, out, workingDir, exclude, foundation, requireCompilableHalves})`
with an explicit `absWorkingDir` and the consumer's **half-compile guard** (each `entry`/`client` function string is
compiled at build time; a template-literal escaping slip fails by name instead of a stderr boot line). The CLI body runs
only under the `import.meta.url === argv[1]` guard. `scripts/emit-bin.mjs` copies the same bytes to
`dist/bin/build-modules.mjs` with a shebang and mode 755 — one build, no second copy to drift. The build resolves `esbuild`
dynamically from the app's install (or the foundation's own dev install) and answers a missing one with a sentence; it is
declared as an **optional** peer so an app that never builds modules does not install it, and the dependency set is
unchanged.

## Measured (the acceptance shapes, run against the built package)

| Row | Reading |
|---|---|
| **A2 dependency-free** | a temp consumer (`node_modules/` holding only `provident-electron`) compiled a fixture importing `ModuleManifest`, `ModuleCapabilities`, `PaneDeclaration`, `KeyDeclaration`, `TileDeclaration` from `provident-electron/types` under `moduleResolution: bundler` — **clean** |
| **A1 negative mutation** | deleting the `panes` member from the emitted `ModuleCapabilities` made that same consumer fail: `TS2353 … 'panes' does not exist in type 'ModuleCapabilities'`; restoring it is green again — a three-name re-export cannot satisfy the gate |
| **the bin** | in a temp app with a `src/modules/hello/index.ts`, `node node_modules/provident-electron/dist/bin/build-modules.mjs` wrote `dist/modules/hello.json`; without esbuild it exits 1 with the named remedy |
| **the subpath** | `import('provident-electron/build')` answers `typeof buildModules === 'function'`; a runtime `import('provident-electron/types')` is refused (`ERR_PACKAGE_PATH_NOT_EXPORTED`) — the subpath is type-only |

## The gates

`npm test` — **3,500 passed / 2 skipped of 3,502**, after the one test-row extension and the bundle rebuild this pass
needed and no new red: `engine-pin-version`'s S3 (it asserted `pkg.exports` was absent) now asserts the `./types` shape,
and the D-118 demo bundle was rebuilt because the version bump is one of its inputs. The boundary row (B-1) is satisfied by
this record's own declaration, not by an edit to it.

`npm run typecheck`, `npm run typecheck:tests`, `npm run build` — clean. `npm run build` prints
`[check-published-types] 4 declaration file(s), 4 relative import(s), 24 published name(s)`.
`node scripts/release-foundation.mjs` — green: 17 files, 1,617,692 packed / 7,389,056 unpacked.
`npm run battery` 184/0; `npm run panes` 7/7; `npm run divergence` 9/0 (EXT 4/0).

## Not done here

**Not published.** `npm publish --access public` is the operator's act; `prepack` rebuilds the foundation (declarations and
bin included). FR-20 **P1** (the composed runtime tree / census line), **P2** (preflight + reset) and **P3** (one battery
skeleton) remain open and are foundation-side asks, not part of §1a. `0.1.1` stays installable; `0.1.2` supersedes it.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"package.json","d":"D-536","why":"D-536: version 0.1.2, types/typesVersions/exports/bin and the optional esbuild peer; the build appends the declaration build and the published-types check"},
{"path":"tsconfig.publish.json","d":"D-536","why":"D-536: the declaration-only emit for dist/types"},
{"path":"src/shared/module-manifest.ts","d":"D-536","why":"D-536: the published manifest leaf (FR-20 §1a)"},
{"path":"scripts/build-modules.mjs","d":"D-536","why":"D-536: buildModules is callable; absWorkingDir and the half-compile guard; CLI guard"},
{"path":"scripts/emit-bin.mjs","d":"D-536","why":"D-536: emit the callable build to dist/bin with a shebang and mode 755"},
{"path":"scripts/check-published-types.mjs","d":"D-536","why":"D-536: reject a non-relative import or a drifted published name in the emitted declarations"},
{"path":"scripts/release-foundation.mjs","d":"D-536","why":"D-536: the release check requires dist/types and dist/bin and the three package fields"},
{"path":"tests/unit/module-manifest.test.ts","d":"D-536","why":"D-536: MM-1..MM-4 pin the published census and the dependency-free leaf"},
{"path":"tests/engine-pin-version.test.ts","d":"D-536","why":"D-536: S3 now asserts the ./types subpath instead of asserting exports is absent"},
{"path":"demo/pane-drag-demo/demo.mjs","d":"D-536","why":"D-536: rebuilt (D-118) because the version bump is a demo bundle input"},
{"path":"README.md","d":"D-536","why":"D-536: the 0.1.2 release, the types/build/bin subpaths and the check's new required artifacts"},
{"path":"strata/marks.json","d":"D-536","why":"D-536: regenerated by `strata-marks index` after the new gating unit row; 894 gating sites in 136 files, 105 markers, 10 carve-outs"}
]}
```
