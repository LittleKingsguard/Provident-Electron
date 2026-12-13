# FR-20 P1 — the composed runtime tree, `assembly.json` and the boot's census line

**Status:** LANDED (tree at `0.1.3`, prepared not published) · **Date:** 2026-12-13 · **Package:** `provident-electron@0.1.3` ·
**Source:** the user's *"Continue"* after FR-20 §1a closed, and the selection *"P1 — composed runtime tree"*.

## What P1 asked

The foundation's own layout becomes `dist/` copied verbatim into `runtime/`, with a machine-readable assembly and a boot
line a deployment can diff:
`[provident-census] root=… dir=… descriptor=… modules=n digest=…`. The request also names the depth hazard: a wrong
`new URL('../../', import.meta.url)` silently falls back to `dist/modules`, one stderr line and no test.

## What landed

| Piece | Where |
|---|---|
| `composeRuntime({root, dist, out, foundation})` + CLI | `scripts/compose-runtime.mjs` |
| `runtime/assembly.json` — `{schema: "assembly/1", distDigest, modulesDigest, modules: {name: "version:sha8"}}` | written by the compose step |
| `clean` removes `dist/` **and** `runtime/`; `build` ends with the compose step | `package.json` |
| `runtime/` ignored | `.gitignore` |
| `appRootOf`, `moduleCensusDigest`, `moduleCensusModules`, `artifactSha8` | `src/shared/module-census.ts` |
| the one-line census reading (stderr) + the root assertion | `src/main/main.ts` |
| the boot↔assembly diff as three `[EXT]` rows | `scripts/electron-divergence.mjs` |
| the script↔graph digest parity, the depth for BOTH layouts, the compose/verdict | `tests/unit/compose-runtime.test.ts` (`CR-1`..`CR-4`) |

**The digest is defined once per side and pinned equal.** The boot computes `sorted name \0 sha256(source) \n` over the
artifacts it reads; the compose script computes the same over the artifacts it copied. A script cannot import the bundled TS
module, so `CR-2` asserts the two answer the same value on the same set (order-independent), and the divergence leg asserts
the BOOT's line equals the written `modulesDigest` and module count.

**The line is stderr, deliberately.** stdout is the stdio MCP transport's JSON-RPC channel; a diagnostic line there would
corrupt the wire. The request's shape is kept name-for-name.

**The depth is named, not silent.** `appRootOf` normalizes the directory URL (`fileURLToPath` keeps a trailing separator) and
the boot prints `root-refused=…` when that root carries no `package.json`; `CR-1` pins `dist/main/main.mjs` and
`runtime/main/main.mjs` to the same root.

**The verdict is measured.** The copied module set must equal `dist/modules`; `PROVIDENT_BUILD=foundation` additionally
requires `menus`, `tiles`, `workspace` and refuses `demo`. `CR-4` drives both refusals and the lawful normal build.

## Measured

```
[compose-runtime] runtime — 16 file(s), modules demo, menus, tiles, workspace
[compose-runtime] digest=11f54432… dist=03accfc0…
[provident-census] root=… dir=…/dist/modules descriptor=dist/modules modules=4 digest=11f54432…
  ✓ P1 — the electron boot printed the census line
  ✓ P1 — the boot census digest equals runtime/assembly.json (boot=11f54432ea08 assembly=11f54432ea08)
  ✓ P1 — the boot module count equals the assembly's module map (boot=4 assembly=4)
EXT RESULT: 7 extension checks, 0 extension failures
R13 RESULT: 9 checks, 0 failures
```

**The full gates (this tree, `0.1.3`).** `npm test` **3,504 passed / 2 skipped of 3,506**; `typecheck` and
`typecheck:tests` clean; `build` clean (the compose line above is its last output); `node scripts/release-foundation.mjs`
GREEN — **17 files, 1,618,540 packed / 7,391,680 unpacked**; `battery` **184/0**; `panes` **7/7**; `divergence` **9/0** with
**EXT 7/0**.

## The open contract question (owner's, recorded not guessed)

The published package keeps `main: dist/main/main.mjs` and `files: ["dist", "README.md", "LICENSE"]`. Moving `main` to
`runtime/main/main.mjs` would require the tarball to ship `runtime/` (duplicating `dist/`), and a committed root
`app.modules.json` naming `runtime/modules` would break a `dist/` boot in a tree that has not composed — including the
published package. So the composition is the **deployment layout**: the foundation builds it, the divergence leg diffs it,
and a downstream composes it after taking `dist/`. Whether the package's own `main`/`files` move into `runtime/` is a release
contract decision, not a P1 code decision.

## Not done here

FR-20 **P2** (preflight + reset, red-first) and **P3** (one battery skeleton: `{transport, dom, guard}` declaration, a
missing capability fails rather than skips) remain open. The registry's `0.1.2` predates this pass; the tree is now
`0.1.3` and **not published** — npm refuses a republish, so the next release MUST be `0.1.3` (the release check already
prints it). `0.1.1` and `0.1.2` remain installable.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"package.json","d":"D-538","why":"D-538: clean removes runtime/ and build ends with the compose step; main/files unchanged"},
{"path":".gitignore","d":"D-538","why":"D-538: runtime/ is build output"},
{"path":"src/main/main.ts","d":"D-538","why":"D-538: appRootOf, the root assertion and the one-line [provident-census] reading on stderr"},
{"path":"src/shared/module-census.ts","d":"D-538","why":"D-538: the depth helper, the artifact digest and the version:sha8 map"},
{"path":"scripts/compose-runtime.mjs","d":"D-538","why":"D-538: the composed runtime tree, assembly.json, the verdict and the CLI"},
{"path":"scripts/electron-divergence.mjs","d":"D-538","why":"D-538: three [EXT] rows diff the boot census line against runtime/assembly.json"},
{"path":"tests/unit/compose-runtime.test.ts","d":"D-538","why":"D-538: CR-1..CR-4 pin the depth, the digest parity and the compose verdict"},
{"path":"README.md","d":"D-538","why":"D-538: the build/compose step, the census line and the open main/runtime question"},
{"path":"demo/pane-drag-demo/demo.mjs","d":"D-538","why":"D-538: rebuilt (D-118) because the clean/build script change is a demo bundle input"},
{"path":"strata/marks.json","d":"D-538","why":"D-538: regenerated by `strata-marks index` after the four gating CR rows"},
{"path":"strata/records/fr20-p1-composed-runtime.md","d":"D-538","why":"D-538: this record"}
]}
```
