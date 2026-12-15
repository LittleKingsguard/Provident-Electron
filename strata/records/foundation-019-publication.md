# `provident-electron@0.1.9` is published (the D-556 half); the pane-growth/resize fix is `0.1.10`

**Status:** **0.1.9 PUBLISHED AND PUSHED** · **0.1.10 PREPARED (not published)** · **Date:** 2026-12-15 ·
**Source:** the user's *"check 0.1.9 availability"* and the operator's publish.

## The registry reading

| Reading | Value |
|---|---|
| `dist-tags.latest` | **`0.1.9`** |
| publish time | `2026-12-15T16:46:54.095Z` |
| tarball | `…/provident-electron-0.1.9.tgz` → **HTTP 200** |
| files / unpacked | **20** / **7,429,124 bytes** |
| shasum | `651716a2af8bfb6f6fed88cb767a15f2902558f9` |

## What 0.1.9 actually carries — and the missing half

The tarball's `dist/renderer/index.html` carries **D-556** (the one-axis scroll and the menus stack; two occurrences of
the wrapper rule). It does **not** carry **D-557**: `min-height: max-content` is absent from `renderer.js` (0 matches) and
the resize turn is absent (0 matches). Its unpacked size (7,429,124) matches the D-556 release check, not the later
`6cc9734` tree.

So the publish preceded the pane-growth/resize commit, exactly as the earlier 0.1.7/0.1.8 publishes did. `v0.1.9` is tagged
at **`d78e5ae`** (the published commit), not at `6cc9734`.

## 0.1.10 (prepared)

The tree at `6cc9734` carries D-557 — a rail pane's stored height is a **floor** (`min-height: max-content`; the zone is the
one scroller) and a window resize **re-drives the layout plan** once per animation frame. The version is bumped to `0.1.10`:

```
provident-electron@0.1.10 — foundation release check
  ✓ tarball: provident-electron-0.1.10.tgz — 20 file(s), 1,630,664 bytes packed / 7,429,781 unpacked
  ✓ required artifacts: 20/20 present
FOUNDATION RELEASE CHECK: GREEN
```

`npm test` **3,530 passed / 2 skipped of 3,532**; `typecheck` / `typecheck:tests` / `build` clean; `battery` 185/0.
Publishing it from the tagged prepublish tree (`6cc9734`) is the remaining step.

## Traceability

The 0.1.9 tarball's `README.md` is the prepublish text; this record's README update (0.1.9 current, 0.1.10 prepared)
post-dates it — the usual one-file delta.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"package.json","d":"D-559","why":"D-559: 0.1.10 (prepared; the published 0.1.9 is immutable)"},
{"path":"demo/pane-drag-demo/demo.mjs","d":"D-559","why":"D-559: rebuilt (D-118) because the version is a demo input"},
{"path":"README.md","d":"D-559","why":"D-559: 0.1.9 is the current release; the tree carries 0.1.10 prepared"},
{"path":"strata/records/foundation-019-publication.md","d":"D-559","why":"D-559: this record"}
]}
```
