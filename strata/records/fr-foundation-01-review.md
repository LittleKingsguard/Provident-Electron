# FR-FOUNDATION-01 — reviewed: the transport half is already solved; the per-call identity half is a new subsystem

**Status:** REVIEWED; **REVISITED 2026-12-22** after Emerald's D-21/D-22 revision (rulings recommended; no code) · **Date:**
2026-12-22 · **Source:** the operator's *"Review
/home/rarasey/Projects/Emerald/strata/L1/feature-requests/FR-FOUNDATION-01-authenticated-service-handle.md"*, then *"Downstream
updated their feature request for feedback from Provident-Node project, revisit"*.

The filing is Emerald's D-17 Option A: a **host-signed, per-module/per-call capability** on `ctx.service` requests, with
Ed25519, `kid`, `jti`, audience, role/kind/authorship claims, revocation and a trust anchor provisioned into the bridge. It was
filed against `provident-electron ^0.4.2`. This page verifies its premises against **this** tree (the `0.4.3` line), names the
contract's defects, and states the answers the operator owes.

## 1. The filing's claims, verified

| Claim | Tree evidence | Verdict |
|---|---|---|
| "The door sends `fetch(...)` with no `Authorization`" | A declared `capture` (0.4.2, `D-605`) or an operator override `auth` **is** injected: `service-lifecycle.ts:591-607` (`effective.auth` from the vault, else `effective.capture` from stdout). A declaration with neither sends none. | **STALE as stated** — true only for an auth-less declaration |
| "The capture is not exposed" | The capture **is** sent, as the declared header, since `D-605`; a not-yet-captured request is `service-auth-unavailable`. | **FALSE since 0.4.2** |
| "No authenticated per-module identity reaches the bridge" | `ServiceRequest` is `{method, path, body}` (`module-contract.ts:274`); the request has no module, caller, session or connection claim. The module **is** known to the supervisor, so a module claim is fillable; the caller is not. | **CONFIRMED** |
| "A body-supplied caller/actor is forgeable" | True; `ServiceRequest` carries only the body, and the host signs nothing. | **CONFIRMED** |
| "The foundation captures a readiness token" | True, and it now injects it (`D-605`); the **capture is the service's own credential**, not a statement about which module or person is calling. | **CONFIRMED with the correction** |
| "`Authorship`/`mapAuthorship` are shared with the foundation" | No `Authorship` or `mapAuthorship` exists in `src/`; the foundation's identity vocabulary is **roles** (`guest`/`user`/`admin` + module roles) and the **per-connection authority** (MCP `roles`/scope, `mcp-server.ts:1540-1615`). Those names are Emerald's `shared-contracts`. | **FALSE** |
| "The door's refusal names distinguish unauthenticated from unreachable" | A service `401` is an **answered** HTTP response (`ServiceAnswer`'s `code`, `module-contract.ts:280-284`), not a refusal; the closed refusal set has `service-auth-unavailable` (no credential to send) but **no** `service-unauthenticated` (the service rejected one). | **CONFIRMED as an owed, small piece** |
| "Old manifests unchanged" | The grammar is additive; absent members are lawful. | **CONFIRMED** |

**The consequence.** The bridge's stated Blocker (*"any local process can call it"*) is **solvable today** for a
host-spawned service that prints a token (`capture`, 0.4.2) or an external one with an operator vault `auth`: the host
injects the declared header on every request, and a local process without that credential is rejected by the bridge. What
today's door **cannot** say is **who is calling**: the module (known, fillable), the **session/person** and the **connection
kind** (not available — see §2).

## 2. The contract's defects

1. **The name `auth` repeats a rejected shape.** The manifest member is `capture` (`D-605`) and the override's `auth` is the
   vault arm (`ServiceOverride.auth`). A manifest `auth: 'host-capability'` would be a third meaning on one word; FR-27's
   review chose `capture` **because** of this. Name it `identity`/`capability` (e.g.
   `identity: {mode:'host-signed', audience, header}`).
2. **Per-activation vs per-call is conflated.** The lifecycle text says *"per-activation credential … reissues on module
   activation/service restart"*, while the payload carries `role`, `kind`, `transport`, `sessionId` — **per-call** facts. A
   credential minted at activation cannot carry the caller's live session; one minted per call needs the caller's context,
   which the module system does not pass today: `ModuleExecutor.invoke(toolName, args)` (`module-contract.ts:773`) carries no
   authority, `MainHalfCtx.auth` is the **session snapshot** (`authService`), and the MCP connection's roles/scope stand at the
   gate (`mcp-server.ts:1572`, `:1615`) and are not threaded to the handler. **A per-call claim requires a call-context
   design change** (the invocation's authority handed to the handler/`ctx.service`), including the answer for a call made from a
   listener/delivery (no agent, no window act) and from the module's own client half (`ctx.call`).
3. **Downstream vocabulary in a foundation contract.** `Authorship`/`mapAuthorship` and `kind:"human"|"agent"` are Emerald's.
   The foundation should define a **closed** vocabulary (its roles, and at most a principal kind derived from the connection:
   agent token vs window session vs module/client call), and Emerald maps that to its `Authorship` on its side. A foundation
   claim must not carry a consumer's enum.
4. **`aud:"emerald-gnosis"` is consumer data.** The audience must be **declaration data** (the service row), verified by the
   bridge; the foundation mints what the declaration names.
5. **The trust anchor's delivery is unstated.** "Provisioned with the public key at service start via operator-approved
   capture/config" mixes the two directions: `capture` is **service → host** output; the public key is **host → service**
   input. That needs its own host-owned channel (a reserved `PROVIDENT_*` env var or a 0600 file the host writes before
   spawn) and a stated shape for an **external** service the host does not spawn (operator provisioning).
6. **The signing subsystem's justification is thin.** A host-generated **per-module opaque token** provisioned to the bridge
   (a host-owned map: token → module/principal) gives the same *"a local process cannot forge a module"* property without
   Ed25519, `kid`, `jti`, rotation, a revocation list and a public-key channel. Ed25519 buys stateless verification across
   multiple bridges and rotation without re-provisioning; the operator should choose with that trade stated.
7. **Revocation is hand-waved.** "A host-signed revocation list on the same service channel" — the host's host → child
   channel today is **stdout/stdin**: the host writes nothing to a child's stdin and the child writes to stdout. There is no
   host → service data channel. The FR's own parenthetical (short expiry, stop calling) is the honest v1; a revocation list
   needs a real channel and should be a separate ask.
8. **`service.status()` is a health read, not a request log.** `status()` answers state/endpoint/exit/probe/digest/logs; a
   `401` is a request outcome. The named refusal (`service-unauthenticated`) belongs to the **door's answer**, plus at most a
   `lastRefusal` field on the status row; it should not become a state.
9. **Acceptance 5 is consumer-owned.** "Emerald's four manifests declare the mode" is Emerald's work; the foundation can only
   test its own grammar/admission and docs.
10. **The version range does not admit the feature.** `^0.4.2` means `>=0.4.2 <0.5.0`; a new identity subsystem is **0.5.0**.
    Emerald must widen its range (e.g. `^0.5.0`) when the feature lands.

## 3. Recommended ruling

**The FR is well-formed as a problem statement and an acceptance set; its premise is stale and its contract over-reaches.**
Split it into the three pieces that have different owners and vehicles:

- **A — transport authentication (available now, 0.4.2).** The bridge's Blocker is closed by declaring `capture` (a service
  that prints a token on stdout) or an operator `auth` (vault secret): the host sends the header on every request; a local
  process without it gets the bridge's 401. **Emerald can unblock without waiting** for the foundation, and the FR's items 1–2
  should be re-stated against 0.4.2 (`D-605`, FR-27).
- **B — per-call identity (0.5.0, needs a ruling).** A foundation-defined assertion, with: a **call context** in the module
  system (the invocation's authority, and what a delivery/client-half call carries), a **closed vocabulary** (roles + principal
  kind; no consumer enums), the **audience from the declaration**, a **host-owned trust-anchor channel** for the service, the
  **mechanism** (signed capability vs a provisioned per-module token map), and either short expiry only or a real revocation
  channel.
- **C — the 401 mapping (a small patch).** A service `401`/`403` answers the door as `service-unauthenticated` (the caller reads
  the code today), and the status row may carry the last refusal's name. This lands without the identity subsystem and is the
  D-103 lesson's immediate half.

## 4. Answers the operator owes

1. **Does 0.4.2's `capture`/operator `auth` close the bridge's Blocker?** (The review reads the FR as filed against 0.4.0/0.4.1
   and says yes for the transport half.)
2. **Per-activation or per-call identity?** If per-call, is the module system's **call context** (the executor's invocation
   authority reaching `ctx.service`, and the delivery/client-half arm) in scope?
3. **The vocabulary**: the foundation's **roles + principal kind**, with Emerald mapping to its `Authorship` — or does the
   operator want a foundation-level authorship name?
4. **The audience** as declaration data (confirmed?) and the **trust anchor** channel (reserved env / 0600 file / operator
   provisioning for external services).
5. **The mechanism**: Ed25519 signed capability (FR) or a host-generated per-module opaque token map? And **revocation**:
   short expiry only for v1, or a host → service revocation channel as a separate ask?
6. **The 401 mapping** as a small independent patch (recommended now).
7. **Vehicle**: `0.5.0` for B; the consumer widens its range; C can ride the next patch.

## 5. Rows the foundation would owe (once ruled)

- **Grammar/admission**: the new member's shape and refusals (`service-lifecycle-malformed`, the subject shape the tree uses),
  the audience, the mode; old declarations unchanged.
- **The door**: the header(s) on the wire; the claim's provenance (module known; caller context when ruled); no leak in events,
  `state()`, `status()`, logs or `module.list`; `service-unauthenticated` for a 401/403; no unauthenticated retry.
- **The call context** (if B): the invocation's authority reaches the handler; a delivery/client-half call has a stated answer;
  the window session's roles are not silently the connection's.
- **Rotation/lifecycle** (if signed): reissue on activation/restart; the session's logout; the key's storage/rotation; the jti
  cache or the expiry-only stance.
- **The leg/row**: a real bridge double (an HTTP server that verifies the signature/anchor) driven over the built bundle, not
  only a unit double.

## 6. REVISITED 2026-12-22 — the revised FR (D-21/D-22, after the Provident-Node review)

Emerald's revision is a **substantial improvement**, and it accepts the two findings this review made first: the **per-call
context** (D-21 Option A — an opaque `InvocationHandle` minted per tool/action call from the authenticated transport, session,
principal, role, kind and correlation) and the **host→service control channel** (D-22 Option A — key provision/rotate/retire,
immediate revocation, policy updates). It also does the right things this review asked for:

- **Generic foundation:** audience/scope are consumer-defined policy fields; no `emerald-gnosis`/`gnosis`/module names in the
  foundation; the consumer's manifests and canonical JSON own the names.
- **Authorship stays consumer-side:** the host signs principal attributes, and the bridge derives `Authorship` through
  `mapAuthorship`; the foundation applies no second mapping.
- **The 401 mapping moved to the consumer:** the foundation's `ServiceAnswer` already carries the HTTP `code`, so the bridge's
  401 → `Unauthenticated` and the unreachable/timeout/not-ready → `EngineUnavailable` need no new lowercase refusal token.
  **This review withdraws its earlier `service-unauthenticated` recommendation** — the consumer's mapping is accepted.
- **D-23/D-24 are explicitly not foundation-owned** (the event bus staging and the `editor-ui` approver), which keeps the FR
  to the service door.
- **Version/rollout:** the FR states 0.4.3 does not implement the mode and that the consumer will pin the minimum at adoption.

### What remains — the foundation's own design, not gaps in the filing

1. **Topology: one service, four modules.** The foundation's supervisor is **per module**: `serviceFor(manifest)` builds a
   supervisor from that module's `capabilities.services` and its own operator entry, and each activation's service row is its
   own record. Four Emerald modules declaring the same `gnosis` row means four rows, four operator entries, and — if each row
   carries a lifecycle — **four bridge processes**. The FR's control channel and key provisioning presume **one host-owned
   service** with one policy. The foundation needs a **service identity across modules** (a host-level service policy keyed by
   name/endpoint, or an explicit one-owner-row + remote-rows pattern with a stated no-spawn rule), and the four rows must not be
   able to disagree on audience/scope/allowlist/keys.
2. **Policy ownership and the digest.** `policyDigest` and `keyIdRef` in the **module manifest** are a second authority: the
   foundation computes the digest over the **effective** service config and the **operator** approves it (`D-598`, `D-601`),
   and a module cannot approve or pin its own policy. `allowedModules` in a per-module row would let a module set the service's
   client allowlist. The manifest should declare the **requested** mode/audience/scope; the operator's `provident-services.json`
   entry carries the approved policy and key reference; the panel shows the digest; a mismatch is `approval-required`.
3. **The name `auth`.** It still collides with the two existing arms: the manifest's `capture` (`D-605`) and the override's
   `auth` (the vault secret). The foundation's grammar should name the mode (`capability`/`identity`), with the consumer's
   manifests following; the FR's FINAL status records **Emerald's** decisions, not the foundation's grammar.
4. **The handle's binding.** The module **passes** the `InvocationHandle` in `ServiceRequestOptions`, so the host accepts a
   value from the module. It must bind the handle to the **current** invocation (module + call + principal), consume it at the
   service call's end, and refuse a stale, foreign or replayed handle — otherwise a module can hold a past principal's handle
   and launder identity. The handler delivery must be **additive and concurrency-safe** (a second handler argument beside
   `(args)` at `module-contract.ts:461`, not a mutable per-activation `ctx.invocation` that concurrent async calls would race),
   and the client-half (`ctx.call`), listener and delivery arms need a stated answer; with no handle, a capability-mode service
   should **refuse**, not fall back to a silent service-level credential.
5. **The identity axes.** The foundation's authority is a **set** of roles (builtin `guest`/`user`/`admin`, `auth.ts:12`, plus
   module-declared roles); a single `role` claim is lossy and `operator` is not a builtin role. `kind:'human'|'agent'` has no
   arm for the module/client/delivery caller (a third `module` kind, or a stated mapping). `transport:'window'|'stdio'|'http'`
   conflates two axes: the MCP **transport** is stdio/http; the window session is an **origin**, not a transport. The handle
   should carry `roles: string[]`, a closed `kind` including the module arm, and an `origin` distinct from `transport`. The
   `principalId` also needs a definition: the foundation has sessions, provider subjects and agent-token ids, not one principal
   id today.
6. **The control channel's transport and bootstrap.** The foundation has **no host→service channel** today: the child's stdio
   is `['ignore','pipe','pipe']` (`service-lifecycle.ts:405`) — the host writes nothing to it. The FR says "transport per
   foundation design", so the foundation must choose and state: a **stdin pipe** for a host-spawned service (OS-private, no
   local process can inject; the initial public key can ride it or a reserved env var), or a **loopback control endpoint** for
   an external service (which needs the `control-auth` capability and conflicts with the FR's "no connect/adopt mode" unless
   that sentence is scoped to **calls**). Framing, backpressure, reconnect, ordering, the revocation/key **replay on a service
   restart**, and the external-service case need one paragraph each.
7. **Key storage, rotation and audit.** Where the Ed25519 private key lives (a 0600 host file or the vault), the `kid`
   overlap window, `notBefore`/`notAfter`, what a retired key does to in-flight calls, the audit line for a rotation/revocation
   (redacted), and the multi-bridge case (two services trusting the same host key) are unstated.
8. **The status vocabulary, corrected.** `ctx.service(name).state()` is the **module** view (`ServiceStateView`,
   `module-contract.ts:292`), and that is the right module API. But the foundation **does** have an operator
   `window.provident.services.status()` (0.4.1, `D-601`, admin-gated; `preload.ts:116`). The FR's canonical reference should say
   "no `ctx.service().status()`", not "no `service.status()` API", or a reader will delete a shipped operator surface.
9. **Version.** A new identity/control subsystem is **0.5.0**; `^0.4.2` does not admit it. The FR's "pin at adoption" is right;
   the canonical reference will need the widened range at that moment.

### Verdict of the revisit

The revised FR is **well-formed and implementable in shape**; the earlier "over-reaching contract" objection is largely
answered by D-21/D-22. It can be **accepted in principle** as a 0.5.0 foundation unit, with the nine points above pinned before
implementation. The transport half remains available **now** via 0.4.2's `capture`/operator `auth`: Emerald's bridge can close
its Blocker today, and the per-call identity half is the 0.5.0 work.

### Answers owed (revised)

1. **Topology**: a host-level service policy (one service, many modules), or the one-owner-row + remote-rows pattern? Who spawns
   the bridge?
2. **Policy home**: the manifest requests, the operator approves; the digest is host-computed; `keyIdRef`/`allowedModules` are
   operator-owned — confirm.
3. **The member name** in the foundation grammar (`capability`/`identity`; the consumer adjusts).
4. **The handle**: second handler argument; bound to the current call; single-use; stale/foreign refused; the no-handle default
   for listener/delivery/client-half calls; the client-half principal.
5. **The axes**: roles as a set; `kind` with the module arm; `origin` vs `transport`; the principal id's definition.
6. **The control channel**: stdin pipe (spawned) vs loopback endpoint (external); the bootstrap key; restart replay; the
   "no connect/adopt" scope.
7. **Keys**: storage, rotation overlap, audit, multi-service trust.
8. **The vehicle**: 0.5.0, and the consumer's range at adoption.

## 7. REVISITED AGAIN 2026-12-22 — the canonical contract (rev 3)

The second revision is a **contract**, not a sketch: exact token bytes (canonical JSON, base64url no pad, Ed25519, closed
header/payload), the token size/time/validation order, the control-channel schema (`seq`, unified ack, `controlHello`/
`controlAuth`/`connNonce`, resync/reconnect), the operator policy snapshot with an **exact digest input** outside the
manifest, the operator-file locations (`capabilityPolicies[module][service]`, `capabilityPolicies._control.<service>.
controlPublicKeys[]`), the `mapAuthorship` table, the refusal mapping, and exact negative vectors. This is implementable.

### What it closes from `D-612`

| Decision | Status after rev 3 | What remains |
|---|---|---|
| **D2 policy home** | **Largely closed** — the manifest *requests*, no `policyDigest` in the manifest, the operator snapshot is outside it, the host recomputes the digest and compares field-by-field; the no-lifecycle read is stated | The **service-level** reconciliation: the wire's `policyUpdate` is per **service**, the snapshots are per **module**; the four snapshots must be one canonical service policy, and the panel/API that approves the snapshot has no MCP tool |
| **D3 grammar name** | **Decided downstream** — the canonical token `auth:'host-capability'` is locked, with mutual exclusion against `capture`/vault `auth` and no precedence | Accept the locked token (the exclusion makes the collision a mode/source distinction; document the three arms) **or** pay the rename (Emerald's canonical + four manifests). This review now recommends **accept**, withdrawing the earlier rename as a requirement |
| **D4 invocation handle** | **Largely closed** — no handle → host refusal, no service-level escape; bound to the active invocation, non-retainable/non-serializable/non-replayable, discarded at settle | The **delivery shape** (an additive second handler argument, not a mutable `ctx`), the per-call register/consumption mechanics, and the consequence: a listener/delivery or client-half `ctx.call` without a window-session handle cannot reach a capability service — state whether that is intended |
| **D5 identity axes** | **Partly closed** — the no-handle refusal removes the module-origin arm; `kind` binary suffices | The single `role` needs a **precedence** (the foundation's authority is a role **set**); `operator` is not builtin (`guest`/`user`/`admin`); `transport` includes `window` (an **origin**, not a transport); `principalId`/`sessionId` need definitions; the claim's `module`/`allowedModules` regex `^[a-z][a-z0-9-]{0,63}$` is **narrower** than the foundation's module-name grammar |
| **D6 control channel** | **Specified message-wise** — ops, seq/ack, hello, controlAuth, connNonce, size caps, replay/revocation | **The transport is still unstated, and the handshake is bidirectional** (bridge→host hello, host→bridge auth, bridge→host acks): a host→child stdin pipe alone cannot carry it. Choose a **pipe pair** (host→child and child→host, OS-private) or a **loopback socket**; add **bridge→host authentication** (the host must not hand the key/revocation snapshot to a local impostor accepted on its control listener) or rely on the pipe's OS privacy; state the interleaving with the service's stdout logs/readiness, the restart replay, and the external-service case |
| **D7 keys** | **Two tiers now** — control keys operator-provisioned in the file (rotate with restart), capability keys provisioned live over the channel | The private-key storage (0600/vault), the rotation of each tier, the audit, and **whether `keyIdRef` in the digest makes every capability-key rotation a re-approval** (a stable ring id would avoid it) |
| **D8 401/status** | **Closed** — the consumer maps the HTTP code; no new refusal token; `state()` for the module | The FR's "no `service.status()`" should read "no `ctx.service().status()`": the operator `window.provident.services.status()` exists (0.4.1) |
| **D9 vehicle** | **Closed in principle** — the consumer pins at adoption | The subsystem is **0.5.0**; `^0.4.2` does not admit it; the canonical `hostRange` widens at adoption |

### New findings in rev 3

1. **The control channel is bidirectional and mutually authenticated.** The hello/ack direction is bridge→host; the current
   host has no host→child channel at all (`stdio: ['ignore','pipe','pipe']`). A loopback control listener must authenticate the
   **bridge** as well as the host, or a local process accepted on that listener receives the keys/revocation snapshot. The pipe
   pair is the clean answer for a spawned service; an external service needs a bridge key/secret in the operator file.
2. **The policy is per module in storage and per service on the wire.** `capabilityPolicies[module][service]` vs
   `policyUpdate {audience,scope,allowedModules,keyIdRef}` for the service. Either the four snapshots must be **identical** (and
   the host refuse a mismatch), or the policy moves to a **service-level** entry — the same question as D1.
3. **The module/allowedModules regex is narrower than the foundation's module name.** A capability-mode service can only name
   modules matching `^[a-z][a-z0-9-]{0,63}$`; the foundation's module names are not so restricted. Decide: capability mode
   requires the module name to conform (admission refusal), or the canonical widens.
4. **The refusal table uses words the foundation does not have.** The tree's words are `service-lifecycle-malformed`
   (admission), `service-config-malformed` (the file), the state `approval-required`, and the door's `service-approval-required`;
   the FR's `service-malformed` is not a foundation token. The consumer maps the real names.
5. **The operator snapshot needs a settings surface and IPC.** "Only an operator/admin settings action writes it (no MCP tool)"
   means the isolated panel/IPC grows a capability-policy section (audience/scope/allowlist/key/digest + approve), and the
   capability key id/state must be visible there. That is 0.4.1's `services.policy` pattern extended.
6. **`operator` in the authorship table is not a foundation role.** The foundation's builtins are `guest`/`user`/`admin`;
   `operator` is a module-declared/consumer role. The token's single `role` and the table's `human/operator` row need a ruling
   (emit the highest builtin; the consumer maps `admin` → Operator; drop or map the operator row).

### Verdict of the second revisit

The FR is now an **implementable contract** and remains **accepted in principle as the 0.5.0 unit**. The open decisions are
narrower than `D-612`'s nine: **the service identity/topology (D1) and the service-vs-module policy reconciliation; the control
channel's transport and mutual authentication; the two key tiers and the rotation/digest interaction; the claim's role
precedence and the module-name regex; the handler delivery shape; the auth token acceptance; the panel/IPC; the version.**
Everything else in `D-612` is closed or narrowed as the table shows. The transport half (0.4.2 `capture`/vault `auth`) is still
available now.

### Answers owed (after rev 3)

1. **D1**: a host-level service policy (one service, many modules), or the one-owner/remote-rows convention? This also settles
   the per-module snapshot vs the per-service `policyUpdate`.
2. **D6 transport**: stdin pipe pair (spawned) or loopback socket (external); the bridge→host authentication; the restart
   replay; the stdout interleaving; the external case.
3. **D7**: one key or two tiers; the private-key store; whether a capability-key rotation re-approves (a stable ring id vs the
   active `kid` in the digest).
4. **D5**: the single `role`'s precedence (or `roles`); `operator`'s status; the module-name regex; the principal/session
   definitions; `transport` vs `origin`.
5. **D4 delivery**: the second handler argument; the register/consumption; the listener/delivery/client-half consequence.
6. **D3**: accept the locked `auth:'host-capability'` (recommended) or rename at Emerald's cost.
7. **The panel/IPC** for the operator snapshot; the **refusal words** corrected to the tree's names; the **vehicle** `0.5.0`.

## 8. RECONCILED 2026-12-22 — Emerald D-26: the seven decisions are CLOSED

Emerald's **D-26** (FR rev 4) applies all seven: the service-level policy snapshot, the pipe-pair control transport with
mutual auth, the two key tiers with the stable `keyIdRef` ring, the role-set claims with the origin axis, the additive handler
argument with the no-handle refusal, the panel/IPC approval, and the real foundation refusal names. The reconciliation is
**accepted**; the seven answers this review owed are closed. No foundation code changes with this review; the prepared `0.4.3`
is unaffected.

| Decision | Final resolution (D-26) | Foundation implementation note (0.5.0) |
|---|---|---|
| **D1** service policy | one **per-service** snapshot `capabilityPolicies.services[service]`; the wire's `policyUpdate` is per service; each module/supervisor requests `{audience,scope,keyIdRef}`, the module must be in `allowedModules`; missing/mismatched/duplicated/stale → `ApprovalRequired` | The **policy** is service-scoped. The **runtime** must be too: one process, one control connection and one key ring per service, with per-module clients reference-counted — or a documented single-owner row. The per-module supervisors must not spawn four bridges nor open four control connections. **This is the one implementation requirement left, not an open decision.** |
| **D6** control transport | fd3 host→bridge JSON-line frames, fd4 bridge→host acks, separate from the log-only stdout/stderr; bidirectional `controlHello`/`controlAuth`/acks; restart = new pipes + nonce + auth + full snapshot; external service = mutually authenticated loopback socket with bridge identity | Spawn `['ignore','pipe','pipe','pipe','pipe']` (stdin ignored, 1/2 logs, 3/4 control); close the fds on stop; the bridge opens 3/4; an external service needs the operator-provisioned bridge credential; the log/control interleaving is gone by construction. |
| **D7** key tiers | control keys operator-provisioned public keys, private key in the operator OS keystore/vault, rotation = operator + bridge restart/overlap; capability keys host-only in memory/OS keystore, public keys live over the channel; `keyIdRef` is a stable ring id (kid rotation needs no re-approval) | The foundation's vault (`safeStorage`/passphrase) or a 0600 store holds the control key; the capability keys are in memory; the policy's ring id; the lifecycle rows for provision/overlap/retire/revoke and the audit lines. |
| **D5** claim axes | `roles` set (subset of `admin`/`user`/`guest`; precedence `admin>user>guest`; `operator` not signed); `transport` is the trusted **origin** (`window` is an origin); `sub` opaque stable principal; `sessionId` live session id; capability mode requires the module name `^[a-z][a-z0-9-]{0,63}$` at admission | The token's `roles` is the **builtin subset** of the session's roles (module roles excluded); a human is non-empty (ensure `guest`), an agent is empty; the `sub` is a hash of provider+subject or the agent-token id; a session id is minted at login; the module-name check sits in admission **for capability mode only** (a nonconforming module can still install without it). |
| **D4** handle | additive second argument `handler(args, invocation)`; per-call register/consume at settle; no listener/delivery/client-half call without an active window-session handle | The handler signature widens additively; the executor's `invoke` carries the invocation authority from the MCP connection (roles/kind/origin) and from the window (session/origin) for `ctx.call`; the register's one-shot/consumption. |
| **Panel/IPC** | the isolated settings panel/IPC capability-policy section edits/approves the service snapshot (fields + Approve, key id/state visible, no MCP tool) | Extend `services.policy`/its IPC and the auth-settings panel; the operator/admin gate; the ring id and the active key/kid visible; no policy write through MCP. |
| **Refusals** | the real names (`service-config-malformed`, `service-lifecycle-malformed`, state `approval-required`, door `service-approval-required`, 401 unauthenticated); the consumer maps to `SchemaMismatch`/`ApprovalRequired`/`Unauthenticated` | The manifest's capture+mode conflict is admission's `service-lifecycle-malformed`; the override/config conflict is `service-config-malformed`; the approval state/door words stand; no `service-malformed`. |

### The acceptance split and the one cross-project vector

The FR's acceptance mixes the **foundation's** half (issuance: claims, headers, times, token size on issuance, the handle,
admission/policy/approval, the control channel/keys, the panel, the status) and the **bridge's** (the 13-step validation order,
`mapAuthorship`, route policy, the jti/revocation caches, the pre-parse size, the 401). The foundation's conformance tests
cover its half with a **bridge double** (an HTTP server that verifies the signature and the claims); the consumer's fixtures
cover the bridge's. One artifact is missing and must be **shared, not re-derived**: a **canonical token/digest vector** (a
fixed header/payload → the exact canonical JSON, base64url, signature bytes, and the policy digest) published by the consumer's
canonical contracts or by the foundation — a row on each side against the same bytes, or the two serializers drift.

### Residual implementation notes (not decisions)

- **The service-level runtime** (D1 above) is the only architectural item the policy resolution leaves: one process/control
  channel/key ring per service, per-module clients reference-counted; the per-module supervisor reads the service snapshot.
- **`MAX_POLICY_MODULES`** is named in the FR but no value is fixed; the foundation needs one (recommend 64) and the consumer's
  canonical must agree.
- **The status wording**: `ctx.service().state()` is the module view; the **operator**
  `window.provident.services.status()` exists (0.4.1) — the FR's "no `service.status()`" should read "no
  `ctx.service().status()`".
- **The admission scope**: the module-name conformity is capability-mode-only (a module that declares no capability service is
  not narrowed); a capability-mode module with a nonconforming name is refused by name at admission.
- **The gates**: the downstream's `docs-generate --check` and `docs-lint --freeze` are Emerald's docs gates; the foundation's
  four legs are unchanged by this review (no code), and the `0.4.3` prepublish gates stand. The 0.5.0 implementation will run the
  four legs plus the new rows.

### Verdict

**Accepted and reconciled.** The seven decisions are closed; the FR is **final** on the foundation side; the 0.5.0
implementation is now specified (the service-level runtime, the signer/verifier vector, the control channel over fd3/fd4, the
two key tiers, the invocation context, the panel/IPC, the refusal mapping, the rows). The transport half of the original
Blocker remains available today via `0.4.2`'s `capture`/vault `auth`; the per-call identity is the 0.5.0 unit.

## 9. CLOSED 2026-12-22 — Emerald D-27: the implementation notes are applied and the shared vector verifies

Emerald's **D-27** applies the five notes this review left open, and the foundation accepts them as the final implementation
requirements:

| Note | Final form (D-27) | Foundation reading |
|---|---|---|
| **Service-scoped runtime** | `hostCapability.serviceRuntime`: **one process, one control connection and one key ring per service**, with per-module clients reference-counted; the last client release tears down the runtime; per-module supervisors must not spawn four bridges or open four control connections | Closes the one architectural residual. The 0.5.0 implementation must create a **service-level runtime** and let each module's `ctx.service` handle be a client of it (a reference count over the service, the supervisor per service, the control channel per service). |
| **`MAX_POLICY_MODULES`** | canonical **64**, with 64/65 boundary tests in the consumer suites | The foundation adopts 64 and tests the boundary at admission (a 64-entry allowlist admitted, 65 refused by name). |
| **Status wording** | module view `ctx.service().state()` / `ServiceHandle.state()`; the operator `window.provident.services.status()` exists in 0.4.1; `ctx.service().status()` and `authState()` forbidden | The foundation's status surface is unchanged; the docs and the consumer's canonical now name the two views correctly. |
| **Admission scope** | the module-name conformity `^[a-z][a-z0-9-]{0,63}$` applies **only** to modules declaring/enabling an `auth:'host-capability'` service; non-capability modules are not narrowed | The admission rule is mode-scoped: a capability-mode module with a nonconforming name is refused by name; a module with no capability service is untouched. |
| **Shared vector** | `capabilityValidation.sharedTestVectors`: header/payload canonical JSON, base64url, signing input, Ed25519 signature bytes, full token, verification public key (SPKI PEM and DER base64url), policy canonical JSON and digest; the harness signs with a fixture-only key and stores no private key in canonical | The foundation consumes this **published vector** as the 0.5.0 conformance fixture — a copied artifact with its provenance, not a re-derivation — and any serializer drift fails both suites on the same bytes. |

### The vector, independently verified in this tree

The published vector was checked with `node:crypto` (Ed25519) against the Emerald canonical file
(`strata/canonical/contracts.json`, `capabilityValidation.sharedTestVectors`), and **all ten checks hold**:

```
headerCanonical  true   payloadCanonical true   headerBase64url  true   payloadBase64url true
signingInput     true   token            true   policyCanonical  true   policyDigest    true
signature        true   spkiDer          true
```

The canonical JSON (sorted keys, compact separators), the base64url (no pad), the signing input, the token assembly, the policy
digest (`sha256` of the policy's canonical JSON, `26e4f6b2…`) and the Ed25519 signature over the signing input all agree; the
verification key's SPKI DER base64url matches too. The foundation can adopt the vector as-is.

### The gates

The downstream's `docs-generate --check` and `docs-lint --freeze` are Emerald's docs gates and are clean as reported. No
foundation code changed: the four legs are unchanged and the `0.4.3` prepublish gates stand. The 0.5.0 implementation will run
the four legs plus the new rows, and its conformance row will read the same published vector.

### Verdict — closed

**The FR is closed on the foundation side.** The seven decisions are reconciled (D-26) and the five implementation notes are
applied (D-27); the one residual — the service-scoped runtime — is now a stated requirement rather than an open question. The
`0.5.0` implementation brief in §8 stands with this closure. The transport half of the original Blocker remains available
today via `0.4.2`'s `capture`/vault `auth`; the per-call identity and the control channel are the `0.5.0` unit.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"strata/decisions.md","d":"D-610","why":"D-610: the FR-FOUNDATION-01 review row"},
{"path":"strata/records/fr-foundation-01-review.md","d":"D-610","why":"D-610: this review"}
]}
```
