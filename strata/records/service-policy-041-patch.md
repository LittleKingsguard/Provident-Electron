# `0.4.1` — the service policy's operator settings: approve/enable/disable in the isolated panel, and the live reload

**Status:** PREPARED (tree at `0.4.1`; publish awaits the operator's OTP) · **Date:** 2026-12-21 · **Source:** the operator's
*"Proceed with owed work"*, closing `D-600`'s first two owed items.

## The policy write

- **`src/main/modules/service-config.ts`** gains `servicePolicyAction(config, module, declaration, action)` for
  `enable|disable|approve` and `writeServiceConfig(userDataDir, config)` (atomic, 0700/0600). **Approve** writes the current
  **effective-config digest** and a **display snapshot** (mode/endpoint/command/args/ready/stop/restart/auth header+secretRef/
  methods/checks — never a secret value). A module update that changes an unpinned field returns to `approval-required`; the
  snapshot lets the panel show the approved command beside the current one.
- **`IPC_SERVICE_POLICY`** is **admin-gated in main** (the main session's roles, never a renderer claim); the answer is the
  fresh status. The `IPC_SERVICE_STATUS` read is admin-gated the same way. The policy file is the seed; the panel writes it
  through this route.
- **`refreshServicePolicy(config)` / `supervisor.reload(config)`** stop the live records, rebuild the effective set and start
  the newly approved services **without reactivating the module**. The status read now carries `enabled`, the effective
  `command` and `checks`, the `approved` digest and the `approvedSnapshot`.

## The panel

The isolated **Auth settings…** panel (`src/renderer/auth-admin.ts`) gains a **Services** section: per service the state,
mode, effective command, checks, the current/approved digest and the approved command (when a snapshot stands), with
**Refresh / Enable / Approve / Disable**. Every write goes through `window.provident.services.policy` (the admin-gated IPC);
the panel is graph-isolated, so the app graph and MCP cannot read it. The spawn remains the supervisor's.

## The live quit row

`SL-15` starts a real supervisor and calls `stopAllServices()` (the same function the app's `will-quit` hook calls), asserting
the child is killed and the state `stopped`. `SL-13` drives the policy act and the file (0600, the digest/snapshot, the
enable/disable flag); `SL-14` drives the reload (a disabled service starts after approval without a module reactivation).

## Owed after this

- The consumer's `astrographer-gnosis` lifecycle and the dev-bridge retirement (their acceptance).
- A protocol/mTLS adapter remains out of scope; the remote must speak the module's HTTP paths/methods.

## Gates and artifact

See `strata/records/foundation-041-prepublish.md`.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"src/shared/types.ts","d":"D-601, D-602","why":"D-601: the policy request/answer and the status fields; D-602: the appUserModelId branding member"},
{"path":"src/main/modules/service-config.ts","d":"D-601","why":"D-601: the policy act, the snapshot and the atomic write"},
{"path":"src/main/modules/service-lifecycle.ts","d":"D-601","why":"D-601: the reload, the refresh and the status fields"},
{"path":"src/main/main.ts","d":"D-601, D-602","why":"D-601: the admin-gated policy/status IPC and the mutable policy; D-602: app.setAppUserModelId in the branding apply and the boot default"},
{"path":"src/main/preload.ts","d":"D-601","why":"D-601: the `services.policy` bridge member"},
{"path":"src/renderer/secure-panels.ts","d":"D-601","why":"D-601: the ambient services policy declaration"},
{"path":"src/renderer/auth-admin.ts","d":"D-601","why":"D-601: the isolated panel’s Services section"},
{"path":"docs/guides/services.md","d":"D-601","why":"D-601: the panel and the policy route"},
{"path":"README.md","d":"D-601, D-602","why":"D-601: the release line names the prepared 0.4.1 settings; D-602: and the user model id"},
{"path":"package.json","d":"D-580","why":"D-580: the version moves 0.4.0 -> 0.4.1"},
{"path":"demo/pane-drag-demo/demo.mjs","d":"D-118","why":"D-118: rebuilt because the renderer/version are demo inputs"},
{"path":"tests/integration/module-system/service-lifecycle.test.ts","d":"D-601","why":"D-601: SL-13..SL-15"},
{"path":"strata/decisions.md","d":"D-601, D-602","why":"D-601: this batch's ruling; D-602: the branding batch's ruling"},
{"path":"strata/records/service-policy-041-patch.md","d":"D-601","why":"D-601: this record"}
]}
```
