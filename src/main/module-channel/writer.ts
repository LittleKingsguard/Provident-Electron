// src/main/module-channel/writer.ts — THE TURN: the receipt, the settled edge, the firing record, the message
// (`docs/L3/module-channel/design.md` §4–§6). The channel is the writer (`D-311`), so the receipt is the channel's
// and the entries are composed from it — never from a capture beside it. Data only reaches the transport; this file
// invokes no graph, pane or template (`C-10`).
import type { WriteRecord } from 'provident-storeroom'

import type { Activation, StoreSurface } from '../../shared/module-contract.js'
import type { ChannelEntry, TurnData } from '../../shared/module-channels.js'
import { BROKER_EVENTS, isPortable, type BrokerEvent } from '../../shared/module-broker.js'

/** What one firing of a bound declaration recorded: the store's address, and whether the body threw. */
interface Firing {
  readonly handle: string
  readonly address: readonly string[]
  readonly threw: boolean
}

export interface ChannelWriter {
  readonly turn: number
  /** The facade's wrapper calls this before the body runs (`design.md` §3). */
  fired(handle: string, address: readonly string[]): void
  /** …and this instead when the body threw: the throw is CONTAINED here, never carried out of the writer's call. */
  threw(handle: string, address: readonly string[]): void
  /** Execute one delivering act against the store and push its ONE message (`design.md` §4). */
  act(verb: 'write' | 'delete' | 'addConstraint', args: readonly unknown[]): unknown
  /** **WHETHER A DELIVERING ACT IS IN FLIGHT** (`D-467`): a main half's store asks this before a mutating verb, so a
   *  listener body cannot re-enter the turn. Reads stay lawful during a delivery. */
  reentrant(): boolean
}

export interface ChannelWriterOptions {
  readonly store: StoreSurface
  /** The ONE sink: the channel's router, which decides local delivery and the forward (`D-370`). */
  readonly emit: (event: BrokerEvent) => void
  /** The executor's PUBLIC `activations()`, attached after both objects stand (`design.md` §3). */
  readonly bindings: () => readonly Activation[]
}

/** **THE TWO SETTLED MAPS ARE THE PACKAGE'S TYPED MEMBERS SINCE `2.2.0`** (`D-349`, `AN-49` answered): `returnedValues`
 *  and `bodyFailures` are `readonly` members of `WriteRecord`, not prose, so this reader narrows through the package's OWN
 *  declaration (`Pick<WriteRecord, …>`) and a rename or a shape move reds at `typecheck` instead of drifting silently.
 *  They are non-enumerable own getters over a map keyed by the handle, and a `delete`'s receipt carries the pair under
 *  `record.commit`, so the read is the same read at three declared sites. */
type SettledMember = 'returnedValues' | 'bodyFailures'
type SettledCarrier = Partial<Pick<WriteRecord, SettledMember>>

function readMap(receipt: unknown, name: SettledMember, handle: string): { found: boolean; value?: unknown } {
  const candidates: unknown[] = [receipt]
  const record = (receipt as Record<string, unknown> | null)?.['record']
  if (record !== null && typeof record === 'object') candidates.push((record as Record<string, unknown>)['commit'])
  candidates.push((receipt as Record<string, unknown> | null)?.['commit'])
  for (const candidate of candidates) {
    const held = (candidate as SettledCarrier | null)?.[name]
    if (held instanceof Map) {
      if (held.has(handle)) return { found: true, value: held.get(handle) }
      continue
    }
    if (held !== null && typeof held === 'object') {
      if (Object.prototype.hasOwnProperty.call(held, handle)) {
        return { found: true, value: (held as Record<string, unknown>)[handle] }
      }
    }
  }
  return { found: false }
}

const turnEvent = (turn: number, data: TurnData): BrokerEvent => ({
  name: BROKER_EVENTS.turn,
  span: `turn-${turn}`,
  from: 'main',
  data,
})

/** **A STORE REFUSAL IS A VALUE, AND A LOG LINE MUST BE ABLE TO PRINT IT** (`D-565`, D-80): the storeroom's JS arm throws a
 *  plain `{status, message, log, address}`, so `'threw: ' + error` printed `[object Object]` and a whole unit's diagnosis
 *  was wrong. A non-Error object is rethrown as an `Error` whose message names the status, the refusal's message (or its
 *  log lines) and the address; the original refusal rides as `.refusal` and `.cause`, so a caller that reads the object
 *  still has it. An `Error` and a primitive pass through unchanged. */
function renderableRefusal (error: unknown): unknown {
  if (error instanceof Error) return error
  if (error === null || typeof error !== 'object') return error
  const held = error as { status?: unknown; message?: unknown; log?: unknown; address?: unknown }
  const status = typeof held.status === 'string' && held.status !== '' ? held.status : 'refused'
  const logged = Array.isArray(held.log)
    ? held.log.map((entry) => (entry !== null && typeof entry === 'object' && typeof (entry as { message?: unknown }).message === 'string'
      ? (entry as { message: string }).message
      : String(entry))).join('; ')
    : ''
  const base = typeof held.message === 'string' && held.message !== '' ? held.message : logged !== '' ? logged : 'no message'
  const address = held.address === undefined ? '' : ` at ${JSON.stringify(held.address)}`
  const wrapped = new Error(`the store refused (${status}): ${base}${address}`)
  ;(wrapped as { refusal?: unknown }).refusal = error
  ;(wrapped as { cause?: unknown }).cause = error
  return wrapped
}

export function createChannelWriter(options: ChannelWriterOptions): ChannelWriter {
  let turn = 0
  /** True from the store call until its (settled) answer: the store runs its listeners INSIDE that call, so the flag
   *  covers every body the act delivers. */
  let acting = false
  const firings = new Map<string, Firing>()

  const bindingFor = (handle: string): { activation: Activation; main: boolean } | null => {
    for (const activation of options.bindings()) {
      const listener = activation.listeners.find((entry) => entry.handle === handle)
      if (listener !== undefined) return { activation, main: listener.main !== undefined }
    }
    return null
  }

  const compose = (current: number, receipt: unknown): TurnData => {
    const entries: ChannelEntry[] = []
    for (const firing of firings.values()) {
      const bound = bindingFor(firing.handle)
      // A firing at a handle no activation publishes is not a module listener's: it is not in this message at all.
      if (bound === null) continue
      const base = { turn: current, module: bound.activation.name, listener: firing.handle, address: firing.address }
      if (firing.threw) {
        entries.push({ ...base, outcome: 'threw', refusal: 'main-half-threw' })
        continue
      }
      if (!bound.main) {
        entries.push({ ...base, outcome: 'passthrough', data: firing.address })
        continue
      }
      const returned = readMap(receipt, 'returnedValues', firing.handle)
      if (returned.found) {
        entries.push(isPortable(returned.value)
          ? { ...base, outcome: 'return', data: returned.value }
          : { ...base, outcome: 'refused', refusal: 'not-transport-safe' })
        continue
      }
      // A rejecting body is `empty`'s SECOND SHAPE: the rank-23 datum stands in the receipt's `bodyFailures` (`D-310`).
      entries.push({ ...base, outcome: 'empty' })
    }
    firings.clear()
    return { turn: current, entries }
  }

  const thenable = (value: unknown): value is PromiseLike<unknown> =>
    value !== null && (typeof value === 'object' || typeof value === 'function')
    && typeof (value as { then?: unknown }).then === 'function'

  const act = (verb: 'write' | 'delete' | 'addConstraint', args: readonly unknown[]): unknown => {
    const run = (): unknown => (options.store[verb] as unknown as (...passed: readonly unknown[]) => unknown)(...args)
    acting = true
    let answer: unknown
    try {
      answer = run()
    } catch (error) {
      acting = false
      throw renderableRefusal(error)
    }
    // THE EDGE IS THE SETTLED ANSWER (`D-310`, `H-4`): a suspending set answers a Promise, so the turn is marked at its
    // resolution and the message composed from the SETTLED record — never from the thenable itself (`C-2`).
    if (thenable(answer)) {
      return Promise.resolve(answer).then((settled) => {
        acting = false
        turn += 1
        options.emit(turnEvent(turn, compose(turn, settled)))
        return settled
      }, (error: unknown) => {
        acting = false
        throw renderableRefusal(error)
      })
    }
    acting = false
    turn += 1
    options.emit(turnEvent(turn, compose(turn, answer)))
    return answer
  }

  return {
    get turn() { return turn },
    fired(handle, address) { firings.set(handle, { handle, address, threw: false }) },
    threw(handle, address) { firings.set(handle, { handle, address, threw: true }) },
    act,
    reentrant: () => acting,
  }
}
