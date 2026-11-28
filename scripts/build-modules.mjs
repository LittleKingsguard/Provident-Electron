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
// **NO MODULES IS NOT AN ERROR**: the directory may not exist yet, and the build says so rather than failing.
import { build } from 'esbuild'
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const SRC = 'src/modules'
const OUT = 'dist/modules'
const TMP = join(OUT, '.build')

rmSync(OUT, { recursive: true, force: true })
mkdirSync(TMP, { recursive: true })

if (!existsSync(SRC)) {
  console.log('[build-modules] no src/modules — nothing to bundle')
  process.exit(0)
}

const names = readdirSync(SRC).filter((name) => {
  try {
    return statSync(join(SRC, name, 'index.ts')).isFile()
  } catch {
    return false
  }
})

if (names.length === 0) {
  console.log('[build-modules] src/modules holds no <name>/index.ts — nothing to bundle')
  rmSync(TMP, { recursive: true, force: true })
  process.exit(0)
}

for (const name of names) {
  const entry = join(SRC, name, 'index.ts')
  const bundled = await build({
    entryPoints: [entry],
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
  const temp = join(TMP, `${name}.mjs`)
  writeFileSync(temp, text, 'utf8')
  const loaded = await import(`${pathToFileURL(join(process.cwd(), temp)).href}?v=${Date.now()}`)
  const manifest = loaded?.default
  if (manifest === null || typeof manifest !== 'object' || Array.isArray(manifest)) {
    throw new Error(`[build-modules] ${entry}: a module source's DEFAULT EXPORT must be its manifest object`)
  }
  const artifact = join(OUT, `${name}.json`)
  writeFileSync(artifact, JSON.stringify(manifest), 'utf8')
  const bytes = readFileSync(artifact, 'utf8').length
  console.log(`[build-modules] wrote ${artifact} — ${bytes} bytes, name '${String(manifest.name ?? name)}'`)
}

rmSync(TMP, { recursive: true, force: true })
