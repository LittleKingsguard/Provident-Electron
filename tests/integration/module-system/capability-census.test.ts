// tests/integration/module-system/capability-census.test.ts — **THE INSTALLED ARM'S CENSUS ROW CARRIES THE FULL
// DECLARATION SET** (`UR-07a`, `D-443`): the seeded artifact keeps the whole manifest, and the installed row used to lose
// `storage`, `families`, `styles`, `settings`, `dialogues` and `zones` from `module.list` and the renderer's roster.
// UNMARKED and GATING (`D-40`).
//
// WHAT IS DRIVEN: the REAL `handleModuleTool` over the REAL crossing store; the row it persists is read back member by
// member. No boot, no Electron, no network.
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, describe, expect, it } from 'vitest'

import { handleModuleTool } from '../../../src/main/mcp-server'
import { createModuleRegistry } from '../../module-registry-fixture.js'

const dirs: string[] = []
const storeFor = () => {
  const dir = mkdtempSync(join(tmpdir(), 'provident-capability-census-'))
  dirs.push(dir)
  return createModuleRegistry(dir)
}
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true })
})

const manifest = {
  name: 'census-module',
  version: '1.0.0',
  entry: 'function (ctx) { ctx.tool("ping", function () { return 1 }) }',
  client: 'function (ctx) { void ctx }',
  capabilities: {
    tools: ['ping'],
    storage: [{ name: 'data' }],
    families: [{ root: 'docs', record: { items: [] }, durable: true }],
    styles: [{ id: 'sheet', text: '.x { color: red }' }],
    settings: [{ id: 'prefs', label: 'Preferences' }],
    dialogues: [{ name: 'pick', kind: 'file' }],
    zones: [{ zoneId: 'census-zone', size: 120, axis: 'vertical' }],
  },
}

describe('module-system · the installed row carries the full declaration set (`UR-07a`)', () => {
  it('C-1 · EVERY DECLARED MEMBER IS IN THE CENSUS ROW, exactly as the manifest states it', () => {
    const store = storeFor()
    const answer = handleModuleTool(store, 'module.install', { name: manifest.name, version: manifest.version, source: JSON.stringify(manifest) }) as { status?: string }
    expect(answer.status, 'the module installs').toBe('installed')
    const capabilities = store.get(manifest.name)?.capabilities
    expect(capabilities?.storage, 'storage survives the installed route').toEqual(manifest.capabilities.storage)
    expect(capabilities?.families, 'families survive, with record and durable').toEqual([{ root: 'docs', record: { items: [] }, durable: true }])
    expect(capabilities?.styles, 'styles survive').toEqual(manifest.capabilities.styles)
    expect(capabilities?.settings, 'settings survive').toEqual(manifest.capabilities.settings)
    expect(capabilities?.dialogues, 'dialogues survive').toEqual(manifest.capabilities.dialogues)
    expect(capabilities?.zones, 'zones survive, with id, size and axis').toEqual(manifest.capabilities.zones)
  })
})
