// src/renderer/module-channel-client.ts — THE REALM END of `module-channel` (`docs/L3/module-channel/design.md` §7–§8).
// **STAGE 1 (`D-370`) PUTS IT ON THE BROKER**: one router, the two core subscriptions (`provident.turn` and
// `provident.registration`), the store act as an event awaiting its `replyTo`, and the per-module proxies that attribute
// every request and log line. It constructs no store and invokes no graph write of its own.
import type { CallAnswer, ClientStoreSurface, Refusal, RegistrationFrame, StoreSurface } from '../shared/module-contract.js'
import type { BrokerEvent } from '../shared/module-broker.js'
import { BROKER_EVENTS, toolEvent } from '../shared/module-broker.js'
import { createBrokerRouter } from '../shared/broker-router.js'
import type { ChannelEntry, ChannelTransport, ClientStoreVerb, StoreAnswer, TurnData } from '../shared/module-channels.js'

export interface ModuleChannelClientOptions {
  readonly transport: ChannelTransport
  /** `module-system`'s client-source evaluation: `CapabilityRouter.registerModule(module, client)` (`L3` §6). */
  readonly evaluate: (frame: { readonly module: string; readonly client: string }) => void
  /** `module-system`'s ONE delivery entry, contained per handle; it answers whether the body settled (`ASM-MC-6`). */
  readonly fire: (handle: string, entry: ChannelEntry) => unknown
  /** Under ONE realm the store is realm-side; the proxy still answers Promises and still refuses registration. */
  readonly store?: StoreSurface
  /** A clock for the delivery record; absent is `Date.now` (tests inject one). */
  readonly now?: () => number
}

export interface ModuleChannelClient {
  /** The client ctx's `store` member: the nine data verbs, each answer a Promise (ASM-MC-1). */
  readonly store: ClientStoreSurface
  /** The SAME nine verbs, with the caller named on every request (`D-370`). */
  storeFor(module: string): ClientStoreSurface
  /** The client ctx's `log`, carried to the journal with the module named. */
  logFor(module: string): (line: string, detail?: unknown) => void
  /** **THE CALL ROUTE** (`D-371`): the caller's own declared tool, answered on `replyTo`. */
  callFor(module: string): (tool: string, args?: unknown) => Promise<CallAnswer>
  /** The declarations a module's registration frame carried; read by the tests and the later stages. */
  declarationsFor(module: string): RegistrationFrame | undefined
  /** Registers the transport and both core subscriptions; the returned function withdraws them. Idempotent. */
  start(): () => void
}

/** The six registration verbs are the foundation's; a client half that reaches one gets a named refusal, not a hole. */
const registration = (verb: string): Refusal => ({
  status: 'refused',
  reason: 'client-registration-refused',
  subject: verb,
  message: `the six registration verbs are the foundation's, not a client half's (${verb})`,
})

const registrationVerbs = ['listen', 'unlisten', 'addConstraint', 'removeConstraint', 'register', 'removeListener'] as const
const dataVerbs = ['read', 'readLiteral', 'readTiered', 'write', 'delete', 'rollback', 'constraints', 'constraintOn', 'constraintOff'] as const

const settled = (value: unknown): { status: 'delivered' | 'refused'; reason?: string } => {
  if (value !== null && typeof value === 'object' && (value as { readonly status?: unknown }).status === 'refused') {
    const reason = (value as { readonly reason?: unknown }).reason
    return { status: 'refused', ...(typeof reason === 'string' ? { reason } : {}) }
  }
  return { status: 'delivered' }
}

/** The client store's ONE event proxy: a `provident.store` event per act, resolved on its `replyTo` name. */
function eventStore(router: ReturnType<typeof createBrokerRouter>, module: string | undefined): ClientStoreSurface {
  let id = 0
  const ask = (verb: ClientStoreVerb) => (...args: readonly unknown[]): Promise<unknown> => new Promise((resolve) => {
    const span = `store-${(id += 1)}`
    const reply = `${span}:reply`
    const off = router.subscribe(reply, (event: BrokerEvent) => {
      off()
      const answer = event.data as StoreAnswer | undefined
      resolve(answer?.answer)
    }, 'reply')
    router.dispatch({
      name: BROKER_EVENTS.store,
      span,
      from: 'realm',
      data: { ...(module === undefined ? {} : { module }), verb, args },
      replyTo: reply,
    })
  })
  const surface: Record<string, unknown> = {}
  for (const verb of dataVerbs) surface[verb] = ask(verb)
  for (const verb of registrationVerbs) surface[verb] = () => Promise.resolve(registration(verb))
  return surface as unknown as ClientStoreSurface
}

/** The under-one-realm arm: the SAME proxy shape over a realm-side store, with the six registration verbs refused. */
function directStore(store: StoreSurface): ClientStoreSurface {
  const surface: Record<string, unknown> = {}
  for (const verb of dataVerbs) surface[verb] = (...args: readonly unknown[]) => Promise.resolve((store[verb] as (...a: readonly unknown[]) => unknown)(...args))
  for (const verb of registrationVerbs) surface[verb] = () => Promise.resolve(registration(verb))
  return surface as unknown as ClientStoreSurface
}

export function createModuleChannelClient(options: ModuleChannelClientOptions): ModuleChannelClient {
  const now = options.now ?? (() => Date.now())
  const router = createBrokerRouter({ side: 'realm', send: (event) => options.transport.send(event) })
  const declarations = new Map<string, RegistrationFrame>()
  let logSeq = 0
  let callSeq = 0
  let stopMessages: (() => void) | null = null

  const refusal = (reason: Refusal['reason'], subject: string, message: string): Refusal =>
    ({ status: 'refused', reason, subject, message })

  const storeFor = (module: string): ClientStoreSurface =>
    options.store === undefined ? eventStore(router, module) : directStore(options.store)

  return {
    store: options.store === undefined ? eventStore(router, undefined) : directStore(options.store),
    storeFor,
    logFor(module) {
      return (line, detail) => {
        router.dispatch({
          name: BROKER_EVENTS.log,
          span: `log-${(logSeq += 1)}`,
          from: 'realm',
          data: { module, line, ...(detail === undefined ? {} : { detail }) },
        })
      }
    },
    declarationsFor(module) {
      return declarations.get(module)
    },
    callFor(module) {
      return (tool, args) => new Promise<CallAnswer>((resolve) => {
        // **THE DECLARATION IS THE ALLOW-LIST** (`D-367`): a name the module did not declare is refused HERE and again at
        // main's door. A `module:` spelling is never the caller's own name, so it is `call-foreign` and not a second route.
        const declared = declarations.get(module)?.requests ?? []
        if (tool.startsWith('module:')) {
          resolve(refusal('call-foreign', tool, `a call names a bare tool of its own module (${tool})`))
          return
        }
        if (!declared.some((request) => request.tool === tool)) {
          resolve(refusal('call-undeclared', tool, `${module} does not declare a request for ${tool}`))
          return
        }
        const span = `call-${(callSeq += 1)}`
        const replyTo = `${span}:reply`
        const off = router.subscribe(replyTo, (event) => {
          off()
          const answer = event.data as CallAnswer | undefined
          resolve(answer ?? refusal('call-unavailable', tool, `no answer stood on ${replyTo}`))
        }, 'call')
        router.dispatch({
          name: toolEvent(module, tool),
          span,
          from: 'realm',
          data: { module, ...(args === undefined ? {} : { args }) },
          replyTo,
        })
      })
    },
    start() {
      if (stopMessages !== null) return stopMessages
      const offTransport = options.transport.onEvent((event) => router.receive(event))
      const offRegistration = router.subscribe(BROKER_EVENTS.registration, (event) => {
        const frame = event.data as RegistrationFrame | undefined
        if (frame === undefined || typeof frame?.module !== 'string' || frame.module === '') return
        declarations.set(frame.module, frame)
        if (typeof frame.client === 'string' && frame.client !== '') {
          options.evaluate({ module: frame.module, client: frame.client })
        }
      }, 'registration')
      const offTurn = router.subscribe(BROKER_EVENTS.turn, (event) => {
        const data = event.data as TurnData | undefined
        if (data === undefined || !Array.isArray(data.entries)) return
        // THE BATCH IS THE EVENT; THE FIRING IS PER ENTRY, IN THE EVENT'S ORDER (`D-320`, `S-13`). The grouping below is
        // an ORDERING DEVICE and no call boundary: an entry names exactly ONE handle (`ChannelEntry.listener`).
        const byModule = new Map<string, ChannelEntry[]>()
        for (const entry of data.entries) {
          const held = byModule.get(entry.module)
          if (held === undefined) byModule.set(entry.module, [entry])
          else held.push(entry)
        }
        for (const entries of byModule.values()) {
          for (const entry of entries) {
            const at = now()
            const outcome = settled(options.fire(entry.listener, entry))
            router.dispatch({
              name: BROKER_EVENTS.delivery,
              span: `${event.span}:${entry.listener}`,
              from: 'realm',
              data: {
                turn: data.turn,
                module: entry.module,
                listener: entry.listener,
                outcome: outcome.status,
                durationMs: now() - at,
                ...(outcome.reason === undefined ? {} : { reason: outcome.reason }),
              },
            })
          }
        }
      }, 'turn')
      router.hello()
      stopMessages = () => {
        offTurn()
        offRegistration()
        offTransport()
      }
      return stopMessages
    },
  }
}
