// src/shared/module-channels.ts — THE CHANNEL'S DATA, AND NOTHING ELSE (`docs/L3/module-channel/design.md` §2). **STAGE 1
// (`D-370`) RETIRES THE TWO KINDS**: the wire is one `BrokerEvent` and the routing key is its NAME (`D-368`); the turn and
// the registration are names, the store act is an event with `replyTo`, and the answer is an event on that name. The entry
// and its five arms stay: they are the DELIVERY PAYLOAD's vocabulary (`C-2`), never a message kind.
//
// No behaviour, no store import, no `src/main/**` import.
import type { BrokerEvent } from './module-broker.js'

/** The five arms `C-2` fixes, and no sixth. */
export type ChannelOutcome = 'return' | 'passthrough' | 'empty' | 'threw' | 'refused'

/** Only the two CHANNEL-side refusals ride an entry; a client-registration refusal is the proxy's, not an entry's. */
export type ChannelRefusal = 'main-half-threw' | 'not-transport-safe'

/** ONE entry per listener that spoke (`ASM-MC-5`: `address` is the WRITE's, for the prefix relation). */
export interface ChannelEntry {
  readonly turn: number
  readonly module: string
  /** The declaration's ONE handle: client-keyed when it names a client half, address-keyed otherwise (`C-3`). */
  readonly listener: string
  readonly outcome: ChannelOutcome
  readonly address?: readonly string[]
  readonly data?: unknown
  readonly refusal?: ChannelRefusal
  /** **THE MAIN HALF'S ORIGINAL** when a `transform` step replaced `data` (Stage 4, `D-373`): absent otherwise. */
  readonly origin?: unknown
  /** `'transform'` on a step's synthesized event; absent on a delivered entry. */
  readonly reason?: 'transform'
}

/** The turn event's payload: ONE event per turn, its entries in the message's order (`D-320`). */
export interface TurnData {
  readonly turn: number
  readonly entries: readonly ChannelEntry[]
}

/** The data half of the store surface the client proxy exposes (`ASM-MC-1`, `design.md` §8). */
export type ClientStoreVerb =
  | 'read' | 'readLiteral' | 'readTiered' | 'write' | 'delete' | 'rollback'
  | 'constraints' | 'constraintOn' | 'constraintOff' | 'addConstraint' | 'removeConstraint'

/** The client act's payload inside `provident.store` (`D-370`): the caller, the verb and its arguments. **The request's
 *  identity is the event's `span` and its answer name is `replyTo`** — there is no `id` member and no envelope kind. */
export interface StoreRequest {
  readonly module?: string
  readonly verb: ClientStoreVerb
  readonly args: readonly unknown[]
}

/** The answer event's payload, on the name `replyTo` named. */
export interface StoreAnswer {
  readonly answer: unknown
}

/** **THE CLIENT STORAGE ACT'S FOUR VERBS** (`C-18`, `D-426`): the storage handle's own vocabulary, and no fifth — a client
 *  half reaches its module's declared roots through the SAME table the main half holds. */
export type ClientStorageVerb = 'read' | 'write' | 'list' | 'remove'

/** **THE CLIENT ACT'S STORAGE PAYLOAD** (`D-426`): the caller (so the main side answers its OWN module's table), the
 *  declared root NAME, the verb and its arguments. The request's identity is the event's `span` and its answer name is
 *  `replyTo`, exactly as `StoreRequest`'s. **NO PATH IS COMPOSED HERE**: the handle's relative path rides `args`. */
export interface StorageRequest {
  readonly module?: string
  readonly root: string
  readonly verb: ClientStorageVerb
  readonly args: readonly unknown[]
}

/** The storage answer event's payload, on the name `replyTo` named — the handle's own answer, verbatim. */
export interface StorageAnswer {
  readonly answer: unknown
}

/** ONE transport seam, symmetric (`D-368`): an event either leaves this side or arrives from the other. `S-12`'s one
 *  member carries both ends, and no second member exists. */
export interface ChannelTransport {
  send(event: BrokerEvent): void
  onEvent(handler: (event: BrokerEvent) => void): () => void
}

/** A store entry this channel binds is a module declaration's; every other handle passes through unwrapped. */
export const MODULE_HANDLE_PREFIX = 'module:'
export const isModuleHandle = (handle: string): boolean => handle.startsWith(MODULE_HANDLE_PREFIX)

/** `S-12`'s ONE bridge member's two internal routes: the event wire and the journal's read. **`provident:channel:request`
 *  and `provident:channel:message` are RETIRED** (`D-370`); neither is an `RpcMethod` (`C-15`, `D-307`). */
export const IPC_CHANNEL_EVENT = 'provident:channel:event'
export const IPC_CHANNEL_JOURNAL = 'provident:channel:journal'
