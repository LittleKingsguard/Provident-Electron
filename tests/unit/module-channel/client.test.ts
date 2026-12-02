// tests/unit/module-channel/client.test.ts — the REALM half's unit battery (`docs/L3/module-channel/design.md` §7–§8,
// §11): the event receipt, the fan-out by entry, the async proxy and the registration refusal. UNMARKED and GATING.
// **STAGE 1 (`D-370`) RE-GRAINS THE TWO KINDS TO NAMES**: `provident.registration` and `provident.turn`, and the store act
// is an event awaiting its `replyTo` — the same facts, read through the broker's one shape.
import { describe, expect, it } from 'vitest'
import { createModuleChannelClient } from '../../../src/renderer/module-channel-client.js'
import { BROKER_EVENTS, type BrokerEvent } from '../../../src/shared/module-broker.js'
import { ROUTER_EVENTS } from '../../../src/shared/broker-router.js'
import type { ChannelEntry, ChannelTransport, StoreAnswer } from '../../../src/shared/module-channels.js'
import type { StoreSurface } from '../../../src/shared/module-contract.js'

interface Realm {
  readonly transport: ChannelTransport
  readonly sent: BrokerEvent[]
  readonly requests: BrokerEvent[]
  send(event: BrokerEvent): void
  advertise(names: readonly string[]): void
  listening(): boolean
}

function realm(): Realm {
  let handler: ((event: BrokerEvent) => void) | null = null
  const sent: BrokerEvent[] = []
  const requests: BrokerEvent[] = []
  const transport: ChannelTransport = {
    onEvent: (registered) => {
      handler = registered
      return () => { handler = null }
    },
    send: (event) => {
      sent.push(event)
      if (event.name === BROKER_EVENTS.store) {
        requests.push(event)
        if (handler !== null) handler({ name: event.replyTo ?? '', span: event.span, from: 'main', data: { answer: { echo: (event.data as { verb: string }).verb } } })
      }
    },
  }
  return {
    transport,
    sent,
    requests,
    send: (event) => {
      if (handler === null) throw new Error('no event handler stood')
      handler(event)
    },
    advertise: (names) => {
      if (handler === null) throw new Error('no event handler stood')
      handler({ name: ROUTER_EVENTS.subscribe, span: 'adv', from: 'main', data: { names } })
    },
    listening: () => handler !== null,
  }
}

const entry = (module: string, listener: string, outcome: ChannelEntry['outcome'], data?: unknown): ChannelEntry => ({
  turn: 1, module, listener, outcome, ...(data === undefined ? {} : { data }),
})

describe('module-channel — realm grain: the names, the fan-out, the async proxy (§7–§8)', () => {
  it('MC-9 — a registration event EVALUATES its client source once, through the given evaluator', () => {
    const wire = realm()
    const evaluated: unknown[] = []
    const client = createModuleChannelClient({ transport: wire.transport, evaluate: (frame) => { evaluated.push(frame) }, fire: () => undefined })
    client.start()
    wire.send({ name: BROKER_EVENTS.registration, span: 'r1', from: 'main', data: { module: 'ms', client: 'function (ctx) { void ctx }' } })
    expect(evaluated, 'the frame is `{module, client}` and the realm evaluates it, never a graph text').toEqual([
      { module: 'ms', client: 'function (ctx) { void ctx }' },
    ])
    expect(client.declarationsFor('ms'), 'and the whole frame is held for the later stages').toMatchObject({ module: 'ms' })
  })

  it('MC-10 — a turn event fans out ONE call per entry and fires each client half with the ENTRY', () => {
    const wire = realm()
    const fired: Array<[string, ChannelEntry]> = []
    const client = createModuleChannelClient({ transport: wire.transport, evaluate: () => undefined, fire: (handle, at) => { fired.push([handle, at]); return { status: 'delivered' } } })
    client.start()
    wire.advertise([BROKER_EVENTS.delivery])
    const entries = [entry('a', 'module:a#x', 'return', 1), entry('a', 'module:a#y', 'empty'), entry('b', 'module:b#z', 'passthrough', ['x'])]
    wire.send({ name: BROKER_EVENTS.turn, span: 't1', from: 'main', data: { turn: 1, entries } })
    expect(fired.map(([handle]) => handle), 'every entry, in the event\'s order, grouped by module').toEqual([
      'module:a#x', 'module:a#y', 'module:b#z',
    ])
    expect(fired[0][1], 'the ENTRY is the payload — the arm, the address, the data and the refusal ride it').toEqual(entries[0])
    const reports = wire.sent.filter((event) => event.name === BROKER_EVENTS.delivery)
    expect(reports.map((event) => (event.data as { listener: string }).listener), 'one settlement report per firing').toEqual([
      'module:a#x', 'module:a#y', 'module:b#z',
    ])
  })

  it('MC-11 — the client proxy sends the act as an event and answers a Promise of the reply\'s value', async () => {
    const wire = realm()
    const client = createModuleChannelClient({ transport: wire.transport, evaluate: () => undefined, fire: () => undefined })
    client.start()
    wire.advertise([BROKER_EVENTS.store])
    const answer = await client.storeFor('ms').write(['m'], 'mem', 1)
    expect(wire.requests, 'ONE event, the verb and the caller\'s args by identity, the caller NAMED').toEqual([
      expect.objectContaining({
        name: BROKER_EVENTS.store,
        from: 'realm',
        data: { module: 'ms', verb: 'write', args: [['m'], 'mem', 1] },
      }),
    ])
    expect(answer, 'the answer is the main channel\'s own, not a wrapper').toEqual({ echo: 'write' })
    const surface = client.store as unknown as Record<string, () => Promise<{ reason: string }>>
    expect((await surface.listen!()).reason, 'a registration verb is refused BY NAME on the proxy').toBe('client-registration-refused')
  })

  it('MC-12 — under ONE realm the proxy wraps the store\'s answers in Promises and still refuses registration', async () => {
    const store = {
      read: () => 'literal', readLiteral: () => 'literal', readTiered: () => ({ _tier: 'mem' }), rollback: () => ({}),
      write: () => ({ opId: 'w' }), delete: () => ({ opId: 'd' }), constraints: () => [],
      constraintOn: () => undefined, constraintOff: () => undefined,
    } as unknown as StoreSurface
    const wire = realm()
    const client = createModuleChannelClient({ transport: wire.transport, evaluate: () => undefined, fire: () => undefined, store })
    expect(await client.store.read(['m']), 'the realm store\'s answer is resolved, never a second authority').toBe('literal')
    const proxy = client.store as unknown as Record<string, () => Promise<{ status: string; reason: string }>>
    expect(await proxy.register!()).toMatchObject({ status: 'refused', reason: 'client-registration-refused' })
  })

  it('MC-13 — `start` registers ONE handler and its stop withdraws it', () => {
    const wire = realm()
    const client = createModuleChannelClient({ transport: wire.transport, evaluate: () => undefined, fire: () => undefined })
    const stop = client.start()
    expect(wire.listening(), 'the transport holds the handler after start').toBe(true)
    expect(client.start(), 'a second start returns the SAME stop and registers nothing twice').toBe(stop)
    stop()
    expect(wire.listening(), 'the stop withdraws the handler').toBe(false)
  })
})
