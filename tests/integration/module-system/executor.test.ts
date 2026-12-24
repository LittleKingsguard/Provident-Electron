// tests/integration/module-system/executor.test.ts — THE L2 BATTERY for `module-system`: `U1`'s executor,
// driven at the integration grain through the surface `docs/L2/module-system/interface.md` §11 declares.
//
// AUTHORED AFTER the `D-30` sweep, so this file carries NO `strata:marked` marker and GATES (D-40).
//
// WHAT IT DRIVES, AND THE ONE THING IT DOES NOT DRIVE. One node process, one real `createProfileStore`
// instance (`src/main/storeroom.js` — the module surface `C-16` types the ctx's `store` member by, never a
// mock of it), the real `appVersion()` accessor out of `src/shared/module-contract.ts` (§8), a `log` sink
// that records, and a `sendRegistration` that records — the last being the seam to `module-channel`, which
// is `U3`'s and is never the subject here (§9, `D-308`). The executor is imported through `vi.importActual`,
// the ACTUAL module and never a mock: the specifier is not typechecked at this grain because
// `src/main/modules/` does not exist yet, and a static import of an absent file would red the
// `typecheck:tests` leg instead of reding the row (brief §6, `D-27`).
//
// **RED-FIRST, AND THE GRAIN IS STATED PLAINLY RATHER THAN SOFTENED** (`docs/L2/module-system/interface.md`
// §12, `D-40`, `D-30`): `src/main/modules/` and `src/shared/module-contract.ts` are both NEW at
// `docs/L1/modularity.md` §2, so every row below reds at this head for ONE absence — the executor — and no
// row's red is yet evidence about the behaviour it names. **A gating row that cannot green is evidence of
// nothing**, and this file does not pretend otherwise: each row names the behaviour it will measure and
// reds with a PREREQUISITE sentence that says the surface is absent. The day §11 lands, each row reds or
// greens on ITS OWN subject. **NO ROW IS SKIPPED, MARKED OR SOFTENED**, and no row asserts a figure another
// document owns (`D-43`).
//
// ONE ROW IS NOT A PREREQUISITE RED AND SAYS SO IN ITS OWN BODY (`I-2`): the CLIENT half's ctx is driven
// through `src/renderer/extensions.ts`'s router, which is the realm half's home AT THIS HEAD — so that row
// reds on the TREE (the replaced `ModuleCtx` carries SEVEN members, six of them retiring and FOUR of them
// stubs or unwired — `D-305`'s own figure — and none of the five §3 declares) and would green today if the
// replacement had landed, which is exactly the difference between a row that measures something and a row
// that measures an absence.
//
// WHAT THIS FILE REFUSES TO MEASURE, EACH WITH ITS OWNER: the batch, the per-listener entry, the fan-out
// and per-module containment are `module-channel`'s (`M-11`, `M-13`, `D-307`); the batch's WRITE TURN is the
// channel's, so a client half's `store` act is measured there and never here (`D-311`); the fourth admission
// refusal — a declaration claiming another author's address — needs `U2`'s registry and `U5`'s declared pane
// set (§5, `D-305`); the bundled table's first real in-tree module is `U7`'s (§2, `L1` §7 `OWED-3`); the graph
// phase's containment is `U4`'s (§6); host parity is `M-29`'s (`L1` §4 `C-13`); and the tool composition that
// publishes `module:<name>.<tool>` is `mcp-surface`'s (`tests/integration/mcp-surface/`, `L1` §3 `S-5`).
//
// **THE MAIN-HALF STORE'S PRECONDITION IS NAMED** (`I-8`/`I-15`/`I-16`, `D-467`): the host store is real at activation, so
// a main half's read/write and its own-data constraints are driven there; the REENTRANT arm is the same call with the
// host's `reentrant` flag armed, which is what a listener body's delivery looks like to the executor. The containment of
// a refusal inside a REAL firing remains the channel's row, not this one.
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { afterAll, describe, expect, it, vi } from 'vitest'

import { createProfileStore } from '../../../src/main/storeroom.js'
import { CapabilityRouter } from '../../../src/renderer/extensions.js'

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..')
/** **THE BUILD'S OWN VERSION, READ OFF ITS MANIFEST AND NEVER RE-SPELLED** (D-41: the site, not a literal).
 *  `I-6` holds §8's accessor to THIS reading and then judges `requires.app` against THIS reading, so a
 *  second literal or a second authority between the manifest and the resolver reds there (`D-26`, `D-44`). */
const BUILD_VERSION = String((JSON.parse(readFileSync(join(repoRoot, 'package.json'), 'utf8')) as { version?: unknown }).version ?? '')

/** **THE TWO PATHS THIS FILE NAMES, AND BOTH ARE `docs/L1/modularity.md` §2'S NEW PATHS** — the executor
 *  and the contract. They are specifiers and never imports, for the reason the header states. */
const EXECUTOR_SURFACE = '../../../src/main/modules/index.ts'
const CONTRACT_SURFACE = '../../../src/shared/module-contract.ts'

/** **THE ABSENCE SENTENCE, SAID ONCE**: every prerequisite red at this head is this one, and it names what
 *  lands it, so a reader never mistakes it for a defect in the battery. */
const ABSENT =
  'The executor is `U1`\'s to land (`docs/L1/modularity.md` §2, §3 `S-1`..`S-4`), and until it does this row\'s red ' +
  'is the ABSENCE and not a reading (docs/L2/module-system/interface.md §12, D-40). A gating row that cannot green ' +
  'is evidence of nothing, which is why the row says so in its own failure message rather than looking like a defect.'

// ---- reading the surface without trusting it -------------------------------
type Json = Record<string, unknown>
const asObject = (value: unknown): Json | null =>
  value !== null && typeof value === 'object' && !Array.isArray(value) ? (value as Json) : null
const asArray = (value: unknown): readonly unknown[] => (Array.isArray(value) ? value : [])
const str = (value: unknown): string | null => (typeof value === 'string' ? value : null)
const memberOf = (value: unknown, key: string): unknown => {
  const held = asObject(value)
  return held === null ? undefined : held[key]
}
/** Load a module's REAL namespace, relative to this file, and red with the absence sentence when it is not
 *  there. `vi.importActual` is the actual module — never a mock — and its argument is a `string`, so the
 *  specifier is not resolved by `tsc`: an absent file reds THIS row rather than the typecheck leg. */
async function surfaceAt(relative: string, what: string): Promise<Json> {
  let held: unknown
  try {
    held = await vi.importActual<unknown>(relative)
  } catch (error) {
    throw new Error(`PREREQUISITE — ${what} is not loadable at \`${relative}\`: ${error instanceof Error ? error.message : String(error)}. ${ABSENT}`)
  }
  const surface = asObject(held)
  if (surface === null) throw new Error(`PREREQUISITE — \`${relative}\` answered ${typeof held}, not a module namespace. ${ABSENT}`)
  return surface
}
/** Call a member WITH ITS OWN RECEIVER: an executor's members are read off its object and must not be
 *  detached from it, so `apply` and never a bare call. */
function callOn(receiver: Json, name: string, ...args: unknown[]): unknown {
  const held = receiver[name]
  if (typeof held !== 'function') {
    throw new Error(`PREREQUISITE — the surface does not export \`${name}\` (docs/L2/module-system/interface.md §11). ${ABSENT}`)
  }
  return (held as (...passed: unknown[]) => unknown).apply(receiver, args)
}
/** **EVERY REFUSAL IS A VALUE** (`D-105`, §5): a throw out of a door is a refusal the caller cannot read, so
 *  a thrown one is reported as this battery's own failure and not as a reading. */
const answered = (label: string, work: () => unknown): unknown => {
  try {
    return work()
  } catch (error) {
    throw new Error(`${label} — a refusal must be a VALUE and never a throw (D-105, docs/L2/module-system/interface.md §5): ${error instanceof Error ? error.message : String(error)}`)
  }
}
const verdictsOf = (label: string, work: () => unknown): readonly unknown[] => {
  const answer = answered(label, work)
  const held = asArray(answer)
  return held.length > 0 ? held : [answer]
}
const statusOf = (verdict: unknown): string => str(memberOf(verdict, 'status')) ?? '(no `status` member)'
const reasonOf = (verdict: unknown): string => str(memberOf(verdict, 'reason')) ?? '(no `reason` member)'
const activationsOf = (executor: Json): readonly unknown[] => asArray(callOn(executor, 'activations'))
const activationNamed = (executor: Json, name: string): unknown =>
  activationsOf(executor).find((entry) => str(memberOf(entry, 'name')) === name)
const toolNamesOf = (activation: unknown): readonly string[] =>
  asArray(memberOf(activation, 'tools')).map((tool) => str(tool) ?? '')
const namesOf = (executor: Json): readonly string[] =>
  activationsOf(executor).map((entry) => str(memberOf(entry, 'name')) ?? '')
interface LogLine { line: string; detail: unknown }
/** The activation logs through the host as `module:<name>: <line>` (`docs/L3/module-system/design.md`
 *  §4's one site), so a row reads its own line by the SUFFIX it named and not by a bare spelling the
 *  design never writes. The claim is the DETAIL (the ctx's key set), which is what the row asserts. */
const detailFor = (logs: readonly LogLine[], line: string): unknown =>
  logs.find((entry) => entry.line === line || entry.line.endsWith(`: ${line}`))?.detail

// ---- the harness -----------------------------------------------------------
interface Harness {
  executor: Json
  received: unknown[]
  branding: unknown[]
  logs: LogLine[]
  store: ReturnType<typeof createProfileStore>
  appVersion: string
}
const scratch: string[] = []
afterAll(() => {
  for (const dir of scratch.splice(0)) {
    try {
      rmSync(dir, { recursive: true, force: true })
    } catch {
      /* best effort on a teardown path */
    }
  }
})

/** §11's one construction: the host is `{store, appVersion, sendRegistration, log}`, the store is REAL, and
 *  the two sinks RECORD — which is what makes §9's seam measurable without a channel. */
async function harness(options: { readonly reentrant?: () => boolean; readonly authFor?: (module: string) => { has(role: string): boolean; roles(): readonly string[]; onChange(handler: (roles: readonly string[]) => void): () => void } } = {}): Promise<Harness> {
  const surface = await surfaceAt(EXECUTOR_SURFACE, 'the executor `src/main/modules/`')
  const contract = await surfaceAt(CONTRACT_SURFACE, 'the contract `src/shared/module-contract.ts`')
  const accessor = contract['appVersion']
  if (typeof accessor !== 'function') {
    throw new Error(`PREREQUISITE — \`src/shared/module-contract.ts\` does not export \`appVersion\` (docs/L2/module-system/execution.md §8). ${ABSENT}`)
  }
  const appVersion = (accessor as () => unknown)()
  expect(typeof appVersion, '§8 — the one authority answers a version STRING').toBe('string')
  const dir = mkdtempSync(join(tmpdir(), 'module-system-battery-'))
  scratch.push(dir)
  const store = createProfileStore({ filePath: join(dir, 'provident-profile.json') })
  const received: unknown[] = []
  const branding: unknown[] = []
  const logs: LogLine[] = []
  const executor = asObject(callOn(surface, 'createModuleExecutor', {
    store,
    appVersion: accessor,
    sendRegistration: (frame: unknown) => { received.push(frame) },
    appBranding: (app: unknown) => { branding.push(app) },
    log: (line: unknown, detail: unknown) => { logs.push({ line: String(line), detail }) },
    ...(options.reentrant === undefined ? {} : { reentrant: options.reentrant }),
    ...(options.authFor === undefined ? {} : { authFor: options.authFor }),
  }))
  if (executor === null) throw new Error(`PREREQUISITE — \`createModuleExecutor\` did not answer an executor object. ${ABSENT}`)
  return { executor, received, branding, logs, store, appVersion: String(appVersion) }
}

// ---- the manifests this battery installs -----------------------------------
const manifestOf = (name: string, version: string, entry: string, extra: Json = {}): string =>
  JSON.stringify({ name, version, entry, ...extra })
/** The declaration a manifest carries, in `ModuleCapabilities`' own spelling (`src/shared/types.ts`). */
const declares = (...tools: string[]): Json => ({ capabilities: { tools } })

/** **THE ENTRY SOURCES ARE THE MODULES' OWN CODE AND NOTHING REWRITES THEM** (§1: `entry` is a
 *  function-STRING compiled at activation). Each registers exactly what its manifest declares, so no row's
 *  fault is a declaration/registration mismatch it did not mean (`C-12`). */
const ALPHA_ENTRY = 'function (ctx) { ctx.tool("answer", function () { return { from: "delivery-alpha", value: 42 } }) }'
const BETA_ENTRY = 'function (ctx) { ctx.tool("answer", function () { return { from: "delivery-beta", value: "two" } }) }'
const CTX_ENTRY = 'function (ctx) { ctx.log("main-ctx", Object.keys(ctx).sort()); ctx.tool("answer", function () { return { from: "ctx-probe" } }) }'
const DECLARED_ONLY = 'function (ctx) { void ctx }'
const OVERREGISTERING = 'function (ctx) { ctx.tool("declared", function () { return 1 }); ctx.tool("undeclared", function () { return 2 }) }'
const LEAKY = 'function (ctx) { var raw = window.provident; ctx.tool("leak", function () { return raw === null }) }'
/** **THE WORD `window` AS TEXT IS NOT A TOKEN** (`D-15`): a hint reading *"Content-window template"* is lawful, and the
 *  scan refuses the BRIDGE spelling and the IPC names, never the bare word. */
const BENIGN_WINDOW = 'function (ctx) { ctx.log("Content-window template"); ctx.tool("note", function () { return "window" }) }'
const SQUATTER = 'function (ctx) { ctx.tool("provident.dispatch", function () { return 1 }) }'
const BASE_ENTRY = 'function (ctx) { ctx.tool("ping", function () { return { from: "matrix-base" } }) }'
const DEPENDENT_ENTRY = 'function (ctx) { ctx.tool("tick", function () { return { from: "matrix-dep" } }) }'
const CLIENT_ENTRY = 'function (ctx) { ctx.onDelivery("note", function (data) { return data }) }'
const REENTRANT = 'function (ctx) { ctx.log("store-write", ctx.store.write(["probe"], "mem", 1)); ctx.log("store-listen", ctx.store.listen("module:matrix-main-store:store:log", [["probe"]])); ctx.log("store-register", ctx.store.register("module:matrix-main-store:store:log", function () { return 1 })); ctx.log("store-foreign-handle", ctx.store.listen("module:other:store:x", [["probe"]])); ctx.log("store-foreign-address", ctx.store.listen("module:matrix-main-store:store:other", [["tabs"]])) }'
const THROWING_ENTRY = 'function (ctx) { ctx.tool("boom", function () { throw new Error("matrix-boom") }) }'
/** **AN ASYNC TOOL** (`D-493`): one handler answers a Promise, one rejects, one stays sync — the three arms the door must
 *  keep distinct (a value, a settled refusal, and a value that is not a promise). */
const ASYNC_ENTRY = `function (ctx) {
  ctx.tool("later", function (args) { return Promise.resolve({ from: "async", value: args && args.value }) })
  ctx.tool("fail", function () { return Promise.reject(new Error("async-boom")) })
  ctx.tool("sync", function () { return { from: "sync" } })
}`

describe('module-system — U1: the contract, the two halves, admission, the resolver and the crossing (docs/L2/module-system/interface.md §1-§11)', () => {
  it('I-1 — S-1: an installed source string and a bundled table reach ONE loader and BOTH activate (§2)', async () => {
    const { executor } = await harness()
    const fromSource = verdictsOf('I-1 source delivery', () =>
      callOn(executor, 'install', { kind: 'source', source: manifestOf('delivery-alpha', '1.0.0', ALPHA_ENTRY, declares('answer')) }))
    expect(statusOf(fromSource[0]), `§2 — the installed-source delivery did not activate: ${JSON.stringify(fromSource[0])}`).toBe('installed')
    const fromTable = verdictsOf('I-1 table delivery', () => callOn(executor, 'install', {
      kind: 'table',
      entries: [{ name: 'delivery-beta', source: manifestOf('delivery-beta', '1.0.0', BETA_ENTRY, declares('answer')) }],
    }))
    expect(statusOf(fromTable[0]), `§2 — the bundled-table delivery did not activate: ${JSON.stringify(fromTable[0])}`).toBe('installed')
    const alpha = activationNamed(executor, 'delivery-alpha')
    const beta = activationNamed(executor, 'delivery-beta')
    expect(str(memberOf(alpha, 'version')), '§2 — the delivered manifest IS the activation\'s record').toBe('1.0.0')
    expect(toolNamesOf(alpha), '§1 — the tool namespace is the module\'s: one member, its own spelling').toEqual(['module:delivery-alpha.answer'])
    expect(toolNamesOf(beta), '§1 — and the same for the table\'s module').toEqual(['module:delivery-beta.answer'])
    // THE SHAPE IS ONE SHAPE: only the module's own name differs between the two activations.
    expect(Object.keys(asObject(alpha) ?? {}).sort(), `§2 — the two deliveries answer ONE activation shape: ${JSON.stringify(alpha)} vs ${JSON.stringify(beta)}`)
      .toEqual(Object.keys(asObject(beta) ?? {}).sort())
  })

  it('I-2 — S-1/S-2b: the CLIENT half\'s ctx is exactly eleven members, driven through the realm half\'s own router (§3)', () => {
    // THIS ARM NEEDS NO ABSENT FILE: `src/renderer/extensions.ts` IS the realm half's home at this head, and
    // it is the surface `S-2b` REPLACES rather than extends. So it reds on the TREE, not on a prerequisite.
    const router = new CapabilityRouter()
    const seen: string[][] = []
    router.registerModule('ctx-probe', (ctx) => { seen.push(Object.keys(ctx).sort()) })
    expect(seen.length, 'the router hands its entry one ctx, once').toBe(1)
    // **THE ELEVENTH IS THE RUNTIME RENDER SURFACE** (`D-464`, FR-14 A-3/A-4): it joins the ten named here, and its absence
    // from a realm WITHOUT a host is the named `render-unavailable` value, not a missing key.
    expect(seen[0], '§3 — the client ctx is EXACTLY {store, node, onDelivery, action, graph, log, call, events, auth, tabs, storage, render} and carries no inert member')
      .toEqual(['action', 'auth', 'call', 'events', 'graph', 'log', 'node', 'onDelivery', 'render', 'storage', 'store', 'tabs'])
    for (const retired of ['captureView', 'onRender', 'emit', 'transform', 'uploadQueue', 'fetch']) {
      expect(seen[0], `§3 — the replaced \`ModuleCtx\`'s \`${retired}\` retires rather than being re-pointed (L1 §7 OWED-1 items 8/9)`).not.toContain(retired)
    }
  })

  it('I-3 — S-1/S-2: the MAIN half\'s ctx is exactly eleven members, and activation RUNS the entry it compiled (§3, §6)', async () => {
    const { executor, logs } = await harness()
    verdictsOf('I-3 install', () => callOn(executor, 'install', { kind: 'source', source: manifestOf('ctx-probe', '1.0.0', CTX_ENTRY, declares('answer')) }))
    // **THE TENTH KEY** (`D-633`): `content`, the parity census's door, is the one member this unit adds; the row's claim —
    // the ctx is a CLOSED set read off the entry's own log line — is unmoved.
    expect(detailFor(logs, 'main-ctx'), '§3 — the MAIN ctx is EXACTLY {store, node, declare, tool, service, storage, dialogue, events, auth, log, content}, read off the entry\'s own log line')
      .toEqual(['auth', 'content', 'declare', 'dialogue', 'events', 'log', 'node', 'service', 'storage', 'store', 'tool'])
    expect(toolNamesOf(activationNamed(executor, 'ctx-probe')), '§6 — the tool exists because the ENTRY registered it, not because the manifest declared it')
      .toEqual(['module:ctx-probe.answer'])
  })

  it('I-4 — S-2: deactivation runs the inverse, and an UNDECLARED registration is refused BY NAME at activation (§6)', async () => {
    const { executor } = await harness()
    const loud = verdictsOf('I-4 undeclared activation', () =>
      callOn(executor, 'install', { kind: 'source', source: manifestOf('matrix-overstated', '1.0.0', OVERREGISTERING, declares('declared')) }))
    expect(statusOf(loud[0]), '§6 — C-12\'s second direction: a registration the manifest never declared is refused at ACTIVATION').toBe('rejected')
    expect(reasonOf(loud[0]), `§6 — the refusal must name the undeclared registration: ${JSON.stringify(loud[0])}`).toContain('undeclared')
    expect(namesOf(executor), '§5 — a refused activation leaves no module active').not.toContain('matrix-overstated')

    const landed = verdictsOf('I-4 install', () =>
      callOn(executor, 'install', { kind: 'source', source: manifestOf('matrix-gone', '1.0.0', ALPHA_ENTRY, declares('answer')) }))
    expect(statusOf(landed[0]), 'the precondition: an activation STOOD, so the inverse has something to withdraw').toBe('installed')
    expect(toolNamesOf(activationNamed(executor, 'matrix-gone')), 'the registration is there before the inverse runs').toEqual(['module:matrix-gone.answer'])
    const away = answered('I-4 deactivate', () => callOn(executor, 'deactivate', 'matrix-gone'))
    expect(str(memberOf(away, 'status')), `§6 — deactivation answers a value: ${JSON.stringify(away)}`).toBe('deactivated')
    expect(namesOf(executor), '§6 — the inverse ran: the activation is gone').not.toContain('matrix-gone')
    const twice = answered('I-4 second deactivate', () => callOn(executor, 'deactivate', 'matrix-gone'))
    expect(str(memberOf(twice, 'status')), `§6 — a second deactivation CONTAINS the store's throw as a value (D-105): ${JSON.stringify(twice)}`).toBe('no-op')
  })

  it('I-5 — S-3: the three admission refusals are VALUES that NAME what they refused (§5)', async () => {
    const { executor } = await harness()
    const leaky = verdictsOf('I-5 host-api-token', () =>
      callOn(executor, 'install', { kind: 'source', source: manifestOf('matrix-leaky', '1.0.0', LEAKY, declares('leak')) }))
    expect(statusOf(leaky[0]), `§5 — a source naming the preload bridge is refused, never admitted: ${JSON.stringify(leaky[0])}`).toBe('rejected')
    expect(reasonOf(leaky[0]), '§5 — `host-api-token` NAMES the token it refused').toContain('window.provident')

    // **AND THE BARE WORD IS NOT A TOKEN** (`D-15`, `D-351`): the same manifest with `window` in its own text is admitted,
    // so a module's user-visible copy is not a boundary word.
    const benign = verdictsOf('I-5 window as text', () =>
      callOn(executor, 'install', { kind: 'source', source: manifestOf('matrix-benign', '1.0.0', BENIGN_WINDOW, declares('note')) }))
    expect(statusOf(benign[0]), `§5 — a module whose TEXT contains the word 'window' is admitted: ${JSON.stringify(benign[0])}`).toBe('installed')

    const loud = verdictsOf('I-5 declaration-overstated', () =>
      callOn(executor, 'install', { kind: 'source', source: manifestOf('matrix-loud', '1.0.0', DECLARED_ONLY, declares('declared-only')) }))
    expect(statusOf(loud[0]), `§5 — a declaration that overstates its registration is refused at install (C-12's first direction): ${JSON.stringify(loud[0])}`).toBe('rejected')
    expect(reasonOf(loud[0]), '§5 — `declaration-overstated` NAMES the declaration it could not find').toContain('declared-only')

    const squatter = verdictsOf('I-5 foundation-tool', () =>
      callOn(executor, 'install', { kind: 'source', source: manifestOf('matrix-squatter', '1.0.0', SQUATTER, declares('provident.dispatch')) }))
    expect(statusOf(squatter[0]), `§5 — a foundation tool name is not a module's to take: ${JSON.stringify(squatter[0])}`).toBe('rejected')
    expect(reasonOf(squatter[0]), '§5 — `foundation-tool` NAMES the tool it refused').toContain('provident.dispatch')

    expect(namesOf(executor), '§5 — none of the three reached the active set').not.toContain('matrix-leaky')
    expect(namesOf(executor), '§5 — none of the three reached the active set').not.toContain('matrix-loud')
    expect(namesOf(executor), '§5 — none of the three reached the active set').not.toContain('matrix-squatter')
  })

  it('I-6 — S-4/C-11: the resolver\'s order, its cycle, its unsatisfied range, and the ONE number it judges (§7, §8)', async () => {
    const { executor, appVersion } = await harness()
    // ① THE ORDER IS THE RESOLVER'S ANSWER: the dependency is activated BEFORE its dependent.
    verdictsOf('I-6 base install', () =>
      callOn(executor, 'install', { kind: 'source', source: manifestOf('matrix-base', '1.5.0', BASE_ENTRY, declares('ping')) }))
    const dependent = verdictsOf('I-6 dependent install', () => callOn(executor, 'install', {
      kind: 'source',
      source: manifestOf('matrix-dep', '1.0.0', DEPENDENT_ENTRY, { ...declares('tick'), requires: { modules: [{ name: 'matrix-base', versionRange: '>1.1.0' }] } }),
    }))
    expect(statusOf(dependent[0]), `§7 — a satisfied range admits its dependent: ${JSON.stringify(dependent[0])}`).toBe('installed')
    const order = namesOf(executor)
    expect(order.indexOf('matrix-base'), `§7 — "matrix-base first, then the new addition" is the resolver's answer, not a convention: ${JSON.stringify(order)}`)
      .toBeLessThan(order.indexOf('matrix-dep'))

    // ② AN UNSATISFIED RANGE IS REFUSED BY NAME — the request's own example (D-304).
    const unsatisfied = verdictsOf('I-6 unsatisfied range', () => callOn(executor, 'install', {
      kind: 'source',
      source: manifestOf('matrix-strict', '1.0.0', DEPENDENT_ENTRY, { ...declares('tick'), requires: { modules: [{ name: 'matrix-base', versionRange: '>9.0.0' }] } }),
    }))
    expect(statusOf(unsatisfied[0]), `§7 — \`dependency-unsatisfied\`: ${JSON.stringify(unsatisfied[0])}`).toBe('rejected')
    expect(reasonOf(unsatisfied[0]), '§7 — the refusal NAMES the range that failed').toContain('>9.0.0')

    // ③ A CYCLE IS REFUSED BY NAME — AND IT IS DRIVEN THROUGH THE TABLE DELIVERY, because a cycle cannot be
    // built by sequential installs (the first member's range is unsatisfied while its partner is absent).
    const cyclic = verdictsOf('I-6 cycle', () => callOn(executor, 'install', {
      kind: 'table',
      entries: [
        { name: 'cycle-a', source: manifestOf('cycle-a', '1.0.0', BASE_ENTRY, { ...declares('ping'), requires: { modules: [{ name: 'cycle-b', versionRange: '>=1.0.0' }] } }) },
        { name: 'cycle-b', source: manifestOf('cycle-b', '1.0.0', DEPENDENT_ENTRY, { ...declares('tick'), requires: { modules: [{ name: 'cycle-a', versionRange: '>=1.0.0' }] } }) },
      ],
    }))
    expect(cyclic.length, '§2/§7 — a table delivery answers one verdict per entry').toBe(2)
    for (const verdict of cyclic) {
      expect(statusOf(verdict), `§7 — a cycle is \`dependency-cycle\`, never a silent activation: ${JSON.stringify(verdict)}`).toBe('rejected')
      expect(reasonOf(verdict), '§7 — and the refusal NAMES the cycle it could not order').toMatch(/cycle/i)
    }
    expect(namesOf(executor), '§7 — neither member of the cycle is left active').not.toContain('cycle-a')
    expect(namesOf(executor), '§7 — neither member of the cycle is left active').not.toContain('cycle-b')

    // ④ THE APPLICATION FLOOR IS §8'S ONE NUMBER AND THAT NUMBER IS THE BUILD'S: the accessor is held to
    // `package.json`'s own `version` first, and then the floor is read ONE STEP WIDE — `>=BUILD_VERSION`
    // satisfied and `>BUILD_VERSION` refused — so ANY second authority, one patch above the build's number or
    // anywhere above it, reds here. A wider pair would leave the interval unjudged (`C-11`, `D-44`).
    expect(appVersion, '§8 — the ONE accessor answers the number the BUILD carries, read here off `package.json`\'s own `version` member').toBe(BUILD_VERSION)
    const atFloor = verdictsOf('I-6 app floor', () => callOn(executor, 'install', {
      kind: 'source',
      source: manifestOf('matrix-at-floor', '1.0.0', DEPENDENT_ENTRY, { ...declares('tick'), requires: { app: `>=${BUILD_VERSION}` } }),
    }))
    expect(statusOf(atFloor[0]), `§8 — a floor at the BUILD's number must be satisfied: ${JSON.stringify(atFloor[0])}`).toBe('installed')
    const aboveFloor = verdictsOf('I-6 app ceiling', () => callOn(executor, 'install', {
      kind: 'source',
      source: manifestOf('matrix-above-floor', '1.0.0', DEPENDENT_ENTRY, { ...declares('tick'), requires: { app: `>${BUILD_VERSION}` } }),
    }))
    expect(statusOf(aboveFloor[0]), `§7 — \`application-version-unsatisfied\`: ${JSON.stringify(aboveFloor[0])}`).toBe('rejected')
    expect(reasonOf(aboveFloor[0]), '§7 — the application refusal NAMES the range it could not satisfy').toContain(`>${BUILD_VERSION}`)
  })

  it('I-7 — S-2b/C-15: the client source crosses as a `{module, client}` STRING frame, by value (§9)', async () => {
    const { executor, received } = await harness()
    // THE MANIFEST'S `client` MEMBER IS THE PAYLOAD: a module's ONE client source, a function-STRING, with the
    // listener declaring only the KEY ('note') its client half registers under — the code crosses once
    // (`§1`, `§4`, `C-15`).
    const client = CLIENT_ENTRY
    const verdicts = verdictsOf('I-7 install', () => callOn(executor, 'install', {
      kind: 'source',
      source: JSON.stringify({
        name: 'matrix-client',
        version: '1.0.0',
        entry: DECLARED_ONLY,
        client,
        capabilities: { tools: [], listeners: [{ address: ['matrix-client'], client: 'note' }] },
      }),
    }))
    expect(statusOf(verdicts[0]), `§9 — a client-only module activates: ${JSON.stringify(verdicts[0])}`).toMatch(/^(installed|updated)$/)
    const frames = received.map(asObject).filter((frame): frame is Json => frame !== null)
    expect(frames.length, '§9 — activation hands the channel ONE registration frame per module that names a `client`').toBe(1)
    expect(Object.keys(frames[0] ?? {}).sort(), '§9 — the frame is `{module, client}` and exists in no other form (C-15): a registration answers nothing, so no arm is added').toEqual(['client', 'module'])
    expect(frames[0]?.['module'], '§9 — the frame names the module').toBe('matrix-client')
    expect(frames[0]?.['client'], '§9 — the payload IS the manifest\'s `client` member, the same string, because a STRING is what the registry row already holds (D-308)').toBe(client)
    expect(typeof frames[0]?.['client'], '§9 — DATA and never a function: a function is the one thing the envelope refuses (C-2, C-15)').toBe('string')
  })

  it('I-8 — C-2/D-467/D-470: a MAIN half reads and writes the host store and installs its OWN direct store listener (§10)', async () => {
    const { executor, logs, store } = await harness()
    verdictsOf('I-8 install', () => callOn(executor, 'install', { kind: 'source', source: manifestOf('matrix-main-store', '1.0.0', REENTRANT, { capabilities: { tools: [], addresses: [['probe']] } }) }))
    const written = detailFor(logs, 'store-write')
    expect(str(memberOf(written, 'status')), `§10 — the main half's write is the store's own receipt, not a refusal: ${JSON.stringify(written)}`).not.toBe('refused')
    expect(memberOf(written, 'op'), '§10 — and the receipt carries the op the store minted').toBeTruthy()
    expect(store.read(['probe']), '§10 — the value stands in the host store, written by the module\'s OWN main half').toBe(1)
    // **THE DIRECT STORE LISTENER IS THE MODULE'S OWN** (`D-470`): its own `module:<name>:store:<key>` handle and its declared
    // addresses are lawful; another module's namespace and a foreign address are refused by name.
    for (const line of ['store-listen', 'store-register']) {
      expect(str(memberOf(detailFor(logs, line), 'status')), `§10 — ${line} runs against the host store`).not.toBe('refused')
    }
    expect(str(memberOf(detailFor(logs, 'store-foreign-handle'), 'reason')), 'a declaration/foreign handle is refused').toBe('listener-handle-refused')
    expect(str(memberOf(detailFor(logs, 'store-foreign-address'), 'reason')), 'an undeclared listener address is refused').toBe('store-foreign')
  })

  it('I-15 — D-467: a main half\'s MUTATING verb during a delivery is `reentrant-call`, as a value (§10)', async () => {
    const { executor, logs } = await harness({ reentrant: () => true })
    verdictsOf('I-15 install', () => callOn(executor, 'install', { kind: 'source', source: manifestOf('matrix-return', '1.0.0', REENTRANT, { capabilities: { tools: [], addresses: [['probe']] } }) }))
    const refused = detailFor(logs, 'store-write')
    expect([str(memberOf(refused, 'status')), str(memberOf(refused, 'reason'))], `§10 — a write from inside a delivery does not re-enter the turn: ${JSON.stringify(refused)}`).toEqual(['refused', 'reentrant-call'])
  })

  it('I-17 — D-470: a main half\'s DIRECT STORE LISTENER fires on a write at its declared address and leaves on deactivate (§10)', async () => {
    const { executor, logs, store } = await harness()
    const entry = 'function (ctx) { ctx.store.listen("module:matrix-direct:store:fire", [["probe"]], "fire"); ctx.store.register("module:matrix-direct:store:fire", function (address, name) { ctx.log("direct-fire", { address: address, name: name }) }) }'
    verdictsOf('I-17 install', () => callOn(executor, 'install', { kind: 'source', source: manifestOf('matrix-direct', '1.0.0', entry, { capabilities: { tools: [], addresses: [['probe']] } }) }))
    store.write(['probe'], 'mem', 2)
    expect(detailFor(logs, 'direct-fire'), 'the store delivered to the module\'s own listener').toMatchObject({ name: 'fire' })
    const before = logs.filter((line) => line.line.endsWith(': direct-fire')).length
    answered('I-17 deactivate', () => callOn(executor, 'deactivate', 'matrix-direct'))
    store.write(['probe'], 'mem', 3)
    expect(logs.filter((line) => line.line.endsWith(': direct-fire')).length, 'and the withdrawal removed it').toBe(before)
  })

  it('I-16 — D-467/D-468: a main half\'s STORE CONSTRAINTS are scoped to its declared addresses and the pairs it created (§10)', async () => {
    const { executor, logs, store } = await harness()
    const entry = 'function (ctx) { ctx.log("own-write", ctx.store.write(["ledger"], "mem", 1)); ctx.log("own-add", ctx.store.addConstraint({ id: "ledger-rule", address: ["ledger"] }, function () { return true })); ctx.log("foreign-add", ctx.store.addConstraint({ id: "tabs-rule", address: ["tabs"] }, function () { return true })); ctx.log("handle-add", ctx.store.addConstraint({ id: "module:other#x", address: ["ledger"] }, function () { return true })); ctx.log("foreign-own", ctx.store.constraintOn({ id: "app-pair", address: ["ledger"] }, function () { return true })) }'
    verdictsOf('I-16 install', () => callOn(executor, 'install', { kind: 'source', source: manifestOf('matrix-scope', '1.0.0', entry, { capabilities: { tools: [], addresses: [['ledger']] } }) }))
    expect(str(memberOf(detailFor(logs, 'own-write'), 'status')), 'the write stands').not.toBe('refused')
    expect(str(memberOf(detailFor(logs, 'own-add'), 'status')), 'a pair on the data it wrote is added').not.toBe('refused')
    expect(str(memberOf(detailFor(logs, 'foreign-add'), 'reason')), 'another root is foreign').toBe('constraint-foreign')
    expect(str(memberOf(detailFor(logs, 'handle-add'), 'reason')), 'a listener handle is not a pair id').toBe('constraint-id-refused')
    expect(str(memberOf(detailFor(logs, 'foreign-own'), 'reason')), 'a pair it did not create is foreign').toBe('constraint-foreign')
    // **THE PAIR'S INVERSE RUNS ON WITHDRAWAL** (`D-468`): the module-installed shape does not outlive the module.
    const stands = (): boolean => store.constraints().some((pair) => pair.id === 'ledger-rule')
    expect(stands(), 'the pair stood before the deactivation').toBe(true)
    answered('I-16 deactivate', () => callOn(executor, 'deactivate', 'matrix-scope'))
    expect(stands(), 'and the withdrawal removed it').toBe(false)
  })

  it('I-10 — TWO listeners at ONE address keep their OWN main halves (`AN-23`: the map is keyed by the declaration\'s handle, never by its address)', async () => {
    const h = await harness()
    // THE TWO DECLARATIONS SHARE AN ADDRESS AND DIFFER IN `client`, which `C-3`/`ASM-MC-7` make two declarations. Before
    // the fix the mains map was keyed by the ADDRESS, so the second main overwrote the first and BOTH client halves got it.
    const entry = 'function (ctx) { ctx.declare({ kind: "listener", address: ["twins"], main: function () { return "a" }, client: "a" }); ctx.declare({ kind: "listener", address: ["twins"], main: function () { return "b" }, client: "b" }) }'
    const source = JSON.stringify({
      name: 'matrix-twins',
      version: '1.0.0',
      entry,
      capabilities: {
        listeners: [
          { address: ['twins'], main: 'a', client: 'a' },
          { address: ['twins'], main: 'b', client: 'b' },
        ],
      },
    })
    const verdicts = verdictsOf('I-10 install', () => callOn(h.executor, 'install', { kind: 'source', source }))
    expect(statusOf(verdicts[0]), 'the two declarations are lawful and the entry registers both').toBe('installed')
    const listeners = asArray(memberOf(activationNamed(h.executor, 'matrix-twins'), 'listeners'))
    expect(listeners.length, 'ONE binding per declaration, both at the SAME address').toBe(2)
    const mainOf = (handle: string): unknown => {
      const held = listeners.find((entry) => str(memberOf(entry, 'handle')) === handle)
      return memberOf(held, 'main')
    }
    const a = mainOf('module:matrix-twins#a')
    const b = mainOf('module:matrix-twins#b')
    expect(typeof a, 'the first declaration carries a main half').toBe('function')
    expect(typeof b, 'and so does the second').toBe('function')
    expect((a as (address: readonly string[]) => unknown)(['twins']), 'the FIRST answers its own value').toBe('a')
    expect((b as (address: readonly string[]) => unknown)(['twins']), 'the SECOND answers its own — not the first, not the last for both').toBe('b')
  })

  it('I-9 — §11: the DOOR answers the handler\'s own value, and its two refusals are VALUES that name the subject', async () => {
    // THE ROW THE L2 PAGE NAMED AND NO PASS HAD WRITTEN (`interface.md` §12; `L3` §13's `MS-9` is the unit twin). It
    // drives the REAL store and the REAL executor, so the door's answers are read at the integration grain.
    const { executor } = await harness()
    verdictsOf('I-9 install', () => callOn(executor, 'install', { kind: 'source', source: manifestOf('matrix-door', '1.0.0', ALPHA_ENTRY, declares('answer')) }))
    expect(callOn(executor, 'invoke', 'module:matrix-door.answer', {}), '§11 — the door answers the closure the ENTRY registered, verbatim, over the real store').toEqual({ from: 'delivery-alpha', value: 42 })
    const missing = callOn(executor, 'invoke', 'module:matrix-door.missing', {})
    expect([str(memberOf(missing, 'status')), str(memberOf(missing, 'reason')), str(memberOf(missing, 'subject'))], '§11 — a name no standing record publishes is refused BY VALUE and the refusal names it').toEqual(['refused', 'tool-unknown', 'module:matrix-door.missing'])

    verdictsOf('I-9 throwing install', () => callOn(executor, 'install', { kind: 'source', source: manifestOf('matrix-boom', '1.0.0', THROWING_ENTRY, declares('boom')) }))
    const threw = callOn(executor, 'invoke', 'module:matrix-boom.boom', {})
    expect([str(memberOf(threw, 'status')), str(memberOf(threw, 'reason')), String(memberOf(threw, 'message')).includes('matrix-boom')], '§11 — a throwing handler answers `handler-threw`, carrying its own sentence').toEqual(['refused', 'handler-threw', true])

    verdictsOf('I-9 keep install', () => callOn(executor, 'install', { kind: 'source', source: manifestOf('matrix-keep', '1.0.0', ALPHA_ENTRY, declares('answer')) }))
    answered('I-9 deactivate', () => callOn(executor, 'deactivate', 'matrix-door'))
    const gone = callOn(executor, 'invoke', 'module:matrix-door.answer', {})
    expect([str(memberOf(gone, 'status')), str(memberOf(gone, 'reason'))], '§11 — the door re-reads the standing records AT THE TURN, so a deactivated name is refused rather than run').toEqual(['refused', 'tool-unknown'])
    expect(callOn(executor, 'invoke', 'module:matrix-keep.answer', {}), 'the POSITIVE CONTROL: the still-standing handler answers, so the refusal above is an absent record and not a dead door').toEqual({ from: 'delivery-alpha', value: 42 })
  })
  it('I-9b — D-493: **AN ASYNC HANDLER IS AWAITED, AND ITS REJECTION IS THE SAME `handler-threw` REFUSAL** — a sync handler still answers a value', async () => {
    const { executor } = await harness()
    const verdicts = verdictsOf('I-9b install', () =>
      callOn(executor, 'install', { kind: 'source', source: manifestOf('matrix-async', '1.0.0', ASYNC_ENTRY, declares('later', 'fail', 'sync')) }))
    expect(statusOf(verdicts[0]), `§11 — the async module activates: ${JSON.stringify(verdicts[0])}`).toBe('installed')
    const late = callOn(executor, 'invoke', 'module:matrix-async.later', { value: 7 })
    expect(typeof (late as { readonly then?: unknown } | null)?.then, 'an async handler answers a thenable, not a rendered promise').toBe('function')
    expect(await late, 'and the door settles it to the handler\'s own value').toEqual({ from: 'async', value: 7 })
    expect(await callOn(executor, 'invoke', 'module:matrix-async.fail', {}), 'a rejected async handler is the closed `handler-threw` refusal a throw is').toEqual({
      status: 'refused', reason: 'handler-threw', subject: 'module:matrix-async.fail', message: 'async-boom',
    })
    expect(callOn(executor, 'invoke', 'module:matrix-async.sync', {}), 'a sync handler is unchanged: a value, never a promise').toEqual({ from: 'sync' })
  })

  it('I-20 — D-581: the MAIN ctx carries the session auth view and its onChange fires', async () => {
    let roles: readonly string[] = ['guest']
    const watchers = new Set<(next: readonly string[]) => void>()
    const h = await harness({
      authFor: () => ({
        roles: () => roles,
        has: (role) => roles.includes(role),
        onChange: (handler) => { watchers.add(handler); return () => { watchers.delete(handler) } },
      }),
    })
    const entry = 'function (ctx) { ctx.log("auth", { roles: ctx.auth.roles(), admin: ctx.auth.has("admin") }); ctx.auth.onChange(function (next) { ctx.log("auth-change", next) }) }'
    const verdicts = verdictsOf('I-20 install', () => callOn(h.executor, 'install', { kind: 'source', source: manifestOf('matrix-auth', '1.0.0', entry, declares()) }))
    expect(statusOf(verdicts[0]), JSON.stringify(verdicts[0])).toBe('installed')
    expect(detailFor(h.logs, 'auth')).toEqual({ roles: ['guest'], admin: false })
    roles = ['guest', 'admin']
    for (const watcher of watchers) watcher(roles)
    expect(detailFor(h.logs, 'auth-change')).toEqual(['guest', 'admin'])
  })

  it('I-18 — D-497: **THE LAST ACTIVE APP DECLARER BRANDS THE HOST, AND DEACTIVATION REVERTS** — a malformed branding is refused`', async () => {
    const h = await harness()
    const appOf = (name: string): Record<string, unknown> => ({ capabilities: { app: { name, icon: 'data:image/png;base64,iVBORw0KGgo=', loading: { animation: 'brand-pulse 1s linear infinite' } } } })
    const first = verdictsOf('I-18 first', () => callOn(h.executor, 'install', {
      kind: 'source', source: manifestOf('matrix-brand-a', '1.0.0', DECLARED_ONLY, appOf('Matrix Alpha')),
    }))
    expect(statusOf(first[0]), 'the first branding activates').toBe('installed')
    expect(h.branding.at(-1), 'the host is handed the name, icon and animation').toEqual({ name: 'Matrix Alpha', icon: 'data:image/png;base64,iVBORw0KGgo=', loading: { animation: 'brand-pulse 1s linear infinite' } })
    const second = verdictsOf('I-18 second', () => callOn(h.executor, 'install', {
      kind: 'source', source: manifestOf('matrix-brand-b', '1.0.0', DECLARED_ONLY, appOf('Matrix Beta')),
    }))
    expect(statusOf(second[0])).toBe('installed')
    expect(h.branding.at(-1), 'the resolver-last active declarer wins').toEqual({ name: 'Matrix Beta', icon: 'data:image/png;base64,iVBORw0KGgo=', loading: { animation: 'brand-pulse 1s linear infinite' } })
    answered('I-18 deactivate second', () => callOn(h.executor, 'deactivate', 'matrix-brand-b'))
    expect(h.branding.at(-1), 'deactivating the winner reverts to the standing declarer').toEqual({ name: 'Matrix Alpha', icon: 'data:image/png;base64,iVBORw0KGgo=', loading: { animation: 'brand-pulse 1s linear infinite' } })
    answered('I-18 deactivate first', () => callOn(h.executor, 'deactivate', 'matrix-brand-a'))
    expect(h.branding.at(-1), 'and with none standing the host receives the default (null)').toBeNull()
    const bad = verdictsOf('I-18 malformed', () => callOn(h.executor, 'install', {
      kind: 'source', source: manifestOf('matrix-brand-bad', '1.0.0', DECLARED_ONLY, { capabilities: { app: { name: 'line\nbreak' } } }),
    }))
    expect(statusOf(bad[0]), 'a malformed name is refused at admission').toBe('rejected')
    expect(reasonOf(bad[0]), 'and the refusal names the member').toContain('app-malformed')
    const badAnimation = verdictsOf('I-18 malformed animation', () => callOn(h.executor, 'install', {
      kind: 'source', source: manifestOf('matrix-brand-bad-anim', '1.0.0', DECLARED_ONLY, { capabilities: { app: { loading: { animation: 'url(x); display:none' } } } }),
    }))
    expect(statusOf(badAnimation[0]), 'an animation that would be a second declaration is refused').toBe('rejected')
    expect(reasonOf(badAnimation[0]), 'and the refusal names the loading.animation subject').toContain('app-malformed')
  })

  it('I-18b — D-602: the app user model id brands with the name and reverts with it; a malformed id is refused by name', async () => {
    const h = await harness()
    const branded = (name: string, appUserModelId: string): Record<string, unknown> => ({ capabilities: { app: { name, appUserModelId } } })
    const first = verdictsOf('I-18b first', () => callOn(h.executor, 'install', {
      kind: 'source', source: manifestOf('matrix-aumid-a', '1.0.0', DECLARED_ONLY, branded('Matrix Alpha', 'com.provident.matrix.alpha')),
    }))
    expect(statusOf(first[0]), 'the declarer installs').toBe('installed')
    expect(h.branding.at(-1), 'the id reaches the host beside the name').toEqual({ name: 'Matrix Alpha', appUserModelId: 'com.provident.matrix.alpha' })
    const second = verdictsOf('I-18b second', () => callOn(h.executor, 'install', {
      kind: 'source', source: manifestOf('matrix-aumid-b', '1.0.0', DECLARED_ONLY, branded('Matrix Beta', 'com.provident.matrix.beta')),
    }))
    expect(statusOf(second[0])).toBe('installed')
    expect(h.branding.at(-1), 'the resolver-last declarer owns the id too').toEqual({ name: 'Matrix Beta', appUserModelId: 'com.provident.matrix.beta' })
    answered('I-18b deactivate second', () => callOn(h.executor, 'deactivate', 'matrix-aumid-b'))
    expect(h.branding.at(-1), 'deactivating the winner returns the standing declarer\'s id with its name').toEqual({ name: 'Matrix Alpha', appUserModelId: 'com.provident.matrix.alpha' })
    answered('I-18b deactivate first', () => callOn(h.executor, 'deactivate', 'matrix-aumid-a'))
    expect(h.branding.at(-1), 'and with none standing the host receives null — the foundation id is main\'s own default').toBeNull()
    for (const [label, id] of [['space', 'com.example app'], ['empty', ''], ['size', 'a'.repeat(129)], ['syntax', '-leading']] as const) {
      const bad = verdictsOf(`I-18b malformed ${label}`, () => callOn(h.executor, 'install', {
        kind: 'source', source: manifestOf(`matrix-aumid-bad-${label}`, '1.0.0', DECLARED_ONLY, branded('Matrix Bad', id)),
      }))
      expect(statusOf(bad[0]), `a ${label} id is refused at admission`).toBe('rejected')
      expect(reasonOf(bad[0]), `and the ${label} refusal names app-malformed`).toContain('app-malformed')
    }
  })

  it('I-19 — the invocation context reaches the handler as an ADDITIVE second argument; a host-internal call mints none', async () => {
    const h = await harness()
    const entry = [
      'function (ctx) {',
      "  ctx.tool('who', function (args, invocation) {",
      '    return {',
      '      args: args,',
      '      principal: invocation ? invocation.principalId : null,',
      '      roles: invocation ? Array.prototype.slice.call(invocation.roles) : null,',
      '      kind: invocation ? invocation.kind : null,',
      '      transport: invocation ? invocation.transport : null,',
      '      correlation: invocation ? invocation.correlationId : null,',
      '      handle: invocation ? typeof invocation.invocation : null,',
      '    }',
      '  })',
      '}',
    ].join('\n')
    const installed = verdictsOf('I-19', () => callOn(h.executor, 'install', { kind: 'source', source: manifestOf('who-mod', '1.0.0', entry, declares('who')) }))
    expect(statusOf(installed[0]), 'the module installs').toBe('installed')
    const caller = { principalId: 'principal-1', roles: ['admin'], kind: 'human', transport: 'window', sessionId: 'session-1', correlationId: 'corr-1' }
    const answer = asObject(callOn(h.executor, 'invoke', 'module:who-mod.who', { q: 1 }, caller)) ?? {}
    expect(answer['principal'], 'the handle carries the authenticated principal').toBe('principal-1')
    expect(answer['roles'], 'and the role set the gate applied').toEqual(['admin'])
    expect(answer['kind']).toBe('human')
    expect(answer['transport']).toBe('window')
    expect(answer['correlation']).toBe('corr-1')
    expect(answer['handle'], 'the handle itself is an opaque symbol').toBe('symbol')
    const internal = asObject(callOn(h.executor, 'invoke', 'module:who-mod.who', { q: 2 })) ?? {}
    expect(internal['principal'], 'a host-internal call with no caller mints no handle').toBeNull()
    expect(internal['handle']).toBeNull()
  })

  it('I-13 — ONE NAME, ONE MANIFEST: a delivery carrying two manifests under one name refuses BOTH, by name (`D-414`)', async () => {
    const { executor } = await harness()
    const duplicate = verdictsOf('I-13 duplicate name', () =>
      callOn(executor, 'install', {
        kind: 'table',
        entries: [
          { name: 'dup-mod', source: manifestOf('dup-mod', '1.0.0', ALPHA_ENTRY, declares('answer')) },
          { name: 'dup-mod', source: manifestOf('dup-mod', '1.0.1', BETA_ENTRY, declares('answer')) },
        ],
      }))
    expect(duplicate.map((verdict) => statusOf(verdict)), 'neither entry wins: the name is refused, not the last entry').toEqual(['rejected', 'rejected'])
    expect(duplicate.map((verdict) => reasonOf(verdict)).join(' '), 'and the refusal names the name and the fault').toContain('module-duplicate')
    expect(namesOf(executor), 'and no activation stands for it').not.toContain('dup-mod')
    // **THE NAMESPACE IS THE NAME'S OWN** (`D-414`): a dotted name is still refused at registration — the rule the ruling
    // keeps, measured rather than assumed.
    const router = new CapabilityRouter()
    expect(router.registerModule('acme.docs', (ctx) => { void ctx }).registered, 'a dotted module name is not a namespace: it is refused').toBe(false)
  })

  it('I-14 — THE ACTIVATION STATUS IS READ AT THE CALL: a refused entry answers `entry-malformed` beside `loaded:false` (`D-463`)', async () => {
    const { executor } = await harness()
    // **THE POSITIVE CONTROL FIRST**: an active module answers `{loaded:true}` and carries no refusal member at all, so the
    // refusal reading below cannot be an empty object that happens to satisfy a loose matcher.
    const good = verdictsOf('I-14 active install', () =>
      callOn(executor, 'install', { kind: 'source', source: manifestOf('status-good', '1.0.0', ALPHA_ENTRY, declares('answer')) }))
    expect(statusOf(good[0]), `§2 — the control module activated: ${JSON.stringify(good[0])}`).toBe('installed')
    expect(callOn(executor, 'status', 'status-good'), '§2 — an active module is loaded, and no refusal stands').toEqual({ loaded: true })
    expect(namesOf(executor), 'the control stands in the activation set').toContain('status-good')

    // **A MALFORMED ENTRY IS `entry-malformed`, AND THE STATUS NAMES IT WHILE `module.list` STILL HAS A ROW TO PROJECT IT ONTO**:
    // D-26's case is a census row whose source compiles no more at boot — the row stands, the activation does not.
    const MALFORMED = 'function (ctx) { ctx.tool("probe", function ( { return 1 }) }'
    const bad = verdictsOf('I-14 malformed install', () =>
      callOn(executor, 'install', { kind: 'source', source: manifestOf('status-bad', '1.0.0', MALFORMED, declares('probe')) }))
    expect(statusOf(bad[0]), `§2 — the malformed entry is refused: ${JSON.stringify(bad[0])}`).toBe('rejected')
    expect(reasonOf(bad[0]), '§2 — and the verdict names the compile refusal').toContain('entry-malformed')
    expect(
      callOn(executor, 'status', 'status-bad'),
      '§2 — the status names the same refusal, so a census read can show WHY the module is not loaded',
    ).toMatchObject({ loaded: false, refusal: { reason: 'entry-malformed' } })
    expect(namesOf(executor), '§2 — and the refused name publishes nothing').not.toContain('status-bad')

    // **A LAWFUL DEACTIVATION IS NOT A REFUSAL**: the status follows the active set back to `{loaded:false}` with no reason,
    // so a withdrawal can never be misread as a compile failure.
    answered('I-14 deactivate', () => callOn(executor, 'deactivate', 'status-good'))
    expect(callOn(executor, 'status', 'status-good'), '§6 — deactivation leaves no refusal behind').toEqual({ loaded: false })
    expect(
      callOn(executor, 'status', 'status-bad'),
      'and the refused name STILL carries its reason: clearing one name never clears another',
    ).toMatchObject({ loaded: false, refusal: { reason: 'entry-malformed' } })
  })

})
