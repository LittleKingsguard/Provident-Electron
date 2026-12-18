// src/renderer/module-channel-client.ts — THE REALM END of `module-channel` (`docs/L3/module-channel/design.md` §7–§8).
// Stage 1 put it on the broker; Stage 3 added the policy; **STAGE 4 (`D-373`) ADDS THE GLOBAL CONSTRAINT GRAPH**: one
// dependency is one row (`after` XOR `transform`), the turn is fired in the graph's order (the message's order where no
// edge says otherwise), a blocked/skipped entry is a RECORD, a transformer is a STEP that may replace the target's data,
// and the graph is global — so a required module's edge is ordered exactly as an own one.
import type { CallAnswer, ClientStoreSurface, Refusal, RefusalName, RegistrationFrame, StorageHandle, StoreSurface } from '../shared/module-contract.js'
import type { BrokerEvent, CallPolicy, ConstraintDeclaration, DeliveryPolicy, ModuleEvents } from '../shared/module-broker.js'
import { BROKER_EVENTS, BROKER_LIMITS, emittedEventName, handleOwner, subscribedEventName, toolEvent } from '../shared/module-broker.js'
import { createBrokerRouter } from '../shared/broker-router.js'
import { addressWithinScope, foundationPairId, ownsStoreListenerHandle, pairOf, type StoreAddress } from '../shared/store-scope.js'
import { renderableRefusal } from '../shared/refusal-printable.js'
import type { ChannelEntry, ChannelTransport, ClientStorageVerb, ClientStoreVerb, StorageAnswer, StoreAnswer, TurnData } from '../shared/module-channels.js'

export interface ModuleChannelClientOptions {
  readonly transport: ChannelTransport
  /** **THE LOADING INDICATOR'S ACTIVITY BRACKET** (`D-497`): a client half's `ctx.call` is one unit of data passing. The
   *  pair is called once per call, around the whole attempt/retry/timeout lifetime, and is the caller's (the renderer's)
   *  indicator, never a second channel. Absent is a no-op. */
  readonly activity?: { begin(): void; end(): void }
  /** `module-system`'s client-source evaluation: `CapabilityRouter.registerModule(module, client)` (`L3` §6). */
  readonly evaluate: (frame: RegistrationFrame) => void
  /** `module-system`'s ONE delivery entry, contained per handle; it answers whether the body settled (`ASM-MC-6`). */
  readonly fire: (handle: string, entry: ChannelEntry) => unknown
  /** Under ONE realm the store is realm-side; the proxy still answers Promises and still refuses registration. */
  readonly store?: StoreSurface
  /** A clock for the record; absent is `Date.now` (tests inject one). */
  readonly now?: () => number
  /** **THE HOST'S EVENT OBSERVER** (`D-461`): every event the realm router delivers or receives, in arrival order. The
   *  renderer uses it to re-emit the targeted pane/stage render event after a module's model event, so the paint has a
   *  guaranteed turn. It is a read-only observer; it never changes routing. */
  readonly onEvent?: (event: BrokerEvent) => void
  /** **THE ONLY DELAY** (`D-372`): the retry interval and the timeout both await this, so a test drives a fake clock. */
  readonly defer?: (ms: number) => Promise<void>
  /** **THE MODULE'S EFFECTIVE STORE SCOPE** (`D-468`): the host's census resolves the module's own declared addresses,
   *  its families' roots and the roots declared by the modules it requires. Absent (a node fixture), the registration
   *  frame's own `addresses`/`familyRoots` are the whole scope. */
  readonly scopeFor?: (module: string) => readonly StoreAddress[]
}

export interface ModuleChannelClient {
  readonly store: ClientStoreSurface
  storeFor(module: string): ClientStoreSurface
  /** **THE MODULE'S OWN STORAGE DOOR** (`D-426`): `storage(name)` answers the handle whose four verbs ride the wire. */
  storageFor(module: string): (name: string) => StorageHandle
  logFor(module: string): (line: string, detail?: unknown) => void
  callFor(module: string): (tool: string, args?: unknown, policy?: CallPolicy) => Promise<CallAnswer>
  /** **THE MODULE-TO-MODULE BUS** (`D-375`): emit namespaced, listen to any `module:*`. */
  eventsFor(module: string): ModuleEvents
  /** **A FOUNDATION-OWNED SUBSCRIPTION** (`D-483`): the render pipeline listens for a module's render intent without
   *  pretending to be a module. The router's owner label is `foundation`; the subscription is withdrawn with the caller. */
  subscribeFoundation(name: string, handler: (event: BrokerEvent) => void): () => void
  /** **THE CROSS-CHANNEL RENDER MIRROR** (`D-461`): a displayed live apply hands the same `(nodeId, mutations)` to an
   *  active SSR twin. Foundation control event; no module can emit or subscribe to it. */
  mirrorRender(nodeId: string, mutations: unknown): void
  /** **THE FOREST MIRROR** (`D-483`): the foundation hands the SAME final forest to the main SSR twin; the twin applies it
   *  to its own target. Foundation-only; a module cannot reach it. */
  mirrorForest(nodeId: string, forest: unknown): void
  declarationsFor(module: string): RegistrationFrame | undefined
  /** **THE MODULE IS GONE** (`D-372`/`D-373`): a pending retry, timeout or constraint edge is dropped, `aborted`. */
  withdraw(module: string): void
  start(): () => void
}

type Outcome = 'delivered' | 'refused' | 'timeout' | 'blocked' | 'skipped' | 'aborted'

interface BodyResult {
  readonly outcome: Outcome
  readonly value?: unknown
}

/** **THE WIRE ARM CANNOT CARRY A LISTENER BODY** (`D-470`): a client with no direct store answers the four listener verbs
 *  with this named refusal. A direct store (the app's) installs the listener at the module's own `module:<name>:store:<key>`
 *  handle and its declared addresses through `StoreScope`. */
const registration = (verb: string): Refusal => ({
  status: 'refused',
  reason: 'client-registration-refused',
  subject: verb,
  message: `the four listener-registration verbs are the foundation's, not a client half's (${verb})`,
})

const registrationVerbs = ['listen', 'unlisten', 'register', 'removeListener'] as const
const dataVerbs = ['read', 'readLiteral', 'readTiered', 'write', 'delete', 'rollback', 'constraints', 'constraintOn', 'constraintOff', 'addConstraint', 'removeConstraint'] as const
/** The data verbs that are a `ConstraintPair` call and therefore pass the own-data scope (`D-466`). */
const constraintVerbs: ReadonlySet<string> = new Set(['addConstraint', 'removeConstraint', 'constraintOn', 'constraintOff'])

/** **WHAT A MODULE'S STORE CONSTRAINTS MAY REACH** (`D-466`): the addresses it declared as family roots or has already
 *  written, and the pair ids it created. The guard is the client's, so both store arms answer the same rule. */
interface StoreScope {
  writeAddress(verb: string, address: unknown): Refusal | null
  guard(verb: string, args: readonly unknown[]): Refusal | null
  listenHandle(handle: unknown): Refusal | null
  listenAddresses(addresses: unknown): Refusal | null
  rememberPair(pair: unknown): void
  forgetPair(id: string): void
  rememberListener(handle: string, name: string, off?: () => void): void
  forgetListener(handle: string): void
  listenerName(handle: string): string
}

const constraintRefusal = (reason: RefusalName, subject: string, message: string): Refusal => {
  const refusal: Refusal = { status: 'refused', reason, subject, message }
  // **A VALUE THAT IS LOGGED MUST PRINT** (D-80, `D-589`): a consumer that writes `'…: ' + answer` over a plain object prints
  // `[object Object]`. The method is non-enumerable, so the refusal's JSON (and its wire shape) is unchanged.
  Object.defineProperty(refusal, 'toString', { value: () => `${reason}: ${message}`, enumerable: false })
  return refusal
}

const isThenable = (value: unknown): value is PromiseLike<unknown> =>
  value !== null && (typeof value === 'object' || typeof value === 'function')
  && typeof (value as { readonly then?: unknown }).then === 'function'

const settled = (value: unknown): { status: 'delivered' | 'refused'; reason?: string } => {
  if (value !== null && typeof value === 'object' && (value as { readonly status?: unknown }).status === 'refused') {
    const reason = (value as { readonly reason?: unknown }).reason
    return { status: 'refused', ...(typeof reason === 'string' ? { reason } : {}) }
  }
  return { status: 'delivered' }
}

const messageOf = (error: unknown): string => {
  const printable = renderableRefusal(error)
  return printable instanceof Error ? printable.message : String(printable)
}

const callPolicyInBounds = (policy: CallPolicy | undefined): boolean => {
  if (policy === undefined) return true
  const inRange = (value: number | undefined, limit: { readonly min: number; readonly max: number }): boolean =>
    value === undefined || (Number.isInteger(value) && value >= limit.min && value <= limit.max)
  return inRange(policy.timeoutMs, BROKER_LIMITS.timeoutMs)
    && inRange(policy.retries, BROKER_LIMITS.retries)
    && inRange(policy.retryIntervalMs, BROKER_LIMITS.retryIntervalMs)
}

function eventStore(router: ReturnType<typeof createBrokerRouter>, module: string | undefined, scope: StoreScope): ClientStoreSurface {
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
  for (const verb of dataVerbs) {
    surface[verb] = (...args: readonly unknown[]): Promise<unknown> => {
      const refused = scope.guard(verb, args) ?? (verb === 'write' || verb === 'delete' ? scope.writeAddress(verb, args[0]) : null)
      if (refused !== null) return Promise.resolve(refused)
      const sent = ask(verb)(...args)
      if (verb === 'addConstraint') return sent.then((answer) => { scope.rememberPair(args[0]); return answer })
      if (verb === 'removeConstraint') return sent.then((answer) => { scope.forgetPair(pairOf(args[0]).id); return answer })
      return sent
    }
  }
  for (const verb of registrationVerbs) surface[verb] = () => Promise.resolve(registration(verb))
  return surface as unknown as ClientStoreSurface
}

/** **THE CLIENT'S STORAGE DOOR OVER THE BROKER** (`D-426`): each verb is one `provident.storage` request carrying the caller
 *  and the declared root NAME, answered on a per-request reply name. The handle is the main table's own async shape, so a
 *  client half's code is the same code its main half would write. */
function eventStorage(router: ReturnType<typeof createBrokerRouter>, module: string): (name: string) => StorageHandle {
  let id = 0
  const ask = (root: string, verb: ClientStorageVerb) => (...args: readonly unknown[]): Promise<unknown> => new Promise((resolve) => {
    const span = `storage-${(id += 1)}`
    const reply = `${span}:reply`
    const off = router.subscribe(reply, (event: BrokerEvent) => {
      off()
      const answer = event.data as StorageAnswer | undefined
      resolve(answer?.answer)
    }, 'reply')
    router.dispatch({
      name: BROKER_EVENTS.storage,
      span,
      from: 'realm',
      data: { module, root, verb, args },
      replyTo: reply,
    })
  })
  return (name) => ({
    read: ask(name, 'read') as StorageHandle['read'],
    write: ask(name, 'write') as StorageHandle['write'],
    list: ask(name, 'list') as StorageHandle['list'],
    remove: ask(name, 'remove') as StorageHandle['remove'],
  })
}

/** **THE BROKER IS THE STORE-LISTENER PASSTHROUGH** (`D-471`): the store's own body is the CHANNEL's; it dispatches a
 *  module event and the module's handler is invoked by the broker's delivery, never by the store. The module keeps the
 *  authority (its own handle and declared addresses); the I/O and the callback are the channel's. */
interface StoreListenerBridge {
  subscribe(module: string, handle: string, name: string, handler: (address: unknown, name: string) => void): () => void
  publish(module: string, handle: string, name: string, address: unknown): void
}

function directStore(store: StoreSurface, module: string, scope: StoreScope, bridge: StoreListenerBridge): ClientStoreSurface {
  const surface: Record<string, unknown> = {}
  for (const verb of dataVerbs) {
    surface[verb] = (...args: readonly unknown[]): Promise<unknown> => {
      const refused = scope.guard(verb, args) ?? (verb === 'write' || verb === 'delete' ? scope.writeAddress(verb, args[0]) : null)
      if (refused !== null) return Promise.resolve(refused)
      try {
        const answer = (store[verb] as (...a: readonly unknown[]) => unknown)(...args)
        if (verb === 'addConstraint') scope.rememberPair(args[0])
        if (verb === 'removeConstraint') scope.forgetPair(pairOf(args[0]).id)
        return Promise.resolve(answer)
      } catch (error) {
        // **THE STORE'S REFUSAL IS A VALUE HERE TOO** (`D-105`): a malformed pair or a handle collision names its subject.
        return Promise.resolve(constraintVerbs.has(verb)
          ? constraintRefusal('constraint-malformed', pairOf(args[0]).id || verb, messageOf(error))
          : Promise.reject(renderableRefusal(error)))
      }
    }
  }
  // **THE DIRECT STORE LISTENER** (`D-470`): the module installs its own store subscription at its own handle and its own
  // addresses, so an agent (or another writer) at its declared data can fire it at the store's own delivery instant. This
  // is what makes a direct `provident.data.write` repaint the owning module.
  surface['listen'] = (handle: unknown, addresses: unknown, name?: unknown): Promise<unknown> => {
    const refused = scope.listenHandle(handle) ?? scope.listenAddresses(addresses)
    if (refused !== null) return Promise.resolve(refused)
    try {
      const answer = (store.listen as (...a: readonly unknown[]) => unknown)(handle, addresses)
      scope.rememberListener(String(handle), typeof name === 'string' && name !== '' ? name : String(handle))
      return Promise.resolve(answer)
    } catch (error) {
      return Promise.resolve(constraintRefusal('listener-handle-refused', String(handle), messageOf(error)))
    }
  }
  surface['register'] = (handle: unknown, listener: unknown): Promise<unknown> => {
    const refused = scope.listenHandle(handle)
    if (refused !== null) return Promise.resolve(refused)
    try {
      // **THE STORE NEVER HOLDS THE MODULE'S FUNCTION** (`D-471`): the body registered at the handle is the channel's, and
      // it publishes a module event; the module's handler is a BROKER subscription to that event. The ambient surface (the
      // host's own, no module identity) is the host's, so it takes the body by identity.
      if (module === '' || typeof listener !== 'function') {
        return Promise.resolve((store.register as (...a: readonly unknown[]) => unknown)(handle, listener))
      }
      const held = listener as (address: unknown, name: string) => void
      const name = scope.listenerName(String(handle))
      const off = bridge.subscribe(module, String(handle), name, held)
      const answer = (store.register as (...a: readonly unknown[]) => unknown)(handle, (address: unknown) => {
        bridge.publish(module, String(handle), name, address)
      })
      scope.rememberListener(String(handle), name, off)
      return Promise.resolve(answer)
    } catch (error) {
      return Promise.resolve(constraintRefusal('listener-handle-refused', String(handle), messageOf(error)))
    }
  }
  surface['unlisten'] = (handle: unknown): Promise<unknown> => {
    const refused = scope.listenHandle(handle)
    if (refused !== null) return Promise.resolve(refused)
    try {
      const answer = (store.unlisten as (...a: readonly unknown[]) => unknown)(handle)
      scope.forgetListener(String(handle))
      return Promise.resolve(answer)
    } catch (error) {
      return Promise.resolve(constraintRefusal('listener-handle-refused', String(handle), messageOf(error)))
    }
  }
  surface['removeListener'] = (handle: unknown): Promise<unknown> => {
    const refused = scope.listenHandle(handle)
    if (refused !== null) return Promise.resolve(refused)
    try {
      const answer = (store.removeListener as (...a: readonly unknown[]) => unknown)(handle)
      scope.forgetListener(String(handle))
      return Promise.resolve(answer)
    } catch (error) {
      return Promise.resolve(constraintRefusal('listener-handle-refused', String(handle), messageOf(error)))
    }
  }
  return surface as unknown as ClientStoreSurface
}

export function createModuleChannelClient(options: ModuleChannelClientOptions): ModuleChannelClient {
  const now = options.now ?? (() => Date.now())
  const defer = options.defer ?? ((ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms)))
  const router = createBrokerRouter({
    side: 'realm',
    send: (event) => options.transport.send(event),
    onRecord: (record) => options.onEvent?.(record.event),
  })
  const declarations = new Map<string, RegistrationFrame>()
  const policies = new Map<string, DeliveryPolicy>()
  const constraints = new Map<string, readonly ConstraintDeclaration[]>()
  const onceDone = new Set<string>()
  const generations = new Map<string, number>()
  const pending = new Map<string, { readonly module: string; readonly off: () => void; readonly abort: () => void }>()
  /** The latest settlement of each call name, for a listener's `after` edge (`D-373`). */
  const lastCall = new Map<string, 'answered' | 'refused' | 'timeout'>()

  /** **THE STORE'S OWN-DATA GUARD** (`D-466`): a module may add/remove/enable/disable a constraint pair only on addresses it
   *  declared (a family root) or wrote, and only pairs it created; a foundation handle namespace is never its to name. */
  const scopeFor = (module: string | undefined): StoreScope => {
    const key = module ?? ''
    const roots = (): readonly StoreAddress[] => {
      // **THE AMBIENT SURFACE IS THE HOST'S, NOT A MODULE'S** (`D-468`): `client.store` (no module key) carries no identity
      // to scope, so it stays the unscoped connection surface a fixture host hands its router; every NAMED module's
      // `storeFor` is scoped by its frame and the census.
      if (key === '') return []
      const frame = declarations.get(key)
      const own: StoreAddress[] = [...(frame?.addresses ?? []), ...(frame?.familyRoots ?? [])]
      // The host's census supersedes the frame for DEPENDENCIES, but the frame's own declarations always stand: a write
      // made before the census has filled is still inside the module's own declared data.
      return options.scopeFor === undefined ? own : [...options.scopeFor(key), ...own]
    }
    return {
      writeAddress(verb, address) {
        if (key === '') return null
        return addressWithinScope(address, roots())
          ? null
          : constraintRefusal('store-foreign', JSON.stringify(address ?? null), `the address ${JSON.stringify(address ?? null)} is outside this module's declared store data (its addresses, its families' roots and its dependencies' declared addresses) (${verb})`)
      },
      guard(verb, args) {
        if (!constraintVerbs.has(verb)) return null
        const pair = pairOf(args[0])
        if (pair.id === '') return constraintRefusal('constraint-malformed', verb, 'a store constraint pair must carry its own non-empty id')
        if (foundationPairId(pair.id)) {
          return constraintRefusal('constraint-id-refused', pair.id, `'${pair.id}' is a foundation-owned handle namespace; a module names its own store constraint id`)
        }
        const own = pairsByModule.get(key) ?? new Map<string, { readonly address: unknown; readonly id: string }>()
        if (verb !== 'addConstraint' && !own.has(pair.id)) {
          return constraintRefusal('constraint-foreign', pair.id, `'${pair.id}' is not a pair this module created; a module enables, disables and removes only its own store constraints`)
        }
        for (const address of pair.addresses) {
          if (key !== '' && !addressWithinScope(address, roots())) {
            return constraintRefusal('constraint-foreign', JSON.stringify(address), `the address ${JSON.stringify(address)} is outside this module's declared store data`)
          }
        }
        return null
      },
      listenHandle(handle) {
        if (key === '' || ownsStoreListenerHandle(key, handle)) return null
        return constraintRefusal('listener-handle-refused', String(handle), `a direct store listener names 'module:${key || '<module>'}:store:<key>'; a declaration handle, a family repair and another module's namespace are not its to take`)
      },
      listenAddresses(addresses) {
        if (!Array.isArray(addresses)) {
          return constraintRefusal('constraint-malformed', 'listen', 'a store listener names a set of addresses')
        }
        for (const address of addresses) {
          if (key !== '' && !addressWithinScope(address, roots())) {
            return constraintRefusal('store-foreign', JSON.stringify(address), `the listener address ${JSON.stringify(address)} is outside this module's declared store data`)
          }
        }
        return null
      },
      rememberPair(pair) {
        const held = pairOf(pair)
        if (held.id === '' || held.addresses.length === 0) return
        const own = pairsByModule.get(key) ?? new Map<string, { readonly address: unknown; readonly id: string }>()
        // **THE ORIGINAL PAIR SHAPE IS KEPT** (`D-468`): a set of addresses must be removed as that set, so the remembered
        // address is the caller's own `address` member (single address or set), never a flattened first element.
        const spelled = (pair !== null && typeof pair === 'object' ? (pair as { readonly address?: unknown }).address : undefined) ?? held.addresses[0]
        own.set(held.id, { id: held.id, address: spelled })
        pairsByModule.set(key, own)
      },
      forgetPair(id) {
        pairsByModule.get(key)?.delete(id)
      },
      rememberListener(handle, name, off) {
        if (key === '') {
          off?.()
          return
        }
        const held = listenersByModule.get(key) ?? new Map<string, { readonly off: (() => void) | null; readonly name: string }>()
        // A repeated `register` at one handle replaces its broker subscription (the store body is replaced by the new call).
        held.get(handle)?.off?.()
        held.set(handle, { off: off ?? null, name })
        listenersByModule.set(key, held)
      },
      forgetListener(handle) {
        const held = listenersByModule.get(key)
        if (held === undefined) return
        held.get(handle)?.off?.()
        held.delete(handle)
      },
      listenerName(handle) {
        return listenersByModule.get(key)?.get(handle)?.name ?? handle
      },
    }
  }

  const eventSurfaces = new Map<string, ModuleEvents>()
  const eventSubscriptions = new Map<string, Set<() => void>>()
  /** **THE CLIENT'S OWN-DATA SCOPE** (`D-466`): per module, the addresses it has written and the pair ids it created. Held
   *  on the CONNECTION, so a re-evaluated ctx (a new proxy) does not forget the data it already owns. */
  const pairsByModule = new Map<string, Map<string, { readonly address: unknown; readonly id: string }>>()
  const listenersByModule = new Map<string, Map<string, { readonly off: (() => void) | null; readonly name: string }>>()
  let eventSeq = 0
  let logSeq = 0
  let callSeq = 0
  let stopMessages: (() => void) | null = null

  const refusal = (reason: RefusalName, subject: string, message: string): Refusal =>
    ({ status: 'refused', reason, subject, message })

  const bump = (module: string): void => {
    generations.set(module, (generations.get(module) ?? 0) + 1)
    for (const handle of [...policies.keys()]) if (handleOwner(handle) === module) policies.delete(handle)
    for (const handle of [...onceDone]) if (handleOwner(handle) === module) onceDone.delete(handle)
    constraints.delete(module)
    for (const [reply, held] of [...pending]) {
      if (held.module !== module) continue
      held.off()
      held.abort()
      pending.delete(reply)
    }
  }
  /** **THE EVENT SUBSCRIPTIONS LEAVE ONLY WITH THE SOURCE** (`D-462`): an identical registration re-send must not
   *  unsubscribe the client half's `ctx.events.on(...)` handlers. Only a changed client source (or a withdrawal) clears
   *  them; the source's own evaluation re-registers the new set. */
  const clearEventSurface = (module: string): void => {
    for (const off of eventSubscriptions.get(module) ?? []) off()
    eventSubscriptions.delete(module)
    eventSurfaces.delete(module)
  }
  /** A canonical spelling, so a re-composed frame with the same members in another key order is still the same frame. */
  const stableKey = (value: unknown): string => {
    if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null'
    if (Array.isArray(value)) return `[${value.map(stableKey).join(',')}]`
    const record = value as Record<string, unknown>
    return `{${Object.keys(record).sort().filter((key) => record[key] !== undefined).map((key) => `${JSON.stringify(key)}:${stableKey(record[key])}`).join(',')}}`
  }
  const frameKey = (frame: RegistrationFrame): string => stableKey({
    client: frame.client,
    policies: frame.policies ?? [],
    constraints: frame.constraints ?? [],
    requests: frame.requests ?? [],
    familyRoots: frame.familyRoots ?? [],
    addresses: frame.addresses ?? [],
  })
  const generationOf = (module: string): number => generations.get(module) ?? 0

  const deliverReport = (data: Record<string, unknown>, span: string): void => {
    router.dispatch({ name: BROKER_EVENTS.delivery, span, from: 'realm', data })
  }

  /** **ONE BODY UNDER ITS POLICY** (`D-372`): attempts, interval, timeout, and the late settlement. Returns the settled
   *  value so a `transform` step can hand it on (`D-373`). */
  const runBody = async (
    handle: string,
    entry: ChannelEntry,
    policy: DeliveryPolicy,
    span: string,
    turn: number,
    reason?: 'transform',
  ): Promise<BodyResult> => {
    const module = entry.module
    const attempts = 1 + (policy.retries ?? 0)
    const interval = policy.retryIntervalMs ?? 0
    const timeoutMs = policy.timeoutMs ?? 0
    const generation = generationOf(module)
    const aborted = (): boolean => generationOf(module) !== generation
    const report = (outcome: string, attempt: number, at: number, extra: Record<string, unknown> = {}): void => {
      deliverReport({ turn, module, listener: handle, outcome, attempt, durationMs: now() - at, ...(reason === undefined ? {} : { reason }), ...extra }, span)
    }
    let last: BodyResult = { outcome: 'aborted' }
    for (let attempt = 1; attempt <= attempts; attempt += 1) {
      if (aborted()) {
        report('aborted', attempt, now())
        return { outcome: 'aborted' }
      }
      const at = now()
      let value: unknown
      try {
        value = options.fire(handle, entry)
      } catch (error) {
        value = { status: 'refused', reason: messageOf(error) }
      }
      if (!isThenable(value)) {
        const outcome = settled(value)
        report(outcome.status, attempt, at, outcome.reason === undefined ? {} : { reason: outcome.reason })
        last = { outcome: outcome.status, value }
        if (outcome.status === 'delivered' || attempt === attempts) return last
        await defer(interval)
        continue
      }
      if (timeoutMs > 0) {
        let timedOut = false
        const raced = await Promise.race([
          Promise.resolve(value).then((settledValue) => ({ kind: 'settled' as const, value: settledValue })),
          defer(timeoutMs).then(() => ({ kind: 'timeout' as const })),
        ])
        if (raced.kind === 'timeout') {
          timedOut = true
          report('timeout', attempt, at)
          // **A TIMEOUT IS NOT A CANCELLATION** (`D-372`): the body may still settle, and this record says so.
          void Promise.resolve(value).then(() => {
            if (timedOut && !aborted()) report('settledLate', attempt, at)
          }, () => {
            if (timedOut && !aborted()) report('settledLate', attempt, at)
          })
          last = { outcome: 'timeout' }
          if (attempt === attempts) return last
          await defer(interval)
          continue
        }
        const outcome = settled(raced.value)
        report(outcome.status, attempt, at)
        last = { outcome: outcome.status, value: raced.value }
        if (outcome.status === 'delivered' || attempt === attempts) return last
        await defer(interval)
        continue
      }
      let awaited: unknown
      try {
        awaited = await Promise.resolve(value)
      } catch (error) {
        awaited = { status: 'refused', reason: messageOf(error) }
      }
      const outcome = settled(awaited)
      report(outcome.status, attempt, at, outcome.reason === undefined ? {} : { reason: outcome.reason })
      last = { outcome: outcome.status, value: awaited }
      if (outcome.status === 'delivered' || attempt === attempts) return last
      await defer(interval)
    }
    return last
  }

  /** **ONE ENTRY'S DELIVERY** (`D-372`): the `once` gate, then the body under its policy. */
  const fireEntry = async (entry: ChannelEntry, turn: number, turnSpan: string): Promise<BodyResult> => {
    const policy = policies.get(entry.listener) ?? {}
    const span = `${turnSpan}:${entry.listener}`
    if (policy.once === true && onceDone.has(entry.listener)) {
      deliverReport({ turn, module: entry.module, listener: entry.listener, outcome: 'skipped', blockedBy: ['once'] }, span)
      return { outcome: 'skipped' }
    }
    const result = await runBody(entry.listener, entry, policy, span, turn)
    if (policy.once === true && (result.outcome === 'delivered' || result.outcome === 'refused')) onceDone.add(entry.listener)
    return result
  }

  /** **THE TURN'S GLOBAL GRAPH** (`D-373`): one dependency is one row; the turn fires in waves of ready entries. */
  const scheduleTurn = async (entries: readonly ChannelEntry[], turn: number, turnSpan: string): Promise<void> => {
    const byHandle = new Map(entries.map((entry) => [entry.listener, entry]))
    const outcomes = new Map<string, Outcome>()
    const remaining = new Set(entries)
    const rows = [...constraints.values()].flat()

    const rowsFor = (target: string): readonly ConstraintDeclaration[] => rows.filter((row) => row.target === target)
    const refState = (ref: string): 'resolved' | 'missing' | 'failed' | 'pending' | 'skipped' => {
      if (ref.includes('#')) {
        if (!byHandle.has(ref)) return 'missing'
        const outcome = outcomes.get(ref)
        if (outcome === undefined) return 'pending'
        if (outcome === 'delivered') return 'resolved'
        if (outcome === 'blocked' || outcome === 'skipped') return 'skipped'
        return 'failed'
      }
      const held = lastCall.get(ref)
      if (held === undefined) return 'missing'
      return held === 'answered' ? 'resolved' : 'failed'
    }

    const verdictOf = (entry: ChannelEntry): { kind: 'wait' } | { kind: 'ready' } | { kind: 'blocked' | 'skipped'; by: readonly string[] } => {
      const own = rowsFor(entry.listener)
      let pendingDependency = false
      let skipped = false
      const by = new Set<string>()
      const held: { failure: ConstraintDeclaration | null; missing: ConstraintDeclaration | null } = { failure: null, missing: null }
      const consider = (row: ConstraintDeclaration, ref: string): void => {
        const state = refState(ref)
        if (state === 'pending') pendingDependency = true
        else if (state === 'skipped') { skipped = true; by.add(ref) }
        else if (state === 'failed') { if (held.failure === null) held.failure = row; by.add(ref) }
        else if (state === 'missing') { if (held.missing === null) held.missing = row; by.add(ref) }
      }
      for (const row of own) {
        if (row.after !== undefined) consider(row, row.after)
        if (row.transform !== undefined) {
          // A step is INVOKED; its own `after` rows are its order, not its existence (`D-373`).
          for (const stepRow of rowsFor(row.transform)) {
            if (stepRow.after !== undefined) consider(row, stepRow.after)
          }
        }
      }
      if (pendingDependency) return { kind: 'wait' }
      if (skipped) return { kind: 'skipped', by: [...by] }
      if (held.failure !== null) return (held.failure.onFailure === 'fire' ? { kind: 'ready' } : { kind: 'blocked', by: [...by] })
      if (held.missing !== null) return (held.missing.onMissing === 'fire' ? { kind: 'ready' } : { kind: 'blocked', by: [...by] })
      return { kind: 'ready' }
    }

    const fireTarget = async (entry: ChannelEntry): Promise<BodyResult> => {
      const transforms = rowsFor(entry.listener).filter((row) => row.transform !== undefined)
      let value = entry.data
      let transformed = false
      for (const row of transforms) {
        const transformer = row.transform as string
        const step: ChannelEntry = {
          turn,
          module: handleOwner(transformer) ?? entry.module,
          listener: transformer,
          outcome: 'return',
          data: value,
          origin: entry.data,
          reason: 'transform',
        }
        const result = await runBody(transformer, step, policies.get(transformer) ?? {}, `${turnSpan}:${entry.listener}:${transformer}`, turn, 'transform')
        if (result.outcome !== 'delivered') {
          if (row.onFailure === 'fire') continue
          deliverReport({ turn, module: entry.module, listener: entry.listener, outcome: 'blocked', blockedBy: [transformer] }, `${turnSpan}:${entry.listener}`)
          return { outcome: 'blocked' }
        }
        if (result.value !== undefined) {
          value = result.value
          transformed = true
        }
      }
      const event: ChannelEntry = transformed ? { ...entry, data: value, origin: entry.data } : entry
      return fireEntry(event, turn, turnSpan)
    }

    while (remaining.size > 0) {
      const ready: ChannelEntry[] = []
      let marked = 0
      for (const entry of [...remaining]) {
        const verdict = verdictOf(entry)
        if (verdict.kind === 'wait') continue
        remaining.delete(entry)
        if (verdict.kind === 'ready') {
          ready.push(entry)
          continue
        }
        marked += 1
        outcomes.set(entry.listener, verdict.kind)
        deliverReport({
          turn,
          module: entry.module,
          listener: entry.listener,
          outcome: verdict.kind,
          blockedBy: verdict.by,
        }, `${turnSpan}:${entry.listener}`)
      }
      if (ready.length === 0) {
        if (marked > 0) continue
        // No edge can release the rest: a cycle the admission should have refused. It is a RECORD, never a hang.
        for (const entry of remaining) {
          outcomes.set(entry.listener, 'blocked')
          deliverReport({ turn, module: entry.module, listener: entry.listener, outcome: 'blocked', blockedBy: ['cycle'] }, `${turnSpan}:${entry.listener}`)
        }
        break
      }
      const ordered = [...ready].sort((left, right) =>
        (policies.get(right.listener)?.priority ?? 0) - (policies.get(left.listener)?.priority ?? 0))
      await Promise.all(ordered.map(async (entry) => {
        const result = await fireTarget(entry)
        outcomes.set(entry.listener, result.outcome)
      }))
    }
  }

  /** **A MODULE'S STORE INVERSE** (`D-470`, extending `D-468`): take back the direct store listeners and constraint pairs
   *  this module installed. Used by `withdraw` AND by a changed client source, so a replacement does not inherit the old
   *  source's shapes. Contained per shape; the host's family repair is not in either set. */
  const releaseModule = (module: string): void => {
    const listeners = listenersByModule.get(module)
    if (listeners !== undefined && options.store !== undefined) {
      for (const [handle, held] of listeners) {
        try {
          held.off?.()
        } catch {
          /* contained: the broker subscription was already gone */
        }
        try {
          options.store.removeListener(handle as never)
        } catch {
          /* contained: the listener was already gone */
        }
        try {
          options.store.unlisten(handle as never)
        } catch {
          /* contained: the watching was already gone */
        }
      }
    }
    const own = pairsByModule.get(module)
    if (own !== undefined) {
      for (const pair of own.values()) {
        try {
          if (options.store === undefined) {
            router.dispatch({
              name: BROKER_EVENTS.store,
              span: `store-release-${(eventSeq += 1)}`,
              from: 'realm',
              data: { module, verb: 'removeConstraint', args: [pair] },
            })
          } else {
            options.store.removeConstraint(pair as never)
          }
        } catch {
          /* contained: the withdrawal completes; the pair was already gone or the store refused it */
        }
      }
    }
    listenersByModule.delete(module)
    pairsByModule.delete(module)
  }

  /** **THE STORE-LISTENER EVENT** (`D-471`): one module event per firing, delivered by the router. The host names it in the
   *  module's own namespace, so the module may also subscribe with `ctx.events.on('store-changed', ...)`; the handle that
   *  fired rides the payload so two listeners on one module stay distinct. */
  const storeEventName = (module: string): string => `module:${module}.store-changed`
  const storeBridge: StoreListenerBridge = {
    subscribe(module, handle, name, handler) {
      return router.subscribe(storeEventName(module), (event) => {
        const data = event.data as { readonly handle?: unknown; readonly address?: unknown } | undefined
        if (data?.handle !== handle) return
        handler(data.address, name)
      }, `module:${module}`)
    },
    publish(module, handle, name, address) {
      router.dispatch({
        name: storeEventName(module),
        span: `store-change-${(eventSeq += 1)}`,
        from: 'realm',
        data: { module, handle, name, address },
      })
    },
  }

  return {
    store: options.store === undefined ? eventStore(router, undefined, scopeFor(undefined)) : directStore(options.store, '', scopeFor(undefined), storeBridge),
    storeFor(module) {
      return options.store === undefined ? eventStore(router, module, scopeFor(module)) : directStore(options.store, module, scopeFor(module), storeBridge)
    },
    storageFor(module) {
      return eventStorage(router, module)
    },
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
    mirrorForest(nodeId, forest) {
      router.dispatch({
        name: BROKER_EVENTS.render,
        span: `render-forest-${(eventSeq += 1)}`,
        from: 'realm',
        data: { nodeId, forest },
      })
    },
    mirrorRender(nodeId, mutations) {
      router.dispatch({
        name: BROKER_EVENTS.render,
        span: `render-${(eventSeq += 1)}`,
        from: 'realm',
        data: { nodeId, mutations },
      })
    },
    declarationsFor(module) {
      return declarations.get(module)
    },
    subscribeFoundation(name, handler) {
      return router.subscribe(name, handler, 'foundation')
    },
    eventsFor(module) {
      const held = eventSurfaces.get(module)
      if (held !== undefined) return held
      const surface: ModuleEvents = {
        emit: (name, data, options) => {
          const full = emittedEventName(module, name)
          if (full === null) return false
          router.dispatch({
            name: full,
            span: `event-${(eventSeq += 1)}`,
            from: 'realm',
            emitter: module,
            ...(data === undefined ? {} : { data }),
            // **A QUIET EVENT DOES NOT ASK FOR A REPAINT** (`D-500`): the flag travels with the delivered event, so the
            // renderer's observer can skip the `D-461` pane/stage re-emission without a second routing rule.
            ...(options?.quiet === true ? { quiet: true as const } : {}),
          })
          return true
        },
        on: (name, fn) => {
          const full = subscribedEventName(module, name)
          if (full === null) return () => undefined
          const off = router.subscribe(full, fn, `module:${module}`)
          const heldOffs = eventSubscriptions.get(module) ?? new Set<() => void>()
          heldOffs.add(off)
          eventSubscriptions.set(module, heldOffs)
          return () => {
            if (!heldOffs.delete(off)) return
            off()
          }
        },
      }
      eventSurfaces.set(module, surface)
      return surface
    },
    withdraw(module) {
      bump(module)
      clearEventSurface(module)
      declarations.delete(module)
      releaseModule(module)
    },
    callFor(module) {
      return (tool, args, policy) => {
        options.activity?.begin()
        return new Promise<CallAnswer>((resolve) => {
          const declared = declarations.get(module)?.requests ?? []
          if (tool.startsWith('module:')) {
            resolve(refusal('call-foreign', tool, `a call names a bare tool of its own module (${tool})`))
            return
          }
          const request = declared.find((entry) => entry.tool === tool)
          if (request === undefined) {
            resolve(refusal('call-undeclared', tool, `${module} does not declare a request for ${tool}`))
            return
          }
          if (!callPolicyInBounds(policy)) {
            resolve(refusal('call-policy-refused', tool, 'the call policy is outside its bounds'))
            return
          }
          const retries = policy?.retries ?? 0
          if (retries > 0 && request.retryable !== true) {
            resolve(refusal('call-not-retryable', tool, `${module}'s ${tool} is not declared retryable`))
            return
          }
          const attempts = 1 + retries
          const interval = policy?.retryIntervalMs ?? 0
          const timeoutMs = policy?.timeoutMs ?? 0
          const generation = generationOf(module)
          const callName = toolEvent(module, tool)

          const attemptOnce = (attempt: number): Promise<CallAnswer> => new Promise((settle) => {
            const span = `call-${(callSeq += 1)}`
            const replyTo = `${span}:reply`
            let answered = false
            const off = router.subscribe(replyTo, (event) => {
              const answer = event.data as CallAnswer | undefined
              lastCall.set(callName, answer?.status === 'answered' ? 'answered' : 'refused')
              if (answered) {
                // **A LATE ANSWER AFTER A TIMEOUT IS RECORDED** (`D-372`): the caller already read `call-timeout`.
                pending.delete(replyTo)
                off()
                deliverReport({ module, listener: tool, outcome: 'settledLate', attempt }, span)
                return
              }
              answered = true
              pending.delete(replyTo)
              off()
              settle(answer ?? refusal('call-unavailable', tool, `no answer stood on ${replyTo}`))
            }, 'call')
            pending.set(replyTo, {
              module,
              off,
              abort: () => {
                answered = true
                settle(refusal('call-unavailable', tool, `${module} was withdrawn before ${tool} answered`))
              },
            })
            router.dispatch({
              name: callName,
              span,
              from: 'realm',
              data: { module, ...(args === undefined ? {} : { args }), attempt },
              replyTo,
            })
            if (timeoutMs > 0) {
              void defer(timeoutMs).then(() => {
                if (answered) return
                answered = true
                lastCall.set(callName, 'timeout')
                settle(refusal('call-timeout', tool, `${module}'s ${tool} did not answer within ${timeoutMs} ms`))
                deliverReport({ module, listener: tool, outcome: 'timeout', attempt }, span)
              })
            }
          })

          const run = async (): Promise<void> => {
            for (let attempt = 1; attempt <= attempts; attempt += 1) {
              if (generationOf(module) !== generation) {
                resolve(refusal('call-unavailable', tool, `${module} was withdrawn`))
                return
              }
              const answer = await attemptOnce(attempt)
              if (answer.status === 'answered' || attempt === attempts) {
                resolve(answer)
                return
              }
              await defer(interval)
            }
          }
          void run()
      }).finally(() => options.activity?.end())
      }
    },
    start() {
      if (stopMessages !== null) return stopMessages
      const offTransport = options.transport.onEvent((event) => router.receive(event))
      const offRegistration = router.subscribe(BROKER_EVENTS.registration, (event) => {
        const frame = event.data as RegistrationFrame | undefined
        if (frame === undefined || typeof frame?.module !== 'string' || frame.module === '') return
        const standing = declarations.get(frame.module)
        // **THE HANDSHAKE'S PARTIAL FRAME IS MERGED, NEVER REPLACED** (`UR-01`, `D-440`): the ready re-send's fallback carries
        // `{module, client}` and would otherwise wipe the activation's `requests`/`policies`/`constraints`. A FULL frame (no
        // `partial`) REPLACES, so an update that REMOVES a request leaves nothing behind. Absent members on a partial frame
        // keep the standing ones; `bump` clears the module's old policies/constraints before the merged set is re-seated.
        const merged: RegistrationFrame = standing !== undefined && frame.partial === true
          ? {
            ...standing,
            ...frame,
            ...(frame.policies === undefined ? { policies: standing.policies } : {}),
            ...(frame.constraints === undefined ? { constraints: standing.constraints } : {}),
            ...(frame.requests === undefined ? { requests: standing.requests } : {}),
            ...(frame.familyRoots === undefined ? { familyRoots: standing.familyRoots } : {}),
          }
          : frame
        // **AN IDENTICAL RE-SEND IS NOT A BUMP** (`D-462`): `IPC_READY` re-sends the full standing frame; its event
        // subscriptions must survive, and `CapabilityRouter.registerModule` will no-op the identical source. A changed frame
        // still bumps the declaration/policy set; a changed SOURCE also clears the old event surface below.
        const identical = standing !== undefined && frameKey(standing) === frameKey(merged)
        if (standing !== undefined && !identical) bump(frame.module)
        if (standing !== undefined && standing.client !== merged.client) {
          // **A REPLACED SOURCE DOES NOT INHERIT THE OLD SOURCE'S SHAPES** (`D-470`): its direct listeners and pairs leave at
          // this instant, not at the next deactivation.
          releaseModule(frame.module)
          clearEventSurface(frame.module)
        }
        declarations.set(frame.module, merged)
        constraints.set(frame.module, merged.constraints ?? [])
        for (const entry of merged.policies ?? []) policies.set(entry.handle, entry.policy)
        if (typeof merged.client === 'string' && merged.client !== '') {
          options.evaluate(merged)
        }
      }, 'registration')
      const offTurn = router.subscribe(BROKER_EVENTS.turn, (event) => {
        const data = event.data as TurnData | undefined
        if (data === undefined || !Array.isArray(data.entries)) return
        void scheduleTurn(data.entries, data.turn, event.span)
      }, 'turn')
      stopMessages = () => {
        offTurn()
        offRegistration()
        offTransport()
      }
      return stopMessages
    },
  }
}
