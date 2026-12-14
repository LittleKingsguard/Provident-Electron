// scripts/preflight.mjs — **THE DEPLOYMENT'S TWO GATES** (FR-20 P2; `D-539`; entry-graph scope `D-543`).
//
// WHAT THIS IS. One anchor: THE DEPLOYMENT the app boots (`runtime/` after `npm run build`, else `dist/`). The static half
// scans the **app's own entry graph** — `main/main.mjs`, `main/preload.cjs`, `renderer/renderer.js`, plus the app's declared
// `dependencies` — resolving every bare import/require **from the deployment's own location**, and refuses an unresolved one
// by name. `electron` is the host's (skipped); `esbuild` is the build bin's optional peer (skipped); a specifier the app's
// own manifest marks optional is skipped and NAMED (never silently).
//
// **THE FILE IS NOT THE LOAD GRAPH** (`D-39`, `D-543`). The first version scanned every `.js` file in the deployment,
// including a materialized `runtime/node_modules`. That is a false positive by construction: a package may ship a
// Cloudflare-only provider (`@cfworker/json-schema` in the MCP SDK) or a top-level `require('re2')` whose guard lives at its
// IMPORTER (ajv falls back to native RegExp). Neither file is reachable from a Node boot, so a per-file scan teaches people
// to add exclusions — and the next real miss (the `provident-storeroom` class) walks through. The scan therefore walks the
// app's own module edges and **never descends into `node_modules`**; the declared-dependency check is the second net.
//
// **NO WARNING ARM**: a missing dependency is a failure, because a warning arm would have made the >18-minute RCA green
// (the package resolved from the foundation's install even when the deployment could not reach it).
//
// **THE MATERIALIZED-ANCHOR RULE**: when the deployment carries its own `node_modules/` (the Q3=B shape), a specifier that
// only resolves by walking UP to the app root is a MISS — the shipped tree is what boots, and a package absent from it is
// absent. Without `deployment/node_modules`, the app root's install is the lawful anchor (the foundation's own dev shape).
//
// THE LIVE HALF. A 15 s boot: the app must print its readiness line (`[provident-census] …`) and stay up. A load error on
// stderr, or an exit before readiness, fails. The timeout is a ceiling, never a skip. The host may not install Electron: the
// boot takes `binary` (API) / `--command=<exe>` / `PROVIDENT_ELECTRON` for an external install, keeping the standard vector
// and a fresh scratch profile; `command`/`args` remain the raw override for fixtures (`D-548`).
//
// **CALLABLE**: `preflightStatic(options)`, `preflightBoot(options)`, `preflight(options)`; the CLI runs both unless
// `--static-only`.
import { spawn } from 'node:child_process'
import { createRequire, builtinModules } from 'node:module'
import {existsSync, mkdtempSync, readFileSync, rmSync, statSync, realpathSync} from 'node:fs'
import { dirname, extname, isAbsolute, join, relative, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import {fileURLToPath, pathToFileURL} from 'node:url'

const BUILTINS = new Set([...builtinModules, ...builtinModules.map((name) => `node:${name}`)])
/** The host supplies `electron`; the optional build tool is not on the app's load path. Stated, never silently skipped. */
export const SKIPPED = new Set(['electron', 'esbuild'])
export const READY = /\[provident-census\]/
/** **THE RENDERER-READY FALLBACK** (`D-552`): a boot that mounted the renderer and armed the MCP backend is up, even when the
 *  deployment predates P1's `[provident-census]` line (a runtime composed before 0.1.3). Either marker is readiness. */
export const READY_FALLBACK = /\[provident-main\] renderer ready/
export const DEFAULT_READY = /\[provident-census\]|\[provident-main\] renderer ready/
const LOAD_ERROR = /(Cannot find module|ERR_MODULE_NOT_FOUND|ERR_PACKAGE_PATH_NOT_EXPORTED|ERR_UNSUPPORTED_DIR_IMPORT|Error \[ERR_)/

/** **THE APP'S OWN LOAD EDGES** — static `import`/`export … from`, side-effect imports and dynamic `import()` calls. A
 *  bundled CJS body's `require()` is NOT an edge of the ESM entry (esbuild has already inlined or guarded it), so it is not
 *  part of this set; the `.cjs` preload is scanned with `requireSpecifiersOf` below. */
const ESM_PATTERNS = [
  /^\s*(?:import|export)\b[^\n;]*?\bfrom\s*['"]([^'"]+)['"]/gm,
  /^\s*import\s*['"]([^'"]+)['"]/gm,
  /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
]
const REQUIRE_PATTERN = /\brequire\s*\(\s*['"]([^'"]+)['"]\s*\)/g

/** Every explicit module specifier a source text names, in every form (kept for consumers that want the raw set). */
export function bareSpecifiersOf(source) {
  const found = new Set()
  for (const pattern of [...ESM_PATTERNS, REQUIRE_PATTERN]) {
    for (const match of source.matchAll(pattern)) found.add(match[1])
  }
  return [...found].sort()
}

export function esmSpecifiersOf(source) {
  const found = new Set()
  for (const pattern of ESM_PATTERNS) {
    for (const match of source.matchAll(pattern)) found.add(match[1])
  }
  return [...found].sort()
}

export function requireSpecifiersOf(source) {
  return [...new Set([...source.matchAll(REQUIRE_PATTERN)].map((match) => match[1]))].sort()
}

/** A specifier the deployment must itself resolve: not relative, not absolute, not a URL scheme, not a builtin. */
export function isDeploymentSpecifier(specifier) {
  if (specifier === '' || specifier.startsWith('.') || specifier.startsWith('/')) return false
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(specifier)) return false
  if (BUILTINS.has(specifier)) return false
  return !SKIPPED.has(specifier)
}

/** The deployment anchor: `runtime/` when the tree is composed, else `dist/`. */
export function deploymentDir(root = process.cwd()) {
  const composed = resolve(root, 'runtime')
  return existsSync(composed) ? composed : resolve(root, 'dist')
}

/** The app's own load surfaces inside a deployment (missing ones are skipped). */
export function entryFiles(deployment) {
  return ['main/main.mjs', 'main/preload.cjs', 'renderer/renderer.js']
    .map((path) => join(deployment, path))
    .filter((path) => existsSync(path))
}

const isFile = (path) => {
  try {
    return statSync(path).isFile()
  } catch {
    return false
  }
}

const inside = (dir, file) => {
  const relation = relative(dir, file)
  return relation !== '' && !relation.startsWith('..') && !isAbsolute(relation)
}

/** Resolve a relative/absolute import inside the deployment, trying the extensionless and directory forms. */
export function resolveLocal(specifier, fromFile) {
  const base = resolve(dirname(fromFile), specifier)
  for (const candidate of [base, `${base}.mjs`, `${base}.js`, `${base}.cjs`, join(base, 'index.mjs'), join(base, 'index.js'), join(base, 'index.cjs')]) {
    if (isFile(candidate)) return candidate
  }
  return null
}

/** The nearest `package.json` at or above `start` (bounded to `root`). */
function manifestNear(start, root) {
  let current = resolve(start)
  const stop = resolve(root)
  for (;;) {
    const candidate = join(current, 'package.json')
    if (isFile(candidate)) {
      try {
        return JSON.parse(readFileSync(candidate, 'utf8'))
      } catch {
        return null
      }
    }
    if (current === stop || current === dirname(current)) return null
    current = dirname(current)
  }
}

/** The app's declared runtime dependencies (from the root package.json). */
export function declaredDependencies(root) {
  try {
    const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
    return Object.keys(pkg.dependencies ?? {}).sort()
  } catch {
    return []
  }
}

/** Specifiers the APP's own manifest marks optional (`optionalDependencies` / `peerDependenciesMeta.optional`). */
export function optionalSpecifiers(root) {
  const pkg = manifestNear(root, root)
  if (pkg === null) return new Set()
  const names = new Set(Object.keys(pkg.optionalDependencies ?? {}))
  for (const [name, meta] of Object.entries(pkg.peerDependenciesMeta ?? {})) {
    if (meta !== null && typeof meta === 'object' && meta.optional === true) names.add(name)
  }
  return names
}

/** The package name a bare specifier names (`@scope/name` for a scoped package). */
export function packageNameOf(specifier) {
  const parts = specifier.split('/')
  return specifier.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0]
}

/**
 * Whether `specifier` resolves FROM `fromFile` within the deployment's anchor.
 * @returns {{ok: boolean, path?: string, outside?: string}}
 */
export function resolvesFrom(specifier, fromFile, deployment = null) {
  let resolved = null
  try {
    resolved = createRequire(fromFile).resolve(specifier)
  } catch {
    /* an `import`-only package: ask the ESM resolver from the same parent */
  }
  if (resolved === null) {
    try {
      resolved = fileURLToPath(import.meta.resolve(specifier, pathToFileURL(fromFile).href))
    } catch {
      return { ok: false }
    }
  }
  // **THE MATERIALIZED-ANCHOR RULE**: a deployment that carries its own `node_modules/` may only reach packages inside it.
  if (deployment !== null && existsSync(join(deployment, 'node_modules')) && !inside(join(deployment, 'node_modules'), resolve(resolved))) {
    return { ok: false, outside: resolved }
  }
  return { ok: true, path: resolved }
}

/**
 * Walk the app's entry graph and resolve every bare specifier from the deployment. `node_modules/` is never descended
 * into (a package's optional files are its own guards, `D-39`); only the app's own files are the scan's unit.
 *
 * @returns {{deployment: string, entries: string[], files: number, checked: number,
 *   unresolved: Array<{file: string, specifier: string, kind: 'bare'|'relative'|'declared'}>, skipped: string[]}}
 */
export function preflightStatic({ root = process.cwd(), deployment = deploymentDir(root), entries } = {}) {
  const entryPaths = (entries ?? entryFiles(deployment)).map((entry) => resolve(entry))
  const optional = optionalSpecifiers(root)
  const unresolved = []
  const skipped = new Set(SKIPPED)
  let checked = 0
  const seen = new Set()
  const queue = [...entryPaths]

  while (queue.length > 0) {
    const file = queue.shift()
    if (seen.has(file)) continue
    seen.add(file)
    const source = readFileSync(file, 'utf8')
    const specifiers = extname(file) === '.cjs' ? [...new Set([...esmSpecifiersOf(source), ...requireSpecifiersOf(source)])] : esmSpecifiersOf(source)
    for (const specifier of specifiers) {
      if (!isDeploymentSpecifier(specifier)) {
        if (specifier.startsWith('.')) {
          const local = resolveLocal(specifier, file)
          if (local === null) unresolved.push({ file, specifier, kind: 'relative' })
          else if (!inside(deployment, local)) unresolved.push({ file, specifier, kind: 'relative' })
          else if (!local.split(/[\\/]/).includes('node_modules')) queue.push(local)
        }
        continue
      }
      checked += 1
      const resolution = resolvesFrom(specifier, file, deployment)
      if (resolution.ok) continue
      if (optional.has(packageNameOf(specifier))) skipped.add(`${specifier} (optional, app manifest)`)
      else unresolved.push({ file, specifier, kind: 'bare' })
    }
  }

  // The second net: every dependency the app DECLARES must resolve from the deployment (the `provident-storeroom` class).
  const mainEntry = join(deployment, 'main', 'main.mjs')
  const alreadyNamed = new Set(unresolved.map((entry) => entry.specifier))
  for (const dependency of declaredDependencies(root)) {
    checked += 1
    if (!resolvesFrom(dependency, isFile(mainEntry) ? mainEntry : resolve(join(root, 'package.json')), deployment).ok) {
      if (optional.has(dependency)) skipped.add(`${dependency} (optional, app manifest)`)
      else if (!alreadyNamed.has(dependency)) unresolved.push({ file: join(root, 'package.json'), specifier: dependency, kind: 'declared' })
    }
  }

  return {
    deployment,
    entries: entryPaths.map((entry) => relative(deployment, entry) || entry),
    files: seen.size,
    checked,
    unresolved,
    skipped: [...skipped],
  }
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
export async function preflightBoot({ root = process.cwd(), timeoutMs = 15000, command, args, binary, ready } = {}) {
  const started = Date.now()
  const readyRe = ready === undefined ? DEFAULT_READY : ready instanceof RegExp ? ready : new RegExp(String(ready))
  let child
  let profile = null
  if (command === undefined) {
    const deployment = deploymentDir(root)
    const main = join(deployment, 'main', 'main.mjs')
    // **THE HOST MAY NOT INSTALL ELECTRON** (`D-548`): `binary` / `PROVIDENT_ELECTRON` points the standard deployment boot at
    // another install's executable without changing the argument vector, the fresh profile or the readiness contract.
    const executable = binary ?? process.env.PROVIDENT_ELECTRON ?? (await electronBinary(root))
    profile = mkdtempSync(join(tmpdir(), 'provident-preflight-'))
    child = spawn(
      executable,
      [main, '--mcp-transport=stdio', '--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--in-process-gpu', '--ozone-platform=x11', '--disable-dev-shm-usage', `--user-data-dir=${profile}`],
      // **STDIN IS THE MCP CLIENT'S PIPE** (`D-42`): the app is spawned with `--mcp-transport=stdio`, so an `ignore` stdin
      // is /dev/null — the app reads `stdin closed — MCP client disconnected` and exits 0 before the census line. Keep the
      // pipe OPEN (never write, never end it) until readiness or the ceiling.
      { cwd: root, stdio: ['pipe', 'pipe', 'pipe'], env: { ...process.env, DISPLAY: process.env.DISPLAY || ':0', ELECTRON_DISABLE_SANDBOX: '1' } },
    )
    child.stdin.on('error', () => { /* the child may exit while the pipe is open; a write never happens */ })
  } else {
    child = spawn(command, args ?? [], { cwd: root, stdio: ['pipe', 'pipe', 'pipe'], env: process.env })
    child.stdin.on('error', () => { /* as above */ })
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
    const timer = setTimeout(
      () => finish(false, 'timeout', `no readiness line within ${timeoutMs} ms${stderr ? ` — ${stderr.trim().split('\n').slice(-3).join(' | ')}` : ''}`),
      timeoutMs,
    )
    child.stderr.on('data', (chunk) => {
      stderr += String(chunk)
      if (readyRe.test(stderr)) finish(true, 'ready', stderr.match(readyRe)?.[0] ?? 'ready')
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

/** **THE BIN SHIM IS A SYMLINK** (`D-40`): `import.meta.url` is the real file while `process.argv[1]` is
 *  `node_modules/.bin/<name>` — a string compare never matches, so the shim runs nothing and exits 0. Compare realpaths. */
const isEntryPoint = () => {
  if (process.argv[1] === undefined) return false
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))
  } catch {
    return false
  }
}

if (isEntryPoint()) {
  const args = process.argv.slice(2)
  const timeoutArg = args.find((arg) => arg.startsWith('--timeout='))
  const timeoutMs = timeoutArg ? Number(timeoutArg.slice('--timeout='.length)) : 15000
  const staticOnly = args.includes('--static-only')
  // **THE EXTERNAL-ELECTRON PASS-THROUGH** (`D-548`): `--command=<exe>` points the STANDARD deployment boot at another
  // install's Electron (same main, flags and fresh profile); `--args=<json array>` replaces the vector for a custom command;
  // `PROVIDENT_ELECTRON` is the env equivalent of `--command`.
  const commandArg = args.find((arg) => arg.startsWith('--command='))
  const argsArg = args.find((arg) => arg.startsWith('--args='))
  const readyArg = args.find((arg) => arg.startsWith('--ready='))
  let ready
  if (readyArg !== undefined) {
    try {
      ready = new RegExp(readyArg.slice('--ready='.length))
    } catch (error) {
      console.error(`--ready= must be a valid regular expression — ${String(error instanceof Error ? error.message : error)}`)
      process.exit(2)
    }
  }
  let bootOptions = {}
  if (commandArg !== undefined) {
    const executable = commandArg.slice('--command='.length)
    if (executable === '') {
      console.error('--command= needs an executable path')
      process.exit(2)
    }
    if (argsArg !== undefined) {
      try {
        const parsed = JSON.parse(argsArg.slice('--args='.length))
        if (!Array.isArray(parsed) || parsed.some((item) => typeof item !== 'string')) throw new Error('not a string array')
        bootOptions = { command: executable, args: parsed }
      } catch (error) {
        console.error(`--args= must be a JSON array of strings — ${String(error instanceof Error ? error.message : error)}`)
        process.exit(2)
      }
    } else {
      bootOptions = { binary: executable }
    }
  }
  let reading
  if (staticOnly) {
    const staticReading = preflightStatic()
    reading = { static: staticReading, boot: null, ok: staticReading.unresolved.length === 0 }
  } else {
    reading = await preflight({ timeoutMs, ready, ...bootOptions })
  }
  const s = reading.static
  console.log(`[preflight] deployment=${s.deployment} entries=${s.entries.join(', ')} files=${s.files} checked=${s.checked} skipped=${s.skipped.join(', ') || '(none)'}`)
  if (s.unresolved.length > 0) {
    for (const { file, specifier, kind } of s.unresolved) console.error(`  ✗ ${file}: ${specifier} does not resolve from the deployment (${kind})`)
  } else {
    console.log('  ✓ every bare specifier on the app\'s entry graph resolves from the deployment')
  }
  if (reading.boot !== null) {
    if (reading.boot.ok) console.log(`  ✓ live boot reached readiness via ${JSON.stringify(reading.boot.detail)} in ${reading.boot.ms} ms`)
    else console.error(`  ✗ live boot failed: ${reading.boot.reason} — ${reading.boot.detail}`)
  }
  if (!reading.ok) {
    console.error('PREFLIGHT: FAILED')
    process.exit(1)
  }
  console.log('PREFLIGHT: GREEN')
}
