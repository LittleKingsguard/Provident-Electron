# FR-24's in-repo asks land as `0.2.1` — scoped, persisting agent tokens, an audit trail and the boundary stated

**Status:** PREPARED (tree at `0.2.1`; publish awaits the operator's OTP) · **Date:** 2026-12-17 ·
**Source:** the operator's *"Prepare the in-repo patch requests as a 0.2.1 patch"*, after FR-24 was filed from the
downstream 0.2.0 review (`Provident-Demo`/`Astrographer` `foundation-requests/FR-24`).

## What FR-24 asked, and what this patch settles

| FR-24 | The ask | The settlement |
|---|---|---|
| **P2 (P1)** | a seedable token, and a persisted issuance record so a restart does not revoke automation | `PROVIDENT_AGENT_TOKEN` + `PROVIDENT_AGENT_ROLES` seed a credential at boot; `auth/agents.json` holds a sha256 digest and metadata (0600), so an issued token survives a restart and a revoke stays revoked. The env is the source of truth for `origin:'env'` rows: unset prunes, changed replaces. |
| **P1 (P2)** | a token needs a tool/data scope | `issueAgentToken(label, {groups, expiresInDays})` validates the groups against the six ids and stamps an optional lifetime; the HTTP server's registration filters `tools/list` (and the resources) by the scope, so an out-of-scope name is absent, not present-and-refusing. |
| **P3 (P2)** | issuance/revocation/secret writes are unaudited | `auth/audit.jsonl` (0600, append-only) gets one JSON row per `agent.issue`/`agent.revoke`/`agent.seed`/`agent.prune`/`provider.secret.set`/`provider.secret.clear`, with the acting session, id/label/roles/groups, timestamp and outcome (refusals included). A failed audit write is a logged value, never a failed act. |
| **P4 (P1)** | the issued bearer is painted into the page | the admin panel writes the token to the clipboard **once** and paints only the outcome; a failed copy tells the operator to revoke and reissue. No node is assigned the value, so a `code`-holding agent's handler body can no longer read it from the DOM. |
| **P5 (P2)** | stdio is admin unconditionally, contradicting the plan | the boundary is **stated plainly** in the plan and the operator guide: stdio is the operator's process and a **network-origin** boundary, not a local-process one — a process that can spawn the app on a profile already has that profile's authority. |
| **P10 (minor)** | a typo'd bearer answers 200-as-guest; the scheme is case-sensitive | a presented-but-unrecognized credential is a named **401** (`unknown bearer` vs `missing bearer`), and `Bearer` is matched case-insensitively (RFC 9110). A credential-less request on a token-free profile is still the guest arm. |

## The files

- **`src/main/auth/agents.ts`** (new) — the credential file and the audit trail; hashing, timing-safe verification, an
  atomic 0600 write, and a malformed file named rather than fatal.
- **`src/main/auth/service.ts`** — the persistent table, the env seed/prune, scope and expiry validation, the audit rows,
  and `agentAuthority` (roles + groups). `agentRoles` stays as the roles-only reader.
- **`src/main/mcp-server.ts`**, **`src/main/security.ts`** — scope-aware registration (`allowedToolNames(scope)`,
  `registerTools(..., scope)`), the resource read gate, `bearerToken`/`presentedToken`, and the named 401.
- **`src/shared/auth.ts`** — `AuthAgentScope`, the view's `groups`/`expiresAt`/`origin`, `AgentAuthority`, and
  `auth-scope-refused`.
- **`src/main/main.ts`**, **`src/main/preload.ts`**, **`src/renderer/auth-admin.ts`** — the issue payload, the case-insensitive
  bearer read, the scope/days inputs, the list's scope/expiry display, and the clipboard-once delivery.
- **`docs/guides/auth.md`** (new) — the operator's page: the two credentials, scope, the env seed, the 401 rule, the stdio
  boundary and the audit trail.
- **`strata/records/auth-channel-plan.md`** — the plan's authority paragraph and D-568 item 5 now state the boundary as
  `D-584` decided it, instead of contradicting it.

## The tests

`A5-3` (persistence by hash across a restart, plaintext absent, 0600, durable revoke), `A5-4` (env seed with explicit roles,
re-seed on restart, prune on unset, a malformed seed refused), `A5-5` (scope/lifetime validation, an expired token answers
nothing), `A5-6` (audit rows and the file's mode); `MA-3` (the pure scope predicate); `P10`/`P1` live HTTP rows (unknown
bearer 401, missing bearer 401, case-insensitive scheme, a `read`-scoped token lists no dispatch/data/code); the P4 source
row (no node receives the issued token; the delivery is a clipboard write). The two older rows whose controls asserted the
pre-0.2.1 null-token admission (`M-EX-6`, `FS-EX-9`) were re-driven **at the same claims** with a presented credential and a
credential-less request respectively, so the new loud-401 arm is measured rather than exempted.

## The artifact and the gates

**Measured on the finished tree (2026-12-17):**

- release check **GREEN** — `provident-electron-0.2.1.tgz`, **21 files, 1,664,141 bytes packed / 7,576,247 unpacked**,
  **20/20** required artifacts; the sample and the source/test/doc trees absent;
- `npm test` **3,585 passed / 2 skipped of 3,587** (250 files);
- `typecheck` and `typecheck:tests` clean (published types: 5 files, 33 names); `build` clean; `battery` **185 checks, 0
  failures**.

No new dependency: the digest is `node:crypto` and the files are `node:fs`. The published `0.2.0` stays installable.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"README.md","d":"D-583","why":"D-583: the release line now names the prepared 0.2.1 patch"},
{"path":"package.json","d":"D-580","why":"D-580: the version moves 0.2.0 -> 0.2.1"},
{"path":"demo/pane-drag-demo/demo.mjs","d":"D-118","why":"D-118: rebuilt because the version is a demo input"},
{"path":"src/main/security.ts","d":"D-579","why":"D-579: the credential readers beside the gate"},
{"path":"src/main/mcp-server.ts","d":"D-579","why":"D-579: the HTTP authority, the scope-aware registration and the named 401"},
{"path":"src/main/main.ts","d":"D-582","why":"D-582: the bridge wiring for the agent-token route"},
{"path":"src/main/preload.ts","d":"D-573","why":"D-573: the preload's lockstep bridge declaration"},
{"path":"src/main/auth/service.ts","d":"D-582","why":"D-582: the persistent, scoped, audited credential service"},
{"path":"src/main/auth/agents.ts","d":"D-582","why":"D-582: the durable credential file and the audit trail"},
{"path":"src/shared/auth.ts","d":"D-572","why":"D-572: the auth grammar's declaration seat gains the scope/authority types"},
{"path":"src/renderer/auth-admin.ts","d":"D-582","why":"D-582: the isolated operator panel's scope inputs and clipboard delivery"},
{"path":"docs/guides/auth.md","d":"D-568","why":"D-568: the operator's auth page"},
{"path":"strata/records/auth-021-patch.md","d":"D-582","why":"D-582: this record"},
{"path":"tests/integration/auth/session.test.ts","d":"D-582","why":"D-582: A5-3..A5-6"},
{"path":"tests/integration/mcp-surface/authority.test.ts","d":"D-579","why":"D-579: MA-3's scope predicate"},
{"path":"tests/integration/mcp-surface/http-credential.test.ts","d":"D-579","why":"D-579: the live 401 and scope rows"},
{"path":"tests/unit/auth/admin-token-panel.test.ts","d":"D-582","why":"D-582: the P4 no-paint row"},
{"path":"tests/secure-exclusion.test.ts","d":"D-579","why":"D-579: M-EX-6 and FS-EX-9 re-driven at their own claims under the new 401 arm"},
{"path":"tests/gesture-session.test.ts","d":"D-572","why":"D-572: the auth census admits the new main-side file"},
{"path":"tests/focus-tool-register.ts","d":"D-579","why":"D-579: the security-export fence declares the two credential readers"},
{"path":"strata/decisions.md","d":"D-584","why":"D-584: this patch's ruling"}
]}
```
