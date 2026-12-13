// scripts/emit-bin.mjs — **THE CALLABLE BUILD'S BIN** (FR-20 §1a; `D-536`).
//
// `scripts/build-modules.mjs` is the one module build. The package ships the SAME file at
// `dist/bin/build-modules.mjs`, exposed as `bin: { "provident-build-modules": … }` and as the
// `provident-electron/build` subpath, with a shebang added (a linked bin needs one) and the
// executable bit set. There is no second build to drift: the emitted bytes are a copy.
import { chmodSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const SRC = join(ROOT, 'scripts', 'build-modules.mjs')
const OUT = join(ROOT, 'dist', 'bin', 'build-modules.mjs')
const SHEBANG = '#!/usr/bin/env node\n'

const source = readFileSync(SRC, 'utf8')
const body = source.startsWith('#!') ? source.replace(/^#![^\n]*\n/, '') : source
mkdirSync(dirname(OUT), { recursive: true })
writeFileSync(OUT, `${SHEBANG}${body}`, 'utf8')
chmodSync(OUT, 0o755)
console.log(`[emit-bin] wrote ${OUT}`)
