// src/shared/refusal-printable.ts — **A REFUSAL THAT CROSSES A THROWING SEAM MUST PRINT** (D-80, `D-589`). The storeroom's JS
// crossing throws a plain `{status, message, log, address}`, so a host that logs `'… threw: ' + error` printed
// `[object Object]` and a whole unit's diagnosis was wrong. This is the ONE conversion both seams use: a non-Error refusal
// becomes an `Error` whose message names the status, the refusal's message (or its log lines) and the address; the original
// refusal rides as `.refusal` and `.cause`, so a caller that reads the object still has it. An `Error` and a primitive pass
// through unchanged — a throw of a string is already printable and is not ours to re-word.
export function renderableRefusal(error: unknown): unknown {
  if (error instanceof Error) return error
  if (error === null || typeof error !== 'object') return error
  const held = error as { status?: unknown; message?: unknown; log?: unknown; address?: unknown }
  const status = typeof held.status === 'string' && held.status !== '' ? held.status : 'refused'
  const logged = Array.isArray(held.log)
    ? held.log.map((entry) => (entry !== null && typeof entry === 'object' && typeof (entry as { message?: unknown }).message === 'string'
      ? (entry as { message: string }).message
      : String(entry))).join('; ')
    : ''
  const base = typeof held.message === 'string' && held.message !== ''
    ? held.message
    : typeof held.message === 'object' && held.message !== null
      ? JSON.stringify(held.message)
      : logged !== '' ? logged : 'no message'
  const address = held.address === undefined ? '' : ` at ${JSON.stringify(held.address)}`
  const wrapped = new Error(`the store refused (${status}): ${base}${address}`)
  ;(wrapped as { refusal?: unknown }).refusal = error
  ;(wrapped as { cause?: unknown }).cause = error
  return wrapped
}
