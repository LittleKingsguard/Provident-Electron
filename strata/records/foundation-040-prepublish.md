# `provident-electron@0.4.0` — the service lifecycle (prepared, not published)

**Status:** PREPARED (tree at `0.4.0`; publish awaits the operator's OTP) · **Date:** 2026-12-20 · **Source:** the operator's
*"Proceed"* on FR-25.

## What 0.4.0 carries

- **The lifecycle grammar**: `ModuleServiceLifecycle` (`command`, `args`, `cwd`, `env`, `ready`, `stop`, `restart`, `port`),
  `ModuleServiceReady`, `ServiceCwd` — the published manifest leaf at 36 names.
- **The supervisor**: enable/approval from `provident-services.json`, local spawn with an allocated `${PORT}`, checks,
  readiness (`http`/`stdout` token capture, host-injected auth, redacted), restart/backoff, stop on withdraw/quit, and the
  remote redirect (`mode:'remote'`, endpoint/prefix/headers/vault auth/narrowed methods).
- **The module surface**: `ctx.service(name).state()` and the module-scoped `service-ready`/`service-exited`/
  `service-stopped`/`service-refused` events; the spawn queued after the activation entry.
- **The operator read**: `window.provident.services.status()` over a new IPC route.
- **The guide**: `docs/guides/services.md` (required in the tarball).

No new dependency.

## The artifact

Measured by `node scripts/release-foundation.mjs` on the finished tree:

- tarball `provident-electron-0.4.0.tgz` — **25 files, 1,739,404 bytes packed / 7,803,470 unpacked**; **24/24** required
  artifacts (the 20 runtime/type artifacts, the four guides); **FOUNDATION RELEASE CHECK: GREEN**.

## The gates

Measured on the finished tree: `npm test` **3,608 passed / 2 skipped of 3,610** (255 files); `typecheck` and
`typecheck:tests` clean (published types: 5 files, 36 names); `build` clean; `battery` **185 checks, 0 failures**.

## Publish

`npm publish --access public` requires the operator's OTP; after it, the registry reading is recorded in
`strata/records/foundation-040-publication.md` and `v0.4.0` tags the published commit.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"strata/records/foundation-040-prepublish.md","d":"D-599","why":"D-599: this release record"}
]}
```
