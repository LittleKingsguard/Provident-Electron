// tests/e2e/module-parity/ts-hooks.mjs — THE TEST-ONLY RESOLVER for the parity host's Node boot.
//
// The host is a TypeScript file run directly by `node` (the project's source imports use `.js` specifiers that name
// `.ts` files, and `module-contract.ts` imports `package.json`). Node's own type stripping handles the syntax; these
// two hooks only close those two resolution gaps, and nothing in `src/**` is rewritten or mocked. The parity host is a
// PROCESS boot whose subject is the store arm, so it must import the REAL executor, channel and seam — this is the
// smallest lawful way to do that without a second build of the app.
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export async function resolve(specifier, context, next) {
  if (specifier.endsWith('.js') && context.parentURL !== undefined) {
    const url = new URL(specifier, context.parentURL)
    const ts = new URL(url.href.replace(/\.js$/, '.ts'))
    if (existsSync(fileURLToPath(ts))) return { url: ts.href, shortCircuit: true }
  }
  return next(specifier, context)
}

export async function load(url, context, next) {
  // `module-contract.ts` reads the build's version from `package.json`; Node's ESM loader wants an import attribute.
  // The host supplies the file's own bytes as JSON, so the import is the source's and no attribute is invented in it.
  if (url.endsWith('.json')) {
    return { format: 'json', source: readFileSync(fileURLToPath(url), 'utf8'), shortCircuit: true }
  }
  return next(url, context)
}
