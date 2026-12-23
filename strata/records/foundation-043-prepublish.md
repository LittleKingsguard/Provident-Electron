# `provident-electron@0.4.3` — the zone resize's preview moves the remainder (prepared, not published)

**Status:** PUBLISHED (`2026-12-22T20:46:38Z`; tag `v0.4.3` → `7cff6eee`) · **Date:** 2026-12-22 · **Source:** the operator's
report of the zone-handle defect and the *"Proceed"* that followed the diagnosis; the reading is
`strata/records/foundation-043-publication.md`.

## What 0.4.3 carries

- **`zonePreviewOf` moves the remainder** (`D-609`): the stage (x-axis zones) or the arrangement (y-axis zones) gives the
  zone's growth by the same delta, in the plan's own arithmetic, so a `right`/`bottom` strip follows the pointer, the
  opposite zone does not shrink, and the release has nothing to snap. A layout-less realm keeps the authored `1 1 0`
  fallback.
- **`PS-7`** (unit): the zone preview's two writes, both axes, and the pane negative. **The zone-resize leg**
  (`tests/zone-resize-live.mjs`): four real CDP drags, the boxes read mid-gesture and after release.

The RCA, the break (`CH-254`, `b22c1917`), the test-gap analysis and the red-first readings are
`strata/records/zone-preview-reflow-043-patch.md`. No new dependency; no API change.

## The artifact

Measured by `node scripts/release-foundation.mjs` on the finished tree, after the gates:

- tarball `provident-electron-0.4.3.tgz` — **25 files, 1,745,815 bytes packed / 7,828,615 unpacked**; **24/24** required
  artifacts; **FOUNDATION RELEASE CHECK: GREEN**. No new package file; the renderer bundle carries the reflow.

## The gates

Measured on the finished tree:

- `npm test` **3,623 passed / 2 skipped of 3,625** (258 files) — **no red**, the known `theme-control` 5 s row did not fire on
  this idle-host run. `PS-7` is among the green.
- `typecheck` and `typecheck:tests` clean; published types **5 declaration files, 36 names**; `build` clean (the demo artifact
  present, rebuilt per `D-118`); `battery` **185 checks, 0 failures**.
- **The zone-resize leg on the final build**, under `xvfb-run -s "-screen 0 1600x1000x24" -a node
  tests/zone-resize-live.mjs`: **all four rows held** — the strip follows the pointer, the stage/arrangement gives by 40, the
  opposite zone stands, and the release equals the mid-gesture geometry. (The 1600×1000 screen is the instrument's
  prerequisite: in a 480-px-high window the arrangement sits at its `min-height` and the bottom case legitimately takes from
  the top zone.)

The suite runs on the FULL build; the release check's `build:foundation` leaves `dist/modules` without the sample, so the
release check stands LAST (a run after it must rebuild first).

## Publish

`npm publish --access public` requires the operator's OTP; after it, the registry reading is recorded in
`strata/records/foundation-043-publication.md` and `v0.4.3` tags the published commit.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"strata/records/foundation-043-prepublish.md","d":"D-609","why":"D-609: this release record"}
]}
```
