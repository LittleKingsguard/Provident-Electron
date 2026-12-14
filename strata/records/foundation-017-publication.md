# `provident-electron@0.1.7` is published (stdin half); the readiness half ships as `0.1.8`

**Status:** **0.1.7 PUBLISHED AND PUSHED** · **0.1.8 PREPARED (not published)** · **Date:** 2026-12-14 ·
**Source:** the operator's publish, confirmed from the registry, and the tag correction that followed.

## The registry reading

| Reading | Value |
|---|---|
| `dist-tags.latest` | **`0.1.7`** |
| publish time | `2026-12-14T18:03:31.569Z` |
| tarball | `…/provident-electron-0.1.7.tgz` → **HTTP 200** |
| files / unpacked | **20** / **7,425,455 bytes** |
| shasum | `214c6d845fe370d7447393894d1384a01607ca4a` |

## What 0.1.7 actually carries — and the tag correction

The published tarball is the **stdin-only** D-42 fix (`D-551`): its `dist/bin/preflight.mjs` pipes stdin (two
`['pipe','pipe','pipe']` sites) and does **not** contain the renderer-ready fallback. Its unpacked size (7,425,455) matches the
release check at commit `0f626ba`, not the later readiness tree (`cf3a2b5`, 7,426,619).

The tag was first created at `cf3a2b5` by mistake. The registry artifact proved which tree was published, so `v0.1.7` was
deleted and recreated at **`0f626ba`** (the stdin fix). No published version was republished or moved.

## Corrigendum to `D-552`

`D-552`'s record labels the readiness work (`[provident-main] renderer ready` fallback + `--ready=<regex>`) as `0.1.7`. The
0.1.7 publish happened **before** that commit, so the readiness work is **`0.1.8`**, prepared in this tree. No other row is
affected.

## 0.1.8 (prepared)

The readiness markers and the version bump are in the tree:

```
provident-electron@0.1.8 — foundation release check
  ✓ tarball: provident-electron-0.1.8.tgz — 20 file(s), 1,629,922 bytes packed / 7,426,702 unpacked
  ✓ required artifacts: 20/20 present
FOUNDATION RELEASE CHECK: GREEN
```

Legs: `npm test` **3,526 passed / 2 skipped of 3,528** on the last idle-host run; `typecheck` / `typecheck:tests` / `build`
clean; the preflight unit file **14/14**; `battery` 185/0. (A post-bump suite run under an unrelated process holding the host
at ~81% CPU timed out on the 5 s `theme-control` rows; that file passes alone, and the rows this change touches are green.)

It needs no code change beyond what is committed — publishing it from the tagged prepublish tree is the remaining step.

## The consumer

Its `runtime/` still predates 0.1.3. Two lawful paths: **recompose `runtime/` from the published 0.1.7** (the census line is
then present, and 0.1.7's preflight passes the full gate), or **wait for 0.1.8**, whose renderer-ready fallback passes
without a redeploy. The consumer's D-42 status states both.

## Traceability

The 0.1.7 tarball's `README.md` is the prepublish text; this record's README update (0.1.7 line + 0.1.8 prepared) post-dates
it. That one-file delta is by construction.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"package.json","d":"D-554","why":"D-554: 0.1.8 (prepared; the published 0.1.7 is immutable)"},
{"path":"demo/pane-drag-demo/demo.mjs","d":"D-554","why":"D-554: rebuilt (D-118) because the version is a demo input"},
{"path":"tests/unit/preflight.test.ts","d":"D-554","why":"D-554: D42-2's timeout floor is 1,500 ms so the stderr probe is present under load"},
{"path":"README.md","d":"D-554","why":"D-554: 0.1.7 is the published release; the tree carries 0.1.8 prepared"},
{"path":"strata/records/foundation-017-publication.md","d":"D-554","why":"D-554: this record"}
]}
```
