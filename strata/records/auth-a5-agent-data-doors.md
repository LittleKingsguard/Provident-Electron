# A5a — the agent and data doors

**Status:** LANDED in the tree (A5a; no version bump) · **Date:** 2026-12-17 · **Source:** the operator's *"Continue"* ·
**Plan:** `strata/records/auth-channel-plan.md`; `D-568` (stdio operator, HTTP token-or-guest), A4b `D-578`.

## What landed

- **Per-connection MCP authority.** Stdio is the operator (`admin`). HTTP is **token-or-guest**: with the security gate's
  token configured, a request that passed the existing token check is `admin`; with no token configured it is `guest`.
  No MCP tool is registered for a connection whose roles fail its gate, so a guest's `tools/list` does not name the
  data/module-install tools and an attempt to call one is an unknown tool.
- **The connection gate** (`roleAllowsTool`): `module.install`/`module.update` require `admin`; `provident.data.*` and
  `provident.broker.journal` require `user`/`admin`; a module tool (or a public alias of one) reads the module's own
  `capabilities.auth.gates.tools` against the connection's roles. The module's **whole** declaration is read through
  `authCapabilities`, not the app session's filtered census.
- **Client acts.** The channel's `provident.store` and `provident.storage` routes check the caller module's
  `families`/`addresses`/`storage` gates against the window session before the act; a fail is `auth-forbidden`. A module
  event's `on` handler is gated at delivery by its `events` gate.
- **`auth-forbidden`** is the closed refusal name on the module contract.

## Tests

- `tests/integration/mcp-surface/authority.test.ts` — `MA-1` (install/data/broker vs guest; public tool), `MA-2` (a module
  tool's own gate, and the full-declaration source).
- `tests/unit/module-channel/channel.test.ts` — `SA-1` (a guest's store write at a user-gated family is refused; the user
  reaches the store), `SA-2` (a guest's storage read is refused before the table).

## What remains

The module halves' `ctx.auth` / `ctx.auth.onChange` keys, resource (rendered-HTML) gating for a guest HTTP connection, and
per-user agent tokens. The 0.2.0 prepublish is the next record.

## Gates

`npm test` **3,571 passed / 2 skipped of 3,573**; `typecheck` / `typecheck:tests` / `build` clean (published types: 5 files,
33 names); `battery` **185/0**.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"src/main/mcp-server.ts","d":"D-579","why":"D-579: the per-connection roles and the tool gate"},
{"path":"src/main/main.ts","d":"D-579","why":"D-579: the full declaration for the gate and the channel's session port"},
{"path":"src/main/module-channel/index.ts","d":"D-579","why":"D-579: the store/storage/event client-act gate"},
{"path":"src/shared/module-contract.ts","d":"D-579","why":"D-579: auth-forbidden"},
{"path":"tests/integration/mcp-surface/authority.test.ts","d":"D-579","why":"D-579: MA-1/MA-2"},
{"path":"tests/unit/module-channel/channel.test.ts","d":"D-579","why":"D-579: SA-1/SA-2"},
{"path":"demo/pane-drag-demo/demo.mjs","d":"D-579","why":"D-579: rebuilt because shared/main sources changed (D-118)"},
{"path":"strata/records/auth-a5-agent-data-doors.md","d":"D-579","why":"D-579: this record"},
{"path":"strata/decisions.md","d":"D-579","why":"D-579: the A5a decision row"}
]}
```
