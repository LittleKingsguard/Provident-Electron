# `provident-electron@0.4.2` is published — the capture credential, the unhooked exit's inverse and the paint receipt

**Status:** **PUBLISHED AND PUSHED** · **Date:** 2026-12-22 (UTC) · **Source:** the operator's *"check 0.4.2 publish"*.

## The registry reading

| Reading | Value |
|---|---|
| `dist-tags.latest` | **`0.4.2`** |
| publish time | `2026-12-22T04:45:00.203Z` |
| tarball | `provident-electron-0.4.2.tgz` → **HTTP 200** (fetched with `npm pack`) |
| files / size | **25** / **1,745,353 packed / 7,827,118 unpacked** |
| shasum | `636587da6bc5974d101a0deed5c69b6355db8179` |
| integrity | `sha512-3uw6sRzWln8AxPZsnFo8eeJVkdKEH2XV5zN1bmqsXxNfQjphdVSWsMk6BdZi1HhZLB+3yX+73+tAmM76B1vmww==` |
| `gitHead` | `f2debc7b9e42dc086ff1972df36438b2d7750f1c` (`CH-339`) |

The registry and the prepared release check agree **byte for byte**: 25 files / 1,745,353 packed / 7,827,118 unpacked, the
reading `strata/records/foundation-042-prepublish.md` recorded on the finished tree. The `gitHead` is `CH-339`, the commit
that carries the measured package.

## The tarball's contents

`package.json` states `0.4.2`. **25 files** — no new package file over `0.4.1`: the four guides (with `docs/guides/services.md`
carrying `capture`'s grammar, precedence and the quit inverse), the same **5 declaration files / 36 published names**, and
`dist/modules` holding the three foundation modules. The extracted main bundle carries `createStopThenExit`, the capture
observer's `service-auth-unavailable` arm and the capture reset; the renderer carries `data-tile-layout`. The sample module,
the source/test/design-scope/record trees are absent.

## The tag

**`v0.4.2`** is annotated at the published commit **`f2debc7b`** and pushed. Every earlier release stays installable.

## What it carries

- **`services[].capture`** (`D-605`, FR-27 §1): the service's own stdout credential, independent of readiness, field-wise
  overridable, the operator's vault `auth` winning, the digest over the credential source in force, a not-yet-captured
  request `service-auth-unavailable`, the token reset per start and absent from every event/state/status/log.
- **The unhooked exit's inverse** (FR-27 §2): `createStopThenExit` wired into the stdio `end`/`error` arms and the fatal
  catch; `SQ-1` proves a spawned service is gone after the client closes.
- **The layout-paint receipt** (FR-28): `data-tile-layout="<n>"` on `app-surface`, one turn per admitted layout drive, read
  through the existing rendered markup (`LP-1`/`LP-2`).

The full implementation and tests are `strata/records/fr-27-28-042-patch.md` (`D-607`).

## Owed

- The consumer's `astrographer-gnosis` adoption, the dev-bridge retirement and the consumer's own row re-grain.
- `SIGTERM`/`SIGINT` handlers remain out (`D-605`): a kill the process cannot catch stays the child's watch.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"README.md","d":"D-608","why":"D-608: 0.4.2 is the current release, with its reading"},
{"path":"strata/records/foundation-release.md","d":"D-608","why":"D-608: the superseded pointer names 0.4.2"},
{"path":"strata/records/foundation-042-publication.md","d":"D-608","why":"D-608: this record"},
{"path":"strata/decisions.md","d":"D-608","why":"D-608: the publication row"}
]}
```
