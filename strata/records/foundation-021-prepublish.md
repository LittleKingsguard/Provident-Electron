# `provident-electron@0.2.1` — FR-24's auth patch and FR-22/23's storage/render seams (prepared, not published)

**Status:** PUBLISHED (`2026-12-18T01:14:24Z`; tag `v0.2.1` → `a6243415`) · **Date:** 2026-12-17 · **Source:** the
operator's *"Prepare the in-repo patch requests as a 0.2.1 patch"* and *"Verify FR-24 is addressed and then incorporate
FR-22/23 into 0.2.1"*.

## What 0.2.1 carries

On top of the published `0.2.0`:

- **FR-24 (`D-584`)** — agent tokens persisted as sha256 digests (0600), an env-seeded unattended credential, an optional
  tool-group scope and lifetime, an append-only audit trail (`auth/audit.jsonl`), the issued bearer copied once and never
  painted, named 401s for a presented-but-unknown credential, and the stdio boundary stated plainly. The operator page is
  `docs/guides/auth.md`.
- **FR-22 (`D-585`)** — the storage door's write is temp + fsync + rename; a refusal is documented as a **resolved value**
  at the 1 MiB `storage-body-refused` bound; the absent main-half family write is stated with its `ctx.storage`/client-half
  alternative.
- **FR-23 (`D-585`)** — a declared stage page's `stage-rendered` descriptor is emitted in both `stage` and `stage:<page>`
  spellings; an owned pane-body **descendant** is a lawful mount parent; the `provident.dispatch` retry obligation is
  stated.

No new dependency: `node:crypto` and `node:fs` only.

## The artifact

Measured by `node scripts/release-foundation.mjs` on the prepared tree:

- tarball `provident-electron-0.2.1.tgz` — **21 files, 1,665,353 bytes packed / 7,581,330 unpacked**; **20/20** required
  artifacts; the sample and the source/test/doc trees absent; **FOUNDATION RELEASE CHECK: GREEN**.

## The gates

Measured on the finished tree: `npm test` **3,589 passed / 2 skipped of 3,591** (251 files); `typecheck` and
`typecheck:tests` clean (published types: 5 files, 33 names); `build` clean; `battery` **185 checks, 0 failures**.

## Publish

`npm publish --access public` requires the operator's OTP. After it, the tarball is re-read from the registry (files,
packed/unpacked, shasum, `gitHead`), `v0.2.1` tags the published commit, and `strata/records/foundation-021-publication.md`
records that reading.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"strata/records/foundation-021-prepublish.md","d":"D-585","why":"D-585: this release record"}
]}
```
