# `provident-electron@0.4.1` — the service policy's operator settings (prepared, not published)

**Status:** PUBLISHED (`2026-12-21T16:50:52Z`; tag `v0.4.1` → `dc9c0813`) · **Date:** 2026-12-21 · **Source:** the operator's
*"Proceed with owed work"*; the reading is `strata/records/foundation-041-publication.md`.

## What 0.4.1 carries

- **The policy act**: `enable|disable|approve` over `provident-services.json` (atomic 0600); approve writes the effective
  digest and a display snapshot (no secret).
- **The admin-gated IPC**: `services.status` and `services.policy`, gated by the main session, never a renderer claim.
- **The live reload**: a policy write stops/rebuilds/starts the live supervisors without reactivating the module.
- **The isolated panel**: the **Services** section in *Auth settings…* — state, effective command/checks, current/approved
  digest and approved snapshot, with Refresh/Enable/Approve/Disable.
- **The live quit row**: `SL-15` calls `stopAllServices()` (the hook's function) and asserts the child is stopped.
- **The Windows application user model id**: `capabilities.app.appUserModelId` (`D-602`) — applied with
  `app.setAppUserModelId` from the same last-active declaration as the name/icon, refused by name when malformed, reverted
  to the foundation's `com.provident.electron` when the declarer leaves. Windows-only; no-op elsewhere. `docs/guides/forking.md`
  §1.4 names the Linux `.desktop` name (pre-`ready`, packaging-owned) and the macOS bundle id, which have no runtime
  module equivalent (`strata/records/platform-identity-041-note.md`).

No API break; no new dependency.

## The artifact

Measured by `node scripts/release-foundation.mjs` on the finished tree, after the four legs:

- tarball `provident-electron-0.4.1.tgz` — **25 files, 1,743,014 bytes packed / 7,818,139 unpacked**; **24/24** required
  artifacts (the 20 runtime/type artifacts, the four guides); **FOUNDATION RELEASE CHECK: GREEN**. The file set and the
  published names are `0.4.0`'s — the feature adds a member and a constant, not a file.

## The gates

Measured on the finished tree:

- `npm test` **3,611 passed / 1 failed / 2 skipped of 3,614** (255 files). The one red is the known `theme-control`
  `ADV-TC-2` row timing out at vitest's 5 s default on the renderer import; the same file run alone is **61/61 in 4.90 s**,
  which is the reading `D-580`/`D-582` recorded for the same row. The suite runs on the FULL build: the release check's
  `build:foundation` leaves `dist/modules` without the sample, so the release check stands LAST (the `app-layout` battery
  reads the sample module's stage pages).
- `typecheck` and `typecheck:tests` clean; published types **5 declaration files, 36 names**.
- `build` clean (the demo artifact present, the sample rebuilt per `D-118`); `battery` **185 checks, 0 failures**.

## Publish

`npm publish --access public` requires the operator's OTP; after it, the registry reading is recorded in
`strata/records/foundation-041-publication.md` and `v0.4.1` tags the published commit.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"strata/records/foundation-041-prepublish.md","d":"D-601","why":"D-601: this release record"}
]}
```
