# `provident-electron@0.2.0` is published: the registry reading, the tarball check and the auth channel

**Status:** **PUBLISHED AND PUSHED** · **Date:** 2026-12-17 · **Source:** the operator's *"Published."*

## The registry reading

| Reading | Value |
|---|---|
| `dist-tags.latest` | **`0.2.0`** |
| publish time | `2026-12-17T23:09:08.118Z` |
| tarball | `provident-electron-0.2.0.tgz` → **HTTP 200** (fetched with `npm pack`) |
| files / size | **21** / **1,659,086 bytes packed / 7,553,973 unpacked** |
| shasum | `6ac0f89ec99ffa09cd91755e01ad8626db226663` |
| `gitHead` | `6af5c5a95da61dcd968c3cd7ecd26610c5433d0f` |

The reading matches the prepared release check exactly (21 files, the same packed/unpacked sizes), so the published bytes are
the prepared tree — not an earlier commit.

## The tarball's contents

The extracted package carries the auth channel in its published form:

- `dist/types/auth.d.ts` is present (the 21st file the release check named), alongside the four declarations that preceded it;
- `dist/main/main.mjs` carries the door refusals — `auth-forbidden` appears three times;
- `package.json` states `0.2.0`; the sample (`dist/modules/demo.json`) and `src/`, `tests/`, `docs/` are absent.

The tarball's `README.md` is the prepublish text (0.1.12 current, 0.2.0 prepared). This record's README update post-dates the
publish — the usual one-file delta, recorded here rather than corrected in the registry.

## The tag and the push

- **`v0.2.0`** is an annotated tag at the published commit **`6af5c5a9`** (the `gitHead` the registry reports).
- `origin/main` is `6af5c5a9` at the publish; this record's commit follows it, as the 0.1.x publication records did.
- The README now reads **`0.2.0` current** and names the auth compatibility exception (`FR-24`): the window session keeps its
  open-mode grant, the tokenless MCP HTTP connection is `guest`, and retaining the 0.1.11 HTTP authority needs a seeded token
  at profile creation plus `Authorization: Bearer`.

## The downstream line

`0.2.0` is the version `Provident-Demo` adopts under its Unit 0/Unit a scope; the three HTTP battery reds and the `verify:paths`
range move are the consumer's acts, not this repository's. The deferred units (b/c/d) still wait on their stated conditions.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"README.md","d":"D-583","why":"D-583: 0.2.0 is the current release, with the auth compatibility exception stated"},
{"path":"strata/records/foundation-020-publication.md","d":"D-583","why":"D-583: this record"},
{"path":"strata/records/foundation-release.md","d":"D-583","why":"D-583: the superseded pointer names 0.2.0"},
{"path":"strata/decisions.md","d":"D-583","why":"D-583: the publication row"}
]}
```
