# A3a — the OIDC/OAuth2 provider engine

**Status:** LANDED in the tree (A3a; no version bump) · **Date:** 2026-12-17 · **Source:** the operator's *"Continue"* ·
**Plan:** `strata/records/auth-channel-plan.md`; A2a `D-573`, A2b `D-574`/`D-575`.

## What landed

- **`src/main/auth/jwt.ts`** — the compact-JWS verifier, built on `node:crypto`: RS/PS/ES/EdDSA by an explicit allow-list,
  a JWK by `kid`/algorithm, and the OIDC claim checks (`iss`, `aud`/`azp`, `exp`, `iat`, `nonce`). **No dependency is
  added**; an algorithm outside the table is refused by name.
- **`src/main/auth/oidc.ts`** — discovery (`/.well-known/openid-configuration`), Authorization Code + PKCE (`S256`),
  a loopback listener on `127.0.0.1` (RFC 8252 §7.3), `state` and `nonce` correlation, token exchange, ID-token
  verification against the provider JWKS, the OAuth2 UserInfo arm (a declared subject claim), and refresh. **No token is
  written by this file**; the service keeps them in memory (A4 owns the vault).
- **`src/main/auth/service.ts`** — `loginProvider(providerId)`, provider configs from module declarations and
  `app.auth.json` (app config overrides by id), module-role grants (`grants: ['GoogleAccount']` composes
  `module:<module>.GoogleAccount`), the OIDC session identity and the enforced-mode transition. Unknown providers and
  engine refusals are values (`auth-provider-unknown` / `auth-provider-timeout` / `auth-provider-refused` /
  `auth-provider-failed`).
- **`src/main/auth/admission.ts`** — a provider's `grants` must name the declaring module's own declared roles.
- **The bridge and panel** — `loginProvider` on `window.provident.auth`, the main IPC route (the system browser is opened
  by `shell.openExternal`), the lockstep ambient declaration, and one “Continue with …” button per declared provider in
  the isolated form. The panel state exposes the provider list; the form shows it only in login mode.
- **`app.auth.json`** may state a `providers` array (id, label, mode, issuer, clientId, scopes, UserInfo, redirect
  port). It carries **no secret**; a public client uses PKCE, and the client-secret arm is A4's vault work.

## Tests

- `tests/integration/auth/oidc.test.ts` — `A3-1` (a real loopback code+PKCE flow through a fake provider, JWKS-signed ID
  token, refresh), `A3-2` (a wrong nonce is `auth-provider-refused` and the listener closes), `A3-3` (a module provider
  logs the session in, grants `module:google-connect.GoogleAccount`, and an unknown provider is a value refusal).
  No network leaves the loopback.
- `tests/integration/auth/admission.test.ts` — a grant naming the module's own role is lawful; one naming an undeclared
  role is `auth-role-unknown`.
- `tests/unit/auth/panel-state.test.ts` — the provider list the form paints.

## What remains (A3b/A4)

The **admin provider-settings surface** for operator client IDs/secrets, secret storage in the vault, the OAuth2
client-secret arm, and OIDC provider UI polish. **No secret is accepted in `app.auth.json`.** A provider declared only in
`app.auth.json` has no module grants by construction.

## Gates

`npm test` **3,563 passed / 2 skipped of 3,565** on the idle-host reading; the final full run under load read **3,562
passed / 1 failed / 2 skipped** — the one red is the known 5 s `theme-control` row, which passes alone **61/61**.
`typecheck` / `typecheck:tests` / `build` clean (published types: 5 files, 33 names); `battery` **185/0**.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"src/main/auth/oidc.ts","d":"D-576","why":"D-576: discovery, PKCE, loopback, JWKS token verification, UserInfo and refresh"},
{"path":"src/main/auth/service.ts","d":"D-576","why":"D-576: loginProvider, provider configs and role grants"},
{"path":"src/main/auth/config.ts","d":"D-576","why":"D-576: app.auth.json providers, no secret"},
{"path":"src/main/auth/admission.ts","d":"D-576","why":"D-576: grants must name the module's own roles"},
{"path":"src/shared/auth.ts","d":"D-576","why":"D-576: provider grants and the provider refusal reasons"},
{"path":"src/shared/auth-channels.ts","d":"D-576","why":"D-576: the login-provider bridge name"},
{"path":"src/shared/auth-panel.ts","d":"D-576","why":"D-576: the provider list the form paints"},
{"path":"src/main/preload.ts","d":"D-576","why":"D-576: the loginProvider bridge member"},
{"path":"src/main/main.ts","d":"D-576","why":"D-576: the IPC route and the system-browser opener"},
{"path":"src/renderer/secure-panels.ts","d":"D-576","why":"D-576: the lockstep ambient member"},
{"path":"src/renderer/auth-panels.ts","d":"D-576","why":"D-576: one provider button per declared provider"},
{"path":"tests/integration/auth/oidc.test.ts","d":"D-576","why":"D-576: A3-1..A3-3"},
{"path":"tests/integration/auth/admission.test.ts","d":"D-576","why":"D-576: grants admission"},
{"path":"tests/unit/auth/panel-state.test.ts","d":"D-576","why":"D-576: the provider list in the panel state"},
{"path":"tests/gesture-session.test.ts","d":"D-576","why":"D-576: the OIDC engine is a named sibling path"},
{"path":"src/main/auth/jwt.ts","d":"D-576","why":"D-576: the node:crypto JWS verifier"},
{"path":"demo/pane-drag-demo/demo.mjs","d":"D-576","why":"D-576: rebuilt because shared renderer sources changed (D-118)"},
{"path":"strata/records/auth-a3-providers.md","d":"D-576","why":"D-576: this record"},
{"path":"strata/decisions.md","d":"D-576","why":"D-576: the A3a decision row"}
]}
```
