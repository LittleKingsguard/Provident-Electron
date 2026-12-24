# Writing a module — the contract, the two halves, and the declared capabilities

**What this is.** The implementer's guide to the module surface this app runs today: one JSON manifest, two optional
halves, the ctx each half is handed, and the twenty members a manifest may declare. It is a GUIDE and not an authority —
the contract is `src/shared/module-contract.ts`, its design is `docs/L2/module-system/` and `docs/L3/module-system/`, and
where the two disagree the code and the design pages win.

**The published contract.** From `provident-electron@0.1.2` the manifest types are a dependency-free package subpath:
`import type { ModuleManifest, ModuleCapabilities, … } from 'provident-electron/types'` (FR-20 §1a). A module author
outside this repository should prefer that import to a hand copy; the subpath re-exports this file's manifest block only.

## 1. What a module is

A module is a **manifest** — a JSON object with an optional main half (`entry`, a function-STRING) and an optional client
half (`client`, a function-STRING) — installed through `module.install`. The main half is compiled and run in the MAIN
process; the client half is delivered as data and evaluated in the RENDERER. Nothing else is a module: no file in the
app, no bridge route, no second store.

```json
{
  "name": "notes",
  "version": "1.0.0",
  "requires": { "modules": [], "app": "0.1.0" },
  "capabilities": {
    "tools": ["add", "export"],
    "listeners": [{ "address": ["notes"], "main": "function (address) { return { seen: address } }", "client": "note" }],
    "storage": [{ "name": "data" }],
    "families": [{ "root": "notes", "record": { "items": [] }, "durable": true }],
    "styles": [{ "id": "notes-sheet", "text": ".notes-row { color: var(--provident-ink) }" }],
    "keys": [{ "key": "Ctrl+Shift+N", "tool": "add" }],
    "dialogues": [{ "name": "export", "kind": "save" }],
    "services": [{ "name": "wiki", "endpoint": "https://wiki.example/api", "methods": ["GET"] }]
  },
  "entry": "function (ctx) { ctx.tool('add', function (args) { return { ok: true, args: args } }); ctx.tool('export', function () { return ctx.dialogue('export').open() }) }",
  "client": "function (ctx) { ctx.onDelivery('note', function (entry) { ctx.log('note', entry.outcome) }) }"
}
```

**THE CENSUS ROW CARRIES THE WHOLE DECLARATION SET** (`D-443`): whether a module is seeded from an artifact or installed through `module.install`, `module.list` and the renderer's registry/roster read the same `capabilities` — storage, families, styles, settings, dialogues, zones and the rest.

**Async tools.** A main-half tool handler may answer a promise. `ctx.tool('search', async (args) => …)` is awaited by
the executor's one door; the MCP `module:<name>.<tool>` call and its public alias render the settled value, a rejection
renders the closed `handler-threw` refusal (never an SDK tool-error), and a synchronous handler is unchanged — a value,
never a wrapped promise. A `keys` chord and a module menu item drive the same door; the chord's IPC reply awaits the
answer, and a menu click contains a late rejection rather than leaving it unhandled.

**The app's public names.** A module may add `capabilities.publicTools: [{tool, name}]` to publish one of its OWN
declared tools under the app's boot-owned namespace (`--app-namespace=rag` / `PROVIDENT_APP_NAMESPACE=rag`). The internal
`module:<name>.<tool>` stays the identity; `rag.query` is the same handler under the `module`+`code` gate. With no
namespace the mapping is refused `app-namespace-unset` and the internal tool still works (the example above declares none,
so it installs without a boot namespace); `provident.*` is refused
`foundation-tool`; one public name has one owner (`app-namespace-claimed`).

**Version ranges are comparison-only** (`satisfies`, `src/main/modules/resolver.ts`): `>`, `>=`, `<`, `<=`, `=` or an
exact `x.y.z` — **a caret or a tilde is not a range here**, and an unsupported spelling reads as *unsatisfied*, so a
manifest written with `^0.1.0` never activates. **The install gate.** `module.install`/`module.update` require the
**`module` and `code`** groups: a module carries executable code and is trusted-equivalent to `code`. The declaration is
checked in BOTH directions at activation — a declared tool the entry did not register is `declaration-overstated`, a
registration the manifest did not declare is `declaration-undeclared` — and nothing reaches the store before that
comparison.

**A row that did not load says why** (`D-463`). `module.list` projects the activation status beside each census row:
`status: {loaded, refusal?: {reason, subject}}`, read from the executor at the call. A deployed module whose `entry`
fails to compile answers `loaded:false` with `refusal.reason = 'entry-malformed'` (or `entry-threw`, an admission name,
or a resolver name), so an agent need not read the boot's stderr. The stored census record carries no status, and a
fresh install refused at the door still answers its verdict directly and writes no row (`D-315`).

**The sample module and the foundation's own modules.** `src/modules/demo` is the reference SAMPLE: the two terminal stage
pages and their cards (counter, echo, appearance). **The pane/zone management is FOUNDATION TOOLING, not sample content**
(`D-474`): `src/modules/workspace` authors the gutter pane, the inspector, the `gutter-zone` and the resizable target, and
ships in **both** builds beside the operator's `menus` module. The normal `npm run build` ships the sample too;
**`npm run build:foundation` excludes the sample from `dist/modules`** (`D-439`) and its verdict requires `menus` **and**
`workspace` — so a downstream prebuild keeps its panes, zones and resize affordances with nothing of the demo to uninstall.
The source stays authored and tested; a downstream's own modules live beside the foundation's two.
**A late full-stack module no longer takes the foundation's pane affordances with it** (`D-480`): when a module's client
frame re-loads the document, the grips, strips, drop overlays and collapse controls resolve the current element on their
first press, and only that element is wired. The client-only UI split the downstream once needed as a workaround is not a
requirement of the framework. **A downstream refresh takes the whole `dist/` tree, not only `dist/modules`**: the current
renderer and main bundle carry the pane/header behaviour, and an existing profile keeps the rows it already holds. The
build-and-verify checklist is `docs/guides/forking.md` §1.3.

## 2. The two ctxs — exact key sets

**Main half** (`MainHalfCtx`, nine keys):

| Key | What it is |
|---|---|
| `store` | **the host's own store** (`D-467`): the six data verbs read and write it through the channel's writer, so every write is a journaled turn; writes and store constraints are scoped to the declared addresses (§4, `D-468`); `listen(handle, addresses, name?)`/`register(handle, (address, name) => …)` install a scoped direct listener (`D-470`..`D-472`); a mutating verb during a delivery answers `reentrant-call` |
| `node(descriptor)` | the live `tree`/`clientAPI` handle for a pane/stage render descriptor; the main host runs a lazy root-only SSR runtime and answers for its own nodes (`D-453`, `D-454`) |
| `declare({kind:'listener', address, main?, client?})` | a listener at run time; `main` is a function-STRING or the live function the entry already holds |
| `tool(name, handler)` | one `module:<name>.<name>` registration; the handler is the door's at the turn. **It may be async** (`async (args) => …`, or any function returning a promise): the door awaits it and a rejection becomes the same `{status:'refused', reason:'handler-threw', subject, message}` a synchronous throw answers. |
| `service(name)` | a handle for a **declared** service (§5) — the call names a relative path, never a URL |
| `storage(name)` | a handle for a **declared** storage root (§4) — the path is relative, never absolute |
| `dialogue(name)` | a handle for a **declared** host dialogue (§4) — `open`, and the verb its kind carries |
| `events` | `emit(name, data, {quiet?})` / `on(name, fn)`: the module-to-module bus, namespaced to this module; `quiet` suppresses the pane/stage re-emission |
| `log(line, detail?)` | the module's own evidence, contained per module |

**Where a log line lands, stated** (`D-89`, `D-589`): the **main half**'s `ctx.log` reaches the main process's **stderr** as
`[provident-main] module: <name>: <line>`; the **client half**'s reaches the **renderer console only** — no process stream
carries it. A battery that greps the child's stderr sees nothing from a client half; read the renderer console through CDP
(`Runtime.consoleAPICalled`), and never read an empty stderr as "no events".

**Client half** (`ClientHalfCtx`, eleven keys):

| Key | What it is |
|---|---|
| `store` | **fifteen verbs**, each a **Promise**: a client store act is an e2e request the channel executes. `write`/`delete`, the four constraint verbs and the four listener verbs are **scoped to the module's declared addresses and its dependencies'** (§4, `D-468`/`D-470`); a direct store listener is installed at the module's own `module:<name>:store:<key>` handle with an optional handler NAME (`listen(handle, addresses, name?)`), and its handler is invoked `(address, name)`. A client with **no direct store** (the wire arm) answers the four listener verbs `client-registration-refused`, because a function cannot cross the wire |
| `node(descriptor)` | the live `tree`/`clientAPI` handle for a pane/stage render descriptor, bounded to the caller's own pane/template (`D-453`); on a runtime stage page, add `pageId` to resolve an authored id INSIDE that page (`D-504`) |
| `onDelivery(name, fn)` | the delivery table, keyed by the declaration's `client` name; the entry is `{turn, module, listener, outcome, address?, data?, refusal?}` |
| `action(name, fn)` | a named action in the renderer's one name → function table (this is what a tab template's `stage` names) |
| `graph({parent, nodes})` | authored nodes: during the client source's evaluation this is the static composed envelope; after evaluation, under an owned pane body/stage page, it is a render intent for the foundation pipeline (`D-483`) |
| `log(line, detail?)` | the module's own evidence |
| `call(tool, args?, policy?)` | the caller's OWN declared tool, answered by the executor's one door; another module's name is `call-foreign`, and a tool not in `capabilities.requests` is `call-undeclared`. **`ctx.call` NEVER LEAVES THE CALLER'S MODULE**: the event bus is the only inter-module channel (§3) |
| `events` | `emit(name, data, {quiet?})` / `on(name, fn)`, the same bus, on this half |
| `tabs` | the realm's tab record: `list`, `open(key, {target?,label?,id?})` for a declared template or a runtime row, `focus`/`close` by key or runtime row id, `update(id,{label?,target?})` for a runtime row; a foreign key is `tabs-foreign`, and no reorder member exists |
| `storage(name)` | the SAME declared root the main half holds, over the broker: the four verbs are requests, and the host keeps the jail and the grant |
| `render` | **the foundation render pipeline** (`D-483`): `pane(id).author(forest)`, `stage().author(forest)`, `mount`, `withdraw` and a dependent's `intercept` — modules author; the foundation applies incrementally and emits the lifecycle event. `render` is the compatibility alias. |

**A tab is a declared template, and a runtime row may carry a document** (`S-19`, `D-503`). `capabilities.templates`
authors the key, label, target page and stage action; `ctx.tabs.open(key)` opens that declared template's row.
**A runtime row** is opened under a declared key with module data:

```ts
const opened = await ctx.tabs.open('document', { target: 'doc-page-42', label: 'The Long Now', id: 'doc-42' })
if (opened.status === 'committed') {
  ctx.render.stage('doc-page-42').author(pageForest)   // mints the page shell if needed
  await ctx.tabs.focus(opened.id)
}
```

The row id is `<module>:<id ?? target>`; `ctx.tabs.focus`/`close`/`update` take that id, and `update` writes the
per-row label/target through the record (so `tab-has-title` still repairs an empty label to `'untitled'`). The
template's declared `constraint` is the authorization for a runtime target — a template with none answers
`tabs-runtime-unvalidated`, and malformed target/label/id answers `tabs-runtime-malformed`. `ctx.render.stage(pageId)`
authors the row's page; a page that does not stand is minted as a foundation shell under the stage, and the stage display
shows the active row's target. `ctx.render.stage()` with no page id resolves the module's active runtime row's target.
**The row/order/active state persists; the page shell is runtime and the module re-authors the active page on
activation after a restart.** Deactivation or a replaced source closes the module's runtime rows and withdraws their
pages. The remaining foundation note is `strata/records/fr06-dynamic-tabs-remaining-half.md`.

**The main SSR host.** The main half's `ctx.node` is backed by a lazy `provident-ssr` runtime under the DOM shim (`D-454`)
— the headless/digital-twin host, not a third visible render root. When asked, it can load and render the same graph
document for a twin (`ssrHost.render(envelope)` when asked); its `ctx.node` resolves only nodes in that host's own
document. A renderer `pane-rendered`/`stage-rendered` descriptor does not cross processes and answers `null` on the main
half. Use the client half's `ctx.node` for the renderer's pane/stage nodes. A host consumer can boot a different document
with `createSsrHost({ envelope })` or replace it with `ssrHost.render(envelope)`.

## 3. The declaration set

| Member | What it declares | The guide's page |
|---|---|---|
| `tools` | `module:<name>.<tool>` names the entry registers | §1, §3 |
| `publicTools` | `{tool, name}`: map one of the module's own tools to `<appNamespace>.<leaf>` (boot-owned namespace; `provident.*` never) | §1 |
| `listeners` | one address and up to two halves | §3 |
| `groups` | the module's own group id/label and the tools it admits | `docs/L2/mcp-surface/interface.md` |
| `panes` | `{paneId, head, body, zone?, width?, height?, constraints?, listeners?}` | §4 |
| `keys` | `{key, tool}`: a chord fires one of the module's own tools | §4 |
| `zones` | `{zoneId, size, axis?}` inside the stage | §4 |
| `templates` | a tab template `{key, stage, label, target, constraint?, listener?}` the client door instantiates | §2 |
| `services` | a declared external endpoint and its method allow-list | §5 |
| `storage` | a declared durable root | §4 |
| `dialogues` | `{name, kind:'file'|'save'|'directory'}`: the host's picker | §4 |
| `settings` | `{id, label}`: one section on the settings surface; its bodyless named handlers run the contributing module's actions (`D-505`) | §4 |
| `styles` | `{id, text}`: one CSS sheet the host composes | §4 |
| `families` | `{root, record?, durable?}`: a record family the host mints | §4 |
| `addresses` | the store address PREFIXES the module owns (and its `requires` descendants inherit) | §4.1 |
| `placeholders` | ids the module fills in the secure overlay's isolated graph | `docs/L2/secure-panels/interface.md` |
| `constraints` | a declared constraint pair (the broker's graph) | `docs/L2/module-channel/interface.md` |
| `requests` | the tools a CLIENT half may `ctx.call` | §2 |
| `app` | `{name?, appUserModelId?, icon?, loading?}`: the app name, Windows application user model id, icon and loading indicator a module brands while active | §4 |
| `tiles` | the nested tile tree: `{id, kind:'pane'\|'zone'\|'stage'\|'layout'\|'chrome', axis?, size?, minSize?, children?}` | §4 |

## 3.1 The render pipeline — author, intercept, and the foundation's apply (`D-483`)

**Modules author; the foundation renders.** The dynamic path is `author`, not a ClientAPI call:

```ts
ctx.render.pane('doc-nav').author([
  { type: 'button', css: { id: 'doc-42' }, content: 'The long now', handlers: [{ name: 'open', event: 'click' }] },
])
ctx.render.stage().author([{ type: 'div', css: { id: 'doc-title' }, content: title }, ...])
```

`author` records a render intent, emits `module:<owner>.render` on the module bus, and answers
`{ status: 'accepted', revision }`. It never calls `Runtime.replace` or `ctx.node(...).clientAPI.apply` to trigger a
render. `render(forest)` remains the compatibility spelling and delegates to `author`.

- **The foundation is the only writer.** It listens for the owner's render event, runs the dependency-gated
  interceptors, validates the final forest, and applies it to the space. The applied render is reported afterwards by
  the existing `pane-rendered` / `stage-rendered` event, carrying the descriptor and the applied revision; `ctx.node`
  resolves the live nodes.
- **The apply is incremental, not a document load.** The pipeline takes the previous roots back with the engine's
  `destroy` op, mints the new forest flat with `layer-apply`, and moves each non-root under its authored parent. No
  `Runtime.replace` and no `Runtime.loadEnvelope` stands on this path; one space is applied once per turn.
- **A dependent may intercept.** A module that declares the owner in `requires.modules` registers:

```ts
ctx.render.intercept('pane:doc-nav', (forest, context) => {
  return [...forest, { type: 'div', css: { id: 'beta-note' }, content: context.owner }]
})
```

  The foundation runs interceptors in activation/dependency order before applying. A module without the dependency edge
  answers `render-foreign`; a module cannot intercept its own space; a deactivation removes the interceptor and the
  owner's next intent applies without it.
- **`ctx.graph` is included.** A `ctx.graph` call during the client source's own evaluation is the static composition
  path (the existing envelope merge). A `ctx.graph` call made later, from a handler or an event callback, under a pane
  body or stage page the caller owns, is an authoring intent in the same pipeline and does not join the static
  composition list. A parent outside every owned space keeps the static path.
- **The DOM→handler argument rule** (`D-28`): a real event on a value-bearing control (`input`, `textarea`, `select`)
  passes the control's `value` as the handler's **first argument** (`args[0]`/`value`); a **contenteditable passes no value
  argument**, and a non-value event (a click) passes none either. A synthetic `provident.dispatch` passes exactly the
  arguments its request carries. Read `value` defensively — `String(value ?? '')` or the authored content — when the same
  handler serves a contenteditable or a click.
- **Ownership and refusals are values.** A foreign pane is `render-foreign`, an undeclared target is
  `render-target-unknown`, an id-less top-level node or a duplicate id is `render-node-unaddressable`, and an interceptor
  or render that throws is contained and logged with the previous paint standing. On deactivate (or a changed client
  source) the host withdraws every forest the module rendered.
- **`mount` takes the pane body or an authored descendant of it** (`FR-23` §3, `D-585`): a sub-group beside the pane's
  static controls is a lawful parent, and the mounted nodes are real graph nodes. A parent inside another module's tree is
  still `render-foreign`; a node no longer standing is `render-target-unknown`. A stage page is still mounted by its exact
  page id.
- **A dispatch can race a page re-mint; RETRY it** (`FR-23` §2, `D-585`): `provident.dispatch` resolves the target at its
  own turn, but a page composition can replace the node between `list_targets` and the call, answering
  `unresolved target: …` once. Poll the dispatch by `cssId` with a small bounded retry, exactly as you await a write's
  receipt — it is the consumer's obligation, stated here rather than discovered.
- **The main SSR twin mirrors the final forest.** The same intent's applied forest crosses the foundation's reserved
  `provident.render` control event; the lazy main-side `SsrHost.mirrorForest` mints the target in its own root-only
  document and applies the forest there. The twin starts on the first render intent, so a main-half `ctx.node` can read
  the mirrored rows; a renderer pane/stage descriptor still does not cross by itself.
- **Component bindings are carried.** Upstream `provident-ssr` 0.7.0 adds the `component-bind` op; after the flat mint the
  pipeline applies each forest node's `component` as one node-local binding layer, so `reference`/`target` bindings
  (including `css.classes` and the plain `props.<key>` targets the upstream v1 admits) resolve exactly as they do on the
  static translate path. The compatibility `module-render` host remains for the old test arms only; the app's `ctx.render`
  is the pipeline.

**The live handle is a read/paint surface, not the render trigger.** A `pane-rendered`/`stage-rendered` descriptor still
resolves through `ctx.node(descriptor)` to `{ nodeId, tree, clientAPI }`, and `clientAPI.apply` remains the legacy
in-place write for an existing node (the displayed apply mirrors to the twin). For a module-authored space update, author
a forest through `ctx.render...author` (or `ctx.graph` after evaluation); do not use the ClientAPI as the render trigger.

**Runtime pages reuse authored ids; the page is the lookup's scope** (`D-504`). Every document page may carry the same
`stage-rich` editor, so the global id index and `document.getElementById` answer the first/earlier page. Resolve the node
you authored with the page:

```ts
const handle = ctx.node({ kind: 'stage', module: 'my-module', template: rowId, nodeId: 'stage-rich', pageId: 'doc-page-42' })
if (handle !== null) {
  handle.clientAPI.apply(handle.nodeId, [{ targetProp: 'content', mode: 'replace', value: '…' }])
  // the DOM element is the UNIQUE wire id, not the duplicate authored id:
  const element = document.querySelector(`[data-node-id="${handle.nodeId}"]`)
}
```

The page-scoped handle walks only that page's subtree and returns the exact wire id. The authored ids are the module's
graph (handlers and selectors depend on them), so the foundation does not renumber them per page; use the handle's wire
id or scope the DOM query to the page element.

**The render event.** When a composition lands a module's pane or shows its stage, the host emits a module-targeted
`pane-rendered` or `stage-rendered` event with `{ kind, module, template, nodeId, revision }`. The module's own
subscription receives it and resolves the descriptor to a live handle. `template` is the pane id for a pane and the tab
template key for a stage; the handle is bounded to the caller's own pane/template and a node that no longer stands answers
`null`. The handle's `tree`/`clientAPI` accessors resolve the CURRENT runtime on every read, so a held handle survives a
later composition. Every handle for that graph exposes the SAME singleton `clientAPI`. A displayed apply mirrors the same
operation to an active main-side SSR twin (`D-461`).

**A model event gets a paint turn, and `quiet` opts out of it** (`D-461`, `D-500`). After a module-namespaced event is
delivered, the host re-emits a targeted `pane-rendered`/`stage-rendered` for every pane and stage page the emitter owns, so
a module that changed its model in an event handler has a guaranteed paint. A render event itself is never re-emitted (no
loop). If an event is model-only — a log, a corpus notice whose own listener already authors the next forest — pass
`{quiet: true}` as the third argument to `ctx.events.emit`; the payload still reaches every subscriber, but no pane/stage
re-emission is asked for. Without the flag the `D-461` behavior stands.

**The render-path `structuredClone` is gone** (`D-455`): `ctx.graph` is registration-time authored provident VDOM, and the
runtime merges it through a **container copy that preserves every function/live value by reference** — no store clone, no
uncloneable refusal. A contributed forest's closure survives. The runtime's node is a copy for document isolation, so when
you need the live node use `ctx.node(descriptor)` above; object identity is not the runtime node. Only the store/data
crossings clone.

**A tab template's `stage` is a builder ACTION, and its return contract is part of the declaration** (`D-25`): at
composition the host calls it ONCE with NO arguments (`fn(undefined)`), and it must answer the stage page's non-empty
page-id string. Anything else — a `{status}` object, `undefined`, an empty string, or a throw — is refused
`template-stage-not-a-page`: the template gets no stage-table entry and the module receives no `stage-rendered` event. The
action may do other work, but its return value is the page id and nothing else.

**Your `ctx.events.on(...)` handlers outlive a registration re-send.** The `IPC_READY` handshake re-delivers an active
module's full registration frame; an unchanged `client` source is not re-evaluated and is not bumped, so its subscriptions
are kept. The event surface is withdrawn only when the source text changes or the module is withdrawn (`D-462`).


## 4. The declared capabilities, one paragraph each

- **App branding and the loading indicator** (`D-497`, `D-498`, `D-602`). A module may declare `capabilities.app`: `name` (1–64 characters,
  no control characters), `appUserModelId` (1–128 characters, a reverse-DNS-shaped id with no whitespace — the Windows
  taskbar/notification identity, applied with `app.setAppUserModelId` and a no-op off Windows), `icon` (a `data:image/png|jpeg|webp;base64,…` URL) and `loading`
  (`{label?, delayMs?, minVisibleMs?, fadeMs?, animation?}`). `animation` is the CSS `animation` SHORTHAND applied to the
  foundation's loading ring, e.g. `pulse 1.2s ease-in-out infinite`; the `@keyframes` it names travel through the module's
  ordinary `styles` declaration (one CSS door, still bounded and `url()`/`@import`-free), and an omitted shorthand leaves the
  foundation's default spinner. A module may also restyle the ring itself by targeting
  `#app-name[data-loading="true"]::after` from its own sheet. While the declaring module is active, the foundation applies the name to
  the OS process name, the window title and the in-bar `#app-name`, and the id to the Windows Application User Model ID
  (`app.setAppUserModelId`; no-op off Windows); the icon reaches the in-bar mark and the OS
  window/dock. **One global name, id and icon**: the LAST active module in the resolver's `order` that declares `capabilities.app`
  wins, and deactivating it reverts to the standing declarer (or to the foundation's own name/`com.provident.electron`
  id and no icon when none stands). The
  module never writes the bar itself — both halves read the same capability, main applying the process/window half and the
  renderer painting the authored node. **The loading indicator is the foundation's, its motion the module's**: the renderer's activity counter
  brackets every data call (`ctx.call`) and every render apply, shows the module's ring in `#app-name` only after
  `delayMs` of sustained work (a fast turn never flickers), keeps it visible at least `minVisibleMs`, then fades over
  `fadeMs`. **The bar ring is global; a pane or stage also gets its own mark** (`D-499`): each render-space apply names the
  pane body or stage page it writes, and a target whose apply took at least `delayMs` carries
  `data-space-loading="true"` for `minVisibleMs`. The foundation's mark is an inset outline pulse; a module may replace it
  from its `styles` sheet with `[data-space-loading="true"] { animation: … }`. Because an apply is synchronous, the ring is
  painted AFTER the block (the browser cannot animate mid-block), so it marks a slow render rather than a mid-render
  spinner; an awaited apply (or the bar's `ctx.call` bracket) shows during the wait. A malformed declaration is refused
  `app-malformed` at admission.
- **Menu options.** The app's menus are a PANE, not a native menu (`C-6`). A module may add its own `.menu-item` nodes
  under one of the pane's four slot ids — `menu-file`, `menu-edit`, `menu-view`, `menu-window` — through `ctx.graph`, but
  **only if it declares the `menus` module in `requires.modules`**; a contribution without that dependency, naming another
  module's tool, or naming a tool the manifest did not declare is refused by the realm and named in the log. The item's
  action is the module's OWN tool: set `props.role` to `module:<name>.<tool>`; a trusted click invokes it through the
  executor's door under the `module`+`code` gate, while an agent's equivalent is the tool call itself (`D-449`).
- **Storage.** `ctx.storage(name)` names a root the manifest declared; the host places `<userData>/modules/<module>/<name>`,
  jails every relative path (segment grammar, depth, symlink containment), bounds the body at 1 MiB and the listing at
  10 000, and answers a refusal by name. The four verbs are `read`, `write`, `list`, `remove`; an absent file answers
  `text: null` and a missing removal `removed: false`. **The client half reaches the same table** (`D-426`): the verbs are
  broker requests, so the host keeps the jail and the grant, and a deactivated module answers `storage-withdrawn`. **No
  per-root quota** (`D-424`): the disk policy is the bound.
  **A refusal is a RESOLVED VALUE, never a rejection** (`FR-22`, `D-585`): `write` resolves `{status:'answered', bytes}` or
  `{status:'refused', reason, message}`, and the body bound's refusal is `storage-body-refused` (the same shape every verb
  answers). Await the receipt and check `status`; a `.catch` over `write` sees only a thrown host fault, never a refusal. A
  write is now **temp + fsync + rename** inside the jail, so a crash mid-write leaves the old file or the new one — never a
  truncated live record.
  **There is no main-half family write** (`D-585`): `ctx.store.write` on the main half is address-scoped, so a durable
  main-half record belongs in the module's `ctx.storage` root or is written from the client half's `ctx.store`; a family
  root at another tier is refused `declared-tier` with the two tiers named. Writing it from the wrong half is a call error,
  not a capability to add.
- **Families.** `{root, record?, durable?, authority?}`: the host mints `[root]` with one repair, at `mem` by default
  beside `zones`; `durable: true` asks for `file`, lawful only where the register is `file`, and a host that cannot place
  it **skips and names** the family rather than minting a `mem` one (`D-423`). `authority` is `module` (the default) or
  `module+agent` (`D-469`): the agent **reads** any family through `provident.data.read`, and its `write`/`delete` reaches
  the root only when the declaration admits it — otherwise `read-only`. An omitted `host` follows the ROOT (`D-469`): a
  path at or under a realm-declared family root crosses to the realm without naming `host`, while an explicit `host` always
  wins. A `mem` family is written at `tier: "mem"` (the data tool's default tier is `file`). The family lives in the
  REALM store (the one a client half writes with `ctx.store`), and the host's repair remains the module's, so an agent write
  still meets the family's declared constraint.
- **Declared store addresses** (`D-468`). `capabilities.addresses` is a list of address PREFIXES the module owns: the
  addresses and their descendants are its own data for `ctx.store.write`/`delete` and for store constraints, on BOTH
  halves. `capabilities.families[].root` contributes `[root]` to the same set, and a module that `requires` another
  inherits that module's declared addresses (transitively, over the resolver's acyclic graph). A write outside the set is
  `store-foreign`; a constraint pair outside it is `constraint-foreign`; a malformed declaration is `addresses-malformed`.
  **A module that declares nothing owns no store data** — declare what you write, or keep the data in `ctx.storage`.
  Reads are not scoped. The host tracks the pairs a module creates and removes them when the module is deactivated (or its
  source replaced), so a module-installed shape cannot outlive its module.
- **The main store, from the main half** (`D-467`). `ctx.store` on the main half is the host's own store (the profile
  store, the one the app's records and the module registry live in). Reads are direct; `write`/`delete`/`addConstraint` go
  through the channel's writer, so they are journaled turns and their deliveries fire like any other write. Three bounds:
  - **Listener verbs install a DIRECT store listener** (`D-470`/`D-472`): `listen(handle, addresses, name?)` and
    `register(handle, (address, name) => …)` at the module's own `module:<name>:store:<key>` handle over its declared
    addresses; a declaration handle, another module's namespace or a foreign address is refused. The handler name tells
    the module which listener fired. The declaration path (`capabilities.listeners`, `ctx.declare`) remains the route for a
    listener whose main body is the store's delivery, and `ctx.onDelivery` is the client side of that path.
  - **No re-entrant turns**: a mutating verb called from inside a delivery (a listener body) answers `reentrant-call`;
    a tool handler's and an activation's writes are ordinary turns.
  - **Writes and constraints are scoped to the declared addresses** (`D-468`): `write`/`delete` outside `addresses`, the
    families' roots and the required modules' addresses answer `store-foreign`; a constraint pair outside the same set is
    `constraint-foreign`, and a `module:`/`family-` pair id is `constraint-id-refused`.
- **Store listeners on your own data** (`D-470`..`D-472`). A module may ask for a store listener on the store it holds: the
  main half on the host store, the client half on the realm store. The handle is the module's own
  `module:<name>:store:<key>` (the `#`-spelled declaration handles and `family-` repairs are not its to take), and every
  watched address must lie in its effective scope (§4). **`listen(handle, addresses, name?)` accepts a HANDLER NAME**
  (default: the handle), and the function passed to `register` is invoked as `(address, name)` — so one handler, or one
  module with several listeners, can tell which listener fired. **The store's body is the CHANNEL's, not the module's**
  (`D-471`): the host registers a body that publishes the module event `store-changed` with `{handle, name, address}`, and
  the module's handler is a BROKER subscription to that event — the store never holds the module's function. A write then
  fires at the store's delivery instant, the broker delivers the event, and the handler may author through `ctx.render...author` to repaint; a
  direct `provident.data.write` to the module's declared data therefore repaints through the channel, not around it. A
  client with no direct store (the wire arm) cannot cross a function and answers `client-registration-refused`. The
  listeners are removed on deactivate and on a changed client source, beside the constraint pairs.
- **Store constraints on your own data** (`D-466`). A client half may `addConstraint(pair, body)`, `removeConstraint(pair)`,
  `constraintOn(pair, body)` and `constraintOff(pair, body)` against the realm store, but only where the data is its own:
  every address in the pair must lie under one of the module's declared addresses (its `capabilities.addresses`, a
  family's `[root]`, or a required module's declared addresses — the same effective set the writer is bounded by; `D-468`).
  The pair's `id` must be one the module created (enable/disable/remove are bounded to those), and it may not enter a
  foundation namespace — a `module:` listener
  handle or a `family-` host repair is refused `constraint-id-refused`. A foreign address is `constraint-foreign`; a pair the
  store rejects is a `constraint-malformed` value. The four listener-registration verbs stay the foundation's (`ASM-MC-1`):
  a constraint body is the module's own function on its own addresses, which is not the listener-handle impersonation that
  rule refuses. `constraints()` remains a read of the store's pairs.
- **Styles and the token set.** `{id, text}` is CSS the host composes into one `<style>` node per sheet, per activation.
  The foundation publishes four custom properties — `--provident-surface`, `--provident-card`, `--provident-line`,
  `--provident-ink` — on `:root` and redefined by the dark arm; **an imported theme is a declared sheet that sets the four
  in both arms** (`D-425`). There is no client-side style route: the sheet is the census's.
- **Keys.** `{key, tool}`: the chord is canonicalized (one modifier order, letters upper-cased, `Ctrl++` = `Ctrl+=`), must
  be modified or a function key, must not be a **reserved** chord (the foundation's four `Ctrl+0`/`Ctrl+=`/`Ctrl+-`/`F11`,
  the shell/destructive roles, the content roles), and `tool` must be one of the module's OWN declared tools. A bad key is
  **dropped and named** and the module still installs. **The agent has no key press**: its equivalent is the action —
  `module:<name>.<tool>` (under the `module`+`code` gate) or `provident.window` (`D-432`, `D-436`).
- **Panes and zones.** A pane declares three node ids (`paneId`, `head`, `body`) and optionally a `zone`; the renderer's
  map answers the node id, the container's authored `props.pane` makes it answerable. **A pane whose `zone` is outside the
  composed set is dropped and named `pane-zone-undeclared`** at the composition, and a later carrier's zone seats it on
  the next composition (`D-434`). A zone declares `{zoneId, size, axis?}`: `horizontal` arranges panes side by side.
- **Tiles — the layout authority** (`D-510`, `D-526`). `capabilities.tiles` carries nested tile roots and is the ONE
  layout authority: panes, zones, stages and chrome lanes are tile kinds. A tile's `size` is its length on the PARENT's
  axis and it spans the cross axis; defined sizes claim first, undefined siblings split the remainder, and a share below
  `minSize` takes the minimum while the parent overflows (scrolls) rather than squeezing. `kind: 'chrome'` names a resize
  or collapse lane and its thickness. The host writes every tile's box through the graph, so each tile is visible to
  `provident.dispatch`, `get_rendered_html` and `get_markdown`; a structural change at runtime re-drives the paint, and a
  zone, stage or occupied lane the tree does not name is refused by name. The foundation's own `tiles` module declares the
  window tree; a downstream that authors its panes itself still inherits that tree unless it declares its own.
- **Dialogues.** `{name, kind}`: `file` picks files and the handle **reads** them; `save` picks one path and the handle
  **writes** the operator's chosen path; `directory` picks one directory as a ROOT and the handle **lists** a relative
  path inside it. The operator's pick is the grant; a path outside it is refused, never followed (`D-413`, `D-420`,
  `D-421`).
- **Settings.** `{id, label}`: one framed section on the settings surface, filled by the module's own authored nodes
  (`D-408`). The module's fill region is a PINNED authored id and its one spelling is
  `settings-<module>-<id>` (`C-21`): contribute under that parent, and nowhere else — a fill outside the pinned regions
  (or the foundation's four) is skipped by name. The section frame's own id is `settings-section-<module>-<id>`. The host
  pins no value store: the control and its handler are the module's, and the section is the frame the host composes.
  **A contributed control's bodyless named handler is resolved in the operator graph against the CONTRIBUTING module's own
  action table** (`D-505`): register the action with `ctx.action(name, fn)`, author the control with
  `{name, event}` and **no `body`**, and the operator's act runs that action with the module's own `ctx`/store. A same-name
  action from another module is never reached. **A `body` on the handler is the module's own and the host never replaces
  it** (`D-507`): a placeholder body (even `function (ctx) { void ctx; }`) shadows the action and makes the control inert;
  the host warns by node and name. The host shows a refused/rejected answer or a throw on the section's line
  `settings-status-<module>-<id>` (a success clears it). The action's `ctx` is the module's MAIN graph, so it cannot paint
  the isolated fill's own status node through `ctx.tree`; use the returned value for the host line and the module's main
  graph for its own UI. The security controls remain host-only, and the agent still cannot dispatch the operator graph. A
  **runtime** fill through
  `ctx.graph({parent: 'settings-<module>-<id>', …})` re-enters the pane's fill turn (`D-506`), so the action install runs
  after the late nodes stand; a foreign module's fill of that region is refused.

## 4.1 Recommended store patterns

The store is a **guarded register**, not a database you mutate behind its back: a module declares the addresses it owns
(`capabilities.addresses`, or a family's `root`), and it may then **seed** its records once, **guard** their shape on every
write, **listen** to its own data through the channel, and let its pairs leave when it does.

**Two crossing rules, stated** (`D-80`, `D-85`, `D-589`):

- **A store VALUE admits no `null` member.** The value vocabulary is the storeroom's — strings, booleans, finite numbers,
  plain objects and arrays. A record with a legitimate null is written as a **JSON string leaf**
  (`ctx.store.write([…], 'file', JSON.stringify(record))`, read with `JSON.parse`) or the member is omitted; a null member
  is refused `value-not-admitted` (`ValueRefusedAtBoundary`), by value or address.
- **A refusal is printable.** A refusal that crosses a *throwing* seam is rethrown as an `Error` naming the status, its
  message and the address (the original rides as `.refusal`/`.cause`), so `'… threw: ' + error` names the cause. A refusal
  returned as a **value** is a plain object: log `answer.reason`/`answer.message`, never the object itself (a direct-store
  refusal also carries a `toString`). A `realm-timeout` is a **transient** — `retryable:true`: a read may be repeated, a
  write must not be retried blindly because the abandoned act may have landed; read it back first.

### Declare the data first

```json
{
  "capabilities": {
    "addresses": [["notes"], ["notes", "index"]],
    "families": [
      { "root": "corpus", "record": { "version": 1, "items": [] }, "authority": "module+agent" }
    ]
  }
}
```

- `addresses` are PREFIXES: `["notes"]` owns `["notes"]` and everything beneath it. `["notes","index"]` is listed for
  emphasis only — the first entry already covers it.
- A `families` entry contributes `[root]` to the same scope and asks the host to mint it with its `record` — the shortest
  way to **initialize** a record (the host's `family-<module>-<root>` repair writes the record at the registration
  instant).
- `authority: "module+agent"` lets the agent write the family through `provident.data.write`; without it the family is
  module-only and the agent's write answers `read-only`.

### Initialize and shape a record with a constraint

This pair does both: absent/wrong at the registration instant → the repair **writes** the seed; wrong at a later write →
the write is **refused** (a write-instant repair has no write route). The previous record stands.

```js
function (ctx) {
  const seed = { version: 1, items: [] }
  const isPlain = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
  const pair = { id: 'notes-shape', address: ['notes'] }

  const shape = (context) => {
    // A write BENEATH the root is the module's own member write; this pair owns the ROOT's shape.
    if (context.address.length > 1) return true
    const held = context.value
    if (isPlain(held) && held.version === 1 && Array.isArray(held.items)) return true
    return {
      message: 'the notes record must be { version: 1, items: [] }',
      repair: (repair) => 'write' in repair
        // ONLY the registration instant carries this route. The write joins the same commit.
        ? { ok: true, op: repair.write(['notes'], 'mem', seed).op }
        : { ok: false, message: 'the notes record does not stand, and a write instant cannot re-seed it' },
    }
  }

  // addConstraint is async on the client half; the registration instant evaluates the pair and seeds the record.
  ctx.store.addConstraint(pair, shape).then((identity) => {
    if (identity && identity.status === 'refused') ctx.log('notes-shape', identity)
  })
}
```

**The three outcomes.** `true` is the only pass. `{ message, repair }` is a repairable violation; the repair may answer
`{ ok: true, op? }`, `void`, or `{ ok: false, message }` (the attempt fails). `{ message }` is an unrepairable violation.
Any other return is read as `{ message }`, so a bare `{ repair }` is never seen.

**A store VALUE is a string, a boolean, a finite number, a plain object or an array — never `null`** (`D-565`, D-80). A
record whose shape legitimately holds a null (an open bundle's `preImages`, a cleared field) cannot be written as a store
value — the write is **refused**, and only a JSON **string leaf** lands. Keep a nullable member out of the stored record
(omit it, or store a sentinel the reader maps to null), or carry the whole record as a string (`JSON.stringify` on write,
`JSON.parse` on read); the same wall awaits any module with a nullable record shape. **A refusal is a VALUE and, since
`0.1.12`, a thrown one is also printable**: the crossing rethrows a non-`Error` refusal as an `Error` whose message names the
status, the refusal's message and the address, with the original object on `.refusal` — so `'… threw: ' + error` reads, and a
catch can still test `.refusal.status`.

**A guard, not a transform.** A constraint cannot rewrite a value at a write instant; it can accept it or refuse it. If a
write must be coerced, write the shaped value yourself and let the pair guard it.

**How a refused write looks.** The STORE's own verbs are the store's: a constraint refusal crosses as the store's thrown
`{ status, message, log, address }` (a rejected Promise on the client half), not as a `RefusalName` value. Wrap a write in
`try`/`catch` (or `await`/`catch`) when a guard may refuse it:

```js
try {
  await ctx.store.write(['notes'], 'mem', { version: 1, items: [] })
} catch (error) {
  ctx.log('notes write refused', error && error.message)
}
```

Everything the module's OWN doors answer — `ctx.store.addConstraint`, `constraintOn/Off`, `removeConstraint`, the listener
verbs, `ctx.call`, `ctx.render`, the storage/dialogue/tabs doors — is a value naming its subject.

A member guard is the same idea at a member address:

```js
ctx.store.addConstraint(
  { id: 'notes-items', address: ['notes', 'items'] },
  (context) => Array.isArray(context.value) ? true : { message: 'notes.items must be an array' },
)
```

### Suspend, re-arm, remove

```js
await ctx.store.constraintOff(pair, shape)   // the pair's element is not evaluated on the next write
await ctx.store.constraintOn(pair, shape)    // re-arm; a re-arm is a registration and may deliver its repairs
await ctx.store.removeConstraint(pair)       // remove the pair
```

`constraintOn`/`constraintOff`/`removeConstraint` act only on pairs the module created, and only within its declared
addresses; the host's `family-` repair is not the module's to take (`constraint-id-refused`). A module's pairs and
listeners are removed on deactivation and on a changed client source, so a shape cannot outlive the module that installed
it.

### Listen to your own data, through the channel

```js
function (ctx) {
  const handle = 'module:notes:store:notes'
  ctx.store.listen(handle, [['notes']], 'notes-changed')
  ctx.store.register(handle, (address, name) => {
    if (name !== 'notes-changed') return
    // The handler runs INSIDE the store's delivery: schedule the read/repaint after it settles.
    Promise.resolve().then(() => ctx.store.read(['notes'])).then((held) => {
      ctx.render.pane('doc-nav').author(rowsFrom(held))
    })
  })
}
```

- The store's body is the **channel's**; the module's handler is a broker subscription to `store-changed` and receives
  `(address, name)`, so one handler can serve several listeners.
- The listener is scoped to the declared addresses. It fires for the agent's `provident.data.write` to a
  `module+agent` family, for the module's own writes, and for any other writer at those addresses — repaint, do not
  write the store from the handler (schedule it, and guard against loops).
- The four listener verbs answer `client-registration-refused` on a client with no direct store (the wire arm): a
  function cannot cross the wire. The declaration path (`capabilities.listeners` + `ctx.onDelivery`) is the channel's
  main-store delivery and remains available.

### The main store, from the main half

```js
function (ctx) {
  const held = ctx.store.read(['notes'])          // direct read of the host store
  ctx.store.write(['notes'], 'mem', { version: 1, items: [] })  // journaled turn through the channel
  ctx.store.listen('module:notes:store:main', [['notes']], 'notes-main')
  ctx.store.register('module:notes:store:main', (address, name) => {
    // main-process reaction; a repaint of the visible window needs the client half's listener + `ctx.render...author`
  })
}
```

The main half's store is the channel facade: writes are journaled turns, the four listener verbs are the same scoped
path, and a mutating verb inside a delivery answers `reentrant-call` rather than re-entering the turn. The main half's
listener body runs in the main process; use the client half's listener when the repaint is the point.

### The agent, the family, and the repaint

Agent: `provident.data.write({ path: ["corpus"], value: { version: 1, items: [] }, tier: "mem" })` — omit `host` and the
root decides (the family is a realm root); `tier: "mem"` matches a `mem` family (the data tool's default tier is `file`).
The module's family record, its shape pair, and its `store-changed` listener complete the loop: the write is guarded, the
listener fires through the channel, and `ctx.render...author` repaints through the foundation pipeline.

## 5. A declared service — connecting to an external app

**The capability lands once, so a production app connects by a MODULE CHANGE** (`D-350`, `C-17`): the manifest names the
services, the host resolves them, and no foundation edit is needed to add a connection.

```json
"capabilities": { "services": [{ "name": "wiki", "endpoint": "https://wiki.example/api", "methods": ["GET", "POST"] }] }
```

```js
ctx.service('wiki').request({ method: 'GET', path: '/pages/home' }).then(function (answer) {
  if (answer.status === 'answered') ctx.log('wiki', { code: answer.code, body: answer.body })
  else ctx.log('wiki', answer.reason)          // a Refusal, by name
})
```

| Rule | What it means |
|---|---|
| **The declaration is the allow-list** | `ctx.service(name)` resolves against `capabilities.services[]`; a name the manifest does not carry is `service-unknown`, and **there is no URL position** in the call |
| **The path is relative** | it cannot begin `//` or carry a scheme, and after the host joins it to the endpoint its **origin must equal the endpoint's** — otherwise `service-path-refused` |
| **No redirect is followed** | a 3xx answers `service-unreachable` naming the status, so a declared endpoint cannot hand the connection to an undeclared one |
| **Two bounds** | one 10-second timeout (`service-timeout`) and a 1 MiB answer body (`service-body-refused`); a non-2xx is an **answer** (`code`), the caller's to read |
| **One inverse** | one aborter per activation, aborted first at deactivate; an in-flight request answers `service-aborted` |

**Admission refuses a declaration by name**: `service-malformed` and `service-endpoint-refused`. **And the two refusals a
fork should know** (`D-430`): there is **no `service` gate group** (the capability is reachable only from an entry, which
`module`+`code` already gate) and **no client-half service route** (egress stays where the process and the aborter are; a
client half calls its own main tool through `ctx.call`). The door is **not a sandbox**: an undeclared `fetch` remains
possible; the manifest review is the control.

**A service may also carry a `lifecycle`** (`D-599`, FR-25): `command`, `args`, `cwd`, `env`, `ready`, `stop`, `restart`
and an allocated `port`. The host starts it only when the operator **enabled and approved** it in
`provident-services.json`; the override there can replace the checks, redirect the same paths/methods to a remote endpoint,
or replace the command. The module reads `ctx.service(name).state()` and hears `service-ready`/`service-exited`/
`service-stopped`/`service-refused` on its own event bus; a request before ready is `service-not-ready`. The operator's
page is `docs/guides/services.md`.

**A per-call identity (`auth: 'host-capability'`, 0.5.0).** A service that must know *who* called declares
`auth: 'host-capability'` and the closed request `capability: { audience, scope, keyIdRef }`. The **operator's** service-level
snapshot carries the allowlist and the host-computed digest; `capture` and the operator's vault `auth` are refused beside
the mode. The handler receives the invocation as its **additive second argument** and passes it on the request:

```js
ctx.tool('save', function (args, invocation) {
  return ctx.service('gnosis').request(
    { method: 'POST', path: '/documents', body: JSON.stringify(args) },
    { invocation },                       // the one handle this call may use
  )
})
```

The host signs a short-lived token from that live handle and sends `Authorization`, `X-Provident-Module` and
`X-Provident-Correlation`; a request with no handle (a listener, a delivery, a client-half call with no window session) is
refused `service-invocation-required`. The second argument also carries the trusted `groups`, `sessionExpiresAt`,
`mutatingToolNames`, `localOrigin` and `boundary` (`ui`/`mcp`/`internal`/`system`) when the composition supplies them; none is
read from module args (`D-628`). The handle is opaque, single-use, module-bound and discarded at the handler's settle —
never retain, serialize or replay it. The bridge's `401` is an ordinary answer (`code: 401`). `ctx.service(name).state()`
is still the module's view; the operator's is `window.provident.services.status()`. **The bridge itself is not a module**:
it is the host-spawned script (or the external process on the control endpoint); its full contract is
`docs/guides/capability-bridge.md`.

**Authored DOM handlers see their event** (`D-629`, FR-29): a value-bearing control still receives its value as `args[0]`; the
renderer appends a frozen event view (`type`, `key`, `code`, `isComposing`, modifiers, `preventDefault()`, …) as the **last**
argument. A page apply whose target no longer stands emits `render-refused {space, reason:'render-target-unknown', subject}`
instead of minting at the mount root (`D-629`, FR-25).

## 6. What a module must never do

- **Never name the bridge's spellings**: `window.provident`, `globalThis.provident`, `window["provident"]`,
  `ipcRenderer`, `contextBridge`, `ipcMain`, `webContents` — the source is refused `host-api-token` at install. **THE BARE
  WORD `window` IS LAWFUL**: it is legitimate UI text (“Content-window template”) and a client half's own DOM global; the
  scan refuses the bridge names, not the word. **AND THE SCAN IS NOT A SANDBOX**: a computed member, `globalThis['provident']`
  or a dynamic `import()` evades any textual list, so the install gate is the control — the honest posture, not a false
  boundary claim.
- **Never keep a second record or a second store**: the store is the app's one instance (one per host), and the client
  half's `store` is the realm's.
- **Never compose a URL at a service call** or an absolute path at a storage/dialogue call.
- **Never bind a reserved or bare key**, or a key to a tool the manifest did not declare.
- **Never call another module's tool**: `ctx.call` is the caller's own; the event bus is the inter-module channel.
- **Never hand-write DOM**: authored nodes are graph data; `css.style` takes CSS TEXT or an OBJECT, and since `0.6.2` both
  land.

## 7. The refusal vocabulary a module author meets

**Install / admission:** `host-api-token`, `declaration-overstated`, `declaration-undeclared`, `foundation-tool`,
`module-duplicate`, `request-malformed`, `request-undeclared`, `app-namespace-unset`, `app-namespace-claimed`,
`app-namespace-malformed`, `public-tool-malformed`, `public-tool-claimed`, `family-malformed`, `style-malformed`,
`settings-malformed`, `addresses-malformed`, `app-malformed`, `entry-malformed`, `entry-threw`, `dependency-cycle`,
`dependency-unsatisfied`, `application-version-unsatisfied`.

**Doors and the store:** `tool-unknown`, `handler-threw`, `reentrant-call`, `no-store-host`, `client-registration-refused`,
`store-foreign`, `listener-handle-refused`; the broker ordering constraints' `constraint-malformed`,
`constraint-duplicate`, `constraint-unknown`, `constraint-unrequired`, `constraint-cycle`, `constraint-ambiguous`; the
store-pair scope's `constraint-foreign`, `constraint-id-refused`; the `service-*` names (§5); `storage-malformed`,
`storage-unknown`, `storage-unavailable`, `storage-path-refused`, `storage-body-refused`, `storage-limit-refused`,
`storage-withdrawn`, `storage-failed`; `dialogue-malformed`, `dialogue-unknown`, `dialogue-unavailable`,
`dialogue-kind-refused`, `dialogue-limit-refused`, `dialogue-path-refused`, `dialogue-body-refused`, `dialogue-failed`,
`dialogue-withdrawn`; `key-malformed`, `key-reserved`, `key-tool-undeclared`, `key-duplicate`, `key-inactive`;
`pane-zone-undeclared`; `tabs-foreign`, `tabs-unknown`, `tabs-unavailable`; `call-foreign`, `call-undeclared`,
`call-unavailable`, `call-timeout`, `call-policy-refused`, `call-not-retryable`, `not-transport-safe`; the render surface's
`render-foreign`, `render-target-unknown`, `render-node-unaddressable`, `render-threw`, `render-unavailable`. **Every
refusal from a module's own door is a VALUE naming its subject** — a module never catches a throw to learn what happened
at `ctx.call`, `ctx.render`, `ctx.store.addConstraint` or the other scoped verbs. The STORE's raw data verbs
(`write`/`delete`) are the store's: a constraint refusal there crosses as the store's own thrown
`{ status, message, log, address }` (a rejected Promise on the client half), which is why a guarded write is wrapped.
