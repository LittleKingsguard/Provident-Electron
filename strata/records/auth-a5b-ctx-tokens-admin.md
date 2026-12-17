# A5b — `ctx.auth`, per-user agent tokens, resource gating and the operator auth settings

**Status:** LANDED in the tree (A5b; 0.2.0 prepared) · **Date:** 2026-12-17 · **Source:** the operator's *"Continue with the
owed features and include in 0.2.0"* · **Plan:** `strata/records/auth-channel-plan.md`; A5a `D-579`.

## The module halves' `ctx.auth`

`ModuleAuth` (`has`, `roles`, `onChange`) joins **both** ctxs: the main half's tenth key and the client half's twelfth. The
main host binds it to the auth service and **releases a withdrawn module's handlers** in `onActivationChanged`; the
renderer binds it to the auth snapshot and the bridge's change delivery. It is UX — every door still enforces.

## Per-user agent tokens

An admin issues an opaque token (`issueAgentToken(label)`), captured with the session's roles; `agentRoles(token)` verifies
it timing-safely, and `revokeAgentToken(id)` removes it. The HTTP transport accepts a recognized bearer as the connection's
authority (bypassing the shared security token's check for that request); otherwise it falls back to the shared token, then
guest. Tokens are in memory; a restart revokes them. The list carries `{id,label,roles,subject,createdAt}`, never the token.

## Resource and foundation gating

A guest HTTP connection gets **no resources** (the rendered HTML can carry whatever the window session sees) and no
`provident.*` foundation tool; only module tools whose `auth.gates.tools` admit it. `module.list` remains readable; install
and update remain admin.

## The operator surface

`src/renderer/auth-admin.ts` is a second **isolated** graph in the shell's `#auth-admin-host`, opened from the overlay
dialog's “Auth settings…” button. It shows the vault arm, a passphrase control (creates a passphrase vault and migrates the
sealed entries), each provider's sealed state with Save/Clear, and the agent-token list with Issue/Revoke. Every write is
admin-gated in the service; the app graph and MCP cannot read the panel.

## Tests

`I-20` (main ctx auth + onChange), `AC-1` (client ctx auth + onChange), `A5-1` (issue/verify/revoke; guest refused),
`A5-2` (passphrase vault install; guest refused), `V-4` (`forcePassphrase`), plus the four old ctx-key rows updated to the
new member sets.

## Gates

`npm test` **3,576 passed / 2 skipped of 3,578** on the idle-host reading; the final run under load read **3,575 passed /
1 failed / 2 skipped**, the known 5 s `theme-control` row, which passes alone 61/61. `typecheck` / `typecheck:tests` / `build` clean (published types: 5 files, 33 names); `battery`
**185/0**.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"src/shared/module-contract.ts","d":"D-582","why":"D-582: ModuleAuth and the two ctx keys"},
{"path":"src/main/modules/activation.ts","d":"D-582","why":"D-582: the main ctx binds authFor"},
{"path":"src/renderer/extensions.ts","d":"D-582","why":"D-582: the client ctx binds authFor"},
{"path":"src/main/main.ts","d":"D-582","why":"D-582: authFor, agent-token HTTP authority, passphrase vault, admin broadcast"},
{"path":"src/renderer/renderer.ts","d":"D-582","why":"D-582: the auth snapshot and the admin panel host"},
{"path":"src/shared/auth.ts","d":"D-582","why":"D-582: agent-token and secret-state shapes"},
{"path":"src/main/auth/service.ts","d":"D-582","why":"D-582: issue/verify/revoke tokens and vault replacement"},
{"path":"src/main/auth/vault.ts","d":"D-582","why":"D-582: forcePassphrase"},
{"path":"src/shared/auth-channels.ts","d":"D-582","why":"D-582: agent, vault and admin routes"},
{"path":"src/main/preload.ts","d":"D-582","why":"D-582: the bridge members"},
{"path":"src/renderer/secure-panels.ts","d":"D-582","why":"D-582: the lockstep ambient declaration"},
{"path":"src/renderer/auth-admin.ts","d":"D-582","why":"D-582: the isolated operator auth settings"},
{"path":"src/renderer/index.html","d":"D-582","why":"D-582: the #auth-admin-host mount"},
{"path":"src/shared/demo-envelope.ts","d":"D-582","why":"D-582: the overlay dialog's Auth settings opener"},
{"path":"src/main/mcp-server.ts","d":"D-582","why":"D-582: per-user agent tokens, resource and foundation gating"},
{"path":"tests/integration/module-system/executor.test.ts","d":"D-582","why":"D-582: I-20 and the ctx keys"},
{"path":"tests/unit/module-system/executor.test.ts","d":"D-582","why":"D-582: the ctx key sets"},
{"path":"tests/unit/module-system/auth-ctx.test.ts","d":"D-582","why":"D-582: AC-1"},
{"path":"tests/module-image.test.ts","d":"D-582","why":"D-582: the client ctx key set"},
{"path":"tests/module-queue.test.ts","d":"D-582","why":"D-582: the client ctx key set"},
{"path":"tests/module-router.test.ts","d":"D-582","why":"D-582: the client ctx key set"},
{"path":"tests/module-transform.test.ts","d":"D-582","why":"D-582: the client ctx key set"},
{"path":"tests/integration/mcp-surface/authority.test.ts","d":"D-582","why":"D-582: the guest foundation/resource rule"},
{"path":"tests/integration/auth/session.test.ts","d":"D-582","why":"D-582: A5-1/A5-2"},
{"path":"tests/integration/auth/vault.test.ts","d":"D-582","why":"D-582: V-4"},
{"path":"tests/gesture-session.test.ts","d":"D-582","why":"D-582: the auth-admin sibling path"},
{"path":"demo/pane-drag-demo/demo.mjs","d":"D-582","why":"D-582: rebuilt because shared/main sources changed (D-118)"},
{"path":"strata/modules.json","d":"D-582","why":"D-582: the auth row claims auth-admin.ts"},
{"path":"strata/records/auth-a5b-ctx-tokens-admin.md","d":"D-582","why":"D-582: this record"},
{"path":"strata/decisions.md","d":"D-582","why":"D-582: the A5b decision row"}
]}
```
