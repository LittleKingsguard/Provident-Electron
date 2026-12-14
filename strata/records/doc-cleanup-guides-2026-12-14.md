# Doc cleanup — downstream statuses reconciled, and the two guides refreshed for 0.1.3

**Status:** LANDED (docs only) · **Date:** 2026-12-14 · **Source:** the user's *"Run doc cleanup and regenerate guide
docs"* after the 0.1.3 release.

## The downstream statuses (consumer tree, not this repository)

`../Provident-Demo` is not a git checkout; these are working-tree edits, made where the status lag was recorded. Nothing
was re-measured — each status now cites the foundation row that landed.

| File | Change |
|---|---|
| `DEFECTS.md` | new top statuses: **D-28 RESOLVED** (`D-508`, guide §3.1); **D-29 RESOLVED BY DESIGN** (`D-508`, the store is the agent route, chrome DOM-only); **D-35 LANDED** (`D-504`, `ctx.node({kind:'stage', pageId})`, consumer adoption remaining); **D-3 CLOSED FOR THE POLICY HALF** (`D-508`; the FR-03 residual is upgrade semantics, pairs die at deactivation per `D-468`) |
| `foundation-requests/FR-01..FR-13`, `FR-17`, `FR-20` | the stale `DRAFT` headers now read LANDED / PARTIAL-ALTERNATIVE / CLOSED, each with its row; FR-20 now reads `provident-electron@0.1.3` (was `0.1.1`); FR-03's residual is stated as upgrade semantics |
| `foundation-requests/README.md` | the 2026-12-04 status table replaced by a 2026-12-14 reading of all twenty FRs |
| `foundation-requests/unblock/README.md` | UR-07 → landed (hooks/transforms retired `D-352`, ranges, one manifest, object `css.style`); UR-09 → closed (`D-405`/`D-469`, policy half not required `D-508`) |

**What was deliberately not changed:** UR-04's native menu (declined; the menus-pane alternative is accepted) and UR-08's
cross-module calls (declined; the event bus is the route) stay declined, not "open".

## The guides (this repository)

- `docs/guides/modules.md`
  - the manifest census is **twenty** members (was "seventeen"); `addresses` and `tiles` are now rows in §3;
  - a new §4 **Tiles — the layout authority** paragraph: kinds, parent-axis sizing, defined/undefined/minimum/overflow,
    chrome lanes, the graph visibility of every box, runtime structural re-drive and the named refusals;
  - the top states the published contract: `import type … from 'provident-electron/types'` (FR-20 §1a), preferred to a
    hand copy.
- `docs/guides/forking.md`
  - the build's verdict line is `menus, tiles, workspace`; the artifact list carries `tiles.json`, `dist/types/*`, the four
    `dist/bin` tools and the composed `runtime/` + `assembly.json`;
  - a new **Or take the package** paragraph: `npm install provident-electron@0.1.3`, the `types` / `build` / `preflight` /
    `reset` / `battery` subpaths and bins, `main` staying `dist/main/main.mjs`, and the deployment composing `runtime/`
    itself.
- `src/shared/types.ts`
  - the `capabilities.tiles` docblock no longer says "until the host application lands … applied nowhere": the tree is the
    one layout authority and a structural change re-drives the paint.

## The tree after this pass

This is a **docs/comments-only** change: no runtime byte, no manifest signature, no MCP/IPC surface. The published
`0.1.3` remains the release; the tree is now ahead of it by comments and guides only, so a future publish is `0.1.4` (npm
refuses a republish). The declaration emit's comments change; `scripts/check-published-types.mjs` and the four legs are
unaffected in substance and were re-run.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"docs/guides/modules.md","d":"D-542","why":"D-542: the twenty-member census, addresses/tiles and the tiles layout paragraph"},
{"path":"docs/guides/forking.md","d":"D-542","why":"D-542: the 0.1.3 artifact set, the package subpaths and the composed runtime"},
{"path":"src/shared/types.ts","d":"D-542","why":"D-542: the tiles docblock now states the landed layout authority"},
{"path":"demo/pane-drag-demo/demo.mjs","d":"D-542","why":"D-542: rebuilt (D-118) because types.ts is a demo bundle input"},
{"path":"strata/records/doc-cleanup-guides-2026-12-14.md","d":"D-542","why":"D-542: this record"}
]}
```
