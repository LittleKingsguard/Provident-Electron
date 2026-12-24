# Provident-Electron

A prebuilt Electron shell for apps built on the Provident SSR framework
([`provident-ssr`](https://www.npmjs.com/package/provident-ssr)): **full synthetic-event access** and
**rendered-HTML visibility**, exposed as MCP endpoints for agentic use and debugging exposure.

Its two goals: the **implementation test** of `provident-ssr` and `provident-storeroom` (neither package
is ever modified; findings are recorded and handed off), and a **prebuild baseline** a fork inherits.

**Read `strata/brief.md` next** — the authoritative brief: what the app is, the layers, and the instruments — a unit's stage
is state, never there (D-26) with their measured readings. `strata/decisions.md` records who decided what
and why; `AGENTS.md` carries the non-negotiables agents work under. `strata/` replaces the older
documentation corpus, retired but preserved at `archive/gate-corpus-2026-10-29/`.
## Architecture

```
MCP client (agent / IDE) ── stdio ──┬── Streamable HTTP (http://127.0.0.1:3787/mcp)
                                    ▼
Electron MAIN process — MCP server (@modelcontextprotocol/sdk) + IPC bridge
   │  IPC: provident:invoke / provident:reply / provident:ready
   ▼
Electron RENDERER — the provident-ssr producing process (graph + adapters)
```

The graph is authoritative: a synthetic event mutates it, then the host re-emits both the live DOM and
the SSR fragment. The HTML is a view, never a live surface.

## Setup and run

```sh
npm install && npm run build   # main (esm), preload (cjs), standalone, battery host, renderer (esm);
                               # `build` also composes the boot tree: dist/ → runtime/ + assembly.json
npm test && npm run typecheck && npm run typecheck:tests
npm start                      # build + launch, HTTP MCP on :3787 (stdio: -- --mcp-transport=stdio,
                               # or PROVIDENT_MCP_TRANSPORT / PROVIDENT_MCP_PORT)
npm run build:foundation       # the downstream prebuild: menus + tiles + workspace, no demo artifact
npm run start:foundation       # build:foundation + launch
npm run mcp -- --help          # the local MCP CLI
node scripts/preflight.mjs     # bare imports on the app's entry graph resolve + a 15 s live boot
node scripts/reset.mjs <dir>   # remove a profile dir, contained to the app root
npm run battery | npm run divergence | npm run ui | npm run panes   # Electron legs; ui/panes need a DISPLAY
```

**Updating a downstream app to the current foundation build.** `npm run build:foundation` cleans and rebuilds the whole
`dist/` tree, and the downstream must take that whole tree — `dist/main`, `dist/renderer` and `dist/modules`. Replacing
only `dist/modules` keeps the old renderer and the old pane/header behaviour. Verify the build ends with
`[build-foundation] artifact set: menus, tiles, workspace`, copy `dist/` into the downstream app or package, and launch a
**fresh** profile (`--provident-user-data=<new-directory>`); an existing profile keeps the rows it already holds. The full
checklist, including `module.list` and rendered-HTML verification, is `docs/guides/forking.md` §1.3.

**The composed runtime (FR-20 P1).** `npm run build` ends with `node scripts/compose-runtime.mjs`: it removes `runtime/`,
copies `dist/` verbatim, and writes `runtime/assembly.json` (`{distDigest, modulesDigest, modules: {name: "version:sha8"}}`).
The boot prints the same readings on one **stderr** line —
`[provident-census] root=… dir=… descriptor=… modules=n digest=…` — so a deployment can diff what it composed against what
the app read; the `divergence` leg's P1 rows do exactly that. The published package keeps `main: dist/main/main.mjs` and
`files: ["dist", …]`; whether `main` moves into `runtime/` (and the tarball ships it) is the open contract question recorded
in `strata/records/fr20-p1-composed-runtime.md`.

## Package release

The package is **`provident-electron`**; the current release is **`0.6.0`** (published `2026-12-24T01:17:19Z`). (`0.1.0` was
a broken publish — the whole repository rather than the foundation — so it is deprecated; `0.1.1` was the first installable
foundation.) `0.1.3` added FR-20 §1a's declarations and P1/P2/P3; `0.1.4` added the D-39 preflight entry-graph fix and the
guide/doc cleanup; `0.1.5` made the bin shim run the body (D-40); `0.1.6` added the external-Electron boot and the named
outside-root reset; `0.1.7` fixed the boot's stdin pipe; `0.1.8` added the readiness markers; `0.1.9` made the right sidebar
scroll on one axis and its menus stack (D-556); `0.1.10` added the window-resize re-drive (D-557) and the collapse-control
overlay with the pane's own internal scroll (D-560); `0.1.11` added the pane declaration's size/order at creation (FR-21,
D-561); `0.1.12` made a thrown store refusal printable and stated the no-null value rule (D-80, D-565); `0.2.0` added the auth
channel — default `guest`/`user`/`admin` roles, module-declared roles and per-surface gates, local/OS and OIDC/OAuth2 sign-in,
provider client secrets, the `safeStorage`/passphrase vault, `ctx.auth` on both halves, per-user agent tokens and the isolated
operator auth settings (D-573…D-582).

`0.2.1` added FR-24's patch — agent tokens persisted as hashes with an optional tool-group scope and lifetime, an
environment-seeded unattended credential, an append-only audit trail, a bearer copied once and never painted into the page,
named 401s for a presented-but-unknown credential, and the stdio boundary stated plainly (`D-584`; the operator's page is
`docs/guides/auth.md`) — plus FR-22's storage write made temp+fsync+rename with its resolved-refusal rule stated, and
FR-23's render seams: a declared stage page's descriptor in both stage spellings, an owned pane-body descendant as a mount
parent, and the dispatch retry obligation stated (`D-585`). **No new dependency.**

`0.2.2` added the diagnostics patch — a thrown store refusal rethrown as a printable `Error` at both seams, the
nullable-record rule stated, a `realm-timeout` made a `retryable` transient rather than an authority refusal, and a client
`ctx.log`'s destination stated (`D-589`). **No API break, no new dependency.**

`0.3.0` added the operator-boundary minor — the security record's **`allowGuest`** tier, so a token-configured profile can
serve an unauthenticated local reader as `guest` while a presented unknown credential stays 401 and the shared token stays
the operator (`D-86`, `D-591`); the **operator guides now ship in the tarball** (`docs/guides/`, with the design scopes
staying in the source tree; `D-65`); **a page is shown when any row targeting it is active** (D-81) and the stage descriptor
is **owned by the authoring module and carries its revision** (FR-23 §1, `D-592`).

`0.4.0` added the service lifecycle — a module declares a service's process, the operator enables and approves it in
`provident-services.json` (with an override, checks and a remote redirect), and the host starts, waits for, supervises and
stops it, signalling the module with `service-ready`/`service-exited` and `ctx.service(name).state()` (`D-599`, FR-25; the
operator's page is `docs/guides/services.md`).

`0.4.1` added the owed operator settings for the service lifecycle — the **Services** section in the isolated auth settings
panel (Enable / Approve / Disable, the effective command/checks, the current and approved digests and the approved snapshot),
an admin-gated policy write that reloads the live supervisors, and a live quit-stop row (`D-601`); and the Windows
application user model id as a module-branding member (`capabilities.app.appUserModelId`, applied with
`app.setAppUserModelId` and reverted on deactivation, `D-602`).

`0.4.2` added FR-27 and FR-28 — the `capture` member (the service's own stdout credential, independent of the readiness
probe; the operator's vault `auth` still wins), the unhooked-exit inverse (`stopServicesThenExit` on the stdio client-close
and the fatal catch), and the layout paint receipt (`data-tile-layout` on the app root, one turn per admitted drive)
(`D-607`).

`0.4.3` fixed the zone resize: the preview now moves the stage/arrangement remainder with the zone, in the plan's own
arithmetic, so a `right`/`bottom` handle follows the pointer, the opposite zone no longer shrinks, and the release has nothing
to snap — the "wrong side shrinks" defect `CH-254` introduced, with the RCA and the real-pointer leg in
`strata/records/zone-preview-reflow-043-patch.md` (`D-609`).

`0.5.0` added FR-FOUNDATION-01's **authenticated service handle**: host-capability services, the operator's single
service-level policy snapshot with the host-computed digest and module allowlist, the Ed25519 per-call capability and its
service-scoped runtime/control channel, the invocation-handle caller threading, and the isolated panel's approval and
control-key provisioning (`D-26`/`D-27`, `D-618`, `D-619`; the reading is
`strata/records/foundation-050-publication.md`).

`0.5.1` published FR-30's **bridge contract** in `docs/guides/capability-bridge.md`: the exact Ed25519 signing
bytes/canonical JSON/base64url, the closed claim set and bounds, the strict verification order, the fd3/fd4 control-frame
grammar and failure vocabulary, the key-distribution and rotation/revocation story, the refusal set, and the
script-vs-module / `mode:'remote'` answers (`D-621`, `D-622`; the reading is
`strata/records/foundation-051-publication.md`).

`0.6.0` added FR-PROVIDENT-MCP-01's **MCP streamed notification hints** and the adjacent-FR batch: the bounded
`GET /mcp/stream` SSE arm and `provident.stream`; capability-ring rotation from the panel; `service-status` on the declaring
module's bus; the trusted invocation-context fields; and the frozen authored DOM event view (`D-623`..`D-629`; the reading is
`strata/records/foundation-060-publication.md`).

**`0.5.0` adds the authenticated service handle:** a service declares `auth: 'host-capability'` and the closed request
`capability: { audience, scope, keyIdRef }`; the operator approves one service-level policy snapshot (host-computed digest,
the module allowlist) in the isolated settings panel; the host signs a short-lived Ed25519 capability per request from the
live invocation handle and sends `Authorization`, `X-Provident-Module` and `X-Provident-Correlation`; and one service-scoped
runtime owns the process, the fd3/fd4 control channel (or the external mutually authenticated loopback socket) and the
in-memory key ring, reference-counted across every consuming module. A request with no live handle is refused by the host.
It is additive — `handler(args, invocation)`, `ServiceRequestOptions`, the `capability` status/panel members and the published
`CapabilityPolicyRequest` (37 names) — with no new dependency. The operator's page is `docs/guides/services.md` §8; the module
author's is `docs/guides/modules.md` §5.

**`0.5.1` published the bridge contract that 0.5.0 implemented** — `docs/guides/capability-bridge.md`: the exact Ed25519
signing bytes and canonical/base64url rules, the closed claim set and bounds, the strict verification order, the fd3/fd4
control-frame grammar and failure vocabulary, the key-distribution and rotation/revocation story, the closed refusal set,
and the script-vs-module / `mode:'remote'` answers. No wire byte, default or API changes; a patch release only because the
guide had to reach an installed consumer.

**`0.6.0` added FR-PROVIDENT-MCP-01's generic **MCP streamed notification hints**
— a bounded, authenticated `GET /mcp/stream` SSE arm beside the unchanged stateless POST path, a `provident.stream`
`status`/`subscribe`/`unsubscribe` tool over `module:<module>.<event>` channels, and `notifications/provident/event`
hints carrying a subscription id, channel, cursor and payload. Delivery is never authoritative; cursor polling remains the
record, slow consumers are closed at the bounds, and a transport that cannot push answers `stream-unavailable` with
`use:"poll"` rather than silently claiming delivery. The consumer's page is `docs/guides/mcp-streams.md`.

**The same `0.6.0` carries the adjacent-FR batch:** capability-ring rotation is reachable from the panel (**Rotate capability
key**, `D-626`); `service-status` carries the operator's bounded service row to the declaring module (`D-627`); the trusted
invocation context gains `groups`, `sessionExpiresAt`, `mutatingToolNames`, `localOrigin` and `boundary` (`D-628`); and the
renderer forwards a frozen DOM event view as the handler's last argument, while a non-applied `layer-apply` emits
`render-refused` (`D-629`). **FR-25's target-resolution half remains open** (the first apply-time check refused the app's own
initial landing/error pages and was reverted).

**The auth change's compatibility line, and its one exception (FR-24).** An app that configures no auth keeps working **in the
window session** — open mode gives the local owner every role. **The MCP HTTP connection does not inherit that grant**: 0.2.0
is token-or-guest, so a tokenless HTTP caller is `guest`, and the `dispatch`, `data.*`, journal, code, focus, window and
resource tools are absent from its `tools/list`. To retain the 0.1.11 HTTP authority, seed a token in `provident-security.json`
at profile creation (the file is imported once) and send `Authorization: Bearer <token>`; the stdio connection is the operator
(`admin`) unchanged.

**The operator guides ship in the tarball** (`node_modules/provident-electron/docs/guides/`, the auth channel's page
`auth.md` included); the layer design scopes under `docs/L1`–`docs/L3` stay in the source repository at the release's tag —
`https://github.com/LittleKingsguard/Provident-Electron/tree/v0.6.0/docs`.
The publishable tarball is the **foundation** build, never the sample: `files` whitelists `dist`, `docs/guides`,
`README.md` and `LICENSE`, and `prepack` runs `npm run build:foundation` so a publish cannot carry the demo or the design
scopes.

**FR-20 §1a — the package is consumable as a library, not only as an app.** `types` and `exports` publish the manifest
contract at **`provident-electron/types`** (`dist/types/module-manifest.d.ts`, a dependency-free closure over `types.ts`,
`module-broker.ts` and `tiles.ts` — no `provident-ssr`, no `provident-storeroom`, no `package.json`), and
**`provident-electron/build`** / the **`provident-build-modules`** bin expose the module build as callable code
(`buildModules({src, out, workingDir, exclude, requireCompilableHalves})`). The bin resolves `esbuild` from the app's
install (declared as an optional peer) and fails with a sentence when it is absent.

**FR-20 P2 — the deployment gates.** **`provident-electron/preflight`** / the **`provident-preflight`** bin scans the
app's **entry graph** (`main/main.mjs`, `main/preload.cjs`, `renderer/renderer.js`) and resolves every bare import **from
the deployment's own location** (`runtime/` after a build, else `dist/`), then checks the app's declared `dependencies` as
a second net. It never descends into `node_modules` (a package's optional providers are its own guarded paths — the D-39
fix), and a materialized deployment (its own `node_modules/`) may only reach packages **inside it** — a package present
only at the app root is a miss. `electron` and the optional `esbuild` are named skips; an app-declared optional dependency
is skipped **and named**. A miss is a failure (no warning arm); the live half boots for 15 s and fails on a load error or
an exit before readiness. Readiness is the `[provident-census]` line **or** the `[provident-main] renderer ready` marker (a
deployment composed before 0.1.3 has only the latter), and `--ready=<regex>` supplies a custom one; the verdict names the
marker that matched. The boot **keeps stdin open** — a stdio-MCP app reads a closed stdin as its client disconnecting and
exits 0 (D-42) — and a timeout verdict carries the last stderr lines. A host that does not install
Electron can point the boot at another install with **`--command=<exe>`** or **`PROVIDENT_ELECTRON=<exe>`** — the standard
vector, deployment main and a fresh scratch profile are unchanged; **`--args=<json array>`** replaces the vector for a custom
command. **`provident-electron/reset`** / the **`provident-reset`** bin removes a
profile directory only when it is a strict descendant of the app root (the root itself, `..`, an outside path and a symlink
target are refused). An outside-root target — a disposable test profile in temp — needs the explicit, printed
**`--allow-outside-root`**; even then `/`, the user's home, a one-segment path and any target that contains the app root stay
refused.

**FR-20 P3 — one battery skeleton.** **`provident-electron/battery`** exports `declareCapabilities(label, {transport, dom,
guard})` (a closed vocabulary, one canonical `[capabilities] …` line), `capabilityViolation`/`assertCapabilities` (a
declared capability that did not happen is a **failure**, never a skip), `waitFor` and `guardChild`. Every Electron leg
declares its own triple — `divergence`/`ui`/`crossings`/`panes` are `stdio · none · child`, the battery host is
`stdio · none · none` — and fails on a disagreement.

```sh
node scripts/release-foundation.mjs   # build:foundation + npm pack --dry-run, and the artifact/forbidden-path check
npm publish --access public           # the operator's act; prepack rebuilds the foundation first
npm deprecate provident-electron@0.1.0 "broken publish — use 0.1.2"
```

The check refuses a tarball that misses `dist/main` (main, preload, standalone, battery host), `dist/renderer`,
`dist/modules/{menus,tiles,workspace}.json`, `dist/types/module-manifest.d.ts` and its closure, `dist/bin/{build-modules,
preflight,reset,battery-harness}.mjs`, README, LICENSE or package.json, and one that carries `demo.json`,
`src/`, `tests/`, `scripts/`, `strata/`, `docs/`, `archive/` or `node_modules`. The release record is
`strata/records/foundation-release.md` (0.1.1) and `strata/records/foundation-modular-build-sdk.md` (0.1.2). A downstream
takes the **whole `dist/` tree** (see §1.3 of `docs/guides/forking.md`).

## The MCP surface

**31 tools** in six groups — `read` six plus the three resources, `dispatch` four, `graph` six, `code` five,
`module` four, `data` six. The default grant is `['read','dispatch']`, so **10 tools register**; a disabled
group's tools are absent from `tools/list` rather than present-and-refusing.

**A group is granted by the operator alone**, through the Settings pane: `security.set` → `IPC_SECURITY_SET`
→ the surface module, which commits the grant and re-patches the live gate. A grant is a group name added to
the persisted `enabled` set in `<userData>/provident-operator-settings.json`. The act is manual-UI only and
**never an MCP tool** — no agent can grant itself capabilities.

**The pane grants every group the foundation declares**, six of them: `src/shared/types.ts`'s
`FOUNDATION_GROUPS` is the one label table, `TOOL_GROUP_IDS` is its projection, and `src/renderer/secure-panels.ts`
builds one toggle per entry of that table. `data` is an operator control like the other five, and the pane's row
set and the group domain cannot drift into a silent gap (`docs/L1/secure-panels.md` §7 `E-1`; `strata/decisions.md`
D-35, D-38, `S-8`).

A drive is `provident.dispatch` (by css.id, nodeId or wire); observations are `get_rendered_html`,
`get_markdown`, `list_targets` and `get_node_state`; every emitted element carries `data-node-id`.

## Modules

**A production app is configured to connect/service by a MODULE CHANGE** (`strata/decisions.md` `D-350`): a module is one
JSON manifest with an optional main half (`entry`) and client half (`client`), installed through `module.install` (the
`module` and `code` groups). It declares its tools (`module:<name>.<tool>`), listeners, groups, panes, tab templates,
placeholders — and, since `C-17`, **the external services it connects to**:

```json
"capabilities": { "services": [{ "name": "wiki", "endpoint": "https://wiki.example/api", "methods": ["GET"] }] }
```

The **host** resolves the declared endpoint, joins the relative path a call names, refuses any origin move or redirect,
bounds the answer, and aborts on deactivate; the module never composes a URL.

**Public names and menus.** The internal tool name is always `module:<name>.<tool>`. An app may boot a public namespace
(`--app-namespace=rag` / `PROVIDENT_APP_NAMESPACE=rag`); a module then maps one of its own tools with
`capabilities.publicTools: [{tool, name}]`, so `rag.query` resolves to the same handler under the same gate. `provident.*`
is never claimable. **The app's menus are the `menus` pane, not a native menu**: a module that declares
`requires.modules: [{name:'menus', ...}]` may inject its own `.menu-item` nodes under `menu-file`, `menu-edit`,
`menu-view` or `menu-window`, and its own declared tool is the action.

**Live render.** A pane/stage composition emits a module-targeted `pane-rendered`/`stage-rendered` event carrying a
descriptor; `ctx.node(descriptor)` resolves it to the live `tree`/`clientAPI` handle. The renderer's `ctx.graph` path uses a
function-preserving container copy, not a store clone. The main half has a lazy SSR host for Node-webhost/digital-twin parity — headless, not a third visible render root; the visible roots are the main window and the isolated operator-pane graph. When asked, it renders the same graph document for a digital twin via `ssrHost.render(envelope)`. A displayed `clientAPI.apply` is a singleton per graph, renders or returns a verbose error, and mirrors into the active twin.

**Modules reach the main store.** The main half's `ctx.store` is the app's own store: reads direct, writes journaled
through the channel writer, listener verbs refused (declarations are the listener path), and a write from inside a delivery
refused `reentrant-call` so the turn is never re-entered. `capabilities.addresses` (plus a module's families and its
dependencies' declarations) is the address set a module may write and constrain; a foreign address is `store-foreign`, and
a module's installed constraints are removed when it is deactivated.

**A module can listen to its own store.** `ctx.store.listen`/`register` ask for a listener at the module's own
`module:<name>:store:<key>` handle over its declared addresses, on the main store (main half) or the realm store (client
half). The authority is the module's; the store I/O and the callback are the channel's: the store holds a host body that
publishes a `store-changed` event and the module's handler is a broker subscription, so an agent `provident.data.write` to
the module's data repaints through the channel. `listen(handle, addresses, name?)` names the handler and `register` hands
it `(address, name)`, so one handler can tell which listener fired. A client with no direct store cannot carry the handler,
and the listeners are removed on deactivate.

**The module owns its store constraints.** A module's declared addresses (its `capabilities.addresses`, its families'
roots and its dependencies' declarations) are its own data, and the client half may
`addConstraint`/`removeConstraint`/`constraintOn`/`constraintOff` there. A foreign address is `constraint-foreign`, a
`module:`/`family-` pair id is `constraint-id-refused`, and the four listener verbs stay the foundation's. A family with
`authority: "module+agent"` also admits the agent's data write, which now follows the root when `host` is omitted.

**Modules author, the foundation renders.** The client half authors a forest for its own pane or stage with
`ctx.render.pane(id).author(forest)`, `stage().author(forest)`, `mount(...)` or `withdraw`; `author` emits a render intent
and returns `{status:'accepted', revision}`. The foundation listens for the owner's event, runs dependency-gated
interceptors, applies the final forest incrementally (`layer-apply` + `move` + `destroy`, no document load), and reports
the applied render through `pane-rendered`/`stage-rendered`. A module that `requires` the owner can register
`ctx.render.intercept(space, fn)` and modify the graph before it is applied; a foreign pane or an interceptor without the
dependency edge is refused by name. A `ctx.graph` call after the client source's evaluation under an owned space follows
the same pipeline. A template's `stage` is a builder action called with no arguments that must answer the stage page id
(`D-25`).

**Activation is observable.** Each `module.list` row carries `status: {loaded, refusal?: {reason, subject}}` from the
executor when a module system stands, so a deployed module whose entry did not compile answers `loaded:false` with
`entry-malformed` instead of silently disappearing behind a boot log (`D-463`).

**The foundation's own modules.** `menus` is the operator surface, `workspace` is the pane/zone management (the gutter
pane, the inspector, the gutter zone and the resizable target), and `tiles` is the tile layout declaration (`window`,
the zones, the arrangement, the stage and the eight chrome lanes). All three ship in the foundation build. `workspace`
and `tiles` are foundation tooling, not sample content: the normal build also ships the `demo` sample, and
`npm run build:foundation` excludes only that sample.

**Deployment set.** An app may place `app.modules.json` at its package root (`modulesDir`, `disable` on a fresh profile
only, `update: never|on-change`); absent is today's `dist/modules` seed. The descriptor is deployment config, never a
module capability. **A refresh of the foundation replaces the whole `dist/` tree, not only `dist/modules`**: the current
renderer and main bundle carry the pane/header behaviour, and a fresh profile is the reliable way to seed the current set.
The checklist is `docs/guides/forking.md` §1.3. The implementer's guide is `docs/guides/modules.md`; the fork guide is
`docs/guides/forking.md`; the contract is `src/shared/module-contract.ts`; the design is `docs/L2/module-system/` and
`docs/L3/module-system/`.

## License

AGPL-3.0, matching the `provident-ssr` package license.
