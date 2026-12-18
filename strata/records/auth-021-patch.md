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

## Verification of FR-24's asks

Read against the shipped code and the rows that drive it (the operator's *"Verify FR-24 is addressed"*):

| Ask | Code | Evidence |
|---|---|---|
| **P2** seedable + persisted | `agents.ts` (hash-at-rest, atomic 0600 file), `service.ts`'s `seedAgents`/`PROVIDENT_AGENT_TOKEN`+`_ROLES` | `A5-3` (restart by hash, plaintext absent, durable revoke), `A5-4` (env seed, re-seed, prune, malformed refusal) |
| **P1** tool scope | `issueScope` validation, `allowedToolNames(scope)`/`registerTools(..., scope)`, resource `read` gate | `A5-5` (validation + expiry), `MA-3` (the pure predicate), the live `read`-scoped `tools/list` row |
| **P3** audit | `appendAuthAudit` → `auth/audit.jsonl` for issue/revoke/seed/prune/secret set+clear | `A5-6` (rows, actor, id, outcome, 0600) |
| **P4** no painted bearer | `auth-admin.ts`'s clipboard-once body; `#auth-admin-token-out` carries the outcome | `admin-token-panel.test.ts` (no node receives `issued.token`, the copy is a clipboard write) |
| **P5** stdio boundary | the plan's authority paragraph and D-568 item 5; `docs/guides/auth.md` §4 | the two carriers state the network-origin boundary |
| **P10** loud bad bearer | `bearerToken`/`presentedToken`; the 401 arm's `unknown`/`missing` reasons | `http-credential.test.ts` (unknown 401, missing 401, case-insensitive scheme, no-credential guest) |

**One honest limit, unchanged from the ask:** a scope is a **tool-group** subset, not a per-tool or per-resource allow-list;
the six groups are the granularity the release exposes. The FR's example ("read + dispatch but not code") is expressible;
"`delete_document` but not `import_markdown`" is not. That is recorded here rather than left to be discovered.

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
{"path":"strata/records/auth-021-patch.md","d":"D-584","why":"D-584: this record's verification section"}
]}
```
