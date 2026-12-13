// scripts/preflight.mjs — **THE DEPLOYMENT'S TWO GATES** (FR-20 P2; `D-539`).
//
// WHAT THIS IS. One anchor: THE DEPLOYMENT the app boots (`runtime/` after `npm run build`, else `dist/`). The static half
// resolves every bare import/require in the deployed `.mjs`/`.cjs`/`.js` files, **from the deployment file's own location**,
// and refuses an unresolved one by name. `electron` is the host's (skipped) and `esbuild` is the build bin's optional peer
// (skipped); every other bare specifier must resolve from this deployment, or the app will die at load in exactly the
// shape the >18-minute RCA found.
//
// **NO WARNING ARM** (the request's own condition): a warning arm would have made that RCA green, because the missing
// package resolved from the FOUNDATION's install even when the deployment could not reach it. A failure is a failure.
//
// THE LIVE HALF. A 15 s boot: the app must print its readiness line (`[provident-census] …`) and stay up. A load error on
// stderr, or an exit before readiness, fails. The timeout is a ceiling, never a skip.
//
// **CALLABLE**: `preflightStatic(options)`, `preflightBoot(options)`, `preflight(options)`; the CLI runs both unless
// `--static-only`.
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import { builtinModules } from 'node:module'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, extname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const BUILTINS = new Set([...builtinModules, ...builtinModules.map((name) => `node:${name}`)])
/** The host supplies `electron`; the optional build tool is not on the app's load path. Stated, never silently skipped. */
export const SKIPPED = new Set(['electron', 'esbuild'])
export const READY = /\[provident-census\]/
const LOAD_ERROR = /(Cannot find module|ERR_MODULE_NOT_FOUND|ERR_PACKAGE_PATH_NOT_EXPORTED|ERR_UNSUPPORTED_DIR_IMPORT|Error \[ERR_)/

const SPECIFIER_PATTERNS = [
  // An import/export STATEMENT's `from` clause — anchored at a line start so a `from` in prose, a comment or an arbitrary
  // expression never becomes a specifier (the first version matched `from` anywhere and produced `)) return ` as a "name").
  /^\s*(?:import|export)\b[^\n;]*?\bfrom\s*['"]([^'"]+)['"]/gm,
  /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
  /\brequire\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
  /^\s*import\s*['"]([^'"]+)['"]/gm,
]

/** Every distinct module specifier a source text names (ESM `from`, dynamic `import()`, CJS `require`, side-effect import). */
export function bareSpecifiersOf(source) {
  const found = new Set()
  for (const pattern of SPECIFIER_PATTERNS) {
    for (const match of source.matchAll(pattern)) found.add(match[1])
  }
  return [...found].sort()
}

/** A specifier the deployment must itself resolve: not relative, not absolute, not a URL scheme, not a builtin. */
export function isDeploymentSpecifier(specifier) {
  if (specifier === '' || specifier.startsWith('.') || specifier.startsWith('/')) return false
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(specifier)) return false
  if (BUILTINS.has(specifier)) return false
  return !SKIPPED.has(specifier)
}

/** Whether `specifier` resolves FROM `fromFile` — the deployment file's own location is the anchor. */
export function resolvesFrom(specifier, fromFile) {
  try {
    createRequire(fromFile).resolve(specifier)
    return true
  } catch {
    /* an `import`-only package: ask the ESM resolver from the same parent */
  }
  try {
    import.meta.resolve(specifier, pathToFileURL(fromFile).href)
    return true
  } catch {
    return false
  }
}

/** Every `.mjs`/`.cjs`/`.js` file under `dir` (module JSON and declarations are not load surfaces). */
export function deployedFiles(dir) {
  const out = []
  const walk = (current) => {
    for (const entry of readdirSync(current, { withFileTypes: true }).sort((left, right) => (left.name < right.name ? -1 : 1))) {
      const path = join(current, entry.name)
      if (entry.isDirectory()) walk(path)
      else if (entry.isFile() && ['.mjs', '.cjs', '.js'].includes(extname(entry.name))) out.push(path)
    }
  }
  if (existsSync(dir) && statSync(dir).isDirectory()) walk(dir)
  return out
}

/** The deployment anchor: `runtime/` when the tree is composed, else `dist/`. */
export function deploymentDir(root = process.cwd()) {
  const composed = resolve(root, 'runtime')
  return existsSync(composed) ? composed : resolve(root, 'dist')
}

/**
 * Resolve every bare specifier the deployment names.
 * @returns {{deployment: string, files: number, checked: number, unresolved: Array<{file: string, specifier: string}>, skipped: string[]}}
 */
export function preflightStatic({ root = process.cwd(), deployment = deploymentDir(root) } = {}) {
  const files = deployedFiles(deployment)
  const unresolved = []
  let checked = 0
  for (const file of files) {
    for (const specifier of bareSpecifiersOf(readFileSync(file, 'utf8'))) {
      if (!isDeploymentSpecifier(specifier)) continue
      checked += 1
      if (!resolvesFrom(specifier, file)) unresolved.push({ file, specifier })
    }
  }
  return { deployment, files: files.length, checked, unresolved, skipped: [...SKIPPED] }
}

/** The Electron binary, resolved only when the default boot is actually used (a unit fixture passes `command`). */
async function electronBinary(root) {
  const dir = join(root, 'node_modules', 'electron')
  for (const candidate of [join(dir, 'dist', 'electron'), join(dir, 'electron')]) {
    if (existsSync(candidate)) return candidate
  }
  throw new Error(`[preflight] the electron binary is not at ${dir} — run npm install, or pass a boot command`)
}

/**
 * Boot the deployment and wait for readiness.
 *
 * @param {object} [options]
 * @param {string} [options.root] the app root (default cwd).
 * @param {number} [options.timeoutMs] the ceiling (default 15000).
 * @param {string} [options.command] override the executable (a unit fixture passes `process.execPath`).
 * @param {string[]} [options.args] override the argument vector.
 * @returns {Promise<{ok: boolean, reason: string, detail: string, ms: number}>}
 */
export async function preflightBoot({ root = process.cwd(), timeoutMs = 15000, command, args } = {}) {
  const started = Date.now()
  const ready = new RegExp(READY)
  let child
  let profile = null
  if (command === undefined) {
    const deployment = deploymentDir(root)
    const main = join(deployment, 'main', 'main.mjs')
    const binary = await electronBinary(root)
    profile = mkdtempSync(join(tmpdir(), 'provident-preflight-'))
    child = spawn(
      binary,
      [main, '--mcp-transport=stdio', '--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--in-process-gpu', '--ozone-platform=x11', '--disable-dev-shm-usage', `--user-data-dir=${profile}`],
      { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, DISPLAY: process.env.DISPLAY || ':0', ELECTRON_DISABLE_SANDBOX: '1' } },
    )
  } else {
    child = spawn(command, args ?? [], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], env: process.env })
  }

  return new Promise((resolveAnswer) => {
    let settled = false
    let stderr = ''
    const finish = (ok, reason, detail = '') => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      try {
        child.kill('SIGKILL')
      } catch {
        /* already gone */
      }
      if (profile !== null) {
        try {
          rmSync(profile, { recursive: true, force: true })
        } catch {
          /* a leftover scratch profile is not a gate failure */
        }
      }
      resolveAnswer({ ok, reason, detail, ms: Date.now() - started })
    }
    const timer = setTimeout(() => finish(false, 'timeout', `no readiness line within ${timeoutMs} ms`), timeoutMs)
    child.stderr.on('data', (chunk) => {
      stderr += String(chunk)
      if (ready.test(stderr)) finish(true, 'ready')
      else if (LOAD_ERROR.test(stderr)) finish(false, 'load-error', stderr.trim().split('\n').slice(-3).join(' | '))
    })
    child.stdout.resume()
    child.on('error', (error) => finish(false, 'spawn-error', error.message))
    child.on('exit', (code, signal) => finish(false, 'early-exit', `exit=${String(code)} signal=${String(signal)}${stderr ? ` — ${stderr.trim().split('\n').slice(-2).join(' | ')}` : ''}`))
  })
}

/** Both halves: static first (so a missing package is named before a boot), then the live boot. */
export async function preflight(options = {}) {
  const staticReading = preflightStatic(options)
  if (staticReading.unresolved.length > 0) return { static: staticReading, boot: null, ok: false }
  const boot = await preflightBoot(options)
  return { static: staticReading, boot, ok: boot.ok }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2)
  const timeoutArg = args.find((arg) => arg.startsWith('--timeout='))
  const timeoutMs = timeoutArg ? Number(timeoutArg.slice('--timeout='.length)) : 15000
  const staticOnly = args.includes('--static-only')
  const reading = staticOnly ? { static: preflightStatic(), boot: null, ok: true } : await preflight({ timeoutMs })
  const s = reading.static
  console.log(`[preflight] deployment=${s.deployment} files=${s.files} checked=${s.checked} skipped=${s.skipped.join(', ')}`)
  if (s.unresolved.length > 0) {
    for (const { file, specifier } of s.unresolved) console.error(`  ✗ ${file}: ${specifier} does not resolve from the deployment`)
  } else {
    console.log('  ✓ every bare specifier resolves from the deployment')
  }
  if (reading.boot !== null) {
    if (reading.boot.ok) console.log(`  ✓ live boot reached readiness in ${reading.boot.ms} ms`)
    else console.error(`  ✗ live boot failed: ${reading.boot.reason} — ${reading.boot.detail}`)
  }
  if (!reading.ok) {
    console.error('PREFLIGHT: FAILED')
    process.exit(1)
  }
  console.log('PREFLIGHT: GREEN')
}
