// tests/unit/mcp-surface/exposure-filter.test.ts — **THE PUBLISHED SET IS THE EXPOSED SET** (FR-PROVIDENT-ELECTRON-01, `D-643`):
// a hidden tool is never registered, so the SDK's own answer for it is the `unknown tool` an absent name gets. UNMARKED and
// GATING (`D-40`).
import { describe, expect, it } from 'vitest'

import { ProvidentMcpServer } from '../../../src/main/mcp-server.js'
import type { McpBackend } from '../../../src/main/mcp-server.js'

/** The smallest backend the server needs to compose a set: every route answers an empty object. */
const backend: McpBackend = {
  dispatch: async () => ({}),
} as unknown as McpBackend

describe('mcp-surface · exposure filters the published set (`D-643`)', () => {
  it('EF-1 · A HIDDEN TOOL IS ABSENT FROM THE SET — and every other tool is exactly where it was, so the filter narrows and never rewrites', () => {
    const all = new ProvidentMcpServer({ backend, transport: 'stdio' }).allowedToolNames()
    const filtered = new ProvidentMcpServer({ backend, transport: 'stdio', exposure: (name) => name !== 'provident.dispatch' }).allowedToolNames()
    expect(all, 'the unfiltered set is the 0.6.0 shape').toContain('provident.dispatch')
    expect(filtered, 'the hidden tool is absent from the set').not.toContain('provident.dispatch')
    expect(filtered, 'nothing else moved').toEqual(all.filter((name) => name !== 'provident.dispatch'))
    expect(filtered.length).toBe(all.length - 1)
  })

  it('EF-2 · THE PREDICATE IS ASKED AT EVERY SET BUILD, NOT ONCE — a group change re-composes the set through the same filter', () => {
    const server = new ProvidentMcpServer({ backend, transport: 'stdio', exposure: (name) => !name.startsWith('provident.data.') })
    const before = server.allowedToolNames()
    server.applyGatePatch({ groups: ['data', 'graph', 'code', 'module'] })
    const after = server.allowedToolNames()
    expect(after.some((name) => name.startsWith('provident.data.')), 'the widened set still hides the filtered family').toBe(false)
    expect(after.length).toBeGreaterThanOrEqual(before.length)
  })

  it('EF-3 · NOTHING HIDDEN IS ABSENT BY ACCIDENT — the filter sees exactly the names the set carries, no alias and no second spelling', () => {
    const seen: string[] = []
    const server = new ProvidentMcpServer({ backend, transport: 'stdio', exposure: (name) => { seen.push(name); return true } })
    const set = server.allowedToolNames()
    expect(new Set(seen).size, 'the predicate is asked about real names, never a composition').toBe(seen.length)
    for (const name of seen) expect(set, `'${name}' was asked about and stands`).toContain(name)
  })
})
