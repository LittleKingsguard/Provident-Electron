# FR-16 — open-path read volume: the union slice's provider-universe branch, and the per-pane re-emission storm

**Status:** FINDING 1 FIXED UPSTREAM IN `provident-ssr` 0.8.1, ADOPTED HERE (`D-501`) · FINDING 2 LANDED HERE (`D-500`) · **Priority:** P1
(performance) · **Source:** `../Provident-Demo/foundation-requests/FR-16-open-path-read-volume.md` (DRAFT, evidence + two
asks proposed to the foundation), measured at `ddae6b6` (CH-235), `provident-ssr` 0.8.0, tree clean. **Consumer:**
`../Provident-Demo` (`astrographer-app` 3.0.0). **No upstream byte was edited.**

## The symptom the downstream reports

One document-open click in the replica, three identical runs. A tab focus issued at the start of an open, before the
document lands, makes the host's view/pane composition re-render:

```
dispatch dirtied: 58 unique ids · census inTree 210 -> 223
flush 4: dirty 9 · survivors 9 · slice read 211 of 223 live nodes · 9 emitted
flush 5: dirty 16 · survivors 16 · slice read 30 · live nodes 55 (the operator panes' own space)
TOTAL: survivors 71 · slice reads 339 · widest slice 211 of 223
```

`diffMinimal` (23.3 ms) and `emitOne` (20.6 ms) are paid per slice member/emit, so the read is the cost, not the emit.
The downstream's app-side full repaints are already fixed; what remains is this flush and the per-pane re-emissions
(`onPaneRendered` ×18, `onStageRendered` ×8 after the app fix).

## Finding 1 — one flush reads 211 of 223 live nodes to emit 9 (UPSTREAM; FIXED IN 0.8.1)

**Today (upstream).** `provident-ssr` 0.8.0's `unionSliceFor(nodes)` (`runtime/renderer/renderer.js`) adds, per survivor,
the ancestor chain and the subtree closure, then: *if the path carries `target` anchors whose hub does not answer,
`needUniverse` is set and every node with a source/duplex anchor is added to the slice*.

Flush 4 is that branch: 9 survivors (the app surface and the 8 pane frames), **211 slice members**. The compile then
resolves 211 nodes to emit 9.

**Suspected root cause.** The provider-universe branch is graph-wide when only the path's referencing names can bind: the
`names` set is already computed at the branch, but the scan is not restricted to providers carrying a source/duplex anchor
for one of those names.

**Proposed fix shape (upstream-owned; either is acceptable).**

1. **Scope the universe to the referencing set.** Restrict the scan to nodes carrying a source/duplex anchor for one of
   the path's `names`, rather than every source/duplex provider in the graph.
2. **Or memoize the provider scan per flush** (one scan for the whole union, keyed by the name set), so a pane composition
   that hits the branch pays the scan once, not per survivor.

**Acceptance rows.**

- A flush that emits N nodes and whose survivors' paths carry no `target` anchors reads O(ancestors+subtree) — unchanged.
- A flush whose path carries a `target` anchor with no hub answer reads only providers whose anchor names that target name
  (bounded by the name set), measured on the replica's pane-composition flush.
- The 211/223 reading moves to the referencing set; the replica's `npm run probe:open-slice` prints the new numbers (it is
  the row's instrument and needs no upstream change).

**Fixed upstream in 0.8.1, adopted here (`D-501`).** The installed `0.8.1` `unionSliceFor` collects `needNames` only
from the survivors that actually force the universe branch, then scans the graph **once** for providers whose source/duplex
anchor names one of those names. That is the two proposed shapes in one patch: the provider universe is the referencing
set, and the scan is per union rather than per survivor. The pin moves `^0.8.0` → `^0.8.1`; the compiled output is
unchanged, and the downstream's `npm run probe:open-slice` is the measurement that should now print the new numbers
against the same pane-composition flush.

**Why this repo could not land it.** `provident-ssr` is a dependency, not a source tree; the adjacent
`../Preempt-Providence/` checkout is not modified (`AGENTS.md`, `D-5`, `D-52`). The finding stayed upstream-owned until
0.8.1 carried it; this record now names the fix and the pin that adopts it.


**Measured after adoption (0.8.1, same app fix, same probe).** The deployed 0.8.1 bundle carries `needNames` and the
one-scan provider loop; the same nav-row click printed:

```
flush 2: dirty 12 · survivors 12 · slice read 201 · live nodes 218
TOTAL: survivors 55 · slice reads 287 · widest slice 201 of 223
```

This matches the post-app-fix 0.8.0 reading (201), so the name-scoped universe patch did **not** move this particular
flush. The patched branch is the one in the bytes; the 201 is the union of the survivors' ancestor+subtree closures — the
`app-surface` survivor's subtree is essentially the app — rather than the provider universe. The fix is adopted and is
correct for the branch it targets; reducing the closure-driven 201 is a different upstream shape (closure scoping), not
FR-16 Finding 1's patch. The original 211/223 before the app fix remains the measurement the patch was aimed at.

**The operator panes' flush 5.** `16 dirty / 16 survivors / 30 read` in a **55-node** space is that graph's own
composition, not the main view/pane universe; it is expected and is not part of Finding 1.

## Finding 2 — per-pane re-emission storm (LANDED HERE AT `D-500`)

**Today (foundation).** `D-461`/CH-198: every module-namespaced event makes the host re-emit the targeted pane/stage render
events for every pane and stage page the emitter owns. One click produced **`onPaneRendered` ×48 and `onStageRendered`
×13**; after the downstream's app fix, ×18 and ×8. The app's `onPaneRendered` is a deliberate no-op (a paint there would
author again and loop), and `onStageRendered` → `paintView` ran 7 times. The events are plumbing, but 48 pane broadcasts
per click are 48 chances for a module that does not know the `D-461` rule to loop, and cost a handler turn each.

**Requested shape.** Either a **quiet** delivery mode (a module event that does not re-emit the pane/stage render events)
or **targeted** re-emission (only panes whose model changed).

**Landed (`D-500`, additive).** `ctx.events.emit(name, data, {quiet: true})` marks the delivered `BrokerEvent` quiet; the
renderer's re-emission predicate (`src/shared/render-event.ts`) skips a quiet event and a render event, and otherwise
keeps the `D-461` behavior. The payload reaches every subscriber on both halves exactly as before. Without the flag the
current behavior stands (`D-461` compatibility). The downstream's `corpus-applied`/`gnosis-*` events can adopt the flag;
no foundation change is needed to preserve the old path.

## Reproduction

```
cd ../Provident-Demo
npm run deploy            # whole dist from the foundation's build:foundation, fresh profile
npm run probe:open-slice  # the flush table + per-flush attribution
npm run profile:open-phases            # phases: script/style/layout/paint
npm run profile:open-phases -- --cpu --cpu-interval=500
```

Both probes boot the deployed app on their own profile, drive ONE nav-row click, and touch neither the upstream tree nor
the deployed bundle (the debugger breakpoint is set by URL and resumed immediately).

## Compatibility

Finding 1 changes only the slice's membership on the `needUniverse` branch; the compiled output for the emitted nodes is
unchanged (the extra members are resolution context, never output). Finding 2 is additive: a quiet flag, with the current
behavior as the default.

## Size

Finding 1: one branch in `unionSliceFor` (name-scoped provider scan) or a per-flush memo — upstream's. Finding 2: one flag
through the module event delivery plus the host's re-emission predicate — landed here (`D-500`). No new endpoint, no
manifest member.

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[{"path":"strata/records/fr16-open-path-read-volume.md","d":"D-501","why":"D-501: Finding 1 status moves to fixed in 0.8.1 and the pin adopts it"}]}
```
