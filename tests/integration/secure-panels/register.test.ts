// tests/integration/secure-panels/register.test.ts — **THE READ-ONLY REGISTER** (`D-430`, `D-437`): the debug pane's
// foundation-authored list of the profile's paths and one address's reading. UNMARKED and GATING (`D-40`).
//
// WHAT IS DRIVEN: the REAL `SecurePanels` over the real DOM shim, its authored register nodes, and its two reads' source.
// The data SURFACE is already `data.*`'s battery; this row is the view's, and it claims no write.
import { readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

import { installShim, mountEl } from '../../../src/shared/dom-shim.js'
import { SecurePanels } from '../../../src/renderer/secure-panels.js'
import { paneRegistry } from './foundation-registry.js'

interface AuthoredNode {
  readonly content?: unknown
  readonly props?: { readonly id?: string }
  readonly css?: { readonly id?: string }
}

const nodesOf = (panels: SecurePanels): AuthoredNode[] =>
  (panels as unknown as { supervisor: { allNodes(): AuthoredNode[] } }).supervisor.allNodes()
const idsOf = (panels: SecurePanels): string[] =>
  nodesOf(panels).map((node) => (typeof node.css?.id === 'string' ? node.css.id : node.props?.id)).filter((id): id is string => typeof id === 'string')
const contentOf = (panels: SecurePanels, id: string): string => {
  const node = nodesOf(panels).find((candidate) => candidate.props?.id === id || candidate.css?.id === id)
  return typeof node?.content === 'string' ? node.content : ''
}

const panelsAtBoot = (): SecurePanels => {
  installShim()
  return new SecurePanels(mountEl() as never, { registry: paneRegistry() })
}

describe('secure-panels · the read-only register (`D-430`)', () => {
  it('RG-1 · THE REGISTER\'S NODES STAND — a list, a path input, a Read and a Refresh, and a value panel', () => {
    const ids = idsOf(panelsAtBoot())
    for (const id of ['data-register', 'data-register-list', 'data-register-path', 'data-register-read', 'data-register-refresh', 'data-register-value']) {
      expect(ids, `the register authors '${id}'`).toContain(id)
    }
  })

  it('RG-2 · THE LIST IS `data.list`\'S READING, one JSON path per line; a refusal is a word and never a fabricated list', () => {
    const panels = panelsAtBoot()
    panels.refreshRegister({ status: 'read', prefix: null, paths: [['tabs'], ['theme']], count: 2 })
    expect(contentOf(panels, 'data-register-list'), 'the paths, one JSON array per line').toBe('["tabs"]\n["theme"]')
    panels.refreshRegister({ status: 'read', prefix: null, paths: [], count: 0 })
    expect(contentOf(panels, 'data-register-list'), 'an empty profile names its emptiness').toBe('(the profile holds no row)')
    panels.refreshRegister({ status: 'refused', reason: 'no-store-host', message: 'no store' })
    expect(contentOf(panels, 'data-register-list'), 'a refusal is the reason and not a list').toBe('(refused: the register did not answer)')
  })

  it('RG-3 · THE VIEW ONLY READS — the two handler bodies call `data.list`/`data.read` and no write, delete or undo exists in them', () => {
    const source = readFileSync(new URL('../../../src/renderer/secure-panels.ts', import.meta.url), 'utf8')
    const refresh = /const REGISTER_REFRESH_BODY = `function[\s\S]*?`\n/.exec(source)?.[0] ?? ''
    const read = /const REGISTER_READ_BODY = `function[\s\S]*?`\n/.exec(source)?.[0] ?? ''
    expect(refresh, 'the refresh body exists').toContain('d.list(')
    expect(read, 'the read body exists').toContain('d.read(')
    for (const forbidden of ['d.write(', 'd.delete(', 'd.rollback(']) {
      expect(`${refresh}${read}`, `the register never calls ${forbidden}`).not.toContain(forbidden)
    }
  })
})
