# `provident-electron@0.1.10` is published — the resize re-drive and the collapse overlay

**Status:** **PUBLISHED AND PUSHED** · **Date:** 2026-12-15 · **Package:** `provident-electron@0.1.10` ·
**Registry publish time:** `2026-12-15T21:25:28.035Z` · **Tag:** `v0.1.10` → `7863a53` ·
**Source:** the user's *"Check 0.1.10 publish status"*, corrected the next day after the downstream's check.

## The registry reading

| Reading | Value |
|---|---|
| `dist-tags.latest` | **`0.1.10`** |
| tarball | `…/provident-electron-0.1.10.tgz` → **HTTP 200** |
| files / unpacked | **20** / **7,431,559 bytes** |
| shasum | `cb702ea50bf8d74da05f36e9e9b1196d8635955a` |

## What it carries — and what it does NOT

The artifact is the **`7863a53`** tree:

- **D-557** — the renderer registers the resize turn (`addEventListener("resize")`); the stage's exact flex basis follows a
  window drag.
- **D-560** — the collapse controls are absolute 14×14 overlays (`overlayLaneStyleOf`), and the pane keeps its own body
  scroll for a manual shrink (`min-height: max-content` is absent).

**It does NOT carry FR-21 / CH-297 (`D-561`).** The published `dist/types/types.d.ts`'s `PaneDeclaration` has **no `order`**
member, and no declaration-size feed is in the renderer. `paneSizeOf`/`paneOrderOf` do appear in `renderer.js`, but they are
the **pre-existing** view-client and drag lookups (the stored record's size and the pane order), not the declaration feeds —
the first verification read those names and drew the wrong conclusion.

## Why the first tag was wrong, and the correction

CH-297 (`1f4ba19`) was committed at **2026-12-15T21:45:43-05:00 = 2026-12-16T02:45:43Z**, five hours AFTER the registry's
`0.1.10` publish (`2026-12-15T21:25:28Z`). The tag was briefly placed at `1f4ba19`; it is now at the published commit
**`7863a53`**. No version was republished or moved.

## The git state

`origin/main` = `1f4ba19` (the tree is one commit ahead of the published artifact); `refs/tags/v0.1.10` → `7863a53`.

## The next release

`0.1.11` is prepared in the tree: CH-297 / FR-21 (`D-561`) only — the declaration's `order` and its `width`/`height` at the
mint. The consumer's FR-21 status is back to "fixed in the tree, not in the published package"; D-66/D-67 close when a release
carrying CH-297 is published and adopted.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"README.md","d":"D-562","why":"D-562: 0.1.10 is the published release (D-557/D-560); the tree carries 0.1.11 (FR-21)"},
{"path":"strata/records/foundation-010-publication.md","d":"D-562","why":"D-562: the 0.1.10 publication record, corrected"},
{"path":"strata/records/foundation-011-prepublish.md","d":"D-563","why":"D-563: the 0.1.11 prepublish record (FR-21)"},
{"path":"package.json","d":"D-563","why":"D-563: 0.1.11 (prepared; the published 0.1.10 is immutable)"},
{"path":"demo/pane-drag-demo/demo.mjs","d":"D-563","why":"D-563: rebuilt (D-118) because the version is a demo input"}
]}
```
