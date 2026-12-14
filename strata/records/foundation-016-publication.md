# `provident-electron@0.1.6` is published — the external-Electron boot and the named reset suppression

**Status:** **PUBLISHED AND PUSHED** · **Date:** 2026-12-14 · **Package:** `provident-electron@0.1.6` ·
**Registry publish time:** `2026-12-14T17:10:08.477Z` · **Tag:** `v0.1.6` (`5cdcef1`) → `58ab0b4` ·
**Source:** the operator's publish, confirmed from the registry.

## The registry reading

| Reading | Value |
|---|---|
| `dist-tags.latest` | **`0.1.6`** |
| versions present | `0.0.0-stage`, `0.1.0` … **`0.1.6`** |
| tarball | `…/provident-electron-0.1.6.tgz` → **HTTP 200** |
| files / unpacked | **20** / **7,424,691 bytes** (1,629,276 packed) |
| shasum | `b749b5e6723e11f91be04907db877c980797f9d5` |
| `bin` | `provident-build-modules`, `provident-preflight`, `provident-reset` |

## What 0.1.6 carried

- **D-548** — `preflightBoot({binary})` / `PROVIDENT_ELECTRON` / `--command=<exe>` give the standard deployment boot on an
  external Electron (and `--args=<json array>` for a custom vector), so a host that installs no local Electron can run the
  live half.
- **D-549** — `provident-reset --allow-outside-root` admits a temp test profile as a **named, printed** suppression, with a
  floor (`/`, home, one-segment paths, the app root and anything containing it stay refused).

## The git state

`origin/main` = **`58ab0b4`**; annotated `refs/tags/v0.1.6` = `5cdcef1` peeling to `58ab0b4`. Earlier releases stay
installable.

## The traceability delta

The tarball's `README.md` is the prepublish text; this record's README update (the 0.1.6 line) post-dates it. That one-file
delta is by construction (the announcement cannot be inside the tarball it announces) and is stated here.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[{"path":"strata/records/foundation-016-publication.md","d":"D-550","why":"D-550: the 0.1.6 registry reading, tag and the README delta"}]}
```
