# FR-FOUNDATION-01 — `0.5.0` stage 2: the service-level runtime, the signer, the control channel, the caller threading and the panel

**Status:** COMPLETE (implementation; the `0.5.0` release is prepared at `strata/records/foundation-050-prepublish.md`,
awaiting the operator's OTP) · **Date:** 2026-12-22 (release reading 2026-12-23) · **Source:** the operator's
*"Continue"* after stage 1 (`D-617`), on the full-`0.5.0` choice (including the external socket).

The package is at **`0.5.0`** (prepared); the release check is GREEN and publish awaits the operator's OTP. The capability
mode is **no longer fail-closed**: an approved capability service acquires the service-level runtime,
authenticates its control channel and serves signed requests. A service with no operator-provisioned control key is refused
`capability-control-unavailable` before a child is spawned.

## What landed

### The signer and the claims (`src/main/modules/capability-signer.ts`)

- The in-memory Ed25519 **capability ring**: `keyIdRef` is the policy's stable ring id; one key is generated at start; the
  newest live key issues; `provision`/`overlap`/`retire` are the wire's lifecycle and a kid rotation needs no re-approval.
- **The claims** (`v`, `aud`, `scope`, `sub`, `module`, `roles`, `kind`, `transport`, `sessionId?`, `iat`, `exp`, `jti`,
  `kid`) exactly as the canonical's closed payload: the builtin role subset only, a human non-empty (the public `guest`
  arm), an agent empty, `sessionId` only when the caller has one, a 32-hex `jti`, and the time predicates
  (`0 < exp-iat <= 300000`, `exp > now`, `iat <= now+30000`).
- **The token size** is checked at issuance (`MAX_CAPABILITY_TOKEN_BYTES`), and the **control capability** is a separate
  closed schema (`typ:'control'`, `aud:'provident-control'`, `scope:'service-control'`, `sub:'host'`) bound to the bridge's
  one-time `connNonce` and signed by the operator-provisioned control key.
- `generateControlKeyPair` is the panel's provisioning primitive (public PEM out, private PKCS#8 PEM sealed in the vault).

### The control channel (`src/main/modules/capability-control.ts`)

- **The fd3/fd4 arm**: host→bridge JSON-line frames on fd3, bridge→host acks on fd4, separate from the log-only stdout/stderr
  pipes. The spawn is `['ignore','pipe','pipe','pipe','pipe']`.
- **The external arm**: the operator's `controlEndpoint` over `net`/`tls`; the bridge's `controlHello` must carry a
  `bridgeKid`/`bridgeSignature` over `provident-control-hello.<service>.<nonce>` that verifies against the
  operator-provisioned `bridgePublicKeys[]`, so a local impostor on the listener is refused before any key/revocation state
  moves.
- **The handshake**: `controlHello {connNonce}` → `controlAuth` (seq 1) → ack → the full policy/key/revocation snapshot,
  one frame at a time and each acked. The pre-parse size bound is `MAX_CONTROL_MESSAGE_BYTES`; a duplicate ack is
  idempotent, an ack for a frame never sent is `control-resync-required`, and every failure closes the connection.

### The service-level runtime (`src/main/modules/capability-runtime.ts`)

- **One process, one control connection, one key ring per service**, with per-module clients reference-counted in a
  process registry; the last release stops the process, closes the control channel and drops the ring. A second module
  declaring a different endpoint/lifecycle/policy for the same service is refused `capability-service-conflict` rather than
  opening a second bridge.
- **The signed request**: `resolveInvocation(handle, module)` first (a missing, settled or foreign handle is
  `service-invocation-required`, and no key is touched), then the method/path/origin checks, the per-call token and the
  `Authorization`/`X-Provident-Module`/`X-Provident-Correlation` headers. A 401 is the service's answer, not a host rewrite.
- **Lifecycle**: checks, allocated port/`${PORT}`, reserved env, cwd, log ring, stdout/http readiness, bounded restart (a
  restart is new pipes + new nonce + new `controlAuth` + a fresh snapshot). A module's release sends an immediate `revoke`
  (`kind:'module'`) before the last client may close the channel. `rotate()` provisions, overlaps and later retires; a
  `revoke` is retained through the maximum capability validity (`MAX_CAPABILITY_TTL_MS + MAX_CLOCK_SKEW_MS`).
- The supervisor (`src/main/modules/service-lifecycle.ts`) delegates a capability record's state, request, status and
  lifetime to its runtime client and releases it on stop/reload.

### The caller threading

- `src/main/auth/service.ts` mints a **live `sessionId`** at sign-in (and at boot in open mode), replaces it at the next
  sign-in and clears it at sign-out; `AuthSessionView.sessionId` is the additive snapshot member and `AuthService.sessionId()`
  the main-side read.
- `src/main/mcp-server.ts`: each dynamic tool invocation builds an `InvocationCaller` from the connection's authority — the
  agent token's own record id (the `AgentAuthority.id`), the builtin role set, `kind` (`agent` for an agent token, `human`
  otherwise), the transport (`stdio`/`http`) and a fresh correlation — and `invokeModuleTool` hands it to `door.invoke`.
- `src/main/main.ts`: the window session's caller is read at each call (principal hashed from provider+subject, the live
  session id, the role set, `window` origin); the module channel's `ctx.call` and the menu/keyboard module paths pass it, so
  a listener/delivery or a client half without a live window session mints no handle.

### The panel and the IPC (`src/main/main.ts`, `src/main/preload.ts`, `src/renderer/auth-admin.ts`)

- `window.provident.services.capability({service, action, …})`: **approve** the service snapshot (host-computed digest,
  sorted-unique allowlist, provenance) and **provision-control-key** (Ed25519 pair; the public record in the file, the
  private half sealed as `control:<kid>`), both admin-gated in main and both reloading the live supervisors.
- The isolated Auth settings panel's Services section paints the capability fields, the host digest, the control key
  ids/states and the live ring kids, with **Approve capability** and **Provision control key**.
- `ServiceStatusRecord` gains the additive `capability` member (audience/scope/keyIdRef/allowlist/digest/approved/reason,
  the ring kids and the control key states); no private key enters a status row or a log.
- `writeServiceConfig` now persists `capabilityPolicies` beside `services`; `capabilityPolicyAction` and `withControlKey` are
  the pure policy writes, and `controlKeyState` is the panel's read.

## The shared vector and the bridge double

`CAP-1` still verifies the published Emerald vector byte for byte. `CS-7` verifies a freshly issued token with
`node:crypto` against the ring's public half and asserts the claims/headers; `CS-8` drives the control handshake and the
size/seq rules; `CS-9` stands up a real loopback bridge and drives the external mutually authenticated arm (and the
snapshot only after the hello verifies); `CS-10` is the 64/65 allowlist boundary; `CS-11` is the panel's snapshot/key writes
and the file round trip; `CS-12` proves the supervisor acquires the runtime and the last release stops it; `CS-13` proves a
capability declaration never takes the legacy approval-by-absence arm; `CS-14` proves rotation and revocation ride the live
channel; `CS-15` spawns a real child that opens fd3/fd4, acks the handshake/snapshot and keeps its stdout on the log pipe. `CC-1` proves the MCP caller reaches the door; `A2-7` proves the session id's life.

## The `0.5.0` prep finding, re-read

The stage-1 record carried a finding that the `0.5.0` bump reddened `M-7` (module branding). On this stage-2 tree the same
bump was rebuilt and `M-7` passed (the row and nine siblings green). The earlier reading is therefore **not reproducible**
on the current source; the release prep must re-run the full suite at the actual `0.5.0` bump before the tag, and the
finding stays recorded until that run replaces it.

**A test-wait note, not a product change.** The full suite runs the e2e project beside the suite project (`AN-54`); on a
host loaded by unrelated work, `M-7`'s four-second delivery poll could end before the renderer's landing even though the
row passed alone (the whole file, ten rows, green). The poll is widened to twelve seconds (`D-618`); it still breaks on the
landing, and a brand that never lands is still the row's red.

## Gates (stage 2, version `0.4.3`)

The `0.5.0` release reading is `strata/records/foundation-050-prepublish.md`; the rows below are the stage-2 tree before the
version bump.

- `typecheck` and `typecheck:tests` clean; `build` clean (**37 published names**, 5 declaration files); the demo bundle
  rebuilt; the full suite **3,651 passed / 2 skipped of 3,653** (263 files), **no red**; `battery` **185 checks / 0
  failures**.
- The full suite was run with `--testTimeout=30000` on a host under unrelated heavy load (the e2e project runs beside the
  suite project by `AN-54`, and several 5-second-default rows otherwise time out); every assertion is unchanged. `M-7`'s
  delivery poll is widened to twelve seconds for the same reason (`D-618`), and it still breaks on the landing.

## What remains — publish

1. The `0.5.0` version bump, prepublish check and gates are landed (`foundation-050-prepublish.md`); the release check is
   GREEN.
2. The operator's npm OTP act; then the registry reading, the publication record and the `v0.5.0` tag.
3. The consumer's `^0.5.0` pin at adoption; the Emerald side verifies the same shared vector and the bridge's own 13-step
   validation.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"src/shared/types.ts","d":"D-618","why":"D-618: the capability status/panel members and the capability IPC request"},
{"path":"src/shared/auth.ts","d":"D-618","why":"D-618: the live session id and the agent token's principal id"},
{"path":"src/shared/module-contract.ts","d":"D-618","why":"D-618: the no-handle refusal name"},
{"path":"src/main/modules/capability-signer.ts","d":"D-618","why":"D-618: the Ed25519 ring and the control capability"},
{"path":"src/main/modules/capability-control.ts","d":"D-618","why":"D-618: the fd3/fd4 and external control channel"},
{"path":"src/main/modules/capability-runtime.ts","d":"D-618","why":"D-618: the service-level runtime, signer, request and key life"},
{"path":"src/main/modules/service-lifecycle.ts","d":"D-618","why":"D-618: the supervisor acquires/releases the runtime"},
{"path":"src/main/modules/service-config.ts","d":"D-618","why":"D-618: the capability policy write, control key and file round trip"},
{"path":"src/main/auth/service.ts","d":"D-618","why":"D-618: the session id mint/replace/clear and the agent principal id"},
{"path":"src/main/mcp-server.ts","d":"D-618","why":"D-618: the MCP connection's invocation caller"},
{"path":"src/main/module-channel/index.ts","d":"D-618","why":"D-618: the window session's caller on ctx.call"},
{"path":"src/main/main.ts","d":"D-618","why":"D-618: the window caller, the control key read and the capability IPC"},
{"path":"src/main/preload.ts","d":"D-618","why":"D-618: the services.capability bridge member"},
{"path":"src/renderer/auth-admin.ts","d":"D-618","why":"D-618: the panel's capability section"},
{"path":"src/renderer/secure-panels.ts","d":"D-618","why":"D-618: the bridge declaration's lockstep member"},
{"path":"docs/guides/services.md","d":"D-618","why":"D-618: the operator's host-capability section"},
{"path":"docs/guides/modules.md","d":"D-618","why":"D-618: the module author's invocation/service section"},
{"path":"tests/unit/capability-signer.test.ts","d":"D-618","why":"D-618: CG-1..CG-5, the claims/ring/control rows"},
{"path":"tests/integration/module-system/capability-runtime.test.ts","d":"D-618","why":"D-618: CS-6..CS-9 and CS-15, the runtime/control/external/real-child rows"},
{"path":"tests/integration/module-system/capability-service.test.ts","d":"D-618","why":"D-618: CS-10..CS-14, the policy boundary/panel/runtime acquisition/legacy exclusion/rotation"},
{"path":"tests/integration/mcp-surface/capability-caller.test.ts","d":"D-618","why":"D-618: CC-1, the MCP caller"},
{"path":"tests/integration/auth/session.test.ts","d":"D-618","why":"D-618: A2-7, the session id's life"},
{"path":"demo/pane-drag-demo/demo.mjs","d":"D-118","why":"D-118: rebuilt because the shared types/admission are demo inputs"},
{"path":"tests/e2e/modularity/module-executor.test.ts","d":"D-618","why":"D-618: M-7's delivery wait widened under the e2e-beside-suite project load; the assertion is unchanged"},
{"path":"tests/gesture-session.test.ts","d":"D-618","why":"D-618: the sibling census names the three new src/main/modules/capability-*.ts files"},
{"path":"strata/decisions.md","d":"D-618","why":"D-618: the stage-2 ruling"},
{"path":"strata/records/fr-foundation-01-050-stage2.md","d":"D-618","why":"D-618: this record"}
]}
```
