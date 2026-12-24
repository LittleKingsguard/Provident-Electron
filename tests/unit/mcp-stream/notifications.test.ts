// tests/unit/mcp-stream/notifications.test.ts — **THE BOUNDED NOTIFICATION HUB** (FR-PROVIDENT-MCP-01, D-623/D-624): one
// connection per transport, named channel subscriptions, coalescing, queue/capacity bounds, slow-consumer close and the
// non-portable payload refusal. Delivery is a hint; the hub never blocks on a consumer.

import { describe, expect, it } from 'vitest'

import { createNotificationHub, type NotificationMessage, type NotificationSink } from '../../../src/main/mcp-notifications.js'

const sink = (): NotificationSink & { readonly sent: NotificationMessage[] } => {
  const sent: NotificationMessage[] = []
  return {
    sent,
    send: (message) => { sent.push(message) },
    close: () => undefined,
  }
}

const wait = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0))

describe('mcp stream · the notification hub (FR-PROVIDENT-MCP-01)', () => {
  it('NS-1 — a subscription receives one custom hint per publish on its channel, with the subscription id and cursor', async () => {
    const hub = createNotificationHub()
    const connection = sink()
    expect(hub.registerConnection('stdio', connection)).toEqual({ ok: true })
    const subscribed = hub.subscribe('stdio', 'module:probe.tick', { cursor: 0 })
    expect(subscribed.ok).toBe(true)
    if (!subscribed.ok) return
    expect(hub.publish({ channel: 'module:probe.tick', payload: { value: 1 } })).toBe(1)
    expect(hub.publish({ channel: 'module:other.tick', payload: { value: 2 } })).toBe(0)
    await wait()
    expect(connection.sent).toHaveLength(1)
    expect(connection.sent[0]).toMatchObject({
      jsonrpc: '2.0',
      method: 'notifications/provident/event',
      params: { subscriptionId: subscribed.subscription.subscriptionId, channel: 'module:probe.tick', cursor: 1, payload: { value: 1 } },
    })
  })

  it('NS-2 — the channel grammar and the per-connection caps are closed', () => {
    const hub = createNotificationHub({ maxSubscriptions: 2 })
    hub.registerConnection('stdio', sink())
    expect(hub.subscribe('stdio', 'not-a-channel')).toMatchObject({ ok: false, reason: 'channel-malformed' })
    expect(hub.subscribe('stdio', 'module:probe.tick')).toMatchObject({ ok: true })
    expect(hub.subscribe('stdio', 'module:probe.tick'), 'a duplicate channel is refused, not double-delivered').toMatchObject({ ok: false, reason: 'subscription-duplicate' })
    expect(hub.subscribe('stdio', 'module:probe.tock')).toMatchObject({ ok: true })
    expect(hub.subscribe('stdio', 'module:probe.other')).toMatchObject({ ok: false, reason: 'subscription-capacity' })
  })

  it('NS-3 — a slow consumer is closed at the depth bound with channel-busy, never allowed to grow the queue', async () => {
    const hub = createNotificationHub({ maxQueueDepth: 2, maxQueueBytes: 1024 * 1024 })
    let release: () => void = () => undefined
    const blocked: NotificationSink = {
      send: () => new Promise<void>((resolve) => { release = resolve }),
      close: () => undefined,
    }
    hub.registerConnection('slow', blocked)
    hub.subscribe('slow', 'module:probe.tick')
    hub.publish({ channel: 'module:probe.tick', payload: { n: 1 } })
    await wait()
    hub.publish({ channel: 'module:probe.tick', payload: { n: 2 } })
    hub.publish({ channel: 'module:probe.tick', payload: { n: 3 } })
    hub.publish({ channel: 'module:probe.tick', payload: { n: 4 } })
    expect(hub.status()).toMatchObject({ connections: 0, slowClosed: 1 })
    release()
  })

  it('NS-4 — a coalesceKey replaces the pending hint with the newest one; a non-portable payload publishes nothing', async () => {
    const hub = createNotificationHub({ maxQueueDepth: 4 })
    let release: () => void = () => undefined
    const blocked: NotificationSink = {
      send: () => new Promise<void>((resolve) => { release = resolve }),
      close: () => undefined,
    }
    hub.registerConnection('c', blocked)
    hub.subscribe('c', 'module:probe.tick', { coalesceKey: 'tick' })
    hub.publish({ channel: 'module:probe.tick', payload: { n: 1 }, coalesceKey: 'tick' })
    await wait()
    hub.publish({ channel: 'module:probe.tick', payload: { n: 2 }, coalesceKey: 'tick' })
    hub.publish({ channel: 'module:probe.tick', payload: { n: 3 }, coalesceKey: 'tick' })
    expect(hub.status()).toMatchObject({ queued: 1, coalesced: 1 })
    const circular: Record<string, unknown> = {}
    circular['self'] = circular
    expect(hub.publish({ channel: 'module:probe.tick', payload: circular })).toBe(0)
    release()
  })
})
