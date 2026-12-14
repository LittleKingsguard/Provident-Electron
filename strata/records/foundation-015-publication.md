# `provident-electron@0.1.5` is published — the bin shim is a real gate

**Status:** **PUBLISHED AND PUSHED** · **Date:** 2026-12-14 · **Package:** `provident-electron@0.1.5` ·
**Registry publish time:** `2026-12-14T04:06:37.452Z` · **Tag:** `v0.1.5` (`79c6307`) → `713a448` ·
**Source:** the user's *"Check 0.1.5 publish"*.

## The registry reading

| Reading | Value |
|---|---|
| `dist-tags.latest` | **`0.1.5`** |
| versions present | `0.0.0-stage`, `0.1.0`, `0.1.1`, `0.1.2`, `0.1.3`, `0.1.4`, **`0.1.5`** |
| tarball | `…/provident-electron-0.1.5.tgz` → **HTTP 200** |
| files / unpacked | **20** / **7,420,553 bytes** (1,627,992 packed) |
| shasum / integrity | `5b4efddaf065b85fbbf0fef9ad40a3cef9e8e092` / `sha512-Sx6hI8G9DizcgXpn+qqdh79pF7p5Xqdus0eQnyGGgPy78UKDQydoip5FdcdckpCY/Fnhu1JRuu4jaz0L3VISYw==` |
| `bin` | `provident-build-modules`, `provident-preflight`, `provident-reset` |

## Verified THROUGH THE PUBLISHED SHIM

`npm pack provident-electron@0.1.5` extracted into a `node_modules` holding nothing else, with the
`node_modules/.bin/provident-preflight` symlink an install creates:

```
./node_modules/.bin/provident-preflight --static-only          # clean
[preflight] deployment=…/runtime entries=main/main.mjs files=1 checked=2 skipped=electron, esbuild
  ✓ every bare specifier on the app's entry graph resolves from the deployment
PREFLIGHT: GREEN                                               (exit 0)

# runtime/node_modules/provident-storeroom moved away
  ✗ …/runtime/main/main.mjs: provident-storeroom does not resolve from the deployment (bare)
PREFLIGHT: FAILED                                              (exit 1)

# restored
PREFLIGHT: GREEN                                               (exit 0)
```

**The reported failure mode is gone**: the shim runs the body and its exit code is the gate. The published tarball is the
same 20-file foundation set (no `demo.json`, no `runtime/`, no source/test/script/doc path).

## What 0.1.5 carries over 0.1.4

- **D-40 / `D-546`** — every callable tool (`build-modules`, `preflight`, `reset`, `battery-harness`, `compose-runtime`)
  gates on `realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))`, so the `.bin` symlink is the
  same entry as the real file. `D40-1` spawns the shim in both directions; `D40-2` pins the five tools.
- No package field changes from 0.1.4.

## The git state

`origin/main` = **`713a448`**; annotated `refs/tags/v0.1.5` = `79c6307` peeling to `713a448`. `0.1.4` and earlier stay
installable; nothing was deprecated or unpublished.

## The consumer

`DEFECTS.md` D-40 now reads **FIXED and PUBLISHED in `0.1.5`**; the one-line call
`provident-preflight --static-only` is safe, verified through the published shim both ways. The consumer's `package.json`
can drop the real-file path whenever it next touches its chain.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"README.md","d":"D-547","why":"D-547: the current release is 0.1.5 (published), with 0.1.3/0.1.4's contents named"},
{"path":"strata/records/foundation-015-publication.md","d":"D-547","why":"D-547: this publication record"}
]}
```
