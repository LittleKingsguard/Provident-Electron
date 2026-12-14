# `provident-electron@0.1.8` is published — the readiness markers are live

**Status:** **PUBLISHED AND PUSHED** · **Date:** 2026-12-14 · **Package:** `provident-electron@0.1.8` ·
**Registry publish time:** `2026-12-14T20:11:40.828Z` · **Tag:** `v0.1.8` → `27836cd` ·
**Source:** the user's *"Check publish validation"*.

## The registry reading

| Reading | Value |
|---|---|
| `dist-tags.latest` | **`0.1.8`** |
| versions present | `0.0.0-stage`, `0.1.0` … **`0.1.8`** |
| tarball | `…/provident-electron-0.1.8.tgz` → **HTTP 200** |
| files / unpacked | **20** / **7,426,702 bytes** (1,629,922 packed) |
| shasum | `e205f8885fee99145b126e9c60a2b975d388b230` |

The unpacked size is exactly the 0.1.8 release check's, so the published tarball is the readiness tree, not the 0.1.7
stdin-only one.

## Verified from the published tarball

Extracted into a `node_modules` holding nothing else:

- **20 files**, the foundation set;
- `dist/bin/preflight.mjs` carries the stdin pipe (**2** sites) **and** the renderer-ready fallback (**2** occurrences), i.e.
  both halves of D-42;
- a `.bin/provident-preflight` shim run from the consumer's deployment, with the external Electron
  (`--command=…/electron`), reaches the **full gate GREEN**:

```
[preflight] deployment=…/Provident-Demo/runtime entries=main/main.mjs, main/preload.cjs, renderer/renderer.js
  ✓ every bare specifier on the app's entry graph resolves from the deployment
  ✓ live boot reached readiness via "[provident-main] renderer ready" in 4,788 ms
PREFLIGHT: GREEN        (exit 0)
```

That is the published artifact, the consumer's untouched (pre-0.1.3) `runtime/`, and the bin shim — the exact shape D-42 was
filed against.

## What 0.1.8 carries over 0.1.7

- **D-552 / D-554** — readiness is `[provident-census]` **or** `[provident-main] renderer ready`; `--ready=<regex>` supplies a
  custom marker; the verdict names the marker that matched. (D-551's stdin pipe and the timeout stderr tail were already in
  0.1.7.)

## The git state

`origin/main` = **`27836cd`**; annotated `refs/tags/v0.1.8` → `27836cd`. `0.1.7` (stdin half) and earlier stay installable;
the 0.1.7 tag now correctly points at its published commit `0f626ba`.

## The consumer

Its full gate now passes with the published package and no redeploy. Recomposing `runtime/` from 0.1.7+ is still worthwhile:
it supplies the `[provident-census]` line as the primary marker, but it is no longer required for the gate.

## Traceability

The tarball's `README.md` is the prepublish text; this record's README update (0.1.8 as current) post-dates it — the same
one-file, by-construction delta as before.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"README.md","d":"D-555","why":"D-555: 0.1.8 is the current release, with 0.1.7's stdin half named"},
{"path":"strata/records/foundation-018-publication.md","d":"D-555","why":"D-555: this publication record"}
]}
```
