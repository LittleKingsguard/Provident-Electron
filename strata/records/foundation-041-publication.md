# `provident-electron@0.4.1` is published — the service policy's operator settings and the Windows identity

**Status:** **PUBLISHED AND PUSHED** · **Date:** 2026-12-21 (UTC) · **Source:** the operator's *"0.4.1 is published. prepare for
0.4.2"*.

## The registry reading

| Reading | Value |
|---|---|
| `dist-tags.latest` | **`0.4.1`** |
| publish time | `2026-12-21T16:50:52.971Z` |
| tarball | `provident-electron-0.4.1.tgz` → **HTTP 200** (fetched with `npm pack`) |
| files / size | **25** / **1,743,014 packed / 7,818,139 unpacked** |
| shasum | `e0111530024346ac9cb367c96d7b2b23a91d4a44` |
| integrity | `sha512-jiVQPVppzuC5momVyeSOzmmOt81QSBsW6mNVzn41LRxXpQWkbBslVcuvs6SEvlOddECdXLfupFs4oUQkQWJnhw==` |
| `gitHead` | `dc9c0813f73d93aa2de8a57f3900611e8dcc8b0f` (`CH-334`) |

The registry and the prepared release check agree **byte for byte**: the tarball the registry serves is 1,743,014 bytes
packed / 7,818,139 unpacked over 25 files — the exact reading `strata/records/foundation-041-prepublish.md` recorded on the
finished tree. The `gitHead` is the forking-guide commit (`CH-334`), which carries the measured package.

## The tarball's contents

`package.json` states `0.4.1`. **25 files** — no new file over `0.4.0`; `docs/guides/services.md` carries the operator
settings and policy routes, and `docs/guides/forking.md` carries §1.4 (the Linux/macOS identity is packaging metadata). The
extracted main bundle carries `servicePolicyAction`/`writeServiceConfig`/`refreshServicePolicy` and both
`setAppUserModelId` calls; the preload carries `services.policy`; the published types still read **5 files / 36 names**. The
sample module and the source/test/design-scope/record trees are absent.

## The tag

**`v0.4.1`** is annotated at the published commit **`dc9c0813`** and pushed. Every earlier release stays installable; the
docs-only commits after it (the web-host note, the FR-27/28 review and rulings) are on `main` but were never in the package.

## What it carries

- **The policy act**: `enable|disable|approve` over `provident-services.json` (atomic 0600); approve writes the
  effective-config digest and a display snapshot.
- **The admin-gated routes**: `services.status` and `services.policy`, gated by the main session; the live reload
  (`refreshServicePolicy`/`supervisor.reload`) without reactivating the module.
- **The isolated panel**: the Services section of the Auth settings panel — state, command/checks, current and approved
  digests, the approved snapshot, and Refresh/Enable/Approve/Disable.
- **The live quit row** (`SL-15`) and the Windows application user model id (`capabilities.app.appUserModelId`, `D-602`).

## Owed

- FR-27 and FR-28 (reviewed in `strata/records/fr-27-28-review.md`, ruled in `D-605`): the `capture` credential, the
  stdio/fatal quit inverse and the layout-paint receipt — the `0.4.2` unit.
- The consumer's `astrographer-gnosis` lifecycle and dev-bridge retirement; a protocol/mTLS adapter remains out of scope.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"README.md","d":"D-606","why":"D-606: 0.4.1 is the current release, with its reading"},
{"path":"strata/records/foundation-release.md","d":"D-606","why":"D-606: the superseded pointer names 0.4.1"},
{"path":"strata/records/foundation-041-publication.md","d":"D-606","why":"D-606: this record"},
{"path":"strata/decisions.md","d":"D-606","why":"D-606: the publication row"}
]}
```
