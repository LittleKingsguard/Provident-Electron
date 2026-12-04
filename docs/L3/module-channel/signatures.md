# L3 — `module-channel`: the signature stubs L4 implements against

- **Layer:** L3 · **Module:** `module-channel` · **Unit:** `modularity` · **Branch:** `main` · **Rev:** 6 — **STAGE 6 ADDS `eventsFor` TO §3** (`D-377`). **REV 5** — **STAGE 3 ADDS THE POLICY TO §3** (`D-372`): the client's `defer`/`withdraw` and `callFor`'s policy argument. **REV 4** — **STAGE 2 ADDS THE CALL TO §3** (`D-371`): `callFor(module)` is the sixth ctx key's route; §3's block is re-grained to the event transport. **REV 3** — **STAGE 1 REPLACES §1 WITH THE EVENT WIRE AND ADDS §1c** (`D-370`): the two kinds and the two transport interfaces are retired; one `ChannelTransport`, the `TurnData`/`StoreRequest`/`StoreAnswer` payloads, the router and the journal. **REV 2** — **STAGE 0 ADDS THE BROKER'S GRAMMAR AS §1b** (`D-369`): the shapes, the bounds and the pure readers the executor carries; nothing in §2–§4 moves. **REV 1** — **NEW**: `docs/L2/module-channel/interface.md` rev 1 and `docs/L3/module-channel/design.md` rev 1 fix the I/O surface and the structure; this page fixes the declarations under them (`D-1`, `D-306`, brief §3)
- **Ceiling:** 150 lines, replaced and never appended (D-1, D-2) · **Inputs:** `design.md` §1–§10; `L2` §0–§9; `docs/L2/module-system/interface.md` §4, `execution.md` §9; `docs/L3/module-system/executor.md` §4, `design.md` §6; `src/shared/module-contract.ts` (`StoreSurface`, `ListenerBinding`, `RegistrationFrame`, `Refusal`, `RefusalName`); `D-307`, `D-310`, `D-311`, `D-312`, `D-105` · **A stub is a DECLARATION and never a body**: every `declare` below is L4's to fill (D-3)
- **Read order:** §1 the message file → §2 the main side → §3 the realm side → §4 the invariants a stub reader must not lose

## 1. `src/shared/module-channels.ts` — the payloads and the one symmetric seam (Stage 1)

```ts
export type ChannelOutcome = 'return' | 'passthrough' | 'empty' | 'threw' | 'refused'
export type ChannelRefusal = 'main-half-threw' | 'not-transport-safe'
export interface ChannelEntry { turn: number; module: string; listener: string; outcome: ChannelOutcome; address?: readonly string[]; data?: unknown; refusal?: ChannelRefusal; origin?: unknown; reason?: 'transform' }
export interface TurnData { turn: number; entries: readonly ChannelEntry[] }
export type ClientStoreVerb = 'read' | 'readLiteral' | 'readTiered' | 'write' | 'delete' | 'rollback' | 'constraints' | 'constraintOn' | 'constraintOff'
export interface StoreRequest { module?: string; verb: ClientStoreVerb; args: readonly unknown[] }
export interface StoreAnswer { answer: unknown }
export interface ChannelTransport { send(event: BrokerEvent): void; onEvent(handler: (event: BrokerEvent) => void): () => void }
export const IPC_CHANNEL_EVENT = 'provident:channel:event'
export const IPC_CHANNEL_JOURNAL = 'provident:channel:journal'
```

## 1b. `src/shared/module-broker.ts` — the grammar (Stage 0, `D-369`)

```ts
export interface BrokerEvent { name: string; span: string; from: 'main' | 'realm'; data?: unknown; replyTo?: string; path?: readonly ('main' | 'realm')[] }
export interface Subscription { name: string; owner: { kind: 'foundation' } | { kind: 'module'; module: string }; filter?: (event: BrokerEvent) => boolean; policy?: DeliveryPolicy }
export interface DeliveryPolicy { timeoutMs?: number; retries?: number; retryIntervalMs?: number; once?: boolean; priority?: number }
export interface ConstraintDeclaration { id: string; target: string; after?: string; transform?: string; onMissing?: 'block' | 'fire'; onFailure?: 'block' | 'fire' }
export interface RequestDeclaration { tool: string; retryable?: boolean }
export const BROKER_EVENTS: { turn: string; registration: string; store: string; storage: string; delivery: string; log: string }
export function readDeliveryPolicy(value: unknown): DeliveryPolicy | undefined
export function readConstraintDeclaration(value: unknown): ConstraintDeclaration | undefined
export function readRequestDeclaration(value: unknown): RequestDeclaration | undefined
export function findConstraintCycle(rows: readonly ConstraintRow[]): readonly ConstraintRow[] | null
```

## 1c. `src/shared/broker-router.ts` and `src/main/module-channel/journal.ts` (Stage 1)

```ts
export function createBrokerRouter(options: { side: 'main' | 'realm'; send: (event: BrokerEvent) => void; onRecord?: (record: RouterRecord) => void; limit?: number }): BrokerRouter
export interface BrokerRouter { subscribe(name: string, handler: (event: BrokerEvent) => void, label?: string): () => void; dispatch(event: BrokerEvent): void; receive(event: BrokerEvent): void; hello(): void; peerNames(): readonly string[] }
export const ROUTER_EVENTS = { hello: 'provident.hello', subscribe: 'provident.subscribe', unsubscribe: 'provident.unsubscribe' }
export function createBrokerJournal(limit?: number): BrokerJournal
export interface BrokerJournal { append(record: Omit<BrokerRecord, 'seq'>): BrokerRecord; read(query?: JournalQuery): JournalPage; size(): number }
```

## 2. `src/main/module-channel/` — the facade, the writer, and the one composition

```ts
import type { ListenerBinding, RegistrationFrame, StoreSurface } from '../../shared/module-contract.js'
import type { ChannelEntry, ChannelMessage, ChannelTransportMain, StoreAnswer, StoreRequest } from '../../shared/module-channels.js'

/** ONE declaration's store entry, as the binding holds it (L3 design §3). */
export interface BindingRecord {
  readonly module: string
  readonly handle: string
  readonly address: readonly string[]
  readonly hasMain: boolean
  /** The body the store holds: the channel's wrapper, never the module's function alone. */
  readonly body: (address: readonly string[]) => unknown
}

/** The turn: the receipt, the settled edge, the firing record, the flush (L3 design §4). */
export interface Writer {
  /** The facade's delivering verbs call this and answer the store's own receipt or Promise. */
  act(verb: 'write' | 'delete' | 'addConstraint', args: readonly unknown[]): unknown
  /** The message of the turn just closed, or null where the act delivered nothing (an empty turn is lawful). */
  flush(turn: number): ChannelMessage | null
}

/** The facade: the SAME fifteen members over the app's ONE store (C-16, L3 design §3). */
export function createStoreFacade(store: StoreSurface, writer: Writer, bindings: Map<string, BindingRecord>): StoreSurface

export interface ModuleChannelOptions {
  readonly store: StoreSurface
  readonly transport: ChannelTransportMain
}
export interface ModuleChannel {
  /** The fifteen-member surface every consumer of the app's store is handed (L3 design §3). */
  readonly surface: StoreSurface
  /** The executor's `ModuleHost.sendRegistration` is wired to this in `main.ts` (L2 §9). */
  pushRegistration(frame: RegistrationFrame): void
}
export function createModuleChannel(options: ModuleChannelOptions): ModuleChannel
```

## 3. `src/renderer/module-channel-client.ts` — the realm's router, fan-out, proxies and call

```ts
import type { CallAnswer, ClientStoreSurface, Refusal, RegistrationFrame, StoreSurface } from '../../shared/module-contract.js'
import type { ChannelEntry, ChannelTransport } from '../../shared/module-channels.js'

export interface ModuleChannelClientOptions {
  readonly transport: ChannelTransport
  readonly evaluate: (frame: { readonly module: string; readonly client: string }) => void
  readonly fire: (handle: string, entry: ChannelEntry) => unknown
  readonly store?: StoreSurface
  readonly now?: () => number
  readonly defer?: (ms: number) => Promise<void>   // the ONE delay (retry interval + timeout), `D-372`
}
export interface ModuleChannelClient {
  readonly store: ClientStoreSurface                         // the ambient proxy (no caller named)
  storeFor(module: string): ClientStoreSurface               // the nine data verbs, the caller named (`D-370`)
  logFor(module: string): (line: string, detail?: unknown) => void
  callFor(module: string): (tool: string, args?: unknown, policy?: CallPolicy) => Promise<CallAnswer>  // `D-371`/`D-372`
  eventsFor(module: string): ModuleEvents                     // `D-375`: emit namespaced / on any module:*
  declarationsFor(module: string): RegistrationFrame | undefined
  withdraw(module: string): void                                // a pending retry/timeout is `aborted` (`D-372`)
  start(): () => void
}
export function createModuleChannelClient(options: ModuleChannelClientOptions): ModuleChannelClient
```

## 4. The invariants a stub reader must not lose

- **ONE facade, ONE writer, ONE transport, ONE store**: `createModuleChannel` composes them and constructs no second store; the facade's fifteen members are `C-16`'s (L3 design §3, `D-310`, `C-13`).
- **The receipt is read BY NAME and never copied**: `returnedValues`, `bodyFailures` and `discarded` are non-enumerable own getters, and a spread loses every body that spoke (`D-310`).
- **The turn is marked at the SETTLED answer, and only delivering acts mark one**: `write`, member `delete`, registration, boot and reversal; a read marks none (L3 design §4, `C-2`).
- **The client proxy's registration verbs are refused, not forwarded**: `client-registration-refused`, as a value; **`RefusalName` in `src/shared/module-contract.ts` gains that name in the same landing**, and the edit is `module-system`'s (`ASM-MC-1`, `D-105`).
- **The client half is fired with the ENTRY**, and **`module-system`'s `fire(handle, data, address)` is re-grained to `fire(handle, entry)`** in the same landing — a cross-seat L4 edit declared there and not here (`ASM-MC-6`, L2 §3, `M-11`).
- **No second bridge member, no `RpcMethod`, no third `ChannelMessage` kind**: the store act is the channel's own `StoreRequest`/`StoreAnswer` over the one `S-12` member (`ASM-MC-3`, `C-15`).
- **No `src/**` byte is declared here**: the three file groups, the boot's one-facade pass and the two cross-seat edits (`RefusalName`, `fire`) are L4's and their seats' (D-3, `D-301`/`D-302`).

```boundary-declared
{"unit":"modularity","layer":"L3","module":"module-channel","writes":[{"path":"docs/L3/module-channel/signatures.md","d":"D-426","why":"BROKER_EVENTS carries storage"}]}
```
