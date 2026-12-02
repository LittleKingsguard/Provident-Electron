// src/main/module-channel/index.ts — the ONE composition: the facade, the writer, the router and the journal, and nothing
// else (`docs/L3/module-channel/design.md` §1). **STAGE 1 (`D-370`) MAKES IT A BROKER**: the writer emits `provident.turn`,
// the registration is an event, the client's store act is `provident.store` with `replyTo`, and the router decides what
// stays local and what crosses by the peer's advertised subscriptions (`D-368`).
import type { Activation, RegistrationFrame, StoreSurface } from '../../shared/module-contract.js'
import type { BrokerEvent, JournalPage, JournalQuery } from '../../shared/module-broker.js'
import { BROKER_EVENTS } from '../../shared/module-broker.js'
import { createBrokerRouter, type RouterRecord } from '../../shared/broker-router.js'
import type { ChannelTransport, StoreAnswer, StoreRequest } from '../../shared/module-channels.js'
import { createStoreFacade, type BindingRecord } from './facade.js'
import { createBrokerJournal, moduleOf } from './journal.js'
import { createChannelWriter } from './writer.js'

export interface ModuleChannelOptions {
  readonly store: StoreSurface
  readonly transport: ChannelTransport
  /** The executor's public `activations()`; attached after both objects stand. Absent ⇒ no entry is a module's. */
  readonly bindings?: () => readonly Activation[]
  /** The journal's ring depth; absent is the journal's own default. */
  readonly journalLimit?: number
}
export interface ModuleChannel {
  /** The fifteen-member surface every consumer of the app's store is handed (`design.md` §3). */
  readonly surface: StoreSurface
  /** The executor's `ModuleHost.sendRegistration` is wired to this (`L2` §9). */
  pushRegistration(frame: RegistrationFrame): void
  /** The journal's read: the page's `channel.journal` and the agent's route both call it. */
  journal(query?: JournalQuery): JournalPage
  /** Announce main's subscriptions to the realm (the realm's `hello` also asks for them). */
  hello(): void
}

export function createModuleChannel(options: ModuleChannelOptions): ModuleChannel {
  const records = new Map<string, BindingRecord>()
  const bindings = options.bindings ?? ((): readonly Activation[] => [])
  const journal = createBrokerJournal(options.journalLimit)
  let registrationSeq = 0

  const router = createBrokerRouter({
    side: 'main',
    send: (event) => options.transport.send(event),
    onRecord: (record: RouterRecord) => {
      const module = moduleOf(record.event.data)
      journal.append({
        at: Date.now(),
        name: record.event.name,
        span: record.event.span,
        from: record.event.from,
        ...(record.subscriber === undefined ? {} : { subscriber: record.subscriber }),
        ...(module === undefined ? {} : { module }),
        outcome: record.outcome,
        data: record.event.data,
      })
    },
  })

  const writer = createChannelWriter({ store: options.store, emit: (event) => router.dispatch(event), bindings })
  const surface = createStoreFacade(options.store, writer, records)

  // **THE CLIENT ACT'S ROUTE** (`D-370`): one subscription on `provident.store`, executed against the SAME facade the app's
  // store is handed, answered on the event's `replyTo` name. No second invocation path, no request envelope.
  router.subscribe(BROKER_EVENTS.store, (event) => {
    const request = event.data as StoreRequest | undefined
    if (request === undefined || typeof request !== 'object') return
    const member = (surface as unknown as Record<string, unknown>)[request.verb]
    const value = typeof member === 'function'
      ? (member as (...passed: readonly unknown[]) => unknown)(...request.args)
      : undefined
    const replyName = event.replyTo ?? `${BROKER_EVENTS.store}:reply`
    void Promise.resolve(value).then((settled) => {
      const answer: StoreAnswer = { answer: settled }
      router.dispatch({ name: replyName, span: event.span, from: 'main', data: answer })
    })
  }, 'store')

  // The realm's reports are delivered here so the journal records them; the handlers do nothing else (the record is the
  // subscription's own effect, composed in `onRecord`).
  router.subscribe(BROKER_EVENTS.delivery, () => undefined, 'delivery')
  router.subscribe(BROKER_EVENTS.log, () => undefined, 'log')

  options.transport.onEvent((event) => router.receive(event))

  return {
    surface,
    pushRegistration: (frame) => {
      router.dispatch({
        name: BROKER_EVENTS.registration,
        span: `registration-${(registrationSeq += 1)}`,
        from: 'main',
        data: frame,
      })
    },
    journal: (query) => journal.read(query),
    hello: () => router.hello(),
  }
}
