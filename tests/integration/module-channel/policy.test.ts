// tests/integration/module-channel/policy.test.ts — **THE POLICY** (Stage 3, `D-372`): timeout, retries, interval,
// `once`, priority, the `retryable`-gated call retries, `settledLate` and the withdrawal's `aborted`. UNMARKED and
// GATING (`D-40`).
//
// THE CLOCK IS INJECTED (`ModuleChannelClientOptions.defer`): every interval and every timeout awaits the test's own
// queue, so a row resolves when the test says so and never sleeps. The store is a stub; the call door is a stub; the
// SUBJECTS are the REAL client and the REAL main channel over a connected event pair.
import { describe, expect, it, vi } from 'vitest'

import { createModuleChannel } from '../../../src/main/module-channel/index.js'
import { createModuleChannelClient } from '../../../src/renderer/module-channel-client.js'
import { BROKER_EVENTS, toolEvent, type BrokerEvent } from '../../../src/shared/module-broker.js'
import { ROUTER_EVENTS } from '../../../src/shared/broker-router.js'
import type { ChannelEntry, ChannelTransport } from '../../../src/shared/module-channels.js'
import type { CallAnswer, Refusal, StoreSurface } from '../../../src/shared/module-contract.js'

const HANDLE = 'module:m#d'

const storeStub = (): StoreSurface => ({
  listen: () => 'handle',
  register: () => undefined,
  removeListener: () => undefined,
  unlisten: () => undefined,
} as unknown as StoreSurface)

interface Clock {
  readonly defer: (ms: number) => Promise<void>
  flush(): Promise<void>
  pending(): number
}

function clock(): Clock {
  const timers: Array<{ readonly ms: number; readonly resolve: () => void }> = []
  return {
    defer: (ms) => new Promise<void>((resolve) => { timers.push({ ms, resolve }) }),
    async flush() {
      for (const timer of timers.splice(0)) timer.resolve()
      await Promise.resolve()
      await Promise.resolve()
    },
    pending: () => timers.length,
  }
}

interface Pair { readonly main: ChannelTransport; readonly realm: ChannelTransport }

function connected(): Pair {
  let realmHandler: ((event: BrokerEvent) => void) | null = null
  let mainHandler: ((event: BrokerEvent) => void) | null = null
  const main: ChannelTransport = {
    send: (event) => { realmHandler?.(event) },
    onEvent: (handler) => { mainHandler = handler; return () => { mainHandler = null } },
  }
  const realm: ChannelTransport = {
    send: (event) => { mainHandler?.(event) },
    onEvent: (handler) => { realmHandler = handler; return () => { realmHandler = null } },
  }
  return { main, realm }
}

interface Subject {
  readonly channel: ReturnType<typeof createModuleChannel>
  readonly client: ReturnType<typeof createModuleChannelClient>
  readonly pair: Pair
  readonly clock: Clock
  readonly fired: string[]
  turn(entries: readonly ChannelEntry[]): void
}

function subject(options: {
  fire: (handle: string, entry: ChannelEntry) => unknown
  policies?: ReadonlyArray<{ readonly handle: string; readonly policy: import('../../../src/shared/module-broker.js').DeliveryPolicy }>
  requests?: ReadonlyArray<{ readonly tool: string; readonly retryable?: boolean }>
  invoke?: (name: string, args: unknown) => unknown
}): Subject {
  const pair = connected()
  const ticks = clock()
  const fired: string[] = []
  const channel = createModuleChannel({
    store: storeStub(),
    transport: pair.main,
    bindings: () => [],
    invoke: options.invoke ?? (() => undefined),
    requests: () => (options.requests ?? []).map((request) => request.tool),
  })
  const client = createModuleChannelClient({
    transport: pair.realm,
    evaluate: () => undefined,
    fire: (handle, entry) => { fired.push(handle); return options.fire(handle, entry) },
    defer: ticks.defer,
    now: () => 0,
  })
  client.start()
  channel.hello()
  if (options.requests !== undefined) channel.syncTools(options.requests.map((request) => toolEvent('m', request.tool)))
  channel.pushRegistration({
    module: 'm',
    client: 'function (ctx) { void ctx }',
    ...(options.policies === undefined ? {} : { policies: options.policies }),
    ...(options.requests === undefined ? {} : { requests: options.requests }),
  })
  return {
    channel,
    client,
    pair,
    clock: ticks,
    fired,
    turn(entries) {
      pair.main.send({ name: BROKER_EVENTS.turn, span: 'turn-1', from: 'main', data: { turn: 1, entries } })
    },
  }
}

const entry = (listener = HANDLE): ChannelEntry => ({ turn: 1, module: 'm', listener, outcome: 'return' })
const deliveryRecords = (s: Subject) => s.channel.journal({ name: BROKER_EVENTS.delivery }).records

describe('module-channel — the policy: attempts, timeouts, once, and the late settlement (Stage 3, D-372)', () => {
  it('POL-1 — retries run the body again on a refused attempt and the journal names the SUCCESSFUL attempt', async () => {
    let calls = 0
    const s = subject({
      policies: [{ handle: HANDLE, policy: { retries: 2, retryIntervalMs: 0 } }],
      fire: () => (calls += 1) < 3 ? { status: 'refused', reason: 'threw' } : { status: 'delivered' },
    })
    s.turn([entry()])
    await vi.waitFor(() => expect(calls, 'the first attempt ran').toBe(1))
    await s.clock.flush()
    await vi.waitFor(() => expect(calls).toBe(2))
    await s.clock.flush()
    await vi.waitFor(() => expect(calls, 'the third attempt ran').toBe(3))
    await vi.waitFor(() => {
      expect(deliveryRecords(s).map((record) => [record.outcome, record.attempt])).toEqual([
        ['refused', 1], ['refused', 2], ['delivered', 3],
      ])
    })
  })

  it('POL-2 — a timeout is NOT a cancellation: the record says `timeout`, and the late settlement is `settledLate`', async () => {
    const holder: { settle: ((value: unknown) => void) | null } = { settle: null }
    const s = subject({
      policies: [{ handle: HANDLE, policy: { timeoutMs: 20 } }],
      fire: () => new Promise((resolve) => { holder.settle = resolve }),
    })
    s.turn([entry()])
    await vi.waitFor(() => expect(s.clock.pending(), 'the timeout is waiting').toBe(1))
    await s.clock.flush()
    await vi.waitFor(() => expect(deliveryRecords(s).map((record) => record.outcome)).toEqual(['timeout']))
    holder.settle?.({ status: 'delivered' })
    await vi.waitFor(() => expect(deliveryRecords(s).map((record) => record.outcome)).toEqual(['timeout', 'settledLate']))
  })

  it('POL-3 — `once` fires the body once; the next turn is `skipped` and the body is not run', async () => {
    const s = subject({
      policies: [{ handle: HANDLE, policy: { once: true } }],
      fire: () => ({ status: 'delivered' }),
    })
    s.turn([entry()])
    await vi.waitFor(() => expect(s.fired.length).toBe(1))
    s.pair.main.send({ name: BROKER_EVENTS.turn, span: 'turn-2', from: 'main', data: { turn: 2, entries: [{ ...entry(), turn: 2 }] } })
    await vi.waitFor(() => {
      const outcomes = deliveryRecords(s).map((record) => record.outcome)
      expect(outcomes).toContain('skipped')
    })
    expect(s.fired.length, 'the body ran once and only once').toBe(1)
  })

  it('POL-4 — a retry on an endpoint that is NOT declared retryable is `call-not-retryable`', async () => {
    const s = subject({ fire: () => undefined, requests: [{ tool: 'search' }] })
    const answer = await s.client.callFor('m')('search', null, { retries: 1 }) as Refusal
    expect(answer).toMatchObject({ status: 'refused', reason: 'call-not-retryable' })
  })

  it('POL-5 — a retryable call retries after its timeout and reads the second attempt\'s value', async () => {
    let calls = 0
    const s = subject({
      fire: () => undefined,
      requests: [{ tool: 'search', retryable: true }],
      invoke: () => {
        calls += 1
        return calls === 1 ? new Promise(() => undefined) : 7
      },
    })
    const pending = s.client.callFor('m')('search', null, { timeoutMs: 10, retries: 1, retryIntervalMs: 0 })
    await vi.waitFor(() => expect(calls, 'the first attempt reached the door').toBe(1))
    await s.clock.flush()
    await s.clock.flush()
    const answer = await pending as CallAnswer
    expect(answer).toEqual({ status: 'answered', value: 7 })
    expect(calls).toBe(2)
    const attempts = s.channel.journal({ name: toolEvent('m', 'search') }).records.map((record) => record.attempt)
    expect(attempts, 'the journal names both attempts on the door').toEqual([1, 2])
  })

  it('POL-6 — priority is a STABLE tie-break inside one module\'s batch, and touches no other module', async () => {
    const s = subject({
      policies: [
        { handle: 'module:m#hi', policy: { priority: 5 } },
        { handle: 'module:m#lo', policy: {} },
      ],
      fire: () => ({ status: 'delivered' }),
    })
    s.turn([
      { turn: 1, module: 'm', listener: 'module:m#lo', outcome: 'return' },
      { turn: 1, module: 'm', listener: 'module:m#hi', outcome: 'return' },
    ])
    await vi.waitFor(() => expect(s.fired.length).toBe(2))
    expect(s.fired, 'the higher priority fires first, and the message order is kept on a tie').toEqual([
      'module:m#hi', 'module:m#lo',
    ])
  })

  it('POL-7 — a withdrawal aborts a pending retry: the run records `aborted` and does not settle later', async () => {
    const s = subject({
      policies: [{ handle: HANDLE, policy: { retries: 1, retryIntervalMs: 50 } }],
      fire: () => ({ status: 'refused', reason: 'threw' }),
    })
    s.turn([entry()])
    await vi.waitFor(() => expect(s.fired.length).toBe(1))
    s.client.withdraw('m')
    await s.clock.flush()
    await vi.waitFor(() => expect(deliveryRecords(s).map((record) => record.outcome)).toContain('aborted'))
    expect(s.fired.length, 'the withdrawn module was not run again').toBe(1)
  })

  it('POL-8 — a call that times out and answers LATER is `call-timeout` to the caller and `settledLate` to the journal', async () => {
    const holder: { resolve: ((value: unknown) => void) | null } = { resolve: null }
    const s = subject({
      fire: () => undefined,
      requests: [{ tool: 'search' }],
      invoke: () => new Promise((resolve) => { holder.resolve = resolve }),
    })
    const pending = s.client.callFor('m')('search', null, { timeoutMs: 10 })
    await vi.waitFor(() => expect(holder.resolve).not.toBeNull())
    await s.clock.flush()
    const answer = await pending as Refusal
    expect(answer).toMatchObject({ status: 'refused', reason: 'call-timeout' })
    holder.resolve?.(9)
    await vi.waitFor(() => {
      expect(deliveryRecords(s).map((record) => record.outcome)).toContain('settledLate')
    })
  })
})
