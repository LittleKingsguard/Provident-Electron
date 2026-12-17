# `provident-electron@0.1.12` is published — D-80's printable refusal and the no-null rule are on npm

**Status:** **PUBLISHED AND PUSHED** · **Date:** 2026-12-17 · **Package:** `provident-electron@0.1.12` ·
**Registry publish time:** `2026-12-17T15:47:59.070Z` · **Tag:** `v0.1.12` → `7c32104` ·
**Source:** the operator's publish (*"Published."*), after `CH-301` prepared the patch.

## The registry reading

| Reading | Value |
|---|---|
| `dist-tags.latest` | **`0.1.12`** |
| tarball | `…/provident-electron-0.1.12.tgz` → **HTTP 200** |
| files / unpacked | **20** / **7,436,452 bytes** (1,632,167 packed) |
| shasum | `93e1dc2132abd62fd062e57ea81ecdf98ded7c9c` |
| `gitHead` | `7c32104da10ebd2567025ccffec1ce7a24f35dcc` |

The unpacked size and `gitHead` are the `0.1.12` release check and the `7c32104` tree, so the artifact is the patch
`CH-301` prepared.

## Verified from the published tarball — D-80's two halves

- `dist/main/main.mjs` carries the wrapper's sentence **`the store refused (${status}): ${base}${address}`** and the
  `.refusal` attachment (the bundle holds `renderableRefusal`), so a thrown non-`Error` refusal now prints its status,
  message/log lines and address instead of `[object Object]`.
- `package/README.md` is the 0.1.12 README; `docs/guides/modules.md` is not in the tarball by design, and the README names
  the source-repo tag where the no-null paragraph is read.
- 20 files, the foundation set (no `docs/`, no source/test/script/strata path, no `demo.json`).

## What 0.1.12 carries

**Only `CH-301` / D-80 (`D-565`)** on top of the published 0.1.11: `renderableRefusal` on both delivery edges of
`src/main/module-channel/writer.ts`; the value-vocabulary/no-null paragraph and the printable-refusal route in
`docs/guides/modules.md` §4.1; `MW-1`…`MW-3` in `tests/unit/module-channel-writer.test.ts`. No other code change.

## The consumer

`DEFECTS.md` D-80 now reads **FIXED and published in `0.1.12`**: the message shape and the two nullable-record routes are
available to adopt. The guide's text is at `docs/guides/modules.md` in the `v0.1.12` tag.

## The git state

`origin/main` = **`7c32104`**; annotated `refs/tags/v0.1.12` = `9eee435` → `7c32104`. `0.1.11` stays installable; its tag is
at the published `7d68d83`.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"README.md","d":"D-566","why":"D-566: the current release is 0.1.12; its content is named"},
{"path":"strata/records/foundation-012-publication.md","d":"D-566","why":"D-566: the 0.1.12 registry reading and tarball verification"},
{"path":"strata/records/d80-refusal-renderable.md","d":"D-566","why":"D-566: the record's status moves to PUBLISHED"},
{"path":"strata/records/foundation-release.md","d":"D-566","why":"D-566: the release note names 0.1.12 published"}
]}
```
