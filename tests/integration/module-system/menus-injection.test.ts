// tests/integration/module-system/menus-injection.test.ts — **THE MENUS PANE'S DEPENDENCY GATE** (`UR-04`'s replacement,
// `D-449`): the pane authors four slot ids, a module that requires `menus` may contribute its own items under one, and a
// contribution from a module without the dependency — or naming another module's / an undeclared tool — is REFUSED by
// name and recorded nowhere. UNMARKED and GATING (`D-40`).
import { describe, expect, it } from 'vitest'

import { registrationFrame } from '../../../src/main/modules/handles.js'
import { CapabilityRouter } from '../../../src/renderer/extensions.js'
import { MENUS_SLOT, MENUS_SLOT_IDS } from '../../../src/shared/types.js'
import type { ModuleManifest } from '../../../src/shared/types.js'
import menus from '../../../src/modules/menus/index.js'

const item = (role: string): Record<string, unknown> => ({
  type: 'div',
  css: { classes: ['menu-item'] },
  props: { role },
  content: 'Import…',
})

const manifestWith = (requires: ModuleManifest['requires'], tools: string[]): ModuleManifest => ({
  name: 'docs',
  version: '1.0.0',
  ...(requires === undefined ? {} : { requires }),
  capabilities: { tools },
  client: 'function (ctx) { void ctx }',
})

const logs: string[] = []
const router = (): CapabilityRouter => new CapabilityRouter({ log: (line) => { logs.push(line) } })

describe('module-system · the menus pane dependency gate (`UR-04` replacement)', () => {
  it('MI-1 · THE FRAME CARRIES THE GATE’S TWO FACTS: the module’s own tools and its `requires`', () => {
    const frame = registrationFrame(manifestWith({ modules: [{ name: 'menus', versionRange: '>=1.0.0' }] }, ['import']))
    expect(frame === null, 'a client half delivers the frame').toBe(false)
    expect(frame?.tools).toEqual(['import'])
    expect(frame?.requires).toEqual({ modules: [{ name: 'menus', versionRange: '>=1.0.0' }] })
  })

  it('MI-2 · A DEPENDENT MODULE’S ITEM IS ADMITTED UNDER A SLOT, and the four slots are the menus module’s own', () => {
    logs.length = 0
    const subject = router()
    const frame = registrationFrame(manifestWith({ modules: [{ name: 'menus', versionRange: '>=1.0.0' }] }, ['import']))
    subject.registerModule('docs', (ctx) => {
      ctx.graph({ parent: MENUS_SLOT.file, nodes: [item('module:docs.import')] })
    }, frame ?? undefined)
    expect(subject.contributions().map((record) => record.contribution.parent), 'the contribution lands under `menu-file`').toEqual([MENUS_SLOT.file])
    expect(logs.filter((line) => line.startsWith('menus-contribution-refused')), 'and no refusal was logged').toEqual([])
    expect(MENUS_SLOT_IDS, 'the pane declares the four slots by name').toEqual(['menu-file', 'menu-edit', 'menu-view', 'menu-window'])
  })

  it('MI-3 · WITHOUT `requires.modules: menus` THE CONTRIBUTION IS REFUSED BY NAME AND RECORDED NOWHERE', () => {
    logs.length = 0
    const subject = router()
    const frame = registrationFrame(manifestWith(undefined, ['import']))
    subject.registerModule('docs', (ctx) => {
      ctx.graph({ parent: MENUS_SLOT.file, nodes: [item('module:docs.import')] })
    }, frame ?? undefined)
    expect(subject.contributions(), 'the rogue contribution is not recorded').toEqual([])
    expect(logs.some((line) => line.includes('menus-contribution-refused') && line.includes('without requiring menus')), 'and the refusal is named').toBe(true)
  })

  it('MI-4 · A DEPENDENT MODULE MAY NAME ONLY ITS OWN DECLARED TOOL', () => {
    logs.length = 0
    const subject = router()
    const frame = registrationFrame(manifestWith({ modules: [{ name: 'menus', versionRange: '>=1.0.0' }] }, ['import']))
    subject.registerModule('docs', (ctx) => {
      ctx.graph({ parent: MENUS_SLOT.file, nodes: [item('module:other.import')] })
      ctx.graph({ parent: MENUS_SLOT.edit, nodes: [item('module:docs.export')] })
    }, frame ?? undefined)
    expect(subject.contributions(), 'both a foreign tool and an undeclared one are refused').toEqual([])
    expect(logs.filter((line) => line.includes("is not docs's own tool")).length, 'the foreign owner is named').toBe(1)
    expect(logs.filter((line) => line.includes('is not declared by docs')).length, 'the undeclared tool is named').toBe(1)
  })

  it('MI-5 · THE MENUS MODULE AUTHORS ALL FOUR SLOT IDS, so a dependent has a parent to contribute under', () => {
    const subject = router()
    subject.registerModule('menus', menus.client)
    const ids: string[] = []
    const walk = (nodes: readonly unknown[]): void => {
      for (const node of nodes) {
        if (node === null || typeof node !== 'object') continue
        const held = node as { readonly props?: { readonly id?: unknown }; readonly children?: readonly unknown[] }
        if (typeof held.props?.id === 'string') ids.push(held.props.id)
        if (Array.isArray(held.children)) walk(held.children)
      }
    }
    for (const record of subject.contributions()) walk(record.contribution.nodes)
    expect(ids, 'the body contribution carries the four menu nodes and their slot ids').toEqual(expect.arrayContaining([...MENUS_SLOT_IDS]))
  })
})
