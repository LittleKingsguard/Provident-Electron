# `provident-electron@0.1.11` — prepared: FR-21's pane size and order

**Status:** PUBLISHED (2026-12-17T05:26:43Z; tag `v0.1.11` → `7d68d83`) · **Date:** 2026-12-17 · **Version:** `0.1.11` ·
**Base:** the published `0.1.10` (`7863a53`, D-557/D-560) · **Source:** the downstream's correction to FR-21's status and the
user's *"Check 0.1.10 publish status"*.

## What 0.1.11 carries

**Only CH-297 / FR-21 (`D-561`):**

- `PaneDeclaration.order?: number` — written as the record's creation `index`; the declaration's position when absent; the
  stored `index` is the operator's after creation.
- The declared `width`/`height` are applied at the mint (`viewPanesPlaceholder` takes `sizeOf`/`orderOf`), each axis
  independent, malformed values ignored.
- The renderer's realm view plan supplies the feeds from the live declarations; `ViewRecordOptions` / `ViewSurfaceOptions` /
  `RealmViewPlanOptions` carry them; `standMissingFamilies` takes the same pair.

No other code change since the published `0.1.10`.

## The gates

```
provident-electron@0.1.11 — foundation release check
  ✓ tarball: provident-electron-0.1.11.tgz — 20 file(s), 1,631,919 bytes packed / 7,435,462 unpacked
  ✓ required artifacts: 20/20 present
FOUNDATION RELEASE CHECK: GREEN
```

`npm test` **3,534 passed / 2 skipped of 3,536**; `typecheck` / `typecheck:tests` / `build` clean; `battery` 185/0. **The
artifact check the downstream named:** `dist/types/types.d.ts` line 514 carries `readonly order?: number`, and the renderer
carries the declaration feeds (`paneOrderOf` 19 matches); `min-height: max-content` is absent.

## Publish

```sh
cd /var/home/rarasey/Projects/Provident-Electron     # main at the prepublish commit
npm publish --access public                          # prepack rebuilds the foundation; OTP
git tag -a v0.1.11 -m "provident-electron 0.1.11 — FR-21 pane size and order" <commit>
git push origin v0.1.11
```

After the registry reads `latest: 0.1.11`: tag, verify the tarball serves 200 and its `types`/`renderer` carry `order` and
the declaration feeds, then the consumer's FR-21/D-66/D-67 move to "published and adopted".

## Scope

The 0.1.10 publication record's declaration names this page and the version/demo; no other file moves in this prep.
