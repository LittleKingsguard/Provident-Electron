// tests/integration/module-channel/calls.test.ts — **THE CALL** (Stage 2, `D-371`): the client half asks its own main
// half, the host executes the executor's ONE door, and the answer is a value on the caller's `replyTo`. UNMARKED and
// GATING (`D-40`).
//
// WHAT IS DRIVEN: the REAL `createModuleChannel` and `createModuleChannelClient` over a connected event pair, with the
// executor's door stood in by its OWN two answers (`value` / `Refusal`) — the door's body is `module-system`'s battery.
// The rows measure the ALLOW-LIST (`requests`), the OWN-MODULE scope (`call-foreign`), the portability refusal, the
// refusal pass-through, and the ONE span that joins the call and its answer in the journal.
import { describe, expect, it } from 'vitest'

import { createModuleChannel } from '../../../src/main/module-channel/index.js'
import { createModuleChannelClient } from '../../../src/renderer/module-channel-client.js'
import { BROKER_EVENTS, toolEvent, type BrokerEvent } from '../../../src/shared/module-broker.js'
import { ROUTER_EVENTS } from '../../../src/shared/broker-router.js'
import type { ChannelTransport } from '../../../src/shared/module-channels.js'
import type { CallAnswer, Refusal, StoreSurface } from '../../../src/shared/module-contract.js'

/** A store double with the four verbs the channel's construction touches; no write is driven here. */
const storeStub = (): StoreSurface => ({
  listen: () => 'handle',
  register: () => undefined,
  removeListener: () => undefined,
  unlisten: () => undefined,
} as unknown as StoreSurface)

interface Pair {
  readonly main: ChannelTransport
  readonly realm: ChannelTransport
  readonly sent: BrokerEvent[]
}

function connected(): Pair {
  let realmHandler: ((event: BrokerEvent) => void) | null = null
  let mainHandler: ((event: BrokerEvent) => void) | null = null
  const sent: BrokerEvent[] = []
  const main: ChannelTransport = {
    send: (event) => { sent.push(event); realmHandler?.(event) },
    onEvent: (handler) => { mainHandler = handler; return () => { mainHandler = null } },
  }
  const realm: ChannelTransport = {
    send: (event) => { sent.push(event); mainHandler?.(event) },
    onEvent: (handler) => { realmHandler = handler; return () => { realmHandler = null } },
  }
  return { main, realm, sent }
}

interface Subject {
  readonly channel: ReturnType<typeof createModuleChannel>
  readonly client: ReturnType<typeof createModuleChannelClient>
  readonly pair: Pair
  readonly calls: Array<{ readonly name: string; readonly args: unknown }>
}

function subject(answer: (name: string, args: unknown) => unknown, requests: readonly string[] = ['search']): Subject {
  const pair = connected()
  const calls: Array<{ name: string; args: unknown }> = []
  const channel = createModuleChannel({
    store: storeStub(),
    transport: pair.main,
    invoke: (name, args) => {
      calls.push({ name, args })
      return answer(name, args)
    },
    requests: () => requests,
  })
  const client = createModuleChannelClient({
    transport: pair.realm,
    evaluate: () => undefined,
    fire: () => undefined,
  })
  client.start()
  channel.hello()
  channel.syncTools([toolEvent('m', 'search')])
  channel.pushRegistration({
    module: 'm',
    client: 'function (ctx) { void ctx }',
    requests: [{ tool: 'search' }],
  })
  return { channel, client, pair, calls }
}

const refusal = (reason: string): Refusal => ({ status: 'refused', reason: reason as Refusal['reason'], subject: 'x', message: 'refused' })

describe('module-channel — the call: declared, own-module, answered by the one door (Stage 2, D-371)', () => {
  it('CALL-1 — a client half asks its own tool and reads the VALUE the door answered', async () => {
    const s = subject((name, args) => ({ tool: name, args }))
    const answer = await s.client.callFor('m')('search', { q: 1 })
    expect(answer).toEqual({ status: 'answered', value: { tool: 'module:m.search', args: { q: 1 } } })
    expect(s.calls, 'ONE call, the published name and the args by identity').toEqual([{ name: 'module:m.search', args: { q: 1 } }])
  })

  it('CALL-2 — a name the module did not declare is `call-undeclared` and never reaches the door', async () => {
    const s = subject(() => 'never')
    const answer = await s.client.callFor('m')('write') as Refusal
    expect(answer).toMatchObject({ status: 'refused', reason: 'call-undeclared', subject: 'write' })
    expect(s.calls, 'the door was never asked').toEqual([])
  })

  it('CALL-3 — a `module:` spelling is `call-foreign`: a call names a bare tool of its OWN module', async () => {
    const s = subject(() => 'never')
    const answer = await s.client.callFor('m')('module:other.search') as Refusal
    expect(answer).toMatchObject({ status: 'refused', reason: 'call-foreign' })
    expect(s.calls).toEqual([])
  })

  it('CALL-4 — main refuses a caller that is not the tool\'s owner, even if the wire let the event through', async () => {
    const s = subject(() => 'never')
    const reply = 'forged:reply'
    s.pair.realm.send({ name: ROUTER_EVENTS.subscribe, span: 'adv', from: 'realm', data: { names: [reply] } })
    s.pair.realm.send({ name: toolEvent('m', 'search'), span: 'forged', from: 'realm', data: { module: 'other', args: null }, replyTo: reply })
    const answer = s.pair.sent.filter((event) => event.name === reply).at(-1)?.data as CallAnswer | undefined
    expect(answer, 'the answer is a VALUE naming the refusal, not a throw').toMatchObject({ status: 'refused', reason: 'call-foreign' })
    expect(s.calls, 'and the door never ran').toEqual([])
  })

  it('CALL-5 — an answer the wire cannot carry is `not-transport-safe`, and the door\'s REFUSAL passes through by name', async () => {
    const s = subject((name) => name.endsWith('.search') ? () => 1 : refusal('handler-threw'))
    const unportable = await s.client.callFor('m')('search') as Refusal
    expect(unportable).toMatchObject({ status: 'refused', reason: 'not-transport-safe' })

    const refusing = subject(() => refusal('tool-unknown'))
    const passed = await refusing.client.callFor('m')('search') as Refusal
    expect(passed, 'the executor\'s refusal is the answer, not a second wrapper').toEqual(refusal('tool-unknown'))
  })

  it('CALL-6 — the journal carries the call and its answer on ONE span, filtered by name', async () => {
    const s = subject(() => 42)
    const answer = await s.client.callFor('m')('search', null)
    expect(answer).toEqual({ status: 'answered', value: 42 })
    const records = s.channel.journal().records
    const call = records.find((record) => record.name === 'module:m.search')
    expect(call, 'the call is a record under the tool\'s own name').toBeDefined()
    const reply = records.find((record) => record.name === call?.span + ':reply')
    expect(reply, 'and the answer is a record on the replyTo name').toBeDefined()
    expect(reply?.span, 'the two share ONE span').toBe(call?.span)
    expect(s.channel.journal({ name: 'module:m.search' }).records.map((record) => record.name)).toEqual(['module:m.search'])
  })
})
