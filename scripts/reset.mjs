// scripts/reset.mjs — **THE FRESH-PROFILE RESET WITH A CONTAINMENT GUARD** (FR-20 P2; `D-539`; named outside-root
// suppression `D-549`).
//
// The consumer's reset removes a profile directory, and a reset that `rm -rf`s any path it is handed is one typo from the
// home directory. The guard mirrors the census path check (`appCensusFrom`): the target must be a STRICT descendant of the
// app root — never the root itself, never `..`, never an absolute path outside it. A symlink TARGET is refused rather than
// followed; `rmSync` would unlink it, but a caller who means a link should say so.
//
// **A TEST PROFILE MAY LIVE IN TEMP, AND THE SUPPRESSION NAMES ITSELF** (`D-549`): `--allow-outside-root` admits an
// outside-root target, prints the admission, and still refuses the catastrophic set — `/`, the user's home, a one-segment
// path, and any target that CONTAINS the app root. The foundation's own harness uses OS-temp profiles (`mkdtempSync`), so
// option (a) is the framework's answer: an explicit, printed suppression rather than moving the harness under the root.
//
// **CALLABLE**: `containmentProblem(root, target, {allowOutsideRoot})`, `resetProfile({root, target, dryRun,
// allowOutsideRoot})`; the CLI takes the target.
import { existsSync, lstatSync, realpathSync, rmSync } from 'node:fs'
import { homedir } from 'node:os'
import { isAbsolute, relative, resolve, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

/** The refusal for a target the guard does not admit, or `null` when it is contained (or lawfully admitted by the flag). */
export function containmentProblem(root, target, { allowOutsideRoot = false } = {}) {
  const rootDir = resolve(root)
  const targetDir = resolve(target)
  if (targetDir === '' || targetDir === rootDir) return 'the target is the app root itself'
  if (existsSync(targetDir) && lstatSync(targetDir).isSymbolicLink()) return 'the target is a symbolic link — refusing to follow it'
  const relation = relative(rootDir, targetDir)
  if (relation !== '' && !relation.startsWith('..') && !isAbsolute(relation)) return null
  if (!allowOutsideRoot) return `the target is outside ${rootDir}`
  // **THE NAMED SUPPRESSION'S OWN FLOOR**: admitting an outside root never admits the catastrophic targets.
  if (targetDir === resolve('/')) return 'the target is the filesystem root'
  if (targetDir === resolve(homedir())) return "the target is the user's home directory"
  if (targetDir.split(sep).filter(Boolean).length < 2) return 'the target is a filesystem root or a one-segment path'
  const rootInsideTarget = relative(targetDir, rootDir)
  if (rootInsideTarget !== '' && !rootInsideTarget.startsWith('..') && !isAbsolute(rootInsideTarget)) {
    return 'the target contains the app root'
  }
  return null
}

/**
 * Remove `target` after the containment check.
 * @returns {{removed: boolean, target: string, dryRun: boolean, outsideRoot: boolean}}
 */
export function resetProfile({ root = process.cwd(), target, dryRun = false, allowOutsideRoot = false } = {}) {
  if (typeof target !== 'string' || target.trim() === '') throw new Error('[reset] a target is required — the profile directory to remove')
  const problem = containmentProblem(root, target, { allowOutsideRoot })
  if (problem !== null) throw new Error(`[reset] refused: ${problem}`)
  const resolved = resolve(target)
  const relation = relative(resolve(root), resolved)
  const outsideRoot = relation === '' || relation.startsWith('..') || isAbsolute(relation)
  if (!dryRun) rmSync(resolved, { recursive: true, force: true })
  return { removed: !dryRun, target: resolved, dryRun, outsideRoot }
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
  const allowOutsideRoot = args.includes('--allow-outside-root')
  const target = args.find((arg) => !arg.startsWith('--'))
  if (target === undefined) {
    console.error('usage: provident-reset <profile-dir> [--dry-run] [--allow-outside-root]')
    process.exit(2)
  }
  try {
    const reading = resetProfile({ target, dryRun, allowOutsideRoot })
    if (reading.outsideRoot) {
      console.log(`[reset] allowed outside the app root by --allow-outside-root (named suppression): ${reading.target}`)
    }
    console.log(`[reset] ${reading.dryRun ? 'would remove' : 'removed'} ${reading.target}`)
  } catch (error) {
    console.error(String(error instanceof Error ? error.message : error))
    process.exit(1)
  }
}
