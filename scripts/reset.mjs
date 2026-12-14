// scripts/reset.mjs — **THE FRESH-PROFILE RESET WITH A CONTAINMENT GUARD** (FR-20 P2; `D-539`).
//
// The consumer's reset removes a profile directory, and a reset that `rm -rf`s any path it is handed is one typo from the
// home directory. The guard mirrors the census path check (`appCensusFrom`): the target must be a STRICT descendant of the
// app root — never the root itself, never `..`, never an absolute path outside it. A symlink TARGET is refused rather than
// followed; `rmSync` would unlink it, but a caller who means a link should say so.
//
// **CALLABLE**: `containmentProblem(root, target)`, `resetProfile({root, target, dryRun})`; the CLI takes the target.
import {existsSync, lstatSync, rmSync, realpathSync} from 'node:fs'
import { isAbsolute, relative, resolve } from 'node:path'
import {fileURLToPath, pathToFileURL} from 'node:url'

/** The refusal for a target outside the root's strict subtree, or `null` when it is contained. */
export function containmentProblem(root, target) {
  const rootDir = resolve(root)
  const targetDir = resolve(target)
  if (targetDir === '' || targetDir === rootDir) return 'the target is the app root itself'
  const relation = relative(rootDir, targetDir)
  if (relation === '' || relation.startsWith('..') || isAbsolute(relation)) return `the target is outside ${rootDir}`
  if (existsSync(targetDir) && lstatSync(targetDir).isSymbolicLink()) return 'the target is a symbolic link — refusing to follow it'
  return null
}

/**
 * Remove `target` after the containment check.
 * @returns {{removed: boolean, target: string, dryRun: boolean}}
 */
export function resetProfile({ root = process.cwd(), target, dryRun = false } = {}) {
  if (typeof target !== 'string' || target.trim() === '') throw new Error('[reset] a target is required — the profile directory to remove')
  const problem = containmentProblem(root, target)
  if (problem !== null) throw new Error(`[reset] refused: ${problem}`)
  const resolved = resolve(target)
  if (!dryRun) rmSync(resolved, { recursive: true, force: true })
  return { removed: !dryRun, target: resolved, dryRun }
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
  const dryRun = args.includes('--dry-run')
  const target = args.find((arg) => !arg.startsWith('--'))
  if (target === undefined) {
    console.error('usage: provident-reset <profile-dir> [--dry-run]   (the dir must be inside the app root)')
    process.exit(2)
  }
  try {
    const reading = resetProfile({ target, dryRun })
    console.log(`[reset] ${reading.dryRun ? 'would remove' : 'removed'} ${reading.target}`)
  } catch (error) {
    console.error(String(error instanceof Error ? error.message : error))
    process.exit(1)
  }
}
