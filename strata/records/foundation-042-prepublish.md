# `provident-electron@0.4.2` — the `capture` credential, the unhooked exit's inverse and the paint receipt (prepared, not published)

**Status:** PUBLISHED (`2026-12-22T04:45:00Z`; tag `v0.4.2` → `f2debc7b`) · **Date:** 2026-12-21 · **Source:** the operator's
*"0.4.1 is published. prepare for 0.4.2"*; the reading is `strata/records/foundation-042-publication.md`.

## What 0.4.2 carries

- **`services[].capture`** (`D-605`, FR-27 §1): the service's own stdout credential, independent of the readiness probe —
  `{from:'stdout', prefix, expect?, header, scheme?, maxChars?}`, field-wise overridable, the operator's vault `auth` still
  winning, the digest over the credential source in force, a not-yet-captured request `service-auth-unavailable`, the token
  reset per start and absent from every event/state/status/log. `ModuleServiceCapture` joins the published types.
- **The unhooked exit's inverse** (FR-27 §2): `createStopThenExit` in `src/main/quit.ts`, wired into the stdio `end`/`error`
  arms and the fatal catch; a spawned service is gone after the client closes (`SQ-1`).
- **The layout-paint receipt** (FR-28): `data-tile-layout="<n>"` on `app-surface`, one turn per admitted layout drive, read
  through the existing rendered markup (`LP-1`/`LP-2`).

No API break (the member is optional); no new dependency.

## The artifact

Measured by `node scripts/release-foundation.mjs` on the finished tree, after the gates:

- tarball `provident-electron-0.4.2.tgz` — **25 files, 1,745,353 bytes packed / 7,827,118 unpacked**; **24/24** required
  artifacts; **FOUNDATION RELEASE CHECK: GREEN**. The file set is `0.4.1`'s (the 20 runtime/type artifacts and the four
  guides) — the feature adds members and files under `dist/main`, not a new package file.

## The gates

Measured on the finished tree:

- `npm test` **3,620 passed / 2 failed / 2 skipped of 3,624** (258 files). Both reds are the known `theme-control` 5 s
  timeouts on the renderer import (`ADV-TC-2` and `ADV-TC-3`); the same file run alone is **61/61 in 5.74 s**, the reading
  `D-580`/`D-582` and the 0.4.1 record carry for the same row. Every new row is green: `SL-16`..`SL-19`, `QT-1`..`QT-3`,
  `SQ-1`, `LP-1`/`LP-2`, and the whole `app-layout` battery. **The suite runs on the FULL build**: the release check's
  `build:foundation` leaves `dist/modules` without the sample, so the release check stands LAST (a run after it must rebuild
  first, or the e2e batteries read a tree without the demo module).
- `typecheck` and `typecheck:tests` clean; published types **5 declaration files, 36 names**.
- `build` clean (the demo artifact present, rebuilt per `D-118`); `battery` **185 checks, 0 failures**.

## Publish

`npm publish --access public` requires the operator's OTP; after it, the registry reading is recorded in
`strata/records/foundation-042-publication.md` and `v0.4.2` tags the published commit.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"strata/records/foundation-042-prepublish.md","d":"D-607","why":"D-607: this release record"}
]}
```
