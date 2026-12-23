# `provident-electron@0.5.1` is published — the host-capability bridge contract

**Status:** **PUBLISHED AND PUSHED** · **Date:** 2026-12-23 (UTC) · **Source:** the operator's *"provident-electron@0.5.1
is now visible on the npm registry (HTTP 200)"* with the instruction to read the registry, write this record, update the
pointers and tag `v0.5.1`.

## The registry reading

| Reading | Value |
|---|---|
| `dist-tags.latest` | **`0.5.1`** |
| publish time | `2026-12-23T20:59:55.105Z` |
| tarball | `provident-electron-0.5.1.tgz` → **HTTP 200** (fetched with `npm pack`) |
| files / size | **26** / **1,774,785 packed / 7,940,885 unpacked** |
| shasum | `99b8feb4e2517292caa885fe58f509a3e7dac093` |
| integrity | `sha512-dWCOSX9gb1vLKEcdk7GRShQjngyp6/9lz4Syg/Y0XZBNXCdf/tRbZytuZi9qmxTTUMcN90SCLh9GPnMvpbaFFQ==` |
| `gitHead` | `0cb1bbf0aca2da2729eba5c08719006174e7a5b0` (`CH-356`) |

The registry and the prepared release check agree **byte for byte**: 26 files / 1,774,785 packed / 7,940,885 unpacked, the
reading `strata/records/foundation-051-prepublish.md` recorded on the finished tree. The `gitHead` is `CH-356`, the commit
that carries the measured package.

## The tarball's contents

`package.json` states `0.5.1`. **26 files** — one more than `0.5.0`: `docs/guides/capability-bridge.md`. The main/renderer
bundles are unchanged in this release; the published types remain **5 declaration files / 37 names**. The sample, source,
tests, scripts, corpus, design scopes and archive remain absent; the five operator guides are packed.

## The tag

**`v0.5.1`** is annotated at the published commit **`0cb1bbf0`** and pushed. Every earlier release stays installable.

## What it carries

- **FR-30's published bridge contract** (`D-621`): canonical JSON and unpadded base64url; the exact Ed25519 signing
  input/token; the closed header and claim set with the TTL/skew/size bounds; the strict 12-step verifier order; the worked
  `CAP-1` vector with its public key and policy digest; the fd3/fd4 and external control-frame grammar and failure
  vocabulary; key distribution/rotation/revocation; the closed refusal set; and the script-vs-module / `mode:'remote'`
  answers.
- **The key model** the guide states: a spawned bridge is authenticated by its OS-private fd3/fd4 pipe and receives the
  capability-ring keys in `provisionKey`; an external bridge verifies `controlAuth` against operator-provisioned control
  public keys, while the host verifies the bridge's hello identity.
- **No wire byte, default or API change.** `0.5.1` is a documentation patch over the published `0.5.0` runtime.

## Owed

- The consumer's `unit-service-bridge-capability` rows (`SB-U-*`, `SB-A-*`, `SB-L-*`) can now be written from the installed
  guide; its `BLOCKED-ON-UPSTREAM (FR-30)` status is theirs to move.
- The consumer's `^0.5.1` pin at adoption; the Emerald/Astrographer adoptions remain theirs.
- `SIGTERM`/`SIGINT` handlers remain out by `D-605`.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"README.md","d":"D-622","why":"D-622: 0.5.1 is the current release, with its reading"},
{"path":"strata/records/foundation-release.md","d":"D-622","why":"D-622: the superseded pointer names 0.5.1"},
{"path":"strata/records/foundation-051-prepublish.md","d":"D-622","why":"D-622: the prepublish record moves to published"},
{"path":"strata/records/foundation-051-publication.md","d":"D-622","why":"D-622: this record"},
{"path":"strata/decisions.md","d":"D-622","why":"D-622: the publication row"}
]}
```
