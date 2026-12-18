// tests/integration/mcp-surface/authority.test.ts — **THE CONNECTION'S TOOL AUTHORITY** (`D-579`/A5): the stdio operator is
// admin, HTTP is token-or-guest, and a module's own tool gate is read from its whole declaration. The pure gate is driven
// directly; the registration path calls the same function.
import { describe, expect, it } from 'vitest'

import { roleAllowsTool, scopeAllowsTool } from '../../../src/main/mcp-server.js'
import type { ModuleStore } from '../../../src/main/mcp-server.js'
import { groupForTool } from '../../../src/main/security.js'
import type { ModuleCapabilities } from '../../../src/shared/types.js'

const ADMIN = ['guest', 'user', 'admin'] as const
const GUEST = ['guest'] as const
const USER = ['guest', 'user'] as const

const store = (capabilities: ModuleCapabilities): ModuleStore => ({
  get: () => ({ name: 'notes', version: '1.0.0', source: '', hash: '', capabilities }),
  list: () => [],
  status: () => ({ corrupt: false, quarantined: [], loaded: [] }),
  put: (record) => ({ ...record, source: record.source ?? '', hash: record.hash ?? '' }),
  remove: () => false,
  setDisabled: () => {},
})
const door = () => null

describe('mcp authority — the connection role gate', () => {
  it('MA-1 — install/update and the data/broker tools are admin or authenticated; a guest gets the public tools only', () => {
    expect(roleAllowsTool('module.install', GUEST, null, door, null)).toBe(false)
    expect(roleAllowsTool('module.install', ADMIN, null, door, null)).toBe(true)
    expect(roleAllowsTool('provident.data.read', GUEST, null, door, null)).toBe(false)
    expect(roleAllowsTool('provident.data.read', USER, null, door, null)).toBe(true)
    expect(roleAllowsTool('provident.broker.journal', GUEST, null, door, null)).toBe(false)
    expect(roleAllowsTool('provident.get_rendered_html', GUEST, null, door, null), 'the read tools are the guest public arm').toBe(true)
    expect(roleAllowsTool('provident.get_rendered_html', USER, null, door, null)).toBe(true)
  })

  it('MA-2 — a module tool reads its own gate; a public tool passes, a user-tool does not pass a guest', () => {
    const capabilities: ModuleCapabilities = {
      tools: ['read', 'secret'],
      auth: { gates: { tools: { secret: ['user'] } } },
    }
    expect(roleAllowsTool('module:notes.read', GUEST, store(capabilities), door, null)).toBe(true)
    expect(roleAllowsTool('module:notes.secret', GUEST, store(capabilities), door, null)).toBe(false)
    expect(roleAllowsTool('module:notes.secret', USER, store(capabilities), door, null)).toBe(true)
    expect(roleAllowsTool('module:notes.secret', ADMIN, store(capabilities), door, null)).toBe(true)
    expect(roleAllowsTool('module:notes.secret', GUEST, null, door, () => capabilities)).toBe(false)
  })

  it('MA-3 — a token scope is a group subset: read+dispatch admit the read/dispatch tools and refuse code and module', () => {
    const scope = new Set(['read', 'dispatch'])
    expect(scopeAllowsTool('provident.get_rendered_html', scope, groupForTool), 'read is in scope').toBe(true)
    expect(scopeAllowsTool('provident.dispatch', scope, groupForTool), 'dispatch is in scope').toBe(true)
    expect(scopeAllowsTool('provident.data.write', scope, groupForTool), 'data is outside').toBe(false)
    expect(scopeAllowsTool('provident.code.create', scope, groupForTool), 'code is outside').toBe(false)
    expect(scopeAllowsTool('module:notes.read', scope, groupForTool), 'a module tool is the module group, outside').toBe(false)
    expect(scopeAllowsTool('provident.dispatch', null, groupForTool), 'an unscoped token keeps the app group set').toBe(true)
    expect(scopeAllowsTool('provident.dispatch', new Set(), groupForTool), 'an empty scope admits nothing').toBe(false)
    expect(scopeAllowsTool('not-a-tool', new Set(['read']), groupForTool), 'an unresolved group fails closed').toBe(false)
  })
})
