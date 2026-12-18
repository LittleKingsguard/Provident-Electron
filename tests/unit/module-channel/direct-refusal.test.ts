// tests/unit/module-channel/direct-refusal.test.ts — **A REFUSAL THAT CROSSES THE THROWING STORE SEAM IS PRINTABLE** (D-80,
// `D-589`). Authored after the `D-30` sweep: unmarked and gating. The main writer's half landed at `D-565`; this row drives the
// RENDERER half — the direct store a realm module holds — with a store that throws the storeroom's plain object.
import { describe, expect, it } from 'vitest'

import { createModuleChannel } from '../../../src/main/module-channel/index.js'
import { createModuleChannelClient } from '../../../src/renderer/module-channel-client.js'
import { BROKER_EVENTS, type BrokerEvent } from '../../../src/shared/module-broker.js'
import type { ChannelTransport } from '../../../src/shared/module-channels.js'
import type { RegistrationFrame, StoreSurface } from '../../../src/shared/module-contract.js'

const stub = (): StoreSurface => ({
  listen: () => 'handle',
  register: () => undefined,
  removeListener: () => undefined,
  unlisten: () => undefined,
} as unknown as StoreSurface)

const connected = (): { readonly main: ChannelTransport; readonly realm: ChannelTransport } => {
  let realmHandler: ((event: BrokerEvent) => void) | null = null
  let mainHandler: ((event: BrokerEvent) => void) | null = null
  return {
    main: {
      send: (event) => realmHandler?.(event),
      onEvent: (handler) => { mainHandler = handler; return () => { mainHandler = null } },
    },
    realm: {
      send: (event) => mainHandler?.(event),
      onEvent: (handler) => { realmHandler = handler; return () => { realmHandler = null } },
    },
  }
}

const clientWith = (store: StoreSurface): ReturnType<typeof createModuleChannelClient> => {
  const pair = connected()
  const channel = createModuleChannel({
    store: stub(),
    transport: pair.main,
    bindings: () => [],
    invoke: () => undefined,
    requests: () => [],
  })
  const client = createModuleChannelClient({ transport: pair.realm, evaluate: () => undefined, fire: () => undefined, store })
  client.start()
  channel.pushRegistration({ module: 'ms', client: 'function (ctx) { void ctx }', addresses: [['m']] } as RegistrationFrame)
  return client
}

describe('module-channel · the direct store’s thrown refusal is an Error, not an opaque object (D-80)', () => {
  it('DR-1 — a plain `{status,message,address}` throw becomes an Error naming all three, and the refusal rides on it', async () => {
    const thrown = { status: 'refused', reason: 'value-not-admitted', message: 'null at member bundle.preImages', address: ['m', 'corpus'] }
    const store = { ...stub(), write: () => { throw thrown } } as unknown as StoreSurface
    const client = clientWith(store)
    const caught = await client.storeFor('ms').write(['m'], 'file', { bundle: null }).catch((error: unknown) => error)
    expect(caught, 'the rejection is an Error a log line can print').toBeInstanceOf(Error)
    expect((caught as Error).message).toContain('the store refused (refused)')
    expect((caught as Error).message).toContain('null at member bundle.preImages')
    expect((caught as Error).message).toContain('["m","corpus"]')
    expect((caught as { refusal?: unknown }).refusal, 'and the original value is still reachable').toBe(thrown)
  })

  it('DR-2 — an Error passes through unchanged, so a real fault is not re-worded', async () => {
    const thrown = new Error('the disk is full')
    const store = { ...stub(), write: () => { throw thrown } } as unknown as StoreSurface
    const client = clientWith(store)
    const caught = await client.storeFor('ms').write(['m'], 'file', 1).catch((error: unknown) => error)
    expect(caught).toBe(thrown)
  })

})
