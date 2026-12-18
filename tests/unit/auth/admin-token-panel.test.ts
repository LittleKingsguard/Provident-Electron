// tests/unit/auth/admin-token-panel.test.ts — **THE ISSUED BEARER IS NOT PAINTED** (FR-24 `P4`, `0.2.1`). Authored after the
// `D-30` sweep: unmarked and gating. The panel is graph-isolated, not DOM-isolated, so a rendered token is readable by any
// handler body in the page — including one an agent holding `code` authored. The row is a source reading because the panel
// is deliberately unreachable from the app graph and from MCP; its own delivery path is the clipboard.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

const source = readFileSync(join(process.cwd(), 'src', 'renderer', 'auth-admin.ts'), 'utf8')

describe('auth admin · the issued token leaves by clipboard, never by the DOM', () => {
  it('P4 — no node is assigned the issued token, and the copy is a clipboard write', () => {
    expect(/textContent\s*=\s*[^;]*issued\.token/u.test(source), 'the value is never painted into a node').toBe(false)
    expect(source.includes('clipboard.writeText(token)'), 'the one delivery is a clipboard write').toBe(true)
    expect(source.includes('Token issued but NOT copied'), 'a failed copy tells the operator to revoke, never to read the page').toBe(true)
  })
})
