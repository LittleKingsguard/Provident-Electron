# `provident-electron@0.5.1` — the host-capability bridge contract (published)

**Status:** PUBLISHED (`2026-12-23T20:59:55Z`; tag `v0.5.1` → `0cb1bbf0`) · **Date:** 2026-12-23 · **Source:** the
downstream’s `foundation-requests/FR-30-capability-control-contract.md` (P1) and the ruling `D-621`; the registry reading is
`strata/records/foundation-051-publication.md`.

## What 0.5.1 carries

- **`docs/guides/capability-bridge.md`** (new): the published bridge contract — canonical JSON and unpadded base64url, the
  exact signing input/token, the closed header and claim set with bounds, the strict verification order, the worked
  `CAP-1` vector (public key + policy digest), the fd3/fd4 and external control grammar and failure vocabulary, key
  distribution/rotation/revocation, the closed refusal set, and the script-vs-module / `mode:'remote'` answers.
- **`docs/guides/services.md` §8** and **`docs/guides/modules.md` §5** link the new page and state the spawn-pipe key model.
- **`scripts/release-foundation.mjs`** requires the guide in the tarball.
- **`README.md`** names the prepared `0.5.1` and the page.

**No wire byte, default or API changes.** `0.5.1` is a documentation patch so the guide reaches an installed consumer; the
runtime is the published `0.5.0` code.

## The artifact

Measured by `node scripts/release-foundation.mjs` on the finished tree, after the gates:

- tarball `provident-electron-0.5.1.tgz` — **26 files, 1,774,785 bytes packed / 7,940,885 unpacked**; **25/25** required
  artifacts; **FOUNDATION RELEASE CHECK: GREEN**; published types **5 declaration files / 37 names**.
- The new guide is packed; the sample, source, tests, scripts, corpus, design scopes and archive remain absent.

## The gates

Measured on the finished tree at `0.5.1`:

- `npm test` — **3,651 passed / 2 skipped of 3,653** (263 files), **no red** (run with `--testTimeout=30000` on a host under
  unrelated heavy load; assertions unchanged).
- `typecheck` and `typecheck:tests` clean; `build` clean (**37 published names**, 5 declaration files); the demo bundle
  rebuilt (`D-118`); `battery` **185 checks / 0 failures**.
- The release check stands **LAST**: `build:foundation` leaves `dist/modules` without the sample, so a later suite run must
  rebuild first.

## Publish

`npm publish --access public` requires the operator’s OTP. After it, the registry reading is recorded in
`strata/records/foundation-051-publication.md`, `README.md`/`strata/records/foundation-release.md` move to `0.5.1` as
current, and `v0.5.1` tags the published commit. **Nothing is published yet; `0.5.0` remains the registry’s latest.**

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"strata/records/foundation-051-prepublish.md","d":"D-621","why":"D-621: this release record"}
]}
```
