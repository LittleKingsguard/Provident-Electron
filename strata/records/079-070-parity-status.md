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
| **AC-07** exposure/admin | **IN PART** | the defaults, the contradiction refusal, the filter **function** and the identical non-enumerating `tool-unknown` for hidden and absent names; the admin registry with collisions, bounds, operator surface and withdrawal. **Missing:** the wiring of the filter into the 32 published tools' `tools/list`, and the admin **cookie + CSRF + fresh re-auth + audit** — which cannot exist before the transport is chosen. |
| **AC-08** public host/TLS | **MET (with the recorded exception)** | the canonical defaults, precedence member by member, the separation check, a loopback-only bind, and `tls-required`/`secret-ref-invalid` on every non-disabled mode. The listener exception is `D-632`, named in this corpus and to be named in Suite-Design's matrix. |
| **AC-09** projection | **MET (function); serving is the accepted break** | the sanitized projection with its closed tag/attribute set, escaped text, URL grammar, tokens-only styling and bounds, and non-enumerating hidden results. **`GET /<slug>` and asset serving do not exist** (`D-632`). AC-09's letter asks for the routes; the operator's answer removed them. That is a **wider exception than FR §4 item 4 permits** and must be carried to Suite-Design as an operator-accepted deviation, not folded into the listener exception. |
| **AC-10** no regression / union release | **MET except the publication** | the 0.6.0 features are green in the suite below and no 0.6.0 wire changed; **0.7.0 is not published**, and cannot honestly be until AC-07's two halves are settled. |

## The suite's reading at this commit

`npx vitest run --testTimeout=30000` — **3,721 passed / 2 skipped of 3,723 over 275 files, zero failures** (taken at
`39fa820e`; this batch's rows were then run in isolation: **39 of 39 green**, and the whole-suite reading for this commit is
taken after it lands).

## What is owed before 0.7.0 can publish

1. **AC-07's filter wiring** — the `tools/list` answer of the published MCP surface must be the exposed set, with `modulePort`
   defaulted. This is a change to the one surface every consumer sees; it deserves its own unit and its own rows over the 32
   tools.
2. **AC-07's admin transport** — the operator's open decision: IPC/settings dispatch (the desktop shape) with the shared
   registry and authority contract, or an operator-origin route with the cookie, CSRF, fresh re-auth and audit arms. The
   registry is written so either can mount it; the security arms are the transport's.
3. **AC-09's deviation carried to Suite-Design** — the operator's "no public HTTP serving" is wider than the FR's listener
   exception, and the parity matrix on the other side must record it or the two corpora disagree.

**This record does not publish, and does not bump the version.** `package.json` stays at `0.6.0` until the operator answers 2
and the filter lands, or accepts the gaps by name.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"src/shared/astral-contracts.ts","d":"D-642","why":"D-642: the 30 canonical fault points this host implements"},
{"path":"src/main/auth/public-viewers.ts","d":"D-642","why":"D-642: the single-use authorization state with PKCE and the browser session key"},
{"path":"src/main/modules/bundles.ts","d":"D-642","why":"D-642: the staged atomic install, enable/disable and the restart read-back"},
{"path":"src/main/modules/bridge.ts","d":"D-642","why":"D-642: the reconnect decision and the two retry transitions"},
{"path":"tests/unit/astral-parity/contracts.test.ts","d":"D-642","why":"D-642: AC-9’s fault-point row"},
{"path":"tests/integration/auth/public-viewers.test.ts","d":"D-642","why":"D-642: DJ-8, the authorization state’s single use"},
{"path":"tests/integration/module-system/bundles.test.ts","d":"D-642","why":"D-642: BN-8, staging and the restart read-back"},
{"path":"tests/integration/module-system/bridge.test.ts","d":"D-642","why":"D-642: BR-7, the backoff and the attempt bound"},
{"path":"strata/decisions.md","d":"D-642","why":"D-642: this batch’s ruling and the prepublish reading"},
{"path":"strata/records/079-070-parity-status.md","d":"D-642","why":"D-642: this reading"},
{"path":"strata/.strata/units/astral-parity.json","d":"D-642","why":"D-642: the unit’s artifacts gain the AC batch"}
]}
```
