# `module-channel` → the event broker — the plan (`D-365`…`D-368`)

**Status:** PLAN — **the five stages (0–5) are CLOSED at `D-374`; Stage 6 (module events, broadcast to both sides) LANDED at `D-377`.** Adopted by `D-365`, amended by `D-366`, `D-367` and `D-368`. **Nothing is implemented**: this page
is the L0 record the stages are built against. **Figures are read at the committing head, never estimated** (`D-26`);
no `src/**` byte moves here.

## 1. The one rule

**The broker propagates any event that has subscribers on the other end of the channel; the kind is irrelevant**
(`D-368`). It is not a catalogue of message types with a route per type. It is a registry of **subscriptions**, and an
event crosses iff the far side holds a matching subscriber. Everything else — the turn, the registration, the store
act, the call, the answer, the report, the log — is **an event with a name**, and the name is the routing key.

Two consequences fix the shape of the rest of this page:

- **Correlation replaces kinds.** A request is an event carrying a `replyTo`; the answer is an event carrying the same
  `replyTo`. There is no `StoreRequest`-vs-`CallRequest` union, because there is no kind to branch on.
- **Both sides run the same broker.** Main and realm each hold a registry, deliver locally, and forward only when the
  peer's registry says a subscriber stands there. An event with no subscriber anywhere is `unrouted` and journaled,
  not silently dropped.

## 2. What stands today, and what the broker replaces

| Piece | Today | Site |
|---|---|---|
| message | two kinds, no third (`C-15`) | `src/shared/module-channels.ts` |
| entry | five arms, the main half's answer (`C-2`) | `ChannelEntry` |
| registration | `{module, client}`; the body is `onDelivery(handle, fn)` | `registration` kind, `src/renderer/extensions.ts:184` |
| turn | the writer composes `{turn, entries}` after the settled receipt | `src/main/module-channel/writer.ts` |
| request | `StoreRequest{id, verb, args}` / `StoreAnswer{id, answer}`, no caller, no timing | `module-channels.ts` |
| log | `ctx.log(line, detail)`, no correlation id | `src/main/modules/activation.ts:97` |
| handle | `module:<name>#<client-key>` (`C-3`) | `src/shared/module-contract.ts:272` |
| door | `modules/index.ts:331` `invoke` — value verbatim, refusals by name | `src/main/modules/index.ts` |
| wire | ONE bridge member, two internal names | `S-12`, `preload.ts` |
| fan-out | fires each entry synchronously, contained per handle | `src/renderer/module-channel-client.ts:96` |

**What stays closed**: one bridge member (`C-15`'s member, not its kinds), and `C-2`'s five arms are the **delivery
payload's** vocabulary — what the main half answered — not event kinds. The census stays **twelve**.

## 3. The model

### 3a. The event

```ts
export interface BrokerEvent {
  readonly name: string                 // THE routing key; nothing branches on a kind
  readonly span: string                 // the trace id, shared by a call and its answer
  readonly from: 'main' | 'realm'
  readonly data?: unknown               // a bounded portable value (`C-2`'s rule)
  readonly replyTo?: string             // absent = no answer expected
  readonly path?: readonly ('main' | 'realm')[]  // the sides already visited, for the loop guard
}
```

**`name` is the subscription key**: `provident.turn`, `provident.registration`, `provident.store`,
`provident.delivery`, `provident.log`, `module:<name>.<tool>` and its `:reply`. **A `kind` member exists nowhere**;
if a reader wants a label it derives it from `name`, and no router reads it.

### 3b. The subscription

```ts
export interface Subscription {
  readonly name: string                                   // the event name it accepts
  readonly owner: { readonly kind: 'foundation' } | { readonly kind: 'module'; readonly module: string }
  readonly filter?: (event: BrokerEvent) => boolean       // a predicate, never a second routing rule
  readonly policy?: DeliveryPolicy                        // §3e
}
```

A subscription is **local to one side** and is held by that side's registry. The host's own subscriptions are the
foundation's: the realm holds `provident.turn` (the fan-out) and `provident.registration` (the client evaluation); main
holds `provident.store` (the store route), each `module:<name>.<tool>` (the executor's door), `provident.delivery` and
`provident.log` (the journal), and the awaiting proxies hold `*:reply` by `replyTo`.

### 3c. The propagation rule

For every event raised on a side:

1. **Deliver locally** to every matching subscription on that side, in subscription order.
2. **Forward across** iff the peer registry holds a matching subscription. The forwarded event carries the sender's
   `from` and a `path` with that side appended.
3. **No echo**: the far broker delivers locally to its subscribers and **does not forward the event back to a side its
   `path` already names**; a subscriber that raises a new event mints a new `span`.
4. **No subscriber, no crossing**: an event neither delivered nor forwarded is journaled `unrouted` — the broker never
   invents a destination.
5. **Order**: per `(origin, name)` FIFO. The transport is ordered, so a turn's entries arrive as one event and in one
   piece; the batch atomicity of `D-320` is preserved because the turn is **one event**.
6. **Bounded**: a per-side queue with a stated depth; overflow is journaled `dropped`, never silently lost. A
   `provident.turn` is never dropped while a subscriber stands (the queue applies backpressure to the writer).

**The propagation rule is transport-level; authorization is admission's** (§4). "Any event with a subscriber" does
not mean any module may subscribe to any name.

### 3d. Correlation — the call and the store act

```ts
// realm → main
{ name: 'provident.store', span: 's7', from: 'realm', data: { verb: 'read', args: [...] }, replyTo: 's7:reply' }
// main → realm
{ name: 's7:reply', span: 's7', from: 'main', data: { ok: true, value: ... } }
```

The store proxy emits `provident.store` with a fresh `span` and awaits the subscription on its `replyTo`. **The call
is the same shape**, with `module:<caller>.<tool>` as the name (§3f). The `replyTo` subscription is per answer and is
withdrawn when the promise settles or the caller is deactivated; a late answer to a withdrawn subscription is
`unrouted` and journaled `settledLate` (§3h).

### 3e. The policy, and where it lives

```ts
export interface DeliveryPolicy {
  readonly timeoutMs?: number          // 1..60_000, per attempt; async settlement only
  readonly retries?: number            // 0..5 additional attempts
  readonly retryIntervalMs?: number    // 0..10_000 between attempts
  readonly once?: boolean
  readonly priority?: number           // -10..10; ties after the constraint order
}
```

It rides the **manifest**, on `ModuleListenerDeclaration.policy`, and crosses on the registration event. **The call
site carries none** (`onDelivery(handle, fn)` keeps its two arguments): one fact, one authority (`D-129`).
**Dependencies are not policy** (`D-366`): they are constraint records of their own (§3g).

### 3f. The request form — `ctx.call` (`D-367`)

```ts
capabilities.requests: [{ tool, retryable? }]      // each must name a tool the module already declares
ctx.call(tool, args?, policy?): Promise<CallAnswer> // {status:'answered', value} | Refusal
```

- **The declaration is the allow-list** (`C-17`'s pattern): undeclared → `call-undeclared`; another module's tool →
  `call-foreign` (`D-14`'s call API stays closed); the name is the tool's existing published name
  `module:<caller>.<tool>` — no second identity, no URL, no channel name.
- **One invocation door**: the main side's subscription on that name runs the executor's `invoke`
  (`src/main/modules/index.ts:331`), which answers the value verbatim and returns refusals by name. **No second path.**
- **Retries only on a declared `retryable` endpoint** (`call-not-retryable` otherwise), because a handler may have
  reached `ctx.service` (`D-350`). **A timeout is a bound, never a cancellation** — the handler is synchronous and main
  cannot preempt it; a late settlement is `settledLate`.
- **A call is not a write turn**: the main store refuses every verb (`D-311`), so a call reads, computes, logs and
  reaches declared services — never a record.

### 3g. Constraints — one edge per record, and it may be another module's (`D-366`)

```ts
export interface ConstraintDeclaration {
  readonly id: string
  readonly target: string       // an event name or a handle; another module's is `module:<owner>#<key>`
  readonly after?: string       // ONE prerequisite (a listener's, a call's), or
  readonly transform?: string   // ONE transformer: its return becomes the target's data
  readonly onMissing?: 'block' | 'fire'
  readonly onFailure?: 'block' | 'fire'
}
```

- **One dependency is one constraint**; `a`, `b`, `c` before `d` is three rows, each with its own id, switches and
  withdrawal. `after` and `transform` are exclusive in one row; a `transform` also orders the transformer first.
- **A cross-module edge is lawful when the declarer requires the owner** (`requires.modules`, `S-22`). The target's
  owner is not asked: the operator's admission is the consent, and the census names the edge in the **declaring**
  module's row. The edge withdraws with the declarer.
- **A prerequisite may be a CALL name** (`module:<owner>.<tool>`): it resolves when that call settled `answered`, so
  one graph spans both sides. A listener can wait on the main half's answer.
- **A transform is invoked, not delivered**: the target's value starts as its event `data`; each transformer runs in
  topological order with `{...event, name: transformer, data: current, origin: event.data}`; its return replaces the
  value (`undefined` keeps it). The target receives the final value in `data` and the original in `origin`. A step is
  client-side only (no synthesized main-half turn, `D-311`), needs no event of its own, and obeys **its own** policy.
- **Failure blocks by default** (`onFailure: 'fire'` runs the target with the last good value, journaled
  `blockedBy: [transformer]`). The graph is global and cycle-checked at activation; unknown handles are
  `constraint-unknown`; two transformers with no order are `constraint-ambiguous`.
- **A cross-module transform is a declared data grant**: A's event data reaches B's body, lawful only through B's
  `requires` on A and visible in the census. It is **not** `D-14`'s call API.

### 3h. The journal — one record shape

```ts
export type BrokerOutcome = 'delivered' | 'refused' | 'timeout' | 'blocked' | 'skipped' | 'aborted'
  | 'unrouted' | 'dropped' | 'settledLate' | 'threw'

export interface BrokerRecord {
  readonly seq: number                       // main's, monotone; the reader's cursor
  readonly at: number
  readonly name: string
  readonly span: string
  readonly from: 'main' | 'realm'
  readonly subscriber?: string               // the subscription that took it, when one did
  readonly outcome: BrokerOutcome
  readonly attempt?: number
  readonly durationMs?: number
  readonly blockedBy?: readonly string[]
  readonly data?: unknown                    // a bounded portable projection, capped at 2 KB
}
```

**No `turn`/`request`/`log`/`delivery` kinds**: those are **filters on `name`**, not schema branches. A turn is
`provident.turn`, a call is `provident.call` (or the tool's name), a log is `provident.log`. The ring is bounded by the
one `maxJournalLength` budget; `args`/`data` go through the writer's `portable` rule, so a function, symbol, bigint or
cycle never reaches it.

### 3i. The read routes — `journal`, and `observe` as a poll

```ts
channel: {
  send(event: BrokerEvent): void
  onEvent(handler: (event: BrokerEvent) => void): () => void
  journal(query?: { since?: number; name?: string; module?: string; outcome?: BrokerOutcome; limit?: number }):
    Promise<{ records: readonly BrokerRecord[]; cursor: number }>
  observe(query, handler, opts?: { intervalMs?: number; once?: boolean }): () => void
}
```

`observe` is the preload's one-in-flight poll (default 100 ms), so the debug stream adds no event name and no push
route. **A module cannot reach either route**: the token scan refuses the bridge spelling and `ClientHalfCtx` carries
neither (`D-15`). Observers never count as subscribers and never alter an outcome.

## 4. Authorization, which the routing rule does not supply

- **Names are namespaced**: the foundation owns `provident.*`; a module owns `module:<own>.<tool>` and
  `module:<own>#<handle>`. **A module may subscribe only inside its own namespace** (SUPERSEDED FOR EVENTS AT `D-375`); a subscription on another
  module's name is `subscription-foreign`, and cross-module flow exists only as a constraint under `requires`
  (`D-366`) — never as a subscription or a call (`D-14` closed).
- **A call is scoped to its own tool**: `call-undeclared` / `call-foreign`, checked at the emitting subscription and
  again at main's door.
- **The census shows what a module can reach**: `requests`, `constraints`, `listeners`, `policy` all ride the row, so
  an operator can see a page-callable tool and an injected step.
- **The journal is a disclosure surface**: it carries names, spans and bounded payload projections, so the ring's
  budget and the projection rule are part of the security posture, not a convenience.
- **No bridge token**: a module still cannot name `window.provident`, the bracket spelling, or the IPC names (`D-15`).

## 5. The wire, counted

| Item | Before | After |
|---|---|---|
| bridge top-level members | 12 | **12** |
| `channel` methods | 2 (`onMessage`, `request`) | **4** (`send`, `onEvent`, `journal`, `observe`) |
| internal IPC names on `channel` | 2 (`message`, `request`) | **2** (`event`, `journal`) |
| closed message kinds | 2 | **0** — one event shape, open names (`D-368`) |
| delivery payload arms | 5 | **5** (payload vocabulary, not kinds) |
| `ChannelTransport` methods | 2 + 2 | **2 + 2**, symmetric (`send`, `onEvent` per side) |
| `ClientHalfCtx` keys | 5 | **6** (`+ call`) |
| `ModuleCapabilities` members | **7** | **9** (`+ constraints?`, `+ requests?`) |
| registration payload | `{module, client}` | `+ policies?, constraints?, requests?` |
| new `src/**` files at full landing | — | **3** (`shared/module-broker.ts`, `renderer/module-broker.ts`, `main/module-channel/broker.ts`) |
| source count (`/^src\/.*\.ts$/`) | 84 | **87** (Stage 0: 85) |

**The re-grains this forces, named at Stage 1**: `C-15`'s *"two kinds and no third"* becomes *"one event shape and open
names"*; `ASM-CH-4` (the registration is a kind) becomes (the registration is a name); `S-12`'s member keeps its one
slot with two internal names replaced; `S-13`'s batch survives because the turn is one event; `M-11`/`M-2b`/`M-13`
re-read the same facts through names. **No fact is lost, and no row may weaken.**

## 6. The stages

| Stage | What lands | Rows/pages it owes | The battery | Exit |
|---|---|---|---|---|
| **0 — the grammar** | `BrokerEvent`, `Subscription`, the name table, `DeliveryPolicy`, `ConstraintDeclaration`, `RequestDeclaration`; parse/validate and bounds (`D-12a`'s rule); `requires` and the global cycle check; the registration payload; the registries hold them and route nothing | L2 `module-channel` rev 6; L3 `{design,signatures}` rev 7/2; `module-system`'s listener/ctx rows; **L1 owes `S-27`…`S-32`** (`OWED-15`) | shapes, names, bounds, cycle; a no-op policy routes nothing; the whole existing suite is the witness | no behaviour moves |
| **1 — the bus, the journal, the re-grain** | the symmetric `send`/`onEvent` transport; the two registries and the propagation rule; turn/registration/store/delivery/log as events; the store proxy on `replyTo`; per-module attribution; the one record shape; `channel.journal`/`observe` | L2 §2–§5, §10–§12; L3 §2–§8, §11–§13; `app-shell`'s member; `C-15`/`ASM-CH-4` re-grain rows | local fan-out; forward iff peer subscribes; `unrouted`; no echo; per-origin FIFO; a turn arrives as one event; the ring, the projection, the cursor; the store proxy still answers | the channel is a broker, and every existing behaviour is unchanged by name |
| **2 — the call** | `capabilities.requests`; `ctx.call`; the tool subscriptions; `module:<caller>.<tool>` + `:reply`; `call-undeclared`/`call-foreign`; the answer correlation | L2 §13; L3 §13; `module-system`'s ctx row (six keys); L1 `S-31` | a client half asks its own main half and reads the value; a foreign name refused; the span joins call and answer | **`D-1` is closed for the replica's client→main reads** |
| **3 — the policy** | timeout/retries/interval/`once`/`priority` on a subscription; `retryable`-gated call retries; `settledLate`; abort on deactivate; injectable `now`/`wait` | L3 §14; `S-29` | fake-clock arms; a sync throw retried; a non-retryable call refused; a timeout is not a cancellation | no timing row flakes |
| **4 — the constraints** | the global graph: `after` and `transform`, call prerequisites, `onMissing`/`onFailure`, `blocked`/`skipped`, cross-module under `requires`, the census rows; the `D-320` order sentence | L2 §4; L3 §7; `S-30`; `D-320` amended | a,b,c→d; missing; failed; B inserts e into A's chain and transforms the target's data; an unrequired edge refused; a cycle refused | the graph is real and visible |
| **5 — adoption and the agent's read** | the replica's client→main read in the e2e battery; the driver's `observe`; `provident.broker.journal` in the `module` group (a gate row and `ALL_TOOLS` widening); docs, ledger, handover, the demo bundle if its inputs move | L2/L3 final revs; `mcp-surface`; L1 `S-32` | the battery's trace; boundary; the four legs | the feature is read by an agent, not only by its author |

Each stage is committed green on a clean tree (`D-341`): the four legs when `src/**` moves, the boundary battery on a
block touch. **Any new `src/**` file joins `tests/gesture-session.test.ts`'s sibling list in the same edit.**

## 7. What the broker does not do

- **It does not open `D-14`'s CALL API** (`ctx.modules`). **SUPERSEDED FOR EVENTS AT `D-375`**: module-to-module communication is the event bus, broadcast to both sides; the call stays own-module. A
  constraint is the one declared, host-owned cross-module edge (`D-366`), and `call-foreign`/`subscription-foreign`
  are the gates. The asymmetry is deliberate: constraints cross under `requires`, calls and subscriptions do not.
- **`D-1` is closed by the call, and only for the caller's own tools**; a call cannot write (the main store still
  refuses every verb), cannot cancel a handler on timeout, and cannot reach another module.
- **It does not migrate the foundation's own routes.** `view`/`tabs`/`theme`/`data` keep their members; they may
  subscribe to the broker later, as their own adoption, and none is claimed here.
- **It does not add a module-facing `emit` API** in Stages 0–5. **SUPERSEDED AT `D-375`**: Stage 6 adds `ctx.events` on both halves; this sentence is read as the five stages' scope, not the broker's limit.
  `MainHalfCtx`/`ClientHalfCtx` gain only `call` (`D-367`).
- **It does not retry a store write**, and it does not reorder across turns (a cross-turn barrier is refused).
- **It does not make the paint wait** for any subscription.

## 8. Risks worth stating now

- **A loop is the first failure mode of a subscription-routed broker.** The `path` guard and the "forward once per
  side" rule are the answer; a test must raise an event on both sides and prove it does not come back.
- **Ordering across a queue** is per `(origin, name)`, not global; a reader that needs a global order sorts by `seq`.
- **A timeout is a bound, not a cancellation** on the call route; a handler may still reach a declared service after
  the caller stopped waiting (`settledLate`).
- **`requests` is a deliberate widening of the page's reach**: a tool becomes page-callable only when it is named
  there, never by default; a tool that reaches `ctx.service` is not `retryable` unless its author says so.
- **Cross-process timing** is wall-clock; a duration is an interval, not a proof.
- **The ring can hide a record**; every reader states the bound.
- **The realm is a second process**: `provident-ssr` and the wasm store are untouched (`D-3`, `D-5`); the broker's
  timers are renderer-side, so `AN-52`'s `cfg.listeners` is not on this path.

## 9. Rejected alternatives, and why

| Rejected | Reason |
|---|---|
| a **closed kind set** with a route per kind | the user's rule (`D-368`); routing keys on the subscription name, and a new event costs no protocol edit |
| a **second bridge member** for the broker | the census is a set-equality with three seats; one member carries every direction |
| a **`ChannelRequest`/`ChannelAnswer` union** | a reply is an event with `replyTo`; a union would make the kind the router |
| policy as a **third `onDelivery` argument** | two authorities for one fact (`D-129`) |
| a **`dependsOn` array inside the policy** | one dependency is one fact; each is its own constraint row (`D-366`) |
| a **cross-module constraint without `requires`** | it would let any module inject a step into any other; `requires` and the census make the edge lawful |
| a **cross-module call or subscription** | that is `D-14`; `call-foreign`/`subscription-foreign` are the gates |
| a **synthesized main-half turn** for a transformer | the main half's run is the store's (`D-311`); a step is client-side only |
| **broadcast to every event** | the rule is "iff a subscriber stands there"; a broadcast makes the journal the only bound on cost |
| **retrying store writes or calls by default** | a write's retry cannot know the first landed (`D-311`); a call may reach a service (`D-350`) |
| a **global current span** for logs across `await` | no `AsyncLocalStorage` in the renderer; the span rides the event |
| a **second journal flag** | one debug budget; the ring reads `maxJournalLength` |

## 10. The rulings taken

1. **Policy is the manifest's, dependencies are constraint rows** (`D-366`); a module may constrain a required
   module's handle, including a `transform` that inserts a step and modifies the data the target receives.
2. **The request form is a broker event** (`D-367`): `capabilities.requests`, `ctx.call`, own module, `retryable` only
   when declared, a timeout that is a bound, no write.
3. **The broker is subscription-routed and kind-blind** (`D-368`): it propagates any event with a subscriber on the
   far side, one event shape, a three-arm envelope retired, and the journal is one record filtered by name.

**No ruling is owed before Stage 0.** The open questions this page leaves are implementation cells (the queue depth,
the name table's spelling for control events, the exact projection cap), each taken at its stage with its reading.

## 11. The plan is closed (`D-374`)

- **Stage 0** (`D-369`): the grammar, the three declaration sets and the global cycle gate.
- **Stage 1** (`D-370`): one `BrokerEvent` with open names, the subscription router, the one-shape journal, `C-15`/`ASM-CH-4` re-grained.
- **Stage 2** (`D-371`): `ctx.call`, the tool subscriptions, the `replyTo` answer — **`D-1` closed**.
- **Stage 3** (`D-372`): the policy, `retryable`-gated call retries, `settledLate`, `aborted`.
- **Stage 4** (`D-373`): the global constraint graph, the waves, the transform step, call prerequisites, `D-320` re-grained.
- **Stage 5** (`D-374`): `provident.broker.journal` in the `module` group, the pinned 28-name set, and `S5-1` — a real client call, a constraint-ordered pair, and ONE journal read.

**What the plan leaves outside itself, named and not hidden**: the `L1` step rows `S-27`…`S-32` (`OWED-15`), and the `secure-panels` L1 page's inherited tool figure (its own pass's to re-take at 28). **Nothing in the five stages is deferred.**

## 12. Stage 6 — module events, broadcast to both sides (`D-375`)

- **THE RULING**: module-to-module communication is the event bus; an event is broadcast to all listeners on both sides; the call stays own-module. **`D-14` is answered** for events; `D-368`'s own-namespace rule is superseded for `module:*`; the peer-mirror economy retires (unconditional forward; each side delivers to its local listeners).
- **THE API**: `ctx.events = { emit(name, data?), on(name, fn): off }` on BOTH halves — the main ctx's sixth key and the client ctx's seventh. `emit` is namespaced to the caller; `on` may name any `module:*` event; `provident.*` stays the foundation's.
- **THE STAGES LANDED** (`D-377`): 0 grammar (`BrokerEvent.emitter?`, `ModuleEvents`, the name rules); 1 client events; 2 main events + lifecycle; 3 the router's broadcast (no peer gate, no control mirror, no deferred queue); 4 `EV-1`…`EV-6`, `S6-1`, the re-grained `RT-1`…`RT-6` and the docs. **`D-14` is answered for events; the call stays own-module.**

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[{"path":"strata/records/modularity-channel-broker-plan.md","d":"D-377","why":"Stage 6 landed: the module bus, broadcast to both sides; D-14 answered for events"}]}
```
