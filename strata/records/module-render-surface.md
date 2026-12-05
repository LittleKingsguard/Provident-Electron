# module render surface — FR-14 and the render-path clone boundary

**Status:** PARTIAL — the render-path clone is fixed (`D-455`), the persistent handle (`D-456`), current-runtime resolution (`D-457`), event-path apply/render turn (`D-458`), the singleton/mirroring apply (`D-461`) and the registration re-send fix (`D-462`) landed; the full dynamic forest-replacement surface remains open · **Date:** 2026-12-04 · **Source:** the user's clarification of *"the module has full control over the pane's internal render and the stage"* and the downstream's `foundation-requests/FR-14-module-render-surface.md` (its defect id is that repository's `D-23`; **this corpus's `D-23` is the unrelated group-set row**). **Recorded by `D-452`; no code moved.**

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
**What remains:** a full dynamic forest-replacement API; `ctx.graph` is still registration-time, and the event/handle path
is the supported live repaint surface. Object identity is not shared with the runtime node — use `ctx.node` for that.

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

## Touch points

`src/renderer/runtime.ts` (`composeContributions`, the constructor's stored envelope, `contribute`/`withdraw`), `src/shared/module-contract.ts` (`ClientHalfCtx` and the event/delivery callback signatures), `src/renderer/extensions.ts` (the callback ctx and the live handle), `src/renderer/renderer.ts` (`startModuleShape`, `composeModuleGraph`, the runtime contribution/patch path), `docs/guides/modules.md` (the render-surface limitation and the target contract).

## Risks / compatibility

- **The store crossings are not the subject** and keep their clone: a change there would be a second, unrelated boundary.
- **Reference merge risks aliasing** the authored envelope with the module's live forest; the fix must state ownership (the runtime's document is still the runtime's, and withdrawal removes only what the module added) before it lands.
- **A live handle is a capability**: it must be bounded to the module's own parent (FR-14 A-5) and must not become a second route to another module's nodes.
- **The engine's `children`/placement block stays**; the module submits a forest, never a raw child mutation.
- **No new bridge member and no new store verb** is implied by the minimal event-handle arm; the pane/stage surface is a later, larger step.

## Size / dependencies

Medium–large: the runtime composition boundary, the live-handle contract, the callback surface, the instance binding across recomposition, and the containment rows. The minimal unblock is the live event/delivery handle plus the render-path clone fix (MR-1..MR-5); the full pane/stage forest surface (FR-14 A-3/A-4) follows. **FR-14 remains a downstream request; `provident-ssr` and `provident-storeroom` are not modified (D-5).**

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[{"path":"strata/records/module-render-surface.md","d":"D-462","why":"the registration re-send and the event surface"}]}
```
