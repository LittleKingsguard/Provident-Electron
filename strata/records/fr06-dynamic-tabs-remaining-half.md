# FR-06's remaining half — a tab is a compile-time template; a document is runtime data

**Status:** LANDED (`D-503`) — runtime target, per-row label and stage-by-target · **Priority:** P1 (the downstream's
document tabs) · **Source:** the downstream's `../Provident-Demo/foundation-requests/FR-06-dynamic-tabs.md`, re-read against this
head; the user's 2026-12-08 statement of the contract and the honest parity. **The runtime half landed at `D-503`; this record keeps the contract and the parity that the landing changed.**

## The one-line version

In this foundation a tab is a **compile-time template** — key + authored label + authored target page + authored builder
action — and the tab record's rows are those keys. A document is **runtime data**, so it cannot become a key, a label, or
a page.

## What a tab is today (the contract)

```ts
TabTemplateDeclaration = { key, label, target, stage }      // all four authored in the manifest
TabsDoor = { list(), open(key), focus(key), close(key) }    // keys are declared templates
```

- **`key`** — `open`/`focus`/`close` take a declared key only: another module's key is `tabs-foreign`, an undeclared one is
  `tabs-unknown`. The record's `order` is written by the record's owner, never by the module (`ASM-TT-1`; a module writing
  `['tabs','order']` would own a foundation leaf, `C-5`). The module cannot mint a row.
- **`label`** — authored per template and never derived from a key (`D-129`'s second-authority rule). The record's
  `tab-has-title` repairs a missing label to `'untitled'`; there is no per-row label route from the module — its declared
  constraint sits under `['tabs', <key>]`, i.e. per key, not per document.
- **`target`** — a constant content reference. The renderer builds `heldStages: key → page` at registration, and
  `driveStageDisplay` shows `heldStages.get(activeKey)` — one page per template key. A per-document tab needs a
  per-document page; pages come from the module's authored contributions, not from a runtime mint.
- **`stage`** — one builder action name per template. `ctx.render.stage()` takes no page/tab argument; it resolves the page
  of the module's active template. That is why the search tab had to focus first and author after.

So one tab per document would require one declared template per document, with a static label and a static target page. For
agent-created documents that is unbounded; for a fixed set it is a pool with wrong labels ("Document 1…8") and a hard
ceiling.

## Why the reference can do it

Its `TabTarget` is runtime record data: `{kind:'document', documentId}` or `{kind:'search', queryId}`. Its rows carry a
per-row label (the document title), its stage display reads the row's target, and its display state stamps caret/scroll per
tab. Tabs there are a record of targets; here they are a table of templates.

## What works today, and the workarounds' limits

- **Search tab** — works (shipped). The label and target are static, exactly what a declared template expresses.
- **One reusable Document tab** — works. Opening another document repaints the same tab/page (the module authors the
  active document); several documents cannot stay open at once.
- **A fixed pool of document templates** — works mechanically, but static labels, a ceiling, and no per-document title.
- **Display state** is already per document in the session family (caret/scroll restored by document id), so if rows
  existed, switching tabs would restore correctly. The missing half is only the rows/pages.

## What the foundation change needs (the three parts)

1. **A runtime target.** `open` a declared key with a module-supplied content reference (validated by a declared
   constraint), so the row's `target` is runtime data rather than a template constant. A row needs an identity that is not
   the template key (the document id, or a module-supplied row id), and the record's owner still writes `order`.
2. **A per-row label write** under the module's own declared address (the document title), with the record's
   `tab-has-title` rule still the record's. This is a row write by the record's owner on the module's intent, not a
   module write of `['tabs']`.
3. **Stage resolution by target, not by key.** `heldStages`/`driveStageDisplay` and `ctx.render.stage()` must resolve the
   active row's target (or accept the active row), so the module can author that target's page — which also needs a
   sanctioned way to mint the page node for a runtime target rather than a declared one.

## The landing (`D-503`) and the parity statement now

`ctx.tabs.open(key, { target, label, id? })` opens a runtime row under a declared template whose `constraint` authorizes
it; the row id is `<module>:<id ?? target>`; `focus`/`close`/`update` take that id; `update` writes the per-row label/
target through the record, so `tab-has-title` still repairs an empty title. `ctx.render.stage(pageId)` resolves a runtime
row's page, mints the foundation page shell under the stage when it does not stand, and applies the module's forest;
`ctx.render.stage()` with no page id resolves the active runtime row's target. The stage paint shows the active row's
target and hides the previous runtime page when the row closes. Deactivation or a replaced source closes the module's
runtime rows and withdraws the page shells.

**The honest parity statement is now: declared tabs and multiple concurrently-open document tabs are supported; the
runtime row/page state persists, and a module re-authors its active page on activation after a restart (the page shell is
runtime data, not a record).**

## Acceptance rows (proposed, for the implementing unit)

| # | Drive | Assertion |
|---|---|---|
| RT-1 | open a declared key with a runtime target and label | one row stands with the runtime target/label; `order` gains it; the record's title/content constraints judge it |
| RT-2 | open a second runtime target under the same declared key | a second row stands; both are addressable and closable |
| RT-3 | focus each runtime row | the active row's target page shows; the other page hides; `ctx.render.stage()` resolves the active row's target |
| RT-4 | update a runtime row's label | the record's `tab-has-title` sees a non-empty title; a missing one is still repaired to `'untitled'` |
| RT-5 | another module opens/closes/updates the row | refused by name; the row is untouched |
| RT-6 | restart | runtime rows, order, active row and per-row display state restore from the record |
| RT-7 | deactivate the declaring module | its runtime rows close (or go inert by declaration); no orphan page stays addressable |

## What does not move

The record's six constraints and its `order` seat; the template admission (a template is still a declared key/label/target/
stage); `tab-has-title`'s repair; the one-writer rule. The change is additive: a runtime row is a record row with runtime
fields, and a declared template keeps its current meaning.

## Scope / dependencies

This is a **foundation** change (`store-tabs-record` + `renderer-wiring` + the client tabs door), not an upstream package
change. It depends on FR-05's target region and the page-mint sanction; it does not require a new MCP tool or a module
manifest member beyond the declared key/template that authorizes the runtime target.

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[{"path":"strata/records/fr06-dynamic-tabs-remaining-half.md","d":"D-503","why":"D-503: the runtime half landed; the parity statement moves to supported"}]}
```
