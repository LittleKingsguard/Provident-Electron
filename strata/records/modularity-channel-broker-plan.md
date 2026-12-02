# `module-channel` → the event broker — the plan (`D-365`, amended by `D-366`)

**Status:** PLAN, adopted by `D-365`. **Nothing in it is implemented**: this page is the L0 record the stages are
built against, and the four legs it will owe are stated per stage. **Figures are read at the committing head, never
estimated** (`D-26`); no `src/**` byte moves here.

## 1. What is asked, in this tree's vocabulary

The channel is already a delivery engine with two halves: main writes a **turn**, the realm fires **entries** at
listener bodies. What is missing is the part that makes it a *broker*: a listener **registers with a policy**; every
turn, request and log line is **tracked** by id so a driver or an agent can read what happened; and a policy may
**delegate** the delivery — a timeout, retries with an interval, or a barrier that holds `d` until `a`, `b` and `c`
have settled.

**"The event" is the entry.** The broker invents no second stream: a broker event is one `ChannelEntry` in one
`write-turn`, and a registration is one body under one handle. **"Delegation" is two things, and `D-366` separates
them**: a **policy** (timeout, retries, interval, `once`, `priority`) and a **constraint** (one edge: `after` a handle,
or `transform` through a handle). A constraint may cross modules when the declarer lists the owner in `requires` — the
one declared coordination route `D-366` opens — but `D-14`'s call API, `ctx.forward` and bubbling stay closed.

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
    constraints?: readonly ConstraintDeclaration[] }
```

An absent `policies` or `constraints` means none — an older frame is still lawful. The realm stores both and refuses
nothing at receipt: **admission is main's** (`D-12a`'s rule, kept by shape).

### 3c. The journal: one schema, main-side, sequence-ordered

```ts
export type JournalKind = 'turn' | 'delivery' | 'request' | 'log'
export type DeliveryOutcome = 'delivered' | 'refused' | 'timeout' | 'blocked' | 'skipped' | 'aborted'
export type JournalRecord =
  | { seq; kind: 'turn'; at; turn; entries: number }
  | { seq; kind: 'delivery'; at; turn; span; module; listener; outcome: DeliveryOutcome;
      attempt; durationMs; reason?: 'entry' | 'transform'; transforms?: readonly string[];
      blockedBy?: readonly string[] }
  | { seq; kind: 'request'; at; id; module?: string; verb; outcome: 'answered' | 'refused' | 'threw';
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

### 3d. The realm reports what main cannot see — one new transport method, no new kind

The realm owns the client body's outcome (delivered, threw, timed out, blocked, skipped) and the client log lines.
The transport port widens by one method at each end:

```ts
interface ChannelTransportMain { push(message); onRequest(handler); onReport(handler: (r: DeliveryRecord) => void): void }
interface ChannelTransportRealm { onMessage(handler); request(request); report(record: DeliveryRecord): void }
```

`DeliveryRecord` is the realm's report — `{turn, span, module, listener, outcome, attempt, durationMs, blockedBy?, at}`
— and is **not** a `ChannelEntry` (it is the client half's settlement, not the main half's answer). One new IPC
name, `provident:channel:report`, inside the SAME `channel` member.

### 3e. The page's read route: `journal`, and `observe` as a poll

```ts
channel: {
  onMessage(handler): () => void
  request(request: StoreRequest): Promise<StoreAnswer>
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
  readonly after?: string              // ONE prerequisite handle — one dependency, one row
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

### 4c. Requests
`request` records carry the caller module, the verb, the duration and the outcome (`answered`, `refused`, `threw`).
**No request is retried and none is timed out by the broker**: a write's retry cannot know whether the first landed,
and the store's turn owns that fact (`D-311`). A read that the caller wants bounded is the caller's own promise race,
journaled as it settles.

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
- `d`'s prerequisites are the union of its `after` edges and the transformers that target it; a prerequisite
  **resolves** when its own delivery this turn settled `delivered`; one with no entry this turn is *missing*, and one
  that settled `refused`/`timeout` is *failed* — two different facts, two switches (`onMissing`, `onFailure`), both
  defaulting to `block`;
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
| `ChannelTransport` methods | 2 + 2 | **3 + 3** (`onReport`/`report`) |
| `StoreRequest` | `{id, verb, args}` | `+ module?` |
| registration frame | `{module, client}` | `+ policies?, constraints?` |
| `ModuleCapabilities` | 8 members | **9** (`+ constraints?`) |
| new `src/**` files at full landing | — | **3** (`shared/module-broker.ts`, `renderer/module-broker.ts`, `main/module-channel/journal.ts`) |
| source count (`/^src\/.*\.ts$/`) | 84 | **87** (Stage 0: 85) |

## 6. The stages

| Stage | What lands | Rows/pages it owes | The battery | Exit |
|---|---|---|---|---|
| **0 — the grammar and the frame** | `DeliveryPolicy` and `ConstraintDeclaration` with their bounds; `ModuleListenerDeclaration.policy`; `capabilities.constraints`; parse/validate in `mcp-server.ts` (`D-12a`'s rule); the `requires` and global-cycle checks; the registration frame's `policies`/`constraints`; the realm stores them and does nothing with them | `docs/L2/module-channel` rev 6; `docs/L3/module-channel/{design,signatures}` rev 7/2; `module-system`'s L2 listener row; **L1 owes `S-27`…`S-31`** (`OWED-15`) | policy parse/bounds/cycle; frame round-trip; a no-op policy changes nothing (the whole existing suite is the witness) | no behaviour moves; `npm test` unchanged |
| **1 — the journal and attribution** | `module-broker.ts` (record union, ring, redaction); `report`/`onReport`; `StoreRequest.module`; per-module proxy; turn/delivery/request/log records; `channel.journal` | L2 §10–§12; L3 §11–§13; `app-shell`'s member methods | records' ids and order; ring retention; redaction; attribution; the driver reads one turn + one request | a driver can answer *what happened this turn* |
| **2 — timeout, retries, interval** | the realm broker's async settlement; attempt records; abort on deactivate; injectable `now`/`wait` | L3 §14; `S-29` | fake-clock arms; sync-throw retried; timeout does not preempt sync; a failed body is contained | no timing row flakes |
| **3 — constraints** | the global graph: barriers and transforms; `after`/`transform`; `onMissing`/`onFailure`; `blocked`/`skipped`; cross-module edges under `requires`; the census rows; the `D-320` re-grain | L2 §4; L3 §7; L1 `S-30`; `D-320` amended by a new row | a,b,c→d; missing; failed; B inserts e into A's chain and transforms d's data; an unrequired edge refused; a global cycle refused; order | the constraint graph is real and visible, not a convention |
| **4 — adoption and the agent's read** | the e2e driver's `observe` use; `provident.broker.journal` in the `module` group (a gate row and `ALL_TOOLS` widening); docs, ledger, handover, the demo bundle if its inputs move | L2/L3 final revs; `mcp-surface`; L1 `S-31` | the battery's request/log trace; boundary; the four legs | the feature is read by an agent, not only by its author |

**Each stage is committed green on a clean tree** (`D-341`): the four legs when `src/**` moves, the boundary battery
when a block is touched. **Any new `src/**` file joins `tests/gesture-session.test.ts`'s sibling list** in the same
edit, or the suite reds by design.

## 7. What the broker does not do

- **It does not open `D-1`.** A client half still cannot ask its own main half: the journal tracks the channel's own
  store requests, not a module request door. `D-2` and `D-3` are untouched.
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

Everything else in §3/§4 is a technical cell this plan decides, and `D-365`/`D-366` record it as such.

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[{"path":"strata/records/modularity-channel-broker-plan.md","d":"D-366","why":"D-366 rules policy-vs-constraint and opens cross-module constraints under requires; the plan is amended - policy grammar, journal, request attribution, timeouts/retries, barriers, the five stages, and the two rulings owed"}]}
```
