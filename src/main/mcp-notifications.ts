// src/main/mcp-notifications.ts — **THE BOUNDED MCP NOTIFICATION HUB** (`FR-PROVIDENT-MCP-01`, `D-623`/`D-624`). One hub per
// host: a connection (the long-lived stdio session or one authenticated `/mcp/stream` SSE stream) registers a sink and any
// number of named channel subscriptions; a publish fans a notification hint to every matching subscription. **DELIVERY IS
// NEVER AUTHORITATIVE**: the consumer's cursor/polling remains the record, a lost or dropped hint is bounded and logged, and a
// slow consumer is closed rather than allowed to grow the host's memory or block another connection.
//
// THE THREE BOUNDS: `MAX_QUEUE_DEPTH` messages, `MAX_QUEUE_BYTES` buffered JSON, and `MAX_SUBSCRIPTIONS` per connection.
// A publish coalesces an existing pending message with the same `coalesceKey` (the newest hint wins); otherwise it queues a
// message. Overflow closes that connection with `channel-busy`. A send that rejects/throws closes it with `channel-closed`.
// No token, capability, key or principal material is added by this module: the payload is the channel owner's, already
// gated by the caller's roles at subscribe time.
import { randomUUID } from 'node:crypto'

import { isPortable } from '../shared/module-broker.js'

export interface NotificationMessage {
  readonly jsonrpc: '2.0'
  readonly method: string
  readonly params: unknown
}

/** What a transport must provide: one write and one close. A `send` may be async (SSE drain); rejecting closes. */
export interface NotificationSink {
  send(message: NotificationMessage): void | Promise<void>
  close(reason: string): void
}

export interface NotificationPublish {
  readonly channel: string
  readonly payload?: unknown
  readonly coalesceKey?: string
}

export interface NotificationSubscription {
  readonly subscriptionId: string
  readonly channel: string
  readonly cursor: number
}

export interface NotificationHubLimits {
  readonly maxConnections: number
  readonly maxSubscriptions: number
  readonly maxQueueDepth: number
  readonly maxQueueBytes: number
  readonly maxPayloadBytes: number
}

export interface NotificationHubStatus {
  readonly connections: number
  readonly subscriptions: number
  readonly queued: number
  readonly coalesced: number
  readonly dropped: number
  readonly slowClosed: number
}

export interface NotificationHub {
  registerConnection(connectionId: string, sink: NotificationSink): { readonly ok: true } | { readonly ok: false; readonly reason: string }
  unregisterConnection(connectionId: string, reason?: string): void
  subscribe(connectionId: string, channel: string, options?: { readonly cursor?: number; readonly coalesceKey?: string }): { readonly ok: true; readonly subscription: NotificationSubscription } | { readonly ok: false; readonly reason: string }
  unsubscribe(connectionId: string, subscriptionId: string): boolean
  publish(event: NotificationPublish): number
  status(): NotificationHubStatus
  closeAll(reason: string): void
}

const DEFAULTS: NotificationHubLimits = {
  maxConnections: 8,
  maxSubscriptions: 8,
  maxQueueDepth: 256,
  maxQueueBytes: 512 * 1024,
  maxPayloadBytes: 64 * 1024,
}

interface HeldSubscription {
  readonly subscriptionId: string
  readonly channel: string
  readonly coalesceKey?: string
  cursor: number
}

interface Pending {
  readonly message: NotificationMessage
  readonly bytes: number
  readonly coalesceKey?: string
  readonly subscriptionId: string
}

interface Connection {
  readonly id: string
  readonly sink: NotificationSink
  readonly subscriptions: Map<string, HeldSubscription>
  readonly pending: Pending[]
  queueBytes: number
  flushing: boolean
  closed: boolean
}

const bytesOf = (value: unknown): number => {
  try {
    return Buffer.byteLength(JSON.stringify(value), 'utf8')
  } catch {
    return Number.POSITIVE_INFINITY
  }
}

export function createNotificationHub(overrides: Partial<NotificationHubLimits> = {}): NotificationHub {
  const limits: NotificationHubLimits = { ...DEFAULTS, ...overrides }
  const connections = new Map<string, Connection>()
  const cursors = new Map<string, number>()
  const stats = { coalesced: 0, dropped: 0, slowClosed: 0 }

  const closeConnection = (connection: Connection, reason: string): void => {
    if (connection.closed) return
    connection.closed = true
    connection.pending.length = 0
    connection.queueBytes = 0
    connection.subscriptions.clear()
    connections.delete(connection.id)
    try {
      connection.sink.close(reason)
    } catch {
      // a sink that cannot close is still removed from the hub
    }
    if (reason === 'channel-busy' || reason === 'channel-closed') stats.slowClosed += 1
  }

  const flush = async (connection: Connection): Promise<void> => {
    if (connection.flushing || connection.closed) return
    connection.flushing = true
    try {
      while (!connection.closed && connection.pending.length > 0) {
        const held = connection.pending.shift() as Pending
        connection.queueBytes = Math.max(0, connection.queueBytes - held.bytes)
        try {
          await connection.sink.send(held.message)
        } catch {
          closeConnection(connection, 'channel-closed')
          return
        }
      }
    } finally {
      connection.flushing = false
    }
  }

  const hub: NotificationHub = {
    registerConnection: (connectionId, sink) => {
      if (typeof connectionId !== 'string' || connectionId === '' || connections.has(connectionId)) {
        return { ok: false, reason: 'connection-invalid' }
      }
      if (connections.size >= limits.maxConnections) return { ok: false, reason: 'connection-capacity' }
      if (sink === null || typeof sink.send !== 'function') return { ok: false, reason: 'connection-invalid' }
      connections.set(connectionId, {
        id: connectionId,
        sink,
        subscriptions: new Map(),
        pending: [],
        queueBytes: 0,
        flushing: false,
        closed: false,
      })
      return { ok: true }
    },
    unregisterConnection: (connectionId, reason = 'closed') => {
      const connection = connections.get(connectionId)
      if (connection !== undefined) closeConnection(connection, reason)
    },
    subscribe: (connectionId, channel, options = {}) => {
      const connection = connections.get(connectionId)
      if (connection === undefined || connection.closed) return { ok: false, reason: 'connection-unknown' }
      if (typeof channel !== 'string' || !/^module:[a-z][a-z0-9-]{0,63}\.[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/u.test(channel)) {
        return { ok: false, reason: 'channel-malformed' }
      }
      if (connection.subscriptions.size >= limits.maxSubscriptions) return { ok: false, reason: 'subscription-capacity' }
      for (const held of connection.subscriptions.values()) {
        if (held.channel === channel) return { ok: false, reason: 'subscription-duplicate' }
      }
      const subscription: HeldSubscription = {
        subscriptionId: randomUUID(),
        channel,
        ...(options.coalesceKey === undefined ? {} : { coalesceKey: options.coalesceKey }),
        cursor: options.cursor ?? cursors.get(channel) ?? 0,
      }
      connection.subscriptions.set(subscription.subscriptionId, subscription)
      return {
        ok: true,
        subscription: { subscriptionId: subscription.subscriptionId, channel, cursor: subscription.cursor },
      }
    },
    unsubscribe: (connectionId, subscriptionId) => {
      const connection = connections.get(connectionId)
      if (connection === undefined) return false
      return connection.subscriptions.delete(subscriptionId)
    },
    publish: (event) => {
      if (event === null || typeof event !== 'object' || typeof event.channel !== 'string') return 0
      if (event.payload !== undefined && !isPortable(event.payload)) return 0
      const payload = event.payload === undefined ? null : event.payload
      const payloadBytes = bytesOf(payload)
      if (payloadBytes > limits.maxPayloadBytes) {
        stats.dropped += 1
        return 0
      }
      const cursor = (cursors.get(event.channel) ?? 0) + 1
      cursors.set(event.channel, cursor)
      let delivered = 0
      for (const connection of connections.values()) {
        if (connection.closed) continue
        for (const subscription of connection.subscriptions.values()) {
          if (subscription.channel !== event.channel) continue
          subscription.cursor = cursor
          const message: NotificationMessage = {
            jsonrpc: '2.0',
            method: 'notifications/provident/event',
            params: {
              subscriptionId: subscription.subscriptionId,
              channel: subscription.channel,
              cursor,
              payload,
            },
          }
          const bytes = bytesOf(message)
          if (bytes > limits.maxPayloadBytes + 1024) {
            stats.dropped += 1
            continue
          }
          const coalesceKey = event.coalesceKey ?? subscription.coalesceKey
          if (coalesceKey !== undefined) {
            const at = connection.pending.findIndex((held) => held.subscriptionId === subscription.subscriptionId && held.coalesceKey === coalesceKey)
            if (at >= 0) {
              const old = connection.pending[at] as Pending
              connection.queueBytes = Math.max(0, connection.queueBytes - old.bytes)
              connection.pending.splice(at, 1)
              stats.coalesced += 1
            }
          }
          if (connection.pending.length >= limits.maxQueueDepth || connection.queueBytes + bytes > limits.maxQueueBytes) {
            closeConnection(connection, 'channel-busy')
            break
          }
          connection.pending.push({ message, bytes, ...(coalesceKey === undefined ? {} : { coalesceKey }), subscriptionId: subscription.subscriptionId })
          connection.queueBytes += bytes
          delivered += 1
          void flush(connection)
        }
      }
      return delivered
    },
    status: () => {
      let subscriptions = 0
      let queued = 0
      for (const connection of connections.values()) {
        subscriptions += connection.subscriptions.size
        queued += connection.pending.length
      }
      return {
        connections: connections.size,
        subscriptions,
        queued,
        coalesced: stats.coalesced,
        dropped: stats.dropped,
        slowClosed: stats.slowClosed,
      }
    },
    closeAll: (reason) => {
      for (const connection of [...connections.values()]) closeConnection(connection, reason)
    },
  }
  return hub
}
