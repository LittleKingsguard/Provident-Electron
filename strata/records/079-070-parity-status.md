# The 0.7.0 parity reading — AC-01…AC-10, taken before any publication

**Status:** PREPUBLISH READING (nothing published; two AC gaps and one operator decision remain) · **Date:** 2026-12-24 ·
**Source:** the FR's §5 acceptance criteria, `D-632`–`D-642`, and the suite's own reading.

## The per-criterion reading, stated rather than summarised

| AC | Status | What stands, and what is missing |
|---|---|---|
| **AC-01** shared contract and census | **MET** | the canonical records, ports, cookie descriptors, ten bounds groups, **30 fault points** and **82 refusal names**; the eleven-key `MainHalfCtx`; `DoorAuthority`/`CallerClass` **do not exist here and were not introduced** (`D-633`); every malformed input answers a named refusal with no throw. Redacted structured logs are the host's own `FileAccessEvent` rows and the refusal messages — no token, hash, fingerprint or body reaches either. |
| **AC-02** content/visibility/provider | **MET** | binary store with digest/size/content-type round trip, path jail, atomic writes, `FileAccessEvent` journal, reconstruction and quarantine, `PUBLISHED` + `public`/`authenticated` gating, non-enumerating hidden results, `ContentDoor`/`ContentAssetStorePort`/`PublicContentProviderPort`; `module-storage` stays text-only; no cache. |
| **AC-03** guest/viewer | **MET** | in-memory guest and viewer sessions with cookies derived from the canonical table, claim validation with `auth-required`/`oidc-claim-refused`/`oidc-state-mismatch`, the **single-use `PublicViewerAuthState`** with state/nonce/verifier hashes, PKCE S256 and the browser session key (`D-642`), restart logout, a privileged role refused, and no guest/viewer arm reaching the MCP, app, operator or mutation paths. |
| **AC-04** credentials and ingestion | **MET** | operator/stdio-only provision/rotate/revoke with a one-time `tokenSecret` and hash-only records, the closed scope, Bearer and bridge-mTLS equivalence, body/query/cookie never authority, `origin-spoof-forbidden` on a source-tool mismatch, the non-public `POST /channel/ingest/<module>/pushGraph` with `ingest.*` bounds and the four revision answers, and no secret in any record or answer. |
| **AC-05** signed bundles | **MET** | Ed25519 manifest/trust/install records, public-key-only trust store, operator/stdio-only installer, namespace/owned-modules/assembly/digest/version checks, artifacts under `module-artifacts/bundles/<appNamespace>/<bundleId>/`, **staged-and-renamed** installs with **enable/disable** and a restart that reads the state back (`D-642`), quarantine on a failed verification, no private key accepted or stored. |
| **AC-06** bridge | **MET (port)** | generic targets/config/status/state machine, static address, vault-only certificate references, `bridge-cache-unsupported`, operator-only config, secret-free status, an injected transport, and the **reconnect decision** with the canonical backoff and attempt bound (`D-642`). Not here: the mTLS dial itself and keepalive timers — this host has no peer and no socket of its own; the transport is the host's. |
| **AC-07** exposure/admin | **MET except the IPC arm** | the defaults, the contradiction refusal, the filter **wired into the published set** — a hidden tool is never registered, so the SDK's own answer is the `unknown tool` an absent name gets (`EF-1`…`EF-3`, `D-643`) — and the admin registry with collisions, bounds, operator surface and withdrawal. The operator chose **IPC/settings dispatch** (`D-643`), so the registry's `dispatch` carries the three gates (principal, `admin` role, fresh re-authentication) and an injected audit sink (`GX-8`). **Missing:** the `ipcMain` handler itself, because it needs a re-authentication INSTANT the auth service does not record — that record is the auth unit's to add — and the panel renderer, which is the panel unit's. |
| **AC-08** public host/TLS | **MET (with the recorded exception)** | the canonical defaults, precedence member by member, the separation check, a loopback-only bind, and `tls-required`/`secret-ref-invalid` on every non-disabled mode. The listener exception is `D-632`, named in this corpus and to be named in Suite-Design's matrix. |
| **AC-09** projection | **MET (function); serving is the accepted break** | the sanitized projection with its closed tag/attribute set, escaped text, URL grammar, tokens-only styling and bounds, and non-enumerating hidden results. **`GET /<slug>` and asset serving do not exist** (`D-632`). AC-09's letter asks for the routes; the operator's answer removed them. That is a **wider exception than FR §4 item 4 permits** and must be carried to Suite-Design as an operator-accepted deviation, not folded into the listener exception. |
| **AC-10** no regression / union release | **MET except the publication** | the 0.6.0 features are green in the suite below and no 0.6.0 wire changed; **0.7.0 is not published**, and cannot honestly be until AC-07's two halves are settled. |

## The suite's reading at this commit

`npx vitest run --testTimeout=30000` — **3,721 passed / 2 skipped of 3,723 over 275 files, zero failures** (taken at
`39fa820e`; this batch's rows were then run in isolation: **39 of 39 green**, and the whole-suite reading for this commit is
taken after it lands).

## What is owed before 0.7.0 can publish

1. **AC-07's IPC arm** — the `ipcMain` handler and its preload member. They wait on ONE missing record: the auth service does
   not keep the instant the operator last re-authenticated, and the dispatch's freshness gate cannot be honest without it. That
   record is the auth unit's to add; the registry's gates and audit are landed and rowed (`GX-8`, `D-643`).
2. **AC-07's panel renderer** — `renderPanel` answers `panel-unreachable` because no panel DOM exists; the panel unit that
   mounts the settings surface owns it.
3. **AC-09's deviation carried to Suite-Design** — the operator's "no public HTTP serving" is wider than the FR's listener
   exception, and the parity matrix on the other side must record it or the two corpora disagree.

**This record does not publish, and does not bump the version.** `package.json` stays at `0.6.0`: the operator's two answers
(`D-643`) closed AC-07's filter and chose the IPC transport, and the two remaining items above are small but real — a re-auth
instant the auth unit must record, and a panel renderer — before the union publishes.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"src/shared/astral-contracts.ts","d":"D-643","why":"D-643: the canonical `auth` bounds group"},
{"path":"src/main/mcp-server.ts","d":"D-643","why":"D-643: the exposure predicate on the published set's static half"},
{"path":"src/main/modules/admin-registry.ts","d":"D-643","why":"D-643: the IPC dispatch with its three gates and the audit sink"},
{"path":"tests/unit/mcp-surface/exposure-filter.test.ts","d":"D-643","why":"D-643: EF-1…EF-3"},
{"path":"tests/unit/astral-parity/contracts.test.ts","d":"D-643","why":"D-643: AC-4 reads eleven groups"},
{"path":"tests/integration/module-system/exposure-admin-host.test.ts","d":"D-643","why":"D-643: GX-8, the dispatch's gates and audit"},
{"path":"demo/pane-drag-demo/demo.mjs","d":"D-118","why":"D-118: regenerated after the shared graph moved"},
{"path":"strata/decisions.md","d":"D-643","why":"D-643: this landing's ruling"},
{"path":"strata/records/079-070-parity-status.md","d":"D-643","why":"D-643: this reading, updated with the operator's two answers"},
{"path":"strata/.strata/units/astral-parity.json","d":"D-643","why":"D-643: the unit's artifacts"}
]}
```
