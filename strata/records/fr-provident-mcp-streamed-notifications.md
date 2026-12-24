# FR-PROVIDENT-MCP-01 — MCP streamed notification hints (option A: `/mcp/stream`)

**Status:** LANDED (implementation; `0.6.0` prepared, awaiting publish) · **Date:** 2026-12-23 · **Source:** the Suite-Design
`docs/specs/fr-provident-mcp-streamed-notifications.md` and the operator's **A** ruling on the HTTP shape (`D-623`).

## What landed

### The hub (`src/main/mcp-notifications.ts`)

One bounded hub per host. A connection (the stdio server or one authenticated `/mcp/stream`) registers a sink and named
subscriptions; a publish fans `notifications/provident/event {subscriptionId, channel, cursor, payload}` to every matching
subscription. **Hints, not delivery**: 8 subscriptions/connection, 256 pending hints, 512 KiB queued JSON, 64 KiB payload;
coalescing by `coalesceKey`; overflow/send failure closes that connection (`channel-busy`/`channel-closed`); a non-portable
payload publishes nothing. The hub adds no token, key, principal or capability material.

### The transport (`src/main/mcp-server.ts`)

- **`GET /mcp/stream`**: the same `httpAuthority` helper as POST (missing/unknown bearer 401, `exclusion-closed` 503), a
  cap of 8 live streams (`429 stream-capacity`), an `event: ready` frame with an opaque `streamId`, one `event: message`
  frame per hint, `: keepalive` every 15 s, and cleanup on close. The ordinary `/mcp` POST path is **unchanged and
  stateless**: no `Mcp-Session-Id`, no per-POST server lifetime change, no claim of push.
- **`provident.stream`** (new `ALL_TOOLS` member, group `read`; default subset `10 → 11`): actions `status`, `subscribe`,
  `unsubscribe`. On HTTP the subscription must name a live `streamId` whose authority (principal + roles) equals the POST
  caller; on stdio it binds the long-lived server. A stateless POST without a stream answers `stream-unavailable` with
  `use:"poll"` — never a silent downgrade.
- **Channels** are `module:<module>.<event>`; the module must be active and the caller's roles must pass the module's
  `auth.gates.events` gate. The `module-channel`'s new `onEvent` tap offers every non-quiet `ctx.events.emit` (and the
  supervisor's service events) to the hub after the broker dispatch.

### Docs and census

- **`docs/guides/mcp-streams.md`**: the consumer contract (discovery, HTTP ready/subscribe/event frames, stdio, channels,
  bounds, refusals, no-silent-downgrade).
- The layer design scopes remain their layers' (this landing writes only the consumer guide).
- The tool census moves `31 → 32` (`ALL_TOOLS`), the default-gate subset `10 → 11`, and the e2e central-data default set
  gains the read tool; every name-set/count row is updated in the same change (`D-624`).

## Rows

`NS-1` one hint per publish with subscription/cursor; `NS-2` channel grammar and caps; `NS-3` slow-consumer `channel-busy`;
`NS-4` coalescing and non-portable refusal. `SN-1` real HTTP: ready → subscribe → publish → event, `status.push:false`
without a stream, `stream-unavailable`/`use:"poll"`, unsubscribe; `SN-2` a second recognized caller gets `stream-forbidden`.

## The gates

- `npm test` **3,657 passed / 2 skipped of 3,659** (265 files), **no red** (run with `--testTimeout=30000` on a host under
  unrelated heavy load); `typecheck`/`typecheck:tests` clean; `build` clean (**37 published names**, 5 declaration files); the
  demo bundle rebuilt (`D-118`); `battery` **185/0**.
- The release check is GREEN: `provident-electron-0.6.0.tgz`, **27 files**, **1,793,841 packed / 8,013,166 unpacked**,
  **26/26** required artifacts. The full reading is `strata/records/foundation-060-prepublish.md`.
- The feature is additive; the `0.5.1` wire and APIs are unchanged except the new optional tool and stream endpoint.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"src/main/mcp-notifications.ts","d":"D-624","why":"D-624: the bounded notification hub"},
{"path":"src/main/mcp-server.ts","d":"D-624","why":"D-624: the /mcp/stream SSE arm, provident.stream and the module-event publish"},
{"path":"src/main/module-channel/index.ts","d":"D-624","why":"D-624: the non-quiet module-event tap"},
{"path":"src/main/main.ts","d":"D-624","why":"D-624: the late-bound stream server tap"},
{"path":"src/main/security.ts","d":"D-624","why":"D-624: provident.stream joins the read group"},
{"path":"tests/unit/mcp-stream/notifications.test.ts","d":"D-624","why":"D-624: NS-1..NS-4, the hub bounds/coalescing rows"},
{"path":"tests/integration/mcp-surface/stream-notifications.test.ts","d":"D-624","why":"D-624: SN-1/SN-2, the real SSE and authority rows"},
{"path":"tests/engine-pin-version.test.ts","d":"D-624","why":"D-624: the pinned tool set 31→32"},
{"path":"tests/focus-tool-register.ts","d":"D-624","why":"D-624: the executed register's tool list/count"},
{"path":"tests/focus-tool.test.ts","d":"D-624","why":"D-624: the focus census and default subset 10→11"},
{"path":"tests/census.test.ts","d":"D-624","why":"D-624: the pinned name-set count"},
{"path":"tests/gutter.test.ts","d":"D-624","why":"D-624: the five-seam ALL_TOOLS count"},
{"path":"tests/secure-exclusion.test.ts","d":"D-624","why":"D-624: the static tool count"},
{"path":"tests/slot-host.test.ts","d":"D-624","why":"D-624: the live ALL_TOOLS count"},
{"path":"tests/layout-projection.test.ts","d":"D-624","why":"D-624: the sibling pin count"},
{"path":"tests/theme-control.test.ts","d":"D-624","why":"D-624: the theme census counts"},
{"path":"tests/gesture-session.test.ts","d":"D-624","why":"D-624: F-9(b)/R-6 census and the mcp-notifications sibling"},
{"path":"tests/zones.test.ts","d":"D-624","why":"D-624: the R-6 ALL_TOOLS count"},
{"path":"tests/e2e/central-data/scenarios.test.ts","d":"D-624","why":"D-624: the default list and 17-name data set"},
{"path":"tests/integration/central-data/registration.test.ts","d":"D-624","why":"D-624: the default subset 10→11 and data set 16→17"},
{"path":"tests/integration/security-store-storeroom/isolation.test.ts","d":"D-624","why":"D-624: provident.stream is a main-side tool with no RpcMethod"},
{"path":"docs/guides/mcp-streams.md","d":"D-624","why":"D-624: the consumer's stream contract"},
{"path":"scripts/release-foundation.mjs","d":"D-624","why":"D-624: the new guide is a required tarball artifact"},
{"path":"README.md","d":"D-624","why":"D-624: 0.6.0 prepared and the stream page named"},
{"path":"package.json","d":"D-624","why":"D-624: the version moves to 0.6.0"},
{"path":"package-lock.json","d":"D-624","why":"D-624: the lock root version follows"},
{"path":"demo/pane-drag-demo/demo.mjs","d":"D-118","why":"D-118: rebuilt because the package version is a demo input"},
{"path":"strata/decisions.md","d":"D-624","why":"D-624: the implementation ruling"},
{"path":"strata/records/fr-provident-mcp-streamed-notifications.md","d":"D-624","why":"D-624: this record"}
]}
```
