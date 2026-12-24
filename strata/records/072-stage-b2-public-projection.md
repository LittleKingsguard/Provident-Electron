# Stage B-2 — the sanitized public projection, and the sanitizer this host had to write

**Status:** LANDED (implementation; Stage B complete; `0.7.0` open) · **Date:** 2026-12-24 · **Source:** the operator's
*"Full 0.7.0 in one unit"* on `D-632`/`D-633`/`D-634`.

## What landed

**`src/shared/public-projection.ts`** — `projectUnit({ metadata, graph, presentation })`: a published unit's authored graph
and presentation as a CHROME-LESS HTML fragment, or a refusal naming the arm. It is pure (no fs, no host, no `node:` builtin),
so a battery, the store and a future route drive the same code. **`ContentStore.project(unitIdOrSlug, viewer)`** runs the
provider's own visibility gate first — one rule, never two — and `ContentStore` now exposes it beside the ports.

## The named difference, said first

Provident-Node's design **reuses the shared render sanitizer**. This host **has none to reuse**: the app's HTML is produced by
`provident-ssr`'s DOM-bound adapter over a live graph, and no shared function turns authored nodes into a public page. Rather
than import something that does not exist, the projection carries its own **closed writer**, and the difference is recorded
here, in `docs/guides/astral-parity.md` §3.2 and in `D-635`. What is NOT claimed: that the app's renderer and the public
projection share a sanitizer. They do not, and a later host that adds one owns the reconciliation.

## The writer's rules

| Rule | Admitted | Refusal |
|---|---|---|
| Tags | a fixed prose/structure set (`div`, `span`, `p`, `h1`–`h6`, lists, tables, `a`, `img`, `br`, `hr`, …) | `render-content-refused` |
| Attributes | five global + four tags' own; unknown, `on*` or a `css` member refuses | `render-content-refused` / `render-style-refused` |
| Text | escaped (`& < > " '`) | — |
| URLs | `https:`, a same-origin path (never `//…`), a fragment; images also a bounded raster `data:` | `render-url-refused` |
| Style | only the presentation's `themeTokens`, as one `:root{…}` of validated CSS scalars | `render-style-refused` |
| Bounds | depth 16, 2 000 nodes, `public.maxRenderBytes` | `public-presentation-refused` |
| Modes | `graph` → `div`, `document` → `article`, `list` → `ul` of items | `public-presentation-refused` |

The fragment carries **no four-zone shell, no tabs, no menus and no operator DOM**, and the result's `csp` is the header a
host *would* send — carried as a value because no listener here sends one (`D-632`).

## Rows

`tests/unit/astral-parity/projection.test.ts` (new, gating): **PJ-1** a published graph becomes a chrome-less fragment with
escaped text and the CSP; **PJ-2** the tag set is closed and a node's `css` refuses; **PJ-3** the URL grammar, including
`javascript:`, `data:text/html`, `http:`, protocol-relative `//` and an SVG payload; **PJ-4** tokens as custom properties and
the four refusals; **PJ-5** the three bounds; **PJ-6** the three modes and the publication gate; **PJ-7** nothing an author
wrote reaches the page as markup.

`tests/integration/content-store/store.test.ts` gains **CS-9**: the projection asks the provider's gate — a draft and an
`authenticated` unit refuse a guest, and a viewer sees the second.

## Gates

- `npm run typecheck` — clean. `npm run typecheck:tests` — clean.
- `npm run build` — OK; published names unchanged at 77 (the projection is not in the type leaf; it is a runtime function).
- The two new files' rows in isolation: **24 of 24 green** (`tests/unit/astral-parity` + `tests/integration/content-store`).
- **The full-suite reading for this landing is owed, and this record says so rather than inventing one.** The run taken beside
  it reddened five rows, and every one is named: `B-1` (the worktree boundary, red by construction on a dirty tree), `P-5`
  (this record's own block declared the demo bundle, which this pass did not write — the entry was removed), the theme `X-5`
  path for `public-projection.ts`'s token rule (added, and its unexempted machinery sweep reads zero), and two rows already
  measured as load-sensitive on this host (`M-7`, `ADV-TC-2`), both of which red at the parent commit under the same
  contention. The three real reds were fixed and re-run green (`declarations` + `theme` + `theme-control`: 126 of 126). The
  post-commit whole-suite reading was interrupted by repeated harness restarts and stands as this landing's one owed line —
  the next pass's first act is to take it.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"src/shared/public-projection.ts","d":"D-635","why":"D-635: the closed writer, its rules, its bounds and its CSP"},
{"path":"src/main/content-store/index.ts","d":"D-635","why":"D-635: `project()` — the provider’s gate, then the projection"},
{"path":"tests/unit/astral-parity/projection.test.ts","d":"D-635","why":"D-635: PJ-1…PJ-7"},
{"path":"tests/integration/content-store/store.test.ts","d":"D-635","why":"D-635: CS-9, the projection behind the gate"},
{"path":"docs/guides/astral-parity.md","d":"D-635","why":"D-635: §3.2 and the stage table’s B row"},
{"path":"tests/theme.test.ts","d":"D-635","why":"D-635: X-5’s exempt path for the projection’s themeTokens rule"},
{"path":"strata/decisions.md","d":"D-635","why":"D-635: this landing’s ruling"},
{"path":"strata/.strata/units/astral-parity.json","d":"D-635","why":"D-635: the unit’s artifacts gain stage B-2"}
]}
```
