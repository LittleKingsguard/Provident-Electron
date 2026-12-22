// tests/e2e/service-quit/service-quit.test.ts — **THE UNHOOKED EXIT'S END-TO-END ROW** (`D-605`, FR-27 §2): a child the host
// spawned from a module's `lifecycle` is GONE after the stdio client closes, because the client-close arm now runs the same
// inverse the `will-quit` hook does. One row, `SQ-1`, one boot.
//
// WHAT IT MEASURES. The 0.4.0 defect was not that the hook was wrong — the window path stopped the child every time — but
// that `process.stdin`'s end/error arms called `app.exit(0)`, which runs neither `before-quit` nor `will-quit`, so a scripted
// session's service was orphaned. The row therefore starts a REAL service (a declared `sleep`), proves it is running, closes
// the transport, and proves the process is gone over a bounded window. The row's subject is the PROCESS BOUNDARY, not the
// module's API: the child's own pid is the witness.
//
// THE POLICY IS COMPUTED, NOT GUESSED. The service must be enabled AND approved before the install can start it, so this file
// asks `effectiveService` for the digest of the same declaration the module will carry, writes `provident-services.json`
// into the scratch profile BEFORE the boot (the file is boot-read), and then installs the module. The digest import is the
// test's own coupling to the effective-config rule; the boot, the install, the spawn, the close and the reap are all external.
//
// THE HARNESS IS THE EXTRACTED SPAWNING BATTERY'S (`AN-20`): the host-wide lock, the reap with a zero proof, the artifact
// ensure, the scratch profile and the stdio transport. A `DISPLAY` is a prerequisite and never a skip (D-30, D-40).

import { execFileSync } from 'node:child_process'
import { rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
  ROW_MS, boot, call, liveBootReleases, livePids, makeProfile, reap, scratchProfiles, sleep, statusOf, tail, type Boot,
} from '../harness/live-boot.js'
import { effectiveService } from '../../../src/main/modules/service-config.js'

const MODULE = 'svc-quit'
const SERVICE = 'hold'
/** The sleep's own unique argument — the witness this file reads off the process table. **UNIQUE PER RUN** so a stale child
 *  from an earlier failed run can never be read as this run's: the row asserts one exact pid is gone, and a reused mark would
 *  let a survivor or a stranger decide the answer. */
const MARK = `60.${String(process.pid)}`
const DECLARATION = {
  name: SERVICE,
  endpoint: 'http://127.0.0.1:9',
  lifecycle: { command: '/bin/sleep', args: [MARK] },
}

/** Every pid whose command line carries the unique sleep argument; the service spawns it without a shell, so the match is
 *  the child itself and never a parent's argument list. */
function witnesses(): number[] {
  const table = execFileSync('ps', ['-eo', 'pid=,args='], { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 })
  return table.split('\n').flatMap((line) => {
    const at = line.indexOf(MARK)
    if (at < 0) return []
    const pid = Number(line.slice(0, at).trim().split(/\s+/u)[0])
    return Number.isSafeInteger(pid) && pid > 0 ? [pid] : []
  })
}
async function waitFor(check: () => boolean, boundMs: number): Promise<boolean> {
  const until = Date.now() + boundMs
  while (Date.now() < until) {
    if (check()) return true
    await sleep(100)
  }
  return check()
}

let booted: Boot | null = null

beforeAll(async () => {
  const profile = makeProfile('service-quit')
  const effective = effectiveService(MODULE, DECLARATION as never, { enabled: true } as never).effective
  if (effective === undefined) throw new Error('PREREQUISITE — the declared service must resolve an effective config.')
  writeFileSync(
    join(profile, 'provident-services.json'),
    `${JSON.stringify({ version: 1, services: { [MODULE]: { [SERVICE]: { enabled: true, approved: effective.digest } } } }, null, 2)}\n`,
    { encoding: 'utf8', mode: 0o600 },
  )
  booted = await boot(profile)
}, ROW_MS)

afterAll(async () => {
  let failure: Error | null = null
  if (booted !== null) {
    try {
      await booted.stop()
    } catch (error) {
      failure = error instanceof Error ? error : new Error(String(error))
    }
    booted = null
  }
  const report = reap([...scratchProfiles], [...livePids])
  for (const dir of scratchProfiles.splice(0)) {
    try {
      rmSync(dir, { recursive: true, force: true })
    } catch {
      /* best effort; the report below is the guarantee */
    }
  }
  for (const release of liveBootReleases.splice(0)) {
    try {
      release()
    } catch {
      /* a release that threw has still run its own removal */
    }
  }
  if (failure !== null) throw failure
  if (report.survivors.length > 0) {
    throw new Error(
      `service-quit teardown: ${report.survivors.length} process(es) SURVIVED ${report.passes} SIGKILL sweep(s):\n` +
        report.survivors.map((row) => `  pid ${row.pid} (ppid ${row.ppid}) ${row.args}`).join('\n'),
    )
  }
})

describe('service-quit — the unhooked exit runs the service inverse (D-605, FR-27 §2)', () => {
  it('SQ-1 — a service the host spawned is gone after the stdio client closes', async () => {
    if (booted === null) {
      throw new Error('PREREQUISITE ERROR — no boot stands: `beforeAll` did not reach a handshake (D-74). This is a RED and never a skip.')
    }
    const installed = await call(booted.client, 'module.install', {
      name: MODULE,
      version: '1.0.0',
      source: JSON.stringify({ name: MODULE, version: '1.0.0', capabilities: { services: [DECLARATION] } }),
    })
    expect(installed.ok, `module.install answered as a throw rather than a value: ${installed.text}`).toBe(true)
    expect(statusOf(installed), `the module must install so its service can start: ${installed.text}`).toBe('installed')
    const started = await waitFor(() => witnesses().length > 0, 20_000)
    expect(started, `SQ-1 PREREQUISITE — the host must have spawned the declared service (no pid carried \`${MARK}\` over the bound).`).toBe(true)
    const pids = witnesses()
    // **THE STDIN PIPE ENDS; THE APP ENDS THROUGH ITS OWN ARM** (`D-605`): the client is the process boundary, and the row
    // reads the process table after it, not a log line. The harness's `endInput` ends the pipe WITHOUT the SIGKILL its
    // `client.close()` also sends, because that kill would preempt the very arm this row measures.
    booted.endInput()
    const gone = await waitFor(() => pids.every((pid) => witnesses().indexOf(pid) < 0), 20_000)
    expect(
      gone,
      `SQ-1 — the spawned child (pid ${pids.join(', ')}) must be GONE after the client closes: the unhooked exit skipped will-quit and orphaned it in 0.4.0. App trace tail:\n${tail(booted.trace(), 20)}`,
    ).toBe(true)
  }, 60_000)
})
