// src/main/module-channel/index.ts — the ONE composition: the facade, the writer, the router and the journal, and nothing
// else (`docs/L3/module-channel/design.md` §1). **STAGE 1 (`D-370`) MAKES IT A BROKER**: the writer emits `provident.turn`,
// the registration is an event, the client's store act is `provident.store` with `replyTo`, and the router decides what
// stays local and what crosses by the peer's advertised subscriptions (`D-368`).
import type { Activation, CallAnswer, InvocationCaller, Refusal, RegistrationFrame, RefusalName, StorageTable, StoreSurface } from '../../shared/module-contract.js'
import { addressKey, authAllows, type RoleId } from '../../shared/auth.js'
import type { ModuleCapabilities } from '../../shared/types.js'
import type { BrokerEvent, BrokerOutcome, JournalPage, JournalQuery, ModuleEvents } from '../../shared/module-broker.js'
import { BROKER_EVENTS, emittedEventName, handleOwner, isPortable, subscribedEventName } from '../../shared/module-broker.js'
import { createBrokerRouter, type RouterRecord } from '../../shared/broker-router.js'
import type { ChannelTransport, ClientStorageVerb, StorageAnswer, StorageRequest, StoreAnswer, StoreRequest } from '../../shared/module-channels.js'
import { createStoreFacade, type BindingRecord } from './facade.js'
import { attemptOf, createBrokerJournal, moduleOf } from './journal.js'
import { createChannelWriter } from './writer.js'

export interface ModuleChannelOptions {
  readonly store: StoreSurface
  readonly transport: ChannelTransport
  /** The executor's public `activations()`; attached after both objects stand. Absent ⇒ no entry is a module's. */
  readonly bindings?: () => readonly Activation[]
  /** The journal's ring depth; absent is the journal's own default. */
  readonly journalLimit?: number
  /** **THE EXECUTOR'S ONE DOOR** (`D-371`): a call's body. Absent answers `call-unavailable` (a node fixture). The third
   *  argument is the window session's caller (`FR-FOUNDATION-01`): a client-half `ctx.call` with no live window session
   *  passes none, so a capability-mode service refuses it. */
  readonly invoke?: (toolName: string, args: unknown, caller?: InvocationCaller) => unknown | Promise<unknown>
  /** **THE WINDOW SESSION'S CALLER** (FR-FOUNDATION-01, D-26): read at each call, never captured; absent is the no-session
   *  arm (a listener/delivery or a node fixture), which mints no handle. */
  readonly caller?: () => InvocationCaller | null
  /** The declared page-callable tools of a module, for the door's own allow-list check. */
  readonly requests?: (module: string) => readonly string[]
  /** **THE MODULE-EVENT TAP** (`FR-PROVIDENT-MCP-01`): every non-quiet `ctx.events.emit` is offered to this observer after
   *  the broker dispatch. It carries no authority and cannot change delivery; the MCP notification stream is the consumer. */
  readonly onEvent?: (module: string, name: string, data: unknown, options?: { readonly quiet?: boolean }) => void
  /** **THE MODULE'S LIVE STORAGE TABLE** (`C-18`, `D-426`): the client half's `ctx.storage` is executed against the SAME
   *  per-activation table the main half holds. Absent answers `storage-unavailable` — a node fixture is lawful. */
  readonly storageFor?: (module: string) => StorageTable | undefined
  /** **THE SSR TWIN'S MIRROR APPLY** (`D-461`): a displayed renderer apply may send `{nodeId, mutations}`; the active
   *  headless host applies it to the twin. Absent means no SSR twin is active. */
  readonly renderFor?: (nodeId: string, mutations: unknown) => unknown
  /** **THE FOREST MIRROR** (`D-483`): the foundation's final render forest is handed to the same lazy SSR twin. Absent
   *  means no twin is active; a module cannot reach this route. */
  readonly renderForestFor?: (nodeId: string, forest: unknown) => unknown
  /** **THE SESSION'S GATE FOR CLIENT ACTS** (`D-579`/A5): the current roles and a module's whole declaration. Absent is a
   *  node fixture's public arm. The store/storage acts and the module event delivery read it; module main halves are trusted. */
  readonly auth?: {
    readonly roles: () => readonly RoleId[]
    readonly capabilitiesFor: (module: string) => ModuleCapabilities | undefined
  }
}
export interface ModuleChannel {
  /** The fifteen-member surface every consumer of the app's store is handed (`design.md` §3). */
  readonly surface: StoreSurface
  /** **A DELIVERING ACT IS IN FLIGHT** (`D-467`): the main-half store's re-entrancy read. */
  reentrant(): boolean
  /** The executor's `ModuleHost.sendRegistration` is wired to this (`L2` §9). */
  pushRegistration(frame: RegistrationFrame): void
  /** The journal's read: the page's `channel.journal` and the agent's route both call it. */
  journal(query?: JournalQuery): JournalPage
  /** **THE MODULE-TO-MODULE BUS** (`D-375`): `emit` namespaced, `on` any `module:*`. */
  eventsFor(module: string): ModuleEvents
  /** **THE ACTIVATION SET'S SUBSCRIPTIONS** (`D-375`): a module no longer active loses its `on` handlers. */
  syncModules(modules: readonly string[]): void
  /** **THE ONE JOURNAL BUDGET** (`D-376`): the ring follows the operator's `maxJournalLength`, like the secure-panels
   *  journal; `undefined` restores the default. */
  setJournalLimit(limit?: number): void
  /** **THE TOOL SUBSCRIPTIONS FOLLOW THE ACTIVATION SET** (`D-371`): one subscription per published tool, and no stale one. */
  syncTools(tools: readonly string[]): void
}

const messageOf = (error: unknown): string => error instanceof Error ? error.message : String(error)

export function createModuleChannel(options: ModuleChannelOptions): ModuleChannel {
  const eventTap = options.onEvent
  const records = new Map<string, BindingRecord>()
  const bindings = options.bindings ?? ((): readonly Activation[] => [])
  const journal = createBrokerJournal(options.journalLimit)
  let registrationSeq = 0
  const authRoles = (): readonly RoleId[] => options.auth?.roles() ?? []
  const capabilitiesOf = (module: string): ModuleCapabilities | undefined => options.auth?.capabilitiesFor(module)
  const authRefusal = (subject: string): Refusal => ({ status: 'refused', reason: 'auth-forbidden', subject, message: `auth-forbidden: ${subject}` })
  /** The store act's address gate: the module's `families`/`addresses` declaration, never the caller's claim. */
  const storeAllowed = (module: string, verb: string, args: readonly unknown[]): boolean => {
    const capabilities = capabilitiesOf(module)
    if (capabilities === undefined) return true
    if (!['read', 'readLiteral', 'readTiered', 'write', 'delete', 'rollback', 'constraints', 'constraintOn', 'constraintOff', 'addConstraint', 'removeConstraint'].includes(verb)) return true
    const address = args[0]
    if (!Array.isArray(address) || address.length === 0) return true
    const segments = address.filter((segment): segment is string | number => typeof segment === 'string' || typeof segment === 'number')
    const root = segments[0]
    const roles = authRoles()
    return authAllows(capabilities, 'families', String(root), roles) && authAllows(capabilities, 'addresses', addressKey(segments), roles)
  }

  const router = createBrokerRouter({
    side: 'main',
    send: (event) => options.transport.send(event),
    onRecord: (record: RouterRecord) => {
      const module = record.event.emitter ?? moduleOf(record.event.data)
      const attempt = attemptOf(record.event.data)
      // **A DELIVERY REPORT'S OUTCOME IS THE BODY'S** (`D-372`): the event itself was delivered to the journal, but the
      // record answers what the SUBSCRIBER's body did — `refused`/`timeout`/`skipped`/`settledLate` — so the filter means
      // the settlement and not the transport's success.
      const settledOutcome = record.event.name === BROKER_EVENTS.delivery
        ? (record.event.data as { readonly outcome?: BrokerOutcome } | undefined)?.outcome
        : undefined
      journal.append({
        at: Date.now(),
        name: record.event.name,
        span: record.event.span,
        from: record.event.from,
        ...(record.subscriber === undefined ? {} : { subscriber: record.subscriber }),
        ...(module === undefined ? {} : { module }),
        ...(attempt === undefined ? {} : { attempt }),
        outcome: settledOutcome ?? record.outcome,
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
    const replyName = event.replyTo ?? `${BROKER_EVENTS.store}:reply`
    if (typeof request.module === 'string' && !storeAllowed(request.module, request.verb, request.args)) {
      router.dispatch({ name: replyName, span: event.span, from: 'main', data: { answer: authRefusal(request.module) } satisfies StoreAnswer })
      return
    }
    const member = (surface as unknown as Record<string, unknown>)[request.verb]
    const value = typeof member === 'function'
      ? (member as (...passed: readonly unknown[]) => unknown)(...request.args)
      : undefined
    void Promise.resolve(value).then((settled) => {
      const answer: StoreAnswer = { answer: settled }
      router.dispatch({ name: replyName, span: event.span, from: 'main', data: answer })
    })
  }, 'store')

  // **THE CLIENT HALF'S STORAGE ACT** (`C-18`, `D-426`): one subscription, executed against the caller's OWN live table —
  // the same one its main half's `ctx.storage` answers from — and answered on the event's `replyTo` name. **THE GRANT AND
  // THE JAIL DO NOT MOVE**: the table's handle is the authority; this route only carries the call, and a module the main
  // side no longer holds has no table, so it answers `storage-unavailable` rather than an inert handle.
  const storageVerbs: ReadonlySet<string> = new Set<ClientStorageVerb>(['read', 'write', 'list', 'remove'])
  router.subscribe(BROKER_EVENTS.storage, (event) => {
    const request = event.data as StorageRequest | undefined
    const replyName = event.replyTo ?? `${BROKER_EVENTS.storage}:reply`
    const answer = (value: unknown): void => {
      const payload: StorageAnswer = { answer: value }
      router.dispatch({ name: replyName, span: event.span, from: 'main', data: payload })
    }
    if (request === undefined || typeof request !== 'object' || typeof request.root !== 'string' || !storageVerbs.has(request.verb)) {
      answer(refusal('storage-malformed', `${BROKER_EVENTS.storage}`, 'a storage request names a module, a declared root, one of the four verbs and its args'))
      return
    }
    const module = typeof request.module === 'string' ? request.module : ''
    const capabilities = module === '' ? undefined : capabilitiesOf(module)
    if (capabilities !== undefined && !authAllows(capabilities, 'storage', request.root, authRoles())) {
      answer(authRefusal(request.root))
      return
    }
    const table = module === '' ? undefined : options.storageFor?.(module)
    if (table === undefined) {
      answer(refusal('storage-unavailable', request.root, `no storage table stands for '${module}', so '${request.root}' places nothing`))
      return
    }
    try {
      const handle = table.handle(request.root)
      const verb = request.verb
      const args = request.args
      const value = verb === 'read' ? handle.read(args[0] as string)
        : verb === 'write' ? handle.write(args[0] as string, args[1] as string)
          : verb === 'list' ? handle.list(args[0] as string | undefined)
            : handle.remove(args[0] as string)
      void Promise.resolve(value).then(answer, (error: unknown) => answer(refusal('storage-failed', request.root, messageOf(error))))
    } catch (error) {
      answer(refusal('storage-failed', request.root, messageOf(error)))
    }
  }, 'storage')

  // The realm's reports are delivered here so the journal records them; the handlers do nothing else (the record is the
  // subscription's own effect, composed in `onRecord`).
  router.subscribe(BROKER_EVENTS.render, (event) => {
    const data = event.data as { readonly nodeId?: unknown; readonly mutations?: unknown; readonly forest?: unknown } | undefined
    if (typeof data?.nodeId !== 'string' || data.nodeId === '') return
    try {
      if (Array.isArray(data.forest)) {
        options.renderForestFor?.(data.nodeId, data.forest)
        return
      }
      options.renderFor?.(data.nodeId, data.mutations)
    } catch (error) {
      console.error(`[provident-main] SSR mirror: '${data.nodeId}' refused — ${messageOf(error)}`)
    }
  }, 'render')
  router.subscribe(BROKER_EVENTS.delivery, () => undefined, 'delivery')
  router.subscribe(BROKER_EVENTS.log, () => undefined, 'log')

  const eventSurfaces = new Map<string, ModuleEvents>()
  const eventSubscriptions = new Map<string, Set<() => void>>()
  let eventSeq = 0

  const refusal = (reason: RefusalName, subject: string, message: string): Refusal =>
    ({ status: 'refused', reason, subject, message })

  const answerCall = (name: string, event: BrokerEvent, answer: CallAnswer): void => {
    router.dispatch({ name: event.replyTo ?? `${name}:reply`, span: event.span, from: 'main', data: answer })
  }

  /** **ONE PUBLISHED TOOL'S DOOR** (`D-371`): the caller must be the tool's own module and must have DECLARED the request;
   *  the body is the executor's ONE `invoke`, and its value or refusal is the answer. */
  const callTool = (name: string, event: BrokerEvent): void => {
    const owner = handleOwner(name)
    const caller = (event.data as { readonly module?: unknown } | undefined)?.module
    if (owner === null || typeof caller !== 'string' || caller === '' || caller !== owner) {
      answerCall(name, event, refusal('call-foreign', name, `a call reaches its own module's tool (${name})`))
      return
    }
    const prefix = `module:${owner}.`
    const tool = name.startsWith(prefix) ? name.slice(prefix.length) : ''
    const declared = options.requests?.(caller) ?? []
    if (tool === '' || !declared.includes(tool)) {
      answerCall(name, event, refusal('call-undeclared', name, `${caller} does not declare a request for ${tool || name}`))
      return
    }
    if (options.invoke === undefined) {
      answerCall(name, event, refusal('call-unavailable', name, 'no executor door stands'))
      return
    }
    const args = (event.data as { readonly args?: unknown } | undefined)?.args
    let value: unknown
    try {
      value = options.invoke(name, args, options.caller?.() ?? undefined)
    } catch (error) {
      answerCall(name, event, refusal('handler-threw', name, error instanceof Error ? error.message : String(error)))
      return
    }
    void Promise.resolve(value).then((settled) => {
      if (settled !== null && typeof settled === 'object' && (settled as { readonly status?: unknown }).status === 'refused') {
        answerCall(name, event, settled as Refusal)
        return
      }
      answerCall(name, event, isPortable(settled)
        ? { status: 'answered', value: settled }
        : refusal('not-transport-safe', name, `${name} answered a value the wire cannot carry`))
    }, (error: unknown) => {
      answerCall(name, event, refusal('handler-threw', name, error instanceof Error ? error.message : String(error)))
    })
  }

  const toolSubscriptions = new Map<string, () => void>()

  options.transport.onEvent((event) => router.receive(event))

  return {
    surface,
    reentrant: () => writer.reentrant(),
    pushRegistration: (frame) => {
      router.dispatch({
        name: BROKER_EVENTS.registration,
        span: `registration-${(registrationSeq += 1)}`,
        from: 'main',
        data: frame,
      })
    },
    journal: (query) => journal.read(query),
    eventsFor: (module) => {
      const held = eventSurfaces.get(module)
      if (held !== undefined) return held
      const surface: ModuleEvents = {
        emit: (name, data, options) => {
          const full = emittedEventName(module, name)
          if (full === null) return false
          router.dispatch({
            name: full,
            span: `event-${(eventSeq += 1)}`,
            from: 'main',
            emitter: module,
            ...(data === undefined ? {} : { data }),
            // **THE SAME QUIET HINT ON THIS SIDE** (`D-500`): a main-half event crosses with it, so a module's model event
            // stays model-only whichever half raised it.
            ...(options?.quiet === true ? { quiet: true as const } : {}),
          })
          if (options?.quiet !== true) {
            try {
              eventTap?.(module, name, data, options)
            } catch {
              // a notification tap cannot fail the event delivery
            }
          }
          return true
        },
        on: (name, fn) => {
          const full = subscribedEventName(module, name)
          if (full === null) return () => undefined
          const capabilities = capabilitiesOf(module)
          const gated = capabilities === undefined
            ? fn
            : (event: BrokerEvent): void => {
                if (!authAllows(capabilities, 'events', name, authRoles())) return
                fn(event)
              }
          const off = router.subscribe(full, gated, `module:${module}`)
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
    syncModules: (modules) => {
      const live = new Set(modules)
      for (const module of [...eventSubscriptions.keys()]) {
        if (live.has(module)) continue
        for (const off of eventSubscriptions.get(module) ?? []) off()
        eventSubscriptions.delete(module)
        eventSurfaces.delete(module)
      }
    },
    setJournalLimit: (limit) => journal.resize(limit),
    syncTools: (tools) => {
      const wanted = new Set(tools)
      for (const [name, off] of toolSubscriptions) {
        if (wanted.has(name)) continue
        off()
        toolSubscriptions.delete(name)
      }
      for (const name of wanted) {
        if (toolSubscriptions.has(name)) continue
        toolSubscriptions.set(name, router.subscribe(name, (event) => callTool(name, event), 'tool'))
      }
    },
  }
}
