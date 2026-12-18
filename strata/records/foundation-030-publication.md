# `provident-electron@0.3.0` is published — the operator boundary, with the page and the descriptor

**Status:** **PUBLISHED AND PUSHED** · **Date:** 2026-12-18 · **Source:** the operator's *"Published, awaiting validation"*.

## The registry reading

| Reading | Value |
|---|---|
| `dist-tags.latest` | **`0.3.0`** |
| publish time | `2026-12-18T16:24:45.479Z` |
| tarball | `provident-electron-0.3.0.tgz` → **HTTP 200** (fetched with `npm pack`) |
| files / size | **24** / **1,727,744 packed / 7,756,410 unpacked** |
| shasum | `9ec3238b8b4cc7d954b7317bacba62107581c531` |
| `gitHead` | `b3dd10a4723062f073ca4644ed187a74751c5908` (`CH-325`) |

The publish's log records `PUT 202` and the "may take a few minutes" notice; the registry answered absent at `16:22Z` and
present at `16:24:45Z` — the validation window, not a failure. The local pack's shasum, the publish log's and the registry's
all agree (`9ec3238b…`).

## The tarball's contents

`package.json` states `0.3.0`; **24 files** — the 21 of `0.2.2` plus `docs/guides/{modules,auth,forking}.md`. The extracted
main bundle carries `allowGuest` (32 occurrences); the renderer bundle carries the per-page display and the descriptor code.
The sample and the source/test/design-scope trees are absent.

## The tag

**`v0.3.0`** is annotated at the published commit **`b3dd10a4`**; this record's commit follows it. `0.2.2` and every `0.1.x`
stay installable.

## What it carries

- **D-86** — the security record's `allowGuest` tier: a credential-less request on a token-configured profile is `guest`;
  a presented unknown credential stays 401 (P10); the shared token stays the operator.
- **D-65** — the operator guides ship in the tarball; the design scopes stay source-only.
- **D-81** — the layout drive writes `display` per page, `block` iff any row targeting it is active.
- **FR-23 §1** — the `stage-rendered` descriptor is owned by the authoring module and carries the applied revision.

## Validation

The foundation's four legs, the battery and the release check are green on the committed tree
(`foundation-030-prepublish.md`). The downstream's A–D rows are the post-install validation: it installs `0.3.0`, settles
the stage on `nodeId === pageId && revision === answer.revision`, and deletes the 150 ms timer and `settlePageFocus` in the
commit that carries its green rows.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"README.md","d":"D-593","why":"D-593: 0.3.0 is the current release, with its four items named"},
{"path":"strata/records/foundation-release.md","d":"D-593","why":"D-593: the superseded pointer names 0.3.0"},
{"path":"strata/records/foundation-030-publication.md","d":"D-593","why":"D-593: this record"},
{"path":"strata/decisions.md","d":"D-593","why":"D-593: the publication row"}
]}
```
