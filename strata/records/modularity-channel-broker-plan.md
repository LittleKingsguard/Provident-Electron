# `module-channel` → the event broker — the plan (`D-365`, amended by `D-366` and `D-367`)

**Status:** PLAN, adopted by `D-365`. **Nothing in it is implemented**: this page is the L0 record the stages are
built against, and the four legs it will owe are stated per stage. **Figures are read at the committing head, never
estimated** (`D-26`); no `src/**` byte moves here.

## 1. What is asked, in this tree's vocabulary

The channel is already a delivery engine with two halves: main writes a **turn**, the realm fires **entries** at
listener bodies. What is missing is the part that makes it a *broker*: a listener **registers with a policy**; every
turn, request and log line is **tracked** by id so a driver or an agent can read what happened; and a policy may
**delegate** the delivery — a timeout, retries with an interval, or a barrier that holds `d` until `a`, `b` and `c`
have settled.

**"The event" is the entry, and the request is its answer-bearing form.** A broker event is one `ChannelEntry` in
one `write-turn`; **a call is the same broker's other direction** (`D-367`): the client asks its own main half and the
answer is a value, tracked by the same span and the same policy grammar. **"Delegation" is three things, and the
rulings separate them**: a **policy** (timeout, retries, interval, `once`, `priority`), a **constraint** (one edge:
`after` a handle, or `transform` through a handle), and a **call** (one declared tool, own module, an answer). A
constraint may cross modules when the declarer lists the owner in `requires`; `D-14`'s call API, `ctx.forward` and
bubbling stay closed, and **the call is scoped to the caller's own module**.
## 2. What stands today, and the exact seam each piece widens

| Piece | Today | Site |
|---|---|---|
| message | two kinds, no third (`C-15`) | `src/shared/module-channels.ts` |
| entry | five arms, the main half's answer (`C-2`) | `ChannelEntry` |
| registration | `{module, client}`; the body is `onDelivery(handle, fn)` | `registration` kind, `src/renderer/extensions.ts:184` |
| turn | the writer composes `{turn, entries}` after the settled receipt | `src/main/module-channel/writer.ts` |
| request | `StoreRequest{id, verb, args}` / `StoreAnswer{id, answer}`, no caller, no timing | `module-channels.ts` |
| log | `ctx.log(line, detail)`, no correlation id | `src/main/modules/activation.ts:97` |
| handle | `module:<name>#<client-key>` (`C-3`) | `src/shared/module-contract.ts:272` |
| wire | ONE bridge member, two internal channels | `S-12`, `preload.ts` |
| fan-out | fires each entry synchronously, contained per handle | `src/renderer/module-channel-client.ts:96` |
| debug read | none on the channel; the secure-panels journal is a separate ring | `maxJournalLength` |

**The seam that stays closed**: `C-15`'s one member and `C-2`'s five arms. The broker adds **no top-level bridge
member** (the census stays **12**), **no third message kind**, and **no sixth entry arm**. Its vocabulary is the
journal's, not the wire's.

## 3. The broker's surface — five additions, each with its reason

### 3a. The policy, and where it lives (one authority)

```ts
export interface DeliveryPolicy {
  readonly timeoutMs?: number          // 1..60_000, per attempt; async settlement only
  readonly retries?: number            // 0..5 additional attempts
  readonly retryIntervalMs?: number    // 0..10_000 between attempts
  readonly once?: boolean
  readonly priority?: number           // -10..10; ties after the constraint order
}
```

It rides the **manifest**, on `ModuleListenerDeclaration.policy`, and crosses on the registration frame as
`{handle, policy}[]`. **The call site does not carry policy** (`onDelivery(handle, fn)` keeps its two arguments):
one fact, one authority (`D-129`). **Dependencies are not policy** (`D-366`): they are constraint records of their
own (§3g), because one dependency is one fact, the edge may be owned by another module, and an edge can carry a
transformer.

### 3b. The registration frame widens by one optional member

```ts
| { kind: 'registration'; module: string; client: string
    policies?: readonly { readonly handle: string; readonly policy: DeliveryPolicy }[]
    constraints?: readonly ConstraintDeclaration[]
    requests?: readonly RequestDeclaration[] }
```

An absent `policies`, `constraints` or `requests` means none — an older frame is still lawful. The realm stores them
and refuses nothing at receipt: **admission is main's** (`D-12a`'s rule, kept by shape).

### 3c. The journal: one schema, main-side, sequence-ordered

```ts
export type JournalKind = 'turn' | 'delivery' | 'request' | 'log'
export type DeliveryOutcome = 'delivered' | 'refused' | 'timeout' | 'blocked' | 'skipped' | 'aborted'
export type JournalRecord =
  | { seq; kind: 'turn'; at; turn; entries: number }
  | { seq; kind: 'delivery'; at; turn; span; module; listener; outcome: DeliveryOutcome;
      attempt; durationMs; reason?: 'entry' | 'transform'; transforms?: readonly string[];
      blockedBy?: readonly string[] }
  | { seq; kind: 'request'; at; id; route: 'store' | 'call'; module?: string;
      verb?: ClientStoreVerb; tool?: string; attempt?: number; retryable?: boolean;
      outcome: 'answered' | 'refused' | 'threw' | 'timeout' | 'settledLate';
      durationMs; args?: unknown }
  | { seq; kind: 'log'; at; span?: string; module; line; detail?: unknown }
```

- **`seq` is main's**, monotone across every record; the reader's cursor is a `seq`. `span` is the realm's, one per
  delivery attempt (`s1`, `s2`, …), so a request, its log lines and its delivery paste into one trace.
- **`args` is a bounded portable projection** — the writer's `portable` rule, capped at 2 KB, with `[unportable]`
  markers (`writer.ts:38`). A function, symbol, bigint or cycle never reaches the ring.
- **The ring is bounded** and reads the same `maxJournalLength` budget the secure-panels journal does (§9's
  rejected alternative: a second flag).
- **The five entry arms are not widened**: `timeout`, `blocked`, `skipped` and `aborted` are *client-side* outcomes
  and live only here. An entry still says what the MAIN half answered.

### 3d. One realm→main envelope, three arms — and `D-1`'s request form inside it (`D-367`)

The realm→main direction already carries the client's store act; `D-367` puts **the call** and **the delivery report**
in the SAME envelope, tagged, so one handler and one IPC name serve all three. **The `ChannelMessage` (main→realm)
still has two kinds**; this is the *request envelope*, not a message kind (`C-15`).

```ts
export type ChannelRequest =
  | { kind: 'store'; id; module?: string; verb: ClientStoreVerb; args: readonly unknown[] }
  | { kind: 'call'; id; module?: string; tool: string; args?: unknown; attempt?: number }
  | { kind: 'report'; record: DeliveryRecord }
export type ChannelAnswer =
  | { kind: 'store'; id; answer: unknown }
  | { kind: 'call'; id; answer: CallAnswer }
  | { kind: 'report'; accepted: true }

interface ChannelTransportMain { push(message); onRequest(handler: (r: ChannelRequest) => Promise<ChannelAnswer>): void }
interface ChannelTransportRealm { onMessage(handler); request(request: ChannelRequest): Promise<ChannelAnswer> }
```

**`StoreRequest`/`StoreAnswer` remain the `store` arms' aliases**, so existing readers and batteries name the same
shapes. `DeliveryRecord` is the realm's report — `{turn, span, module, listener, outcome, attempt, durationMs,
reason?, blockedBy?, at}` — and is **not** a `ChannelEntry` (it is the client half's settlement, not the main half's
answer). **No new IPC name is added**: `provident:channel:request` carries all three.
### 3e. The page's read route: `journal`, and `observe` as a poll

```ts
channel: {
  onMessage(handler): () => void
  request(request: ChannelRequest): Promise<ChannelAnswer>
  journal(query?: JournalQuery): Promise<{ records: readonly JournalRecord[]; cursor: number }>
  observe(query: JournalQuery | undefined, handler: (r: JournalRecord) => void,
          opts?: { intervalMs?: number; once?: boolean }): () => void
}
```

`observe` is implemented in the **preload** as a one-in-flight poll of `journal` (default 100 ms), so the wire keeps
two kinds and the message is not widened for a debug stream. **A module cannot reach either method**: the token scan
refuses the bridge spelling and `ClientHalfCtx` carries neither (`D-15`). Observers **never count as listeners**,
never alter an outcome, and their own failure is their own.

### 3f. Request attribution: one proxy per module, not one per realm

Today `createClientStore` is realm-wide, so no request names its caller. The broker binds the module at construction:
`createClientStore({transport, module})`, the router builds `ctx.store` from `storeFor(module)`, and `StoreRequest`
gains `module?: string`. **`StoreAnswer` does not move**: main stamps the timing into the journal.

### 3g. The constraint — one edge per record, and it may be another module's (`D-366`)

```ts
export interface ConstraintDeclaration {
  readonly id: string                  // the row's own id: census, journal, refusal subject
  readonly target: string              // the governed handle; another module's is `module:<owner>#<key>`
  readonly after?: string              // ONE prerequisite handle (a listener's or a call's) — one row
  readonly transform?: string          // ONE transformer handle; its return becomes the target's data
  readonly onMissing?: 'block' | 'fire'
  readonly onFailure?: 'block' | 'fire'
}
```

- **One dependency is one constraint** (`D-366`): `a`, `b`, `c` before `d` is three rows, each with its own id,
  its own outcome switch, and its own withdrawal. `after` and `transform` are exclusive in one row; a `transform`
  row also orders the transformer before the target.
- **A cross-module edge is lawful when the declarer requires the owner.** The target (or `after`/`transform` handle)
  may be another module's **only if** that module is named in the declarer's `requires.modules` (`S-22`'s admission
  gate); otherwise `constraint-unrequired`. **The target's owner is not asked**: the operator's admission is the
  consent, and the census names the edge (below).
- **The census carries every edge.** `module.list`'s row for the DECLARING module shows `{id, target, after?,
  transform?}`; an operator can see that module B has inserted a step into module A's delivery. `A`'s own row does
  not move — the edge is B's, and it withdraws with B.
- **A prerequisite may be a CALL handle** (`module:<owner>.<tool>`, `D-367`): it resolves when that call settled
  `answered`, so one DAG spans both sides of the channel — a listener can wait for the main half's answer. The
  declarer must `requires` the owner here exactly as for a listener's handle, and the census names the edge.
- **The graph is global and checked globally** at activation: a cycle across two modules is `constraint-cycle` (the
  activating module is refused, because no lawful order exists); a handle nobody declares is `constraint-unknown`;
  two transformers on one target with no order between them is `constraint-ambiguous`.
- **A transform is invoked, not delivered.** The target's value starts as its entry's `data`; each transform in
  topological order is called with `{...entry, listener: transformer, data: current, origin: entry.data,
  reason: 'transform'}`, and its return replaces the current value (`undefined` keeps it). The target's body then
  receives the final value in `data` and the main half's original in `origin`. **The host does not synthesize a
  main-half turn for a step** — the main half's run is the store's (`D-311`) — so a transform is client-side only,
  it does not need its own entry this turn, and `once` never consumes a step.
- **A failed transform blocks the target by default** (`onFailure: 'fire'` fires it with the last good value); the
  journal records `blockedBy: [transformer]`. A transform step obeys **its own** policy's timeout/retries, not the
  target's.
- **Cross-module transform is a declared data grant**: module A's entry `data` reaches module B's body. It is lawful
  only through B's `requires` on A and it is visible in the census; it is the narrowest form of module-to-module
  coordination and is **not** `D-14`'s call API.
### 3h. The call — `D-1`'s request form, owned by the broker (`D-367`)

```ts
export interface RequestDeclaration {
  readonly tool: string          // must name a tool the module already declares (`tools ⊇ requests`)
  readonly retryable?: boolean   // false by default
}
export interface CallPolicy { timeoutMs?: number; retries?: number; retryIntervalMs?: number }
export type CallAnswer = { readonly status: 'answered'; readonly value: unknown } | Refusal
// ClientHalfCtx gains ONE member — the sixth key:
//   call(tool: string, args?: unknown, policy?: CallPolicy): Promise<CallAnswer>
```

- **The declaration is the allow-list** (`C-17`'s pattern, `D-350`): only a name in the caller's own `requests` is
  callable. An undeclared name is `call-undeclared`; a name outside the caller's own module is `call-foreign`, so
  **`D-14` stays closed**; the route is the tool's existing published name `module:<caller>.<tool>` — no second
  identity, no URL, no channel name.
- **The host executes it through the executor's ONE door** (`src/main/modules/index.ts:331` `invoke`), which answers
  the handler's value verbatim and returns refusals as VALUES (`tool-unknown`, `handler-threw`); **the broker adds no
  second invocation path**.
- **Retries are the caller's, and only when the endpoint is declared `retryable`**: an undeclared retry is refused with
  `call-not-retryable`, because a handler may have reached `ctx.service` (`D-350`) and a retry is not always the same
  act. **A timeout is the caller's bound, never a cancellation**: the handler is synchronous and main cannot preempt
  it, so a timed-out call is journaled `timeout` and, if it settles later, a `settledLate` record says so.
- **A call is not a write turn.** The main ctx's store refuses every verb (`D-311`), so a call can read, compute, log
  and reach a declared service — it cannot move a record. A module that needs a write asks for a capability, not for
  the door.
- **The answer is a value, not a throw**: `{status:'answered', value}` or the `Refusal` arm; a non-portable value is
  `not-transport-safe` (`C-2`'s rule, reused).

## 4. Semantics, arm by arm

### 4a. Registration and its inverse
A declaration's handle is its identity (`C-3`), so a policy and a body always meet at one key. Deactivate removes the
module's bodies, its policies, its timers and its pending retries; a delivery in flight is `aborted`, a dependent not
yet fired is `skipped` with `blockedBy: ['module-withdrew']`. A `once` subscription is removed after its first
**settled** delivery; a `once` that was blocked never fired and is not consumed.

### 4b. Turn and delivery records
The writer journals a `turn` record after the settled receipt, before the push. The realm reports one `delivery`
record per entry it fires (and one per retry attempt), including the outcome it alone knows. Ordering is the realm's
firing order; the reader sorts by `seq`, which main assigns on ingest, so two realms cannot interleave.

### 4c. Requests — the store route and the call route (`D-367`)
A `request` record carries `route`, the caller, the duration, the outcome, and whichever of `verb`/`tool` applies.
- **The store route is neither retried nor timed out**: a write's retry cannot know whether the first landed, and the
  store's turn owns that fact (`D-311`). A read that the caller wants bounded is the caller's own promise race,
  journaled as it settles.
- **The call route may be retried only on a declared `retryable` endpoint**, and only a call's retries produce more
  than one `request` record (each with its `attempt`); a timeout records `timeout`, and a later settlement records
  `settledLate` rather than rewriting the first record. **A call is answered by the executor's one door, and the
  broker journals the door's own value** — never a copy.
### 4d. Logs
`ctx.log` keeps its signature. Main's ctx journal a `log` record with the current span **while a main-half body runs**
(the writer sets it around the body; synchronous, so exact). A client half's log is reported by the realm with the
module and — when the line is written synchronously inside the body — the delivery's span. **After an `await` there is
no ambient span** (no `AsyncLocalStorage` in the renderer), so a client that wants correlation reads `event.span` and
passes it in `detail.span`; that is stated, not papered over.

### 4e. Timeouts, retries, interval
A policy with `timeoutMs` or `retries` makes the body's settlement **asynchronous**; all other deliveries stay
synchronous and unchanged.
- attempts = `1 + retries`; each attempt is timed independently; `retryIntervalMs` delays the next attempt;
- a synchronous throw is an attempt failure and is retried; a returned value settles on the first attempt;
- `timeoutMs` bounds the **await**, never the synchronous body — JS cannot preempt a running frame, and a plan that
  claimed otherwise would be lying;
- the final failure is a `refused` delivery with the last message in the journal; containment is unchanged, so a
  timed-out body stops neither the batch nor the paint;
- **the app never awaits a delivery**: the fan-out schedules, it does not block the receipt.

### 4f. Constraints: barriers, transforms, and the cross-module edge (`D-366`)
Turn-scoped and settled-based:
- `d`'s prerequisites are the union of its `after` edges, the transformers that target it, and **any call handle it
  names**; a listener prerequisite **resolves** when its own delivery this turn settled `delivered`, a **call
  prerequisite** when that call settled `answered` (both carry a span, so the trace is one); one with no event this
  turn is *missing*, and one that settled `refused`/`timeout`/`threw` is *failed* — two different facts, two switches
  (`onMissing`, `onFailure`), both defaulting to `block`;
- blocked `d` is journaled `blocked` with `blockedBy` naming the missing/failed handles and **does not fire**;
  `blocked` is not an entry arm and never reaches the wire;
- **order**: the broker fires in a stable topological order over the turn's edges (ties by `priority`, then message
  order), so a dependent that precedes its prerequisite in the message is still fired after it, and a cross-module
  edge is ordered exactly as an own one. **Containment stays per module**: a module's throw stops neither the batch
  nor the paint, and the edge being another module's changes nothing about that;
- **cycles are refused at admission** (global check, §3g) with `constraint-cycle`; an unknown handle is
  `constraint-unknown`; an ambiguous pair of transformers is `constraint-ambiguous`; a cross-module edge without
  `requires` is `constraint-unrequired`; a malformed policy or constraint is **dropped** with the listener kept
  (`D-12a`'s rule).

**This is the sentence `D-320` must be re-grained to**: *"each entry is fired in the message's order"* becomes
*"each entry is fired in the broker's order, which is the message's order unless a declared constraint states
otherwise"* — one clause, named at Stage 3, and `M-11`/`M-13` do not move unless they assert the order sentence.

### 4g. Observers
`observe` reads the journal; it does not receive a synthesized event and cannot affect a turn. `once` stops after the
first matching record; `backlog` is `since: 0`; an observer that throws is caught by the preload's poller and does not
stop the poll (the next record still arrives).

## 5. The wire, counted

| Item | Before | After |
|---|---|---|
| bridge top-level members | 12 | **12** |
| `channel` methods | 2 | **4** (`journal`, `observe` added) |
| internal IPC names on `channel` | 2 | **3** (`provident:channel:report` added; `journal` is an invoke) |
| `ChannelMessage` kinds | 2 | **2** |
| `ChannelEntry` arms | 5 | **5** |
| `ChannelTransport` methods | 2 + 2 | **2 + 2** (the envelope's three arms, one handler) |
| realm→main envelope | `StoreRequest` | **`ChannelRequest`, three arms** (`store`, `call`, `report`); `StoreRequest` kept as the `store` alias |
| `ClientHalfCtx` keys | 5 | **6** (`+ call`) |
| registration frame | `{module, client}` | `+ policies?, constraints?, requests?` |
| `ModuleCapabilities` | **7** members | **9** (`+ constraints?`, `+ requests?`) |
| new `src/**` files at full landing | — | **3** (`shared/module-broker.ts`, `renderer/module-broker.ts`, `main/module-channel/journal.ts`) |
| source count (`/^src\/.*\.ts$/`) | 84 | **87** (Stage 0: 85) |

## 6. The stages

| Stage | What lands | Rows/pages it owes | The battery | Exit |
|---|---|---|---|---|
| **0 — the grammar and the frame** | `DeliveryPolicy`, `ConstraintDeclaration` and `RequestDeclaration` with their bounds; `ModuleListenerDeclaration.policy`; `capabilities.constraints`/`requests`; parse/validate in `mcp-server.ts` (`D-12a`'s rule); the `requires` and global-cycle checks; the registration frame's three new members; the realm stores them and does nothing with them | `docs/L2/module-channel` rev 6; `docs/L3/module-channel/{design,signatures}` rev 7/2; `module-system`'s L2 listener row; **L1 owes `S-27`…`S-31`** (`OWED-15`) | policy/constraint/request parse, bounds and cycle; frame round-trip; a no-op policy changes nothing (the whole existing suite is the witness) | no behaviour moves; `npm test` unchanged |
| **1 — the journal, attribution, and the call** | `module-broker.ts` (record union, ring, redaction); the three-arm envelope; per-module proxy; turn/delivery/request/log records; `channel.journal`; **`ctx.call`** through the executor's one door, with `call-undeclared`/`call-foreign`/`call-not-retryable` | L2 §10–§12; L3 §11–§13; `app-shell`'s member methods; `module-system`'s ctx row (**six keys**) | records' ids and order; ring retention; redaction; attribution; **a client half asks its own main half and reads the answer**; a foreign call is refused | **`D-1` is closed for the replica's client→main reads**, and a driver can answer *what happened this turn* |
| **2 — timeout, retries, interval** | the realm broker's async settlement; attempt records; `retryable`-gated call retries; `settledLate`; abort on deactivate; injectable `now`/`wait` | L3 §14; `S-29` | fake-clock arms; sync-throw retried; a non-retryable call refused; a timeout does not preempt sync and a late settlement says so | no timing row flakes |
| **3 — constraints** | the global graph: barriers and transforms; `after`/`transform`; `onMissing`/`onFailure`; `blocked`/`skipped`; cross-module edges under `requires`; the census rows; the `D-320` re-grain | L2 §4; L3 §7; L1 `S-30`; `D-320` amended by a new row | a,b,c→d; missing; failed; B inserts e into A's chain and transforms d's data; an unrequired edge refused; a global cycle refused; order | the constraint graph is real and visible, not a convention |
| **4 — adoption and the agent's read** | the replica's client→main read in the e2e battery; the e2e driver's `observe` use; `provident.broker.journal` in the `module` group (a gate row and `ALL_TOOLS` widening); docs, ledger, handover, the demo bundle if its inputs move | L2/L3 final revs; `mcp-surface`; L1 `S-31` | the battery's request/log trace; boundary; the four legs | the feature is read by an agent, not only by its author |

**Each stage is committed green on a clean tree** (`D-341`): the four legs when `src/**` moves, the boundary battery
when a block is touched. **Any new `src/**` file joins `tests/gesture-session.test.ts`'s sibling list** in the same
edit, or the suite reds by design.

## 7. What the broker does not do

- **`D-1` is closed by the broker (`D-367`), and that is the headline.** A client half asks its own main half through
  `ctx.call`, declared in `requests`, answered by the executor's one door. It does **not** reach another module
  (`call-foreign`), it does **not** write (the main store still refuses every verb), and it does **not** cancel a
  handler on timeout. `D-2` and `D-3` are untouched.
- **It does not open `D-14`'s call API.** There is no `ctx.modules`, no `ctx.forward`, no bubbling, no module
  subscribing to another's events. **The constraint graph is the one declared, host-owned coordination route**
  (`D-366`): the edge names a handle, the host owns it, the declarer must `requires` the owner, and the census shows
  it — narrower than a call API, and it is the user's ruling, not a side effect.
- **It does not retry writes or delete its record of a failure.** A retried write would be a second turn the caller
  cannot tell apart.
- **It does not preempt a synchronous body**, and it does not pretend a timeout is a cancellation of a main-side
  write.
- **It does not make the paint wait** for any policy.

## 8. Risks worth stating now

- **The realm is a second process** in the Electron app: timing in the journal is cross-process wall-clock, so a
  duration is an interval, not a proof. The driver reads intervals, never equality.
- **`provident-ssr` and the wasm store are untouched** (`D-3`, `D-5`); the broker's timers are renderer-side, so
  `AN-52`'s `cfg.listeners` question is not on this path.
- **A constraint is per turn.** A stream-wide barrier ("d waits for the next *n* turns of a") is a different
  feature and is refused here, because it would make a turn's delivery depend on a future turn. **A cross-module
  transform is a data grant**: A's entry data reaches B's code, and only the census and the operator's admission
  make that visible, so the census row is part of the security posture, not a report.
- **A timeout is not a cancellation** on the call route: the handler may still reach a declared service after the
  caller stopped waiting, which is why `settledLate` is a record and why `retryable` is a declaration.
- **`requests` is a deliberate widening of the page's reach**: a tool becomes page-callable only when it is named
  there, never by default, and the census shows it. A tool that reaches `ctx.service` is not `retryable` unless its
  author says so.
- **The ring can hide a record** (bounded by design). Every reader states the bound; a test that needs a record sets
  the budget.

## 9. Rejected alternatives, and why

| Rejected | Reason |
|---|---|
| a **second bridge member** for the broker | the census is a set-equality with three seats; `S-12`'s one member already carries both directions |
| policy as a **third `onDelivery` argument** that may tighten | two authorities for one fact (`D-129`); the manifest is the one ceiling |
| a **third `ChannelMessage` kind** for the journal push | a debug stream does not need push; polling keeps `C-15`'s one member and `ASM-CH-4` |
| a **cross-module constraint without `requires`** | it would let any module inject a step into any other; the `requires` gate and the census are what make the edge lawful (`D-366`) |
| a **`dependsOn` array inside `DeliveryPolicy`** | one dependency is one fact; each is its own constraint row, so an edge can be owned, named, switched and withdrawn on its own (`D-366`) |
| a **synthesized main-half turn for a transformer** | the main half's run is the store's (`D-311`); a transform step is client-side only |
| a **second IPC route** for calls | one envelope, one handler, one direction; `provident:channel:request` already crosses (`D-367`) |
| a **`reach` flag on `tools`** instead of a `requests` list | a tool's agent reach must not silently become the page's reach; the explicit list is the allow-list (`C-17`'s pattern) |
| **retrying calls by default** | a handler may reach a service; retry is a declaration (`retryable`), not a guess |
| a **second invocation door** beside `modules/index.ts`'s `invoke` | the executor's door already answers by value and refuses by name; the broker routes to it |
| a **cross-module call** | that is `D-14`; `call-foreign` is the gate |
| **async delivery for every entry** | the paint and the ordering would become nondeterministic for every module to serve a few |
| **retrying `write`/`delete`** | the second attempt cannot know the first landed (`D-311`'s turn) |
| a **global current span** for client logs across `await` | no `AsyncLocalStorage` in the renderer; the span rides the event instead |
| a **second journal flag** | one debug budget is enough; the ring reads `maxJournalLength` |

## 10. The rulings taken (`D-366`), and what each changed

1. **Policy authority — manifest, except dependencies.** `DeliveryPolicy` keeps timeout/retries/interval/`once`/
   `priority`; the call site carries none. **Dependencies are separate constraint records** (`capabilities.constraints`),
   one dependency per row, so each edge has its own id, its own switches and its own withdrawal.
2. **`dependsOn` scope — cross-module is lawful, under `requires`.** A module may place a constraint on a handle
   owned by another module **it lists as required** (`requires.modules`), including a `transform` that inserts a step
   into that chain and modifies the data the target receives. `D-14`'s unrestricted call API stays closed; the
   constraint graph is the declared, host-owned route, and the census names every edge.

3. **The request form is a broker event (`D-367`).** `D-1`'s client→main route is `ctx.call` over the broker's
   realm→main envelope: declared in `capabilities.requests`, scoped to the caller's own module, answered by the
   executor's one door, retryable only when declared, bounded by a timeout that is a bound and not a cancellation,
   and unable to write. **The broker now propagates across both sides of the channel**: deliveries main→realm,
   calls realm→main, one journal and one span.

Everything else in §3/§4 is a technical cell this plan decides, and `D-365`/`D-366` record it as such.

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[{"path":"strata/records/modularity-channel-broker-plan.md","d":"D-367","why":"D-367 folds the client-main request form into the broker: capabilities.requests, ctx.call, the three-arm envelope and the both-sides journal - policy grammar, journal, request attribution, timeouts/retries, barriers, the five stages, and the two rulings owed"}]}
```
