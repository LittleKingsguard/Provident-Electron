# The auth channel — the operator's side

**Who this is for.** The person running or forking this app: a window session, an agent over MCP, and the credentials
between them. Module authors meet the same channel through `ctx.auth` in `docs/guides/modules.md`; this page is the
operator's credential, scope and audit contract. Every rule cites the decision that owns it (`D-584` is this release's
row; the channel's design is `D-567`…`D-582`).

## 1. Two credentials, two jobs

| Credential | Where it lives | Authority | How it is made |
|---|---|---|---|
| **Shared security token** | `provident-security.json` in the profile (`token`) | `admin` — the whole MCP surface | written by the app that creates the profile; imported **once** (`0.2.0`'s rule) |
| **Per-agent token** | `auth/agents.json` in the profile — **a sha256 hash only**, 0600 | the roles it captured at issue, plus its tool-group scope | issued from **Auth settings…** or seeded from the environment |

The shared token is the compatibility route: a profile that carries one answers a bearer with `admin` and refuses a
request without one. A profile with `token:null` admits any request **as `guest`** (three read tools), and a per-agent
token is the scoped alternative. `D-568`, `D-579`, `D-582`, `D-584`.

**The per-agent token is returned once.** In the admin panel the value goes to the clipboard and is never rendered into
the page: the panel is graph-isolated, not DOM-isolated, so a painted token would be readable by any handler body in the
app graph — including one an agent holding `code` authored (`FR-24` `P4`, `D-584`). If the copy fails, revoke the token
and issue another; there is no second reveal.

## 2. Scope and lifetime

`Issue` takes two optional fields, both validated (a bad value is `auth-scope-refused`, never a silently narrower token):

- **groups** — a subset of the six tool groups. Absent means "the app's enabled groups" (the `0.2.0` credential); an
  empty list means no group. A tool outside the scope is **absent from `tools/list`**, not present-and-refusing.
- **days** — a whole number `1..3650`. An expired token answers nothing and is pruned from the file at the next boot.

| Group | What it admits |
|---|---|
| `read` | the rendered/graph reads and the MCP resources |
| `dispatch` | synthetic events, focus and the four window roles |
| `graph` | load/op/export/validate/teardown/journal |
| `data` | the `provident.data.*` register |
| `module` | `module.list` and every `module:<name>.<tool>` |
| `code` | code set/create/delete/load/validate; `module.install`/`update` need `module` **and** `code` |

Scope and roles are two axes: the scope can only remove tools the roles already admit. `D-584`, `FR-24` `P1`.

## 3. Unattended credentials

A battery or a service that spawns the app cannot click the admin panel. It seeds a token at boot instead:

```sh
PROVIDENT_AGENT_TOKEN=<opaque secret>      # required for the seed
PROVIDENT_AGENT_ROLES=user,module:notes.reader   # required; no default
PROVIDENT_AGENT_GROUPS=read,dispatch       # optional; absent = the app's enabled groups
PROVIDENT_AGENT_LABEL=ci                   # optional
```

The service hashes the token, writes the record once, and verifies it against the file on every request — so the same
token keeps working across restarts while the environment carries it. The environment is the source of truth for
`origin:'env'` records: a changed token replaces the old record, an unset `PROVIDENT_AGENT_TOKEN` **revokes** it, and a
malformed role/group declaration is a named refusal (`auth-agent-seed-refused`) that also drops the stale record. The
plaintext is never written. `D-584`, `FR-24` `P2`.

An issued token (from the panel) has no environment binding: its hash in `auth/agents.json` is what survives a restart,
and only **Revoke** removes it.

## 4. The HTTP connection, said plainly

- A request presenting a recognized bearer is that token's authority.
- A request presenting the shared token is `admin`.
- A request with **no** credential on a token-free profile is `guest`.
- A presented but unrecognized credential is **401** with a named reason (`unknown bearer` / `missing bearer`), and the
  `Bearer` scheme is matched case-insensitively. A typo'd credential looks like a broken credential, never a quiet guest.
  `D-584`, `FR-24` `P10`.

**The guest tier** (`D-86`, `D-591`): a token-configured profile can still serve an unauthenticated local reader. Set
`allowGuest: true` in the security record (`provident-security.json` at profile creation, or a `security.set` patch). A
request that presents **no** credential is then `guest` — the three read tools, no dispatch, no data — while a presented
and unrecognized credential remains the named 401 above, and the shared token remains the operator. Absent/false keeps the
0.2.x pair: with a token configured, every request must carry it.

**The stdio connection is the operator (`admin`) and is not a session lookup.** This is deliberate, and it is a boundary
statement rather than an oversight: a local process that can spawn the app on this profile already has the profile's
files and can read the same records, so the guest gate is a **network-origin** boundary (remote/browser callers), not a
local-process one. If you need an enforced local boundary, run each principal under its own OS account and profile.
`D-584`, `FR-24` `P5`.

## 5. The audit trail

Every issue, revoke, environment seed/prune and provider-secret write appends one JSON object to
`auth/audit.jsonl` (0600, append-only): the timestamp, the act, the acting session (provider, subject, roles) or the env
seed, the token id/label/roles/groups or the provider id, and the outcome — refusals included. A failed audit write is a
logged value (`auth-audit-refused`), never a failed act: the act has already happened and the log is evidence about it.
`D-584`, `FR-24` `P3`.

## 6. What this page does not promise

- No per-record ownership and no encryption of ordinary store content (`D-568`).
- No hardware-backed key store: the vault is `safeStorage` or an explicit passphrase (`D-570`, `D-577`).
- No second authority for module tools: their own `capabilities.auth.gates` still decide, and a token scope can only
  narrow what the connection may see (`D-579`).
