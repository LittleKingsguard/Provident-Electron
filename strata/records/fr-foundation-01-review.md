# FR-FOUNDATION-01 — reviewed: the transport half is already solved; the per-call identity half is a new subsystem

**Status:** REVIEWED (rulings recommended; no code) · **Date:** 2026-12-22 · **Source:** the operator's *"Review
/home/rarasey/Projects/Emerald/strata/L1/feature-requests/FR-FOUNDATION-01-authenticated-service-handle.md"*.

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

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"strata/decisions.md","d":"D-610","why":"D-610: the FR-FOUNDATION-01 review row"},
{"path":"strata/records/fr-foundation-01-review.md","d":"D-610","why":"D-610: this review"}
]}
```
