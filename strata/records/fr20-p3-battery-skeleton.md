# FR-20 P3 — one battery skeleton, and a declared capability that did not happen fails

**Status:** LANDED (tree at `0.1.3`, prepared not published) · **Date:** 2026-12-13 · **Package:** `provident-electron@0.1.3` ·
**Source:** the user's *"Continue"* after P2, and FR-20 §4.

## What P3 asked

Every downstream battery hand-rolls `waitFor`/CDP/`guardChild`, and three of seven forget the guard. The foundation already
owns the heavier harness (`electron-spawn`, `electron-ui`, `electron-divergence`, `battery-host`), so the ask is **one**
skeleton over it, not a second: each scenario declares `{transport, dom, guard}`, and the harness **fails** (never skips)
when a declared capability is absent.

## What landed

| Piece | Where |
|---|---|
| `declareCapabilities`, `capabilityViolation`, `assertCapabilities`, `waitFor`, `guardChild` | `scripts/battery-harness.mjs` |
| `provident-electron/battery` subpath + the emitted `dist/bin/battery-harness.mjs` | `package.json`, `emit-bin.mjs`, release check |
| the declaration + the post-hoc check in every Electron leg | `electron-divergence`, `electron-ui`, `e2e-battery`, `crossings-live`, `panes-live` |
| `BH-1`..`BH-4` | `tests/unit/battery-harness.test.ts` |

**The vocabulary is closed at declare time.** `transport ∈ stdio|http`, `dom ∈ none|cdp`, `guard ∈ none|child`; a typo or a
missing member throws before the scenario runs, and one canonical line is printed:
`[capabilities] <label> transport=… dom=… guard=…`.

**The check is about what RAN, not what was written down.** `transport` must equal the transport the scenario opened;
`dom: 'cdp'` requires ≥1 page evaluate and `dom: 'none'` forbids one; `guard: 'child'` requires ≥1 child reachable by the
parent-exit guard and `guard: 'none'` forbids one. A disagreement is a failure with a named sentence, and `waitFor`'s
timeout is likewise a named failure.

**Wired truthfully.** Every foundation leg uses the SDK/child-process transport over stdio and none evaluates a page (the
`ui` header pins that CDP is not its channel; `panes` pins the same):
- `divergence` — `stdio · none · child` (the Electron child `spawnElectron` owns)
- `ui` — `stdio · none · child`
- `crossings` — `stdio · none · child` (its exit hook kills every boot)
- `panes` — `stdio · none · child`
- `e2e-battery` — `stdio · none · none` (the SDK owns the child; no guard of ours reaches it)

A consumer battery that really uses CDP declares `dom: 'cdp'` and the harness requires the evaluate; the vocabulary already
carries the arm.

## Measured

```
[capabilities] e2e-battery transport=stdio dom=none guard=none   → BATTERY RESULT: 185 checks, 0 failures
[capabilities] panes transport=stdio dom=none guard=child        → PANES RESULT: 0 failure(s) — 8/8
[capabilities] crossings transport=stdio dom=none guard=child    → CROSSINGS RESULT: 0 failure(s) — 29 row(s)
[capabilities] divergence transport=stdio dom=none guard=child   → R13 9/0, EXT 8/0
[capabilities] ui transport=stdio dom=none guard=child           → UI RESULT: 0 failures (12/12)
```

The added capability row is the one new row per leg (battery 184→185, panes 7→8, crossings 28→29, divergence EXT 7→8); no
existing row moved. `npm test` **3,514 passed / 2 skipped of 3,516**; `typecheck`/`typecheck:tests`/`build` clean; release
check GREEN on `0.1.3` — **20 files, 1,625,530 packed / 7,411,863 unpacked**.

## Not done here

The tree is `0.1.3` and **not published** — npm refuses a republish, and the registry's `0.1.2` predates P1/P2/P3. The
operator's `npm publish --access public` (OTP) is the remaining act; the release check already prints `0.1.3`.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"package.json","d":"D-540","why":"D-540: the ./battery subpath"},
{"path":"scripts/battery-harness.mjs","d":"D-540","why":"D-540: the declaration, the violation check, waitFor and guardChild"},
{"path":"scripts/emit-bin.mjs","d":"D-540","why":"D-540: emit battery-harness beside the other tools"},
{"path":"scripts/release-foundation.mjs","d":"D-540","why":"D-540: require the emitted battery harness"},
{"path":"scripts/electron-divergence.mjs","d":"D-540","why":"D-540: declare stdio/none/child and assert it as an EXT row"},
{"path":"scripts/electron-ui.mjs","d":"D-540","why":"D-540: declare stdio/none/child and fail on a disagreement"},
{"path":"tests/e2e-battery.test.mjs","d":"D-540","why":"D-540: declare stdio/none/none and add the capability row"},
{"path":"tests/e2e/store-crossings/crossings-live.mjs","d":"D-540","why":"D-540: declare stdio/none/child and add the capability row"},
{"path":"tests/e2e/secure-panels/panes-live.mjs","d":"D-540","why":"D-540: declare stdio/none/child and add the capability row"},
{"path":"tests/unit/battery-harness.test.ts","d":"D-540","why":"D-540: BH-1..BH-4 pin the vocabulary, the violations and waitFor"},
{"path":"tests/ui-leg-contract.test.ts","d":"D-540","why":"D-540: battery-harness is reserved from the spawn-helper candidate set (the leg imports two scripts now)"},
{"path":"README.md","d":"D-540","why":"D-540: the battery subpath, the five declarations and the release check's new bin"},
{"path":"strata/marks.json","d":"D-540","why":"D-540: regenerated by `strata-marks index` after the four gating BH rows"},
{"path":"demo/pane-drag-demo/demo.mjs","d":"D-540","why":"D-540: rebuilt (D-118) because package.json is a demo bundle input"},
{"path":"strata/records/fr20-p3-battery-skeleton.md","d":"D-540","why":"D-540: this record"}
]}
```
