# `provident-electron@0.2.2` — the diagnostics patch (prepared, not published)

**Status:** PREPARED (tree at `0.2.2`; publish awaits the operator's OTP) · **Date:** 2026-12-18 · **Source:** the
operator's *"Proceed on 0.2.2"*.

## What 0.2.2 carries

A **diagnostics and transients** patch on the published `0.2.1`, with no API break:

- **D-80** — the renderer's direct-store seam rethrows a non-`Error` refusal as a printable `Error` (status, message,
  address; the original on `.refusal`/`.cause`), sharing the main writer's conversion; a returned constraint refusal
  carries a non-enumerable `toString`; the guide states the **nullable record** rule (a JSON string leaf, or omit the
  member).
- **D-85** — `DataLedger` gains the optional **`retryable`** member; the data/view/tabs realm ports stamp
  `realm-timeout` with `retryable:true`, and the guide states the read-retry / write-read-back rule.
- **D-89** — the guide states where a log line lands (main: stderr; client: renderer console, read over CDP).

## The artifact

Measured by `node scripts/release-foundation.mjs` on the prepared tree:

- tarball `provident-electron-0.2.2.tgz` — **21 files, 1,665,853 bytes packed / 7,583,367 unpacked**; **20/20** required
  artifacts; the sample and the source/test/doc trees absent; **FOUNDATION RELEASE CHECK: GREEN**.

## The gates

Measured on the finished tree: `npm test` **3,591 passed / 2 skipped of 3,593** (252 files); `typecheck` and
`typecheck:tests` clean (published types: 5 files, 33 names); `build` clean; `battery` **185 checks, 0 failures**.

## Publish

`npm publish --access public` requires the operator's OTP; after it, the registry reading (files, packed/unpacked, shasum,
`gitHead`) is recorded in `strata/records/foundation-022-publication.md` and `v0.2.2` tags the published commit.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"strata/records/foundation-022-prepublish.md","d":"D-589","why":"D-589: this release record"},
{"path":"strata/decisions.md","d":"D-589","why":"D-589: the patch's ruling"}
]}
```
