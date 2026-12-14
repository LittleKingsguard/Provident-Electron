// scripts/compose-runtime.mjs — **THE COMPOSED RUNTIME TREE** (FR-20 P1; `D-538`).
//
// WHAT THIS IS. `dist/` is the build product; `runtime/` is the tree a deployment BOOTS. This script
// removes `runtime/`, copies `dist/` verbatim, and writes `runtime/assembly.json`:
//
//   { schema: "assembly/1", distDigest, modulesDigest, modules: { name: "version:sha8" } }
//
// The boot prints the same readings on one stderr line —
//   [provident-census] root=… dir=… descriptor=… modules=n digest=…
// — so a deployment can diff what it composed against what the app actually read. The digest and
// version-map algorithm is duplicated from `src/main/modules/census.ts` (a script cannot import the
// bundled TS module); `tests/unit/compose-runtime.test.ts` pins the two to the same reading.
//
// THE VERDICT IS MEASURED, NEVER CLAIMED. The copied module set must equal `dist/modules`; in the
// foundation build (`PROVIDENT_BUILD=foundation`) it must carry `menus`, `tiles` and `workspace` and
// no `demo`. The published package stays `main: dist/main/main.mjs` with `files: ["dist", …]`: the
// runtime tree is the DEPLOYMENT layout, and whether the package's own `main` moves into it is the
// open contract question recorded in `strata/records/fr20-p1-composed-runtime.md`.
//
//   node scripts/compose-runtime.mjs            # compose; the verdict follows the build's flag
//   node scripts/compose-runtime.mjs --foundation
//
// **CALLABLE**: `composeRuntime(options)` returns the reading and writes only under `options.out`.
import {cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync, realpathSync} from 'node:fs'
import { createHash } from 'node:crypto'
import { join, relative, resolve, sep } from 'node:path'
import {fileURLToPath, pathToFileURL} from 'node:url'

const FOUNDATION_REQUIRED = ['menus', 'tiles', 'workspace']

/** The `*.json` artifacts under `dir`, in name order. A missing directory is the empty set. */
export function readArtifacts(dir) {
  if (!existsSync(dir)) return []
  return readdirSync(dir)
    .filter((file) => file.endsWith('.json'))
    .sort()
    .flatMap((file) => {
      const path = join(dir, file)
      try {
        if (!statSync(path).isFile()) return []
      } catch {
        return []
      }
      return [{ name: file.slice(0, -'.json'.length), source: readFileSync(path, 'utf8') }]
    })
}

/** The `sha8` of one artifact's manifest text. */
export function artifactSha8(artifact) {
  return createHash('sha256').update(artifact.source).digest('hex').slice(0, 8)
}

/** Sorted `name \0 sha256(source) \n` — the census digest the boot prints. */
export function moduleDigest(artifacts) {
  const hash = createHash('sha256')
  for (const artifact of [...artifacts].sort((left, right) => (left.name < right.name ? -1 : left.name > right.name ? 1 : 0))) {
    hash.update(artifact.name)
    hash.update('\0')
    hash.update(createHash('sha256').update(artifact.source).digest('hex'))
    hash.update('\n')
  }
  return hash.digest('hex')
}

/** `{name: "version:sha8"}`, the assembly's module map (a malformed manifest is named `?`). */
export function moduleMap(artifacts) {
  const out = {}
  for (const artifact of artifacts) {
    let version = '?'
    try {
      const parsed = JSON.parse(artifact.source)
      if (typeof parsed?.version === 'string') version = parsed.version
    } catch {
      /* the loader names the malformed artifact; the census still names the file */
    }
    out[artifact.name] = `${version}:${artifactSha8(artifact)}`
  }
  return out
}

/** A digest over every FILE in a tree: sorted POSIX `relative \0 sha256 \n`. Provenance for the copy. */
export function treeDigest(dir, prefix = '') {
  const hash = createHash('sha256')
  const walk = (current, at) => {
    for (const entry of readdirSync(current, { withFileTypes: true }).sort((left, right) => (left.name < right.name ? -1 : 1))) {
      const path = join(current, entry.name)
      const relativePath = at === '' ? entry.name : `${at}/${entry.name}`
      if (entry.isDirectory()) walk(path, relativePath)
      else if (entry.isFile()) {
        hash.update(relativePath.split(sep).join('/'))
        hash.update('\0')
        hash.update(createHash('sha256').update(readFileSync(path)).digest('hex'))
        hash.update('\n')
      }
    }
  }
  if (!existsSync(dir)) return hash.digest('hex')
  walk(dir, prefix)
  return hash.digest('hex')
}

/** Count the files under `dir` (the assembly is written after this reading). */
function fileCount(dir) {
  let count = 0
  const walk = (current) => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      if (entry.isDirectory()) walk(join(current, entry.name))
      else if (entry.isFile()) count += 1
    }
  }
  if (existsSync(dir)) walk(dir)
  return count
}

/**
 * Compose `runtime/` from `dist/` and measure the verdict.
 *
 * @param {object} [options]
 * @param {string} [options.root] the app/package root (default `process.cwd()`).
 * @param {string} [options.dist] source tree, relative to `root` (default `dist`).
 * @param {string} [options.out] destination tree, relative to `root` (default `runtime`).
 * @param {boolean} [options.foundation] require the foundation module set and no `demo`
 *   (default `PROVIDENT_BUILD === 'foundation'`).
 * @returns {{outDir: string, distDigest: string, modulesDigest: string, modules: Record<string,string>, files: number}}
 */
export function composeRuntime({
  root = process.cwd(),
  dist = 'dist',
  out = 'runtime',
  foundation = process.env.PROVIDENT_BUILD === 'foundation',
} = {}) {
  const distDir = resolve(root, dist)
  const outDir = resolve(root, out)
  if (!existsSync(distDir)) throw new Error(`[compose-runtime] ${distDir} does not exist — run the build first`)

  rmSync(outDir, { recursive: true, force: true })
  mkdirSync(outDir, { recursive: true })
  cpSync(distDir, outDir, { recursive: true })

  const sourceNames = readArtifacts(join(distDir, 'modules')).map((artifact) => artifact.name)
  const artifacts = readArtifacts(join(outDir, 'modules'))
  const modules = moduleMap(artifacts)
  const modulesDigest = moduleDigest(artifacts)
  const distDigest = treeDigest(outDir)

  const problems = []
  const copied = Object.keys(modules).sort()
  if (copied.join('\u0000') !== [...sourceNames].sort().join('\u0000')) {
    problems.push(`the copied module set (${copied.join(', ') || 'none'}) differs from ${dist}/modules (${sourceNames.join(', ') || 'none'})`)
  }
  if (foundation) {
    const missing = FOUNDATION_REQUIRED.filter((name) => !(name in modules))
    if (missing.length > 0) problems.push(`the foundation set is missing: ${missing.join(', ')}`)
    if ('demo' in modules) problems.push('the sample module `demo` is in the foundation runtime')
  }
  if (problems.length > 0) {
    for (const problem of problems) console.error(`  ✗ ${problem}`)
    throw new Error(`[compose-runtime] the composed runtime failed its verdict: ${problems.join('; ')}`)
  }

  writeFileSync(
    join(outDir, 'assembly.json'),
    `${JSON.stringify({ schema: 'assembly/1', distDigest, modulesDigest, modules }, null, 2)}\n`,
    'utf8',
  )
  return { outDir, distDigest, modulesDigest, modules, files: fileCount(outDir) }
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
  const reading = composeRuntime({
    foundation: process.env.PROVIDENT_BUILD === 'foundation' || process.argv.includes('--foundation'),
  })
  const names = Object.keys(reading.modules).sort()
  console.log(`[compose-runtime] ${reading.outDir} — ${reading.files} file(s), modules ${names.join(', ') || '(none)'}`)
  console.log(`[compose-runtime] digest=${reading.modulesDigest} dist=${reading.distDigest}`)
}
