# D-39 — the packaged preflight scans the ENTRY GRAPH, not every file in the deployment

**Status:** LANDED (tree at `0.1.4`, prepared not published) · **Date:** 2026-12-14 ·
**Source:** the consumer's D-39 (handed over in full), and the user's *"Here's the D-39 residual in full …"*.

## The defect

`preflight`'s static half enumerated **every** `.js` file in the deployment and resolved each file's specifiers. The unit of
the scan was the FILE; the unit of a Node boot is the REACHABLE module. On a materialized deployment (Q3=B: `runtime/`
carrying its own `node_modules/`) that is a false positive by construction:

| specifier | file | why it is not a defect |
|---|---|---|
| `@cfworker/json-schema` | `@modelcontextprotocol/sdk/dist/*/validation/cfworker-provider.js` | a Cloudflare-Workers-only provider; nothing else in the SDK imports it |
| `re2` | `ajv/dist/runtime/re2.js` | a top-level `require('re2')` whose guard lives at its **importer** (ajv falls back to native `RegExp`) |

A gate that is red on a clean deployment teaches exclusions, and the next real miss (the `provident-storeroom` class) walks
through. Both specifiers were verified absent from the app's boot and batteries.

## The fix — (a) entry-graph scope + (b) optional-peer awareness, as recommended

- **(a) Entry-graph scope.** The walk starts at the app's own load surfaces — `main/main.mjs`, `main/preload.cjs`,
  `renderer/renderer.js` — follows **only relative imports inside the deployment**, and **never descends into
  `node_modules/`**. For an ESM file the edges are static `import`/`export … from`, side-effect imports and dynamic
  `import()`; a bundled CJS body's `require(...)` is not an edge of the ESM entry (esbuild already inlined or guarded it) and
  is scanned only for a `.cjs` file. The two D-39 files are unreachable by construction, so the fix needs no allow-list.
- **The second net: declared dependencies.** Every key in the app's `package.json` `dependencies` must resolve from the
  deployment (`main/main.mjs`), so the storeroom class fails by name even if the entry's import were optional.
- **The materialized-anchor rule.** When the deployment carries its own `node_modules/`, a specifier that only resolves by
  walking UP to the app root is a **miss** — the shipped tree is what boots. Without `deployment/node_modules`, the app
  root's install is the lawful anchor (the foundation's own dev shape).
- **(b) Optional-peer awareness.** A specifier the APP's own manifest marks `optionalDependencies` or
  `peerDependenciesMeta.optional` is skipped **and named** (`<spec> (optional, app manifest)`) beside `electron`/`esbuild`.
  A per-file scanner cannot see a guard in another file; this is the cheap half of the request, kept for the app's own
  optional imports.
- **The boot half is unchanged** — `preflightBoot`, the fresh scratch profile, the 15 s ceiling and the
  `[provident-census]` readiness marker.

## Acceptance (A5, both directions)

```
# the consumer's materialized deployment (Provident-Demo/runtime, node_modules included)
[preflight] deployment=…/runtime entries=main/main.mjs, main/preload.cjs, renderer/renderer.js files=3 checked=3 skipped=electron, esbuild
  ✓ every bare specifier on the app's entry graph resolves from the deployment
PREFLIGHT: GREEN                                                       (exit 0)

# a fixture of the same shape, then `runtime/node_modules/provident-storeroom` removed
  ✗ …/runtime/main/main.mjs: provident-storeroom does not resolve from the deployment (bare)
PREFLIGHT: FAILED                                                      (exit 1)
```

**Green-on-clean and loud-on-broken.** The first consumer run also caught a real bug in the CLI's `--static-only` arm: it
computed the reading but hard-coded `ok: true`, so it printed `PREFLIGHT: GREEN` beside a miss. Fixed in the same pass; the
fixture above is the row that proves the exit code.

`PF-1`..`PF-6` pin: the ESM/CJS specifier split, the entry-graph scope (an unreachable `@cfworker`-style file and a
materialized package's guarded `require('re2')` are both ignored), the materialized anchor, the declared-dependency net, the
named optional skip, and all four boot outcomes.

**The gates.** `npm test` **3,517 passed / 2 skipped of 3,519** (the preflight rows grew from 3 to 6); `typecheck` /
`typecheck:tests` / `build` clean; the full preflight on this tree's `runtime/` GREEN with a live boot in 364 ms; the
foundation release check GREEN on `0.1.4` — **20 files, 1,627,486 packed / 7,418,772 unpacked**.

## The consumer's record

`../Provident-Demo/DEFECTS.md` D-39 gains a top status: **FIXED in the 0.1.4 tree** (entry-graph scope + declared-deps net +
named optional skips; A5 verified both ways), with the note that the published `latest` is still `0.1.3` until the operator
publishes 0.1.4.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"scripts/preflight.mjs","d":"D-543","why":"D-543: the entry-graph walk, the materialized anchor, the declared-deps net, named optional skips and the static-only exit fix"},
{"path":"tests/unit/preflight.test.ts","d":"D-543","why":"D-543: PF-1..PF-6 pin the scope, the anchor, the nets and the boot"},
{"path":"README.md","d":"D-543","why":"D-543: the preflight paragraph states the entry graph and the materialized anchor"},
{"path":"package.json","d":"D-543","why":"D-543: 0.1.4 (prepared; the 0.1.3 publish is immutable)"},
{"path":"demo/pane-drag-demo/demo.mjs","d":"D-543","why":"D-543: rebuilt (D-118) because the version is a demo input"},
{"path":"strata/marks.json","d":"D-543","why":"D-543: regenerated by `strata-marks index` (the preflight rows grew from 3 to 6)"},
{"path":"strata/records/d39-preflight-entry-graph.md","d":"D-543","why":"D-543: this record"}
]}
```
