// scripts/check-published-types.mjs — **THE PUBLISHED UNIT'S DEPENDENCY GATE** (FR-20 §1a A2/A4; `D-536`).
//
// Runs after `tsc -p tsconfig.publish.json`. It reads the emitted `.d.ts` closure and refuses:
//   · any specifier that is not relative (`provident-ssr`, `provident-storeroom`, `package.json`, `node:*`, …);
//   · a leaf that omits a name the source leaf re-exports (the published names cannot drift at emission).
// The scan is over the ARTIFACT, not the source, so a transitive import that only appears after
// emission still fails here. The canonical list itself is pinned by `tests/unit/module-manifest.test.ts`.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const TYPES = join(ROOT, 'dist', 'types')
const LEAF = join(TYPES, 'module-manifest.d.ts')
const SOURCE_LEAF = join(ROOT, 'src', 'shared', 'module-manifest.ts')

const reExportedNames = (text) => {
  const names = []
  for (const match of text.matchAll(/export\s+type\s*\{([^}]*)\}/g)) {
    for (const raw of match[1].split(',')) {
      const name = raw.trim().replace(/\s+as\s+.*$/u, '')
      if (name !== '') names.push(name)
    }
  }
  return names
}

const fail = (lines) => {
  for (const line of lines) console.error(`  ✗ ${line}`)
  console.error('\nPUBLISHED TYPES CHECK: FAILED — the declaration unit is not dependency-free or has drifted.')
  process.exit(1)
}

if (!existsSync(LEAF)) fail([`${LEAF} is missing — the declaration build did not run`])

const files = readdirSync(TYPES).filter((name) => name.endsWith('.d.ts'))
const specifiers = []
for (const file of files) {
  const text = readFileSync(join(TYPES, file), 'utf8')
  for (const match of text.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)) specifiers.push({ file, specifier: match[1] })
}
const nonRelative = specifiers.filter(({ specifier }) => !specifier.startsWith('.'))
if (nonRelative.length > 0) {
  fail(nonRelative.map(({ file, specifier }) => `${file} imports ${JSON.stringify(specifier)} — only relative specifiers are published`))
}

const emitted = readFileSync(LEAF, 'utf8')
const expected = reExportedNames(readFileSync(SOURCE_LEAF, 'utf8'))
const missing = expected.filter((name) => !new RegExp(`\\b${name}\\b`).test(emitted))
if (missing.length > 0) fail([`module-manifest.d.ts is missing published name(s): ${missing.join(', ')}`])

console.log(`[check-published-types] ${files.length} declaration file(s), ${specifiers.length} relative import(s), ${expected.length} published name(s)`)
