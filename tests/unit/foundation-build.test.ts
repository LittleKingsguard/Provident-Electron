// tests/unit/foundation-build.test.ts — **THE FOUNDATION BUILD'S CENSUS** (`D-439`): the distribution that ships
// without the sample module. UNMARKED and GATING (`D-40`).
//
// WHAT IS DRIVEN: the build's own declarations — the package scripts, the module build's flag/exclusion and the
// foundation build's artifact verdict. The ARTIFACT SET itself is measured by `npm run build:foundation`, which reads
// `dist/modules` back and fails by name; this row keeps the names and the wiring from drifting.
import { existsSync, readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

const pkg = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')) as {
  readonly scripts: Record<string, string>
}
const moduleBuild = readFileSync(new URL('../../scripts/build-modules.mjs', import.meta.url), 'utf8')
const foundationBuild = readFileSync(new URL('../../scripts/build-foundation.mjs', import.meta.url), 'utf8')

describe('the production foundation build (`D-439`)', () => {
  it('FB-1 · THE SAMPLE IS EXCLUDED BY NAME, THE MENUS AND WORKSPACE MODULES ARE REQUIRED, AND BOTH SCRIPTS STAND', () => {
    expect(pkg.scripts['build:foundation'], 'the package has the foundation build').toBe('node scripts/build-foundation.mjs')
    expect(pkg.scripts['start:foundation'], 'and a launch that builds it first').toBe('npm run build:foundation && electron .')
    expect(moduleBuild, 'the module build reads the foundation flag').toContain("process.env.PROVIDENT_BUILD === 'foundation'")
    expect(moduleBuild, 'and the sample is the one excluded name').toMatch(/FOUNDATION_EXCLUDED = new Set\(\['demo'\]\)/)
    expect(foundationBuild, 'the foundation build reads the artifacts back').toContain("readdirSync(dir)")
    expect(foundationBuild, 'and refuses a present demo artifact').toContain("artifacts.includes('demo')")
    expect(foundationBuild, 'and a missing menus artifact').toContain("artifacts.includes('menus')")
    expect(foundationBuild, 'and a missing workspace artifact (the pane/zone management, `D-474`)').toContain("artifacts.includes('workspace')")
    expect(foundationBuild, 'and a missing tiles artifact (the tile layout the demo depends on, `D-510`)').toContain("artifacts.includes('tiles')")
  })

  it('FB-2 · THE SAMPLE AND THE TWO FOUNDATION MODULES STAND IN THE SOURCE — the exclusion is the distribution\'s, not a deletion', () => {
    expect(existsSync(new URL('../../src/modules/demo/index.ts', import.meta.url)), 'the sample source stays authored').toBe(true)
    expect(existsSync(new URL('../../src/modules/menus/index.ts', import.meta.url)), 'the operator module the foundation ships').toBe(true)
    expect(existsSync(new URL('../../src/modules/workspace/index.ts', import.meta.url)), 'the pane/zone management the foundation ships (`D-474`)').toBe(true)
    expect(existsSync(new URL('../../src/modules/tiles/index.ts', import.meta.url)), 'the tile layout the demo depends on (`D-510`)').toBe(true)
  })
})
