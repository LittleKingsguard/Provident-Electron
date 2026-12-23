# `provident-electron@0.5.0` is published — the authenticated service handle

**Status:** **PUBLISHED AND PUSHED** · **Date:** 2026-12-23 (UTC) · **Source:** the operator's *"provident-electron@0.5.0 is
now visible on the npm registry (HTTP 200)"* with the instruction to read the registry, write this record, update the
pointers and tag `v0.5.0`.

## The registry reading

| Reading | Value |
|---|---|
| `dist-tags.latest` | **`0.5.0`** |
| publish time | `2026-12-23T07:49:19.245Z` |
| tarball | `provident-electron-0.5.0.tgz` → **HTTP 200** (fetched with `npm pack`) |
| files / size | **25** / **1,765,278 packed / 7,917,690 unpacked** |
| shasum | `e9656c5e1b2af29e0a6edf90683bdd06a99c2827` |
| integrity | `sha512-SYAMoYRPLz/jko+C0NiJ0WwqYPo0F8UCZW0ERvQUdNgT429oN/6zIR5KF6/+DEhZj8RjX87xJYgz5stgpEUrDw==` |
| `gitHead` | `eefa88e4cfa863238cbffcda7b08f8cf0750fea8` (`CH-354`) |

The registry and the prepared release check agree **byte for byte**: 25 files / 1,765,278 packed / 7,917,690 unpacked, the
reading `strata/records/foundation-050-prepublish.md` recorded on the finished tree. The `gitHead` is `CH-354`, the commit
that carries the measured package.

## The tarball's contents

`package.json` states `0.5.0`. **25 files** — no new package file over `0.4.3`; the main bundle carries the capability
runtime/signer/control code, the renderer carries the panel section, and the published types remain **5 declaration files /
37 names** (`CapabilityPolicyRequest` among them). The sample module, the source/test/design-scope/record trees and the
release legs are absent (tests are not packed); the four operator guides are packed, `services.md` with the new §8.

## The tag

**`v0.5.0`** is annotated at the published commit **`eefa88e4`** and pushed. Every earlier release stays installable.

## What it carries

- **The host-capability contract** (`D-26`/`D-27`): `auth:'host-capability'`, the closed
  `capability: { audience, scope, keyIdRef }` request, the service-level operator snapshot with the host-computed digest and
  the 64-name allowlist, and the published `CapabilityPolicyRequest` (37 names).
- **The per-call identity**: the Ed25519 capability signed from the live invocation handle
  (`Authorization`/`X-Provident-Module`/`X-Provident-Correlation`), the additive `handler(args, invocation)`, the no-handle
  refusal and the 401 answer.
- **The service-scoped runtime**: one process, one control connection and one key ring per service, reference-counted across
  modules; the fd3/fd4 control channel and external mutually authenticated loopback socket; rotation/retirement and retained
  revocation, including session-wide revocation at sign-out.
- **Caller threading and the panel**: MCP agent/operator/guest authority, the live window `sessionId`, the menu/keyboard and
  `ctx.call` paths, the isolated panel's policy approval and control-key provisioning (no MCP tool).
- **The rows and pages**: `CAP-1`..`CAP-5`, `CS-1`..`CS-15`, `CG-1`..`CG-5`, `I-19`, `CC-1`, `A2-7`, the shared vector byte for
  byte; `docs/guides/services.md` §8 and `docs/guides/modules.md` §5.

## Owed

- The consumer's `^0.5.0` pin at adoption; the Emerald side verifies the same shared vector and the bridge's own 13-step
  validation. The consumer adoptions (Astrographer's gnosis lifecycle, Emerald's capability) remain theirs.
- `SIGTERM`/`SIGINT` handlers remain out by `D-605`.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"README.md","d":"D-620","why":"D-620: 0.5.0 is the current release, with its reading"},
{"path":"strata/records/foundation-release.md","d":"D-620","why":"D-620: the superseded pointer names 0.5.0"},
{"path":"strata/records/foundation-050-prepublish.md","d":"D-620","why":"D-620: the prepublish record moves to published"},
{"path":"strata/records/foundation-050-publication.md","d":"D-620","why":"D-620: this record"},
{"path":"strata/decisions.md","d":"D-620","why":"D-620: the publication row"}
]}
```
