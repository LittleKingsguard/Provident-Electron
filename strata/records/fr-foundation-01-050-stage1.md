# FR-FOUNDATION-01 — `0.5.0` stage 1: the contract, the policy gate and the invocation handle

**Status:** IN PROGRESS (`0.5.0` stage 1 of the FR; **not for publish**) · **Date:** 2026-12-22 · **Source:** the operator's
*"Proceed on FR"* with the full-`0.5.0` staging choice (including the external socket) and the `capability: { audience, scope,
keyIdRef }` member.

The source tree carries the **issuance core**; the package version stays **`0.4.3`** (the `0.5.0` bump moves with the release prep). The capability mode is **fail-closed**: a policy-approved capability
service is refused at start with `capability-control-unavailable` until the service-level runtime and the control channel land
in stage 2. Nothing is published; `0.4.3` remains the registry's latest.

## What landed

### The shared contract

- `src/shared/types.ts`: `ServiceAuthMode` (`'host-capability'`), `CapabilityPolicyRequest` (`{audience, scope, keyIdRef}`),
  `CapabilityPolicySnapshot` (the operator's service-level record with the allowlist, digest and approval), `CapabilityControlKey`,
  `CapabilityControlRecord` (the host control keys, the external bridge keys and the control endpoint),
  `CapabilityPolicies` (`services[service]` + `_control[service]`), `CapabilityKind`, `CapabilityTransport`; and
  `ModuleServiceDeclaration.auth` / `capability`.
- `src/shared/module-manifest.ts`: `CapabilityPolicyRequest` joins the published manifest leaf (**37 names**).
- `src/shared/capability.ts` (pure, no `node:` imports): the mode token, the canonical JSON (sorted keys, compact, no
  non-canonical values), base64url-no-pad, the exact signing input/token, the policy digest input (sorted-unique allowlist),
  the closed request/snapshot grammar, the module-name grammar, the role set (`capabilityRolesOf`) and precedence, and the
  time predicates (`0 < exp-iat <= 300000`, `exp > now`, `iat <= now+30000`; an old `iat` accepted).
- **The shared vector** (`CAP-1`): the published Emerald canonical `capabilityValidation.sharedTestVectors` is embedded as a
  copy with provenance and verified byte for byte — canonical header/payload, both base64url values, the signing input, the
  token, the verification key's SPKI DER, the Ed25519 signature, the policy canonical JSON and the policy digest. The signer's
  round trip and the exact time boundaries are `CAP-2`/`CAP-3`; the closed request/snapshot grammar is `CAP-4`; the roles and
  module-name grammar `CAP-5`.

### The invocation context

- `src/shared/module-contract.ts`: `InvocationHandle` (an opaque symbol), `InvocationCaller`, `HostInvocationContext`,
  `ServiceRequestOptions`; `ServiceHandle.request(request, options?)`; the `MainHalfCtx.tool` handler's ADDITIVE second argument;
  `ModulePort.invoke(toolName, args, caller?)`.
- `src/main/modules/invocation.ts` (new): the per-call register — `mintInvocation(caller, module)` mints the symbol and holds
  the claims; `resolveInvocation(handle, module)` answers only for the same module and a live invocation;
  `settleInvocation` deletes it at the handler's settle; `activeInvocations` is the zero-proof read.
- `src/main/modules/index.ts`: the executor's `invoke` mints the context for a caller, hands it to the handler, and settles it
  on every arm (sync value, settled value, rejection, throw); a host-internal/fixture call mints none.
- `I-19`: the handler receives the context as its second argument (principal, roles, kind, origin, correlation, the symbol);
  a no-caller invoke gets `undefined` and mints no handle.
- `CS-5`: the register's binding/one-shot/foreign-module/settle arms.

### The policy gate and the admission

- `src/main/modules/admission.ts`: the mode token is the only value; the mode is refused beside `capture`; a capability request
  without the mode is dead data; the capability-mode **module name** must conform to `^[a-z][a-z0-9-]{0,63}$`; the request is
  the closed `{audience, scope, keyIdRef}` — a manifest carrying `policyDigest` or `allowedModules` is refused by field.
- `src/main/modules/service-config.ts`: the additive `capabilityPolicies` key is read; `capabilityPolicyDigest` is the SHA-256
  of the canonical policy JSON; `effectiveService` gains the capability gate — the service-level snapshot must exist, the
  module must be in `allowedModules`, the request's fields must equal the snapshot, the digest must agree, a control public key
  must stand, and an external service needs its control endpoint and bridge public key; the operator's vault `auth` or override
  `capture` beside the mode is a refusal (`<name>:auth`) with no precedence. Every miss is `approval-required` with a named
  reason (`policy-missing`, `policy-digest`, `module-not-allowed`, `policy-mismatch`, `control-key`, `control-endpoint`).
- `src/main/modules/service-lifecycle.ts`: a capability service with a withheld policy stays `approval-required` and logs
  `service-capability-approval-required`; an approved one is **refused fail-closed**
  (`capability-control-unavailable`) until the runtime lands, and no child is spawned (`CS-4`).

## What remains — stage 2

1. **The service-level runtime** (`D-27`): one process, one control connection and one key ring per service, per-module clients
   reference-counted; the per-module supervisors become clients, the events fan out, the last release tears it down.
2. **The signer and the request**: the two key tiers (the control key in the vault/OS keystore, the capability ring keys in
   memory), the per-request claims from the invocation handle, the `Authorization`/`X-Provident-Module`/`X-Provident-Correlation`
   headers, the service's 401 as its answer, the no-handle refusal at the door.
3. **The control channel**: the fd3/fd4 OS-private pipe pair (hello/`controlAuth`/acks/`seq`/snapshot/replay/restart) and the
   external mutually authenticated loopback socket (the bridge's operator-provisioned identity, the impostor refusal);
   `provisionKey`/`overlapKey`/`retireKey`/`revoke`/`policyUpdate`; the key lifecycle and the audit.
4. **The caller threading**: the MCP connection's authority (the agent-token kind/principal, the shared-token operator, the
   guest), the window session (the live `sessionId`, the principal), the main role/keyboard paths, the client-half `ctx.call`;
   the no-handle consequence for listeners/deliveries.
5. **The panel/IPC**: the isolated settings panel's capability-policy section (the fields + Approve; the key id/state; no MCP
   tool) and the control-key provisioning/rotation.
6. **The bridge double and the rows**: a real spawned child (fd3/fd4) and an external socket double that verify the shared
   vector's token and the control handshake; the end-to-end capability row; the 64/65 policy boundary; the no-handle,
   401-answer, revocation and rotation rows.
7. **The release**: the docs (`services.md`), the `0.5.0` prepublish/decision/publication records, the four legs and the
   artifact, the consumer's `^0.5.0` pin at adoption.

## Gates (stage 1)

- `typecheck` and `typecheck:tests` clean; `build` clean (**37 published names**, 5 declaration files); the demo bundle rebuilt
  (`D-118`); the full suite **3,634 passed / 2 skipped of 3,636** (260 files), **no red**; `battery` **185 checks / 0
  failures**. (The earlier run's two reds were this record's own filing and the new file's `F-9(b)` census, both fixed; the
  `M-7` app-branding sensitivity belongs to the `0.5.0` version bump, not this source, and is carried in the prep finding above.)

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"src/shared/types.ts","d":"D-617","why":"D-617: the capability mode/policy/control types and the declaration members"},
{"path":"src/shared/capability.ts","d":"D-617","why":"D-617: the pure capability grammar, canonical JSON/base64url and predicates"},
{"path":"src/shared/module-contract.ts","d":"D-617","why":"D-617: the invocation handle/context, request options and the handler's second argument"},
{"path":"src/shared/module-manifest.ts","d":"D-617","why":"D-617: CapabilityPolicyRequest joins the published leaf"},
{"path":"src/main/modules/admission.ts","d":"D-617","why":"D-617: the mode/request/module-name/capture-exclusion admission"},
{"path":"src/main/modules/service-config.ts","d":"D-617","why":"D-617: the capabilities file key, the digest and the effective gate"},
{"path":"src/main/modules/service-lifecycle.ts","d":"D-617","why":"D-617: the approval state and the fail-closed capability start"},
{"path":"src/main/modules/invocation.ts","d":"D-617","why":"D-617: the per-call invocation register"},
{"path":"src/main/modules/index.ts","d":"D-617","why":"D-617: the executor's caller/handle minting and settle"},
{"path":"src/main/modules/activation.ts","d":"D-617","why":"D-617: the handler map's additive second argument"},
{"path":"tests/unit/capability.test.ts","d":"D-617","why":"D-617: CAP-1..CAP-5, the shared vector and the grammar"},
{"path":"tests/unit/module-manifest.test.ts","d":"D-617","why":"D-617: the published census gains CapabilityPolicyRequest"},
{"path":"tests/integration/module-system/capability-service.test.ts","d":"D-617","why":"D-617: CS-1..CS-5, the admission/policy gate/start/register"},
{"path":"tests/integration/module-system/executor.test.ts","d":"D-617","why":"D-617: I-19, the handler's second argument"},
{"path":"tests/gesture-session.test.ts","d":"D-617","why":"D-617: F-9(b)'s sibling census names the new src/main/modules/invocation.ts"},
{"path":"demo/pane-drag-demo/demo.mjs","d":"D-118","why":"D-118: rebuilt because the shared types/admission are demo inputs"},
{"path":"strata/decisions.md","d":"D-617","why":"D-617: the stage-1 ruling"},
{"path":"strata/records/fr-foundation-01-050-stage1.md","d":"D-617","why":"D-617: this record"}
]}
```
