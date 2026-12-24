# The Astral–Firmament parity census — what this host publishes, and the one accepted break

**Who this is for.** The author of a module that will host **content units**, **suite credentials**, **public viewer
sessions**, **signed bundles**, **a bridge** or an **admin registration** (FR-PROVIDENT-ELECTRON-01). It is also the page the
Parity owner reads to see, in one place, which parts of the Astral–Firmament design this host implements and which it does
not.

**Status.** `0.7.0` is not released. **Stage A is landed**: the shared records, ports, bounds, cookie descriptors and
refusal names are published (`provident-electron/types`), the eleventh `MainHalfCtx` key exists, and its store is the
**absent arm**. Stages B–G are the subsystems behind those types; each lands with its own rows.

**Where the truth lives.** The types are `src/shared/astral-contracts.ts`; the refusal vocabulary is `src/shared/refusal.ts`;
the canonical comparison is Provident-Node's `strata/canonical/*.json` at commit `00be67b`. **That corpus is design-only** —
Node has no running implementation of these extensions either, so this host is publishing the design's contracts, not
following a running peer. A divergence found later is a parity decision, never a silent edit.

## 1. The accepted parity breaks

Desktop Electron serves **no public HTTP origin**. The operator settled that on 2026-12-24 (`D-632`): the public listener,
the `GET /<slug>` route, asset serving and the TLS/ACME/SNI mechanics behind them are an **accepted parity break**, recorded
as three rows of `ASTRAL_PARITY_MATRIX` beside every parity row:

| Area | Reading | What still lands |
|---|---|---|
| Public HTTP serving | **exception** | The projection contract, the sanitizer, the visibility gate and `PublicContentProviderPort` (Stage B). A unit is still authored, published, gated and projected — it is simply not served over HTTP. |
| TLS/ACME/SNI and trusted proxy | **exception** | The shared config/status types and the refusal names (`tls-required`, `tls-certificate-unavailable`, `tls-domain-conflict`, `tls-acme-failed`, `trusted-proxy-refused`, `host-origin-*`, `secret-ref-*`) are published though nothing binds. `tls.*` bounds are **not** carried: a bound with no listener is a number with no reader. |
| App and operator cookies | **exception** | Electron has no app-origin HTTP surface, so it sets neither `provident_app_session` nor `provident_operator_admin`; the window/OS session remains the app authority. The two **public** cookies below are still defined. |

One row is **open**, not an exception: whether the generic admin route is an operator-origin HTTP route or IPC/settings
dispatch. The registry and authority contract is parity either way (Stage G).

No fourth exception exists, and none may be added silently: a reader that needs one adds a row here and a decision row.

## 2. What the census publishes

**Records** (canonical `recordSchemas`, field for field): `HostedUnitMetadata`, `ContentAssetMetadata`,
`PublicPresentationConfig`, `ContentAssetWriteRequest`, `GuestSession`, `PublicViewerSession`, `PublicViewerAuthState`,
`SignedBundleManifest`, `BundleTrustRecord`, `BundleInstallRecord`, `BridgeTarget`, `BridgeStatus`, `BridgeConfigRecord`,
`ToolExposureMetadata`, `AdminRouteRegistration`, `AdminPanelRegistration`, `ScopedServiceCredential`,
`ModuleIngestionRequest`, `ModuleIngestionResult`.

Two details worth knowing before authoring:

- **`BridgeTarget` and `BridgeStatus` carry no `schemaVersion`** — they are wire shapes. `BridgeConfigRecord` is the durable
  side and does carry one. Do not "fix" the asymmetry.
- **`offline-caching` is a legal wire state and an illegal phase-1 host state.** The port answers
  `bridge-cache-unsupported`; no cache exists.

**Ports**: `ContentDoor`, `ContentAssetStorePort`, `PublicContentProviderPort`, `ModuleIngestionProviderPort`, `BridgePort`,
`BundleTrustPort`, `AdminRoutePanelPort`, `OAuthOidcConnectorPort`. Every verb answers a value **or** a `Refusal`; none
throws.

**Cookie descriptors** (public origin only): `provident_guest_session` and `provident_public_viewer_session` — `HttpOnly`,
`SameSite=Lax`, `Secure` under TLS, `Path=/`, no domain, and a `Max-Age` **derived** from `guest.sessionTtlMs` /
`viewer.sessionTtlMs` rather than a literal.

**The scope registry is closed at `astral:push`.** A second scope is a parity decision, not a string.

**Bounds** (`ASTRAL_LIMITS`): the canonical defaults for the nine groups this host's surfaces read — `public`, `guest`,
`viewer`, `bundle`, `bridge`, `admin`, `contentStore`, `scopedService`, `ingest`. The ones a module author meets first:
`contentStore.maxAssetBytes` 4 MiB, `contentStore.maxUnitBytes` 64 MiB, `contentStore.maxAssetsPerUnit` 512,
`public.maxSlugBytes` 128, `bundle.maxBundleBytes` 64 MiB, `admin.maxRoutes` 64, `scopedService.maxLifetimeMs` 90 days.

**Profile entries**: `content/` with its four subdirectories, `module-artifacts/bundles/<appNamespace>/<bundleId>/`,
`module-artifacts/quarantine/` and `provident-bundle-trust.json`. No `tls/` root is ever created.

## 3. The eleventh door

`MainHalfCtx` now carries **`content`**, the parity census's `ContentDoor`:

```ts
content: {
  listUnits(query?): Promise<AstralAnswer<{ items, nextCursor?, complete }>>
  readUnit(unitId): Promise<AstralAnswer<{ metadata, graph, presentation? }>>
  writeUnit(metadata, opts?): Promise<AstralAnswer<{ metadata, receipt? }>>
  setPresentation(config, opts?): Promise<AstralAnswer<{ config, receipt? }>>
  putAsset(request): Promise<AstralAnswer<{ metadata, contentDigest, receipt? }>>
  listAssets(unitId, query?): Promise<AstralAnswer<{ items, nextCursor?, complete }>>
}
```

**Until Stage B lands the store, every verb answers `content-store-unavailable`**, with the module as the subject. That is
an absence named by a value (`D-105`'s rule), not an inert member and not a fabricated root: a module can call the door,
see the refusal, and author against the shape today. A host that composes a store passes `contentFor`, and the door it
returns is the door the module holds.

`module-storage` stays **text-only**. The content store is the binary surface, and it is a separate root.

## 4. Where each stage stands

| Stage | Surface | State |
|---|---|---|
| A | contracts, census, bounds, cookie descriptors, refusal names, the eleventh door | **landed** (`D-633`) |
| B | binary `content/` store, digest/CAS, atomic writes, path jail, reconstruction, visibility, `ContentDoor`, `PublicContentProviderPort`, sanitized projection | pending |
| C | scoped credentials, Bearer and bridge-mTLS equivalence, non-public `pushGraph` ingestion | pending |
| D | guest and viewer sessions, OIDC claim mapping, public cookies | pending |
| E | signed bundles: Ed25519, public-key trust store, assembly, quarantine, operator/stdio installer | pending |
| F | `BridgePort`, outbound mTLS by vault reference, no phase-1 cache | pending |
| G | exposure metadata and filtering, admin registry, public host config, TLS/proxy types | pending |
| H | parity rows AC-01…AC-10, this guide’s final reading, `0.7.0` | pending |

A stage that lands changes this table in the same commit. A row that moves without a stage is a document defect.
