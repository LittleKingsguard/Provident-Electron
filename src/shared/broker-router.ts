// src/shared/broker-router.ts — **THE SUBSCRIPTION-ROUTED CORE** (Stage 1, `D-368`/`D-370`). One router per side; the
// routing rule is the user's: an event is delivered to the local subscribers and forwarded iff the PEER's registry holds
// a matching subscription. Kind is irrelevant: the name is the key. No store, no transport implementation, no
// `src/main/**` import — the channel supplies `send` and each side supplies its handlers.
//
// **THE CONTROL EVENTS ARE THE MIRROR** (`hello`, `subscribe`, `unsubscribe`): a side advertises the names it holds, so
// the other side can decide whether a forward is warranted rather than broadcasting. **A BOOT RACE IS THE REASON THE
// DEFERRED QUEUE EXISTS**: main dispatches a turn before the realm has started, so the event is deferred and flushed
// when the far side advertises the name — the same delivery the old push queue gave, now stated as a subscription fact.
import type { BrokerEvent } from './module-broker.js'

export const ROUTER_EVENTS = {
  hello: 'provident.hello',
  subscribe: 'provident.subscribe',
  unsubscribe: 'provident.unsubscribe',
} as const

export interface RouterRecord {
  readonly event: BrokerEvent
  /** What the LOCAL side did with it; a forward is not a second outcome. */
  readonly outcome: 'delivered' | 'unrouted' | 'dropped'
  readonly subscriber?: string
}

export interface BrokerRouter {
  /** Register a local subscription. The first handler under a name advertises it to the peer; the last withdraws it. */
  subscribe(name: string, handler: (event: BrokerEvent) => void, label?: string): () => void
  /** An event raised on THIS side: local delivery, then a forward iff the peer holds the name. */
  dispatch(event: BrokerEvent): void
  /** An event that arrived from the peer: local delivery only — the sender already made the forward decision. */
  receive(event: BrokerEvent): void
  /** Announce this side's names to the peer (the channel calls it once both transports stand). */
  hello(): void
  /** The peer's advertised names, in the order they were learnt. */
  peerNames(): readonly string[]
}

export interface BrokerRouterOptions {
  readonly side: 'main' | 'realm'
  readonly send: (event: BrokerEvent) => void
  readonly onRecord?: (record: RouterRecord) => void
  /** The deferred queue's depth; overflow drops the OLDEST and records it (`D-368`'s bounded queue). */
  readonly limit?: number
}

interface Handler {
  readonly fn: (event: BrokerEvent) => void
  readonly label?: string
}

export function createBrokerRouter(options: BrokerRouterOptions): BrokerRouter {
  const side = options.side
  const limit = options.limit ?? 256
  const local = new Map<string, Handler[]>()
  const peer = new Set<string>()
  const deferred: BrokerEvent[] = []
  let counter = 0

  const span = (): string => `router-${(counter += 1)}`

  const record = (event: BrokerEvent, outcome: RouterRecord['outcome'], subscriber?: string): void => {
    options.onRecord?.({ event, outcome, ...(subscriber === undefined ? {} : { subscriber }) })
  }

  const control = (name: string, names: readonly string[]): void => {
    options.send({ name, span: span(), from: side, data: { names } })
  }

  const deliver = (event: BrokerEvent): string | undefined => {
    const handlers = local.get(event.name) ?? []
    if (handlers.length === 0) return undefined
    for (const handler of handlers) {
      try {
        handler.fn(event)
      } catch {
        // A subscriber's throw is CONTAINED: the batch and the other subscribers are untouched (`S-13`'s rule, one grain up).
      }
    }
    return handlers[0]?.label ?? event.name
  }

  const forward = (event: BrokerEvent): void => {
    if (!peer.has(event.name)) return
    if ((event.path ?? []).includes(side)) return
    options.send({ ...event, path: [...(event.path ?? []), side] })
  }

  const flush = (names: readonly string[]): void => {
    const wanted = new Set(names)
    for (let index = 0; index < deferred.length;) {
      const event = deferred[index] as BrokerEvent
      if (!wanted.has(event.name)) {
        index += 1
        continue
      }
      deferred.splice(index, 1)
      forward(event)
    }
  }

  const defer = (event: BrokerEvent): void => {
    deferred.push(event)
    if (deferred.length <= limit) return
    const dropped = deferred.shift()
    if (dropped !== undefined) record(dropped, 'dropped')
  }

  const mirror = (event: BrokerEvent): boolean => {
    if (event.name === ROUTER_EVENTS.hello) {
      control(ROUTER_EVENTS.subscribe, [...local.keys()])
      return true
    }
    if (event.name === ROUTER_EVENTS.subscribe) {
      const data = event.data as { readonly names?: unknown } | undefined
      const names = Array.isArray(data?.names) ? data.names.filter((name): name is string => typeof name === 'string') : []
      for (const name of names) peer.add(name)
      flush(names)
      return true
    }
    if (event.name === ROUTER_EVENTS.unsubscribe) {
      const data = event.data as { readonly names?: unknown } | undefined
      const names = Array.isArray(data?.names) ? data.names.filter((name): name is string => typeof name === 'string') : []
      for (const name of names) peer.delete(name)
      return true
    }
    return false
  }

  return {
    subscribe(name, handler, label) {
      const held = local.get(name)
      if (held === undefined) {
        local.set(name, [{ fn: handler, ...(label === undefined ? {} : { label }) }])
        control(ROUTER_EVENTS.subscribe, [name])
      } else {
        held.push({ fn: handler, ...(label === undefined ? {} : { label }) })
      }
      let live = true
      return () => {
        if (!live) return
        live = false
        const handlers = local.get(name)
        if (handlers === undefined) return
        const index = handlers.findIndex((entry) => entry.fn === handler)
        if (index !== -1) handlers.splice(index, 1)
        if (handlers.length === 0) {
          local.delete(name)
          control(ROUTER_EVENTS.unsubscribe, [name])
        }
      }
    },
    dispatch(event) {
      if (mirror(event)) return
      const subscriber = deliver(event)
      // **ONE RECORD PER EVENT ON ITS ORIGIN SIDE**: a local subscriber names itself, a forward names the peer, and an
      // event with neither is `unrouted` and deferred. A forwarded event is NOT invisible to the journal (`D-371`).
      if (subscriber !== undefined) record(event, 'delivered', subscriber)
      else if (peer.has(event.name)) record(event, 'delivered', 'peer')
      else record(event, 'unrouted')
      if (peer.has(event.name)) forward(event)
      else if (subscriber === undefined) defer(event)
    },
    receive(event) {
      if (mirror(event)) return
      const subscriber = deliver(event)
      record(event, subscriber === undefined ? 'unrouted' : 'delivered', subscriber)
    },
    hello() {
      control(ROUTER_EVENTS.hello, [])
    },
    peerNames() {
      return [...peer]
    },
  }
}
