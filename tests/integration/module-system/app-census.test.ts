// tests/integration/module-system/app-census.test.ts — **THE APP-OWNED DEPLOYMENT DESCRIPTOR** (`UR-06`, `D-448`):
// `app.modules.json` names `modulesDir`, `disable` and `update`, the seed applies them over the SHIPPED set, and the
// fresh-profile and operator-row rules are measured rather than implied. UNMARKED and GATING (`D-40`).
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

import { afterEach, describe, expect, it } from 'vitest'

import { appCensusFrom, seedModuleCensus, type SeedStore } from '../../../src/main/modules/seed.js'

const dirs: string[] = []
const scratch = (): string => {
  const dir = mkdtempSync(join(tmpdir(), 'provident-app-census-'))
  dirs.push(dir)
  return dir
}
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true })
})

interface Row { readonly name: string; readonly version: string; readonly source: string; readonly disabled?: boolean }
const storeWith = (held: readonly Row[] = []): SeedStore & { readonly disabled: string[]; readonly written: Map<string, string> } => {
  const rows = new Map(held.map((row) => [row.name, { ...row }]))
  const written = new Map<string, string>()
  const disabled: string[] = []
  return {
    disabled,
    written,
    get: (name) => rows.get(name),
    put: (record) => {
      written.set(record.name, record.version)
      rows.set(record.name, { name: record.name, version: record.version, source: record.source })
      return record
    },
    setDisabled: (name, value) => {
      const row = rows.get(name)
      if (row === undefined) return
      rows.set(name, { ...row, disabled: value })
      disabled.push(name)
    },
  }
}
const artifact = (name: string, version = '1.0.0', marker = 'a'): { name: string; source: string } => ({
  name,
  source: JSON.stringify({ name, version, marker, capabilities: {} }),
})

describe('module-system · the app census descriptor (`UR-06`)', () => {
  it('AC-1 · ABSENT IS TODAY: the default directory, `never`, no disabled names', () => {
    const root = scratch()
    const read = appCensusFrom(root)
    expect(read.refusals).toEqual([])
    expect(read.descriptor).toEqual({ schema: 'app-modules/1', modulesDir: 'dist/modules', disable: [], update: 'never' })
    expect(read.directory).toBe(resolve(root, 'dist/modules'))
  })

  it('AC-2 · THE DESCRIPTOR IS READ, AND A PATH OUTSIDE THE ROOT IS REFUSED BY NAME', () => {
    const root = scratch()
    writeFileSync(join(root, 'app.modules.json'), JSON.stringify({
      schema: 'app-modules/1',
      modulesDir: './modules',
      disable: ['demo'],
      update: 'on-change',
    }))
    expect(appCensusFrom(root).descriptor).toEqual({ schema: 'app-modules/1', modulesDir: './modules', disable: ['demo'], update: 'on-change' })
    writeFileSync(join(root, 'app.modules.json'), JSON.stringify({ modulesDir: '../outside' }))
    const refused = appCensusFrom(root)
    expect(refused.refusals[0]?.reason, 'the refusal is named').toBe('app-modules-path-refused:../outside')
    expect(refused.directory, 'and the default directory stands').toBe(resolve(root, 'dist/modules'))
    writeFileSync(join(root, 'app.modules.json'), '{ not json')
    expect(appCensusFrom(root).refusals[0]?.reason).toBe('app-modules-malformed:unparsable')
  })

  it('AC-2b · A `modulesDir` THAT IS A FILE IS REFUSED BY THE SAME PATH RULE', () => {
    const root = scratch()
    writeFileSync(join(root, 'not-a-directory'), 'x')
    writeFileSync(join(root, 'app.modules.json'), JSON.stringify({ modulesDir: './not-a-directory' }))
    const read = appCensusFrom(root)
    expect(read.refusals[0]?.reason).toBe('app-modules-path-refused:./not-a-directory')
    expect(read.directory, 'and the default directory stands, so the boot reads a directory').toBe(resolve(root, 'dist/modules'))
  })

  it('AC-3 · DISABLE IS FRESH-PROFILE ONLY, AND IT NAMES THE SHIPPED ROWS IT MARKED', () => {
    const store = storeWith()
    const first = seedModuleCensus(store, [artifact('demo'), artifact('menus')], { disable: ['demo', 'menus'], fresh: true })
    expect(first.disabled).toEqual(['demo', 'menus'])
    expect(store.disabled).toEqual(['demo', 'menus'])
    expect(store.get('demo')).toMatchObject({ disabled: true })
    const again = storeWith([{ name: 'demo', version: '1.0.0', source: artifact('demo').source }])
    const second = seedModuleCensus(again, [artifact('demo')], { disable: ['demo'], fresh: false })
    expect(second.disabled, 'a later boot never re-disables the operator\'s row').toEqual([])
    expect(again.disabled).toEqual([])
  })

  it('AC-4 · `on-change` REPLACES AN EQUAL-VERSION SOURCE; `never` KEEPS TODAY\'S SKIP', () => {
    const held = [{ name: 'app', version: '1.0.0', source: artifact('app', '1.0.0', 'old').source }]
    const on = storeWith(held)
    const changed = seedModuleCensus(on, [artifact('app', '1.0.0', 'new')], { update: 'on-change' })
    expect(changed.updated).toEqual(['app'])
    const never = storeWith(held)
    const skipped = seedModuleCensus(never, [artifact('app', '1.0.0', 'new')], { update: 'never' })
    expect(skipped.skipped).toEqual(['app'])
    expect(never.written.size, 'the standing row is not touched').toBe(0)
  })

  it('AC-5 · AN OPERATOR-DISABLED ROW IS NEVER RE-SEEDED OVER, EVEN `on-change`', () => {
    const store = storeWith([{ name: 'app', version: '1.0.0', source: artifact('app', '1.0.0', 'old').source, disabled: true }])
    const answer = seedModuleCensus(store, [artifact('app', '1.0.0', 'new')], { update: 'on-change', fresh: true, disable: ['app'] })
    expect(answer.updated).toEqual([])
    expect(answer.skipped).toEqual(['app'])
    expect(store.written.size).toBe(0)
  })
})
