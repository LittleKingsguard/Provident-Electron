// scripts/build-modules.mjs — **THE MODULE ARTIFACT BUILD** (`S-26`'s chosen shape (a); `D-326`).
//
// WHAT THIS IS. Every `src/modules/<name>/index.ts` is a REAL module source: a TypeScript file whose DEFAULT EXPORT is the
// module's manifest — `{name, version, capabilities, entry?, client?}` with the two halves as FUNCTION STRINGS, the shape
// `src/main/modules/loader.ts` JSON-parses. The build bundles each one and writes `dist/modules/<name>.json`, the artifact
// the host seeds its census from (`src/main/modules/seed.ts`).
//
// WHY JSON AND NOT A `.mjs`: a module's `source` is `JSON.parse`'d by the loader (`loader.ts:27`), so the delivered artifact
// IS a manifest object. Bundling to a JSON string keeps the type-check at the source and the wire shape at the artifact —
// one authoring, one contract.
//
// **CALLABLE, NOT ONLY A CLI** (FR-20 §1a; `D-536`): `buildModules(options)` is exported, takes explicit `src`/`out`/
// `workingDir`/`exclude`/`requireCompilableHalves` (an explicit `absWorkingDir`, never an implicit cwd), returns the written
// artifacts, and the script body runs only when the file is invoked (`import.meta.url === argv[1]`). The build emits this
// same file to `dist/bin/build-modules.mjs` and exposes it as the `provident-build-modules` bin and the
// `provident-electron/build` subpath, so a downstream no longer re-implements it.
//
// **NO MODULES IS NOT AN ERROR**: the directory may not exist yet, and the build says so rather than failing.
import {existsSync, readFileSync, readdirSync, rmSync, mkdirSync, statSync, writeFileSync, realpathSync} from 'node:fs'
import { join, resolve } from 'node:path'
import {fileURLToPath, pathToFileURL} from 'node:url'

/** **THE FOUNDATION BUILD'S ONE EXCLUSION** (`D-439`): `src/modules/demo` is the SAMPLE module — the stage pages, the
 *  gutter card, `pane-a` and `pane-inspector` — and a downstream foundation app must have nothing to uninstall, so the
 *  `foundation` artifact set ships the operator's `menus` module and the app's own modules, never the sample. **THE
 *  SOURCE STAYS**: the sample is authored, tested and useful; it is simply not in this build's seed set.** The flag is
 *  `PROVIDENT_BUILD=foundation` (what `npm run build:foundation` sets) or `--foundation` on the script. */
export const FOUNDATION_EXCLUDED = new Set(['demo'])

const log = (line) => console.log(`[build-modules] ${line}`)

/**
 * Bundle every `<workingDir>/<src>/<name>/index.ts` into `<workingDir>/<out>/<name>.json`.
 *
 * @param {object} [options]
 * @param {string} [options.src] relative to `workingDir` (default `src/modules`).
 * @param {string} [options.out] relative to `workingDir` (default `dist/modules`).
 * @param {string} [options.workingDir] the app root (default `process.cwd()`), passed to esbuild as `absWorkingDir`.
 * @param {Iterable<string>} [options.exclude] extra module names to leave out beside the foundation sample.
 * @param {boolean} [options.foundation] exclude the sample (`PROVIDENT_BUILD=foundation` by default).
 * @param {boolean} [options.requireCompilableHalves] compile each `entry`/`client` string (default true) — a template-literal
 *   escaping slip is then a BUILD failure naming the half, not a stderr boot line (the consumer's guard, adopted).
 * @returns {Promise<Array<{name: string, artifact: string, bytes: number}>>}
 */
export async function buildModules({
  src = 'src/modules',
  out = 'dist/modules',
  workingDir = process.cwd(),
  exclude = [],
  foundation = process.env.PROVIDENT_BUILD === 'foundation',
  requireCompilableHalves = true,
} = {}) {
  const sourceDir = resolve(workingDir, src)
  const outDir = resolve(workingDir, out)
  const tmp = join(outDir, '.build')
  const omitted = new Set([...(foundation ? FOUNDATION_EXCLUDED : []), ...exclude])

  rmSync(outDir, { recursive: true, force: true })
  mkdirSync(tmp, { recursive: true })

  if (!existsSync(sourceDir)) {
    log(`no ${src} — nothing to bundle`)
    rmSync(tmp, { recursive: true, force: true })
    return []
  }

  const names = readdirSync(sourceDir).filter((name) => {
    try {
      return statSync(join(sourceDir, name, 'index.ts')).isFile()
    } catch {
      return false
    }
  }).filter((name) => !omitted.has(name))

  if (foundation) log(`foundation build — excluded: ${[...FOUNDATION_EXCLUDED].join(', ') || '(none)'}`)

  if (names.length === 0) {
    log(`${src} holds no <name>/index.ts — nothing to bundle`)
    rmSync(tmp, { recursive: true, force: true })
    return []
  }

  const written = []
  for (const name of names) {
    const entry = join(sourceDir, name, 'index.ts')
    // **THE ONE IMPORT IS DYNAMIC** so this file can be imported without esbuild present (a caller that never builds does not
    // pay for it), and the bin can answer a missing esbuild with a sentence instead of `ERR_MODULE_NOT_FOUND`.
    const { build } = await loadEsbuild()
    const bundled = await build({
      entryPoints: [entry],
      absWorkingDir: workingDir,
      bundle: true,
      write: false,
      format: 'esm',
      platform: 'node',
      target: 'node20',
    })
    const text = bundled.outputFiles?.[0]?.text
    if (typeof text !== 'string' || text === '') throw new Error(`[build-modules] ${entry}: esbuild produced no output`)
    // THE TEMP FILE IS HOW A BUNDLED ESM MODULE IS LOADED: `import()` needs a path, and the artifact must be the DEFAULT
    // export's JSON, not the module namespace.
    const temp = join(tmp, `${name}.mjs`)
    writeFileSync(temp, text, 'utf8')
    const loaded = await import(`${pathToFileURL(temp).href}?v=${Date.now()}`)
    const manifest = loaded?.default
    if (manifest === null || typeof manifest !== 'object' || Array.isArray(manifest)) {
      throw new Error(`[build-modules] ${entry}: a module source's DEFAULT EXPORT must be its manifest object`)
    }
    // **THE HALF-COMPILE GUARD** (the consumer's, adopted — FR-20 §1a). Both halves are strings the host compiles at boot; a
    // escaping slip that turns into a real newline used to be a silent stderr line. Compile them here and fail by name.
    if (requireCompilableHalves) {
      for (const half of ['entry', 'client']) {
        const source = manifest[half]
        if (typeof source !== 'string' || source === '') continue
        try {
          new Function(`"use strict"; return (${source});`)
        } catch (error) {
          throw new Error(
            `[build-modules] ${name}: the ${half} half does not compile — ${error instanceof Error ? error.message : String(error)}`,
          )
        }
      }
    }
    const artifact = join(outDir, `${name}.json`)
    writeFileSync(artifact, JSON.stringify(manifest), 'utf8')
    const bytes = readFileSync(artifact, 'utf8').length
    written.push({ name: String(manifest.name ?? name), artifact, bytes })
    log(`wrote ${artifact} — ${bytes} bytes, name '${String(manifest.name ?? name)}'`)
  }

  rmSync(tmp, { recursive: true, force: true })
  return written
}

/** Resolve esbuild from the caller's install (the app's, or the foundation's own dev install). */
async function loadEsbuild() {
  try {
    return await import('esbuild')
  } catch (error) {
    throw new Error(
      '[build-modules] esbuild is not installed — add `esbuild` to the app\'s devDependencies ' +
        '(the module build compiles each module source), or call buildModules() from a context where it resolves. ' +
        `Underlying: ${error instanceof Error ? error.message : String(error)}`,
    )
  }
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
  await buildModules({ foundation: process.env.PROVIDENT_BUILD === 'foundation' || process.argv.includes('--foundation') })
}
