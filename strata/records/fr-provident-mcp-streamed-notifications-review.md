# FR-PROVIDENT-MCP-01 — MCP streamed notifications: review and proposed shape

**Status:** REVIEWED / OPEN (no code changed) · **Date:** 2026-12-23 · **Source:** the Suite-Design
`docs/specs/fr-provident-mcp-streamed-notifications.md` (Auspicion Suite, decision `AUGUR-MCP-DELIVERY`).

## The request

Augur's MCP surface keeps **cursor polling authoritative** and wants optional streamed notifications as a low-latency
hint. The foundation should provide a generic, bounded, authenticated MCP notification capability over stdio and (where
enabled) HTTP, with explicit transport capability reporting, reconnect/resume by the authoritative cursor, and parity with
Provident-Node.

## The current gap, measured in this tree

- **stdio** is long-lived and push-capable: `ProvidentMcpServer.notifyGraphChanged()` sends
  `notifications/resources/updated` on the connected stdio server (`src/main/mcp-server.ts`); the existing N1/N2/N5 rows
  pin that mapping.
- **HTTP** is stateless by construction: every POST gets a fresh `McpServer` and `StreamableHTTPServerTransport`
  (`sessionIdGenerator: undefined`), and GET/DELETE are answered `405`; a notify on HTTP is deliberately a no-op
  (`notifyGraphChanged` returns `false`). A stateless POST therefore cannot claim delivery.
- **No generic subscription contract** exists. The module event bus (`moduleChannel.eventsFor(module)`) is live and
  auth-gated by the `events` surface, but it is not routed to an MCP connection, and there is no subscription/cursor
  handle, bounded consumer queue, slow-consumer close, or transport capability status.
- **Provident-Node** already has the reference shape: `src/host/mcp/notifications.ts` (`NotificationHub`: bounded
  queues, coalescing, backpressure, `channel-busy`) and `src/host/mcp/transports/http.ts` (stateful `GET /mcp` SSE with
  session binding) plus stdio streams.

The request is therefore **accepted in principle**: the gap is real and the cursor-authoritative non-guarantee is the
right posture.

## The proposed Electron shape

### Generic contract

A host-level `NotificationHub` in main, with per-connection sinks (stdio server or HTTP stream), bounded queue depth and
bytes, coalescing by a channel key, slow-consumer close (`channel-busy`), drop metrics/log lines, and no secrets or
capability material in a notification. A generic MCP tool surface:

```
provident.stream.status()      -> { stdio: 'jsonrpc', http: 'sse' | 'none', maxSubscriptions, maxQueueDepth, maxQueueBytes }
provident.stream.subscribe({ channel, cursor?, streamId? })
                               -> { subscriptionId, cursor, transport, push: true }
                               -> Refusal 'stream-unavailable' { use: 'poll' } when the transport cannot push
provident.stream.unsubscribe({ subscriptionId }) -> { removed: boolean }
```

**Channels** are module/host events in the existing namespace: `module:<module>.<event>`. The host validates the module is
active, the caller's MCP roles pass the module's `events` auth gate, and the payload is portable and size-bounded. The
notification is a custom JSON-RPC notification carrying the subscription id, channel, a host cursor and the payload:

```
notifications/provident/event
{ subscriptionId, channel, cursor, payload }
```

The cursor is a hint for reconciliation, not a replay log; the consumer's own polling remains authoritative. Per-connection
and per-channel caps apply; a dropped/slow consumer is closed and logged, never allowed to block the host.

### Transport options (the open decision)

| Option | Shape | Trade-off |
|---|---|---|
| **A — separate authenticated SSE stream** | Keep the POST path stateless; add `GET /mcp/stream` with the same bearer/agent-token gate, a server-issued `streamId` and SSE frames; `provident.stream.subscribe({streamId})` binds the subscription to that stream. Reconnect opens a new stream and uses the cursor/polling. | Additive and low-risk to the proven stateless request path; explicitly allowed by FR §2.1; a custom client endpoint (the Augur console can use it), not the SDK's stateful-session convention. |
| **B — stateful Streamable HTTP** | `sessionIdGenerator`, a persistent `McpServer`/transport per `Mcp-Session-Id`, GET `/mcp` opens the SSE stream, DELETE closes it; auth/roles bound to the session; stateless requests rejected or still served separately. | The standard MCP Streamable HTTP shape and closer to Provident-Node; rewrites the HTTP auth/session lifecycle and its tests, with a higher regression surface. |
| **C — stdio first** | Port the hub and `provident.stream` to stdio only; HTTP `status()` reports `push:false` and `subscribe` refuses `stream-unavailable`; add HTTP later. | Smallest first landing and no silent downgrade, but does not close the FR's HTTP acceptance. |

Recommendation: **A** for the first landing (additive, keeps the existing token/exclusion/request path untouched), with the
hub and tool surface transport-agnostic so **B** can replace the stream arm later if the standard GET-on-`/mcp` shape is
required. This is the decision the foundation owes before code.

## Staging

1. **Hub + contract (transport-neutral)**: `NotificationHub`, bounded queues/coalescing/slow-close, the three
   `provident.stream` tools, module-event channels, auth/caps, redaction/portability, zero-secret rows.
2. **stdio arm**: subscribe on the long-lived server, `server.notification`, N1/N2/N5 preserved; a refused subscription
   on an unsupported transport says `stream-unavailable` with `use:'poll'`.
3. **HTTP arm**: option A or B as ruled, with auth/session binding, reconnect/resume, slow-consumer close, and a live
   client test; no stateless POST ever claims push.
4. **Docs/parity/release**: `docs/guides/services.md` or a new MCP stream page, the contract, Electron/Node parity notes,
   `0.6.0` (feature, not a 0.5.x patch) and the four legs.

**No code has changed by this review.** The transport shape and the version are the operator's call before the unit opens.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"strata/records/fr-provident-mcp-streamed-notifications-review.md","d":"D-623","why":"D-623: this review"},
{"path":"strata/decisions.md","d":"D-623","why":"D-623: the review ruling"}
]}
```
