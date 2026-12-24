# `0.7.0` prepublish — the union, its artifact set, and the one act that is not mine

**Status:** PREPARED — NOT PUBLISHED · **Date:** 2026-12-24 · **Source:** `D-631`…`D-644`, the operator's *"Full 0.7.0 in one
unit"*, and the two answers that closed AC-07.

## What 0.7.0 carries

The **union**: every `0.6.0` feature unchanged (MCP stream hints — `provident.stream` and `GET /mcp/stream` — capability-ring
rotation, `service-status`, the trusted invocation-context fields, the authored event view and `render-refused`) **plus** the
Astral–Firmament parity set, landed stage by stage:

| Stage | What it is | Record |
|---|---|---|
| A | the shared census: canonical records, ports, cookie descriptors, eleven bounds groups, 30 fault points, 82 refusal names, the eleven-key `MainHalfCtx` and its content door | `070` |
| B | the binary content store (digest/CAS, jail, atomic writes, journal, reconstruction, quarantine), the door, the provider and the sanitized public projection | `071`, `072` |
| C | the scoped suite credential and the non-public `pushGraph` ingestion with its four revision answers | `073`, `074` |
| D | guests, public viewers, the OIDC claim validator, the single-use authorization state and the cookies | `075` |
| E | signed bundles against a public-key-only trust store, the assembly identity and quarantine | `076` |
| F | the host bridge's port: a closed state machine, an injected transport, the reconnect decision, no phase-1 cache | `077` |
| G | exposure metadata and the published-set filter, the admin registry on **IPC**, the public host naming and the TLS exception in code | `078`, `079`, `080` |

`strata/records/079-070-parity-status.md` carries the per-criterion reading of AC-01…AC-10; AC-07 was the last to close
(`D-644`).

## The artifact set (the release check's own figures)

`node scripts/release-foundation.mjs` — **GREEN**:

- tarball **`provident-electron-0.7.0.tgz` — 30 files, 1,843,818 bytes packed / 8,207,885 unpacked**;
- **29/29 required artifacts present**, including the three new declarations (`astral-contracts.d.ts`, `refusal.d.ts`) and
  `docs/guides/astral-parity.md`;
- the sample is absent, and no source, test, script, corpus, design-scope or archive path is packed;
- files whitelist `["dist", "docs/guides", "README.md", "LICENSE"]`; `prepack` rebuilds the foundation.

The check now requires the two new declarations and the parity guide **because a consumer reads them**: a release that shipped
`module-manifest.d.ts` without the census beside it would publish 77 names whose sources are missing.

## The four legs

| Leg | Reading |
|---|---|
| `npm run build` | OK — five artifacts (`main`, `preload`, `standalone`, `battery-host`, `renderer`) |
| `npm run typecheck` | clean |
| `npm run typecheck:tests` | clean |
| `npx vitest run --testTimeout=30000` | **3,729 passed / 2 skipped of 3,732 over 277 files**, ONE red: `M-7` |

**`M-7` IS THE ONE RED AND IT IS THE HOST'S, SAID WHOLE.** The in-bar branding row reds intermittently on this tree — three
readings in a row failed at DIFFERENT arms (the name once, the module's style node once) and one passed — and it reds identically
in a full-suite run of the parent commit beside another load-sensitive row. The name/icon and style arms are TWO deliveries, and
the row breaks its poll on the name; under several Electron boots on one machine the later delivery can miss the instant the
assertion reads. It is **not** marked, skipped or re-bounded here: the fix belongs to the row's own poll (it should wait on the
style node it asserts) and to the unit that owns it, and this record says so rather than calling the leg green.

## The act that is not mine

`npm publish --access public` is the operator's, with their OTP. The version, the record, the artifact set and the four legs
are prepared; **nothing is published**, and `0.7.0` is not on the registry until that code is entered.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"package.json","d":"D-645","why":"D-645: the version, 0.6.0 -> 0.7.0"},
{"path":"demo/pane-drag-demo/demo.mjs","d":"D-118","why":"D-118: regenerated — the manifest is one of the bundle’s provenance inputs, and the version moved it"},
{"path":"scripts/release-foundation.mjs","d":"D-645","why":"D-645: the two new declarations and the parity guide are required artifacts"},
{"path":"strata/decisions.md","d":"D-645","why":"D-645: this prepublish ruling"},
{"path":"strata/records/081-070-prepublish.md","d":"D-645","why":"D-645: this record"},
{"path":"strata/.strata/units/astral-parity.json","d":"D-645","why":"D-645: the unit’s artifacts gain the release prep"}
]}
```
