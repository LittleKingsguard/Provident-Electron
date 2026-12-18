# `provident-electron@0.2.2` is published — the diagnostics patch

**Status:** **PUBLISHED AND PUSHED** · **Date:** 2026-12-18 · **Source:** the operator's *"Published awaiting validation"*.

## The registry reading

| Reading | Value |
|---|---|
| `dist-tags.latest` | **`0.2.2`** |
| publish time | `2026-12-18T05:16:35.123Z` |
| tarball | `provident-electron-0.2.2.tgz` → **HTTP 200** (fetched with `npm pack`) |
| files / size | **21** / **1,665,853 bytes packed / 7,583,367 unpacked** |
| shasum | `402800cb8fc9cc301bbfc4452fac78b5ba84b85d` |
| `gitHead` | `5fff3e64098649bbd2ef4f20d481deb992877eff` (`CH-323`) |

The reading matches the prepared release check exactly. The publish's own log records a `PUT 202` and npm's "may take a few
minutes" notice; the registry answered absent at `05:15Z` and present at `05:16:35Z` — the validation window, not a failure.

## The tarball's contents

`package.json` states `0.2.2`; **21 files**; `the store refused` (3) and `retryable` (6) in `dist/main/main.mjs`; the
printable-refusal code (4 occurrences) in `dist/renderer/renderer.js`; the sample and source/test/doc trees absent. Its
README is the prepublish text (0.2.1 current, 0.2.2 prepared); this record's README update post-dates it.

## The tag

**`v0.2.2`** is annotated at the published commit **`5fff3e64`**; this record's commit follows it. `0.2.1` and `0.1.x` stay
installable.

## The consumer

No downstream pass had run against `0.2.2` at this record's writing — the operator's *"awaiting validation"*. The three
asks it settles (`D-80`'s renderer seam, `D-85`'s transient, `D-89`'s log destination) are `D-589`'s and their rows
(`DR-1`/`DR-2`, `H-4`) are the release's own evidence.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"strata/records/foundation-release.md","d":"D-590","why":"D-590: the superseded pointer names 0.2.2"},
{"path":"strata/records/foundation-022-publication.md","d":"D-590","why":"D-590: this record"}
]}
```
