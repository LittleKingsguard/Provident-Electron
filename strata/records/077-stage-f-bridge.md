# Stage F — the host bridge: a port, an injected transport, and no phase-1 cache

**Status:** LANDED (the port and its rows; its mcp-surface injection is G's; `0.7.0` open) · **Date:** 2026-12-24 ·
**Source:** `D-632`–`D-639` and the operator's *"Full 0.7.0 in one unit"*.

## What landed

**`src/main/modules/bridge.ts`** — the canonical `BridgePort` over a closed state machine:

- `connect(target)` — `offline` → `connecting` → `connected` or `failed`. The target is `provident-app` or `local-web-app`, its
  id a bounded name, and the set bounded by `bridge.maxTargets`. **The transport is injected**: a battery drives every
  transition without a peer, and a host that speaks mTLS answers through its vault references. Absent is a bridge that can be
  configured and read but never connected.
- `getStatus(id?, target?)`, `disconnect(id)`, `getStaticAddress(id)` (a `local-web-app`'s address, `provisioned` following
  the connection; a `provident-app` refuses `bridge-static-address-unavailable`), and `getPhase1CacheStatus` —
  **`bridge-cache-unsupported`**, because `offline-caching` is a wire value this host refuses and never stores.
- `configure(record, authority)` — operator origin or stdio admin only; `remoteEndpoint` is `https:`/`wss:`; the client
  certificate is a **vault reference** (an inline PEM, let alone a private key, is `secret-ref-invalid`); and
  `encryptedSessionDisabled` rides the wire status.

The wire shapes carry **no `schemaVersion`** (canonical `BridgeTarget`/`BridgeStatus`); the durable config record does.

## What is deliberately not here

**The mcp-surface injection.** Node's design has host-runtime implement the port and inject it into mcp-surface. This host has
the port and no consumer yet, and inventing one now would decide a tool's exposure before G decides exposure at all. So F
lands the port and its rows, and **G composes it** with the exposure registry — the one place a host facility's tool
visibility is decided. That is a staged gap, named here, not a hidden one.

## Rows

`tests/integration/module-system/bridge.test.ts`, new and gating:

- **BR-1** connect, read by id and by target, disconnect;
- **BR-2** the target grammar and a failed transport landing `failed` (never a fabricated `connected`);
- **BR-3** `bridge-id-unknown` for a stranger, and the phase-1 cache's named refusal;
- **BR-4** the static address for a local web app, `provisioned` following the connection, and the provident-app refusal;
- **BR-5** the config's authority, the vault-reference rule, the inline-key refusal and the endpoint scheme;
- **BR-6** the encrypted-session bit riding the wire status, and `offline-caching` never being a state.

## Gates

- `npm run typecheck` — clean; `npm run typecheck:tests` — clean.
- The new file's rows: **6 of 6 green**.
- `npm run build` — OK.
- The whole-suite reading is taken at the next landing and stated there.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"src/main/modules/bridge.ts","d":"D-640","why":"D-640: the port, the state machine, the static address and the vault-only config"},
{"path":"tests/integration/module-system/bridge.test.ts","d":"D-640","why":"D-640: BR-1…BR-6"},
{"path":"docs/guides/astral-parity.md","d":"D-640","why":"D-640: §3.7 and the stage table’s F row"},
{"path":"strata/decisions.md","d":"D-640","why":"D-640: this landing’s ruling"},
{"path":"strata/records/077-stage-f-bridge.md","d":"D-640","why":"D-640: this record"},
{"path":"strata/.strata/units/astral-parity.json","d":"D-640","why":"D-640: the unit’s artifacts gain stage F"}
]}
```
