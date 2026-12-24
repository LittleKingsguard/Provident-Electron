# `0.7.0` published — the registry reading, the tarball, the tag and the union

**Status:** PUBLISHED · **Date:** 2026-12-24 · **Source:** the operator's *"Published, proceed"*, on `D-631`…`D-645`.

## The registry reading

| Field | Value |
|---|---|
| `version` / `dist-tags.latest` | **`0.7.0`** |
| `time['0.7.0']` | **`2026-12-24T23:00:13.344Z`** |
| `gitHead` | **`dfb7489824b24194626d263db0d8370a107cb6d8`** — this repository's `main` at the prepublish commit |
| `dist.fileCount` | **30** |
| `dist.unpackedSize` | **8,207,885** |
| `dist.shasum` / `integrity` | `2502e906583262c1e383d7c692665b027c5fd5d2` / `sha512-hDhAWVqhYZlljiNXin9If4aTgQfDlPbv/l5jiXA04Dp2gi/Rx/fJd1ZX8h33rfFFgo8Cu1yr7JuY8evXb1qv+g==` |
| signatures | signed by npm's `SHA256:DhQ8wR5APBvFHLF/+Tc+AYvPOdTpcIDqOhxsBHRwC7U` |

**`0.6.0` stays published** (`2026-12-24T01:17:19.173Z`), so both minors are installable and a consumer pinned to the old one is
not stranded.

## The tarball, read back rather than assumed

`npm pack provident-electron@0.7.0` in a scratch directory: **`provident-electron-0.7.0.tgz` — 1,843,818 bytes, 30 files**, the
same figures the release check produced before publication. Its contents, in full:

- `dist/main/{main.mjs, preload.cjs, standalone.mjs, battery-host.mjs}`, `dist/renderer/{renderer.js, index.html}`;
- `dist/modules/{menus.json, tiles.json, workspace.json}` — **and no `demo.json`**;
- **`dist/types/`** — `module-manifest.d.ts` (the 77 published names), **`astral-contracts.d.ts`**, **`refusal.d.ts`**,
  `types.d.ts`, `module-broker.d.ts`, `tiles.d.ts`, `auth.d.ts`;
- `dist/bin/{build-modules.mjs, preflight.mjs, reset.mjs, battery-harness.mjs}`;
- **`docs/guides/`** — `astral-parity.md` (new), `capability-bridge.md`, `mcp-streams.md`, `modules.md`, `services.md`, `auth.md`,
  `forking.md`;
- `package.json`, `README.md`, `LICENSE`;
- and **no** `src/`, `tests/`, `scripts/`, `strata/`, `docs/L1`–`L3`, `archive/` or `demo/` path.

## The tag

**`v0.7.0`**, annotated, at **`dfb74898`** — the commit `gitHead` names, not the commit the tag was cut on by habit. It carries
the publication line: the time, the `gitHead` and the tarball's figures.

## What a consumer gets

`npm install provident-electron@0.7.0` — the union: the `0.6.0` MCP stream hints and adjacent batch, **plus** the
Astral–Firmament parity set — the census and the eleventh `MainHalfCtx` door; the content store, its provider and the sanitized
projection; the scoped suite credential and the `pushGraph` ingestion; guests, viewers and claims; signed bundles; the bridge
port; exposure filtering, the admin registry on IPC, and the public host with the TLS exception in code. The types a module
authors against are in `provident-electron/types`; the rules are in `docs/guides/astral-parity.md`.

**The adoption line**: a consumer on `^0.6.0` moves to `^0.7.0` when it wants the parity set; nothing it had stops working,
because the release is additive over `0.6.0` (`AC-10`).

## What the publication does NOT claim

- **`AC-09`'s `GET /<slug>`** is the operator's accepted break (`D-632`) — **wider than the FR's listener-only exception** — and
  it must be carried to Suite-Design's parity matrix or the two corpora disagree.
- **`AC-06`'s mTLS dial and keepalive timers** are the host's: the port, the state machine, the backoff decision and the
  vault-only config are here, and the socket is not, by design.
- **`M-7`** (the in-bar branding row) is the suite's one red at this commit and it is intermittent at different arms; the
  record below states it rather than calling the leg green.

## The four legs at the published commit

| Leg | Reading |
|---|---|
| `npm run build` | OK — five artifacts |
| `npm run typecheck` | clean |
| `npm run typecheck:tests` | clean |
| suite | **3,730 passed / 2 skipped of 3,732 over 277 files — ZERO failures** |

**A READING I THREW AWAY, AND WHY.** The first suite run on the published commit was taken in the main checkout *straight after
`node scripts/release-foundation.mjs`*, which leaves `dist/` as the FOUNDATION artifact set — no `demo.json`, no demo module. Six
rows reddened (`AL-1`, `AL-3`, `AL-5`, `AL-12`, `AL-19`, `LP-1`), every one of them an app-layout row that needs the demo shell,
and every one green again after `npm run build`. That run is not this record's reading: the corpus's own note says `dist/` must
be rebuilt before a local suite, and reporting the reds would have named a regression that does not exist. The reading above is
the one taken after the build, on the published commit, and `M-7` — the intermittent branding row — was green in it.

The two typecheck legs were taken at `d48ada55` on the same code; the published commit differs from it only in `strata/` prose.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"strata/records/082-070-publication.md","d":"D-646","why":"D-646: this publication record"},
{"path":"strata/decisions.md","d":"D-646","why":"D-646: the publication ruling"},
{"path":"strata/.strata/units/astral-parity.json","d":"D-646","why":"D-646: the unit reads done"}
]}
```
