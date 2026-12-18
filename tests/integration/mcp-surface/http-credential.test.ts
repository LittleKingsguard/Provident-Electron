// tests/integration/mcp-surface/http-credential.test.ts — **THE HTTP CREDENTIAL'S TWO FAILURES AND ITS SCOPE** (FR-24
// `P10`/`P1`, `0.2.1`). Authored after the `D-30` sweep: unmarked and gating. A real server, a real socket, a real SDK client;
// the only doubles are the recorder backend and the auth callback the composition would supply.
//
// The rows state the rule the review asked for: a credential that WAS presented and is not recognized is a named 401 (a
// typo'd bearer is not a quiet guest), a request with NO credential on a token-free profile is the guest arm, the scheme is
// read case-insensitively, and a recognized token's group scope removes the tools outside it from `tools/list`.
import { createServer as createNetServer } from 'node:net'

import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { describe, expect, it } from 'vitest'

import { ProvidentMcpServer, type McpServerOptions } from '../../../src/main/mcp-server'
import { SecurityGate, bearerToken } from '../../../src/main/security'

const freePort = (): Promise<number> => new Promise((resolve, reject) => {
  const probe = createNetServer()
  probe.once('error', reject)
  probe.listen(0, '127.0.0.1', () => {
    const address = probe.address()
    const held = typeof address === 'object' && address !== null ? address.port : 0
    probe.close(() => resolve(held))
  })
})

const INITIALIZE = JSON.stringify({
  jsonrpc: '2.0',
  id: 1,
  method: 'initialize',
  params: { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'http-credential', version: '0' } },
})

const post = (port: number, headers: Record<string, string> = {}): Promise<Response> =>
  fetch(`http://127.0.0.1:${port}/mcp`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', ...headers },
    body: INITIALIZE,
  })

const serverFor = (
  port: number,
  options: { gate?: SecurityGate; httpAgentRoles?: McpServerOptions['httpAgentRoles'] } = {},
): ProvidentMcpServer => new ProvidentMcpServer({
  backend: { invoke: async () => ({}) } as never,
  transport: 'http',
  port,
  gate: options.gate ?? new SecurityGate({ token: null, enabled: ['read', 'dispatch'] }),
  ...(options.httpAgentRoles === undefined ? {} : { httpAgentRoles: options.httpAgentRoles }),
})

describe('mcp-surface · the HTTP credential is loud and scoped (FR-24 P10/P1)', () => {
  it('P10 — a presented but unknown bearer is a 401 naming it, while no credential on a token-free profile is guest', async () => {
    const port = await freePort()
    const server = serverFor(port)
    await server.start()
    try {
      const refused = await post(port, { authorization: 'Bearer typo-not-a-token' })
      expect(refused.status).toBe(401)
      const body = await refused.json() as { error?: { message?: string } }
      expect(body.error?.message).toContain('unknown bearer')
      const guest = await post(port)
      expect(guest.status, 'no credential on a token-free profile is the guest arm, not a 401').toBe(200)
    } finally {
      await server.close()
    }
  })

  it('P10 — with a shared token configured, no credential is a named "missing bearer" and the case-insensitive scheme admits', async () => {
    const port = await freePort()
    const server = serverFor(port, { gate: new SecurityGate({ token: 'shared-secret', enabled: ['read', 'dispatch'] }) })
    await server.start()
    try {
      const missing = await post(port)
      expect(missing.status).toBe(401)
      expect((await missing.json() as { error?: { message?: string } }).error?.message).toContain('missing bearer')
      const wrong = await post(port, { authorization: 'Bearer not-the-token' })
      expect(wrong.status).toBe(401)
      expect((await wrong.json() as { error?: { message?: string } }).error?.message).toContain('unknown bearer')
      const right = await post(port, { authorization: 'bearer shared-secret' })
      expect(right.status, 'the scheme is case-insensitive (RFC 9110)').toBe(200)
    } finally {
      await server.close()
    }
  })

  it('D-86 — a token-configured profile with `allowGuest` admits a credential-LESS request as guest, and an unknown bearer is still 401', async () => {
    const port = await freePort()
    const server = serverFor(port, { gate: new SecurityGate({ token: 'shared-secret', enabled: ['read', 'dispatch'], allowGuest: true }) })
    await server.start()
    const guest = new Client({ name: 'allow-guest', version: '0' })
    try {
      await guest.connect(new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${port}/mcp`)))
      const names = (await guest.listTools()).tools.map((tool) => tool.name)
      expect(names, 'the guest tier lists the read tools').toContain('provident.get_rendered_html')
      expect(names, 'and not the operator’s dispatch').not.toContain('provident.dispatch')
      const refused = await post(port, { authorization: 'Bearer still-a-typo' })
      expect(refused.status, 'a presented unknown credential is still loud').toBe(401)
    } finally {
      await guest.close()
      await server.close()
    }
  })

  it('P1 — a recognized agent token with groups [read] lists the read tools and not dispatch, data or code', async () => {
    const port = await freePort()
    const server = serverFor(port, {
      httpAgentRoles: (headers) => (bearerToken(headers as never) === 'agent-secret'
        ? { roles: ['guest', 'user', 'admin'], groups: ['read'] }
        : null),
    })
    await server.start()
    const client = new Client({ name: 'scoped-agent', version: '0' })
    try {
      await client.connect(new StreamableHTTPClientTransport(
        new URL(`http://127.0.0.1:${port}/mcp`),
        { requestInit: { headers: { authorization: 'Bearer agent-secret' } } },
      ))
      const names = (await client.listTools()).tools.map((tool) => tool.name)
      expect(names, 'a read tool is inside the scope').toContain('provident.get_rendered_html')
      expect(names, 'dispatch is outside').not.toContain('provident.dispatch')
      expect(names, 'data is outside').not.toContain('provident.data.write')
      expect(names, 'code is outside').not.toContain('provident.code.create')
    } finally {
      await client.close()
      await server.close()
    }
  })
})
