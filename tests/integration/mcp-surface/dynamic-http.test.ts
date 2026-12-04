// tests/integration/mcp-surface/dynamic-http.test.ts — **`D-10b`'S ROW: THE PER-POST HTTP BUILDER CARRIES THE DYNAMIC
// MODULE TOOLS** (`D-351`). The foundation's HTTP transport is STATELESS — one fresh `McpServer` per POST — so a module
// tool is reachable over HTTP only if the builder that makes those servers registers it. `createServer()` is that one
// builder (the stdio server and every per-POST server come from it), and this row drives it through the test seam
// `ensureServerRegistered()` and reads the capture map it fills.
//
// **THE FINDING IT SETTLES — AND THE SECOND HALF IT FIRST MISSED** (`UR-03b`, `D-444`). The builder's set comes from
// `allowedToolNames()`, which composes the port's `activations()` and the gate, so a dynamic tool IS registered on the
// server that builds it. But the HTTP transport builds a FRESH `McpServer` per POST and the dynamic arm skipped any name
// the PROCESS-WIDE `registered` capture map already held — so POST 1's discarded server captured the module tool, and
// POST 2/3 published a set without it. The first two rows drive the builder seam (one server, one map); the third is the
// LIVE HTTP row: a real server, a real client, and `tools/list` on the post-initialize POST.
import { createServer as createNetServer } from 'node:net'

import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { describe, expect, it } from 'vitest'

import { ProvidentMcpServer } from '../../../src/main/mcp-server'
import { SecurityGate } from '../../../src/main/security'

const gateWith = (enabled: string[]): SecurityGate => new SecurityGate({ token: null, enabled })

/** One standing activation whose single tool is the dynamic name the rows ask about. */
const port = {
  activations: () => [{ name: 'probe', version: '1.0.0', tools: ['module:probe.echo'], listeners: [] }],
  invoke: () => ({}),
}

const serverFor = (enabled: string[]): ProvidentMcpServer =>
  new ProvidentMcpServer({
    backend: { invoke: async () => ({}) } as never,
    transport: 'http',
    gate: gateWith(enabled),
    modulePort: port as never,
  })

describe('mcp-surface · the per-POST builder carries the dynamic module tools (`D-10b`)', () => {
  it('the builder’s registration set names the dynamic tool when the gate admits `module` and `code`', () => {
    const server = serverFor(['read', 'dispatch', 'module', 'code'])
    server.ensureServerRegistered()
    expect(server.capturedToolNames().filter((name) => name.startsWith('module:'))).toEqual(['module:probe.echo'])
  })

  it('and the set is the GATE’s: with `module` off the dynamic name is absent, never present-and-refusing', () => {
    const server = serverFor(['read', 'dispatch', 'code'])
    server.ensureServerRegistered()
    expect(server.capturedToolNames().filter((name) => name.startsWith('module:'))).toEqual([])
  })
  it('a LIVE HTTP client sees the dynamic tool on the post-initialize `tools/list`, and can call it (`UR-03b`)', async () => {
    const boundPort = await new Promise<number>((resolve, reject) => {
      const probe = createNetServer()
      probe.once('error', reject)
      probe.listen(0, '127.0.0.1', () => {
        const address = probe.address()
        const held = typeof address === 'object' && address !== null ? address.port : 0
        probe.close(() => resolve(held))
      })
    })
    const server = new ProvidentMcpServer({
      backend: { invoke: async () => ({}) } as never,
      transport: 'http',
      port: boundPort,
      gate: gateWith(['read', 'dispatch', 'module', 'code']),
      modulePort: port as never,
    })
    await server.start()
    const client = new Client({ name: 'dynamic-http-live', version: '0.0.0' })
    try {
      await client.connect(new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${boundPort}/mcp`)))
      const listed = (await client.listTools()).tools.map((tool) => tool.name)
      expect(listed, 'the dynamic module tool is listed after the initialize POST, not only on the discarded first one').toContain('module:probe.echo')
      const answer = await client.callTool({ name: 'module:probe.echo', arguments: {} })
      expect((answer as { isError?: unknown }).isError, 'and the call reaches the port').toBeUndefined()
    } finally {
      await client.close()
      await server.close()
    }
  })

})
