// tests/unit/preflight.test.ts — **FR-20 P2: THE DEPLOYMENT'S STATIC AND LIVE GATES** (`D-539`).
//
// The static half must resolve bare specifiers FROM THE DEPLOYMENT's own location (that is the RCA's whole lesson: the
// missing package resolved from the foundation's install), and the live half must fail on a load error or an early exit,
// never skip. The boot fixtures use `node -e` so the rows run without Electron; the real boot is the `preflight` bin.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

// @ts-expect-error — a plain .mjs tool, outside the TS graph; the row exercises it as a consumer would.
import { bareSpecifiersOf, isDeploymentSpecifier, preflightBoot, preflightStatic } from '../../scripts/preflight.mjs'

const temps: string[] = []
const temp = (): string => {
  const dir = mkdtempSync(join(tmpdir(), 'provident-preflight-'))
  temps.push(dir)
  return dir
}
afterEach(() => {
  for (const dir of temps.splice(0)) rmSync(dir, { recursive: true, force: true })
})

describe('preflight — the deployment gates (FR-20 P2)', () => {
  it('PF-1 — every import/require form is read, and only deployment specifiers are checked', () => {
    const source = [
      "import { a } from 'provident-ssr'",
      "import './relative.js'",
      "import fs from 'node:fs'",
      "export { b } from '@scope/pkg/sub'",
      "const c = await import('dyn-pkg')",
      "const d = require('cjs-pkg')",
      "import 'side-effect-pkg'",
    ].join('\n')
    expect(bareSpecifiersOf(source)).toEqual([
      './relative.js',
      '@scope/pkg/sub',
      'cjs-pkg',
      'dyn-pkg',
      'node:fs',
      'provident-ssr',
      'side-effect-pkg',
    ])
    expect(isDeploymentSpecifier('./relative.js')).toBe(false)
    expect(isDeploymentSpecifier('/abs.js')).toBe(false)
    expect(isDeploymentSpecifier('node:fs')).toBe(false)
    expect(isDeploymentSpecifier('fs')).toBe(false)
    expect(isDeploymentSpecifier('electron')).toBe(false)
    expect(isDeploymentSpecifier('esbuild')).toBe(false)
    expect(isDeploymentSpecifier('provident-ssr')).toBe(true)
  })

  it('PF-2 — the static gate resolves from the DEPLOYMENT, names an unresolved package, and skips electron/esbuild', () => {
    const root = temp()
    const deployment = join(root, 'runtime')
    mkdirSync(join(deployment, 'main'), { recursive: true })
    mkdirSync(join(root, 'node_modules', 'fixture-pkg'), { recursive: true })
    writeFileSync(join(root, 'node_modules', 'fixture-pkg', 'package.json'), JSON.stringify({ name: 'fixture-pkg', main: 'index.js' }))
    writeFileSync(join(root, 'node_modules', 'fixture-pkg', 'index.js'), 'module.exports = 1\n')
    writeFileSync(
      join(deployment, 'main', 'main.mjs'),
      ["import 'fixture-pkg'", "import 'missing-pkg'", "import 'electron'", "import 'esbuild'", "import './local.js'"].join('\n'),
    )
    const reading = preflightStatic({ root, deployment })
    expect(reading.files).toBe(1)
    expect(reading.unresolved).toEqual([{ file: join(deployment, 'main', 'main.mjs'), specifier: 'missing-pkg' }])
    expect(reading.skipped.sort()).toEqual(['electron', 'esbuild'])
  })

  it('PF-3 — the live half passes on the readiness line and fails on an early exit, a load error and a timeout', async () => {
    const ready = await preflightBoot({
      command: process.execPath,
      args: ['-e', "console.error('[provident-census] root=/x dir=/x/modules descriptor=dist/modules modules=0 digest=abc')"],
      timeoutMs: 3000,
    })
    expect(ready.ok, ready.detail).toBe(true)
    expect(ready.reason).toBe('ready')

    const early = await preflightBoot({ command: process.execPath, args: ['-e', 'process.exit(2)'], timeoutMs: 3000 })
    expect(early.ok).toBe(false)
    expect(early.reason).toBe('early-exit')

    const loadError = await preflightBoot({
      command: process.execPath,
      args: ['-e', "console.error('Error [ERR_MODULE_NOT_FOUND]: Cannot find package')"],
      timeoutMs: 3000,
    })
    expect(loadError.ok).toBe(false)
    expect(loadError.reason).toBe('load-error')

    const timeout = await preflightBoot({ command: process.execPath, args: ['-e', 'setTimeout(() => {}, 4000)'], timeoutMs: 250 })
    expect(timeout.ok).toBe(false)
    expect(timeout.reason).toBe('timeout')
  })
})
