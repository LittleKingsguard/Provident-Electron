# `provident-electron@0.1.10` is published — the resize re-drive, the collapse overlay and FR-21's pane size/order

**Status:** **PUBLISHED AND PUSHED** · **Date:** 2026-12-15 · **Package:** `provident-electron@0.1.10` ·
**Registry publish time:** `2026-12-15T21:25:28.035Z` · **Tag:** `v0.1.10` → `1f4ba19` ·
**Source:** the user's *"Check 0.1.10 publish status"*.

## The registry reading

| Reading | Value |
|---|---|
| `dist-tags.latest` | **`0.1.10`** |
| tarball | `…/provident-electron-0.1.10.tgz` → **HTTP 200** |
| files / unpacked | **20** / **7,431,559 bytes** |
| shasum | `cb702ea50bf8d74da05f36e9e9b1196d8635955a` |

## Verified from the published tarball

Extracted into a temp dir; the shipped `dist/renderer/renderer.js` carries:

- the resize turn (`addEventListener("resize")`, **1** match);
- no `min-height: max-content` (**0** — the pane keeps its own internal scroll for a manual shrink);
- the collapse overlay (`overlayLaneStyleOf`, **3** matches);
- FR-21's declaration feeds (`paneSizeOf`, **3**; `paneOrderOf`, **4**).

So the artifact is the `1f4ba19` tree: D-557 (resize), D-560 (the collapse overlay, with the min-height reverted) and D-561
(FR-21). The tag is therefore at **`1f4ba19`**, not the earlier `7863a53`.

## What 0.1.10 carries over 0.1.9

- **D-557** — a window resize re-drives the tile plan each animation frame; the stage's exact flex basis follows the drag.
- **D-560** — the zone collapse control is an absolute 14×14 overlay, claiming no axis space; a pane resized smaller than its
  content still scrolls its body internally (the `min-height` attempt is gone).
- **D-561 / FR-21** — `PaneDeclaration.order` is written as the record's creation `index` (declaration position otherwise),
  and a declared `width`/`height` is applied at creation; the stored record remains the operator's after that.

## The git state

`origin/main` = **`1f4ba19`**; annotated `refs/tags/v0.1.10` → `1f4ba19`. `0.1.9` and earlier stay installable.

## The consumer

`FR-21` now reads ANSWERED in `0.1.10` (published), and `DEFECTS.md` D-66/D-67 carry the matching statuses. The size applies
at a **fresh creation**; an existing profile's record is the operator's and is not rewritten. An `order` member places the
settings pane; without one it takes its declaration position.

## Traceability

The tarball's `README.md` is the prepublish text (it still names 0.1.8 as current in the artifact); this record's README
update names 0.1.10. That is the usual one-file delta, now two releases old — the record below states it rather than hiding
it.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"README.md","d":"D-562","why":"D-562: the current release is 0.1.10; 0.1.9 and 0.1.10's contents are named"},
{"path":"strata/records/foundation-010-publication.md","d":"D-562","why":"D-562: the 0.1.10 registry reading and tarball verification"}
]}
```
