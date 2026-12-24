# MCP streamed notification hints — the consumer's contract

**Who this is for.** An MCP client or module consumer that wants a low-latency hint when a module publishes an event.
**Cursor polling remains the authoritative delivery path.** A stream is a hint: it may coalesce, drop or close, and the
consumer reconciles what it missed from its own cursor/source of record.

The request is FR-PROVIDENT-MCP-01 (`D-623`/`D-624`). The implementation is the **separate `/mcp/stream` SSE arm**; the
ordinary `POST /mcp` path stays stateless and never claims delivery.

## 1. Discovery and the tool

`provident.stream` is a foundation tool in the **`read`** group. It is listed for a `user`/`admin` session, not for a
credential-less guest. Its three actions:

```json
{"action":"status"}
{"action":"subscribe","channel":"module:<module>.<event>","streamId":"<HTTP only>","cursor":0,"coalesceKey":"optional"}
{"action":"unsubscribe","subscriptionId":"<id>","streamId":"<HTTP only>"}
```

`status` answers the transport's capability and the hub's current counts:

```json
{
  "transport": "stdio" | "http",
  "push": true | false,
  "streamId": "…",                    // HTTP when supplied and bound to this caller
  "limits": { "maxSubscriptions": 8, "maxQueueDepth": 256, "maxQueueBytes": 524288, "maxPayloadBytes": 65536 },
  "hub": { "connections": 1, "subscriptions": 1, "queued": 0, "coalesced": 0, "dropped": 0, "slowClosed": 0 }
}
```

`push:false` is the **no-silent-downgrade** answer: use polling. A stateless POST without a live stream always answers
`push:false`, and `subscribe` refuses `stream-unavailable` with `use:"poll"`.

## 2. Channels

A channel is a **module event** in the existing namespace:

```
module:<module>.<event>
```

`<module>` matches the capability-mode module grammar `^[a-z][a-z0-9-]{0,63}$`; `<event>` is the module's event name
(`[A-Za-z0-9][A-Za-z0-9._:-]{0,127}`). The module must be **active** (`module.list.loaded`), and the caller's MCP roles must
pass the module's `auth.gates.events` gate for that event; otherwise `channel-unavailable` / `auth-forbidden`.

The host taps every non-quiet `ctx.events.emit(name, data)` (and the supervisor's `service-ready`/`service-exited`/
`service-stopped`/`service-refused`) after the broker dispatch. Quiet/model-only events are not forwarded. The payload is
the module's own event data; the host adds no token, capability, key, principal or correlation value, and refuses a
non-portable payload or one whose serialized hint exceeds 64 KiB.

## 3. HTTP: `GET /mcp/stream`

The stream is an authenticated SSE response on the same policy as `POST /mcp`:

```http
GET /mcp/stream HTTP/1.1
Accept: text/event-stream
Authorization: Bearer <shared token or agent token>
```

- No credential on a token-free profile is the guest tier (the same `allowGuest` rule as POST), but the guest cannot call
  `provident.stream` (the `read` tool is user/admin); a stream opened without a usable authority is inert.
- `401`/`503` match POST (`missing`/`unknown` bearer, `exclusion-closed`); a non-GET answers `405`.
- At most **8** live streams; the next answers `429` with `{code:-32005,message:"stream-capacity"}`.
- The first frame is:

```
event: ready
data: {"streamId":"<opaque uuid>","transport":"http-sse"}
```

- Then one frame per hint:

```
event: message
data: {"jsonrpc":"2.0","method":"notifications/provident/event","params":{"subscriptionId":"…","channel":"module:<m>.<e>","cursor":<n>,"payload":<the event data | null>}}
```

- `: keepalive` every 15 s. The stream is bound to the **same principal/roles** as the POST that calls `subscribe`; a
  different recognized caller gets `stream-forbidden`. `streamId` is opaque; it is not a token and grants nothing without
  the caller's own authorization.
- The POST transport is unchanged: no `Mcp-Session-Id`, no session state, no change to existing clients. A client that
  loses the stream opens a **new** `/mcp/stream`, gets a new `streamId`, and subscribes again with its last cursor. There is
  **no replay**: the cursor is a hint for the consumer's own polling, never a replay log.

## 4. stdio

stdio is already long-lived. Call `provident.stream` with `action:"subscribe"` and no `streamId`; the subscription binds to
the connected stdio server, and hints arrive as the same `notifications/provident/event` method. `unsubscribe` needs no
`streamId`. If the server is not connected, `subscribe` refuses `stream-unavailable` (`use:"poll"`).

## 5. Bounds and slow consumers

Per connection: **8 subscriptions**, **256 pending hints**, **512 KiB** of queued JSON. A publish with a `coalesceKey` (or
a subscription's `coalesceKey`) replaces the pending hint with the same key; the newest wins. Overflow, a send that
rejects/throws, or an SSE write that never drains closes that connection with `channel-busy` / `channel-closed`; the hub
removes it, increments `slowClosed`, and never blocks another connection. Dropped payloads increment `dropped`. These are
hints; a closed stream is a reason to poll, not a data loss in the authoritative source.

## 6. Refusals

| Reason | Meaning |
|---|---|
| `channel-malformed` | not `module:<module>.<event>` |
| `channel-unavailable` | the module is not active (or no module census stands) |
| `auth-forbidden` | the caller's roles fail the module's `events` gate |
| `stream-unavailable` | no live stream on this HTTP call, or the stdio server is not connected — `use:"poll"` |
| `stream-forbidden` | the `streamId` belongs to another principal/role set |
| `subscription-capacity` | the connection already holds 8 subscriptions |
| `subscription-duplicate` | the same channel is already subscribed on this connection |
| `subscription-invalid` | `unsubscribe` has no `subscriptionId` |
| `stream-action` | an unknown `action` |

The transport's own failures are the HTTP statuses above; a stream closure is `channel-busy` (hub) or the peer's close.

## 7. Parity

Provident-Node carries the corresponding `NotificationHub`/SSE design. The foundation publishes the same three properties
on both hosts: bounded hints, an explicit transport capability (`status`), and no silent downgrade — a transport that cannot
push says `use:"poll"`.
