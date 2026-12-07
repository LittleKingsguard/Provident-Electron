# module render surface — FR-14 and the render-path clone boundary

**Status:** LANDED — the render-path clone (`D-455`), persistent handle (`D-456`), current-runtime resolution (`D-457`), event-path apply/render turn (`D-458`), singleton/mirroring apply (`D-461`), registration re-send fix (`D-462`) and the **runtime forest surface (`D-464`)** stand; FR-14's A-1..A-12 are answered · **Date:** 2026-12-04 · **Source:** the user's clarification of *"the module has full control over the pane's internal render and the stage"* and the downstream's `foundation-requests/FR-14-module-render-surface.md` (its defect id is that repository's `D-23`; **this corpus's `D-23` is the unrelated group-set row**). **Recorded by `D-452`; no code moved.**

## The precise defect

**The clone boundary is mis-scoped.** `Runtime.composeContributions` applies store-style `structuredClone` to the render path — both the ENVELOPE and every CONTRIBUTED forest — while a module's `ctx.graph` contribution is **not store data**. It is authored provident VDOM whose nodes may carry live handles, closures and the module's own state. `structuredClone` either throws on a function (`contribution-nodes-uncloneable`, the whole contribution skipped) or succeeds by making a detached copy, so the module is **cloned out of its own closure**. Authorship is severed. The clone belongs at the store/data crossings (the `provident-storeroom` write/delete path and the `provident.data.*` routes), and nowhere on the render path.

**The render-path sites:** `src/renderer/runtime.ts`'s `composeContributions` — `structuredClone(envelope)` and `structuredClone(contribution.nodes)` — and its constructor's `structuredClone(composed.envelope)` when it stores the authored document.

## The symptom the downstream reports

- The module contributes a forest at registration and keeps the state/closure that authored it. The runtime's clone detaches that forest; a live function in it is not cloneable at all, so the contribution is skipped and named.
- There is **no live render handle** outside an action. `ClientHalfCtx` has no `onRender`; event/delivery callbacks receive data only, not `tree`/`clientAPI`.
- A captured action ctx is stale after its dispatch, and a tab/stage recomposition can split the module's action/state closures.
- The workaround is authored slot rows plus a model update: the paint waits for the next action, or the Refresh control. A document created or imported by an agent appears only after that later action. **That is not control of the pane's internal render or the stage.**

## Reproduction

- Contribute a forest carrying a live function/closure (a handler body or any node member) from `ctx.graph`: `composeContributions` calls `structuredClone(contribution.nodes)`, which throws for a function, so the whole contribution is skipped and named `contribution-nodes-uncloneable`.
- Contribute a plain node object the module also holds (`const row = { type: 'div', props: { id: 'row' } }; ctx.graph({ parent, nodes: [row] })`): the runtime composes a clone, so mutating `row` afterwards changes the module's object and not the rendered node. The authorship link is gone even when no function is involved.
- Subscribe to a module event: the callback receives the delivery data only. There is no `tree`/`clientAPI` argument, so the module cannot repaint in the callback; the rendered surface changes on the next action or Refresh.
- Create a document through the agent after the module's last action: `get_rendered_html` still shows the old page until that later action or Refresh.

## The intended contract

The module is handed the live composed provident VDOM — `tree` and `clientAPI`, the same surfaces an action holds — and one stable module instance/state across compositions. The module's event path should be:

```ts
on('corpus-changed', (event, live) => {
  state.docs = event.documents
  renderAll(live.tree, live.clientAPI)   // immediate; no store, no clone, no Refresh
})
```

The render is still authored provident data and still addressable by `provident.list_targets` / `provident.dispatch` / `get_rendered_html` / `get_markdown`; it is not raw DOM. The engine's `children`/placement block stays: the host composes a forest through the existing contribution merge rather than letting a module mutate children.

## Proposed fix shape

1. **Remove the render-path clone, or make it a reference merge.** The envelope and a contributed forest are composed by reference; the runtime never `structuredClone`s them. The store/data crossings keep their clone — that is the boundary whose safety needs it.
2. **If a clone remains, return live handles.** A clone of a contributed forest must come with the live handles the module authored; a copy without them is the defect again under another name.
3. **Bind one module instance to the composed runtime.** The module's client actions, subscriptions and render callbacks share one state and one instance across a tab/stage recomposition (FR-14 A-9/A-10), not a fresh copy per composition.
4. **Pass the live render handle to the event/delivery callbacks** (or add `ctx.onRender`/`ctx.pane`/`ctx.stage`). The handle is valid for the callback's turn and answers `tree`/`clientAPI`; a throw is contained and named, and the previous paint stands (FR-14 A-6).
5. **Withdraw on deactivate** (FR-14 A-7); the module's rendered nodes leave the graph and the authored state returns.

## The selected delivery mechanism — landed at `D-453`

The user chose the **node descriptor plus a module-exposed live-handle resolver**. It is landed:

- **The targeted event.** When a pane composition lands or a stage page is shown, the host emits `pane-rendered` or `stage-rendered` into the OWNER module's namespace (`module:<name>.pane-rendered` / `.stage-rendered`). The payload is a portable descriptor `{kind, module, template, nodeId}`: `template` is the pane id or the tab template key, `nodeId` is the pane body or the stage page. A module subscribes with its bare name: `ctx.events.on('pane-rendered', …)`.
- **The live-handle resolver.** `ctx.node(descriptor)` resolves the descriptor to `{nodeId, tree, clientAPI}` — the same live surfaces a handler body holds, not a clone. The renderer half resolves it through the runtime's own supervisor context; a descriptor for another module, another pane/template, or a node that no longer stands answers `null`. The main half carries the same member; a main-side SSR host supplies it through the host's `nodeFor`. **This app's main host now runs a lazy, root-only SSR runtime** (`D-454`), so a main-half module can resolve a node it placed there; a renderer pane/stage descriptor does not cross processes and answers `null`.
- **The rows.** `RS-1` drives the ownership/null arms, `RS-2` the live `tree`/`clientAPI` handle, and `RS-3` the pane descriptor emitted by a real composition; the client ctx's key-set row moves to ten and the main half's to nine.

**WHAT THIS DOES NOT FIX.** The render-path clone in `ctx.graph` (`MR-1`/`MR-2`) is still open. The event/handle path lets a module repaint through the live `clientAPI` without handing a closure-laden forest to the runtime; it does not make the forest path a reference merge. A full forest replacement through `ctx.graph` still waits on the `D-452` clone fix.

## The clone fix — landed at `D-455`

The render path no longer calls `structuredClone`. `Runtime` uses `copyContainers`, a container copy that preserves every
leaf by reference — functions, live values and shared objects — at construction, `composeContributions`, `withdraw` and
`loadEnvelope`. A contributed forest carrying a live function is composed instead of being skipped as uncloneable, and the
module's authored object is not mutated by host chrome. **The store/data crossings remain the only `structuredClone`
sites.** The runtime's node is a container copy for document isolation; the live node reference is `ctx.node(descriptor)`.

**What this closes:** `MR-1` (a live function no longer refuses the contribution) and the `structuredClone` half of `MR-2`.
**What remains (D-483/D-484):** the foundation render pipeline supplies the dynamic forest-replacement path and includes a
post-evaluation `ctx.graph`; upstream 0.7.0's `component-bind` now carries a forest node's `component` binding incrementally,
so component-bound dynamic content is supported. Object identity is not shared with the runtime node — use `ctx.node` for
that.

## Current-runtime resolution — landed at `D-457`

`D-456` made the handle persistent within the runtime that created it, but the downstream diagnostic showed the handle can
belong to a different renderer runtime from the visible DOM (`node-627`, 207 nodes, `nav-slot-0` present, DOM unchanged).
`ctx.node` now delegates through `resolveCurrentNode`, a current-renderer holder installed by the renderer main. A client
instance evaluated by an older router still resolves the **current** renderer's runtime and ownership checks; the old
runtime is not pinned by the client instance. `RS-6` drives the holder replacement.

**The main half remains the separate root-only SSR host** (`D-454`); a renderer descriptor resolved there is still `null`.

## The two visible render roots, and the headless twin (`D-459`)

The visible roots are exactly two: the **main window renderer** and the **isolated operator-pane graph** (its own root,
sandboxed from the `provident.*` MCP surface). The main-side SSR host is not a third visible root; it is the
**headless/digital-twin** host, and when asked it can load and render the same graph document for a twin. Its `ctx.node`
resolves only that document; a renderer pane/stage descriptor does not cross processes. The event-path handles and applies
stay on the main-window runtime; the operator-pane graph is not a target.

## The singleton apply and the SSR mirror — landed at `D-461`

`LiveNodeHandle.clientAPI` is **one singleton per graph**. `apply` either:

- renders the displayed graph through `Runtime.applyCommand` and mirrors the same `(nodeId, mutations)` to an active SSR
  twin; or
- returns `{status:'rejected', error:{code, message}}` with a verbose reason when the runtime is not the displayed render,
  the node is absent/not in tree, the apply is refused, or the target was not dirtied/rendered.

It never reports `applied` for a graph that is not the displayed render. The mirror rides `ModuleChannelClient.mirrorRender`
→ `provident.render` → the main channel's `renderFor` → `SsrHost.apply`, and is a no-op when no SSR host is active. `RS-8`
drives the non-displayed rejection and `RS-9` the mirror.

## The runtime forest surface — landed at `D-464`

`ctx.render` is the client half's full-control route (FR-14 A-3..A-8): `pane(id).render(forest)`,
`stage().render(forest)`, `mount(parentId, forest)` and `withdraw(ids)`.

- **The host owns the merge.** `Runtime.replace(ids, contributions)` prunes the previous forest and merges the next into
  ONE composed document — `pruneAuthored` + the same `mergeInto` loop `contribute` uses — then loads once. A module never
  mutates children through a state-slice, so the engine's `children`/placement block is untouched.
- **The target is the caller's own declaration.** The host is handed the renderer's census: a pane body the module
  declares, the stage page its own template shows, and the nodes it has already rendered. Another module's pane is
  `render-foreign`, an undeclared target is `render-target-unknown`.
- **Every forest is addressable.** Top-level nodes must carry their own non-empty `css.id`/`props.id`; an id-less or
  duplicated id, or an id that already belongs to another node, is `render-node-unaddressable`. A render's ids are the
  address `list_targets`/`dispatch`/`get_rendered_html`/`get_markdown` see, and a synthetic click reaches the module's own
  `ctx.action` handler (the host re-installs actions after every load).
- **A throw is contained** (`render-threw`): the previous paint stands and the log names it. Every answer is a value.
- **Deactivation withdraws it**: `reconcileModuleCensus` and a changed client source call `renderHost.withdrawModule`, so a
  disabled or replaced module leaves no rendered node behind (A-7).
- A realm with no host answers `render-unavailable` on every member, never an inert target (`D-129`'s rule).

The stage builder's own contract is stated with it (`D-25`, the guide): the template's `stage` action is called once with
no arguments and must answer the page-id string; anything else is `template-stage-not-a-page` and no `stage-rendered`
event follows.

**The rows.** `RS-10` (A-3: replace a pane body, old rows gone, `list_targets` sees the new ones), `RS-11` (A-4: the stage
page), `RS-12` (A-5: foreign/unknown refused, the other body untouched), `RS-13` (A-6: a throw contained, the previous
paint standing, the log naming it), `RS-14` (A-7: `withdrawModule`), `RS-15` (A-8: an agent dispatch reaches the module's
action) and `RS-16` (the absent-host surface). The renderer wires the host over its own census in `main()`; the main SSR
twin and the isolated operator-pane graph do not install it (their roots are separate).

## The event-path write/render turn — landed at `D-458`

`ctx.node`'s handle now exposes **one stable live `clientAPI` surface per runtime**. Its `apply(nodeRef, mutations)` routes
through `Runtime.applyCommand` — apply, dirty-state compile and the graph's diff render, synchronously — instead of the
supervisor's handler-turn queue, which the event callback does not flush. **It is a graph diff, not a full-page HTML
replacement.** `getState` reads the current supervisor. A held handle and a fresh handle expose
the SAME object. `RS-7` applies to a node from outside a handler and asserts the rendered surface changes immediately.

**The main half remains the separate root-only SSR host** (`D-454`); a renderer descriptor resolved there is still `null`.

## The registration re-send and the event surface — landed at `D-462`

The FR-14 event paint had a second, independent failure: after `IPC_READY` re-sent a module's full registration frame, the
realm's `bump` unsubscribed every `ctx.events.on(...)` handler and `CapabilityRouter.registerModule` no-opped the identical
source, so the handlers never returned. The boot event painted; the next module event never did.

`bump` now leaves the event surface alone. `clearEventSurface` withdraws it only on `withdraw(module)` or a changed `client`
source (before evaluation), and `frameKey` compares the declaration canonically (key order ignored), so an identical
re-delivery is not a bump. `MC-15` proves the re-send keeps the subscription and that a changed source and a withdrawal
clear it. The downstream's 250 ms watchdog (its `D-24`) is removable against this build.

## Acceptance rows

The downstream's **FR-14 A-1..A-10** are the product rows. The identity rows this record adds are the defect's own:

| # | Drive | Assertion |
|---|---|---|
| MR-1 | contribute a forest containing a live function/closure reference | the contribution is not refused as uncloneable; the reference is preserved (or the live handle is returned), and a call through it reaches the module's own state |
| MR-2 | contribute a forest, then read the object identity at the module and the runtime | the render path did not detach the authored forest; no `structuredClone` stands at `composeContributions` (or the clone's returned handles are the module's own) |
| MR-3 | write through `provident.data.write` / the store crossing | the STORE boundary still clones or carries by value; only the render path changed |
| MR-4 | recompose a tab/stage | the module instance and its state are the same; a captured render handle remains valid across the later composition (`D-456`) |
| MR-5 | module event after an agent's create/rename/delete | the rendered surface updates without a dispatch/click and without Refresh (FR-14 A-1/A-2) |
| MR-6 | render callback throws | contained and named; the previous paint stands (FR-14 A-6) |
| MR-7 | deactivate | the rendered nodes are withdrawn and the authored state returns (FR-14 A-7) |
| MR-8 | `pane(id).render(forest)` twice | the last render wins: the old ids leave the document and the new ones are real targets (FR-14 A-3) |
| MR-9 | `stage().render(forest)` | the module's stage page is the forest, and a later render replaces it (FR-14 A-4) |
| MR-10 | a foreign pane / an unknown target | refused by name; the other module's nodes are untouched (FR-14 A-5) |
| MR-11 | an agent dispatch at a rendered node | the module's own action runs (FR-14 A-8) |

## Touch points

`src/renderer/runtime.ts` (`composeContributions`, the constructor's stored envelope, `contribute`/`withdraw`/`replace`, the shared `mergeInto`/`pruneAuthored`/`noteWarnings` internals), `src/renderer/module-render.ts` (the host: ownership, containment, per-target replacement, `withdrawModule`), `src/shared/module-contract.ts` (`ClientHalfCtx.render`, `RenderSurface`/`RenderTarget`/`RenderAnswer`, the five `render-*` refusal names), `src/renderer/extensions.ts` (`renderFor` and the ctx member), `src/renderer/renderer.ts` (the host wiring, the frame/source withdrawal and the census reconcile hook), `tests/integration/renderer-wiring/render-surface.test.ts` (`RS-10`..`RS-16`), `tests/gesture-session.test.ts` (`F-9(b)`'s allow-list names the new renderer path), `docs/guides/modules.md` and `README.md` (the surface, the stage-builder contract and the settings region id).

## Risks / compatibility

- **The store crossings are not the subject** and keep their clone: a change there would be a second, unrelated boundary.
- **Reference merge risks aliasing** the authored envelope with the module's live forest; the fix must state ownership (the runtime's document is still the runtime's, and withdrawal removes only what the module added) before it lands.
- **A live handle is a capability**: it must be bounded to the module's own parent (FR-14 A-5) and must not become a second route to another module's nodes.
- **The engine's `children`/placement block stays**; the module submits a forest, never a raw child mutation.
- **No new bridge member and no new store verb** is implied by the forest surface: it rides the existing contribution/merge path, not a second transport.
- **A runtime forest lives in the authored envelope** (`Runtime.replace` loads it), so a later composition preserves it; a transient `clientAPI.apply` paint on a runtime node is re-loaded away exactly as an authored node's is (`D-396`), and the module's next render paints again.
- **Ids are required at the top level** by design: an id-less node cannot be replaced or withdrawn, so it is refused `render-node-unaddressable` rather than silently leaking into the document.
- **The forest host is installed only on the main-window renderer**: the main SSR twin and the isolated operator-pane graph keep their own roots and answer `render-unavailable` where no host stands.

## Size / dependencies

Landed: the render-path clone fix and live handle (MR-1..MR-4), the event path (MR-5), and the runtime forest surface with its containment/ownership/withdrawal rows (MR-6..MR-11). **FR-14 A-1..A-12 are answered; `provident-ssr` and `provident-storeroom` are not modified (D-5).**

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[{"path":"strata/records/module-render-surface.md","d":"D-464","why":"the runtime forest surface and FR-14 closure"}]}
```


## The foundation render pipeline — landed at `D-483`

Modules no longer call `Runtime.replace` or the live ClientAPI to trigger a render. `ctx.render...author` records a
render intent and emits `module:<owner>.render`; the foundation runs dependency-gated `ctx.render.intercept` transforms,
applies the final forest with incremental `layer-apply`/`move`/`destroy`, and emits the lifecycle event with a revision.
The same final forest mirrors into the main SSR twin through `SsrHost.mirrorForest`. `ctx.graph` made after the client
source's evaluation under an owned pane/stage is an authoring intent in the same pipeline. `RP-1`…`RP-5` and `TW-1`/`TW-2`
are the rows; `docs/guides/modules.md` §3.1 is the guide.

## The component-binding gap — `RP-6` (upstream-owned; NOT carried by `D-483`)

**Status:** **UPSTREAM LANDED 2026-12-06** — the engine now carries a `component-bind` op (`provident-ssr` tree; unreleased at the 0.6.2 pin); the downstream mapping (`flatNodes` → the op), the topology pin, and `SsrHost.mirrorForest` parity remain **OPEN**. This tree does not patch the package (`D-5`). **Date:** 2026-12-06.

**The symptom.** `flatNodes` (`src/renderer/render-pipeline.ts:136`, and the main twin `src/main/ssr-host.ts:75`) destructures `component` out of every forest node and discards it:

```ts
const { children, component, ...rest } = node as Record<string, unknown>
void component // the pipeline v1 mints family nodes; a component binding is a later layer
```

A pane/stage forest that carries a component binding therefore renders its nodes, but the binding never resolves: no provider/consumer edge is created, so the consumer's derived value/class is absent. The drop is silent — no refusal, no warn, and the lifecycle event still reports the revision as applied.

**The reproduction.** `ctx.render.pane(id).render([...])` (or a `ctx.graph` under an owned parent) with a forest node carrying a **valid** legacy binding — `component: { reference: '<def>', target: 'type' }`, or `{ reference: 'theme', value: 'dark', target: 'props.mode' }`; the node is minted and addressable, its component edge is not. **`{ target: 'zone-format' }` is not a valid binding:** K3 needs a non-empty `reference`, and `target` is a local injection path, not a component name, so it creates nothing. The static path works because `Runtime.contribute` merges the forest into the authored envelope and runs `translateLegacy`.

**Why the pipeline cannot carry it today.** `translateLegacy` is the only path that turns a legacy `component` value into anchors: `translateNodeData` calls `planBindings` (`src/core/translate.ts:597`) and `applyPlans` (`:719`) to create the source/target/duplex anchors on the per-name component Link (`hub.linkFor(reference, 'component')`). The incremental applier deliberately avoids `Runtime.replace`/`loadEnvelope` and uses `layer-apply` (`src/core/ops.ts:170`), whose mint is `new Node(NodeBaseData)` family children only; an `anchors` field is rejected (`layer-apply-anchors-rejected`) and `NodeBaseData` has no `component` member (`src/core/types.ts:345`), so a passed `component` would land inertly in `node.base` — never an anchor, and never reverse-emitted (`nodeToLegacy` whitelists base members). `layer-apply`'s `decls` can materialize anchors on the TARGET node (`materializeAnchors` → `addAnchor`), but not on the minted children, and a decl carries no provider value.

**The precise asymmetry (and the correction to the first reading).** Authored *placement* links are also created at translate time. What placements additionally have is an apply-time op, `placement-attach` (`src/core/ops.ts:125`), that mints/ensures `content`/`container` anchors on live nodes. There is no component analogue in the op union (`state-slice` / `destroy` / `layer-apply` / `attach` / `detach` / `move` / `clone-instance` / `placement-attach` / `rows-mint` / `rows-clear`). So the parity target is **an incremental component-bind op (or a public live-node anchor API), not moving the binding plan out of translate**. Once anchors exist, component resolution is already compile-time (pass 1/2) like any binding: **the gap is in the incremental MINT path, not in resolution.**

**The correction to the filed analysis.** There is no `createBindingAnchors` symbol in the package. The anchor-creating function is `applyPlans` (`src/core/translate.ts:719`); `planBindings` (`:597`) builds the plans. The fix must reuse THAT pair: the plan also owns target classification (`classifyTarget`), `bindings.<ref>` derived synthesis, def-prototype minting (`mintDefPrototypes`) and handler-def registration — none of which a bare `addAnchor` call reproduces.

**What a fix requires (upstream-owned).**
1. An incremental **managed op** that binds a live node (minted or authored) to legacy `component` declarations — reusing an extracted **pure** planner (`planBindings` + `applyPlans`), never reimplementing them. The op binds by node id after the mint; it does not add a `component` field to `NodeBaseData`.
2. Pipeline mapping of `component` into that op, plus **shape** validation of the reference and target class — **not reachability**: resolution is path-scoped, so a sibling provider cannot resolve.
3. Parity in the main twin (`SsrHost.mirrorForest`, `src/main/ssr-host.ts`), which uses the same `flatNodes`.
4. A row proving a component-bound pane forest applies incrementally and resolves its derived class/value.

**Interim disposition (this tree, until it pins a release carrying the op).** A component-bearing forest should be **refused by name** rather than silently minted without its binding — the same "every answer is a value / refuse loudly" rule the render surface already follows (`render-*`). Recorded here; not implemented in this pass.

**Gate verdict (2026-12-06, upstream item 9): PROCEED-AS-RESHAPED** — `Preempt-Providence/docs/specs/rp6-component-binding-review.md`. The reshaped v1 is a post-mint, journaled `component-bind` op over an extracted pure planner, landing anchors + the synthesized `derived` as one removable layer; non-seam/handler targets only; never mint runtime def prototypes (allow only an authored-prepared reference); exact-inverse undo; atomic pre-flight; mint-side consumer walk; runtime-only until promotion. **Owner Q1 decides** whether D-483 actually needs incremental binding creation; if not, the honest disposition is refusal. **UPSTREAM LANDED 2026-12-06:** the op is implemented (`docs/specs/component-bind.md`; `tests/unit/component-bind.test.ts` 20/20; trio green). The downstream still owns the `flatNodes` mapping, the topology pin, and `mirrorForest` parity.

**The resolvability constraint.** Resolution is path-scoped (self → descendants → path ancestors); a provider in a *sibling* pane cannot resolve, with or without the op. The pane forest must place the provider on the consumer's ancestor chain, a descendant, or the same node (duplex), and the assertion must run **after** the pipeline's `move` calls — `flatNodes` mints everything flat, then moves it into shape.

### Acceptance row

| # | Drive | Assertion |
|---|---|---|
| RP-6 | render a pane/stage forest whose node carries a **valid** `component` binding (`{reference, target?, value?}`), with the provider on the consumer's ancestor chain / a descendant / the same node (duplex), asserted **after** the pipeline's `move`s | the binding is carried: the provider/consumer edge resolves and the consumer's derived class/value is present in the emitted document. **Interim (until this tree adopts the op):** a component-bearing forest is refused by name before mint — never a silent drop. **Not claimed:** a sibling/cross-pane provider resolves (it cannot; resolution is path-scoped). |


## The component path — upstream 0.7.0 and `D-484`

`provident-ssr` 0.7.0 adds the `component-bind` op: it plans the SAME translate-shaped binding set on a LIVE node and
applies it as one removable node-local layer. The pipeline mints the forest with `layer-apply`, then binds each node's
`component` with a revision-scoped layer id; the main twin's `mirrorForest` does the same. `RP-6` drives a
provider/consumer pair (`zone-format` → `css.classes`) through the incremental path, and `TW-3` drives the mirrored twin.

## The state-resolution hot path — upstream `stateFrom` (`D-33`; the host half at `D-491`)

**Status: UPSTREAM LANDED 2026-12-07 in `provident-ssr@0.7.1`** (`D-492`). The package now memoizes a node's resolved
state; this tree pins `^0.7.1` and validates the cache with its own `PP_STATE_CACHE_VERIFY=1` arm. The finding's history
below — the uncached getter in `0.7.0` — is kept as the reading that asked for the patch; the host's own O(N²) use of the
same reads was fixed at `D-491`.

**The symptom the downstream reports (`DEFECTS.md` D-33, `BUG-REPORT.md` §3c).** A person's click renders a 206-node
graph with 41 dirtied nodes and a depth of 6–10; the click's CPU profile carries **53 ms in `stateFrom`**, while the same
switch through `provident.dispatch` is cheaper. The app's own work is 2–4 ms. This is not a data step and not a module's
cost: it is the runtime's tree-state resolution, re-derived on every read.

**The code.** `node_modules/provident-ssr/dist/core/node.js` (≈596):

```ts
get state() {                                 // a GETTER: every read recomputes
  const child = this.stateChildAnchor()       // anchors.find(...) — a scan, every read
  return this.stateFrom(child, 0, new Set())  // a fresh Set per read, then:
}
stateFrom(child, depth, seen) {
  const parentAnchor = linkOf(child).anchorsOf('parent')[0]
  if (target === 'rootNode' || target === 'contentNodes') return 'in-tree'
  if (target === 'component') return 'prototype'
  return owner.stateFrom(ownerChild, depth + 1, seen)   // walks the whole ancestor chain
}
```

It answers one question — does this node stand in the displayed tree (`prototype`/`unplaced`/`in-tree`/`destroyed`) — and
the supervisor reads it repeatedly per render: the dispatch paths (`supervisor.js:402/473/1478/1915`), the compile pass,
the diff and the emit. `isInTree` is `state === 'in-tree'`, so every separate `isInTree` read re-walks the same chain. No
read is cached, and each allocates a fresh `Set` and scans the node's anchors for its state child.

**Reproduction on this tree, and the host half.** A trusted CDP press on the demo's `#inc` (the counter button) profiled
**79.29 ms of `stateFrom` self time**. Caller attribution put most of it under `census` → `nodeState` → `authoredPropOf` →
`paneMoveCensusOf`: the lazy pane-affordance press capture built `paneMoveCensusOf(runtime)` on every press, and that turn
asked `authoredPropOf(…, 'id')` for every listed node — while `authoredPropOf` goes through `Runtime.nodeState`, which
appends a **whole-graph `census()`**. One census per listed node is O(N) censuses, i.e. O(N²) uncached `stateFrom` walks
on one click. `listTargets` also read `state` and `isInTree` (a second `state` walk) for every node, and `census` re-derived
state in four filter passes. **`D-491` fixes the host half:** the census reads the authored id off the listing's own
`propsId`/`cssId`; `listTargets` reads state once per node; `census` partitions the four closed counts from one read. The
same click profile after the fix measures **1.13 ms of `stateFrom`**.

The downstream's `element.click()` reproducer does **not** dispatch `pointerdown`, so its 53 ms is the engine's own render
path and not the host census above; a real human press pays both. The host half is worth a foundation row on its own (it is
O(N²) per press and grows with the graph), and it is fixed here.

**The fix that landed (0.7.1).** `dist/core/state-cache.js` is a monotonic module-global **structural epoch** over two
weak maps (`state` and `pathKey`). `Node.get state()` reads the cache under the current epoch, computes only on a miss, and
stores; the epoch is bumped (`bumpStateEpoch`) at the structural sites — link attach/detach/relink (`link.js:96/123/148`),
the node sites (`node.js:989/1751/2144`), the managed ops (`ops.js:77`) and the registry (`registry.js:332`) — so
attach/detach/reparent/component-resolution invalidate and content writes do not. `PP_STATE_CACHE_VERIFY=1` makes every HIT
recompute and throws on a mismatch (`state-memo.md` §4); `stateCacheStats()` and `resetStateCacheForTests()` are deep-import
test surfaces, not index exports. This is the fix shape this section asked for (per-node memoization under a structural
generation, with the state-child anchor's `pathKey` cached beside it), delivered upstream; no local patch of the package
(`D-5`, `D-52`).

**The validation at this head (`D-492`).** The targeted node suite under `PP_STATE_CACHE_VERIFY=1` — `Runtime` commands,
the render pipeline, the render surface and the press-census rows — is **37/37** with no cache mismatch (the full suite
under verification times out only in `theme-control`'s 5-second `ADV-TC-2`, because verification deliberately recomputes
every hit; the normal suite is green). The downstream's `npm run profile:click` (same app, Xvfb) moves from
**208 / 133 / 126 ms** at `0.7.0` to **146 / 74 / 81 ms** at `0.7.1` — the idle and immediate clicks are at or below the
~91 ms `provident.dispatch` reference. The app-side lever (node count/depth) remains the app's; the engine is no longer the
repeated-work cost.

**The rows.** `tests/unit/renderer-wiring/pane-move-census.test.ts` (`PMC-1`…`PMC-3`) pins the host shapes: the census
reads the listing's ids and never calls `nodeState`/`authoredPropOf` per node; `listTargets` takes one state read per node;
`census` derives its four counts from one state read per node. The engine's remaining reads are a live-profile subject, not a
node-suite one (`D-27`).

### `ClientAPI.apply` and the ancestor question (upstream, unreleased)

**Question.** When a node is modified through `clientAPI.apply`, are its ancestor nodes dirtied?

**Answer: no — not as ancestors.** `apply` builds a `state-slice` op; the engine's dirty set is the modified node
(`dirtied = [node.id]`, `markPass2(node.id)`) plus every **consumer** whose source/duplex binding resolves the written
name (the source/duplex anchor walk). Ancestors are not queued. The ancestor chain is in the compile **slice**
(`focusedSliceFor` prepends the parent path) because the slice is the compile's resolution universe and path context;
`compile(slice)` re-derives every member, so the ancestors were being *recomputed* without being *dirty*. Only two edge
cases dirty an ancestor: it is a consumer of the written name, or the write moves the node's wire/`pathKey` (then the
parent's `childOrder` genuinely moves).

**The upstream change (landed 2026-12-07, not yet released).** `Node.compileLocal()` now returns without rebuilding while
the node's `layers` array is element-identical to the snapshot its current `pass1` was merged from (the merge is a pure
function of the frozen `base` + `layers`). The ancestor chain stays in the slice as **context**; only the dirty node
re-merges pass-1. Upstream contract `docs/specs/pass1-freshness.md`, decision `PASS1-FRESHNESS-MEMO`, defect row
`PASS1-ANCESTOR-REMERGE`, red set `tests/unit/pass1-freshness.test.ts` PF-1..PF-9.

**What it does and does not buy.** It removes the redundant pass-1 re-merge on a tree built by repeated
`ClientAPI.apply` calls on an existing render (root rendered first, one render per level through the engine's own
microtask drain, no forced flush): existing-node re-merges per dirty node drop from `6-25` (the ancestor-chain size)
to `1`, the d9 build leg issues `12,802 → 511`, and a one-node content write goes `11 → 1` per apply — with
byte-identical emitted output (`docs/probes/pass1-freshness-2026-12-07.md`). The d9 build leg is ~6.5% faster.
It is **not** a wall-clock win: pass-1 merging was ~28ms of a ~1,590ms pass-2 on the stress pages, and the measured d12
fork-page pass-2 difference is inside the noise band (median 0.6%, `docs/probes/pass1-freshness-2026-12-07.md`). The
remaining ancestor-recompile cost is slice construction + reference resolution, not pass-1 — the parked R2 union
coalescing and the residual levers on the upstream `RUNTIME-FORK-PASS2-RATIO` row are the next owners.

**No local patch.** The change is upstream-only (`D-5`, `D-52`); this record is the downstream note. `0.7.1` on the registry
is unaffected; the memo is tagged upstream as **`v0.7.2`** (publish owed at this record's head).

## The pass-1 freshness patch — upstream `0.7.2` (`D-494`)

**Status: UPSTREAM LANDED 2026-12-07 in `provident-ssr@0.7.2`.** The patch is in `dist/core/node.js` only: a private
`pass1From` snapshot on `Node` and a freshness check at the head of `compileLocal()`.

**The repeat work it removes.** `Node.compile(slice)` calls `compileLocal()` on **every** slice member, and the focused
slice the host hands it is the dirty node plus its ancestor chain (and descendants). Each `compileLocal()` rebuilds the
whole pass-1 merge — copies of `base.props`, `base.css`, type/content/handlers and the derived plan — so a one-node write
re-merged an unchanged ancestor chain on every compile. The fix: `compileLocal()` first compares the node's `layers` array
with the snapshot its current `pass1` was merged from; if the two are element-identical (same length, same object
identities in order) it returns without merging. Every layer mutation in the engine is a push/splice/filter (length or
identity change) or an element replacement (identity change), and `base` is frozen, so **identity is the freshness key**;
the spec's rule is that a layer is never mutated in place — a new/replaced layer is pushed. The host's `state-slice` and
`layer-apply` writes go through the engine's layer sites, which comply; the full suite (including the pipeline's
incremental applies and `RP-*`) is the correctness witness.

**The controlled reading at this head.** A 40-deep chain (`translateLegacy` + `focusedSliceFor`, the slice = 41 members),
2,000 repeated `leaf.compile(slice, {focusNodeId})` calls after a 20-call warm-up:

| version | total (2,000 compiles) | per compile |
|---|---|---|
| 0.7.1 | 711.2 ms | 355.6 µs |
| 0.7.2 | 635.8 ms | 317.9 µs |

That is the patch's own subject: the unchanged ancestor chain no longer re-merges. The downstream's end-to-end
`profile:click` under Xvfb measured **178–189 ms first / ~100–106 ms idle/immediate on 0.7.1** and **182–189 / ~101–113 on
0.7.2** — no regression, but the click's ~90 ms read/IPC floor and run-to-run spread make it insensitive to a compile-local
win; the controlled focused-compile reading is the instrument for this patch. `PP_STATE_CACHE_VERIFY` from 0.7.1 is a
different cache (node `state`, `pathKey`), untouched by this patch; the pass-1 cache has no verification flag, and the
package's identity rule plus the full apply/render suite stand in its place.

### The IPC floor — native, foundation and renderer scheduling (2026-12-07 probe)

The downstream's *"get 90 ms"* is the client half's `ctx.call` (its `app.call`), so the probe measured that crossing directly
on the 0.7.2 app under Xvfb, idle, 20 samples per row (`Date.now` at send/reply in the realm; the broker journal's `at` in
main; both are host system time):

| call | round trip p50 / avg | realm→main | main turn (journal req→reply) | main→realm |
|---|---|---|---|---|
| `ctx.call('rag_get_document')` | **3.9 / 4.0 ms** | 3.0–3.2 ms | **0.0–0.2 ms** | 0.55–0.65 ms |
| `ctx.call('rag_list_documents')` | 4.0 / 3.9 ms | 3.1–3.3 ms | 0.0–0.1 ms | 0.75 ms |
| `ctx.call('rag_journal')` | 3.6 / 3.6 ms | 3.0–3.3 ms | 0.0–0.1 ms | 0.55 ms |
| `ipcRenderer.invoke` — `channel.journal` | **0.34 / 0.47 ms** | — | — | — |
| `ipcRenderer.invoke` — `security.get` | **0.6 / 0.68 ms** | — | — | — |
| `ipcRenderer.invoke` — `module.get` | **7.9 / 8.2 ms** | — | — | — |

**The native floor is sub-millisecond**: an `ipcRenderer.invoke` round trip is **0.3–0.7 ms**. The channel's `send` + reply
event path is **~4 ms**, and the broker journal puts the request and the reply in the **same millisecond** — the foundation
executor + module handler is **≈0 ms**. `module.get`'s 8.2 ms is mostly foundation work (the module census/store read) on
top of the same sub-ms crossing.

**The ~90–110 ms is renderer scheduling, not IPC or foundation.** A call issued together with a nav-row click (the open
path's own render) gave 5 samples: 3.9, 4.0, 5.2, 5.9 and **111.1 ms**. In the slow one the split was
**realm→main 4 ms · main turn 0 ms · main→realm 107 ms**, and a `setTimeout(0)` scheduled with the click fired at
**110.4 ms** — the renderer's main thread was blocked by the click's render, and the IPC reply waited in that same queue.
So the open path's cost is the renderer's render/paint, not the crossing; the crossing's idle floor is ~4 ms (channel) or
~0.3–0.7 ms (raw invoke), and the foundation handler is effectively free. The lever is renderer scheduling and render cost
(the 0.7.1/0.7.2 patches address compile-local work), not the IPC route.

## The R2 union pass-2 — upstream `0.8.0` (`D-496`)

**Status: UPSTREAM LANDED 2026-12-07 in `provident-ssr@0.8.0`.** A diff of 0.7.2/0.8.0 shows `compile-focus.js` added and
`node.js`/`resolve.js`/`supervisor.js` changed. `Node.compile`'s public options and `CompileResult` are unchanged.

**What the patch changes.** The supervisor's pass-2 now builds **one union slice per flush** (`unionSliceFor`) instead of
calling `focusedSliceFor` once per survivor: each survivor contributes its ancestor chain (inclusive) and subtree closure,
the provider universe is scanned once for the whole union, and the result is pinned by depth then id. The compile then runs
with a **union focus set** (`compile-focus.js`): a non-focus union member is resolution CONTEXT — it gates and terminates
arms but emits no output and pushes no `dropped` entry; consumption is **reachability-scoped** (a disjoint subtree cannot
supply a consume/drop reason); a `nonPlacementDirty` set separates placement-only dirty nodes from nodes with another
pending reason; and `Supervisor.takeSilencedWarnings()` exposes the focus-silenced warning count. The per-focus path (no
focus set) is byte-compatible.

**The readings.** The code rows pass on the 0.8.0 pin: the loaded full run read **3,439 passed / 2 skipped of 3,442**,
with its one red — `theme-control`'s 5-second `ADV-TC-2` — passing alone (**61/61**; it also passed in the pre-bundle run),
while the only expected reds were the stale bundle/boundary bookkeeping rows, now green. The downstream `profile:click` A/B under the same load (Xvfb, three
runs each) is **equivalent**: 0.7.2 **198 / 205 / 199 ms** first, **102–263** idle and **107–131** immediate; 0.8.0
**215 / 192 / 195** first, **111–135** idle, **104–115** immediate — no regression, but the click's small dirty set does not
exercise the multi-survivor pass-2 the union targets. A controlled **slice-build** reading on a flat synthetic graph
(unresolved `component` targets, so the universe pass runs): 2,000 nodes/1,000 survivors is **19.9 ms → 15.0 ms** per run
(union faster); 4,096/4,096 is **64.4 ms → 122.8 ms** (union slower — the single `pinOrder` sort over 4,097 members
dominates a flat graph whose per-survivor slices are two nodes). The slice builder is only one half of the pass-2 change;
the compile/emit focus-only arm is the other, and the upstream d12 reading (union slice build **1503.7 ms of 2377.9 ms**
vs union compile 247.9 ms; 4,216 per-survivor calls over 4,095 nodes) is the deep-graph case the patch targets. The
downstream's 206-node/41-dirty click is not that shape, so its end-to-end number is neutral and the suite is the
correctness witness.
