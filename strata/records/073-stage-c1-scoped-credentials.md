# Stage C-1 — the scoped suite credential, and why it is not the agent token

**Status:** LANDED (implementation; C-2 the ingestion provider/route remains; `0.7.0` open) · **Date:** 2026-12-24 ·
**Source:** `D-632`–`D-635` and the operator's *"Full 0.7.0 in one unit"*.

## What landed

**`src/main/auth/scoped-credentials.ts`** — the canonical `ScopedServiceCredential` and its authority:

- `provision(request, authority)` answers `{ credentialId, tokenSecret, credential }`; **the plaintext is in that answer and
  nowhere else**;
- `verify({ transport, authorizationHeader | bridgeFingerprintRef, sourceTool?, requiredScopes, now })` answers the canonical
  `ScopedServiceAuthDecision` or a named refusal;
- `rotate`, `revoke`, `lookup`, `list` — the lookup and the list never carry `tokenHash`.

The record persists at `<userData>/auth/scoped-credentials.json`, 0600 in a 0700 directory, written atomically (temp +
rename) — the shape `users.ts` and `agents.ts` already use — and the hash is the **one spelling** those files share:
sha256(`credentialId` + NUL + `token`), compared with `timingSafeEqual`.

## The rules worth restating

- **It is not the agent token.** `auth/agents.ts` answers “who may call the MCP surface”; this answers “which suite tool may
  push into the content store”. Different record, different scope, different lifetime, different file.
- **The scope registry is closed** (`ASTRAL_SCOPED_SERVICE_SCOPES` = `astral:push`). A second scope is a parity decision.
- **Writes are operator/stdio only.** Provision, rotate and revoke take an `operator-origin` or `stdio-admin` authority; any
  other kind is `admin-forbidden`, so a module can never mint one for itself.
- **A revoked credential is answered `auth-required`, not “unknown”** — a correction made by this landing's own rows: the
  first cut skipped revoked records, which turned “revoked” into a lie about the token. The record is now found and refused
  by name, and its rotation twin is held to the same rule.
- **Bearer is a header and only a header.** A body/query/cookie authority is not a position this seam reads; a `sourceTool`
  that is not the credential's `toolId` is `origin-spoof-forbidden`; `bridge-mtls` is named by its identity fingerprint.

## Rows

`tests/integration/auth/scoped-credentials.test.ts`, new and gating, over a real temporary profile:

- **SC-1** provision → verify, and the lookup never carries the secret;
- **SC-2** the file is hash-only and 0600, and the hash is the shared spelling;
- **SC-3** the closed scope registry, the tool-id grammar, the lifetime bound and the module-authority refusal;
- **SC-4** the default lifetime, expiry and revocation (both `auth-required`), and the version CAS on a second revoke;
- **SC-5** rotation as the old token's inverse — new works, old refuses, `rotatedFromCredentialId` names it, version moves;
- **SC-6** Bearer or bridge-mTLS and no third position, with the spoof arm;
- **SC-7** the thirty-a-minute provisioning bound, and a new window after it.

## What remains

**C-2**: the `ModuleIngestionProviderPort` over `contentStore.putGraph` with the revision semantics (`applied`/`noop`/`stale`/
`conflict`), the non-public `POST /channel/ingest/<module>/pushGraph` route on the app/operator listener with the `ingest.*`
bounds, and the shared MCP-push decision (a scoped credential authorizes ingestion; the stream stays on the app's own MCP
authority, so no new principal class reaches it).

## Gates

- `npm run typecheck` — clean; `npm run typecheck:tests` — clean (both re-run after the revocation correction).
- The new file's rows in isolation: **7 of 7 green**.
- The whole-suite reading for this landing is owed with C-2's, and will be taken then — the harness restarts that interrupted
  B-2's reading are still in play, and this record does not invent a number it did not see.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"src/main/auth/scoped-credentials.ts","d":"D-636","why":"D-636: the credential, its authority, its hash-only file and its rotation"},
{"path":"tests/integration/auth/scoped-credentials.test.ts","d":"D-636","why":"D-636: SC-1…SC-7"},
{"path":"docs/guides/astral-parity.md","d":"D-636","why":"D-636: §3.3 and the stage table’s C row"},
{"path":"strata/decisions.md","d":"D-636","why":"D-636: this landing’s ruling"},
{"path":"strata/.strata/units/astral-parity.json","d":"D-636","why":"D-636: the unit’s artifacts gain stage C-1"}
]}
```
