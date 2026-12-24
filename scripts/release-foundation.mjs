#!/usr/bin/env node
// scripts/release-foundation.mjs — **THE FOUNDATION PACKAGE'S RELEASE CHECK** (`D-532`). It builds the downstream artifact
// set (`build:foundation`: menus, tiles, workspace — NO demo), asks npm for the tarball it WOULD publish under the
// `files` whitelist, and refuses a pack that misses an artifact or carries a source/test/doc path. It never publishes:
// `npm publish --access public` is the operator's act, and the `prepack` script rebuilds the foundation for it.
//
// Run: node scripts/release-foundation.mjs
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const NPM = process.platform === 'win32' ? 'npm.cmd' : 'npm'
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'))

const REQUIRED = [
  'package.json',
  'README.md',
  'LICENSE',
  'dist/main/main.mjs',
  'dist/main/preload.cjs',
  'dist/main/standalone.mjs',
  'dist/main/battery-host.mjs',
  'dist/renderer/renderer.js',
  'dist/renderer/index.html',
  'dist/modules/menus.json',
  'dist/modules/tiles.json',
  'dist/modules/workspace.json',
  'dist/types/astral-contracts.d.ts',
  'dist/types/refusal.d.ts',
  'dist/types/module-manifest.d.ts',
  'dist/types/types.d.ts',
  'dist/types/module-broker.d.ts',
  'dist/types/tiles.d.ts',
  'dist/bin/build-modules.mjs',
  'dist/bin/preflight.mjs',
  'dist/bin/reset.mjs',
  'dist/bin/battery-harness.mjs',
  'docs/guides/modules.md',
  'docs/guides/auth.md',
  'docs/guides/forking.md',
  'docs/guides/services.md',
  'docs/guides/capability-bridge.md',
  'docs/guides/mcp-streams.md',
  'docs/guides/astral-parity.md',
]
const EXCLUDED = ['dist/modules/demo.json']
// **THE OPERATOR GUIDES ARE PACKED; THE DESIGN SCOPES ARE NOT** (`D-65`, `D-590`): `docs/guides` is the contract a
// consumer is told to read, so it ships; `docs/L1`–`docs/L3` are the layers' design scopes and stay in the source tree.
const EXCLUDED_PREFIXES = ['src/', 'tests/', 'scripts/', 'strata/', 'docs/L1/', 'docs/L2/', 'docs/L3/', 'archive/', 'demo/', 'gemma4 scenario tests/', 'node_modules/']

const fail = (lines) => {
  for (const line of lines) console.error(`  ✗ ${line}`)
  console.error('\nFOUNDATION RELEASE CHECK: FAILED — the tarball is not the foundation package.')
  process.exit(1)
}

console.log(`provident-electron@${pkg.version} — foundation release check\n`)

// ── 1. THE FOUNDATION BUILD (the downstream set; the demo excluded) ──────────────────────────────────────────────
console.log('· building the foundation artifact set (menus, tiles, workspace — no demo)')
execFileSync(NPM, ['run', 'build:foundation'], { cwd: ROOT, stdio: 'inherit' })

// ── 2. THE TARBALL npm WOULD PUBLISH (the files whitelist; no lifecycle runs) ───────────────────────────────────
let packed
try {
  const stdout = execFileSync(NPM, ['pack', '--dry-run', '--json', '--ignore-scripts'], {
    cwd: ROOT,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  const parsed = JSON.parse(stdout)
  packed = Array.isArray(parsed) ? parsed[0] : parsed
} catch (error) {
  fail([`npm pack --dry-run --json failed: ${error instanceof Error ? error.message : String(error)}`])
}
const paths = (packed.files ?? []).map((entry) => entry.path)

const missing = REQUIRED.filter((path) => !paths.includes(path))
const forbidden = paths.filter((path) => EXCLUDED.includes(path) || EXCLUDED_PREFIXES.some((prefix) => path.startsWith(prefix)))
const packProblems = []
if (pkg.name !== 'provident-electron') packProblems.push(`name is ${JSON.stringify(pkg.name)}, expected 'provident-electron'`)
if (!Array.isArray(pkg.files) || !pkg.files.includes('dist')) packProblems.push('`files` does not carry `dist`')
if (pkg.scripts?.prepack !== 'npm run build:foundation') packProblems.push('`prepack` is not `npm run build:foundation`')
if (pkg.types !== 'dist/types/module-manifest.d.ts') packProblems.push('`types` is not `dist/types/module-manifest.d.ts`')
if (pkg.exports?.['./types']?.types !== './dist/types/module-manifest.d.ts') {
  packProblems.push('`exports["./types"].types` does not resolve the published manifest declaration')
}
if (pkg.bin?.['provident-build-modules'] !== 'dist/bin/build-modules.mjs') {
  packProblems.push('`bin.provident-build-modules` does not name `dist/bin/build-modules.mjs`')
}
if (missing.length > 0) packProblems.push(`missing required artifact(s): ${missing.join(', ')}`)
if (forbidden.length > 0) packProblems.push(`forbidden path(s) in the tarball: ${forbidden.join(', ')}`)
if (packProblems.length > 0) fail(packProblems)

const bytes = Number(packed.size ?? 0)
console.log(`  ✓ tarball: ${packed.filename} — ${paths.length} file(s), ${String(bytes)} bytes packed / ${String(packed.unpackedSize ?? 0)} unpacked`)
console.log(`  ✓ required artifacts: ${REQUIRED.length}/${REQUIRED.length} present`)
console.log(`  ✓ the sample is absent; no source, test, script, corpus, design-scope or archive path is packed; the operator guides are`)
console.log(`  ✓ files whitelist: ${JSON.stringify(pkg.files)}`)
console.log(`  ✓ prepack: ${pkg.scripts.prepack}`)
console.log('\nFOUNDATION RELEASE CHECK: GREEN')
console.log('NOT PUBLISHED — the operator publishes with: npm publish --access public')
console.log('The `prepack` rebuilds the foundation on publish; the downstream takes the WHOLE dist/ tree.')
