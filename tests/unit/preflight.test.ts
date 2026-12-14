// tests/unit/preflight.test.ts — **FR-20 P2 / D-39: THE DEPLOYMENT'S STATIC AND LIVE GATES** (`D-539`, `D-543`).
//
// The static half resolves bare specifiers FROM THE DEPLOYMENT's own entry graph (the RCA's lesson: a missing package must
// not resolve from the foundation's install), does NOT descend into `node_modules` (`D-39`: a package's optional files are
// its own guarded paths, not the app's load graph), and checks the app's declared dependencies as the second net. The boot
// fixtures use `node -e` so the rows run without Electron; the real boot is the `preflight` bin.
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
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

/** A stand-in for an external Electron: records its argv, prints the readiness line, stays up until killed. */
const fakeElectron = (app: string, log: string): string => {
  const path = join(app, 'fake-electron.cjs')
  write(
    path,
    `#!/usr/bin/env node\nrequire('node:fs').appendFileSync(${JSON.stringify(log)}, JSON.stringify(process.argv.slice(2)) + '\\n')\nconsole.error('[provident-census] root=/x dir=/x descriptor=dist/modules modules=0 digest=abc')\nsetTimeout(() => {}, 3000)\n`,
  )
  chmodSync(path, 0o755)
  return path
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

  it('D40-1 — **THE BIN SHIM**: `node_modules/.bin/provident-preflight` runs the body and its exit code is the gate', () => {
    // A faithful copy of the emitted bin: the source plus a shebang, exposed through the shim path a package install creates.
    const source = readFileSync(fileURLToPath(new URL('../../scripts/preflight.mjs', import.meta.url)), 'utf8')
    const app = temp()
    const bin = join(app, 'node_modules', 'provident-electron', 'dist', 'bin', 'preflight.mjs')
    write(bin, `#!/usr/bin/env node\n${source}`)
    chmodSync(bin, 0o755)
    const shim = join(app, 'node_modules', '.bin', 'provident-preflight')
    mkdirSync(join(app, 'node_modules', '.bin'), { recursive: true })
    symlinkSync(bin, shim)
    write(join(app, 'runtime', 'main', 'main.mjs'), "import 'provident-storeroom'\n")
    write(join(app, 'package.json'), JSON.stringify({ name: 'app', dependencies: { 'provident-storeroom': '*' } }))

    const broken = spawnSync(shim, ['--static-only'], { cwd: app, encoding: 'utf8' })
    expect(broken.status, 'the shim must exit non-zero on a broken deployment').toBe(1)
    expect(`${broken.stdout}${broken.stderr}`).toContain('provident-storeroom')

    fixturePackage(app, 'provident-storeroom', join(app, 'runtime', 'node_modules'))
    const clean = spawnSync(shim, ['--static-only'], { cwd: app, encoding: 'utf8' })
    expect(clean.status, 'and exit zero on the clean one').toBe(0)
    expect(clean.stdout).toContain('PREFLIGHT: GREEN')
  })

  it('D40-2 — the whole emitted family compares REALPATHS, not the symlink string', () => {
    for (const tool of ['build-modules', 'preflight', 'reset', 'battery-harness', 'compose-runtime']) {
      const source = readFileSync(fileURLToPath(new URL(`../../scripts/${tool}.mjs`, import.meta.url)), 'utf8')
      expect(source, `${tool}: the shim is a symlink; the entry guard must realpath it`).toMatch(/realpathSync\(process\.argv\[1\]\)/)
      expect(source, `${tool}: and the module side too`).toMatch(/realpathSync\(fileURLToPath\(import\.meta\.url\)\)/)
      expect(source, `${tool}: the string compare must be gone`).not.toMatch(/import\.meta\.url === pathToFileURL\(process\.argv\[1\]\)\.href/)
    }
  })

  it('PF-7 — an EXTERNAL Electron (`binary`) gets the standard deployment boot: main + flags + a fresh profile', async () => {
    const app = temp()
    write(join(app, 'runtime', 'main', 'main.mjs'), 'export const boot = true\n')
    const log = join(app, 'argv.log')
    const fake = fakeElectron(app, log)

    const reading = await preflightBoot({ root: app, binary: fake, timeoutMs: 4000 })
    expect(reading.ok, reading.detail).toBe(true)
    const argv = JSON.parse(readFileSync(log, 'utf8').trim()) as string[]
    expect(argv[0], 'the deployment main is the first argument').toBe(join(app, 'runtime', 'main', 'main.mjs'))
    expect(argv.join(' ')).toContain('--user-data-dir=')

    // The env equivalent, when no flag is given.
    const previous = process.env.PROVIDENT_ELECTRON
    process.env.PROVIDENT_ELECTRON = fake
    try {
      const byEnv = await preflightBoot({ root: app, timeoutMs: 4000 })
      expect(byEnv.ok, byEnv.detail).toBe(true)
    } finally {
      if (previous === undefined) delete process.env.PROVIDENT_ELECTRON
      else process.env.PROVIDENT_ELECTRON = previous
    }
  })

  it('D41-1 — the CLI `--command=<exe>` reaches the live half without a local electron install', () => {
    const app = temp()
    write(join(app, 'runtime', 'main', 'main.mjs'), 'export const boot = true\n')
    const fake = fakeElectron(app, join(app, 'argv.log'))
    const cli = fileURLToPath(new URL('../../scripts/preflight.mjs', import.meta.url))
    const result = spawnSync(process.execPath, [cli, `--command=${fake}`, '--timeout=4000'], { cwd: app, encoding: 'utf8' })
    expect(result.status, `${result.stdout}${result.stderr}`).toBe(0)
    expect(result.stdout).toContain('live boot reached readiness')
  })

  it('D42-1 — the boot keeps STDIN OPEN: a stdio-MCP app must not read "client disconnected" and exit before readiness', async () => {
    const app = temp()
    write(join(app, 'runtime', 'main', 'main.mjs'), 'export const boot = true\n')
    const fake = join(app, 'fake-stdio-app.cjs')
    // The consumer's exact shape: stdin end ⇒ the app announces ready, says "stdin closed", and exits 0; the census only
    // arrives while the pipe is still open. With `ignore` stdin this exits in ~0 ms and the census never prints.
    write(
      fake,
      `#!/usr/bin/env node\nprocess.stdin.on('end', () => { console.error('[provident-mcp] stdio transport ready'); console.error('[provident-main] stdin closed — MCP client disconnected; exiting'); process.exit(0) })\nprocess.stdin.resume()\nsetTimeout(() => console.error('[provident-census] root=/x dir=/x descriptor=dist/modules modules=0 digest=abc'), 300)\nsetTimeout(() => {}, 5000)\n`,
    )
    chmodSync(fake, 0o755)
    const reading = await preflightBoot({ root: app, binary: fake, timeoutMs: 4000 })
    expect(reading.ok, reading.detail).toBe(true)
    expect(reading.reason).toBe('ready')
  })

  it('D42-2 — a timeout verdict carries the last stderr lines, so the reason is visible without the early-exit branch', async () => {
    const app = temp()
    write(join(app, 'runtime', 'main', 'main.mjs'), 'export const boot = true\n')
    const fake = join(app, 'fake-silent.cjs')
    write(fake, `#!/usr/bin/env node\nconsole.error('boot-probe: still waiting for the renderer')\nsetTimeout(() => {}, 3000)\n`)
    chmodSync(fake, 0o755)
    const reading = await preflightBoot({ root: app, binary: fake, timeoutMs: 1500 })
    expect(reading.ok).toBe(false)
    expect(reading.reason).toBe('timeout')
    expect(reading.detail).toContain('boot-probe: still waiting')
  })

  it('D42-3 — the RENDERER-READY fallback is readiness for a deployment that predates `[provident-census]`', async () => {
    const app = temp()
    write(join(app, 'runtime', 'main', 'main.mjs'), 'export const boot = true\n')
    const fake = join(app, 'fake-renderer-ready.cjs')
    write(fake, `#!/usr/bin/env node\nconsole.error('[provident-main] renderer ready — MCP backend armed')\nsetTimeout(() => {}, 3000)\n`)
    chmodSync(fake, 0o755)
    const reading = await preflightBoot({ root: app, binary: fake, timeoutMs: 3000 })
    expect(reading.ok, reading.detail).toBe(true)
    expect(reading.detail).toContain('renderer ready')
  })

  it('D42-4 — `--ready=<regex>` supplies a custom marker; an invalid regex is refused', () => {
    const app = temp()
    write(join(app, 'runtime', 'main', 'main.mjs'), 'export const boot = true\n')
    const fake = join(app, 'fake-custom-ready.cjs')
    write(fake, `#!/usr/bin/env node\nconsole.error('bootstrap-complete')\nsetTimeout(() => {}, 3000)\n`)
    chmodSync(fake, 0o755)
    const cli = fileURLToPath(new URL('../../scripts/preflight.mjs', import.meta.url))

    const ok = spawnSync(process.execPath, [cli, `--command=${fake}`, '--ready=bootstrap-complete', '--timeout=4000'], { cwd: app, encoding: 'utf8' })
    expect(ok.status, `${ok.stdout}${ok.stderr}`).toBe(0)
    expect(ok.stdout).toContain('bootstrap-complete')

    const bad = spawnSync(process.execPath, [cli, '--ready=[', '--static-only'], { cwd: app, encoding: 'utf8' })
    expect(bad.status).toBe(2)
    expect(bad.stderr).toContain('valid regular expression')
  })
})
