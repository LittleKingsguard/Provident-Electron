# `provident-electron@0.4.3` is published — the zone-resize preview moves the remainder

**Status:** **PUBLISHED AND PUSHED** · **Date:** 2026-12-22 (UTC) · **Source:** the operator's *"Already published"*.

## The registry reading

| Reading | Value |
|---|---|
| `dist-tags.latest` | **`0.4.3`** |
| publish time | `2026-12-22T20:46:38.413Z` |
| tarball | `provident-electron-0.4.3.tgz` → **HTTP 200** (fetched with `npm pack`) |
| files / size | **25** / **1,745,815 packed / 7,828,615 unpacked** |
| shasum | `d6271ff73afc2f8c49e2ef2c54975d1373afa208` |
| integrity | `sha512-6bKmorsN15tYPPOZlqQEzDTmgrAp+aD0eQ/0qO9uMaWjruLlhx6HlEkH0uufq2syKZ/0MeO1Y93gzoDjAhN9hQ==` |
| `gitHead` | `7cff6eee1f676574b472adf837f2a86588ec461b` (`CH-341`) |

The registry and the prepared release check agree **byte for byte**: 25 files / 1,745,815 packed / 7,828,615 unpacked, the
reading `strata/records/foundation-043-prepublish.md` recorded on the finished tree. The `gitHead` is `CH-341`, the commit that
carries the measured package.

## The tarball's contents

`package.json` states `0.4.3`. **25 files** — no new package file over `0.4.2`; the renderer bundle carries the zone preview's
exact remainder arithmetic, the main bundle is unchanged in this release, and the published types remain **5 declaration files
/ 36 names**. The sample module, the source/test/design-scope/record trees, and the new `tests/zone-resize-live.mjs` leg are
absent (tests are not packed).

## The tag

**`v0.4.3`** is annotated at the published commit **`7cff6eee`** and pushed. Every earlier release stays installable.

## What it carries

- **The zone resize's preview moves the remainder** (`D-609`): `zonePreviewOf` reads the dragged zone's applied box and the
  stage/arrangement's, and writes the remainder's basis minus the same delta — so a `right`/`bottom` strip follows the pointer,
  the opposite zone does not shrink, and the release has nothing to snap. A layout-less realm keeps the authored `1 1 0`
  fallback.
- **`PS-7`** (unit) and the real-CDCP **zone-resize leg** (`tests/zone-resize-live.mjs`): the four strips, the boxes read
  mid-gesture and after release; the pre-fix build failed the leg with 20 assertions, the fixed build holds all four rows.
- The RCA (the `CH-254` exact stage/arrangement basis broke a correct 2026-11-12 preview) and the test-gap analysis are
  `strata/records/zone-preview-reflow-043-patch.md`.

## Owed

- The **FR-FOUNDATION-01** `0.5.0` unit: the seven decisions (`D-26`) and the five implementation notes (`D-27`) are closed on
  the foundation side; the implementation brief is final and the published shared vector is the conformance fixture.
- The consumer's `astrographer-gnosis` adoption and the Emerald capability adoption remain theirs; `SIGTERM`/`SIGINT` handlers
  remain out by `D-605`.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"README.md","d":"D-616","why":"D-616: 0.4.3 is the current release, with its reading"},
{"path":"strata/records/foundation-release.md","d":"D-616","why":"D-616: the superseded pointer names 0.4.3"},
{"path":"strata/records/foundation-043-publication.md","d":"D-616","why":"D-616: this record"},
{"path":"strata/decisions.md","d":"D-616","why":"D-616: the publication row"}
]}
```
