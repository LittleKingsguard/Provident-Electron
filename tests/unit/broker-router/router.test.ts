// tests/unit/broker-router/router.test.ts — **THE BROADCAST RULE** (`D-375`, `D-377`): an event is delivered to every local
// subscriber and broadcast to the far side unconditionally; the far side delivers locally and records `unrouted` only where
// none stands; a received event is never forwarded again. No peer mirror, no deferred queue. UNMARKED and GATING.
import { describe, expect, it } from 'vitest'

import { createBrokerRouter, type BrokerRouter, type RouterRecord } from '../../../src/shared/broker-router.js'
import type { BrokerEvent } from '../../../src/shared/module-broker.js'

interface Harness {
  readonly router: BrokerRouter
  readonly sent: BrokerEvent[]
  readonly records: RouterRecord[]
}

function harness(): Harness {
  const sent: BrokerEvent[] = []
  const records: RouterRecord[] = []
  const router = createBrokerRouter({
    side: 'main',
    send: (event) => { sent.push(event) },
    onRecord: (record) => { records.push(record) },
  })
  return { router, sent, records }
}

const event = (name: string, extra: Partial<BrokerEvent> = {}): BrokerEvent =>
  ({ name, span: 's1', from: 'main', ...extra })

describe('broker-router — broadcast to both sides, the loop guard, and containment (D-375)', () => {
  it('RT-1 — a local subscriber takes the event AND the event is broadcast, with no peer advertisement', () => {
    const { router, sent, records } = harness()
    const seen: BrokerEvent[] = []
    router.subscribe('module:a.changed', (held) => { seen.push(held) }, 'a-listener')
    sent.length = 0 // the subscribe is local; it advertises nothing at Stage 6
    router.dispatch(event('module:a.changed'))
    expect(seen).toHaveLength(1)
    expect(records).toMatchObject([{ outcome: 'delivered', subscriber: 'a-listener' }])
    expect(sent, 'the event crosses even though no peer name was ever advertised').toEqual([
      { name: 'module:a.changed', span: 's1', from: 'main', path: ['main'] },
    ])
  })

  it('RT-2 — an event with NO local listener is still broadcast, and the record names the peer', () => {
    const { router, sent, records } = harness()
    router.dispatch(event('module:a.changed'))
    expect(records).toMatchObject([{ outcome: 'delivered', subscriber: 'peer' }])
    expect(sent.map((held) => held.name)).toEqual(['module:a.changed'])
  })

  it('RT-3 — a received event is delivered locally and NEVER forwarded; with no local listener it is `unrouted`', () => {
    const { router, sent, records } = harness()
    const seen: string[] = []
    router.subscribe('module:a.changed', () => { seen.push('a') })
    sent.length = 0
    router.receive(event('module:b.changed', { from: 'realm', path: ['realm'] }))
    expect(seen).toEqual([])
    router.receive(event('module:a.changed', { from: 'realm', path: ['realm'] }))
    expect(seen).toEqual(['a'])
    expect(sent, 'the receiving side never sends').toEqual([])
    expect(records.map((record) => record.outcome)).toEqual(['unrouted', 'delivered'])
  })

  it('RT-4 — a dispatch whose path already names this side does not cross again (the loop guard)', () => {
    const { router, sent } = harness()
    router.dispatch(event('module:a.changed', { path: ['main'] }))
    expect(sent).toEqual([])
  })

  it('RT-5 — a subscriber that throws is contained: the next subscriber still runs', () => {
    const { router } = harness()
    const seen: string[] = []
    router.subscribe('module:a.changed', () => { throw new Error('boom') })
    router.subscribe('module:a.changed', () => { seen.push('second') })
    router.dispatch(event('module:a.changed'))
    expect(seen).toEqual(['second'])
  })

  it('RT-6 — the returned withdrawal removes that handler and only that handler', () => {
    const { router } = harness()
    const seen: string[] = []
    const off = router.subscribe('module:a.changed', () => { seen.push('first') })
    router.subscribe('module:a.changed', () => { seen.push('second') })
    off()
    router.dispatch(event('module:a.changed'))
    expect(seen).toEqual(['second'])
    off()
    router.dispatch(event('module:a.changed'))
    expect(seen, 'a second withdrawal is the no-op it should be').toEqual(['second', 'second'])
  })
})
