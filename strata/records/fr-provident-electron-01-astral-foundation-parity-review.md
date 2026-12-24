# FR-PROVIDENT-ELECTRON-01 — Astral–Firmament foundation parity (0.7.0): review and staged scope

**Status:** REVIEWED / ACCEPTED IN PRINCIPLE (0.7.0 target; no code changed) · **Date:** 2026-12-24 · **Source:** the
Suite-Design `fr-provident-electron-01-astral-foundation-parity.md` (Auspicion Suite `PROVIDENT-HOST-MODULE-PARITY`, drafted
2026-12-24).

## The decisive finding

Provident-Node's D-33…D-44 corpus is **design-only**: the FR itself says “all PLAN ONLY; no Node production implementation of
these extensions yet.” The implemented Node features are the cross-module event pattern (FR-PROVIDENT-NODE-01) and the MCP
stream hints (FR-PROVIDENT-MCP-01), both of which Electron already carries. So this is **not** a parity push against running
Node behaviour; if Electron implements first, Electron becomes the **reference implementation** of the D-33…D-44 design. That
is a large increase in contract risk and must be stated before code: the Node design may still move when Node implements it.

The request is therefore accepted **in principle as the 0.7.0 union**, but not as one monolithic unit. It is twelve surfaces,
several of which (content store, public serving, TLS/ACME, signed bundles, bridge) are new subsystems for this repo.

## What is genuinely required, and what is a host-surface exception

| Area | Electron reading |
|---|---|
| **Shared contracts/census** (`ScopedServiceCredential`, viewer/guest, content metadata, bundle, bridge, exposure, admin) | **Parity-required.** Mirror the canonical records/ports/limits/refusals/cookies and add the 11th `MainHalfCtx.content` door; keep `DoorAuthority`/`CallerClass` closed. |
| **Content store + `ContentDoor` + visibility** | **Parity-required** module-facing behaviour. Electron has no binary content store today; this is a real subsystem, not a type add. `module-storage` stays text-only. |
| **Scoped suite credentials + ingestion provider** | **Parity-required.** The existing agent-token store is not the canonical scoped credential; the non-public ingestion route/provider and MCP push must share the decision. |
| **Guest/viewer sessions + OAuth/OIDC claim mapping** | **Parity-required** contracts/validators/refusals. Electron already has an OIDC client and local/OS auth; the public-viewer session/cookie lifecycle is new. |
| **Signed bundles/trust** | **Parity-required.** Electron has source install; bundle admission/trust/assembly/CAS is new. |
| **BridgePort** | **Parity-required** port/state/status; Firmament remains external. |
| **Tool exposure metadata + admin registry** | **Parity-required** metadata/defaults/non-enumeration; the operator-origin admin **transport** may use IPC/settings instead of an HTTP route, with the shared registry/dispatch contract preserved. |
| **Public host config** | Shared naming/validation/status contract required; an Electron **desktop** public listener is a host-surface question. |
| **TLS/ACME/SNI + trusted proxy** | **Accepted break** (`D-632`): desktop Electron binds no public listener, so the ACME/SNI/TLS mechanics are not implemented; the shared config/status **types and refusal names** are published anyway, and no `tls.*` bound is carried. |
| **Public projection (`GET /<slug>`, assets)** | **Contract required, serving accepted as a break** (`D-632`): the projection contract, sanitizer, visibility gate and `PublicContentProviderPort` land (Stage B); the HTTP route, asset serving and the public origin do not. No four-zone chrome/tabs/menus in the projection. |

No silent exception is allowed: every exception must be named in this corpus and in Suite-Design’s parity matrix, and cannot
cover module-facing records, providers, validators, refusals or authority rules.

## Staged 0.7.0 plan

1. **Stage A — shared contract/census + exception register.** Add the canonical records, ports, cookies, limits, refusals and
   fault-point names; the 11-key `MainHalfCtx.content` type; `DoorAuthority`/`CallerClass` untouched; parity matrix and the
   host-surface exceptions recorded. No runtime behaviour yet; this lets both hosts review the same types.
2. **Stage B — content store and module-facing content.** Binary `content/` store, digest/CAS/atomic/path-jail/FileAccessEvent,
   reconstruction/quarantine, visibility gating, `ContentDoor`, `PublicContentProviderPort`, sanitized public projection.
3. **Stage C — scoped credentials and ingestion.** Credential store/provision/rotate/revoke, Bearer + bridge-mTLS equivalence,
   non-public ingestion route, `ModuleIngestionProviderPort`, shared MCP push decision.
4. **Stage D — viewer/guest.** Guest sessions, public viewer auth state/session/cookies, injected OAuth/OIDC connector
   validation/claim mapping, fail-closed refusals, operator-gate isolation.
5. **Stage E — signed bundles.** Manifest/trust/install records, Ed25519 verification, operator/stdio-only installer,
   namespace/assembly/CAS, quarantine/enable/disable, no private keys.
6. **Stage F — bridge.** `BridgePort` targets/config/status/state machine, outbound mTLS with vault refs, no phase-1 cache.
7. **Stage G — exposure/admin/public host.** Tool exposure filtering/non-enumeration, admin registry/authority, public host
   config/naming/status, TLS/proxy policy or the recorded narrow exceptions.
8. **Stage H — release.** Full parity rows AC-01…AC-10, docs/guides/scopes, 0.6.0 regression, 0.7.0 prepublish/publication
   (the union) and the Node re-baseline note.

**Recommended first unit: Stage A only.** It is the cheapest way to expose the contract risk before any subsystem lands, and
it produces the parity matrix/exceptions the next stages need.

## Settled, and what remains open

1. **Settled 2026-12-24 (`D-632`):** desktop Electron introduces **no public serving surface** at all — no loopback public
   origin, no `GET /<slug>`, no asset serving, no viewer cookies over HTTP. That is an **accepted parity break**, recorded as
   three rows of `ASTRAL_PARITY_MATRIX` (serving, TLS/ACME/SNI, app/operator cookies). The module-facing contract — records,
   ports, sanitizer, visibility gate, projection provider, refusal names — stays required.
2. **Still open (Stage G):** whether the generic admin route is an operator-origin HTTP route or IPC/settings-panel dispatch.
3. **Answered by the operator:** the 0.7.0 parity union is taken as **one unit**, implemented stage by stage.

**A correction this review owed.** It said to keep `DoorAuthority`/`CallerClass` closed. Electron has no such union — its
authority is `InvocationCaller`'s `kind`/`transport` plus each door's own declaration — so the requirement is discharged by
**not introducing one**: the public viewer's authority class is its own closed literal and widens no module door (`D-633`).

No code had changed at review time. Stage A has since landed: `strata/records/070-stage-a-astral-census.md`.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"strata/records/fr-provident-electron-01-astral-foundation-parity-review.md","d":"D-631","why":"D-631: this review"},
{"path":"strata/decisions.md","d":"D-631","why":"D-631: the review ruling"}
]}
```
