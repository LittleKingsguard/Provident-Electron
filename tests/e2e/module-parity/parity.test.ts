// tests/e2e/module-parity/parity.test.ts — `M-29`: THE TWO-HOST PARITY ROW, READ AT TWO PROCESS BOOTS
// (`docs/L1/modularity.md` §6 `M-29`; §4 `C-13`/`C-16`; `docs/L3/module-channel/design.md` §11; `D-342`).
//
// **WHY A TEST THAT SPAWNS A HOST INSTEAD OF ONE PROCESS THAT CONSTRUCTS BOTH.** `C-13` names the boundary with the
// parity: ONE store per host and never two in one process. The two arms are therefore two boots — `host.ts` under
// `main` and under `realm`, each of which throws on a second construction — and the row compares their printed
// readings. This is the row's own boot: it builds no BrowserWindow, holds no app profile and never touches the
// Electron leg; the host-wide lock is taken so the spawn does not contend with a live app battery (`D-94`), and the
// scratch directory each host prints is asserted GONE before the row is green (`D-74`).
//
// **THE REALM ARM REACHES ITS BINDINGS THROUGH THE PACKAGE NAME** (`FR-1` / 2.1.0; `D-340`): `initSync` from
// `@auspicion/provident-storeroom-js-wasm`, with the `.wasm` bytes as the host's input. No `node_modules` file is
// imported, and the glue module is named nowhere in this battery.
//
// AUTHORED AFTER the `D-30` sweep, so this file carries NO `strata:marked` marker and GATES (`D-40`). No row is skipped,
// marked or softened. **THE GRAIN IS THE THREE READINGS THE ROW NAMES, NOT THE WHOLE ENVELOPE**: the batch's per-entry
// arms are `M-11`'s (`tests/e2e/module-channel/`), and this row reads only that the SAME three mains answer the SAME
// three ways under the second host.
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { STOREROOM_DECLARED_SURFACE } from '../../../src/main/storeroom.js'
import { acquireLiveBoot, liveBootReleases } from '../harness/live-boot.js'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = join(here, '..', '..', '..')
const register = join(here, 'ts-register.mjs')
const host = join(here, 'host.ts')

interface ArmReading {
  readonly arm: 'main' | 'realm'
  readonly constructed: number
  readonly installed: string | null
  readonly members: readonly string[]
  readonly turn: number | null
  readonly entrySync: { readonly outcome?: string; readonly data?: unknown; readonly listener?: string } | null
  readonly entryAsync: { readonly outcome?: string; readonly data?: unknown; readonly listener?: string } | null
  readonly entryReject: { readonly outcome?: string; readonly data?: unknown; readonly listener?: string } | null
  readonly returned: Record<string, unknown> | null
  readonly failures: Record<string, unknown> | null
  readonly scratch: string
}

/** Run one arm in its own Node process and take its ONE JSON line. A non-zero exit or a missing line is a failure
 *  that prints the host's own stderr, so a red names the arm and the child's words rather than an empty parse. */
function boot(arm: 'main' | 'realm'): ArmReading {
  const run = spawnSync(process.execPath, ['--import', register, host, arm], {
    cwd: repoRoot,
    encoding: 'utf8',
    maxBuffer: 8 * 1024 * 1024,
  })
  if (run.status !== 0) {
    throw new Error(`M-29: the ${arm} host exited ${String(run.status)}: ${run.stderr || run.stdout || '(no output)'}`)
  }
  const lines = (run.stdout ?? '').split('\n').filter((line) => line.trim() !== '')
  const last = lines[lines.length - 1]
  if (last === undefined) throw new Error(`M-29: the ${arm} host printed no reading: ${run.stderr || '(no stderr)'}`)
  return JSON.parse(last) as ArmReading
}

let main: ArmReading
let realm: ArmReading

beforeAll(async () => {
  await acquireLiveBoot('module-parity M-29')
  main = boot('main')
  realm = boot('realm')
}, 120_000)

afterAll(() => {
  for (const release of [...liveBootReleases]) release()
})

describe('module-parity — M-29: the same module source and the same three readings under both hosts (`C-13`, `C-16`)', () => {
  it('P-1 — each host constructed ONE store, and both answer `C-16`\'s fifteen members', () => {
    expect(main.installed, 'the Node arm installed the module').toBe('installed')
    expect(realm.installed, 'the WebAssembly arm installed the SAME module source').toBe('installed')
    expect(main.constructed, 'one store per host, never two in one process').toBe(1)
    expect(realm.constructed, 'and the second host is one store too').toBe(1)
    expect(realm.members, 'the realm host answers the surface member for member').toEqual([...STOREROOM_DECLARED_SURFACE.members])
    expect(main.members, 'and the Node host answers the same list').toEqual(realm.members)
  })

  it('P-2 — the SAME three mains answer the SAME three ways: a return, a settled Promise, and a rejection', () => {
    expect(main.turn, 'the write composed one turn').toBe(1)
    expect(realm.turn, 'the same write composed one turn under the second host').toBe(1)
    expect(realm.entrySync, 'a plain return is the `return` arm with the value as its data').toEqual(main.entrySync)
    expect(realm.entryAsync, 'a resolved Promise is the SAME `return` arm, settled').toEqual(main.entryAsync)
    expect(realm.entryReject, 'a rejection is the `empty` arm, contained').toEqual(main.entryReject)
    expect(main.entrySync?.outcome, 'a plain return').toBe('return')
    expect(main.entrySync?.data, 'the entry\'s data IS the settled value').toEqual({ ok: 1 })
    expect(main.entryAsync?.outcome, 'a Promise-returning main half yields a value and NO refusal').toBe('return')
    expect(main.entryAsync?.data).toEqual({ ok: 2 })
    expect(main.entryReject?.outcome, 'a rejecting main half does not refuse the act').toBe('empty')
  })

  it('P-3 — the receipt carries the value under the handle and the failure as a DATUM, identically on both arms', () => {
    expect(realm.returned, 'the same `returnedValues` map under the realm host').toEqual(main.returned)
    expect(realm.failures, 'and the same `bodyFailures` datum').toEqual(main.failures)
    expect(main.returned, 'the sync handle\'s settled value').toMatchObject({ 'module:parity-module#sync': { ok: 1 } })
    expect(main.returned, 'and the async handle\'s').toMatchObject({ 'module:parity-module#async': { ok: 2 } })
    expect(main.returned, 'a rejecting body contributes NO returned value').not.toHaveProperty('module:parity-module#reject')
    expect(main.failures?.['module:parity-module#reject'], 'the rejection is the receipt\'s datum, keyed by the handle')
      .toMatchObject({ status: 'ListenerBodyRejected' })
  })

  it('P-4 — each host\'s scratch directory is GONE before the row is green', () => {
    expect(existsSync(main.scratch), 'the Node host reaped its profile').toBe(false)
    expect(existsSync(realm.scratch), 'and the realm host reaped its scratch').toBe(false)
  })
})
