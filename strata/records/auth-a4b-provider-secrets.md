# A4b — provider client secrets: the vault, the admin gate and the token exchange

**Status:** LANDED in the tree (A4b API; the visible settings control remains owed) · **Date:** 2026-12-17 ·
**Source:** the operator's *"Continue"* · **Plan:** `strata/records/auth-channel-plan.md`; A4a `D-577`.

## What landed

- **`Service.setProviderSecret(providerId, secret)`** — admin-only (`auth-forbidden` otherwise), refuses an unknown
  provider, seals under `provider:<providerId>:secret` in the vault, and removes it on an empty string. The secret never
  crosses back: the answer is the auth status, and `providerSecrets()` reports only `{id, label?, sealed}`.
- **The provider flow reads the sealed secret** when the vault has one and passes it to the token endpoint as
  `client_secret` (the public-client PKCE arm remains the default). `refresh` carries it too.
- **The bridge** — `setProviderSecret` and `providerSecrets` on `window.provident.auth`, the two main IPC routes, and the
  lockstep ambient declaration.
- **`A3-4`** — a provider that requires a secret refuses the flow without one and completes with the sealed one.

## What remains

The **visible operator settings control** for entering/replacing a provider secret (the bridge is the API; an admin surface
is still owed), and the OAuth2-only provider UI. The secret store itself is the A4a vault: `basic_text`/absent keyring is
refused, and the passphrase fallback is explicit.

## Gates

`npm test` **3,567 passed / 2 skipped of 3,569** on the idle-host reading; a full run under host load may time out the known
5 s `theme-control` row. `typecheck` / `typecheck:tests` / `build` clean (published types: 5 files, 33 names); `battery`
**185/0**.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"src/shared/auth.ts","d":"D-578","why":"D-578: auth-forbidden and the provider-secret state shape"},
{"path":"src/main/auth/oidc.ts","d":"D-578","why":"D-578: client_secret on the token and refresh exchanges"},
{"path":"src/main/auth/service.ts","d":"D-578","why":"D-578: the admin gate, the sealed secret and the provider read"},
{"path":"src/shared/auth-channels.ts","d":"D-578","why":"D-578: the two secret routes"},
{"path":"src/main/preload.ts","d":"D-578","why":"D-578: the bridge members"},
{"path":"src/main/main.ts","d":"D-578","why":"D-578: the two IPC handlers"},
{"path":"src/renderer/secure-panels.ts","d":"D-578","why":"D-578: the lockstep ambient members"},
{"path":"tests/integration/auth/oidc.test.ts","d":"D-578","why":"D-578: A3-4 and the secret flow"},
{"path":"demo/pane-drag-demo/demo.mjs","d":"D-578","why":"D-578: rebuilt because shared/main sources changed (D-118)"},
{"path":"strata/records/auth-a4b-provider-secrets.md","d":"D-578","why":"D-578: this record"},
{"path":"strata/decisions.md","d":"D-578","why":"D-578: the A4b decision row"}
]}
```
