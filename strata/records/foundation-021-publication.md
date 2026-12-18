# `provident-electron@0.2.1` is published — the auth patch and the storage/render seams

**Status:** **PUBLISHED AND PUSHED** · **Date:** 2026-12-18 (UTC; the operator's evening of 2026-12-17) · **Source:** the
operator's *"0.2.1 published"*.

## The registry reading

| Reading | Value |
|---|---|
| `dist-tags.latest` | **`0.2.1`** |
| publish time | `2026-12-18T01:14:24.502Z` |
| tarball | `provident-electron-0.2.1.tgz` → **HTTP 200** (fetched with `npm pack`) |
| files / size | **21** / **1,665,353 bytes packed / 7,581,330 unpacked** |
| shasum | `9d31333785ee5b977b0245b6585d1f9d60029301` |
| `gitHead` | `a6243415d1f650b1b24591443c6b881cb4c0e70b` |

The reading matches the prepared release check exactly, so the published bytes are the prepared tree — `CH-319`'s
`a6243415`, the commit that added FR-22/23 on top of `CH-318`'s FR-24. The downstream installed this exact tarball and
measured it at `b2606d2`.

## The tarball's contents

The extracted package carries the release's marks:

- `package.json` states `0.2.1`; **21 files**, no sample (`dist/modules/demo.json`) and no `src/`, `tests/`, `docs/` or
  `strata/`;
- `PROVIDENT_AGENT_TOKEN` (2 occurrences) and the audit route (`auth/audit.jsonl`) in `dist/main/main.mjs`;
- `unknown bearer` (2) in the HTTP gate;
- `clipboard.writeText` (2) in `dist/renderer/renderer.js` — the issued bearer's only delivery;
- `containsNode` (2) and `descriptorFor` in the renderer bundle — the FR-23 mount ancestry and the declared-page
  descriptor;
- `storage-body-refused` (2) and the temp+rename path in the main bundle — FR-22.

The tarball's `README.md` is the prepublish text (it still said `0.2.0` current and `0.2.1` prepared); this record's README
update post-dates the publish — the usual one-file delta, recorded here rather than corrected in the registry.

## The tag and the push

- **`v0.2.1`** is an annotated tag at the published commit **`a6243415`** (the `gitHead` the registry reports).
- `main` at the publish is `3510eccb` (the downstream-verification record); this record's commit follows it. The tag peels
  to `a6243415`.
- `0.2.0` stays installable; `0.1.x` stays installable.

## The downstream verdict this release answers

The P21 report (`Astrographer/app` `b2606d2`) measured the **published package** — its `package-lock` resolves
`https://registry.npmjs.org/provident-electron/-/provident-electron-0.2.1.tgz` — so the verdicts below are the registry
artifact's, not a local build's: **FR-24 P1/P2/P3/P4/P10 held**, **FR-22 held**
(rename/inode with 15,903 concurrent reads / 0 partials; a named >1 MiB refusal with a byte-identical live file), **FR-23
§2 held** (6/6 dispatch, the retry stated) and **§3 held** (the mounted row's DOM ancestry). **FR-23 §1 is PARTIAL**: the
declared page's descriptor fires (2 events, 0 before) but does not cover the surface toggle's after-turn, so the consumer's
150 ms re-settle stays and **D-63 remains partially fixed**. `D-69` is fixed and its workaround removed. The consumer's
new findings (`D-88` inert template client, `D-89` client log only in the renderer console, `D-90` flakes) are catalogued
there, not patched here; the live upstream asks remain **D-65**, **D-80**, **D-81** and **D-86** (`D-586`).

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"README.md","d":"D-587","why":"D-587: 0.2.1 is the current release, with the FR-24/FR-22/FR-23 content"},
{"path":"strata/records/foundation-release.md","d":"D-587","why":"D-587: the superseded pointer names 0.2.1"},
{"path":"strata/records/foundation-021-publication.md","d":"D-587","why":"D-587: this record"},
{"path":"strata/records/downstream-021-verification.md","d":"D-586","why":"D-586: the verification now names the published package it ran against"},
{"path":"strata/decisions.md","d":"D-587","why":"D-587: the publication row"}
]}
```
