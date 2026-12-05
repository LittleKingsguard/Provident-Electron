// tests/unit/module-channel/client.test.ts — the REALM half's unit battery (`docs/L3/module-channel/design.md` §7–§8,
// §11): the event receipt, the fan-out by entry, the async proxy and the registration refusal. UNMARKED and GATING.
// **STAGE 1 (`D-370`) RE-GRAINS THE TWO KINDS TO NAMES**: `provident.registration` and `provident.turn`, and the store act
// is an event awaiting its `replyTo` — the same facts, read through the broker's one shape.
import { readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'
import { createModuleChannelClient } from '../../../src/renderer/module-channel-client.js'
import { BROKER_EVENTS, type BrokerEvent } from '../../../src/shared/module-broker.js'
import type { ChannelEntry, ChannelTransport, StoreAnswer } from '../../../src/shared/module-channels.js'
import type { StoreSurface } from '../../../src/shared/module-contract.js'

interface Realm {
  readonly transport: ChannelTransport
  readonly sent: BrokerEvent[]
  readonly requests: BrokerEvent[]
  send(event: BrokerEvent): void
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
  it('MC-14 — A PARTIAL READY FRAME IS MERGED, SO `ctx.call` FROM AN ACTION STILL KNOWS ITS REQUESTS; A FULL FRAME REPLACES (`UR-01`)', async () => {
    let handler: ((event: BrokerEvent) => void) | null = null
    const deliver = (event: BrokerEvent): void => { if (handler !== null) handler(event) }
    const sent: BrokerEvent[] = []
    const transport: ChannelTransport = {
      onEvent: (registered) => { handler = registered; return () => { handler = null } },
      send: (event) => {
        sent.push(event)
        // THE MAIN SIDE'S ANSWER FOR THE DECLARED CALL
        if (event.name === 'module:ms.lookup') {
          deliver({ name: event.replyTo ?? '', span: event.span, from: 'main', data: { status: 'answered', value: 42 } })
        }
      },
    }
    const client = createModuleChannelClient({ transport, evaluate: () => undefined, fire: () => undefined })
    client.start()
    const clientSource = 'function (ctx) { void ctx }'
    deliver({ name: BROKER_EVENTS.registration, span: 'r1', from: 'main', data: {
      module: 'ms', client: clientSource,
      requests: [{ tool: 'lookup' }],
      policies: [{ handle: 'module:ms#a', policy: { timeoutMs: 10 } }],
      constraints: [{ id: 'd', target: 'module:ms#d', after: 'module:ms#a' }],
    } })
    expect(client.declarationsFor('ms')?.requests, 'the activation frame carries the request').toEqual([{ tool: 'lookup' }])
    // **THE READY HANDSHAKE'S REDUCED FRAME** — the arm that used to wipe the declaration.
    deliver({ name: BROKER_EVENTS.registration, span: 'r2', from: 'main', data: { module: 'ms', client: clientSource, partial: true } })
    const held = client.declarationsFor('ms')
    expect(held?.requests, 'the partial frame keeps the standing requests').toEqual([{ tool: 'lookup' }])
    expect(held?.policies, 'and the policies').toEqual([{ handle: 'module:ms#a', policy: { timeoutMs: 10 } }])
    expect(held?.constraints, 'and the constraints').toEqual([{ id: 'd', target: 'module:ms#d', after: 'module:ms#a' }])
    // **THE ACTION'S CALL AFTER READY** — the UR's A-1, through the real `callFor` route.
    expect(await client.callFor('ms')('lookup'), 'a call after the handshake answers, not `call-undeclared`').toEqual({ status: 'answered', value: 42 })
    expect(sent.some((event) => event.name === 'module:ms.lookup'), 'and the call reached the wire').toBe(true)
    // **A FULL FRAME WINS**: a later full registration with no request removes it (no lingering).
    deliver({ name: BROKER_EVENTS.registration, span: 'r3', from: 'main', data: { module: 'ms', client: clientSource } })
    expect(client.declarationsFor('ms')?.requests, 'a full frame without the request replaces').toBeUndefined()
    expect(await client.callFor('ms')('lookup')).toMatchObject({ status: 'refused', reason: 'call-undeclared' })
    // **THE READY SITE SENDS THE FULL FRAME** (`UR-01`'s preferred arm): the re-send composes the activation's own frame from
    // the installed row's source, and only a source that no longer parses falls back to the marked partial.
    const mainSource = readFileSync(new URL('../../../src/main/main.ts', import.meta.url), 'utf8')
    expect(mainSource, 'the ready loop composes the full frame').toContain('fullFrameOf(record.source)')
    expect(mainSource, 'and the fallback is marked partial').toContain('partial: true')
  })

  it('MC-15 — AN IDENTICAL REGISTRATION RE-SEND KEEPS THE CLIENT HALF\'S EVENT SUBSCRIPTIONS; A CHANGED SOURCE CLEARS THEM (`D-462`)', () => {
    const wire = realm()
    const client = createModuleChannelClient({ transport: wire.transport, evaluate: () => undefined, fire: () => undefined })
    client.start()
    const source = 'function (ctx) { ctx.events.on("tick", () => undefined) }'
    const activation = { module: 'ms', client: source, requests: [{ tool: 'lookup' }] }
    wire.send({ name: BROKER_EVENTS.registration, span: 'r1', from: 'main', data: activation })
    const heard: string[] = []
    client.eventsFor('ms').on('tick', (event) => { heard.push(event.span) })
    wire.send({ name: 'module:ms.tick', span: 'e1', from: 'main' })
    expect(heard, 'the client half hears its peer before the handshake').toEqual(['e1'])
    // **THE READY RE-SEND** — the SAME full frame, re-composed (other key order): no bump, no unsubscribe.
    wire.send({ name: BROKER_EVENTS.registration, span: 'r2', from: 'main', data: {
      client: source, requests: [{ tool: 'lookup' }], module: 'ms',
    } })
    wire.send({ name: 'module:ms.tick', span: 'e2', from: 'main' })
    expect(heard, 'the identical re-send does not drop the subscription').toEqual(['e1', 'e2'])
    // **A CHANGED SOURCE** — the old surface belongs to the old source and is cleared before the new one is evaluated.
    wire.send({ name: BROKER_EVENTS.registration, span: 'r3', from: 'main', data: { module: 'ms', client: 'function (ctx) { void ctx }' } })
    wire.send({ name: 'module:ms.tick', span: 'e3', from: 'main' })
    expect(heard, 'a changed source clears the old subscriptions').toEqual(['e1', 'e2'])
    // **A WITHDRAWAL** — nothing of the module's is left behind.
    client.eventsFor('ms').on('tick', (event) => { heard.push(event.span) })
    client.withdraw('ms')
    wire.send({ name: 'module:ms.tick', span: 'e4', from: 'main' })
    expect(heard, 'a withdrawal clears the surface').toEqual(['e1', 'e2'])
  })

})
