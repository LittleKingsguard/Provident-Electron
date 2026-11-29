# L3 — `harness`: the spawning battery's five instruments, and the two reapers that need no hook

- **Layer:** L3 · **Module:** `harness` · **Unit:** `modularity` · **Branch:** `main` · **Rev:** 1 — **NEW**: the map names `tests/e2e/harness/` as this module's path and no page stood for it. The instruments were extracted from `module-executor.test.ts` by `CH-23` (`AN-20`) and extended by `D-334` (`AN-34`).
- **Inputs:** `tests/e2e/harness/live-boot.ts` by site; `strata/records/modularity-cleanup.md`'s `AN-20` (the extraction) and `AN-34` (the leak); `D-74` (the reap with a zero proof), `D-94` (the host-wide lock), `D-325` (one session per process fact), `D-334` (the reapers).
- **Write scope:** `tests/e2e/harness/` (this module's map row); `src/**` and the built bundle are the batteries' subjects · **Status:** LANDED — the five instruments and the two reapers stand; `tests/e2e/harness/reaper.test.ts` (`M-35`) drives the reapers, and every spawning battery is their user.

## 1. The subject

- **ONE HARNESS FOR EVERY SPAWNING BATTERY** (`AN-20`): a boot of the built bundle needs the same five instruments, and a second battery with a second copy would carry a third. The harness asserts nothing, names no row and knows no module; a battery imports it and keeps only its profile seed, its module sources and its rows.
- **THE FIVE INSTRUMENTS**: the host-wide **lock** (`D-94`, one live boot at a time — the contention is the machine's, never a port or a profile); the **reap** with a survivor proof (`D-74`); the **artifact ensure** (the built bundle, or `npm run build` under the lock); the **bounded waits** (a boot that publishes a failure is reported at once, a boot that is merely slow is polled inside a stated bound); and the **scratch profile + stdio transport** the handshake rides.
- **THE CONTRACT A CALLER KEEPS**: take the lock **before** `ensureArtifacts` (`boot()` does both); **prove the tree gone** before releasing the lock; never skip a boot for a missing `DISPLAY` — the harness throws with the prerequisite named, and a red is the honest reading (`D-30`, `D-40`).

## 2. The leak the exit net cannot reach, and its two reapers (`AN-34`, `D-334`)

- **THE FAULT, MEASURED**: a vitest row timeout aborts the file and tears the worker down **without** `afterAll`; the `process.on('exit')` net does not run on a SIGKILL, so a timed-out boot's Electron tree and scratch profile survived — **120 MB for 30 minutes** — with the lock's owner file beside it. The lock recovers on the next run by its own stale-holder arm; **the tree does not**, because nothing named the profile.
- **THE OWNER MARKER AND THE SWEEP**: every profile carries `.harness-owner` = `pid since`. `sweepStaleProfiles()` runs at the top of every `boot()`, reads each `provident-*` profile's marker, and **reaps an orphan** — an owner that is not alive, or a marker older than six hours (a reused PID) — by the harness's own `membership`, then removes the directory. **A LIVE OWNER IS NEVER TOUCHED**, and a markerless directory is not this harness's to reap.
- **THE PER-BOOT WATCHDOG**: a detached, unref'd `node` watches the **worker's** PID. When it is gone it kills the child by PID, `pkill -9 -f <profile>` for the descendants, removes the profile, and **releases the lock only when its owner file names the dead worker**. The profile travels base64-encoded, so the watcher's own command line cannot match the pattern it kills; it self-terminates after two hours; `stop()` kills it on the normal path and the exit net kills its siblings.
- **WHAT IT DOES NOT DO**: it does not make a timed-out row green (the abort is vitest's), and it does not replace the lock's stale-holder arm, which already recovered. It closes the leak the exit net cannot reach.

## 3. The battery

- **`tests/e2e/harness/reaper.test.ts` — `M-35`, UNMARKED and GATING** (`tests/e2e/**` is never marked, `D-30`). Its grain is the process: the sweep is driven over real directories in the temp root (an orphan with a dead owner; a live owner; a markerless foreign directory), and the watchdog over a **real** child under a **real dead parent** with a **real** lock. No Electron, no `DISPLAY`: this file proves the instruments, and the spawning batteries are their users.

```boundary-declared
{"unit":"modularity","layer":"L3","module":"harness","writes":[{"path":"docs/L3/harness/design.md","d":"D-334","why":"NEW — the harness module's page: the five instruments, the caller's contract, and the two reapers (the owner sweep and the per-boot watchdog) with what they do not do"},{"path":"tests/e2e/harness/live-boot.ts","d":"D-334","why":"the owner marker, `sweepStaleProfiles`, `WATCHDOG_SCRIPT`/`spawnWatchdog`, the boot-time sweep and the stop/exit watchdog cleanup","by":"L4"},{"path":"tests/e2e/harness/reaper.test.ts","d":"D-334","why":"`M-35` FILED and green: orphan-vs-live, markerless, and a real child under a dead parent with a real lock","by":"L4"}]}
```
