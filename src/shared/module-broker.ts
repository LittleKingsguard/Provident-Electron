// src/shared/module-broker.ts — **THE BROKER'S GRAMMAR AND NOTHING THAT ROUTES** (Stage 0, `D-368`/`D-369`). Data only:
// the event, the subscription, the policy and the two declaration kinds, their bounds, the event-name table, and the
// pure readers the parse and admission split uses (`D-323`). No store import, no `src/main/**`, no body that delivers.
//
// **KIND IS IRRELEVANT** (`D-368`): the routing key is a NAME, and nothing here branches on a kind. A `BrokerEvent` is
// the one shape the broker moves; a `Subscription` is the one thing that can take it; a policy is a subscription's
// optional terms; a constraint is one edge; a request is one page-callable tool. **Stage 0 lands the SHAPES and the
// BOUNDS only**: the executor carries them on the registration payload and nothing routes them yet.

/** ONE event the broker may move (`D-368`). `name` is the routing key; `replyTo` is the correlation and never a kind. */
export interface BrokerEvent {
  readonly name: string
  readonly span: string
  readonly from: 'main' | 'realm'
  /** **THE MODULE THAT RAISED IT** (`D-375`): present on a module event, absent on the foundation's own envelope. */
  readonly emitter?: string
  readonly data?: unknown
  readonly replyTo?: string
  /** **THE QUIET DELIVERY** (`D-500`): the emitter states that this event is model-only, so the renderer's `D-461`
   *  re-emission (a fresh `pane-rendered`/`stage-rendered` for every pane/stage the emitter owns) is skipped. It is a
   *  delivery hint, not a routing rule: the payload reaches every subscriber exactly as it otherwise would. */
  readonly quiet?: true
  /** The sides already visited, for the loop guard: the broker never forwards an event back to one of them. */
  readonly path?: readonly ('main' | 'realm')[]
}

/** ONE thing that can take an event (local to one side). A filter NARROWS; it is never a second routing rule. */
export interface Subscription {
  readonly name: string
  readonly owner: { readonly kind: 'foundation' } | { readonly kind: 'module'; readonly module: string }
  readonly filter?: (event: BrokerEvent) => boolean
  readonly policy?: DeliveryPolicy
}

/** What one event did, at the journal's grain (`D-368`): `turn`/`request`/`log` are FILTERS on `name`, never kinds. */
export type BrokerOutcome =
  | 'delivered' | 'refused' | 'timeout' | 'blocked' | 'skipped' | 'aborted'
  | 'unrouted' | 'settledLate' | 'threw'

export interface BrokerRecord {
  readonly seq: number
  readonly at: number
  readonly name: string
  readonly span: string
  readonly from: 'main' | 'realm'
  readonly subscriber?: string
  /** The caller a store/log event names, where one does; a turn carries several and states none (`D-370`). */
  readonly module?: string
  readonly outcome: BrokerOutcome
  readonly attempt?: number
  readonly durationMs?: number
  readonly blockedBy?: readonly string[]
  readonly data?: unknown
}

/** A subscription's optional terms (`D-366`: the policy is the manifest's; the call site carries none). */
export interface DeliveryPolicy {
  readonly timeoutMs?: number
  readonly retries?: number
  readonly retryIntervalMs?: number
  readonly once?: boolean
  readonly priority?: number
}

/** The bounds a policy is held to. A present member outside them drops the WHOLE policy and keeps the listener. */
export const BROKER_LIMITS = {
  timeoutMs: { min: 1, max: 60_000 },
  retries: { min: 0, max: 5 },
  retryIntervalMs: { min: 0, max: 10_000 },
  priority: { min: -10, max: 10 },
} as const

/** **ONE DEPENDENCY IS ONE ROW** (`D-366`): `after` XOR `transform`, and no array.** Another module's handle is spelled
 *  `module:<owner>#<key>` (or `module:<owner>.<tool>` for a call), and is lawful only under the declarer's `requires`. */
export interface ConstraintDeclaration {
  readonly id: string
  readonly target: string
  readonly after?: string
  readonly transform?: string
  readonly onMissing?: 'block' | 'fire'
  readonly onFailure?: 'block' | 'fire'
}

/** **THE MODULE EVENT SURFACE** (`D-375`): one member on each half, so nothing is present-but-inert. `emit` answers whether
 *  the event was broadcast (a reserved or foreign name answers `false` and crosses nowhere); `on` returns its withdrawal. */
export interface ModuleEvents {
  /** Emit a namespaced event. `options.quiet` suppresses the host's pane/stage re-emission for this event (`D-500`); an
   *  absent/`false` flag keeps the `D-461` behavior. */
  emit(name: string, data?: unknown, options?: { readonly quiet?: boolean }): boolean
  on(name: string, fn: (event: BrokerEvent) => void): () => void
}

const EVENT_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*$/

/** **THE EMITTER'S NAME IS ITS OWN** (`D-375`): a bare name is namespaced to the caller, a full `module:<owner>.<event>` must
 *  name the caller, and `provident.*` is the foundation's. `null` means refused — nothing is broadcast. */
export function emittedEventName(module: string, name: string): string | null {
  if (typeof name !== 'string' || name === '' || module === '') return null
  if (name.startsWith('provident.')) return null
  const full = /^module:([^.#]+)\.(.+)$/.exec(name)
  if (full !== null) return full[1] === module && EVENT_NAME.test(full[2] as string) ? name : null
  if (name.includes(':') || name.includes('#')) return null
  return EVENT_NAME.test(name) ? `module:${module}.${name}` : null
}

/** **A LISTENER MAY NAME ANY MODULE EVENT** (`D-375`): the bus is module-to-module; `provident.*` stays the foundation's. A
 *  bare name resolves to the caller's own namespace. `null` means refused. */
export function subscribedEventName(module: string, name: string): string | null {
  if (typeof name !== 'string' || name === '' || module === '') return null
  if (name.startsWith('provident.')) return null
  const full = /^module:([^.#]+)\.(.+)$/.exec(name)
  if (full !== null) return EVENT_NAME.test(full[2] as string) ? name : null
  if (name.includes(':') || name.includes('#')) return null
  return EVENT_NAME.test(name) ? `module:${module}.${name}` : null
}

/** **THE CALLER'S TERMS** (`D-367`, Stage 3's grammar): the timeout, the retries and their interval. **Stage 2 accepts
 *  none of them yet** — the call is a request/answer with no policy; the fields land at Stage 3, and a member present but
 *  inert is unspellable (`ASM-MS-1`). */
export interface CallPolicy {
  readonly timeoutMs?: number
  readonly retries?: number
  readonly retryIntervalMs?: number
}

/** A tool the page may call through the broker (`D-367`). `retryable` is false unless its author says otherwise. */
export interface RequestDeclaration {
  readonly tool: string
  readonly retryable?: boolean
}

/** One listener's policy as the registration payload carries it. */
export interface PolicyBinding {
  readonly handle: string
  readonly policy: DeliveryPolicy
}

/** A journal read: the cursor is a `seq`, and every filter is optional. `cursor` answers `since` for the next poll. */
export interface JournalQuery {
  readonly since?: number
  readonly name?: string
  readonly module?: string
  readonly outcome?: BrokerOutcome
  readonly limit?: number
}

export interface JournalPage {
  readonly records: readonly BrokerRecord[]
  readonly cursor: number
}

/** **THE CONTROL EVENTS, SPELLED ONCE** (`D-368`). A module's own names are `module:<name>.<tool>` / `module:<name>#<key>`;
 *  the foundation owns `provident.*`. */
export const BROKER_EVENTS = {
  turn: 'provident.turn',
  registration: 'provident.registration',
  store: 'provident.store',
  /** **THE CLIENT STORAGE ACT'S ROUTE** (`C-18`, `D-426`): a client half's `ctx.storage` request is an event, executed by the
   *  main side against the module's OWN live table, answered on `replyTo`. No second invocation path and no request kind. */
  storage: 'provident.storage',
  /** **THE CROSS-CHANNEL RENDER MIRROR** (`D-461`): a displayed live apply may mirror `{nodeId, mutations}` to an active
   *  SSR twin. It is a foundation control event; modules neither emit nor subscribe to it. */
  render: 'provident.render',
  delivery: 'provident.delivery',
  log: 'provident.log',
} as const

/** The published name of a tool's CALL event; its answer stands on `replyEvent`. */
export const toolEvent = (module: string, tool: string): string => `module:${module}.${tool}`
export const replyEvent = (name: string): string => `${name}:reply`

const isObject = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

const inBounds = (value: unknown, limit: { readonly min: number; readonly max: number }): boolean =>
  typeof value === 'number' && Number.isInteger(value) && value >= limit.min && value <= limit.max

/** **A POLICY IS KEPT BY SHAPE AND BOUNDS, OR DROPPED WHOLE** (`D-12a`'s rule, `D-105`): a present member that is
 *  mistyped or out of bounds is a REFUSAL BY NAME at the caller, never a coerced value here. Absent members mean the
 *  default (no timeout, no retry, no priority), and an object with no recognised member is no policy at all. */
export function readDeliveryPolicy(value: unknown): DeliveryPolicy | undefined {
  if (!isObject(value)) return undefined
  const policy: { timeoutMs?: number; retries?: number; retryIntervalMs?: number; once?: boolean; priority?: number } = {}
  if ('timeoutMs' in value) {
    if (!inBounds(value.timeoutMs, BROKER_LIMITS.timeoutMs)) return undefined
    policy.timeoutMs = value.timeoutMs as number
  }
  if ('retries' in value) {
    if (!inBounds(value.retries, BROKER_LIMITS.retries)) return undefined
    policy.retries = value.retries as number
  }
  if ('retryIntervalMs' in value) {
    if (!inBounds(value.retryIntervalMs, BROKER_LIMITS.retryIntervalMs)) return undefined
    policy.retryIntervalMs = value.retryIntervalMs as number
  }
  if ('once' in value) {
    if (typeof value.once !== 'boolean') return undefined
    policy.once = value.once
  }
  if ('priority' in value) {
    if (!inBounds(value.priority, BROKER_LIMITS.priority)) return undefined
    policy.priority = value.priority as number
  }
  return Object.keys(policy).length === 0 ? undefined : policy
}

/** **ONE EDGE: `after` XOR `transform`** (`D-366`). A row with both, with neither, or with an empty id/target is
 *  dropped; the listener and the module stand (a malformed row is not a malformed module, `D-12a`). */
export function readConstraintDeclaration(value: unknown): ConstraintDeclaration | undefined {
  if (!isObject(value)) return undefined
  const id = typeof value.id === 'string' ? value.id : ''
  const target = typeof value.target === 'string' ? value.target : ''
  if (id === '' || target === '') return undefined
  const after = typeof value.after === 'string' && value.after !== '' ? value.after : undefined
  const transform = typeof value.transform === 'string' && value.transform !== '' ? value.transform : undefined
  if ((after === undefined) === (transform === undefined)) return undefined
  const row: { id: string; target: string; after?: string; transform?: string; onMissing?: 'block' | 'fire'; onFailure?: 'block' | 'fire' } = { id, target }
  if (after !== undefined) row.after = after
  if (transform !== undefined) row.transform = transform
  if ('onMissing' in value) {
    if (value.onMissing !== 'block' && value.onMissing !== 'fire') return undefined
    row.onMissing = value.onMissing
  }
  if ('onFailure' in value) {
    if (value.onFailure !== 'block' && value.onFailure !== 'fire') return undefined
    row.onFailure = value.onFailure
  }
  return row
}

/** A request names one tool; `retryable` must be a boolean where present. A malformed row is dropped, never coerced. */
export function readRequestDeclaration(value: unknown): RequestDeclaration | undefined {
  if (!isObject(value)) return undefined
  const tool = typeof value.tool === 'string' ? value.tool : ''
  if (tool === '') return undefined
  if ('retryable' in value && typeof value.retryable !== 'boolean') return undefined
  return value.retryable === true ? { tool, retryable: true } : { tool }
}

/** **THE PORTABILITY RULE, STATED ONCE** (`C-2`): a value the wire can carry. The writer's encoder and the call's answer
 *  both read THIS function — a function, symbol, bigint or cycle cannot cross, and a structured clone would throw. */
export function isPortable(value: unknown, seen = new WeakSet<object>()): boolean {
  if (typeof value === 'function' || typeof value === 'symbol' || typeof value === 'bigint') return false
  if (value === null || typeof value !== 'object') return true
  if (seen.has(value)) return false
  seen.add(value)
  for (const key of Object.keys(value)) {
    if (!isPortable((value as Record<string, unknown>)[key], seen)) return false
  }
  return true
}

/** The owner a fully-spelled handle names, or `null` when it names no module (`module:<owner>#<key>` / `<owner>.<tool>`). */
export function handleOwner(handle: string): string | null {
  const match = /^module:([^#.]+)[#.]/.exec(handle)
  return match === null ? null : match[1] as string
}

export interface ConstraintRow {
  readonly module: string
  readonly constraint: ConstraintDeclaration
}

/** **THE GRAPH IS GLOBAL** (`D-366`): an `after`/`transform` edge runs prerequisite -> target, and a cycle across two
 *  modules is one cycle here. The answer is the rows ON the cycle, so the caller can refuse the DECLARING modules and
 *  name the first row's id (`D-105`). Pure, and it routes nothing. */
export function findConstraintCycle(rows: readonly ConstraintRow[]): readonly ConstraintRow[] | null {
  const outgoing = new Map<string, { readonly to: string; readonly row: ConstraintRow }[]>()
  const nodes = new Set<string>()
  for (const row of rows) {
    const from = row.constraint.after ?? row.constraint.transform
    if (from === undefined) continue
    const to = row.constraint.target
    nodes.add(from)
    nodes.add(to)
    const held = outgoing.get(from)
    if (held === undefined) outgoing.set(from, [{ to, row }])
    else held.push({ to, row })
  }
  const state = new Map<string, 'visiting' | 'done'>()
  const stack: { readonly node: string; readonly row: ConstraintRow }[] = []

  const walk = (node: string): readonly ConstraintRow[] | null => {
    state.set(node, 'visiting')
    for (const edge of outgoing.get(node) ?? []) {
      stack.push({ node, row: edge.row })
      const seen = state.get(edge.to)
      if (seen === 'visiting') {
        const at = stack.findIndex((entry) => entry.node === edge.to)
        return stack.slice(at === -1 ? 0 : at).map((entry) => entry.row)
      }
      if (seen === undefined) {
        const found = walk(edge.to)
        if (found !== null) return found
      }
      stack.pop()
    }
    state.set(node, 'done')
    return null
  }

  for (const node of nodes) {
    if (state.get(node) === undefined) {
      const found = walk(node)
      if (found !== null) return found
    } else if (state.get(node) === 'visiting') {
      continue
    }
  }
  return null
}
