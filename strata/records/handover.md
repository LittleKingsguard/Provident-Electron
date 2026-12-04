# handover — 2026-12-03 (rev 149): under its 60-line ceiling; **the deferral review (`D-429`) re-read the register against HEAD — six live items, the stale claims corrected, and the A–F rulings plus the `AN-52` answer all closed**

Read `strata/brief.md` first, then `strata/decisions.md` from **`D-304`** onward. **The unit's worklist is `strata/records/modularity-cleanup.md`** (`D-319`): re-grains, anomalies, process rules, environment limits and the sweep order.

## Where the branch stands

**`main`'s tip carries this page**; the tree is clean. The remote's last known tip is **`a58a7ab`** and **nothing is pushed**
(`D-6`'s pointer clause; the freeze is lifted). **How far behind is a READING** — `git rev-list --count a58a7ab..HEAD` — because a
count written here is stale on the commit that writes it (rev 3 said `48`; the next session read `50`). Pins stand (**`provident-storeroom ^2.2.1`, lock 2.2.1; `@auspicion/provident-storeroom-js-wasm ^2.2.1`, lock 2.2.1**; `provident-ssr ^0.6.2`), coupled at `2.2.0`; the demo bundle is regenerated (`D-118`).

## The readings (clean tree, at the commit that writes this page)

`typecheck` **0** · `typecheck:tests` **0** · `build` **0** · **`npm test` GREEN (DEFAULT PARALLEL) — 3,350 passed / 2 skipped of 3,352 over 214 files** (the parallel run is the default since `AN-54`'s project split; the live-boot files still share the one lock at load ~8, each green standalone), all `tests/e2e/` batteries inside it.
The unit's own: boundary **10/10**, `M-26`'s four arms, `M-26-SEED`'s five, `MF-1`…`MF-5`, `RW-M1`…`RW-M7`, `MC-1`…`MC-13`, `M-11`/`M-13`/`M-2b` on ONE boot, and `AL-1`…`AL-12`.

## What has landed
- **THE UNBLOCK BATCH'S FIXES** (`D-440`/`D-441`, `D-443`/`D-444`): the ready handshake re-sends the full frame and the tab door gains `focus(key)`; the installed census now carries `storage`/`families`/`styles`/`settings`/`dialogues`/`zones`; the per-POST HTTP server publishes the module tools. `UR-05` was a guide correction (`D-442`).
- **THE P0 UNBLOCK PAIR** (`D-440`/`D-441`): the `IPC_READY` handshake re-sends the full registration frame (a marked partial frame merges), so an action's `ctx.call` keeps its requests; `TabsDoor.focus(key)` find-or-opens and activates the module's own tab, while `open` stays background. `MC-14`/`TB-6` drive them.
- **THE PRODUCTION FOUNDATION BUILD** (`D-439`): `npm run build:foundation` ships `dist/modules` with the operator's `menus` and the app's own modules and **no `demo`**; `scripts/build-foundation.mjs` reads the set back and fails by name otherwise; the sample source stays and the normal build still ships it. `FB-1`/`FB-2` pin the scripts and the source.

- **`U1` the executor and both halves**: manifest, `entry` at activation, admission by value, the resolver, the ONE `invoke`
  door, the published tools, the client source as `C-15`'s frame. `M-1`…`M-5`, `MS-9`, `I-9`, `M-30`.
- **`U3` the channel**: the store facade and binding, the ELEVENTH bridge member. `MC-1`…`MC-13`, `CH-1`…`CH-6`. **THE BROKER PLAN CLOSED** (`D-365`…`D-374`, `CH-109`…`CH-118`): one `BrokerEvent` with open names and the subscription router; the one-shape journal and `provident.broker.journal`; `ctx.call` (closes `D-1`); the policy (`settledLate`/`aborted`); the global constraint graph and the `D-320` order re-grain; and `S5-1` reads a real call and a constraint-ordered pair at the app's surface. **`D-375` OPENS STAGE 6**: module-to-module is the event bus — `ctx.events.emit`/`on` on both halves, broadcast to all listeners on both sides; the CALL stays own-module. **THE FR-07 PLAN IS ADOPTED** (`D-378`, `CH-122`) **and AMENDED** (`D-379`, `CH-123`): **the pane template owns the chrome** — resize strip, drag grip, collapse, status and focus are always present; a module controls only its title, inner contents and whether to create a pane; **no `resizable`/`focusable` opt-out**. Stage A (composed placement) is unchanged in shape, **but Stage A's attempt found `D-380`: a post-boot pane declaration has no second instant** — the boot-composed `paneDeclarations`/`declaredPaneIds` leave the pane without a census or record, and `panes-must-stand` refuses it. **Stage A0** (the live recomposition) is next; the test route is the MCP `get_rendered_html` (not a page handle), and the cost is the app-layout six-group seed or a new file. **THE DEBTS ARE CLOSED** (`D-376`, `CH-120`): `OWED-15` paid (`S-27`…`S-32`), the journal follows `maxJournalLength`, `constraint-ambiguous` refused, `RT`/`OB` written, the secure-panels figure 28. **STAGE 6 LANDED** (`D-377`, `CH-121`): `ctx.events` on both halves, **broadcast to all listeners on both sides**, the emitter namespaced, `provident.*` reserved, the journal names the emitter, and `syncModules`/`withdraw` remove a module's handlers; **`D-14` is answered for events, the call stays own-module**; `EV-1`…`EV-6` and `S6-1`.
- **`U4`/`U5` the pre-build, compile and composition** (`D-317`): contributions merge before `translateLegacy`; `applyCommand`
  honours `getCompileMode()`; the runtime stores its document, gains `contribute`, and `startModuleShape` installs each
  `ActionRecord.fn` by NAME through one `state-slice` on `handlers` (per module, `AN-7`), re-driving the paints. `M-14`/`M-15`, `RW-M1`…`RW-M6`.
- **`S-23`'s inverse** (`D-318`): a CHANGED source replaces (the same text stays the no-op), `registerModule` answers
  `{registered, withdrawn}`, and **`Runtime.withdraw(ids)`** takes the authored nodes back before the new contribution composes. `13b`, `RW-M7`.
- **The e2e battery** `tests/e2e/module-channel/channel-live.test.ts`, ONE boot, harness extracted (`AN-20`): `M-11` (one turn,
  five entries, five arms), `M-13` (the PREFIX read; containment per firing; no entry hears nothing), `M-2b` (the client half
  crosses and evaluates; one registration counts one; the census entry names no source).
- **`U2`'s L4 — FOUR STEPS LANDED** (`CH-31`…`CH-35`): `S-6`'s registry and its unit battery; `S-9`'s group domain as an optional thunk with the PATCH its
  one gate (`AN-30` swept); `S-8`'s `GroupRule` and the gate moved after the registry (`M-8`, and the bare/published name defect its first arm found);
  `S-7`'s composed pane/zone domains at two instants (`AN-31` swept); **`S-10` LANDED** (`CH-36`: the roster as the registry's projection, `PLACEHOLDER_IDS`, the constructor delta, `M-10`'s three arms, and the renderer's ONE census read over the loaded rows).
- **STAGE 0 OF THE RENDER-STORE MIGRATION LANDED** (`D-355`, `D-357`, `CH-101`): the five `provident.data.*` tools widen with `host` (`'profile'` default, `'realm'` the renderer's store); the realm arm is a second `createDataSurface` over `createRealmStore`'s store behind one bounded main→renderer pair, **store-only and read-only** (`write`/`delete` answer `read-only` before crossing), with `no-store-host` and `realm-timeout` as values; the realm image round-trips through the profile's reserved `['realm']` record. `src/shared/commit-log.ts` is the ONE log reader (the seam re-exports it); `src/main/data/realm-port.ts` is the eighth file. No record moved — **Stage 1 (`zones`+`theme`+`drag`) is next**, then `panes`, `tabs`, the retirement. **`C-17` — THE DECLARED SERVICE CAPABILITY** (`D-350`, `CH-91`): a module names the external services it reaches and the host resolves, bounds and aborts them — `capabilities.services[]`, the main ctx's fifth key `service(name)`, `admitServices`, and `SV-1`…`SV-8`; **the capability lands once, so a production app is configured to connect by a module change** — documented for implementers in `docs/guides/modules.md` and the README's Modules section (`CH-93`), with the seventh gate group and the client route deferred by name.
- **The corpus caught up**: `docs/L1/modularity.md` rev 22, the `app-shell` pages' ELEVENTH member, the map's `D-321` `planned` member with `MF-1`…`MF-5` stat-ing both arms; `D-319`–`D-321` are the pass's decisions.

## What is open, named not hidden

**NO POLICY ITEM IS OPEN.** The rulings of `D-430`–`D-433` close the register; what remains is authorized work, not a question:

- **The rendered register** is LANDED read-only (`D-437`): the debug pane lists `data.list`'s paths and reads one address with `data.read`; no write and no second undo; the agent's parity is already `data.read/list/journal/rollback`, so the pane minted no MCP tool. `RG-1`–`RG-3` drive the nodes, the list and the read-only bodies.
- **The keyboard** is LANDED (`D-436`): the four non-destructive view acts return (`Ctrl+0`, `Ctrl+=`, `Ctrl+-`, `F11`), `capabilities.keys[]` binds a module's OWN declared tool, and the agent reaches the action through `module:<name>.<tool>` or `provident.window` — never a key. Admission drops-and-names duplicates, bare printable keys, reserved chords and undeclared tools; the `key` bridge member is the twelfth; `K-1`–`K-4` drive the grammar and the set.
- **The pane-zone check** is LANDED (`D-434`, correcting `D-433`'s site): `declarationsOf(carrier, zones)` and the renderer's `paneDeclarationsOf` use the composed set (the four plus the loaded carriers' zones); a pane outside it is DROPPED AND NAMED `pane-zone-undeclared`, and a later carrier's zone seats it at the next composition — no re-install. `M-17(v)` drives it.
- **The parity gap** is CLOSED (`D-435`): `provident.window` performs `resetzoom`/`zoomin`/`zoomout`/`togglefullscreen` through the menus switch; the settings/security overlay remains the ONE sanctioned exception; native content roles and the shell chrome are outside the rule; the refused menu roles are not features.
- **No upstream ask stands**: `AN-1` and `AN-2` are recorded upstream/host-owned facts; `AN-49` and `AN-52` are answered, and the host integrates `2.2.1`.

## Three habits, and the next acts in order

1. **Touch a boundary block ⇒ run the boundary battery before committing** (`tests/e2e/boundary-grain/declarations.test.ts`,
   `tests/integration/store-view-record/boundary.test.ts`); one live block per page. 2. **Every live boot holds the host-wide lock, and rows that assert facts about ONE process share ONE session** (`D-325`; `tests/e2e/harness/session.ts`); **for a CODE change the four legs are green only on a CLEAN
tree**: typecheck/typecheck:tests/build/filter → commit → `npm test` → report; **a pure-documentation change runs the boundary battery on a block touch and NOT the suite** (`D-341`). 3. **Measure a row's stimulus first**: `M-11`…`M-2b`
each found a defect (`AN-21`, `AN-23`, `AN-26`) review had not seen.

**Next, in order:** **THE DOWNSTREAM'S UNBLOCK BATCH IS TRIAGED**: the P0 pair and the two bugs are landed; **the remaining policy items await the user** — `UR-03a/3c` (an app namespace and a conforming name), `UR-04` (native menu commands), `UR-06` (the `app.modules.json` descriptor and its `disable`/`update` semantics), `UR-08` (two-sided cross-module grants), and `UR-09`'s shape/constraints/placeholder **except** the agent-write arm, which conflicts with `D-422`'s refusal.
The seven sub-units are closed; `FR-1`, `AN-1`, `AN-2` and `AN-49` are answered, every AN this unit named is closed, written off or upstream-owned, and the map carries **no `planned` path**.

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[{"path":"strata/records/handover.md","d":"D-443","why":"rev 156: the bugs landed; the UR policy set remains"}]}
```
