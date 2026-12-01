# handover — 2026-12-01 (rev 81): under its 60-line ceiling; **`2.1.2` answers `AN-1` and both upstream asks are closed — no item in this tree is open as work**

Read `strata/brief.md` first, then `strata/decisions.md` from **`D-304`** onward. **The unit's worklist is `strata/records/modularity-cleanup.md`** (`D-319`): re-grains, anomalies, process rules, environment limits and the sweep order.

## Where the branch stands

**`main`'s tip carries this page**; the tree is clean. The remote's last known tip is **`a58a7ab`** and **nothing is pushed**
(`D-6`'s pointer clause; the freeze is lifted). **How far behind is a READING** — `git rev-list --count a58a7ab..HEAD` — because a
count written here is stale on the commit that writes it (rev 3 said `48`; the next session read `50`). Pins stand (**`provident-storeroom ^2.2.0`, lock 2.2.0; `@auspicion/provident-storeroom-js-wasm ^2.2.0`, lock 2.2.0**; `provident-ssr ^0.6.2`), coupled at `2.2.0`; the demo bundle is regenerated (`D-118`).

## The readings (clean tree; the commits after this page touch this page and the corpus only)

`typecheck` **0** · `typecheck:tests` **0** · `build` **0** · **`npm test` GREEN — 3,213 passed / 2 skipped of 3,215 over 194 files**, all `tests/e2e/` batteries inside it.
The unit's own: boundary **10/10**, `M-26`'s four arms, `M-26-SEED`'s five, `MF-1`…`MF-5`, `RW-M1`…`RW-M7`, `MC-1`…`MC-13`, `M-11`/`M-13`/`M-2b` on ONE boot, and `AL-1`…`AL-12`.

## What has landed

- **`U1` the executor and both halves**: manifest, `entry` at activation, admission by value, the resolver, the ONE `invoke`
  door, the published tools, the client source as `C-15`'s frame. `M-1`…`M-5`, `MS-9`, `I-9`, `M-30`.
- **`U3` the channel**: the store facade and binding, the two-kind message and settled turn, the realm end's per-entry fan-out and async client proxy, the ELEVENTH bridge member. `MC-1`…`MC-13`, `CH-1`…`CH-6`.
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
- **`C-17` — THE DECLARED SERVICE CAPABILITY** (`D-350`, `CH-91`): a module names the external services it reaches and the host resolves, bounds and aborts them — `capabilities.services[]`, the main ctx's fifth key `service(name)`, `admitServices`, and `SV-1`…`SV-8`; **the capability lands once, so a production app is configured to connect by a module change** — documented for implementers in `docs/guides/modules.md` and the README's Modules section (`CH-93`), with the seventh gate group and the client route deferred by name.
- **The corpus caught up**: `docs/L1/modularity.md` rev 22, the `app-shell` pages' ELEVENTH member, the map's `D-321` `planned` member with `MF-1`…`MF-5` stat-ing both arms; `D-319`–`D-321` are the pass's decisions.

## What is open, named not hidden

- **`U2` COMPLETE; `U5` LANDED TO ITS MECHANISMS** (`CH-37`, `CH-39`, `CH-41`, `CH-42`): the composed census answers a pane's five ids, the stage paint shows exactly one page, and the
  placeholder merge runs before the isolated graph's translation. **TWO CALL SITES ARE OWED AND NAMED**: `S-19`'s owner instantiation (`addConstraint` = `S-23`) and `S-21`'s app fill.
- **`U7` COMPLETE — `S-26`/`S-27`/`S-28` LANDED** (`CH-50`…`CH-52`, `D-326`/`D-327`/`D-328`): the menus pane and the demo contents are modules; `M-26`/`M-27` compare their
  pre-move sets by name in both directions; `M-28` measures the subtraction at the source level and names the live instruments. **THE THREE DEFECTS `S-26` FOUND ARE FIXED AND
  PINNED** (the seed's `capabilities`, the re-load's per-element re-bind, the channel's FIFO hold), and `S-27`'s lesson is `PR-12` (the composed domain on both seats). **THE MOVE
  SOURCES ARE ALL LANDED** (`D-331` the executor's, `D-332` the crossing's and the registry's). **THE ANs**: `AN-38` WITHDRAWN (not a defect), `AN-41` CLOSED (the
  census's inverse), `AN-39` CLOSED BY RULING (*accept user reorder*), `AN-42` DEFERRED until a roster row reads it; `AN-37` is `AL-6`/`AL-7`'s.
- **Decisions**: the **harness cap is a GUIDELINE** (`D-329`); the **sink LANDED** (`D-330`); the **move's sources ALL LANDED** (`D-331`/`D-332`); the **group rule follows the
  registry** (`D-333`: `withRule`/`setGroupRule`, recomposed on a census change — `AN-43` closed); **`app-shell`'s L2 rev** (`D-316`) is that seat's.
- **Cleanup**: the absent ledger tools (`strata-state`/`strata-lint`; every ceiling is a `wc -l`), and **`AN-49` IS ANSWERED AT `2.2.0`** (`D-349`, `CH-88`): eleven typed receipt members across `WriteRecord`, `DeleteRecord` and `RollbackRecord`, the shapes the handoff gave, **the prose kept by reference and the runtime unmoved** — the surface census reads the same fifteen own members, and `S-1.3` moves its literal. **AND THE FOLLOW-UP IS TAKEN** (`CH-89`): `readMap` and `commitLog` now narrow through the package's own declaration (`Pick<WriteRecord, …>`), so a rename reds at `typecheck`; no behaviour moved. **`AN-15`/`AN-16` are closed** (`CH-60`), and the ledger's §6 is now the closed record of the cleanup order it used to promise. **AND THE LAST TWO RESIDUALS CLOSED** (`CH-90`): the two `central-data` pages carry their own boundary fences (each at 150/150, paid by a merge), and **`pending.md`'s table is EMPTY** — its last row, the ledger's move to the landed work, left as `EN-1` because the tooling checkout is absent here; nothing waits on it. **THE TWO OWED L2 REVS ARE PAID** (`CH-86`): `store-tabs-record` rev 11 states the template point and `secure-panels` rev 11 names the placeholder contribution point beside the roster's, with the three stale *"owed"* claims (`S-6`'s L4; the post-boot fill) corrected in place. **`AN-2` IS ANSWERED AT `0.6.1`** (`D-347`, `CH-82`): `(a)` keep + declare on the SHIPPED surface (the d.ts and README say a serialized node carries no `handlers` for any class; `parseNodeState` ignores an injected key; the legacy reverse is the only behaviour-bearing direction), and **`D-317` stands and is not re-weighable**. The answer corrected three of our premises (the emitter is `nodeToLegacy`; no authored handler round-trips through the serialized format; the repo-level rule existed and the shipped surface was the gap). **`AN-1` IS ANSWERED AT `2.1.2`** (`D-348`, `CH-84`): the all-synchronous arm installs `returnedValues` with no `Promise` built, so a sync main half's return crosses; `M-11` gained the sixth arm and `C-2` says both spellings. **The one residual is a TYPE debt** (`Listener` still `=> void`), declared at the package's own site and owed by nobody. **`AN-25` IS READ AS THE RULE** (`D-346`, `CH-80`): a write never creates its parent, the ancestry is declared and repaired by constraints (measured in `tests/integration/central-data/ancestry.test.ts`), and no auto-create is owed; **`OWED-6` IS DISCHARGED** (`CH-78`) and **`AN-36` IS ANSWERED** (`CH-79`, `D-345`): a template's constraint body crosses as a **function-STRING** and the owner compiles it at use through main's one compiler (`compileSource`), while the in-process function form stays lawful; a body that resolves to neither is `template-constraint-unresolved` and the key stands.

## Three habits, and the next acts in order

1. **Touch a boundary block ⇒ run the boundary battery before committing** (`tests/e2e/boundary-grain/declarations.test.ts`,
   `tests/integration/store-view-record/boundary.test.ts`); one live block per page. 2. **Every live boot holds the host-wide lock, and rows that assert facts about ONE process share ONE session** (`D-325`; `tests/e2e/harness/session.ts`); **for a CODE change the four legs are green only on a CLEAN
tree**: typecheck/typecheck:tests/build/filter → commit → `npm test` → report; **a pure-documentation change runs the boundary battery on a block touch and NOT the suite** (`D-341`). 3. **Measure a row's stimulus first**: `M-11`…`M-2b`
each found a defect (`AN-21`, `AN-23`, `AN-26`) review had not seen.

**Next, in order:** `C-17`'s two NAMED SLICES — a seventh `service` gate group (a policy/roster pass) and the client half's wire route — or whatever the next unit opens; **no in-tree work of this unit is open as a debt, and no upstream ask is outstanding** (`AN-50` records the egress gap `D-350` cited, answered by `C-17`). **AND `AN-51` IS ANSWERED AT `0.6.2`** (`D-353`, `CH-97`): the engine normalises `css.style` at the css state boundary (shape `(d)`), so an object write lands as text and a string is byte-identical — re-measured here by `tests/integration/producing-runtime/css-style-boundary.test.ts` — and the answer corrected this unit's diagnosis and all three candidates. **TWO DOWNSTREAM DEFECTS ARE FIXED** (`D-352`, `CH-96`): `capabilities.hooks`/`.transforms` are retired (no executor ever ran them), and the census seed is **forward-only by version** (newer replaces, equal/older/disabled skip). **`AN-51` IS FILED UPSTREAM** (`CH-95`): a managed `css.style` write with an object answers `applied` and writes an empty attribute (`D-203` measured it; the replica's `D-19` matched), with three candidate fixes — this tree writes CSS text everywhere and waits on nothing. **AND THE DOWNSTREAM REPLICA'S DEFECTS ARE DISPOSED** (`D-351`, `CH-94`): six fixed in the foundation (`D-12a` census surface, `D-12b` placeholders, `D-15` token list, `D-17` range grammar, `D-18` one manifest) and `D-10b` not reproduced — a per-POST HTTP server DOES carry the dynamic module tools, witnessed by `tests/integration/mcp-surface/dynamic-http.test.ts`. **`AN-47` is answered; `AN-48` is fully closed; `AN-36` is answered by the grammar rev; the renderer's second store and the main profile store stand on their two hosts.** **The renderer's second store is the module client half's `ctx.store`; the main process keeps the profile store** (`D-343`). **No code may deep-import a package file to work around it** (`D-340`).
The seven sub-units are closed; `FR-1`, `AN-1`, `AN-2` and `AN-49` are answered, every AN this unit named is closed, written off or upstream-owned, and the map carries **no `planned` path**.

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[{"path":"strata/records/handover.md","d":"D-353","why":"under its 60-line ceiling (rev 81): AN-51 answered at 0.6.2; the pins and readings refreshed"}]}
```
