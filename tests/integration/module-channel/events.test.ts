// tests/integration/module-channel/events.test.ts — **THE MODULE-TO-MODULE BUS** (Stage 6, `D-375`/`D-377`): an event emitted
// on either half is broadcast to EVERY listener on both sides; the emitter is namespaced, the foundation's names are not a
// module surface, a withdrawal removes a module's listeners, and the journal names the emitter. UNMARKED and GATING.
import { describe, expect, it } from 'vitest'

import { createModuleChannel } from '../../../src/main/module-channel/index.js'
import { createModuleChannelClient } from '../../../src/renderer/module-channel-client.js'
import type { BrokerEvent } from '../../../src/shared/module-broker.js'
import { reEmitsRenderEvents } from '../../../src/shared/render-event.js'
import type { ChannelTransport } from '../../../src/shared/module-channels.js'
import type { StoreSurface } from '../../../src/shared/module-contract.js'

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

interface Subject {
  readonly channel: ReturnType<typeof createModuleChannel>
  readonly client: ReturnType<typeof createModuleChannelClient>
  readonly seen: Array<[string, unknown]>
}

function subject(): Subject {
  const pair = connected()
  const channel = createModuleChannel({ store: storeStub(), transport: pair.main, bindings: () => [] })
  const client = createModuleChannelClient({ transport: pair.realm, evaluate: () => undefined, fire: () => undefined })
  client.start()
  const seen: Array<[string, unknown]> = []
  client.eventsFor('b').on('module:a.changed', (event) => { seen.push(['b-client', event.data]) })
  client.eventsFor('c').on('module:a.changed', (event) => { seen.push(['c-client', event.data]) })
  channel.eventsFor('a').on('module:a.changed', (event) => { seen.push(['a-main', event.data]) })
  channel.eventsFor('b').on('module:a.changed', (event) => { seen.push(['b-main', event.data]) })
  return { channel, client, seen }
}

const payloads = (s: Subject): Array<[string, unknown]> => s.seen

describe('module-channel — the module event bus, broadcast to both sides (Stage 6, D-375)', () => {
  it('EV-1 — a CLIENT emit reaches every listener on BOTH sides, and the emitter is namespaced', () => {
    const s = subject()
    expect(s.client.eventsFor('a').emit('changed', { n: 1 }), 'the bare name is namespaced to a').toBe(true)
    expect(payloads(s), 'the realm listeners fire first, then the main ones').toEqual([
      ['b-client', { n: 1 }],
      ['c-client', { n: 1 }],
      ['a-main', { n: 1 }],
      ['b-main', { n: 1 }],
    ])
  })

  it('EV-2 — a MAIN emit reaches every listener on both sides too, including the emitter\'s own client half', () => {
    const s = subject()
    expect(s.channel.eventsFor('a').emit('changed', { n: 2 }), 'the bare name is namespaced to a').toBe(true)
    expect(payloads(s), 'the main listeners fire first, then the realm ones').toEqual([
      ['a-main', { n: 2 }],
      ['b-main', { n: 2 }],
      ['b-client', { n: 2 }],
      ['c-client', { n: 2 }],
    ])
  })

  it('EV-3 — the JOURNAL names the emitter, on either origin, with the event\'s own name', () => {
    const s = subject()
    s.client.eventsFor('a').emit('changed', { n: 1 })
    s.channel.eventsFor('a').emit('changed', { n: 2 })
    const records = s.channel.journal({ name: 'module:a.changed' }).records
    expect(records.length, 'both broadcasts are recorded').toBe(2)
    expect(records.map((record) => [record.module, record.outcome])).toEqual([
      ['a', 'delivered'],
      ['a', 'delivered'],
    ])
  })

  it('EV-4 — the FOUNDATION\'S names are not a module surface: `provident.*` neither emits nor subscribes', () => {
    const s = subject()
    expect(s.client.eventsFor('a').emit('provident.turn', { forged: true }), 'a module cannot speak as the foundation').toBe(false)
    const heard: BrokerEvent[] = []
    s.client.eventsFor('b').on('provident.turn', (event) => { heard.push(event) })
    expect(heard, 'and a module cannot listen to the channel\'s internal envelope').toEqual([])
    expect(s.channel.journal({ name: 'provident.turn' }).records, 'nothing was broadcast under it').toEqual([])
  })

  it('EV-5 — one module cannot speak as another: a foreign namespace is refused', () => {
    const s = subject()
    expect(s.client.eventsFor('b').emit('module:a.changed', { forged: true })).toBe(false)
    expect(s.channel.eventsFor('c').emit('module:a.changed', { forged: true })).toBe(false)
    expect(s.seen.filter(([, data]) => (data as { forged?: boolean }).forged === true), 'no forged event stands').toEqual([])
  })

  it('EV-7 — a QUIET emit still delivers the payload, and the hint reaches every subscriber', () => {
    const s = subject()
    const heard: BrokerEvent[] = []
    s.client.eventsFor('b').on('module:a.changed', (event) => { heard.push(event) })
    expect(s.client.eventsFor('a').emit('changed', { n: 9 }, { quiet: true }), 'the client emit is broadcast').toBe(true)
    expect(heard.at(-1)?.data, 'the payload is untouched').toEqual({ n: 9 })
    expect(heard.at(-1)?.quiet, 'and the quiet hint travels with it').toBe(true)
    heard.length = 0
    expect(s.channel.eventsFor('a').emit('changed', { n: 10 }, { quiet: true }), 'the main emit is broadcast too').toBe(true)
    expect([heard.at(-1)?.data, heard.at(-1)?.quiet], 'with the same hint on the main side').toEqual([{ n: 10 }, true])
  })

  it('EV-8 — the `D-461` re-emission predicate: render events and quiet events are excluded; only a realm emitter qualifies', () => {
    const base: BrokerEvent = { name: 'module:a.changed', span: 's', from: 'realm', emitter: 'a' }
    expect(reEmitsRenderEvents(base), 'an ordinary realm model event asks for the paint turn').toBe(true)
    expect(reEmitsRenderEvents({ ...base, quiet: true }), 'a quiet event asks for none').toBe(false)
    expect(reEmitsRenderEvents({ ...base, name: 'module:a.pane-rendered' }), 'a pane render event cannot re-emit itself').toBe(false)
    expect(reEmitsRenderEvents({ ...base, name: 'module:a.stage-rendered' }), 'nor a stage render event').toBe(false)
    expect(reEmitsRenderEvents({ ...base, from: 'main' }), 'the main half is not the displayed paint').toBe(false)
    expect(reEmitsRenderEvents({ name: 'module:a.changed', span: 's', from: 'realm' }), 'an event with no emitter has no panes to name').toBe(false)
    expect(reEmitsRenderEvents({ ...base, name: 'provident.turn' }), 'and a foundation envelope is not a module event').toBe(false)
  })

  it('EV-6 — a withdrawal removes that module\'s subscriptions on its own side, and leaves the others standing', () => {
    const s = subject()
    s.client.withdraw('b')
    s.client.eventsFor('a').emit('changed', { n: 3 })
    expect(payloads(s).map(([who]) => who)).toEqual(['c-client', 'a-main', 'b-main'])
    s.channel.syncModules(['a', 'c'])
    s.seen.length = 0
    s.client.eventsFor('a').emit('changed', { n: 4 })
    expect(payloads(s).map(([who]) => who), 'b is gone on BOTH sides').toEqual(['c-client', 'a-main'])
  })
})
