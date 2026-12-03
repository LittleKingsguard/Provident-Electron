// tests/unit/vitest-config.test.ts — **THE SUITE'S OWN GROUPING** (`AN-54`, `D-411`): the live-boot files run in a project
// whose files never run concurrently, so no boot waits for another boot's host-wide lock. UNMARKED AND GATING (`D-40`).
//
// WHAT IT READS, AND WHY THE FILE AND NOT THE RUN: the subject IS the runner's configuration, and a row that drove 210 files
// to prove a scheduling property would be the battery measuring its own wall clock. The row parses the config's TEXT — a
// structure no runtime read can give back — and the falsifier drives the SAME comparator over a fabricated config, so the
// row can still fail.
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const CONFIG = 'vitest.config.ts'

interface Grouping {
  readonly projects: number
  readonly e2eInclude: string | null
  readonly e2eParallel: string | null
  readonly unitExcludesE2e: boolean
}

/** The comparator: what the file must say, read as the file says it. `null` is an absence and a red, never a skip. */
function groupingOf(text: string): Grouping {
  const projectBlocks = text.split('test: {').length - 1
  const e2eBlock = /name: 'e2e',[\s\S]*?\n\s*\}/.exec(text)?.[0] ?? null
  return {
    // ONE `projects` ARRAY with TWO elements: the split is the fact, so two `test: {` blocks are what is counted.
    projects: projectBlocks,
    e2eInclude: e2eBlock === null ? null : (/'tests\/e2e\/\*\*\/\*\.test\.ts'/.exec(e2eBlock)?.[0] ?? null),
    e2eParallel: e2eBlock === null ? null : (/fileParallelism: (true|false)/.exec(e2eBlock)?.[1] ?? null),
    unitExcludesE2e: /exclude: \['tests\/e2e\/\*\*'\]/.test(text),
  }
}

const OFFENDERS = (grouping: Grouping): string[] => {
  const out: string[] = []
  if (grouping.projects < 2) out.push('projects: the suite is NOT split')
  if (grouping.e2eInclude === null) out.push('e2e include: the live-boot pattern is absent')
  if (grouping.e2eParallel === null) out.push('e2e fileParallelism: never stated')
  else if (grouping.e2eParallel === 'true') out.push('e2e fileParallelism: true — the boots race the one lock')
  if (!grouping.unitExcludesE2e) out.push('suite exclude: the e2e files are not excluded from the parallel project')
  return out
}

describe('suite · the runner’s grouping (`AN-54`, `D-411`)', () => {
  it('VC-1 · THE E2E FILES ARE ONE PROJECT WHOSE FILES NEVER RUN CONCURRENTLY — the suite keeps its parallelism', () => {
    const text = readFileSync(join(ROOT, CONFIG), 'utf8')
    const grouping = groupingOf(text)
    expect(grouping.e2eInclude, 'the live-boot batteries are named by their directory').toBe("'tests/e2e/**/*.test.ts'")
    expect(grouping.e2eParallel, 'and their project states the one fact the lock needs').toBe('false')
    expect(grouping.unitExcludesE2e, 'while the parallel project excludes them, so no file is in both').toBe(true)
    expect(OFFENDERS(grouping), 'the real config is admitted whole').toEqual([])
  })

  it('VC-2 · THE FALSIFIER — the same comparator refuses a config that leaves the e2e files parallel, or one project', () => {
    // **THE FIXTURE MOVES THE CODE, NOT THE COMMENT**: the header quotes the old fact, so the replace is anchored to the
    // e2e project's own block — a fixture that edited a sentence would drive nothing.
    const broken = readFileSync(join(ROOT, CONFIG), 'utf8').replace(/(name: 'e2e',[\s\S]*?)fileParallelism: false/, '$1fileParallelism: true')
    expect(broken, 'the fixture really moved the fact, so the control drives the comparator').not.toBe(readFileSync(join(ROOT, CONFIG), 'utf8'))
    expect(OFFENDERS(groupingOf(broken)).join(' '), 'and the offender is NAMED').toContain('fileParallelism: true')
    const single = 'export default defineConfig({ test: { include: ["tests/**/*.test.ts"] } })'
    expect(OFFENDERS(groupingOf(single)).length, 'a suite with no projects reds by the split itself').toBeGreaterThan(0)
  })
})
