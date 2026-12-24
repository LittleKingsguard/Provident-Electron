# Stage C-2 — `pushGraph` ingestion, its route, and the MCP-push decision

**Status:** LANDED (implementation; Stage C complete; `0.7.0` open) · **Date:** 2026-12-24 · **Source:** `D-632`–`D-636`
and the operator's *"Full 0.7.0 in one unit"*.

## What landed

**`src/main/modules/ingestion.ts`** — `ModuleIngestionProviderPort` over the content store's `putGraph`:

| Revision vs the unit's | Bytes | Answer |
|---|---|---|
| equal to the next turn | changed | `applied` — the store now holds it, revision + 1 |
| equal | identical | `noop` — nothing written |
| behind | — | `stale` — the caller's graph is older and is not written |
| ahead by more than one | — | `conflict` — the caller skipped a turn and must re-read |

**`src/main/modules/ingestion-route.ts`** — `POST /channel/ingest/<module>/pushGraph`, a pure dispatcher over a verified
credential and the provider, with a canonical status per refusal. It is a function rather than a server method so a battery
drives every arm without a listener.

**`src/main/mcp-server.ts`** — the route mounted on the host's own loopback listener, before the `/mcp` and `/mcp/stream`
branches, with the body capped at `ingest.maxRequestBytes + 1` **as it arrives** (so an oversize stream is refused by name
without the host holding it). Absent injection leaves the path a 404 — the battery host and a node fixture mount nothing.

**`src/main/main.ts`** — the credential store, the provider and the route composed together and injected.

## The MCP-push decision

A scoped suite credential authorizes **ingestion only**. It does not authenticate `provident.stream`, the MCP tools or any UI
act: those stay on the app's own MCP authority (the operator's token, or an agent token with its roles). A consumer that wants
both holds two credentials and two authorities, and this host never conflates them. Recorded in the guide §3.4 and in
`D-637`.

## The refusal vocabulary moved once more

The ingestion contract maps to the canonical `channel-*` names, and this host had deliberately excluded that family at Stage
A. Seven are now published — `channel-payload-invalid`, `-oversize`, `-method-unknown`, `-method-forbidden`, `-timeout`,
`-busy`, `-rate-limited` — and **only** those seven: the wire and transport members of the family stay out, because this host
has no `/channel` RPC surface. `AC-6` now reads **82** parity names.

## Rows

`tests/integration/content-store/ingestion.test.ts`, new and gating, over a real store and a real credential file:

- **IG-1** the four revision answers in order, and only `applied` moves the unit;
- **IG-2** the credential's tool owns the unit it pushes, the unscoped credential is `scope-insufficient`, and an unknown
  operation is `channel-method-unknown`;
- **IG-3** the route's arms: another path is `null`, a wrong method 405, an unknown operation 404, an oversize body 413, a
  non-JSON body 400, no header 401, an unknown token 401 (no 403 oracle);
- **IG-4** a good credential and body answer 200 with the provider's state, and another tool's name is 403.

## Gates

- `npm run typecheck` — clean. `npm run typecheck:tests` — clean.
- The affected files in isolation: **64 of 64 green** (`tests/unit/astral-parity`, `tests/integration/content-store`,
  `tests/integration/auth`).
- `npm run build` — OK (five artifacts).
- **The whole-suite reading for C-1 and C-2 together, taken at the commit after this one: 3,692 passed / 2 skipped of
  3,696 over 271 files**, with two reds — `M-7` (the in-bar branding row) and `CS-15` (the spawned-child capability row). Both
  pass **alone on the same tree** (`2 passed | 14 skipped`), and both also red in a full-suite run of the parent commit: they
  are this host's load-sensitive pair under several Electron boots on one machine, not this unit's rows, and neither is
  marked, skipped or re-bounded.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"src/main/modules/ingestion.ts","d":"D-637","why":"D-637: the provider and its four revision answers"},
{"path":"src/main/modules/ingestion-route.ts","d":"D-637","why":"D-637: the route class, its arms, its status table"},
{"path":"src/main/mcp-server.ts","d":"D-637","why":"D-637: the route mounted on the loopback listener, with the body capped as it arrives"},
{"path":"src/main/main.ts","d":"D-637","why":"D-637: the credential store, the provider and the route composed"},
{"path":"src/shared/refusal.ts","d":"D-637","why":"D-637: the seven `channel-*` names the ingestion contract maps to"},
{"path":"tests/integration/content-store/ingestion.test.ts","d":"D-637","why":"D-637: IG-1…IG-4"},
{"path":"tests/unit/astral-parity/contracts.test.ts","d":"D-637","why":"D-637: AC-6 reads 82 names"},
{"path":"docs/guides/astral-parity.md","d":"D-637","why":"D-637: §3.4 and the stage table’s C row"},
{"path":"strata/decisions.md","d":"D-637","why":"D-637: this landing’s ruling"},
{"path":"strata/records/074-stage-c2-ingestion.md","d":"D-637","why":"D-637: this record"},
{"path":"strata/.strata/units/astral-parity.json","d":"D-637","why":"D-637: the unit’s artifacts gain stage C-2"}
]}
```
