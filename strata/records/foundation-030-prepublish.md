# `provident-electron@0.3.0` — the operator boundary (prepared, not published)

**Status:** PREPARED (tree at `0.3.0`; publish awaits the operator's OTP) · **Date:** 2026-12-18 · **Source:** the
operator's *"Proceed on 0.3.0"*.

## What 0.3.0 carries

On the published `0.2.2`:

- **D-86** — the security record's **`allowGuest`** tier: a token-configured profile can serve a credential-less request as
  `guest` (the three read tools) while a presented unknown credential stays 401 and the shared token stays the operator. The
  seed (`provident-security.json`), the operator-settings record, `security.set`, the gate snapshot and the security client
  all carry it (`D-591`).
- **D-65** — the **operator guides ship in the tarball** (`docs/guides`: `modules.md`, `auth.md`, `forking.md`); the release
  check requires them and forbids `docs/L1`–`docs/L3` only.

No API break: the config member is additive and defaults to `false`; the tarball grows from 21 to 24 files.

**Not in this release** (measured in `operator-boundary-030-patch.md`): D-81's landing settle and the FR-23 §1 after-turn,
both deferred until their own turn is measured.

## The artifact

Measured by `node scripts/release-foundation.mjs` on the prepared tree:

- tarball `provident-electron-0.3.0.tgz` — **24 files, 1,727,506 bytes packed / 7,755,682 unpacked**; **23/23** required
  artifacts (the 20 runtime/type artifacts, the three guides); **FOUNDATION RELEASE CHECK: GREEN**.

## The gates

Measured on the finished tree: `npm test` **3,593 passed / 2 skipped of 3,595** (253 files); `typecheck` and
`typecheck:tests` clean (published types: 5 files, 33 names); `build` clean; `battery` **185 checks, 0 failures**.

## Publish

`npm publish --access public` requires the operator's OTP; after it, the registry reading is recorded in
`strata/records/foundation-030-publication.md` and `v0.3.0` tags the published commit.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"strata/records/foundation-030-prepublish.md","d":"D-591","why":"D-591: this release record"}
]}
```
