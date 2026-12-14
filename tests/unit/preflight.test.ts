// tests/unit/preflight.test.ts — **FR-20 P2 / D-39: THE DEPLOYMENT'S STATIC AND LIVE GATES** (`D-539`, `D-543`).
//
// The static half resolves bare specifiers FROM THE DEPLOYMENT's own entry graph (the RCA's lesson: a missing package must
// not resolve from the foundation's install), does NOT descend into `node_modules` (`D-39`: a package's optional files are
// its own guarded paths, not the app's load graph), and checks the app's declared dependencies as the second net. The boot
// fixtures use `node -e` so the rows run without Electron; the real boot is the `preflight` bin.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

import {
  bareSpecifiersOf,
  esmSpecifiersOf,
  isDeploymentSpecifier,
  preflightBoot,
  preflightStatic,
  requireSpecifiersOf,
  // @ts-expect-error — the diagnostic lands on the specifier line of a multi-line import
} from '../../scripts/preflight.mjs'

const temps: string[] = []
const temp = (): string => {
  const dir = mkdtempSync(join(tmpdir(), 'provident-preflight-'))
  temps.push(dir)
  return dir
}
afterEach(() => {
  for (const dir of temps.splice(0)) rmSync(dir, { recursive: true, force: true })
})

const write = (path: string, text: string): void => {
  mkdirSync(join(path, '..'), { recursive: true })
  writeFileSync(path, text, 'utf8')
}

const fixturePackage = (root: string, name: string, where = join(root, 'node_modules')): void => {
  const dir = join(where, name)
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ name, main: 'index.js' }), 'utf8')
  writeFileSync(join(dir, 'index.js'), 'module.exports = 1\n', 'utf8')
}

describe('preflight — the deployment gates (FR-20 P2, D-39)', () => {
  it('PF-1 — the reader separates ESM edges from a CJS require, and only deployment specifiers are checked', () => {
    const source = [
      "import { a } from 'provident-ssr'",
      "import './relative.js'",
      "import fs from 'node:fs'",
      "export { b } from '@scope/pkg/sub'",
      "const c = await import('dyn-pkg')",
      "const d = require('cjs-pkg')",
      "import 'side-effect-pkg'",
    ].join('\n')
    expect(esmSpecifiersOf(source)).toEqual(['./relative.js', '@scope/pkg/sub', 'dyn-pkg', 'node:fs', 'provident-ssr', 'side-effect-pkg'])
    expect(requireSpecifiersOf(source)).toEqual(['cjs-pkg'])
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
    expect(isDeploymentSpecifier('node:fs')).toBe(false)
    expect(isDeploymentSpecifier('electron')).toBe(false)
    expect(isDeploymentSpecifier('esbuild')).toBe(false)
    expect(isDeploymentSpecifier('provident-ssr')).toBe(true)
  })

  it('PF-2 — the scan is the ENTRY GRAPH, not the directory: an unreachable file is not scanned, node_modules is not descended', () => {
    const root = temp()
    const deployment = join(root, 'runtime')
    fixturePackage(root, 'fixture-pkg')
    write(join(deployment, 'main', 'main.mjs'), ["import 'fixture-pkg'", "import 'missing-pkg'", "import './local.js'", "import 'electron'", "import 'esbuild'"].join('\n'))
    write(join(deployment, 'main', 'local.js'), "import 'fixture-pkg'\n")
    write(join(deployment, 'main', 'preload.cjs'), "const { ipcRenderer } = require('electron')\n")
    // D-39's exact shape: a file a Node boot never reaches, importing an absent optional provider.
    write(join(deployment, 'extra', 'cloud-provider.mjs'), "import '@cfworker/json-schema'\n")

    const reading = preflightStatic({ root, deployment })
    expect(reading.files, 'the three entries only').toBe(3)
    expect(reading.unresolved).toEqual([{ file: join(deployment, 'main', 'main.mjs'), specifier: 'missing-pkg', kind: 'bare' }])
    expect(reading.skipped.sort()).toEqual(['electron', 'esbuild'])
  })

  it('PF-3 — a MATERIALIZED deployment (its own node_modules) cannot resolve a package that lives only at the app root', () => {
    const root = temp()
    const deployment = join(root, 'runtime')
    fixturePackage(root, 'hoisted-pkg')
    mkdirSync(join(deployment, 'node_modules'), { recursive: true })
    write(join(deployment, 'main', 'main.mjs'), "import 'hoisted-pkg'\n")
    const strict = preflightStatic({ root, deployment })
    expect(strict.unresolved.map((entry: { specifier: string }) => entry.specifier)).toEqual(['hoisted-pkg'])

    // A SEPARATE tree whose materialized node_modules carries the package (no resolver cache carries across the two).
    const root2 = temp()
    const deployment2 = join(root2, 'runtime')
    fixturePackage(root2, 'hoisted-pkg', join(deployment2, 'node_modules'))
    // A materialized package with its own guarded/optional require is NOT the app's load graph (`D-39`).
    write(join(deployment2, 'node_modules', 'guarded-dep', 'index.js'), "try { require('re2') } catch {}\n")
    write(join(deployment2, 'main', 'main.mjs'), "import 'hoisted-pkg'\n")
    const materialized = preflightStatic({ root: root2, deployment: deployment2 })
    expect(materialized.unresolved).toEqual([])
  })

  it('PF-4 — every DECLARED dependency must resolve from the deployment (the provident-storeroom class)', () => {
    const root = temp()
    const deployment = join(root, 'runtime')
    fixturePackage(root, 'present-pkg')
    write(join(root, 'package.json'), JSON.stringify({ name: 'app', dependencies: { 'present-pkg': '*', 'gone-pkg': '*' } }))
    write(join(deployment, 'main', 'main.mjs'), "import 'present-pkg'\n")
    const reading = preflightStatic({ root, deployment })
    expect(reading.unresolved).toEqual([{ file: join(root, 'package.json'), specifier: 'gone-pkg', kind: 'declared' }])
  })

  it('PF-5 — an app-declared OPTIONAL dependency is skipped and NAMED, never silently dropped', () => {
    const root = temp()
    const deployment = join(root, 'runtime')
    write(join(root, 'package.json'), JSON.stringify({ name: 'app', optionalDependencies: { 'opt-pkg': '*' } }))
    write(join(deployment, 'main', 'main.mjs'), "import 'opt-pkg'\n")
    const reading = preflightStatic({ root, deployment })
    expect(reading.unresolved).toEqual([])
    expect(reading.skipped).toContain('opt-pkg (optional, app manifest)')
  })

  it('PF-6 — the live half passes on the readiness line and fails on an early exit, a load error and a timeout', async () => {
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
