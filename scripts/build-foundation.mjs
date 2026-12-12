// scripts/build-foundation.mjs — **THE PRODUCTION FOUNDATION BUILD** (`D-439`): the app as a downstream receives it.
//
// WHAT THIS IS. `npm run build` builds the app and every `src/modules/<name>` artifact. This script runs that SAME build
// with `PROVIDENT_BUILD=foundation`, which makes `scripts/build-modules.mjs` exclude the SAMPLE module (`src/modules/demo`)
// from `dist/modules` — so a fresh profile's seed carries the operator's `menus` module and the app's own modules, and
// **nothing about the demo is installed to uninstall**. **THE SOURCE IS UNTOUCHED**: the sample stays authored and tested;
// it is the distribution's artifact set that leaves it out.
//
// THE VERDICT IS MEASURED AT THE END, NOT CLAIMED: the artifact directory is read back, the demo's absence and the three
// FOUNDATION-OWNED members' presence (`menus` the operator surface, `workspace` the pane/zone management, `D-474`; `tiles`
// the tile layout the demo depends on, `D-510`) are required, and a missing or stale set fails the build by name. The normal build (`npm run build`) is unchanged and still
// ships the sample.
import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'
const built = spawnSync(npm, ['run', 'build'], {
  stdio: 'inherit',
  env: { ...process.env, PROVIDENT_BUILD: 'foundation' },
})
if (built.status !== 0) process.exit(built.status ?? 1)

const dir = join(process.cwd(), 'dist', 'modules')
const artifacts = existsSync(dir)
  ? readdirSync(dir).filter((file) => file.endsWith('.json')).map((file) => file.slice(0, -'.json'.length)).sort()
  : []
if (artifacts.includes('demo')) {
  throw new Error('[build-foundation] the demo artifact is in dist/modules — the foundation exclusion did not take')
}
if (!artifacts.includes('menus')) {
  throw new Error('[build-foundation] the menus artifact is missing — the foundation set has no operator surface')
}
if (!artifacts.includes('workspace')) {
  throw new Error('[build-foundation] the workspace artifact is missing — the foundation set has no pane/zone management')
}
if (!artifacts.includes('tiles')) {
  throw new Error('[build-foundation] the tiles artifact is missing — the foundation set has no tile layout')
}
console.log(`[build-foundation] artifact set: ${artifacts.join(', ')}`)
