# Stage A of the 0.7.0 Astral–Firmament parity union — the shared census, the eleventh door, and the three named breaks

**Status:** LANDED (implementation; `0.7.0` is open and NOT released — Stages B–G remain) · **Date:** 2026-12-24 ·
**Source:** the operator's *"Electron does not have to implement the http public serving, that is an accepted parity break"*
and the earlier *"Full 0.7.0 in one unit"*, on top of `D-631`'s review.

## What the operator settled

**No public serving surface.** Desktop Electron binds no public origin, serves no `GET /<slug>`, serves no asset over HTTP
and sets no app or operator cookie (`D-632`). The parity matrix records that as **three exception rows** — public HTTP
serving, TLS/ACME/SNI and trusted proxy, app/operator cookies — and **nothing else is excepted**. Every module-facing
record, port, validator, refusal name, bound and status shape stays required, and the public projection contract still lands
at Stage B (a unit is authored, published, gated and projected; it is simply not served).

One row remains **open**, not excepted: the admin **transport** (operator-origin HTTP route versus IPC/settings dispatch),
which is Stage G's question and does not move the registry contract.

## What Stage A landed

### 1. The refusal vocabulary moved to a pure file, and it grew by 75 names

`src/shared/refusal.ts` now carries `Refusal` and the closed `RefusalName` union; `src/shared/module-contract.ts`
**re-exports** both, so every existing reader keeps its binding and no second copy exists (`D-351`'s rule). The move was
forced by the published-types gate: the parity census must answer refusals, and `scripts/check-published-types.mjs` refuses
a published declaration that reaches `provident-ssr`, `provident-storeroom` or `package.json` — which `module-contract.ts`
imports.

The union gained the parity set's names, each in its own commented block: the content store's ten, the public projection's
and public host's six, the guest/viewer session's seven, the signed bundle's nine, the host bridge's eight, the admin
registry's twelve, the scoped credential's eight, the exposure metadata's two, the TLS/proxy config's eight, the three
`render-*` names the projection reuses, and `value-not-admitted`/`value-polluted` for the extension census. No existing name
moved and none repeats.

### 2. `src/shared/astral-contracts.ts` — the census itself

Types only, plus frozen tables and one absent arm: **no I/O, no clock, no randomness, no host import.** It carries the
canonical records (`HostedUnitMetadata`, `ContentAssetMetadata`, `PublicPresentationConfig`, `ContentAssetWriteRequest`,
`GuestSession`, `PublicViewerSession`, `PublicViewerAuthState`, `SignedBundleManifest`, `BundleTrustRecord`,
`BundleInstallRecord`, `BridgeTarget`, `BridgeStatus`, `BridgeConfigRecord`, `ToolExposureMetadata`,
`AdminRouteRegistration`, `AdminPanelRegistration`, `ScopedServiceCredential`, `ModuleIngestionRequest`,
`ModuleIngestionResult`), the eight ports (`ContentDoor`, `ContentAssetStorePort`, `PublicContentProviderPort`,
`ModuleIngestionProviderPort`, `BridgePort`, `BundleTrustPort`, `AdminRoutePanelPort`, `OAuthOidcConnectorPort`), the two
public cookie descriptors, the closed scope registry, the nine bounds groups, the profile entries this host places, the
thirteen-row parity matrix and the absent-arm factory.

Three details are deliberate and pinned:

- `BridgeTarget`/`BridgeStatus` carry **no `schemaVersion`** (wire shapes); `BridgeConfigRecord` does (durable).
- `offline-caching` is a legal wire state and an illegal phase-1 host state.
- **No `tls.*` bound is carried.** A bound with no listener has no reader; the TLS types and refusal names are published
  because the exception is about mechanics, not vocabulary.

### 3. `MainHalfCtx`'s eleventh key

`content: ContentDoor` is on every main half (`module-contract.ts`), the host threads its own door through
`ModuleHost.contentFor`, and a host that places none hands `unavailableContentDoor(module)`, which **refuses all six verbs
`content-store-unavailable`** with the module as subject. That is an absence named by a value (`D-105`), not an inert member
and not a fabricated root; Stage B replaces it with the store.

### 4. The published unit grew from 37 to 77 names

`module-manifest.ts` re-exports the census's forty type names, so a consumer asked to author a content unit or an admin
registration can name the type it writes. `dist/types` is now **7 declaration files, 9 relative imports, 77 published
names**, and the dependency gate is green. The census's *runtime* tables stay in `src/` and in `docs/guides/astral-parity.md`
— a type-only leaf cannot carry them, and inventing a second runtime entry point is a decision this stage does not take.

### 5. `docs/guides/astral-parity.md`

The consumer-facing page: the three breaks, the records and ports worth knowing, the bounds an author meets first, the
eleventh door's present absence, and the stage table that must move with each stage.

## Rows, and the four instruments that had to be re-derived

`tests/unit/astral-parity/contracts.test.ts` is new and gating: `AC-1` the matrix's thirteen rows and its three exceptions +
one open row, each still naming what is required; `AC-2` the two public cookies; `AC-3` the closed scope; `AC-4` the canonical
bounds and the **absence** of `tls.*`; `AC-5` the profile entries and the absence of `tls/`; `AC-6` the 75 names; `AC-7` the
absent arm's six refusals; `AC-8` the eleventh key and the host's door threaded through.

Four existing instruments were re-derived **by name**, each with its reason in the line:

- `tests/theme.test.ts` `X-5` — `PublicPresentationConfig.themeTokens` is a record field, so its path joins the exempt set.
  The row's **unexempted** machinery sweep (`matchMedia`, `prefers-color-scheme`, `data-theme`, `color-scheme`) still reads
  zero over every `src/**` file.
- `tests/overlay.test.ts` `X-5` — the refusal file carries the dialogue door's `dialogue-*` names by the move; only the
  `dialog` token is admitted there, and the overlay vocabulary and the `inert` half are unmoved.
- The three isolation rows (`tests/integration/…` and `tests/e2e/…` security-store, and the e2e settings-carrier scenarios)
  — `provident-bundle-trust.json` is Stage E's carrier, spelled in the census as DATA; it composes no path at run time.
- Both executor `I-3`/`MS-2` rows — the main ctx is now **eleven** members, read off the entry's own log line; the row's
  claim (a closed set, declared, never inert) is unmoved.

The demo bundle was regenerated (`node demo/pane-drag-demo/build.mjs`): the shared graph it bundles moved.

**One measurement worth recording, because it cost a false lead.** A first pass at the eleventh key coincided with red and
green runs of `tests/e2e/modularity/module-executor.test.ts` `M-7` (the in-bar branding row), and instrumentation showed the
row is **load-sensitive**: the branding paint lands on the first poll when it lands at all. Run alone on this tree it read
green **5 of 5**, and green in three further boots; a full-suite run of the **parent commit** reads the same row red beside
another load-sensitive row. Nothing in the key's code path reaches the branding delivery. The reading is named here rather
than smoothed over, and `M-7` is **not** marked, skipped or re-bounded.

## Gates at this landing

- `npm run typecheck` — clean. `npm run typecheck:tests` — clean.
- `npm run build` — OK, five artifacts; `check-published-types` reads **7 declaration file(s), 9 relative import(s), 77
  published name(s)**.
- `npx vitest run --testTimeout=30000` — **post-commit, clean tree: 3,667 passed / 2 skipped of 3,669, 267 of 267 files,
  ZERO failures.** Two runs preceded it on the same tree: one reddened `M-7` alone, the other `B-1` (the dirty-tree boundary
  row) — and `M-7` reds identically in a full-suite run of the **parent commit** (`git stash -u`, `npm run build`, same
  command) beside a load-sensitive capability-runtime row, while reading **green 5 of 5 alone on this tree** with the brand
  landing on the first poll. The e2e project runs beside the parallel suite project and several Electron boots contend on one
  host; the row's own text widens its wait for exactly that. It is **not** marked, skipped or re-bounded.
- The demo bundle's `--check` reads CURRENT (119 inputs).

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"src/shared/refusal.ts","d":"D-633","why":"D-633: the refusal value and its closed union, in a pure file, plus the parity set's 75 names"},
{"path":"src/shared/astral-contracts.ts","d":"D-633","why":"D-633: the parity census — records, ports, cookies, scopes, bounds, matrix, absent arm"},
{"path":"src/shared/module-contract.ts","d":"D-632","why":"D-632/D-633: the re-export of Refusal/RefusalName and the eleventh ctx key"},
{"path":"src/shared/module-manifest.ts","d":"D-633","why":"D-633: the census's forty type names in the published leaf"},
{"path":"src/main/modules/activation.ts","d":"D-633","why":"D-633: the content door threaded, with the absent arm as the fallback"},
{"path":"docs/guides/astral-parity.md","d":"D-632","why":"D-632/D-633: the consumer page — the three breaks and the census"},
{"path":"tests/unit/astral-parity/contracts.test.ts","d":"D-633","why":"D-633: AC-1…AC-8"},
{"path":"tests/unit/module-manifest.test.ts","d":"D-633","why":"D-633: the published list grows to 77 and names the census source"},
{"path":"tests/unit/module-system/executor.test.ts","d":"D-633","why":"D-633: MS-2 reads the ctx's eleventh member"},
{"path":"tests/integration/module-system/executor.test.ts","d":"D-633","why":"D-633: I-3 reads the ctx's eleventh member"},
{"path":"tests/theme.test.ts","d":"D-633","why":"D-633: X-5's exempt path for the census's themeTokens record field"},
{"path":"tests/overlay.test.ts","d":"D-632","why":"D-633: X-5's admitted dialogue path for the moved refusal file"},
{"path":"tests/integration/security-store-storeroom/isolation.test.ts","d":"D-633","why":"D-633: the allowed foreign literal set carries the census's trust-store entry"},
{"path":"tests/e2e/security-store-storeroom/isolation.test.ts","d":"D-633","why":"D-633: the same allowed set at the e2e reading"},
{"path":"tests/e2e/settings-carrier-retirement/scenarios.test.ts","d":"D-633","why":"D-633: the same allowed set, re-grained"},
{"path":"demo/pane-drag-demo/demo.mjs","d":"D-118","why":"D-118: the demo bundle regenerated after its shared graph moved"},
{"path":"strata/.strata/units/astral-parity.json","d":"D-633","why":"D-633: the unit's state, open through Stages B–H"}
]}
```

`strata/decisions.md` and `strata/records/fr-provident-electron-01-astral-foundation-parity-review.md` are written by this
same pass but declared by the review record's own block, which stands in flight beside this one — one path, one declaring
seat (`D-146`, `P-7`).
