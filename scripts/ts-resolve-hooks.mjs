// scripts/ts-resolve-hooks.mjs — **THE DIRECT-TS IMPORT RESOLVER FOR THE ELECTRON LEGS** (`D-530`). Node strips TypeScript,
// but it resolves a `./x.js` specifier literally; the repo's `nodenext` sources name the emitted `.js` beside a `.ts` file.
// This hook maps that pair, so a leg can import `src/shared/demo-envelope.ts` (and what it imports) without a build step.
// It is registered by `scripts/electron-divergence.mjs` before its dynamic TS imports; the app bundles are unaffected.
export async function resolve(specifier, context, nextResolve) {
  try {
    return await nextResolve(specifier, context)
  } catch (error) {
    if (specifier.endsWith('.js') && typeof context.parentURL === 'string' && context.parentURL.endsWith('.ts')) {
      return nextResolve(`${specifier.slice(0, -3)}.ts`, context)
    }
    throw error
  }
}
