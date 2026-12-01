// tests/integration/mcp-surface/dynamic-http.test.ts — **`D-10b`'S ROW: THE PER-POST HTTP BUILDER CARRIES THE DYNAMIC
// MODULE TOOLS** (`D-351`). The foundation's HTTP transport is STATELESS — one fresh `McpServer` per POST — so a module
// tool is reachable over HTTP only if the builder that makes those servers registers it. `createServer()` is that one
// builder (the stdio server and every per-POST server come from it), and this row drives it through the test seam
// `ensureServerRegistered()` and reads the capture map it fills.
//
// THE FINDING IT SETTLES: the downstream replica reported that HTTP "drops dynamic module tools after the first POST"
// (`D-10`). At this head the builder's set comes from `allowedToolNames()`, which composes the port's `activations()` and
// the gate — so a dynamic tool IS registered, and the absence the replica saw is consistent with a client that listed
// before the install and never re-listed. **The row below is the witness; the defect is not reproduced.**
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
})
