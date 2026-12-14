// scripts/emit-bin.mjs — **THE CALLABLE TOOLS' BINS** (FR-20 §1a/P2; `D-536`, `D-539`).
//
// The package ships the SAME tool files at `dist/bin/<name>.mjs`, exposed as `bin` entries and as
// `provident-electron/<name>` subpaths, with a shebang added (a linked bin needs one) and the
// executable bit set. There is no second build to drift: each emitted artifact is a copy.
import { chmodSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const SHEBANG = '#!/usr/bin/env node\n'
const TOOLS = ['build-modules', 'preflight', 'reset', 'battery-harness']

for (const tool of TOOLS) {
  const source = readFileSync(join(ROOT, 'scripts', `${tool}.mjs`), 'utf8')
  const body = source.startsWith('#!') ? source.replace(/^#![^\n]*\n/, '') : source
  const out = join(ROOT, 'dist', 'bin', `${tool}.mjs`)
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, `${SHEBANG}${body}`, 'utf8')
  chmodSync(out, 0o755)
  console.log(`[emit-bin] wrote ${out}`)
}
