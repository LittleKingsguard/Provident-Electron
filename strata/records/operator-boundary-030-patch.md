# `0.3.0` — the operator boundary: the guest tier and the guides in the tarball

**Status:** PREPARED (tree at `0.3.0`; publish awaits the operator's OTP) · **Date:** 2026-12-18 · **Source:** the operator's
*"Proceed on 0.3.0"*, from `D-588`'s review.

## D-86 — the guest tier

`0.2.x` made `guest` a **profile** state: a profile that configured the shared token refused every credential-less request,
so an app could not serve an unauthenticated local reader beside a bearer agent. `0.3.0` adds the record's third gate state:

- **`allowGuest: boolean`** in the security record — imported once from `provident-security.json`, carried by the operator
  settings row, written by `security.set`, read by the security client, exposed on the gate snapshot.
- **`authorized(headers, token, allowGuest)`**: a credential-LESS request on a token-configured, `allowGuest:true` profile is
  admitted; a **presented but unknown** credential is still refused (the `P10` arm is not undone); the shared token is still
  the operator.
- **The connection roles** are decided once in `handleHttp`: an admitted request that presented the shared token is the
  operator; an absence is `guest` (the three read tools, no dispatch/data/resources). An agent token keeps its roles/scope.
- **The seed path works**: `IMP-10` seeds `provident-security.json` with `allowGuest:true` and reads it back; a cold profile
  answers `false`; the file is never written (import-once unchanged).

Tests: `SG-1` (the pure gate's three answers), the D-86 live HTTP row (no credential → guest tools, typo → 401), `IMP-10`
(the import).

## D-65 — the operator guides ship

`package.json.files` now carries **`docs/guides`**; the release check requires `modules.md`, `auth.md` and `forking.md`, and
its forbidden set narrows from `docs/` to **`docs/L1/`–`docs/L3/`** (the design scopes stay source-only). The tarball grows
from 21 to **24 files**; the README now says the guides are in `node_modules/provident-electron/docs/guides/` and the design
scopes are at the release tag. The `check-published-types` closure is unchanged.

## D-81 — the page, not the rows

The downstream's T1 measurement named the turn: the tabs record is correct (`stage-doc` active, landing inactive) and
`driveStageDisplay` decides `stage-doc` is shown — then `driveLayoutRegions`' per-ROW display loop overwrites it, one row at
a time. Four rows share the page; the last inactive row writes `display:none`, on **every** layout paint. It was never a
late landing settle, and never a repair.

`pageActivesOf(rows)` (`src/renderer/tabs-client.ts`) groups rows by `target` and answers `true` iff ANY row targeting the
page is active; the layout drive writes one `display` per page. `PA-1` pins the grouping (one active row keeps a shared page
shown; an inactive-only page hides; an empty target is never a page). The consumer can delete `settlePageFocus`.

## FR-23 §1 — the owned, revisioned descriptor

The same measurement found the descriptor's two defects: it carried **no revision** (0 of 301), and its template came from
the first `heldStages` key naming the page, so a page several templates share resolved to another module's key (no
descriptor) or a sibling key the author's own `template !== template` filter dropped. The stage's settle was live-id correct;
it settled on the outgoing layer, one microtask before the paint's own replacement.

- **The descriptor is addressed by the authoring module** (`D-592`): the pipeline's `owner` is passed through the sink, and
  `descriptorFor` narrows the page's template keys to that owner, preferring a declared key over a runtime-row key (`RD-3`).
- **It carries the applied revision**: `RenderNodeDescriptor.revision` is set from the pipeline's `rendered(space, owner,
  targetId, revision)` call (`RP-6`), so a module settles on `nodeId === pageId` and `revision === answer.revision`.
- The event's `nodeId` is the page id already; the consumer's stage settles on the descriptor instead of synchronously inside
  `paintDocument`, and deletes the 150 ms timer once its rows are green.

## Gates and artifact

Measured on the finished tree: see `foundation-030-prepublish.md`.

## Scope

```boundary-declared
{"unit": "modularity", "layer": "L0", "module": null, "writes": [{"path": "src/renderer/tabs-client.ts", "d": "D-592", "why": "D-592: the per-page display grouping (D-81)"}, {"path": "src/renderer/render-descriptor.ts", "d": "D-592", "why": "D-592: the page\u2019s owner-narrowed template and declared-key preference (FR-23 \u00a71)"}, {"path": "src/renderer/renderer.ts", "d": "D-592", "why": "D-592: the per-page display drive and the owned, revisioned descriptor"}, {"path": "src/shared/module-contract.ts", "d": "D-592", "why": "D-592: `RenderNodeDescriptor.revision`"}, {"path": "tests/unit/renderer-wiring/page-actives.test.ts", "d": "D-592", "why": "D-592: PA-1"}, {"path": "tests/unit/renderer-wiring/render-descriptor.test.ts", "d": "D-592", "why": "D-592: RD-3"}, {"path": "tests/integration/renderer-wiring/render-pipeline.test.ts", "d": "D-592", "why": "D-592: RP-6\u2019s revision"}, {"path": "demo/pane-drag-demo/demo.mjs", "d": "D-118", "why": "D-118: rebuilt because the renderer changes are demo inputs"}, {"path": "README.md", "d": "D-591", "why": "D-591: the release line names D-81 and FR-23 \u00a71"}, {"path": "strata/decisions.md", "d": "D-592", "why": "D-592: this batch\u2019s ruling"}, {"path": "strata/records/operator-boundary-030-patch.md", "d": "D-591", "why": "D-591: this record"}]}
```
