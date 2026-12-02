// src/renderer/module-channel-client.ts — THE REALM END of `module-channel` (`docs/L3/module-channel/design.md` §7–§8).
// Stage 1 put it on the broker; **STAGE 3 (`D-372`) ADDS THE POLICY**: the manifest's `timeoutMs`/`retries`/`retryIntervalMs`
// `once`/`priority` on a subscription, the caller's `retryable`-gated retries on a call, and `settledLate` when a timed-out
// body or call settles after the caller stopped waiting. It constructs no store and invokes no graph write of its own.
import type { CallAnswer, ClientStoreSurface, Refusal, RefusalName, RegistrationFrame, StoreSurface } from '../shared/module-contract.js'
import type { BrokerEvent, CallPolicy, DeliveryPolicy } from '../shared/module-broker.js'
import { BROKER_EVENTS, BROKER_LIMITS, handleOwner, toolEvent } from '../shared/module-broker.js'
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
  /** A clock for the record; absent is `Date.now` (tests inject one). */
  readonly now?: () => number
  /** **THE ONLY DELAY** (`D-372`): the retry interval and the timeout both await this, so a test drives a fake clock
   *  and the row never flakes. Absent is `setTimeout`. */
  readonly defer?: (ms: number) => Promise<void>
}

export interface ModuleChannelClient {
  /** The client ctx's `store` member: the nine data verbs, each answer a Promise (ASM-MC-1). */
  readonly store: ClientStoreSurface
  /** The SAME nine verbs, with the caller named on every request (`D-370`). */
  storeFor(module: string): ClientStoreSurface
  /** The client ctx's `log`, carried to the journal with the module named. */
  logFor(module: string): (line: string, detail?: unknown) => void
  /** **THE CALL ROUTE** (`D-371`/`D-372`): the caller's own declared tool, answered on `replyTo`, under its policy. */
  callFor(module: string): (tool: string, args?: unknown, policy?: CallPolicy) => Promise<CallAnswer>
  /** The declarations a module's registration event carried. */
  declarationsFor(module: string): RegistrationFrame | undefined
  /** **THE MODULE IS GONE** (`D-372`): a pending retry or timeout is `aborted`, its policies and `once` marks clear. */
  withdraw(module: string): void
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

const messageOf = (error: unknown): string => error instanceof Error ? error.message : String(error)

/** The bounds a RUNTIME call policy is held to; out of bounds is a refusal, never a clamp (`D-372`). */
const callPolicyInBounds = (policy: CallPolicy | undefined): boolean => {
  if (policy === undefined) return true
  const inRange = (value: number | undefined, limit: { readonly min: number; readonly max: number }): boolean =>
    value === undefined || (Number.isInteger(value) && value >= limit.min && value <= limit.max)
  return inRange(policy.timeoutMs, BROKER_LIMITS.timeoutMs)
    && inRange(policy.retries, BROKER_LIMITS.retries)
    && inRange(policy.retryIntervalMs, BROKER_LIMITS.retryIntervalMs)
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

/** The under-one-realm arm: the SAME proxy shape over a realm-side store, the six registration verbs refused. */
function directStore(store: StoreSurface): ClientStoreSurface {
  const surface: Record<string, unknown> = {}
  for (const verb of dataVerbs) surface[verb] = (...args: readonly unknown[]) => Promise.resolve((store[verb] as (...a: readonly unknown[]) => unknown)(...args))
  for (const verb of registrationVerbs) surface[verb] = () => Promise.resolve(registration(verb))
  return surface as unknown as ClientStoreSurface
}

export function createModuleChannelClient(options: ModuleChannelClientOptions): ModuleChannelClient {
  const now = options.now ?? (() => Date.now())
  const defer = options.defer ?? ((ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms)))
  const router = createBrokerRouter({ side: 'realm', send: (event) => options.transport.send(event) })
  const declarations = new Map<string, RegistrationFrame>()
  const policies = new Map<string, DeliveryPolicy>()
  const onceDone = new Set<string>()
  /** The module's generation: a new frame or a withdrawal moves it, and a pending run sees the move (`D-372`). */
  const generations = new Map<string, number>()
  /** The awaiting calls, so a withdrawal can drop their subscriptions AND answer the promise (`D-372`). */
  const pending = new Map<string, { readonly module: string; readonly off: () => void; readonly abort: () => void }>()
  let logSeq = 0
  let callSeq = 0
  let stopMessages: (() => void) | null = null

  const refusal = (reason: RefusalName, subject: string, message: string): Refusal =>
    ({ status: 'refused', reason, subject, message })

  const bump = (module: string): void => {
    generations.set(module, (generations.get(module) ?? 0) + 1)
    for (const handle of [...policies.keys()]) if (handleOwner(handle) === module) policies.delete(handle)
    for (const handle of [...onceDone]) if (handleOwner(handle) === module) onceDone.delete(handle)
    for (const [reply, held] of [...pending]) {
      if (held.module !== module) continue
      held.off()
      held.abort()
      pending.delete(reply)
    }
  }
  const generationOf = (module: string): number => generations.get(module) ?? 0

  const deliverReport = (data: Record<string, unknown>, span: string): void => {
    router.dispatch({ name: BROKER_EVENTS.delivery, span, from: 'realm', data })
  }

  /** **ONE ENTRY'S DELIVERY UNDER ITS POLICY** (`D-372`): attempts, interval, timeout, `once`, and the late settlement. */
  const fireEntry = (entry: ChannelEntry, turn: number, turnSpan: string): void => {
    const module = entry.module
    const policy = policies.get(entry.listener) ?? {}
    const attempts = 1 + (policy.retries ?? 0)
    const interval = policy.retryIntervalMs ?? 0
    const timeoutMs = policy.timeoutMs ?? 0
    const span = `${turnSpan}:${entry.listener}`
    const generation = generationOf(module)
    const aborted = (): boolean => generationOf(module) !== generation
    const report = (outcome: string, attempt: number, at: number, extra: Record<string, unknown> = {}): void => {
      deliverReport({ turn, module, listener: entry.listener, outcome, attempt, durationMs: now() - at, ...extra }, span)
    }
    const finish = (): void => {
      if (policy.once === true) onceDone.add(entry.listener)
    }

    if (policy.once === true && onceDone.has(entry.listener)) {
      report('skipped', 1, now(), { blockedBy: ['once'] })
      return
    }

    const run = async (): Promise<void> => {
      for (let attempt = 1; attempt <= attempts; attempt += 1) {
        if (aborted()) {
          report('aborted', attempt, now())
          return
        }
        const at = now()
        let value: unknown
        try {
          value = options.fire(entry.listener, entry)
        } catch (error) {
          value = { status: 'refused', reason: messageOf(error) }
        }
        if (!isThenable(value)) {
          const outcome = settled(value)
          report(outcome.status, attempt, at, outcome.reason === undefined ? {} : { reason: outcome.reason })
          finish()
          if (outcome.status === 'delivered' || attempt === attempts) return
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
            if (attempt === attempts) return
            await defer(interval)
            continue
          }
          const outcome = settled(raced.value)
          report(outcome.status, attempt, at)
          finish()
          if (outcome.status === 'delivered' || attempt === attempts) return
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
        finish()
        if (outcome.status === 'delivered' || attempt === attempts) return
        await defer(interval)
      }
    }
    void run()
  }

  return {
    store: options.store === undefined ? eventStore(router, undefined) : directStore(options.store),
    storeFor(module) {
      return options.store === undefined ? eventStore(router, module) : directStore(options.store)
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
    declarationsFor(module) {
      return declarations.get(module)
    },
    withdraw(module) {
      bump(module)
      declarations.delete(module)
    },
    callFor(module) {
      return (tool, args, policy) => new Promise<CallAnswer>((resolve) => {
        // **THE DECLARATION IS THE ALLOW-LIST** (`D-367`): a name the module did not declare is refused HERE and again at
        // main's door. A `module:` spelling is never the caller's own name, so it is `call-foreign` and not a second route.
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

        const attemptOnce = (attempt: number): Promise<CallAnswer> => new Promise((settle) => {
          const span = `call-${(callSeq += 1)}`
          const replyTo = `${span}:reply`
          let answered = false
          const off = router.subscribe(replyTo, (event) => {
            const answer = event.data as CallAnswer | undefined
            if (answered) {
              // **A LATE ANSWER AFTER A TIMEOUT IS RECORDED, NOT LOST** (`D-372`): the caller already read `call-timeout`.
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
            name: toolEvent(module, tool),
            span,
            from: 'realm',
            data: { module, ...(args === undefined ? {} : { args }), attempt },
            replyTo,
          })
          if (timeoutMs > 0) {
            void defer(timeoutMs).then(() => {
              if (answered) return
              answered = true
              // The awaiting subscription STAYS so a late answer is recorded rather than lost.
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
      })
    },
    start() {
      if (stopMessages !== null) return stopMessages
      const offTransport = options.transport.onEvent((event) => router.receive(event))
      const offRegistration = router.subscribe(BROKER_EVENTS.registration, (event) => {
        const frame = event.data as RegistrationFrame | undefined
        if (frame === undefined || typeof frame?.module !== 'string' || frame.module === '') return
        if (declarations.has(frame.module)) bump(frame.module)
        declarations.set(frame.module, frame)
        for (const entry of frame.policies ?? []) policies.set(entry.handle, entry.policy)
        if (typeof frame.client === 'string' && frame.client !== '') {
          options.evaluate({ module: frame.module, client: frame.client })
        }
      }, 'registration')
      const offTurn = router.subscribe(BROKER_EVENTS.turn, (event) => {
        const data = event.data as TurnData | undefined
        if (data === undefined || !Array.isArray(data.entries)) return
        // THE BATCH IS THE EVENT; THE FIRING IS PER ENTRY, IN THE EVENT'S ORDER (`D-320`), with the policy's priority as a
        // STABLE tie-break inside one module's group (`D-372`).
        const byModule = new Map<string, ChannelEntry[]>()
        for (const entry of data.entries) {
          const held = byModule.get(entry.module)
          if (held === undefined) byModule.set(entry.module, [entry])
          else held.push(entry)
        }
        for (const entries of byModule.values()) {
          const ordered = [...entries].sort((left, right) =>
            (policies.get(right.listener)?.priority ?? 0) - (policies.get(left.listener)?.priority ?? 0))
          for (const entry of ordered) fireEntry(entry, data.turn, event.span)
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
