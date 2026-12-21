# Hosting this app's modules in a Node.js web app — the parity list

**Status:** working note, saved locally (`D-603`). It is **not** a layer design scope, and it is **not in the published
package**: `package.json`'s `files` whitelist ships `dist`, `docs/guides`, `README.md` and `LICENSE` only, and this file
stands at `docs/web-host.md`.

**What it is for.** `provident-electron` hosts modules in Electron: a main process, a renderer realm, and a preload bridge
between them. A Node.js application that wants the *same* module behavior in a browser must mirror the foundation's
observable contract — the manifest/admission/executor system, the two halves' `ctx` doors, the broker, the render pipeline,
the records, and the agent surface — and replace or drop the parts that are Electron's own. This page is the checklist; the
authoritative designs stay in `docs/L1`–`docs/L3` and the published guides in `docs/guides/`.

Verdicts: **M** mirror it; **R** replace it with the web-platform equivalent; **D** no web meaning; **C** a parity trap that
must be decided rather than copied.

## A. Host boot, identity and process lifecycle

| # | Behavior (source) | Node web host |
|---|---|---|
| A1 | Boot under `app.whenReady()`, one window, `contextIsolation`, preload bridge (`src/main/main.ts`) | **M**: one server process per installation/tenant; one browser page per realm |
| A2 | `--mcp-transport=http\|stdio`, `--mcp-port` (default 3787), `--provident-user-data` / `--user-data-dir` (`src/main/data/args.ts`) | **M** for `--mcp-port` and the data dir; **D** stdio, or **R** a local proxy |
| A3 | `provident-profile.json` store: atomic write, journal, rollback, corrupt → quarantine (`src/main/data/store.ts`) | **M** exactly — it is the module-visible store |
| A4 | `provident-services.json` policy (0600, boot-read) (`src/main/modules/service-config.ts`) | **M** |
| A5 | Gate record and `auth/` files (`users.json`, `agents.json`, `vault-safe.json`, `vault-passphrase.json`, `app.auth.json`) (`src/main/security.ts`, `src/main/auth/*`) | **M** the records; **R** the vault backing |
| A6 | Module seed from `dist/modules/*.json` at boot; `module.list`; the operator's disable (`src/main/modules/seed.ts`) | **M** |
| A7 | One live realm per store; the host-wide live-boot lock | **M** per tenant |
| A8 | Quit: `will-quit` stops services; `window-all-closed` quits | **R**: a shutdown hook stops services and flushes the store |
| A9 | App identity: `setName`, `process.title`, window title, AUMID, `.desktop`, dock/window icon | **R**: `document.title`, favicon/PWA icons, the PWA manifest and desktop file; module branding still moves title and favicon |
| A10 | Native title bar, `titleBarOverlay` pair, window controls, native menus, dock | **D**; the in-bar name, tabs row and controls are authored provident nodes and remain |

## B. The module system

| # | Behavior | Node web host |
|---|---|---|
| B1 | Manifest grammar: `name`, `version`, `requires`, `capabilities`, `entry`, `client`, `coeffects` (`src/shared/types.ts`) | **M** — same parse, same refusals |
| B2 | Admission by field: tools, publicTools, listeners, groups, panes, keys, zones, templates, services, storage, dialogues, settings, styles, families, addresses, placeholders, constraints, requests, app, tiles, auth (`src/main/modules/admission.ts`) | **M** — same closed sets and reasons (`app-malformed`, …) |
| B3 | Executor: `install` (source/table), `update`, `no-op`, `rejected`, `deactivate`, `activations`, `invoke` as one door (`src/main/modules/index.ts`) | **M** |
| B4 | Activation in dependency order with `requires.modules`; the registration frame to the realm; an unchanged client source is not re-evaluated across a re-send (`src/main/modules/activation.ts`, `src/renderer/module-channel-client.ts`) | **M** |
| B5 | The main half receives `MainHalfCtx`; `ctx.declare` and `ctx.tool`; handlers may answer thenables; deactivation releases every declaration, forest, listener, interceptor, service, grant and stylesheet | **M** |
| B6 | Store scoping by `capabilities.addresses` (prefixes, inherited by `requires` descendants); a write inside a delivery answers `reentrant-call` | **M** — the guard is observable |
| B7 | `module:<name>.<tool>` route; `publicTools` aliases under the boot-owned app namespace, `provident.*` never | **M** |
| B8 | `module.install` / `module.update` admin-gated; `module.list` readable | **M** |
| B9 | Module-scoped events `service-ready|exited|stopped|refused`, `pane-rendered`, `stage-rendered`; `quiet` opts out of the repaint (`D-461`, `D-500`) | **M** |

## C. The main-half context

Source: `src/shared/module-contract.ts`, `MainHalfCtx`.

| Member | Meaning | Node web host |
|---|---|---|
| `store` | host store, scoped to the module's addresses; the four listener verbs; no re-entrant write | **M** |
| `node(descriptor)` | live render handle from the module's SSR twin | **M** if server-side `ctx.node` is offered (recommended); an absent host answering `null` is lawful |
| `declare` | listeners, groups, panes, keys and the rest, reconciled with the manifest | **M** |
| `tool` | register a handler under `module:<name>.<tool>` | **M** |
| `service` | handle for a **declared** service only (`service-unknown` otherwise) | **M** |
| `storage` | handle for a declared root; the host keeps the jail and the bounds | **M** |
| `dialogue` | file/save/directory dialog; the pick is the grant | **R**: upload/download or a server-side picker with the same grant |
| `events` | emit namespaced; hear any module's | **M** |
| `auth` | roles snapshot and change subscription (UI only; every door enforces) | **M** |
| `log` | contained evidence, never fatal | **M** |

## D. The client-half context

Source: `src/shared/module-contract.ts`, `ClientHalfCtx`.

| Member | Meaning | Node web host |
|---|---|---|
| `store` | request/answer over the channel | **M** (WS/HTTP request arm) |
| `node(descriptor)` | live handle bounded to the caller's pane/stage; page-scoped ids | **M** |
| `onDelivery` / `action` / `graph` / `log` | broker delivery, named handlers, static contribution, contained log | **M** |
| `call(tool)` | the caller's own declared tool, answered by the same door; `call-foreign` otherwise; a timeout is not a cancellation | **M** |
| `events` | the module bus on the client half | **M** |
| `auth` | roles snapshot and changes | **M** |
| `tabs` | tab record read; own-template `focus` (find-or-open) and `open` | **M** |
| `storage` | storage verbs as requests through the channel | **M** |
| `render` | `author` / `mount` / `withdraw`; interceptors; ownership refusals; revision | **M**, with the pipeline below |

## E. Render pipeline and UI surfaces

| # | Behavior | Node web host |
|---|---|---|
| E1 | Author → intercept → validate → apply; previous forest withdrawn with `destroy`, flat mint + `layer-apply`, no `loadEnvelope`; refusals are values (`render-foreign`, `render-target-unknown`, `render-node-unaddressable`) | **M** in the browser realm |
| E2 | One apply per turn; `pane-rendered` / `stage-rendered` carry the applied revision; a model event gets a paint turn | **M** |
| E3 | The main-side SSR twin mirrors the applied forest so a main-half `ctx.node` reads rows | **M** if main halves use `ctx.node` |
| E4 | DOM→handler argument rule: a value-bearing control passes `value`; a contenteditable and a click pass none | **M** |
| E5 | Tabs record: order, landing, rows, `commit`/`remove`, `exactly-one-active`; a template's `stage` builder returns a page id | **M** |
| E6 | View record: pane geometry, zones, theme, drag reading; tile tree, panes/zones/stage/chrome | **M** |
| E7 | Menus role route: eleven admitted roles, seven refused, module roles; the **`isTrusted` witness** | **C** — trap 2 |
| E8 | Keyboard: four foundation chords plus module `keys`; reserved chords dropped by name | **M** (browser keydown) |
| E9 | Focus: `provident.focus`, `focus_node`, the DOM-focus act; a missing id is an answer | **M** (`element.focus()`, scoped lookup) |
| E10 | Overlay dialog, settings surface, isolated auth/admin panel, debug pane, loading indicator, branding | **M** (the isolation can be an iframe) |
| E11 | Theme record drives the page and the native overlay pair | **M** for the page; **D** for the overlay |

## F. The agent surface (MCP)

| # | Behavior | Node web host |
|---|---|---|
| F1 | HTTP `POST /mcp` on the port; stdio for local use | **M** HTTP; **D/R** stdio |
| F2 | Tools: `provident.dispatch`, `get_rendered_html`, `get_markdown`, `list_targets`, `get_node_state`, `load`, `op`, `export`, `validate`, `teardown`, `focus`, `focus_node`, `window`, `code.*`, `data.*`, `journal`, `broker.journal`, `module.install/update/list` | **M** |
| F3 | Resources `mcp://provident/app`, `mcp://provident/targets` | **M** |
| F4 | Module tools `module:<name>.<tool>` and the public aliases | **M** |
| F5 | Gate: token, `groups`, `disable`, `allowGuest`; install/update admin-only; a guest gets no foundation tools | **M** (bearer session, per-connection authority) |
| F6 | `get_rendered_html` / `get_markdown` read the **rendered realm** | **C** — trap 1 |

## G. Security, auth, services and the module doors

| # | Behavior | Node web host |
|---|---|---|
| G1 | Session roles (builtin `guest`/`user`/`admin` plus module-declared), per-connection authority | **M** (server session; HttpOnly cookie or bearer) |
| G2 | Local password login, OS login, OIDC/OAuth2 (PKCE, loopback, JWKS), provider grants | **R** OS login → SSO; loopback → browser redirect; PKCE and JWKS unchanged |
| G3 | Vault: `safeStorage` or passphrase; provider secrets and agent tokens never listed by value | **R** KMS/keyring/server secret store; same never-list rule |
| G4 | Agent tokens: issue/revoke, scope, timing-safe verify | **M** |
| G5 | Settings writes (token, groups, disable, allowGuest, journal length) and their receipts; exclusion state; tier-4 closed reads; pane open state | **M** |
| G6 | Service supervisor: policy, checks, allocated `${PORT}`, token capture/injection/redaction, readiness, restart/backoff, stop on withdraw and on quit, remote redirect, status/policy | **M** (Node `spawn`, same lifecycle) |
| G7 | Storage roots under `<userData>/modules/<module>/<name>`, verbs, bounds, `storage-unknown` / `storage-withdrawn` | **M**, with per-tenant roots |
| G8 | Dialogues as grants; `read` only a path a pick returned | **R** uploads or a server picker, same grant |
| G9 | Settings sections (pinned region, named handlers), module `<style>` sheets, families, constraints, placeholders | **M** |

## H. Parity traps

1. **Rendered HTML has no server equivalent.** The battery host measures it: a DOM shim answers `renderedHtml 0 B` while the
   node set is full. A web host must have the page report markup (an agent bridge inside the page) or run a headless
   browser; otherwise `get_rendered_html`, `get_markdown`, `list_targets` and `focus_node` are not equivalent.
2. **The trusted-gesture witness is a process boundary here, not a boolean.** The preload reads `isTrusted` in the isolated
   world, so page script cannot forge it. In a browser, module code shares the realm with any witness. Do not let the
   server trust a client-sent `trusted: true`: sandbox module clients in an iframe or worker with a narrow gateway, or keep
   the trusted-only roles server-side.
3. **`reentrant-call`**: a store write inside a broker delivery must refuse, not deadlock. Mirror the "turn in flight" flag.
4. **Revision and one-turn-late answers**: a render `accepted` is not applied; a menu route's answer arrives a turn later.
   Keep both.
5. **Address scoping** (`capabilities.addresses`, inherited by `requires` descendants) is the data-security boundary; it is
   not only namespacing.
6. **Service refusals and redaction**: `service-unknown`, `service-disabled`, `service-approval-required`,
   `service-aborted`; logs never carry the token.
7. **The exactly-one-active tab repair** and `focus` (find-or-open) are record behavior the UI reads; ad-hoc reimplementation
   breaks tab rows.
8. **One live realm per store**: two pages writing one profile will race; use one owner or a serialized writer.
9. **`will-quit` is a shutdown contract**, not a UI event: services stop and the store flushes before the process ends.
10. **A module's `name` is not the OS identity** and neither is `app.setName`: grouping and notifications on Linux/macOS are
    packaging metadata (`docs/guides/forking.md` §1.4).

## I. What the Node host does not need

Native window chrome, the overlay colour pair, dock/minimize/maximize, a runtime AUMID or `.desktop` name, `app.dock`,
`safeStorage`, Electron `dialog`, the stdio transport, `BrowserWindow` capture, and the battery host's DOM shim (test-only).

## J. The minimum order that reaches module parity

Profile store and journal → manifest and admission → executor and activation → main `ctx` doors (store, tool, declare,
events, log first) → broker channel → browser page with the app graph and the client `ctx` → render pipeline → MCP HTTP and
the security gate → auth → services → storage/dialogues/settings → tabs/view/tiles/focus/keyboard → branding.
