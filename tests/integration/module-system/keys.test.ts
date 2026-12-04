// tests/integration/module-system/keys.test.ts — **THE KEYBOARD'S DECLARATION AND GRAMMAR** (`D-432`): a module's
// `capabilities.keys[]` is canonicalized, reserved chords are refused, the tool must be its own, and the renderer's
// pre-default set is the foundation's four plus the loaded rows' own keys. UNMARKED and GATING (`D-40`).
//
// WHAT IS DRIVEN: the REAL `handleModuleTool` parser over the REAL crossing store, and the pure `key-door` helpers. The
// key **act** in main is the menus switch and the executor's own door; the live press is an Electron leg's, not this file's.
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, describe, expect, it } from 'vitest'

import { handleModuleTool } from '../../../src/main/mcp-server'
import { FOUNDATION_KEYS, foundationRoleFor, isBarePrintable, liveChordsOf, normalizeChord, RESERVED_CHORDS } from '../../../src/shared/key-door.js'
import { createModuleRegistry } from '../../module-registry-fixture.js'

const dirs: string[] = []
const storeFor = () => {
  const dir = mkdtempSync(join(tmpdir(), 'provident-keys-'))
  dirs.push(dir)
  return createModuleRegistry(dir)
}
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true })
})

const sourceWith = (keys: unknown, tools: readonly string[] = ['doThing']) => JSON.stringify({
  name: 'key-fixture',
  version: '1.0.0',
  capabilities: { tools, keys },
})

describe('module-system · the keyboard declaration (`D-432`)', () => {
  it('K-1 · A DECLARED KEY SURVIVES CANONICALIZED, AND EVERY BAD ONE IS DROPPED AND NAMED — the module still installs', () => {
    const store = storeFor()
    const answer = handleModuleTool(store, 'module.install', {
      name: 'key-fixture',
      version: '1.0.0',
      source: sourceWith([
        { key: 'ctrl+shift+k', tool: 'doThing' },
        { key: 'Ctrl+Shift+K', tool: 'doThing' },
        { key: 'K', tool: 'doThing' },
        { key: 'Ctrl+0', tool: 'doThing' },
        { key: 'Ctrl+J', tool: 'notDeclared' },
        { key: 'Hyper+J', tool: 'doThing' },
      ]),
    }) as { status?: string }
    expect(answer.status, 'a bad key never refuses the module').toBe('installed')
    expect(store.get('key-fixture')?.capabilities?.keys, 'one canonical key stands; the duplicate, the bare key, the reserved chord, the undeclared tool and the bad modifier are dropped').toEqual([
      { key: 'Ctrl+Shift+K', tool: 'doThing' },
    ])
  })

  it('K-2 · THE GRAMMAR IS ONE SPELLING — modifiers normalize in one order, `Ctrl++` is `Ctrl+=`, and a bare printable key is not a module key', () => {
    expect(normalizeChord('ctrl+shift+k')).toBe('Ctrl+Shift+K')
    expect(normalizeChord('Shift+Ctrl+K')).toBe('Ctrl+Shift+K')
    expect(normalizeChord('Ctrl++')).toBe('Ctrl+=')
    expect(normalizeChord('F11')).toBe('F11')
    expect(normalizeChord('Hyper+K')).toBeNull()
    expect(normalizeChord('K'), 'the normalizer keeps a bare key as a chord…').toBe('K')
    expect(isBarePrintable('K'), '…and the module rule refuses it').toBe(true)
    expect(isBarePrintable('F5'), 'a bare function key is lawful').toBe(false)
    expect(isBarePrintable('Ctrl+K')).toBe(false)
  })

  it('K-3 · THE FOUNDATION SET AND THE RESERVED SET — the four roles map, and no module may bind one of them or a shell/content chord', () => {
    expect(FOUNDATION_KEYS.map((entry) => `${entry.chord}:${entry.role}`)).toEqual([
      'Ctrl+0:resetzoom', 'Ctrl+=:zoomin', 'Ctrl+-:zoomout', 'F11:togglefullscreen',
    ])
    for (const entry of FOUNDATION_KEYS) expect(RESERVED_CHORDS.has(entry.chord), `${entry.chord} is reserved`).toBe(true)
    expect(foundationRoleFor('F11')).toBe('togglefullscreen')
    expect(foundationRoleFor('Ctrl+Shift+K'), 'a module chord is not a foundation role').toBeNull()
    for (const chord of ['Ctrl+Q', 'Ctrl+W', 'Ctrl+R', 'Ctrl+Shift+I', 'Ctrl+Z', 'Alt+F4']) {
      expect(RESERVED_CHORDS.has(chord), `${chord} is reserved`).toBe(true)
    }
  })

  it('K-4 · THE RENDERER\'S PRE-DEFAULT SET IS THE FOUNDATION FOUR PLUS THE LOADED ROWS\' OWN KEYS', () => {
    const chords = liveChordsOf([
      { capabilities: { keys: [{ key: 'Ctrl+Shift+K' }, { key: 'Ctrl+Alt+P' }] } },
      { capabilities: {} },
    ])
    expect([...chords].sort()).toEqual(['Ctrl+0', 'Ctrl+=', 'Ctrl+-', 'Ctrl+Alt+P', 'Ctrl+Shift+K', 'F11'].sort())
  })
})
