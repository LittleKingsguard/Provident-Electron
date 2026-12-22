// src/main/quit.ts — **THE UNHOOKED EXIT'S ONE INVERSE** (`D-605`, FR-27 §2). `app.exit(code)` runs neither `before-quit` nor
// `will-quit`, and two paths leave that way: the stdio transport's client-close arms (`process.stdin` end/error) and the fatal
// catch around `main()`. Both must stop every supervised child before the process ends, exactly as the `will-quit` hook does,
// and exactly once — a second call is a no-op because the first already owns the exit.
//
// The function is dependency-injected so the ordering is a unit row and the wiring is one line at each call site: `stopAll` is
// `stopAllServices` in the app (every live supervisor stops inside its own grace) and `exit` is `app.exit`. A stop that
// REJECTS still exits: a failing shutdown must not wedge the process it was asked to end.
export function createStopThenExit(
  stopAll: () => Promise<void>,
  exit: (code: number) => void,
): (code: number) => void {
  let exiting = false
  return (code: number): void => {
    if (exiting) return
    exiting = true
    void stopAll().then(
      () => { exit(code) },
      () => { exit(code) },
    )
  }
}
