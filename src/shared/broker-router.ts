// src/shared/broker-router.ts — **THE SUBSCRIPTION-ROUTED CORE** (Stage 1, `D-368`; **BROADCAST AT STAGE 6**, `D-375`/`D-377`).
//
// **THE RULE**: an event is delivered to every local subscription and **broadcast to the far side unconditionally**; the far
// side delivers it to its own subscribers and records `unrouted` only where none stands. There is no peer mirror, no
// name-gated forward and no deferred queue — the transport's boot queue is the only hold. `dispatch` never re-delivers a
// received event, so the echo is structurally impossible; the `path` still records the sides an event has visited.
//
// No store, no transport implementation, no `src/main/**` import — the channel supplies `send` and each side its handlers.
import type { BrokerEvent } from './module-broker.js'

export interface RouterRecord {
  readonly event: BrokerEvent
  /** What the LOCAL side did with it; the forward is not a second outcome. */
  readonly outcome: 'delivered' | 'unrouted'
  readonly subscriber?: string
}

export interface BrokerRouter {
  /** Register a local subscription; the returned function withdraws it. */
  subscribe(name: string, handler: (event: BrokerEvent) => void, label?: string): () => void
  /** An event raised on THIS side: local delivery, then a broadcast to the other side. */
  dispatch(event: BrokerEvent): void
  /** An event that arrived from the other side: local delivery only (`unrouted` when none stands). */
  receive(event: BrokerEvent): void
}

export interface BrokerRouterOptions {
  readonly side: 'main' | 'realm'
  readonly send: (event: BrokerEvent) => void
  readonly onRecord?: (record: RouterRecord) => void
}

interface Handler {
  readonly fn: (event: BrokerEvent) => void
  readonly label?: string
}

export function createBrokerRouter(options: BrokerRouterOptions): BrokerRouter {
  const side = options.side
  const local = new Map<string, Handler[]>()

  const record = (event: BrokerEvent, outcome: RouterRecord['outcome'], subscriber?: string): void => {
    options.onRecord?.({ event, outcome, ...(subscriber === undefined ? {} : { subscriber }) })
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

  return {
    subscribe(name, handler, label) {
      const held = local.get(name)
      if (held === undefined) local.set(name, [{ fn: handler, ...(label === undefined ? {} : { label }) }])
      else held.push({ fn: handler, ...(label === undefined ? {} : { label }) })
      let live = true
      return () => {
        if (!live) return
        live = false
        const handlers = local.get(name)
        if (handlers === undefined) return
        const index = handlers.findIndex((entry) => entry.fn === handler)
        if (index !== -1) handlers.splice(index, 1)
        if (handlers.length === 0) local.delete(name)
      }
    },
    dispatch(event) {
      const subscriber = deliver(event)
      // **BROADCAST, NOT "IFF A SUBSCRIBER"** (`D-375`): the event crosses to the far side whether or not this side holds a
      // listener; the far side's own `unrouted` record says what it did. A local listener names itself, else the peer.
      record(event, 'delivered', subscriber ?? 'peer')
      if ((event.path ?? []).includes(side)) return
      options.send({ ...event, path: [...(event.path ?? []), side] })
    },
    receive(event) {
      const subscriber = deliver(event)
      record(event, subscriber === undefined ? 'unrouted' : 'delivered', subscriber)
    },
  }
}
