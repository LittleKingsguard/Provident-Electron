# FR-FOUNDATION-01 — the required decisions, elaborated

**Status:** ELABORATED (rulings owed; no code) · **Date:** 2026-12-22 · **Source:** the operator's *"Elaborate on required
decisions"* after `D-611`.

The revised FR (`D-21`/`D-22`, Provident-Node review) is accepted in principle as a `0.5.0` unit. What follows is the decision
brief: for each choice, the question, the real options, the recommendation, what it costs, and the rows it implies. The
shortest path to closing the FR is a single ruling on **D1–D9**; nothing here needs Emerald's code to change first except the
manifest name if `D3` renames it.

---

## D1 — Service topology: one service, four modules

**The question.** The foundation's supervisor is **per module** (`serviceFor(manifest)` builds `createServiceSupervisor({module,
capabilities, config})`), and `provident-services.json` is keyed `services[<module>][<service>]`. Four Emerald modules declaring
one `gnosis` row are four rows, four operator entries and — if each row carries a `lifecycle` — **four bridge processes**. The
FR's control channel, keys and policy presume **one** service.

**Options.**

- **A. A host-level service identity (recommended).** The operator's file gains a service-level section keyed by service name:
  `{ service, endpoint, policy, key, modules[], enabled, approved }`. A module manifest declares **consumption**
  (`capability: { mode:'host-signed', service:'gnosis' }` or a service row with a `ref`); the host starts the service **once**,
  reference-counted by active consumers, and fans the module-scoped events (`service-ready`/`exited`/`stopped`/`refused`) and
  `ctx.service(name).state()` out to every consuming module. The digest, the key and the control channel are service-scoped.
  Cost: a new service-keyed supervisor table, a migration of the policy schema, a fan-out in the event bus, and a status row
  per service with its modules. This is the only shape in which "one bridge, one key, one revocation set" is true.
- **B. One owner row + remote rows.** One module declares the `lifecycle`; the other three declare the same service **without**
  a lifecycle (a remote row pointing at the endpoint). The host spawns once (the owner's activation), the others forward. Cost:
  activation **ordering/readiness** (a consumer may call before the owner starts → `service-not-ready`/`service-unreachable`),
  the owner's deactivation stops the service for everyone, and four policy entries can **drift** (audience/key/allowlist) unless
  the operator pins them identically. It is the smallest change, but it is a convention, not a model.
- **C. Deduplicate per-module rows by name+endpoint.** The host merges identical rows into one reference-counted service and
  refuses a conflicting declaration. Cost: a merge rule, a "same declaration" equality (or a chosen canonical row), and the
  policy still has four entries to reconcile.

**Recommendation:** **A** for capability-mode services; leave per-module rows for legacy and remote services. The service is the
policy/key subject; the module is the client. If the operator wants the minimum for this release, **B** is acceptable **only**
for an external service the host does not spawn — but then the control channel and per-call identity have no host-owned
service to attach to, which defeats D-22.

**Rows:** one spawn for two consumers; both see `state()`/events; the last deactivation stops it; a conflicting declaration is
refused by name; the status has one service row with its modules.

---

## D2 — The policy's home, and who approves the digest

**The question.** The FR puts `audience`, `scope`, `allowedModules`, `keyIdRef` and `policyDigest` in the **module manifest**.
The foundation computes the approval digest over the **effective** config and the **operator** approves it (`D-598`,
`D-601`); a module-supplied digest is self-approval, and `allowedModules` would let a module set the service's clients.

**Options.**

- **A. Manifest requests, operator approves.** The manifest declares the **requested** mode and (optionally) audience/scope; the
  operator's entry carries the approved `audience`, `scope`, `allowedModules`, `keyIdRef`; the host computes the digest over the
  **effective** policy (manifest request + operator override) and the operator approves. A module's request that differs from
  the operator's policy is either overridden (operator wins) or refused; the effective config decides.
- **B. Operator-only policy (recommended with D1-A).** The manifest declares only the mode (and the service reference); the
  audience/scope/allowlist/key are entirely the operator's service entry. The module cannot ask for or widen an audience.
  Simpler, and the service policy is service-scoped anyway.
- **C. The FR's shape, corrected.** As A but with the policy in the manifest; `policyDigest` and `keyIdRef` still move to the
  operator. This is A with a larger manifest surface.

**Recommendation:** **B** (operator-only policy) for a host-level service. The manifest says *"this service is used with the
host-signed capability"*; the operator says *who may call it, as what, with which key*. The digest is **always** host-computed;
a manifest carrying `policyDigest` or `allowedModules` is `service-lifecycle-malformed`, subject `<service>:policy.<field>`.
The panel's approval shows the policy (audience/scope/allowlist/key id), and any change is `approval-required`.

**Rows:** a manifest `policyDigest`/`allowedModules` is refused by name; the operator policy enters the digest; a policy change
returns to `approval-required`; the panel shows the policy.

---

## D3 — The grammar's name

**The question.** The FR (FINAL) uses `auth:'host-capability'` on the manifest. The foundation already has `capture` (the
service's own stdout credential, `D-605`) and the override's `auth {header, scheme, secretRef}` (the vault secret). A third
`auth` meaning is a documentation trap; FR-27's review chose `capture` over `auth` for exactly this reason.

**Options.**

- **A. `capability` (recommended).** `capability: { mode:'host-signed', service? }` on the manifest; the operator's service
  entry carries `capability: { audience, scope, allowedModules, keyIdRef }`. `capture` and the override's `auth` stand
  unchanged. The consumer's manifests use the foundation's name at adoption; the FR's FINAL is Emerald's decision, not the
  grammar's.
- **B. `identity`.** Same shape, a synonym; “capability” names the artifact (a signed capability), “identity” names the claim.
- **C. Keep `auth`.** Honours the FR's wording but leaves three `auth` meanings; alternatively rename the override's `auth` to
  `vault` — a **breaking** change for every 0.4.x `provident-services.json` and not worth it for a name.

**Recommendation:** **A**. The migration is only Emerald's four manifests (they are not landed against the mode yet) plus the
foundation docs.

---

## D4 — The invocation context: delivery, binding, defaults

**The question.** The FR mints an opaque `InvocationHandle` per tool/action call and lets the module pass it on a service
request. Three things are unstated: **how the handler receives it**, **how the host knows the handle is the current call's**,
and **what a call with no handle does**.

**Options.**

- **Delivery: a second handler argument (recommended).** `ctx.tool(name, (args, invocation) => …)`; existing handlers ignore the
  extra argument (additive). The client-half action/listener bodies and the handler signatures gain the same optional second
  argument where they call services. **Not** a mutable `ctx.invocation`: the `ctx` is per activation and async calls interleave,
  so a property is a race that can leak one call's principal to another.
- **Binding: a per-call register (recommended).** The host keeps a map `handle → {module, principal, roles, kind, origin,
  session, correlation, callId, consumed}`. A service request's handle is accepted **only** if it is in the map, belongs to
  **this** invocation (the call currently running for this module), and is **not consumed**; it is marked consumed at the
  first service call (or at the invocation's end). A stale, foreign, replayed or consumed handle answers
  `invocation-foreign`/`invocation-consumed`; a handle the module constructs is simply not in the map. The module can copy the
  reference; the map is the authority.
- **No handle: refuse (recommended).** A capability-mode service call from a listener, a delivery, or a module's client half
  — contexts with no human/agent invocation — **refuses** with `service-invocation-required` unless the operator policy sets
  `allowModuleOrigin: true`. With it, the host mints a **module-origin** handle (kind `module`, principal `module:<name>`, the
  module's own declared roles), and the bridge's policy decides whether that is enough. The FR's "or a service-level
  credential" is the weaker arm; a silent module credential would make the per-call capability meaningless for exactly the
  background paths.
- **Client-half calls:** `ctx.call` from the module's client half is a **module-origin** call; the principal is the window
  session (the person), the actor the module. The handle carries `origin:'module'`, `kind:'module'`, the session principal and
  the correlation; the bridge maps it as its policy says.

**Rows:** a tool handler receives the handle; a service request with it gets the claims; a stale/foreign/consumed handle is
refused by name; a listener call without policy is refused; with `allowModuleOrigin` it is module-origin; a pane/action call
does not leak a sibling call's principal under concurrency.

---

## D5 — The identity axes

**The question.** The FR's payload has one `role`, `kind:'human'|'agent'`, `transport:'window'|'stdio'|'http'` and a
`principalId`. The foundation's authority is a **set** of roles, has a **module** actor, and its MCP transports are distinct
from the window origin.

**Recommendations.**

- **Roles:** `roles: string[]` — the effective roles the **gate** applied (session roles for a window act; the agent token's
  roles for an MCP connection; the module's declared roles for a module-origin call). `operator` is **not** a builtin role
  (`BUILTIN_ROLES = guest/user/admin`, `src/shared/auth.ts:12`); it is a module-declared or consumer role. A single `role` is
  lossy and must not be introduced.
- **Kind:** a closed `'human' | 'agent' | 'module'`. The window session is human; an agent-token MCP connection is agent; a
  module's own code (client half, listener, delivery) is module. `guest` is a **role**, not a kind; an unauthenticated HTTP
  connection is human-with-guest-role (the consumer maps it to its own guest/`User` policy), and if the operator wants an
  explicit arm, a fourth `anonymous` is the honest spelling — decide.
- **Origin vs transport:** `origin: 'window' | 'mcp-stdio' | 'mcp-http' | 'module'`; `transport: 'stdio' | 'http'` **only** for
  the MCP origins. `window` is not a transport (the FR's `transport:'window'` conflates the two).
- **Principal and session:** `principalId` is an opaque host id — a hash of `provider + subject` from `AuthIdentity`
  (`local`/`os`/`oidc`), the agent token's `id`, or `module:<name>` for module origin; never the raw subject or a token.
  `sessionId` is a host-minted id for the window session (the foundation has no session id today; `AuthSessionView` carries a
  `revision`), revoked on logout. The capability's `exp` is the **minimum** of the policy TTL (≤300 s) and the principal
  credential's own expiry (an agent token can expire sooner).
- **Correlation:** the host mints a correlation id per invocation (or reuses the MCP request id); it is not a security claim.

**Rows:** the claim's roles/kind/origin match the gate for each origin; a module-origin call is distinguishable; a guest is a
role, not a kind; the capability never outlives the token/session; no raw subject/token in any claim.

---

## D6 — The control channel

**The question.** The foundation has **no host→service channel** today: the child's stdio is `['ignore','pipe','pipe']`
(`service-lifecycle.ts:405`) and the host writes nothing to it. The FR says "transport per foundation design" and requires
immediate revocation, which needs one.

**Options.**

- **A. The child's stdin pipe, for a host-spawned service (recommended).** Change the spawn to `stdin: 'pipe'`; a JSON-lines
  control protocol (bounded frames, a small write queue). The OS pipe is **private to the parent/child** — no local process
  can write into it — so the channel is authenticated by the OS; a signed `control-auth` is belt-and-braces (useful when the
  consumer's bridge wants a cryptographic host proof; harmless over a private pipe). The initial public key/`kid`/policy can
  ride the first message (and optionally a reserved `PROVIDENT_CAPABILITY_PUBKEY` env var for a bridge that wants it before
  reading). The revocation set and the current keys are **replayed on every (re)start**, before the bridge accepts
  capabilities; the bridge starts fail-closed.
- **B. A loopback control endpoint, for an external service.** The operator provisions the public key and a control endpoint
  plus the host's control credential; the host connects (a new service member), authenticates with `control-auth`, and sends
  the typed messages. Required only where immediate revocation matters for a service the host does not spawn; it needs the
  `no-connect/adopt` sentence scoped to **calls**, because a management connection is not adopting a call.
- **C. A 0600 file mailbox.** No good for immediate revocation (polling, races); reject.
- **D. No channel (D-22 Option B, expiry-only).** Short-lived per-call capabilities, the host stops issuing on
  deactivate/logout, already-issued tokens live ≤300 s. The honest fallback if the operator does not want A/B yet; the
  consumer bridge fails closed on the 401 after expiry.

**Recommendation:** **A** for spawned services, with the first message carrying the key/policy and restarts replaying them;
**B** only for an external service and only if immediate revocation is required there; otherwise **D** with the ≤300 s bound
stated as the accepted exception. Framing: one JSON object per line, a 64 KiB frame cap, a bounded queue, a redacted log line
per control act, no control message in `ctx`, logs, DOM or the store.

---

## D7 — Keys: storage, rotation, revocation, audit

**The question.** The FR says "the host generates/provisions Ed25519 keys, rotates/retires `kid`s with an overlap window,
delivers immediate revocations". The storage, the lifecycle and the audit are unstated.

**Recommendations.**

- **Storage:** the private key in a **0600 file** under `<userData>/auth/` (the policy file's shape) or the operator vault
  (`safeStorage`/passphrase). The 0600 file is simplest and matches the policy; the vault is stronger where it is armed, at
  the cost of an unlock dependency before a service can start. The public key is what services receive; the private key never
  leaves the host and never appears in logs, events, the status, the DOM or the store.
- **Generation and `kid`:** generate on the first capability-mode enable (or an explicit operator act); `kid` is a random id
  (or the public key's SHA-256 prefix); store `{kid, publicKey, createdAt, notBefore, notAfter?, retiredAt?}`.
- **Rotation:** a new key is provisioned to every capability service **first**; the host starts signing with it; the old key is
  accepted until `retireAt` (the overlap); retired/unknown `kid` → 401. An in-flight capability with the old key is accepted
  only until `retireAt` (or its `exp`, whichever is sooner).
- **Revocation:** principal/session/module/jti, immediate; the bridge's `jti` cache through `exp`; the control message carries
  `{subject, at, reason}`; a restarted service receives the current set. The host's set is in memory; a host restart loses it,
  but the ≤300 s expiry bounds the residual — state that explicitly, and persist only if the operator wants zero-residual.
- **Audit:** one redacted line per provision/rotate/retire/revoke (kid, subject id, module, reason) on the host's log; the
  operator status may show the **key id** and the current revocation count, never key material.
- **Multi-service trust:** any number of services may trust the same host key; the policy is per service; a compromised service
  does not lose the host key.

**Rows:** a key is generated 0600; the public key reaches the service; a rotation accepts old+new until `retireAt` and rejects
the retired one after; a revoke rejects immediately; a restart receives the current keys/revocations; no key material in any
read.

---

## D8 — The 401 and the status surface (nearly settled)

**The question.** The FR maps a service 401 to the consumer's `Unauthenticated` and unreachable/timeout/not-ready to
`EngineUnavailable`, and asks for `ServiceHandle.state()` only.

**Decision.** Accept the consumer's mapping; **no foundation refusal token is needed** — the door already answers the HTTP
`code` (`ServiceAnswer`), and this review withdraws its earlier `service-unauthenticated` recommendation. Keep
`ctx.service().state()` as the module's view. The **operator** `window.provident.services.status()` exists (0.4.1, `D-601`) and
should not be called nonexistent; the FR's canonical reference should say "no `ctx.service().status()`". Optional diagnostics:
a `lastRefusal`/`lastCode` on the operator's status row (not the module's), bounded and secret-free — only if the operator wants
it; not required for the capability.

---

## D9 — Vehicle, version and the immediate half

**Recommendation.**

- **The identity/control subsystem is `0.5.0`** (a new feature/mode; semver-minor). The consumer's `^0.4.2` does not admit it; at
  adoption Emerald pins `^0.5.0` and updates its canonical `hostRange`. The 0.4.x per-module policy file stays valid; the
  service-level capability entry is additive.
- **The transport half is independent and available now:** `capture` (a host-spawned bridge printing a token) or an operator
  vault `auth` (an external bridge) closes Emerald's fail-closed Blocker against a host credential today. Recommended
  sequence: Emerald adopts the 0.4.2 credential now, keeps the per-call identity as the 0.5.0 work.
- **The FR's own D-23/D-24** stay out; no foundation surface.

---

## The ruling in one line each

| # | Decision | Recommendation |
|---|---|---|
| D1 | Topology | A host-level service identity; modules are consumers; one spawn, reference-counted |
| D2 | Policy home | Operator-only service policy; host-computed digest; the manifest names the mode only |
| D3 | Grammar name | `capability` (or `identity`); keep `capture` and the override's `auth` |
| D4 | Invocation handle | Second handler argument; per-call map; consumed; stale/foreign refused; no-handle refuses unless `allowModuleOrigin` |
| D5 | Identity axes | `roles: string[]`; `kind: human|agent|module`; `origin` + MCP `transport`; opaque principal; minted `sessionId`; `exp ≤` the credential |
| D6 | Control channel | stdin pipe for spawned services; loopback control only for an external one; replay on restart; else expiry-only |
| D7 | Keys | 0600 file or the vault; generated once; rotate with overlap; revoke immediately or bound by ≤300 s; audited, redacted |
| D8 | 401/status | Consumer maps the code; `state()` only on the module; the operator status exists; optional `lastRefusal` |
| D9 | Vehicle | `0.5.0`; the consumer widens; the 0.4.2 transport credential is available now |

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"strata/decisions.md","d":"D-612","why":"D-612: the elaborated-decisions row"},
{"path":"strata/records/fr-foundation-01-decisions.md","d":"D-612","why":"D-612: this brief"}
]}
```
