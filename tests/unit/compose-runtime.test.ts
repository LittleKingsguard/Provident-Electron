// tests/unit/compose-runtime.test.ts — **FR-20 P1: THE COMPOSED TREE AND THE CENSUS READING** (`D-538`).
//
// Two readings have to be one: the boot prints `[provident-census] … digest=…` from the main graph, and
// `scripts/compose-runtime.mjs` writes the same digest and module map into `runtime/assembly.json`. The script cannot
// import the bundled TS module, so this row pins the two copies to the same answer on the same artifacts. The depth
// row pins `appRootOf` for BOTH layouts: a wrong depth is the silent `dist/modules` fallback FR-20 named.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'

import { appRootOf, moduleCensusDigest, moduleCensusModules } from '../../src/shared/module-census.js'
// @ts-expect-error — a plain .mjs tool, outside the TS graph; the row exercises it as a consumer would.
import { composeRuntime, moduleDigest, moduleMap, treeDigest } from '../../scripts/compose-runtime.mjs'

const temps: string[] = []
const temp = (): string => {
  const dir = mkdtempSync(join(tmpdir(), 'provident-compose-'))
  temps.push(dir)
  return dir
}
afterEach(() => {
  for (const dir of temps.splice(0)) rmSync(dir, { recursive: true, force: true })
})

const artifact = (name: string, version: string): { name: string; source: string } => ({
  name,
  source: JSON.stringify({ name, version, capabilities: {} }),
})

describe('the composed runtime tree (FR-20 P1)', () => {
  it('CR-1 — the depth is the bundle\'s two-level root for BOTH layouts, and it is the package root', () => {
    const root = temp()
    for (const layout of ['dist/main/main.mjs', 'runtime/main/main.mjs']) {
      const url = pathToFileURL(join(root, layout)).href
      expect(appRootOf(url), `${layout} must resolve the SAME root`).toBe(root)
    }
  })

  it('CR-2 — the script and the main graph answer the SAME digest and module map for the same artifacts', () => {
    const artifacts = [artifact('menus', '1.0.0'), artifact('tiles', '1.0.0'), artifact('workspace', '1.0.0')]
    expect(moduleDigest(artifacts)).toBe(moduleCensusDigest(artifacts))
    expect(moduleMap(artifacts)).toEqual(moduleCensusModules(artifacts))
    // ORDER INDEPENDENCE: readdir order is not the contract.
    expect(moduleDigest([...artifacts].reverse())).toBe(moduleCensusDigest(artifacts))
  })

  it('CR-3 — composeRuntime copies dist verbatim, writes assembly.json, and its readings match the boot\'s functions', () => {
    const root = temp()
    mkdirSync(join(root, 'dist/modules'), { recursive: true })
    mkdirSync(join(root, 'dist/main'), { recursive: true })
    writeFileSync(join(root, 'dist/main/main.mjs'), 'export const boot = true\n', 'utf8')
    for (const [name, version] of [['menus', '1.1.0'], ['tiles', '1.0.0'], ['workspace', '1.0.0']]) {
      writeFileSync(join(root, 'dist/modules', `${name}.json`), artifact(name, version).source, 'utf8')
    }
    const reading = composeRuntime({ root, foundation: true })
    const assembled = JSON.parse(readFileSync(join(root, 'runtime/assembly.json'), 'utf8')) as {
      schema: string
      distDigest: string
      modulesDigest: string
      modules: Record<string, string>
    }
    expect(assembled.schema).toBe('assembly/1')
    expect(assembled.modulesDigest).toBe(reading.modulesDigest)
    expect(assembled.modules).toEqual(reading.modules)
    const copied = readFileSync(join(root, 'runtime/main/main.mjs'), 'utf8')
    expect(copied).toBe('export const boot = true\n')
    expect(reading.files).toBe(1 + 3 + 1) // main + three artifacts + assembly
    expect(reading.distDigest).toBe(treeDigest(join(root, 'dist')))
  })

  it('CR-4 — the foundation verdict REFUSES a demo artifact and a missing required module', () => {
    const root = temp()
    mkdirSync(join(root, 'dist/modules'), { recursive: true })
    for (const name of ['menus', 'tiles', 'workspace', 'demo']) {
      writeFileSync(join(root, 'dist/modules', `${name}.json`), artifact(name, '1.0.0').source, 'utf8')
    }
    expect(() => composeRuntime({ root, foundation: true }), 'the sample module is not foundation content').toThrow(/demo/)
    rmSync(join(root, 'dist/modules/demo.json'))
    rmSync(join(root, 'dist/modules/tiles.json'))
    expect(() => composeRuntime({ root, foundation: true }), 'a missing foundation member is named').toThrow(/tiles/)
    expect(() => composeRuntime({ root, foundation: false }), 'the normal build admits the set it copied').not.toThrow()
  })
})
