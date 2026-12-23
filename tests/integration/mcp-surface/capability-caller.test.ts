// tests/integration/mcp-surface/capability-caller.test.ts — **THE MCP CONNECTION'S AUTHORITY REACHES THE DOOR**
// (FR-FOUNDATION-01, 0.5.0; D-26): the invocation caller is the connection's authority (an opaque principal, the builtin
// role set, `kind`, the trusted origin and a fresh correlation), and the executor mints the handle from it. A transport
// that supplies none stays a no-handle call; this row pins the pass-through and nothing else.

import { describe, expect, it } from 'vitest'

import { invokeModuleTool } from '../../../src/main/mcp-server.js'
import { SecurityGate } from '../../../src/main/security.js'
import type { InvocationCaller } from '../../../src/shared/module-contract.js'

const gate = (): SecurityGate => new SecurityGate({ token: null, enabled: ['module', 'code'] } as never)

describe('mcp-surface · the invocation caller (FR-FOUNDATION-01)', () => {
  it('CC-1 — the caller travels to the door by identity; an absent caller stays the no-handle arm', () => {
    const seen: (InvocationCaller | undefined)[] = []
    const door = {
      install: () => [],
      activations: () => [],
      invoke: (toolName: string, args: unknown, caller?: InvocationCaller) => {
        seen.push(caller)
        return { toolName, args, caller }
      },
    } as never
    const caller: InvocationCaller = {
      principalId: 'agent-token-1',
      roles: ['guest', 'user'],
      kind: 'agent',
      transport: 'http',
      correlationId: 'corr-1',
    }
    expect(invokeModuleTool(door, gate(), 'module:alpha.one', { probe: 1 }, caller)).toMatchObject({ caller })
    expect(seen[0]).toEqual(caller)
    expect(invokeModuleTool(door, gate(), 'module:alpha.one', {})).toMatchObject({ caller: undefined })
    expect(seen[1]).toBeUndefined()
  })
})
