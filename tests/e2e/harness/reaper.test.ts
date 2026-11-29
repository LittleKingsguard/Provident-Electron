// tests/e2e/harness/reaper.test.ts — `M-35`, the row `AN-34`'s fix files (`D-334`): **THE TWO INSTRUMENTS THAT RUN WITHOUT A
// HOOK** — the next run's orphan sweep and the per-boot watchdog. UNMARKED and GATING (`tests/e2e/**` is never marked, `D-30`).
//
// WHY THIS GRAIN: the fault is a process that outlives its worker, so a fake would measure a fake. The sweep is driven over
// real directories in the temp root; the watchdog is driven over a REAL child (`sleep`), a REAL dead parent PID and a REAL
// lock directory. No Electron, no DISPLAY: this file proves the instruments, and the spawning batteries are their users.
import { spawn, type ChildProcess } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterAll, describe, expect, it } from 'vitest'

import { PROFILE_MARKER, pidAlive, sleep, spawnWatchdog, sweepStaleProfiles } from './live-boot.js'

const scratch: string[] = []
const children: ChildProcess[] = []
afterAll(() => {
  for (const child of children.splice(0)) {
    try {
      child.kill('SIGKILL')
    } catch {
      /* already gone */
    }
  }
  for (const dir of scratch.splice(0)) {
    try {
      rmSync(dir, { recursive: true, force: true })
    } catch {
      /* best effort */
    }
  }
})

/** **A PID THAT CANNOT BE REUSED WHILE THIS FILE RUNS**: one past the kernel's `pid_max`. A just-exited `node`'s PID can be
 *  recycled by the very next spawn (the watcher or `sleep`), which would make the watchdog believe its "dead" worker is
 *  alive — measured as this row's flake. `pid_max + 1` is `ESRCH` for every `kill`, now and for the life of the machine. */
const deadPid = (): number => {
  let max = 4_194_304
  try {
    const read = Number(readFileSync('/proc/sys/kernel/pid_max', 'utf8').trim())
    if (Number.isSafeInteger(read) && read > 0) max = read
  } catch {
    /* the fallback is the common kernel default */
  }
  const pid = max + 1
  expect(pidAlive(pid), 'the fixture PID is past `pid_max`, so it can never be alive').toBe(false)
  return pid
}

/** A scratch profile named for the harness's sweep, carrying a marker naming `owner`. */
const orphanProfile = (owner: number): string => {
  const dir = mkdtempSync(join(tmpdir(), 'provident-reaper-test-'))
  scratch.push(dir)
  writeFileSync(join(dir, PROFILE_MARKER), `${owner} ${Date.now()}`)
  return dir
}

describe('AN-34 · the leak the exit net cannot reach (`D-334`)', () => {
  it('M-35(i) · THE SWEEP REAPS AN ORPHAN AND NEVER A LIVE OWNER — the owner marker is the criterion', () => {
    const orphan = orphanProfile(deadPid())
    const live = orphanProfile(process.pid)
    const swept = sweepStaleProfiles()
    expect(swept, 'the orphan is named as swept').toContain(orphan)
    expect(existsSync(orphan), 'and its directory is gone').toBe(false)
    expect(swept, 'a live owner is NEVER touched').not.toContain(live)
    expect(existsSync(live), 'and its directory stands').toBe(true)
    expect(readFileSync(join(live, PROFILE_MARKER), 'utf8'), 'with its marker intact').toContain(String(process.pid))
  })

  it('M-35(ii) · THE SWEEP IGNORES A MARKERLESS DIRECTORY — a foreign profile is not this harness\'s to reap', () => {
    const foreign = mkdtempSync(join(tmpdir(), 'provident-reaper-foreign-'))
    scratch.push(foreign)
    writeFileSync(join(foreign, 'something'), 'not ours')
    expect(sweepStaleProfiles(), 'a directory with no marker is not named').not.toContain(foreign)
    expect(existsSync(foreign), 'and it stands').toBe(true)
  })

  it('M-35(iii) · THE WATCHDOG KILLS A DEAD WORKER\'S TREE, RELEASES ITS LOCK AND REMOVES THE PROFILE — with no hook', async () => {
    // THE CHILD IS A REAL PROCESS the watchdog must kill; `sleep` is the simplest tree with no hooks of its own.
    const child = spawn('sleep', ['60'], { stdio: 'ignore' })
    children.push(child)
    const childPid = child.pid
    expect(typeof childPid, 'the fixture spawned').toBe('number')
    const parent = deadPid()
    const profile = orphanProfile(parent)
    const lock = mkdtempSync(join(tmpdir(), 'provident-reaper-lock-'))
    scratch.push(lock)
    const owner = join(lock, 'owner')
    writeFileSync(owner, `${parent} ${Date.now()} a fixture's boot`)
    // A profile the child "names" is not needed: the watcher kills by PID first and `pkill -f` after, and the profile is
    // removed outright. The lock is released only because its owner is the dead parent.
    const watcher = spawnWatchdog(parent, childPid as number, profile, lock, owner)
    try {
      // **WAIT FOR ALL THREE, NOT JUST THE CHILD** (a race the full suite exposed): the watcher kills the child first and
      // removes the profile and the lock after its `pkill`, so a row that stopped at the child's death read the profile
      // before the watcher had removed it. The loop is the assertion's own bound.
      const deadline = Date.now() + 30_000
      while ((pidAlive(childPid as number) || existsSync(profile) || existsSync(lock)) && Date.now() < deadline) await sleep(100)
      const detail =
        `child alive=${String(pidAlive(childPid as number))}, watcher alive=${String(pidAlive(watcher.pid ?? 0))}, ` +
        `watcher exit=${String(watcher.exitCode)}/${String(watcher.signalCode)}, profile=${String(existsSync(profile))}, lock=${String(existsSync(lock))}`
      expect(pidAlive(childPid as number), `the watchdog killed the dead worker's child (${detail})`).toBe(false)
      expect(existsSync(profile), 'and removed the profile').toBe(false)
      expect(existsSync(lock), 'and released the lock, because its owner was the dead worker').toBe(false)
    } finally {
      try {
        watcher.kill()
      } catch {
        /* already exited */
      }
      // The control is that the lock and the profile STOOD before the watcher fired (written immediately above) and that the
      // child was alive when it was handed over; a fixture that had already died could not prove the watcher did anything.
    }
  })
})
