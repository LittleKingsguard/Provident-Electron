// tests/focus-isolation.test.ts — **THE TEST LEGS RUN ON THEIR OWN DISPLAY** (`D-489`). A boot inherits `DISPLAY`; with the
// person's desktop display, the app's one window is created with `show` absent (Electron's focused show) and takes the
// keyboard from whatever they were working in. The fix is not a window option — the app-shell design states `show` absent
// and no option beyond the title-bar pair — but the HARNESS: every test/leg command runs under `xvfb-run -a`, so its
// instances live on a virtual display and cannot touch the person's focus. This row pins the wrapper on every spawning
// script and pins the app's window literal back to the design (no `show:false`, no test-only focus flag).
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const pkg = JSON.parse(readFileSync(fileURLToPath(new URL('../package.json', import.meta.url)), 'utf8')) as {
  scripts?: Record<string, string>
}

const SPAWNING_SCRIPTS = ['test', 'battery', 'divergence', 'ui', 'panes', 'crossings'] as const

describe('D-489 · the test instances live on their own display', () => {
  it('FI-1 — every spawning test/leg script runs under `xvfb-run -a`', () => {
    for (const name of SPAWNING_SCRIPTS) {
      const script = pkg.scripts?.[name]
      expect(script, `package.json has no '${name}' script`).toBeDefined()
      expect(script, `'${name}' must run on a virtual display, or its boot takes the person's focus`).toContain('xvfb-run -a')
    }
  })

  it('FI-2 — the app’s window literal is the design’s: no `show:false` and no test-only focus flag', () => {
    const main = readFileSync(fileURLToPath(new URL('../src/main/main.ts', import.meta.url)), 'utf8')
    expect(main, 'the app-shell design forbids a `show` option; the isolation belongs to the harness').not.toMatch(/show\s*:\s*false/)
    expect(main, 'no test-only window flag is added to the app').not.toContain('--provident-no-focus')
  })
})
