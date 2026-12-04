// tests/integration/mcp-surface/app-namespace.test.ts — **THE APP'S PUBLIC TOOL NAMESPACE** (`UR-03a`, `D-447`): one
// boot-owned `<namespace>.<leaf>` spelling per module tool, the internal `module:<name>.<tool>` unchanged, and a public
// call reaches the same handler over the real HTTP transport. UNMARKED and GATING (`D-40`).
import { createServer as createNetServer } from 'node:net'

import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { describe, expect, it } from 'vitest'

import { admitPublicTools } from '../../../src/main/modules/admission.js'
import { ProvidentMcpServer } from '../../../src/main/mcp-server'
import { SecurityGate } from '../../../src/main/security'
import { createAppNamespaceClaim } from '../../../src/shared/app-namespace.js'
import type { LoadedModule } from '../../../src/main/modules/loader.js'

const gateWith = (enabled: string[]): SecurityGate => new SecurityGate({ token: null, enabled })

const moduleWith = (publicTools: unknown): LoadedModule => ({
  manifest: {
    name: 'probe',
    version: '1.0.0',
    entry: 'function (ctx) { void ctx }',
    capabilities: { tools: ['echo'], publicTools } as never,
  },
  origin: 'source',
  text: 'function (ctx) { void ctx }',
})

describe('mcp-surface · the app public namespace (`UR-03a`)', () => {
  it('AN-1 · THE MAPPING IS THE MODULE’S OWN TOOL AND A LOWERCASE LEAF; no namespace refuses it by name', () => {
    expect(admitPublicTools(moduleWith([{ tool: 'echo', name: 'query' }]), null), 'no boot namespace is `app-namespace-unset`').toEqual({
      ok: false,
      reason: 'app-namespace-unset',
      subject: 'query',
    })
    expect(admitPublicTools(moduleWith([{ tool: 'echo', name: 'query' }]), 'rag'), 'a sound mapping is admitted').toEqual({ ok: true })
    expect(admitPublicTools(moduleWith([{ tool: 'other', name: 'query' }]), 'rag'), 'the tool must be declared by THIS module').toEqual({
      ok: false,
      reason: 'public-tool-malformed',
      subject: 'query:tool',
    })
    expect(admitPublicTools(moduleWith([{ tool: 'echo', name: 'provident.dispatch' }]), 'rag'), 'a foundation name is never claimable').toEqual({
      ok: false,
      reason: 'foundation-tool',
      subject: 'provident.dispatch',
    })
  })

  it('AN-2 · ONE NAMESPACE OWNER — a second different claim is refused and the first stands', () => {
    const claim = createAppNamespaceClaim()
    expect(claim.claim('rag')).toEqual({ ok: true, namespace: 'rag' })
    expect(claim.claim('rag'), 'the same value is idempotent').toEqual({ ok: true, namespace: 'rag' })
    expect(claim.claim('other'), 'a second owner is named and refused').toEqual({ ok: false, reason: 'app-namespace-claimed', subject: 'other' })
    expect(claim.claim(null), 'and the first namespace still stands').toEqual({ ok: true, namespace: 'rag' })
  })

  it('AN-6 · A REPOINTED ALIAS IS RE-REGISTERED AGAINST ITS NEW INTERNAL TOOL', () => {
    let target = 'module:probe.echo'
    const calls: string[] = []
    const port = {
      activations: () => [{
        name: 'probe',
        version: '1.0.0',
        tools: ['module:probe.echo', 'module:probe.other'],
        listeners: [],
        publicTools: [{ tool: target, name: 'rag.query' }],
      }],
      invoke: (name: string) => { calls.push(name); return {} },
    }
    const server = new ProvidentMcpServer({
      backend: { invoke: async () => ({}) } as never,
      transport: 'stdio',
      gate: gateWith(['module', 'code']),
      modulePort: port as never,
    })
    server.ensureServerRegistered()
    server.invokeTool('rag.query', {})
    target = 'module:probe.other'
    const answer = server.syncPublishedTools()
    expect(answer.withdrawn, 'the old alias handle is withdrawn by name').toContain('rag.query')
    server.invokeTool('rag.query', {})
    expect(calls, 'and the same public name now reaches the new internal tool').toEqual(['module:probe.echo', 'module:probe.other'])
  })

  it('AN-5 · A RE-GATE JUDGES THE ALIAS BY ITS INTERNAL TOOL, NOT BY A GROUP THE ALIAS DOES NOT HAVE', () => {
    const port = {
      activations: () => [{
        name: 'probe',
        version: '1.0.0',
        tools: ['module:probe.echo'],
        listeners: [],
        publicTools: [{ tool: 'module:probe.echo', name: 'rag.query' }],
      }],
      invoke: () => ({}),
    }
    const server = new ProvidentMcpServer({
      backend: { invoke: async () => ({}) } as never,
      transport: 'stdio',
      gate: gateWith(['module', 'code']),
      modulePort: port as never,
    })
    server.ensureServerRegistered()
    expect(server.registeredEnabled('rag.query'), 'the alias starts enabled with its internal tool').toBe(true)
    server.applyGatePatch({ disable: ['read'] })
    expect(server.registeredEnabled('module:probe.echo'), 'an unrelated group stays off and the internal tool stays on').toBe(true)
    expect(server.registeredEnabled('rag.query'), 'so the alias stays enabled with it').toBe(true)
    server.applyGatePatch({ disable: ['code'] })
    expect(server.registeredEnabled('module:probe.echo'), 'the code axis closes the internal tool').toBe(false)
    expect(server.registeredEnabled('rag.query'), 'and the alias closes with it').toBe(false)
  })

  it('AN-4 · A WITHDRAWN ACTIVATION ALSO WITHDRAWS ITS PUBLIC ALIAS FROM THE LIVE CAPTURE MAP', () => {
    let active = true
    const port = {
      activations: () => active ? [{
        name: 'probe',
        version: '1.0.0',
        tools: ['module:probe.echo'],
        listeners: [],
        publicTools: [{ tool: 'module:probe.echo', name: 'rag.query' }],
      }] : [],
      invoke: () => ({}),
    }
    const server = new ProvidentMcpServer({
      backend: { invoke: async () => ({}) } as never,
      transport: 'stdio',
      gate: gateWith(['module', 'code']),
      modulePort: port as never,
    })
    server.ensureServerRegistered()
    expect(server.capturedToolNames(), 'the alias is captured with the internal name').toContain('rag.query')
    active = false
    const answer = server.syncPublishedTools()
    expect(answer.withdrawn, 'the alias is named as withdrawn').toContain('rag.query')
    expect(server.capturedToolNames(), 'and it is gone from the server that answers').not.toContain('rag.query')
  })

  it('AN-3 · THE PUBLIC NAME IS LISTED AND ITS CALL REACHES THE SAME MODULE HANDLER OVER HTTP', async () => {
    const calls: string[] = []
    const port = {
      activations: () => [{
        name: 'probe',
        version: '1.0.0',
        tools: ['module:probe.echo'],
        listeners: [],
        publicTools: [{ tool: 'module:probe.echo', name: 'rag.query' }],
      }],
      invoke: (name: string) => { calls.push(name); return { answered: name } },
    }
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
    const client = new Client({ name: 'app-namespace-live', version: '0.0.0' })
    try {
      await client.connect(new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${boundPort}/mcp`)))
      const listed = (await client.listTools()).tools.map((tool) => tool.name)
      expect(listed, 'the public alias is listed beside the internal name').toContain('rag.query')
      expect(listed, 'and the internal identity is unchanged').toContain('module:probe.echo')
      const answer = await client.callTool({ name: 'rag.query', arguments: { question: 'x' } })
      expect((answer as { isError?: unknown }).isError, 'the public call reaches the door').toBeUndefined()
      expect(calls, 'and the door was handed the INTERNAL name, not the alias').toEqual(['module:probe.echo'])
    } finally {
      await client.close()
      await server.close()
    }
  })
})
