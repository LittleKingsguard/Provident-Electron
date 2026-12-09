# FR-17 — runtime stage pages reuse authored ids; the page-scoped lookup lands at `D-504`

**Status:** LANDED (`D-504`) — `ctx.node({kind:'stage', pageId, …})` resolves inside one page · **Priority:** P1 · **Source:**
the downstream's `../Provident-Demo/RCA-runtime-tabs.md`, `DEFECTS.md` D-35 (HIGH) and
`foundation-requests/FR-17-runtime-page-scoped-lookup.md`. **No upstream package byte changed.**

## The RCA, in one paragraph

The page never vanished. The door round trip commits and paints; one document's full flow keeps its page; three pages
accumulate and a rich save removes none; the adoption's own surfaced answer reads
`tab rich-note open=committed:astrographer-app:rich-note focus=committed page: true`. The failure is a **DOM-read** one:
every runtime page carries the same authored ids, so `document.getElementById('stage-rich')` and the `allNodes()` walk
resolve an earlier page's editor — empty — and the no-arg rich read wrote that empty value into the model. Every
model-driven check passed, which is why it looked like a lost page.

**Recorded process corrections** (from the RCA): prove the primitives before adapting; do not diagnose against a reverted
model; instrument the door path (the client's `app.log` is invisible in the suite's stderr); keep test page assertions
named to the model, not the static page; change one variable per run. Corrective order: primitive probe → failure-mode
probe → module flow, with the probes kept as checks.

## The defect (D-35, HIGH)

`CH-242` (`D-503`) makes the row and the page per-document but not the node vocabulary. With N pages a module cannot
address the node it authored in the active page: the global id index maps one authored id to one live node, and
`document.getElementById`/`allNodes()` answer the first/earlier page. The door, per-row label/target, row-id namespace,
page mint, focus semantics and author ordering are **not** defects; they were measured sound.

## The landed shape (`D-504`)

`RenderNodeDescriptor` gains an optional `pageId`:

```ts
ctx.node({
  kind: 'stage',
  module: 'my-module',
  template: rowId,          // the runtime row id
  nodeId: 'stage-rich',     // the authored child id
  pageId: 'doc-page-42',    // the page scope
})
```

`Runtime.liveNodeHandleIn(pageId, authoredId)` resolves the page (a unique page id), walks its **subtree** —
`tree.descendantsOf(page)` — and matches `css.id`/`props.id` only there. The returned `LiveNodeHandle` carries the exact
wire id in `nodeId`, so `handle.clientAPI.apply(handle.nodeId, …)` writes that page's node and the module can read it
through `handle.tree.getNode(handle.nodeId)`.

Ownership is unchanged: the descriptor's `module` must own the page (a runtime row whose id is `template`, or a declared
template's page); a foreign or unknown page answers `null`. The page's own descriptor (`pageId` omitted) keeps its current
meaning.

## What the module must change, and what remains

A module that uses `document.getElementById('stage-rich')` must switch to the page-scoped handle and address the DOM by
the handle's **unique wire id** (`[data-node-id="…"]`) or by scoping the query to the page element. The foundation does
**not** renumber authored ids per page: the ids are the module's authored graph and its handlers/selectors, and rewriting
them would be a second, silent vocabulary. The page-scoped handle is the sanctioned lookup; the duplicate DOM id remains a
fact of the authored graph and is why the global DOM read is wrong.

## Acceptance rows

- **PS-1** — two runtime pages stand, each authoring a child with the same id; `ctx.node({pageId})` returns two distinct
  wire ids and each page's own content (`tests/runtime.test.ts`).
- **PS-2** — the built app: two runtime rows/pages with the same child id, each written through its page-scoped handle;
  `get_rendered_html` carries both distinct values (`M-9`).
- **PS-3** — a page-scoped descriptor for a page the module does not own, or a child absent from the page, answers `null`.
- **PS-4** — the page's own descriptor (no `pageId`) and the declared stage page path are unchanged.

## Scope

Foundation only: `src/shared/module-contract.ts` (the descriptor member), `src/renderer/runtime.ts`
(`liveNodeHandleIn`), `src/renderer/renderer.ts` (the resolver's page branch), the two test rows, the guide, and the
`D-118` bundle. No `provident-ssr` change; no new endpoint, manifest member or record member.

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[{"path":"strata/records/fr17-runtime-page-scoped-lookup.md","d":"D-504","why":"D-504: the FR-17 intake and the page-scoped lookup"}]}
```
