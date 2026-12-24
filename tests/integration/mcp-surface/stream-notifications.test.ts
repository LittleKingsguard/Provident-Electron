// tests/integration/mcp-surface/stream-notifications.test.ts — **THE HTTP SSE STREAM AND `provident.stream`** (FR-PROVIDENT-MCP-01,
// D-623/D-624, option A): a real socket, a real SDK client, a real GET /mcp/stream. A subscription names the ready frame's
// opaque streamId, the host publishes a module event as a custom hint, and a stateless POST without a stream is refused
// stream-unavailable rather than silently claiming delivery.

import { createServer as createNetServer } from 'node:net'

import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { describe, expect, it } from 'vitest'

import { ProvidentMcpServer, type ModuleStore, type ModuleStoreStatus } from '../../../src/main/mcp-server.js'
import { SecurityGate } from '../../../src/main/security.js'
import type { RoleId } from '../../../src/shared/auth.js'

const freePort = (): Promise<number> => new Promise((resolve, reject) => {
  const probe = createNetServer()
  probe.once('error', reject)
  probe.listen(0, '127.0.0.1', () => {
    const address = probe.address()
    const held = typeof address === 'object' && address !== null ? address.port : 0
    probe.close(() => resolve(held))
  })
})

const moduleStore = (): ModuleStore => {
  const record = {
    name: 'probe',
    version: '1.0.0',
    source: 'function (ctx) { void ctx }',
    hash: '0'.repeat(64),
    capabilities: {},
  }
  return {
    get: (name) => (name === 'probe' ? record : undefined),
    list: () => [record],
    status: (): ModuleStoreStatus => ({ corrupt: false, quarantined: [], loaded: ['probe'] }),
    put: () => record,
    remove: () => false,
    setDisabled: () => undefined,
  } as ModuleStore
}

interface SseEvent {
  readonly event: string
  readonly data: string
}

const readEvent = async (reader: ReadableStreamDefaultReader<Uint8Array>, buffer: { text: string }): Promise<SseEvent> => {
  for (;;) {
    const split = buffer.text.indexOf('\n\n')
    if (split >= 0) {
      const raw = buffer.text.slice(0, split)
      buffer.text = buffer.text.slice(split + 2)
      let event = 'message'
      let data = ''
      for (const line of raw.split('\n')) {
        if (line.startsWith('event: ')) event = line.slice('event: '.length)
        else if (line.startsWith('data: ')) data += line.slice('data: '.length)
      }
      return { event, data }
    }
    const next = await reader.read()
    if (next.done) throw new Error('stream closed')
    buffer.text += new TextDecoder().decode(next.value)
  }
}

const textOf = (answer: unknown): string => {
  const content = (answer as { content?: Array<{ text?: string }> }).content
  return content?.[0]?.text ?? ''
}

const serverFor = (port: number, roles?: (authorization: string | undefined) => { roles: readonly RoleId[]; id: string } | null) =>
  new ProvidentMcpServer({
    backend: { invoke: async () => ({}) } as never,
    transport: 'http',
    port,
    gate: new SecurityGate({ token: null, enabled: ['read', 'dispatch'] }),
    moduleStore: moduleStore(),
    authCapabilities: () => ({}),
    ...(roles === undefined ? {} : {
      httpAgentRoles: (headers) => {
        const value = headers.authorization
        const token = Array.isArray(value) ? value[0] : value
        return roles(token)
      },
    }),
  })

describe('mcp-surface · the authenticated SSE stream and generic subscription (FR-PROVIDENT-MCP-01)', () => {
  it('SN-1 — ready -> subscribe -> publish -> notifications/provident/event; a no-stream call is stream-unavailable', async () => {
    const port = await freePort()
    const server = serverFor(port, (authorization) => (authorization === 'Bearer stream-a' ? { roles: ['guest', 'user'], id: 'agent-a' } : null))
    await server.start()
    const controller = new AbortController()
    try {
      const response = await fetch(`http://127.0.0.1:${port}/mcp/stream`, {
        headers: { accept: 'text/event-stream', authorization: 'Bearer stream-a' },
        signal: controller.signal,
      })
      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toContain('text/event-stream')
      const reader = (response.body as ReadableStream<Uint8Array>).getReader()
      const buffer = { text: '' }
      const ready = await readEvent(reader, buffer)
      expect(ready.event).toBe('ready')
      const streamId = (JSON.parse(ready.data) as { streamId: string }).streamId
      expect(streamId).toMatch(/^[0-9a-f-]{36}$/u)

      const client = new Client({ name: 'stream-client', version: '0' })
      await client.connect(new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${port}/mcp`), {
        requestInit: { headers: { authorization: 'Bearer stream-a' } },
      }))
      try {
        const status = JSON.parse(textOf(await client.callTool({ name: 'provident.stream', arguments: { action: 'status' } }))) as { push?: boolean }
        expect(status.push, 'a POST without a streamId does not claim push').toBe(false)
        const refused = JSON.parse(textOf(await client.callTool({ name: 'provident.stream', arguments: { action: 'subscribe', channel: 'module:probe.tick' } }))) as { status?: string; reason?: string; use?: string }
        expect(refused).toMatchObject({ status: 'refused', reason: 'stream-unavailable', use: 'poll' })

        const subscribed = JSON.parse(textOf(await client.callTool({
          name: 'provident.stream',
          arguments: { action: 'subscribe', channel: 'module:probe.tick', streamId },
        }))) as { status?: string; subscriptionId?: string; cursor?: number }
        expect(subscribed).toMatchObject({ status: 'answered', cursor: 0 })
        expect(subscribed.subscriptionId).toMatch(/^[0-9a-f-]{36}$/u)

        expect(server.publishModuleEvent('probe', 'tick', { value: 7 })).toBe(true)
        const hint = await readEvent(reader, buffer)
        expect(hint.event).toBe('message')
        const message = JSON.parse(hint.data) as { method?: string; params?: { subscriptionId?: string; channel?: string; cursor?: number; payload?: unknown } }
        expect(message).toMatchObject({
          method: 'notifications/provident/event',
          params: { subscriptionId: subscribed.subscriptionId, channel: 'module:probe.tick', cursor: 1, payload: { value: 7 } },
        })
        const removed = JSON.parse(textOf(await client.callTool({
          name: 'provident.stream',
          arguments: { action: 'unsubscribe', subscriptionId: subscribed.subscriptionId, streamId },
        }))) as { removed?: boolean }
        expect(removed.removed).toBe(true)
      } finally {
        await client.close()
      }
    } finally {
      controller.abort()
      await server.close()
    }
  })

  it('SN-2 — the stream is bound to its authority: another recognized caller cannot subscribe to it', async () => {
    const port = await freePort()
    const server = serverFor(port, (authorization) => {
      if (authorization === 'Bearer stream-a') return { roles: ['guest', 'user'], id: 'agent-a' }
      if (authorization === 'Bearer stream-b') return { roles: ['guest', 'user'], id: 'agent-b' }
      return null
    })
    await server.start()
    const controller = new AbortController()
    try {
      const response = await fetch(`http://127.0.0.1:${port}/mcp/stream`, {
        headers: { accept: 'text/event-stream', authorization: 'Bearer stream-a' },
        signal: controller.signal,
      })
      expect(response.status).toBe(200)
      const reader = (response.body as ReadableStream<Uint8Array>).getReader()
      const ready = await readEvent(reader, { text: '' })
      const streamId = (JSON.parse(ready.data) as { streamId: string }).streamId
      const client = new Client({ name: 'stream-b', version: '0' })
      await client.connect(new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${port}/mcp`), {
        requestInit: { headers: { authorization: 'Bearer stream-b' } },
      }))
      try {
        const refused = JSON.parse(textOf(await client.callTool({
          name: 'provident.stream',
          arguments: { action: 'subscribe', channel: 'module:probe.tick', streamId },
        }))) as { status?: string; reason?: string }
        expect(refused).toMatchObject({ status: 'refused', reason: 'stream-forbidden' })
      } finally {
        await client.close()
      }
    } finally {
      controller.abort()
      await server.close()
    }
  })
})
