# `provident-electron@0.1.11` is published — FR-21's pane size and order are on npm

**Status:** **PUBLISHED AND PUSHED** · **Date:** 2026-12-17 · **Package:** `provident-electron@0.1.11` ·
**Registry publish time:** `2026-12-17T05:26:43.952Z` · **Tag:** `v0.1.11` → `7d68d83` ·
**Source:** the operator's publish (*"Published."*), after the downstream's correction.

## The registry reading

| Reading | Value |
|---|---|
| `dist-tags.latest` | **`0.1.11`** |
| tarball | `…/provident-electron-0.1.11.tgz` → **HTTP 200** |
| files / unpacked | **20** / **7,435,462 bytes** (1,631,919 packed) |
| shasum | `033631ac08ea8269debd633aa0affe36a7ad298b` |

The unpacked size is exactly the 0.1.11 release check, so the artifact is the `7d68d83` tree.

## Verified from the published tarball — the check the downstream named

- `dist/types/types.d.ts` line 514: **`readonly order?: number;`** inside `PaneDeclaration` — the declaration now carries the
  member the consumer's installed 0.1.10 lacked.
- `dist/renderer/renderer.js`: the declaration feeds are present (`paneOrderOf`, 19 matches — the declaration reader, beside
  the pre-existing record lookups), and `min-height: max-content` is absent (0).
- `README.md`: the contract-docs pointer at the release tag is in the tarball (the cheap D-65 shape).
- 20 files, the foundation set (no `demo.json`, no `runtime/`, no source/test/script/doc path).

## What 0.1.11 carries

**Only CH-297 / FR-21 (`D-561`)** on top of the published 0.1.10: `PaneDeclaration.order` written as the record's creation
`index` (declaration position when absent; the stored record remains the operator's), and the declared `width`/`height`
applied at the mint; the live declaration feeds through the realm view plan and the additive pass. No other code change.

## The consumer

FR-21 and D-66/D-67 now read **ANSWERED in the published `0.1.11`**. The size applies at a fresh creation; an existing
profile's record is not rewritten. An `order` member places the settings pane; without one it takes its declaration position.

## The git state

`origin/main` = **`7d68d83`**; annotated `refs/tags/v0.1.11` = `97e3898` → `7d68d83`. `0.1.10` stays installable; its tag is at
the published `7863a53`.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"README.md","d":"D-564","why":"D-564: the current release is 0.1.11; its contents are named"},
{"path":"strata/records/foundation-011-publication.md","d":"D-564","why":"D-564: the 0.1.11 registry reading and tarball verification"},
{"path":"strata/records/foundation-011-prepublish.md","d":"D-564","why":"D-564: the prepublish record's status moves to PUBLISHED"}
]}
```
