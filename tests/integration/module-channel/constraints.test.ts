// tests/integration/module-channel/constraints.test.ts — **THE CONSTRAINT GRAPH** (Stage 4, `D-373`): one row is one
// edge, the turn fires in the graph's order, a missing/failed prerequisite is `blocked`, a chained block is `skipped`,
// a transformer is a STEP that replaces the target's data, a call can be a prerequisite, the graph is GLOBAL (a required
// module's edge is ordered as an own one), and an unrefused runtime cycle is a record and never a hang. UNMARKED, GATING.
import { describe, expect, it, vi } from 'vitest'

import { createModuleChannel } from '../../../src/main/module-channel/index.js'
import { createModuleChannelClient } from '../../../src/renderer/module-channel-client.js'
import { BROKER_EVENTS, toolEvent, type BrokerEvent } from '../../../src/shared/module-broker.js'
import type { ChannelEntry, ChannelTransport } from '../../../src/shared/module-channels.js'
import type { RegistrationFrame, StoreSurface } from '../../../src/shared/module-contract.js'

const storeStub = (): StoreSurface => ({
  listen: () => 'handle',
  register: () => undefined,
  removeListener: () => undefined,
  unlisten: () => undefined,
} as unknown as StoreSurface)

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

interface Fired { readonly handle: string; readonly data: unknown; readonly origin: unknown; readonly reason: string | undefined }

interface Subject {
  readonly channel: ReturnType<typeof createModuleChannel>
  readonly client: ReturnType<typeof createModuleChannelClient>
  readonly pair: Pair
  readonly fired: Fired[]
  turn(entries: readonly ChannelEntry[]): void
}

const frameOf = (module: string, extra: Partial<RegistrationFrame>): RegistrationFrame => ({
  module,
  client: 'function (ctx) { void ctx }',
  ...extra,
})

function subject(options: {
  frames: readonly RegistrationFrame[]
  fire: (handle: string, entry: ChannelEntry) => unknown
  invoke?: (name: string, args: unknown) => unknown
  requests?: () => readonly string[]
  tools?: readonly string[]
}): Subject {
  const pair = connected()
  const fired: Fired[] = []
  const channel = createModuleChannel({
    store: storeStub(),
    transport: pair.main,
    bindings: () => [],
    invoke: options.invoke ?? (() => undefined),
    requests: options.requests ?? (() => []),
  })
  const client = createModuleChannelClient({
    transport: pair.realm,
    evaluate: () => undefined,
    fire: (handle, entry) => {
      fired.push({ handle, data: entry.data, origin: entry.origin, reason: entry.reason })
      return options.fire(handle, entry)
    },
    now: () => 0,
  })
  client.start()
  channel.hello()
  if (options.tools !== undefined) channel.syncTools(options.tools)
  for (const frame of options.frames) channel.pushRegistration(frame)
  return {
    channel,
    client,
    pair,
    fired,
    turn(entries) {
      pair.main.send({ name: BROKER_EVENTS.turn, span: `turn-${entries[0]?.turn ?? 1}`, from: 'main', data: { turn: entries[0]?.turn ?? 1, entries } })
    },
  }
}

const entry = (module: string, listener: string, turn = 1, data?: unknown): ChannelEntry => ({
  turn, module, listener, outcome: 'return', ...(data === undefined ? {} : { data }),
})
const records = (s: Subject) => s.channel.journal({ name: BROKER_EVENTS.delivery }).records
const outcomesOf = (s: Subject) => records(s).map((record) => [(record.data as { readonly listener?: string }).listener, record.outcome])

describe('module-channel — the constraint graph (Stage 4, D-373)', () => {
  it('CON-1 — a, b, c before d: the turn fires in the GRAPH\'S order, not the message\'s', async () => {
    const s = subject({
      frames: [frameOf('m', {
        constraints: [
          { id: 'd-c', target: 'module:m#d', after: 'module:m#c' },
          { id: 'c-b', target: 'module:m#c', after: 'module:m#b' },
          { id: 'b-a', target: 'module:m#b', after: 'module:m#a' },
        ],
      })],
      fire: () => ({ status: 'delivered' }),
    })
    s.turn([
      entry('m', 'module:m#d'), entry('m', 'module:m#c'), entry('m', 'module:m#b'), entry('m', 'module:m#a'),
    ])
    await vi.waitFor(() => expect(s.fired.length).toBe(4))
    expect(s.fired.map((fired) => fired.handle)).toEqual([
      'module:m#a', 'module:m#b', 'module:m#c', 'module:m#d',
    ])
  })

  it('CON-2 — a prerequisite with NO event this turn blocks the dependent and NAMES it', async () => {
    const s = subject({
      frames: [frameOf('m', { constraints: [{ id: 'd-a', target: 'module:m#d', after: 'module:m#a' }] })],
      fire: () => ({ status: 'delivered' }),
    })
    s.turn([entry('m', 'module:m#d')])
    await vi.waitFor(() => expect(records(s).length).toBe(1))
    expect(records(s)[0]).toMatchObject({ outcome: 'blocked', data: { listener: 'module:m#d', blockedBy: ['module:m#a'] } })
    expect(s.fired, 'and the body never ran').toEqual([])
  })

  it('CON-3 — a FAILED prerequisite blocks by default, and `onFailure: fire` runs the dependent anyway', async () => {
    const fire = (handle: string) => handle === 'module:m#a' ? { status: 'refused', reason: 'threw' } : { status: 'delivered' }
    const blocked = subject({
      frames: [frameOf('m', { constraints: [{ id: 'd-a', target: 'module:m#d', after: 'module:m#a' }] })],
      fire,
    })
    blocked.turn([entry('m', 'module:m#a'), entry('m', 'module:m#d')])
    await vi.waitFor(() => expect(outcomesOf(blocked)).toEqual([['module:m#a', 'refused'], ['module:m#d', 'blocked']]))

    const fireAnyway = subject({
      frames: [frameOf('m', { constraints: [{ id: 'd-a', target: 'module:m#d', after: 'module:m#a', onFailure: 'fire' }] })],
      fire,
    })
    fireAnyway.turn([entry('m', 'module:m#a'), entry('m', 'module:m#d')])
    await vi.waitFor(() => expect(fireAnyway.fired.map((fired) => fired.handle)).toEqual(['module:m#a', 'module:m#d']))
    expect(outcomesOf(fireAnyway)).toContainEqual(['module:m#d', 'delivered'])
  })

  it('CON-4 — a TRANSFORM step replaces the target\'s data and carries the original in `origin`', async () => {
    const s = subject({
      frames: [
        frameOf('a', {}),
        frameOf('b', { constraints: [{ id: 'd-by-e', target: 'module:a#d', transform: 'module:b#e' }] }),
      ],
      fire: (handle) => handle === 'module:b#e' ? { n: 2 } : { status: 'delivered' },
    })
    s.turn([entry('a', 'module:a#d', 1, { n: 1 })])
    await vi.waitFor(() => expect(s.fired.map((fired) => fired.handle)).toEqual(['module:b#e', 'module:a#d']))
    expect(s.fired[0], 'the step is an INVOCATION, with its reason and the current value').toMatchObject({
      handle: 'module:b#e', data: { n: 1 }, reason: 'transform',
    })
    expect(s.fired[1], 'and the target receives the step\'s return, with the original in `origin`').toMatchObject({
      handle: 'module:a#d', data: { n: 2 }, origin: { n: 1 },
    })
  })

  it('CON-5 — a CALL is a prerequisite: d waits for the latest settlement of the named tool', async () => {
    const s = subject({
      frames: [frameOf('a', {
        requests: [{ tool: 'search' }],
        constraints: [{ id: 'd-after-search', target: 'module:a#d', after: toolEvent('a', 'search') }],
      })],
      fire: () => ({ status: 'delivered' }),
      requests: () => ['search'],
      tools: [toolEvent('a', 'search')],
      invoke: () => 'searched',
    })
    s.turn([entry('a', 'module:a#d')])
    await vi.waitFor(() => expect(outcomesOf(s)).toEqual([['module:a#d', 'blocked']]))
    expect(await s.client.callFor('a')('search'), 'the call answers').toEqual({ status: 'answered', value: 'searched' })
    s.turn([entry('a', 'module:a#d', 2)])
    await vi.waitFor(() => expect(outcomesOf(s)).toContainEqual(['module:a#d', 'delivered']))
  })

  it('CON-6 — the graph is GLOBAL: a required module\'s edge orders another module\'s entry', async () => {
    const s = subject({
      frames: [
        frameOf('a', {}),
        frameOf('b', { constraints: [{ id: 'a-d-after-b-e', target: 'module:a#d', after: 'module:b#e' }] }),
      ],
      fire: () => ({ status: 'delivered' }),
    })
    s.turn([entry('a', 'module:a#d'), entry('b', 'module:b#e')])
    await vi.waitFor(() => expect(s.fired.length).toBe(2))
    expect(s.fired.map((fired) => fired.handle)).toEqual(['module:b#e', 'module:a#d'])
  })

  it('CON-7 — an unfiled runtime cycle is `blocked` by name, never a hang', async () => {
    const s = subject({
      frames: [
        frameOf('a', { constraints: [{ id: 'd-after-e', target: 'module:a#d', after: 'module:b#e' }] }),
        frameOf('b', { constraints: [{ id: 'e-after-d', target: 'module:b#e', after: 'module:a#d' }] }),
      ],
      fire: () => ({ status: 'delivered' }),
    })
    s.turn([entry('a', 'module:a#d'), entry('b', 'module:b#e')])
    await vi.waitFor(() => expect(records(s).length).toBe(2))
    expect(records(s).map((record) => [record.outcome, (record.data as { readonly blockedBy?: unknown }).blockedBy])).toEqual([
      ['blocked', ['cycle']],
      ['blocked', ['cycle']],
    ])
    expect(s.fired).toEqual([])
  })
})
