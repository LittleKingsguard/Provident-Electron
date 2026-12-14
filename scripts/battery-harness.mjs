// scripts/battery-harness.mjs — **ONE BATTERY SKELETON, SHARED BY EVERY LEG** (FR-20 P3; `D-540`).
//
// The consumer's batteries each hand-roll `waitFor`/CDP/guards and three of seven remember `guardChild`. The foundation
// already owns the heavier harness (`electron-spawn`, `electron-ui`, `electron-divergence`, `battery-host`), so this is ONE
// skeleton over it, not a second:
//
//   const CAPABILITIES = declareCapabilities('divergence', { transport: 'stdio', dom: 'none', guard: 'child' })
//   …
//   const problems = capabilityViolation(CAPABILITIES, { transport: 'stdio', evaluates: 0, guarded: 1 })
//
// **A DECLARED CAPABILITY IS A CLAIM ABOUT WHAT RAN, AND A MISSING ONE FAILS — NEVER SKIPS.** `transport` is checked
// against the transport the scenario actually opened; `dom: 'cdp'` requires at least one page evaluate and `dom: 'none'`
// forbids one; `guard: 'child'` requires at least one child reachable by the parent-exit guard and `guard: 'none'` forbids
// one. A malformed declaration is refused at declare time, so a typo cannot silently weaken the claim.
import {realpathSync} from 'node:fs'
import {fileURLToPath} from 'node:url'

export const TRANSPORTS = ['stdio', 'http']
export const DOMS = ['none', 'cdp']
export const GUARDS = ['none', 'child']

/** Validate and declare one scenario's capabilities; prints the one canonical line. */
export function declareCapabilities(label, declaration) {
  if (typeof label !== 'string' || label.trim() === '') throw new Error('[battery] a scenario label is required')
  const held = declaration ?? {}
  for (const [key, allowed] of [['transport', TRANSPORTS], ['dom', DOMS], ['guard', GUARDS]]) {
    if (!allowed.includes(held[key])) {
      throw new Error(`[battery] ${label}: \`${key}\` must be one of ${allowed.join('|')} — got ${JSON.stringify(held[key])}`)
    }
  }
  const frozen = Object.freeze({ label, transport: held.transport, dom: held.dom, guard: held.guard })
  console.log(`[capabilities] ${label} transport=${frozen.transport} dom=${frozen.dom} guard=${frozen.guard}`)
  return frozen
}

/** Every disagreement between the declaration and what the scenario observed. An EMPTY array is the only pass. */
export function capabilityViolation(declaration, observed = {}) {
  const problems = []
  if (observed.transport !== undefined && observed.transport !== declaration.transport) {
    problems.push(`declared transport=${declaration.transport} but opened ${observed.transport}`)
  }
  const evaluates = Number(observed.evaluates ?? 0)
  if (declaration.dom === 'cdp' && evaluates < 1) problems.push('declared dom=cdp but performed 0 page evaluates')
  if (declaration.dom === 'none' && evaluates > 0) problems.push(`declared dom=none but performed ${evaluates} page evaluates`)
  const guarded = Number(observed.guarded ?? 0)
  if (declaration.guard === 'child' && guarded < 1) problems.push('declared guard=child but no spawned child is reachable by the parent-exit guard')
  if (declaration.guard === 'none' && guarded > 0) problems.push(`declared guard=none but ${guarded} spawned child(ren) are guarded`)
  return problems
}

/** The throwing form, for a caller with no failure counter. */
export function assertCapabilities(label, declaration, observed = {}) {
  const problems = capabilityViolation(declaration, observed)
  if (problems.length > 0) throw new Error(`[battery] ${label}: ${problems.join('; ')}`)
}

/** Poll a predicate until it answers truthy; a timeout is a NAMED failure, never a silent return. */
export async function waitFor(label, predicate, { timeoutMs = 30000, intervalMs = 100 } = {}) {
  const started = Date.now()
  for (;;) {
    let value
    try {
      value = await predicate()
    } catch {
      value = undefined
    }
    if (value) return value
    if (Date.now() - started >= timeoutMs) throw new Error(`[battery] ${label}: timed out after ${timeoutMs} ms`)
    await new Promise((resolve) => setTimeout(resolve, intervalMs))
  }
}

/** Kill a spawned child when the parent goes away, abruptly included. Idempotent. */
export function guardChild(child) {
  let stopped = false
  const stop = () => {
    if (stopped) return
    stopped = true
    try {
      child.kill('SIGKILL')
    } catch {
      /* already gone */
    }
  }
  process.once('exit', stop)
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.once(signal, () => {
    stop()
    process.exit(1)
  })
  return child
}

/** **THE BIN SHIM IS A SYMLINK** (`D-40`): `import.meta.url` is the real file while `process.argv[1]` is
 *  `node_modules/.bin/<name>` — a string compare never matches, so the shim runs nothing and exits 0. Compare realpaths. */
const isEntryPoint = () => {
  if (process.argv[1] === undefined) return false
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))
  } catch {
    return false
  }
}

if (isEntryPoint()) {
  console.log('battery-harness — import `declareCapabilities`/`capabilityViolation`/`waitFor`/`guardChild`; it has no CLI.')
}
