// tests/unit/broker-router/router.test.ts — **THE SUBSCRIPTION RULE** (`D-368`, and its current grain before Stage 6 replaces it
// with broadcast, `D-375`/`D-376`): local delivery, the peer mirror, the deferred flush, the loop guard, `unrouted`/`dropped`,
// and the control events that are never data. UNMARKED and GATING.
import { describe, expect, it } from 'vitest'

import { createBrokerRouter, ROUTER_EVENTS, type BrokerRouter, type RouterRecord } from '../../../src/shared/broker-router.js'
import type { BrokerEvent } from '../../../src/shared/module-broker.js'

interface Harness {
  readonly router: BrokerRouter
  readonly sent: BrokerEvent[]
  readonly records: RouterRecord[]
}

function harness(limit = 4): Harness {
  const sent: BrokerEvent[] = []
  const records: RouterRecord[] = []
  const router = createBrokerRouter({
    side: 'main',
    send: (event) => { sent.push(event) },
    onRecord: (record) => { records.push(record) },
    limit,
  })
  return { router, sent, records }
}

const event = (name: string, extra: Partial<BrokerEvent> = {}): BrokerEvent =>
  ({ name, span: 's1', from: 'main', ...extra })

const advertise = (router: BrokerRouter, names: readonly string[]): void => {
  router.receive({ name: ROUTER_EVENTS.subscribe, span: 'c1', from: 'realm', data: { names } })
}

describe('broker-router — local delivery, the peer mirror, and what never crosses (D-368)', () => {
  it('RT-1 — a local subscriber takes the event, the record names it, and no forward stands without a peer name', () => {
    const { router, sent, records } = harness()
    const seen: BrokerEvent[] = []
    router.subscribe('module:a.changed', (held) => { seen.push(held) }, 'a-listener')
    sent.length = 0 // the local subscribe's own advertisement is a control, not this row's subject
    router.dispatch(event('module:a.changed'))
    expect(seen).toHaveLength(1)
    expect(records).toMatchObject([{ outcome: 'delivered', subscriber: 'a-listener' }])
    expect(sent, 'no peer advertised the name, so no forward').toEqual([])
  })

  it('RT-2 — an event with no subscriber anywhere is `unrouted` and held for a later advertisement', () => {
    const { router, sent, records } = harness()
    router.dispatch(event('module:a.changed'))
    expect(records).toMatchObject([{ outcome: 'unrouted' }])
    expect(sent).toEqual([])
    advertise(router, ['module:a.changed'])
    expect(sent, 'the deferred event flushed ONCE').toMatchObject([{ name: 'module:a.changed', path: ['main'] }])
  })

  it('RT-3 — a peer name is the forward condition, and the forwarded event carries the sender\'s side in `path`', () => {
    const { router, sent } = harness()
    advertise(router, ['module:a.changed'])
    router.dispatch(event('module:a.changed'))
    expect(sent).toEqual([{ name: 'module:a.changed', span: 's1', from: 'main', path: ['main'] }])
  })

  it('RT-4 — a received event is delivered locally and NEVER forwarded again (the loop guard)', () => {
    const { router, sent } = harness()
    advertise(router, ['module:a.changed', 'module:b.changed'])
    const seen: string[] = []
    router.subscribe('module:a.changed', () => { seen.push('a') })
    sent.length = 0 // the local subscribe's own advertisement is a control, not this row's subject
    router.receive(event('module:b.changed', { from: 'realm', path: ['realm'] }))
    expect(seen, 'a name with no local subscriber is not delivered').toEqual([])
    router.receive(event('module:a.changed', { from: 'realm', path: ['realm'] }))
    expect(seen).toEqual(['a'])
    expect(sent, 'the received side never sends').toEqual([])
  })

  it('RT-5 — the deferred queue is BOUNDED: overflow drops the OLDEST and records it', () => {
    const { router, sent, records } = harness(1)
    router.dispatch(event('module:a.first'))
    router.dispatch(event('module:a.second'))
    expect(records.filter((record) => record.outcome === 'dropped').map((record) => record.event.name)).toEqual(['module:a.first'])
    advertise(router, ['module:a.first', 'module:a.second'])
    expect(sent.map((held) => held.name), 'only the retained (newest) event flushes').toEqual(['module:a.second'])
  })

  it('RT-6 — the control events are the mirror and never reach an app handler; `hello` answers with the names', () => {
    const { router, sent } = harness()
    const seen: string[] = []
    router.subscribe('provident.subscribe', () => { seen.push('app') })
    router.subscribe('module:a.changed', () => { seen.push('a') }, 'a')
    router.receive({ name: ROUTER_EVENTS.subscribe, span: 'c1', from: 'realm', data: { names: ['module:a.changed'] } })
    expect(seen, 'the control event updated the mirror and was not delivered').toEqual([])
    expect(router.peerNames()).toEqual(['module:a.changed'])
    router.receive({ name: ROUTER_EVENTS.unsubscribe, span: 'c2', from: 'realm', data: { names: ['module:a.changed'] } })
    expect(router.peerNames()).toEqual([])
    sent.length = 0
    router.receive({ name: ROUTER_EVENTS.hello, span: 'c3', from: 'realm', data: {} })
    expect(sent, 'hello is answered with THIS side\'s names').toContainEqual(
      expect.objectContaining({ name: ROUTER_EVENTS.subscribe, data: { names: ['provident.subscribe', 'module:a.changed'] } }),
    )
  })

  it('RT-7 — a subscriber that throws is contained: the next subscriber still runs', () => {
    const { router } = harness()
    const seen: string[] = []
    router.subscribe('module:a.changed', () => { throw new Error('boom') })
    router.subscribe('module:a.changed', () => { seen.push('second') })
    router.dispatch(event('module:a.changed'))
    expect(seen).toEqual(['second'])
  })

  it('RT-8 — `unsubscribe` withdraws the peer name, so the next event is not forwarded', () => {
    const { router, sent } = harness()
    advertise(router, ['module:a.changed'])
    router.receive({ name: ROUTER_EVENTS.unsubscribe, span: 'c2', from: 'realm', data: { names: ['module:a.changed'] } })
    router.dispatch(event('module:a.changed'))
    expect(sent).toEqual([])
  })
})
