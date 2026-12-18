# The auth channel — a planning record for `0.2.0`

**Status:** PLANNING (no code; no package change) · **Date:** 2026-12-17 · **Candidate release:** `0.2.0` ·
**Source:** the operator's *"Begin planning a semver feature change to incorporate user data authentication/authorization
into the managed channel"* (default roles `admin`/`user`/`guest`; module-declared roles and per-role surfaces; OIDC/OAuth2
with module-provided provider config, plus a purely local mode; research confidential storage cross-platform). Companion:
`strata/records/confidential-storage-research.md`.

## 0. The ask, in one sentence
Make the managed channel **session-aware**: an unauthenticated session is `guest`, an authenticated one is `user`, the
seeded identity is `admin`, and a module may declare roles (for itself or through a dependency) and gate its surfaces and
behaviours to any of them — with identity arriving locally or from an OIDC/OAuth2 provider the module can name.

## 1. Semver and the compatibility stance

- **`0.2.0`, a minor.** `0.1.12` is published; the manifest members are **optional and additive**, and an app that
  configures no auth keeps working. A consumer that wants enforcement opts in by seeding `app.auth.json` (or users).
- **Open mode is the default and it is explicit**: with no auth config, no users and no providers, the local owner's
  session carries every role (`guest`, `user`, `admin`, and every module role) so existing apps do not boot to a blank
  surface. The first configured identity moves the app to **enforced** mode; the transition is a named state, not a guess.
- **Default gate is public** (`guest`) for a declaration that names none; a module that wants authenticated-by-default
  states `capabilities.auth.default: ['user']`. This is the only stance that keeps 0.1.x manifests rendering unchanged.
- **Setup is per module, not global**: `capabilities.auth.setup: 'required'` withholds that module's surfaces while the
  app is unconfigured and asks the foundation for first-run setup; modules that do not ask keep working in open mode.
- **No package is modified**; a `provident-storeroom`/`provident-ssr` gap is recorded upstream (D-5), never patched.

## 2. The role model
- **Built-ins:** `guest` (unauthenticated; carried by **every** session, so `['guest']` means public), `user`
  (authenticated), `admin` (the identity matching the seeded admin config). A session's set is `{guest}`,
  `{guest,user}` or `{guest,user,admin}` plus granted module roles.
- **Module roles are namespaced** `module:<module>.<role>` (the tool namespace's rule, `C-3`): a module declares
  `capabilities.auth.roles: [{id, label?}]`; it cannot declare `guest`/`user`/`admin` or another module's namespace.
- **References are bounded by the dependency closure:** a gate may name a built-in, the module's own role, or a role
  declared by a module in its `requires` closure (direct or transitive). Admission refuses `auth-role-unknown` and
  `auth-role-unrequired`, mirroring `constraint-unrequired` (`D-369`).
- **Grant authority:** a module may grant/revoke **only its own declared roles**, on the current session, after its own
  authentication evidence (the `googleConnect` flow grants `module:google-connect.GoogleAccount`). `admin` and `user`
  are resolved only from identity/seeded config; a module cannot mint them. Every grant is recorded with `by` and `at`.
- **Module code is trusted; roles constrain the user/agent, not the module.** A gate suppresses what a *session* may see or drive, never what a module's own body may compute; the gate is still checked before a gated main body runs.

## 3. Gates, surfaces and what is enforced

- **One optional block**, `capabilities.auth`:
  `{ roles?: ModuleRoleDeclaration[]; providers?: AuthProviderDeclaration[]; default?: RoleGate; gates?: Partial<Record<SurfaceKind, Record<string, RoleGate>>> }`.
  A `RoleGate` is `readonly RoleId[]` (any-of) in v1; `guest` is the public arm. A gate key names an existing declaration;
  an unknown key is `auth-gate-unknown` at admission, not a silent no-op.
- **Gateable surfaces:** `tools` (bare name), `publicTools` (alias), `panes` (`paneId`), `zones`, `settings`, `keys`
  (chord), `templates` (key), `placeholders`, `tiles` (tile id), `families` (root), `addresses` (address key),
  `listeners` (address key), `storage`, `services`, `dialogues`, `styles`, `events` (module event name).
- **Projection is main's and per session.** The stored census keeps the full manifest; `module.list`, the registration
  frame and the renderer's roster carry the **effective** capabilities for the calling session. On `auth.changed` main
  re-composes and re-publishes, and the existing module-update path recomposes panes/settings/tiles; a hidden pane's
  tile is skipped rather than left as an empty slot.
- **Enforcement is at the doors, never only in the paint.** The renderer's view is a projection; a hidden control is not
  an authorization. The session is resolved from the transport/window binding, **never from event data**. The table below is the plan's contract:

| Door | Check | Refusal |
|---|---|---|
| MCP `tools/list` / `tools/call` | per-connection session against the tool's module gate (and foundation group) | `auth-forbidden` (listed out; call refused) |
| module `invoke` / client `call` | caller's session and the tool's gate | `auth-forbidden` |
| `provident.store` / `provident.storage` client acts | session against the caller module's `families`/`addresses`/`storage` gates | `auth-forbidden` |
| broker `module:*` events | sender's session against the event gate; gated turn entries are not fired to a client half | journal `auth-forbidden`, no sixth arm |
| renderer IPC (`dispatch`, `data.*`, module actions) | the window's session | `auth-forbidden` |
| UI composition (panes, settings, menus, tiles) | effective capabilities | element absent |

- **A gate is checked at the trigger crossing for BOTH halves**: a failing session neither runs the main body nor receives the client entry; `ctx.auth.has` is UX only. A user-originated trigger carries that session; a trusted main-originated trigger carries the `system` principal and passes — but a system-triggered turn still cannot deliver a gated entry to a session that fails the gate.
- **One immutable decision per ingress/egress crossing**, stamped with the session and its role revision; a role change invalidates a pending decision rather than re-resolving it mid-act.
- **Listeners first, auth second**: the router resolves the local hit set from **main's** subscription table before any session lookup; no backend listener, or only public gates, means no auth work at all. A gated hit resolves the sender's session once (cached by revision); public hits still run when a gated hit fails, and delivery to a client half remains the egress check.
- **`auth.changed` is a notification, not the enforcement**: the channel re-drives tools, subscriptions and the effective view first, then notifies; modules subscribe through `ctx.auth.onChange` because the module bus refuses `provident.*`.

## 4. Identity, providers and the seeded admin

- **Session:** `{id, identity?: {provider, subject, displayName?}, roles, createdAt, lastSeen}`. Guest by default; logout,
  idle timeout and a lock overlay are the lifecycle. One session per window, owned by main; the renderer only reads a copy.
- **Local mode (no network), both arms:** OS-user trust (the local owner is `os.userInfo().username`, optionally the
  seeded admin) **and** app-local accounts (username + password; `crypto.scrypt` with per-user salt and
  `timingSafeEqual`, Argon2id via `crypto.argon2` on Node ≥24.7). Users live in a foundation family; setup creates the admin.
- **OIDC:** Authorization Code + PKCE, system browser only, loopback redirect (`http://127.0.0.1:<ephemeral>/auth/callback/<provider>`),
  `state` + `nonce`, discovery/JWKS, and the full ID-token checks of OIDC Core §3.1.3.7. Refresh tokens are the only
  tokens persisted. **OAuth2-only** providers use a declared UserInfo endpoint and subject claim; OIDC is the default.
- **Provider declaration (module surface):**
  `{id, label?, mode: 'oidc'|'oauth2'|'local', issuer, clientId, scopes, userinfoEndpoint?, subjectClaim?, redirectPort?}`.
  The module **names** the provider; the operator enters a client secret (only if the provider insists) in an admin
  settings surface. The channel runs the flow and never hands a token or secret to a module; the provider-owning
  module's main half may ask for a short-lived access token through `ctx.auth.token(provider)` (A3 decision).
- **Seeded config:** `app.auth.json` at the app root, sibling of `app.modules.json` (`UR-06`, `D-448`), schema
  `app-auth/1`: `{"admin":{"provider":"...","subject":"..."},"providers":[...],"session":{"idleMinutes":...}}`. It carries
  **no secrets**; a local admin's password is set on first run; a malformed file is named and the app stays in open mode (`D-448`).
- **Agent/MCP authority** is a first-class question, not an afterthought: stdio is the **operator's process** (`admin`) and
  is not a session lookup — a local process that can spawn the app on this profile already has the profile's authority, so
  the guest gate is a **network-origin** boundary, not a local-process one (`D-584`); HTTP must carry the shared token or a
  recognized agent bearer, or is guest-only (A5; the MCP SDK connection is the context, not the process).

## 5. Confidential storage

- **A `VaultPort`**, main-process only: refresh tokens per `(provider, subject)`, an optional client secret, and local password
  hashes if sealed. **Taken (D-570): `safeStorage` primary**, requiring `isEncryptionAvailable()` **and** `getSelectedStorageBackend() !== 'basic_text'`; a `basic_text`/absent keyring is refused, never silently used.
- **Fallback (taken):** an explicit passphrase vault — scrypt-derived AES-256-GCM key, random salt/IV, unlock once per run —
  for hosts without a keyring. Access tokens stay in memory; no "remember me" when neither arm is available.
- **Not covered:** ordinary user content in the `file` store families is not encrypted, and role gates do not partition records by owner (D-568; the research record's last line).

## 6. Where it lands

- **A new `auth` unit** (L1 map row, L2/L3 scopes): `src/shared/auth.ts` (data/pure readers), `src/main/auth/`
  (sessions, local accounts, providers, vault), and the foundation-authored login/lock overlay. **`endpoints`**: status,
  login, logout, providers, begin, complete, grant, revoke, users — nine at most; the L1 row declares the figure.
- **`module-channel`** gains an injected `AuthPort` (`roles()`, `allows(module, surface, id)`, `identity()`,
  `onChange()`), and applies it in `syncTools`, the registration/effective view, `eventsFor`, and the store/storage acts.
  No second store, no second transport.
- **`module-system`** parses `capabilities.auth` and the effective census; **`mcp-surface`** resolves a session per
  connection; **`renderer-wiring`/`app-shell`** compose the overlay and react to `auth.changed`; **`declaration-registry`**
  keeps the full ids (a hidden declaration is still declared).
- **Contract grows by one ctx key on each half** — `MainHalfCtx.auth` (the tenth key) and a read-only `ClientHalfCtx.auth`
  (the eighth). That is a corpus-level change to the "exactly nine keys" rule, declared in the L2 pages, not a quiet edit.
- **Published types** `ModuleRoleDeclaration`, `AuthProviderDeclaration`, `RoleGate`, `AuthSession` join `src/shared/module-manifest.ts`'s re-export list; the manifest contract stays dependency-free.

## 7. Phases (each ends on the four legs + `battery`; new e2e rows gate)

- **A1 — grammar and admission.** Types, parsing, role/gate admission, dependency closure, effective projection, unit
  rows (`AR-*`, `AG-*`) and integration rows; no UI.
- **A2 — local auth and the re-drive.** Sessions, both local arms (OS trust and password), first-run admin,
  `setup: 'required'`, login/logout overlay, `auth.changed`, and an e2e row: a guest sees only the public pane, the admin
  sees the gated one, logout hides it again.
- **A3 — providers.** OIDC engine with a **fake local provider** in the suite (discovery, PKCE, state/nonce, ID token),
  OAuth2/UserInfo arm, provider settings surface, token refresh.
- **A4 — vault.** `VaultPort`, `safeStorage` arm with a faked port (taken, D-570), passphrase fallback, `basic_text` refusal,
  restore on launch; platform-matrix rows that never depend on a real keyring.
- **A5 — the agent and the data doors.** Per-connection MCP sessions (stdio/HTTP), `tools/list` filtering, data/storage
  gates, guide + README + `0.2.0`, release check and the operator's publish.

## 8. Decisions taken (D-568)

1. **Role-less default is public/`guest`**; `auth.default` remains per module. 2. **Open mode stands**, with a per-module
`setup: 'required'` as the exception. 3. **Local auth is both arms** — OS-user trust and app-local passwords. 4. **No
per-record ownership**: one session per event channel, and a module that wants per-account data manages it internally.
5. **stdio is the operator (`admin`) by boundary, not by session lookup; HTTP is token-or-guest** (`D-584` states the
local-process boundary). 6. **Providers come from module declarations + `app.auth.json` + admin-entered secrets.** No question blocks A1; the exact `setup` spelling and OS-identity mapping are A1 details.

## 9. What this plan does not do

- No `src/**` edit, no `package.json` bump, no publish; `0.1.12` stays the published `latest` until the operator's OTP.
- No per-record isolation, no encryption of ordinary store content, no hardware-backed key store, no change to
  `provident-ssr`/`provident-storeroom`, no silent downgrade of a `basic_text` keyring; A1 starts from D-568's answers.

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"strata/records/auth-channel-plan.md","d":"D-568","why":"D-568: the stdio boundary the plan restates plainly"}
]}
```
