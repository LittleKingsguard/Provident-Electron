import { defineConfig } from 'vitest/config'

/**
 * **TWO PROJECTS, AND WHY THE E2E ONE IS SERIAL** (`AN-54`, `D-411`): every live boot in `tests/e2e/**` takes the HOST-WIDE
 * lock (`/tmp/provident-electron-live-boot-*.lock`), and the suite used to start every file in its own worker — so the e2e
 * files queued against one lock and, on a loaded host, a later boot's wait ran past its bound (measured: three runs, each
 * red a different battery, each green standalone). **THE FIX IS A GROUPING, NEVER A RAISED BOUND**: the e2e files run ONE at
 * a time inside their own project (`fileParallelism: false`), so a boot never waits for another boot; the rest of the suite
 * keeps its parallelism.
 */
export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'suite',
          include: ['tests/**/*.test.ts'],
          // THE LIVE-BOOT BATTERIES ARE THE OTHER PROJECT'S (`AN-54`): a boot is the scarce thing, and its lock is host-wide.
          exclude: ['tests/e2e/**'],
          environment: 'node',
          poolOptions: { forks: { maxForks: 8 } },
        },
      },
      {
        test: {
          name: 'e2e',
          include: ['tests/e2e/**/*.test.ts'],
          environment: 'node',
          // **ONE BOOT AT A TIME** (`AN-54`): the lock is host-wide, so two files' boots in this project would queue against
          // it — the very wait this grouping removes.
          fileParallelism: false,
        },
      },
    ],
  },
})
