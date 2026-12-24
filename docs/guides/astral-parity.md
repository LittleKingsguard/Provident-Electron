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

### 3.1 The store behind the door (B-1, `D-634`)

Where a host places the store, `ctx.content` is live and these rules hold:

| Rule | What happens |
|---|---|
| **Layout** | `<userData>/content/` with `units/<unitId>/unit.json`, `presentation/<unitId>.json`, `assets/<unitId>/index.json`, `assets/<unitId>/blobs/<sha256>`, `quarantine/`, `journal.jsonl`. Nothing is placed outside `content/`. |
| **The jail** | An asset path is relative, dot-free, ≤ `contentStore.maxPathBytes` / `maxPathDepth` / `maxSegmentBytes`, and contained by **real** path, so a symlink cannot walk a byte out. A refusal is `content-store-path-refused`. |
| **The bounds** | Asset body (`contentStore.maxAssetBytes`), unit bytes, assets per unit, content type, unit metadata and listing each refuse **by name**; nothing is truncated. |
| **The digest** | A unit's `contentHash` is the sha256 of its canonical JSON graph, computed by the store. An asset's bytes are named by their own sha256 and stored **once**: the same bytes twice in a unit are one blob. |
| **The write** | Temp + fsync + rename inside the target's directory, then a best-effort directory fsync. A crash leaves the old record or the new one. |
| **The record** | Every mutation appends one canonical `FileAccessEvent` line to `journal.jsonl`, bounded by `fileAccess.logMaxEntries` with the canonical `maxEventBytes` per row. No host path and no body ever enters a row. |
| **The reconstruction** | `reconstruct()` re-reads the tree at boot, rebuilds the index, and **quarantines** — moves, never deletes — a unit whose file will not parse or whose `contentHash` no longer matches its graph. A quarantined unit reads `content-store-unknown`. |
| **The door’s containment** | A unit is stamped with the writing module’s name, and a module’s door lists, reads and writes only **its own** units. Another module’s unit answers `content-store-unknown`: the surface never confirms that a draft exists. |
| **The visibility gate** | The `provider` is where it is asked: a guest sees published `public` units; an authenticated viewer also sees `authenticated`; `draft`/`unpublished`/`deleted` are never public; a context claiming a viewer without its validated ref is `auth-required`. A hidden unit answers the **same** `content-store-unknown` as an absent one — no enumeration. |

The unit’s **graph** is written through the store’s `putGraph` seam, which is not a canonical port: the operation that
carries a graph is `pushGraph` ingestion (Stage C), and until it lands the host (and a battery) reaches the seam directly.

### 3.2 The sanitized public projection (B-2, `D-635`)

`projectUnit({ metadata, graph, presentation })` turns a **published** unit into a chrome-less HTML fragment, and
`store.project(unitIdOrSlug, viewer)` asks the provider’s own visibility gate first. The unit graph is
`{ "nodes": [ … ] }`, each node `{ type, props?, content?, children? }`, nested.

**A DIFFERENCE NAMED.** Provident-Node’s design reuses the shared render sanitizer. This host **has none to reuse** — the
app’s HTML comes from a DOM-bound adapter over a live graph — so the projection carries its own closed writer, stated here
rather than papered over:

| Rule | What it admits |
|---|---|
| **Tags** | a fixed set of prose and structure elements (`div`, `span`, `p`, `h1`–`h6`, lists, tables, `a`, `img`, `br`, `hr`, …). No `script`, `style`, `iframe`, `object`, `embed`, `form`, `input`, `button`, `link`, `meta`, `svg`. |
| **Attributes** | five global (`id`, `class`, `title`, `lang`, `dir`) plus four tags’ own (`a[href,rel]`, `img[src,alt,width,height]`, `ol[start]`, `time[datetime]`, `th/td` spans). An unknown attribute, an `on*` handler or a `css` member refuses the node. |
| **Text** | escaped — `& < > " '` — so an authored string is never markup. |
| **URLs** | `https:`, a same-origin path (`/…`, never `//…`) or a fragment (`#…`); an image may be a bounded `data:image/(png|jpeg|gif|webp);base64,…`. Everything else refuses. |
| **Style** | only the presentation’s `themeTokens`, as one `:root{…}` rule of validated CSS scalars (no `url(`, no declaration, no comment, ≤ 64 tokens). |
| **Bounds** | depth 16, 2 000 nodes, and `public.maxRenderBytes` for the fragment. |
| **Modes** | `graph` wraps a `div`, `document` an `article`, `list` a `ul` of one item per top-level node. |

The fragment carries **no four-zone shell, no tabs, no menus and no operator DOM**, and the function returns the CSP a host
*would* send — carried as a value because no listener here sends one (`D-632`).

### 3.3 The scoped suite credential (C-1, `D-636`)

`src/main/auth/scoped-credentials.ts` holds the canonical `ScopedServiceCredential` at
`<userData>/auth/scoped-credentials.json` (0600 in a 0700 directory, temp + rename), and it is **not** the agent token:

| Rule | What it means |
|---|---|
| **Hash only** | the plaintext token exists in the **provision answer** and nowhere else; the record keeps `tokenHash` = sha256(`credentialId` NUL `token`), compared in constant time. A lookup never returns the token or the hash. |
| **Closed scope** | `astral:push` and nothing else (`ASTRAL_SCOPED_SERVICE_SCOPES`); a second scope is a parity decision. |
| **Operator/stdio only** | provision, rotate and revoke take an `operator-origin` or `stdio-admin` authority; a module never mints one. |
| **Lifetime** | default 30 days, maximum 90 (`scopedService.*`); expired → `auth-required`, revoked → `auth-required` **by name** (never “unknown”). |
| **Transport** | `Authorization: Bearer …` on the header, or a bridge identity fingerprint for `bridge-mtls`; a `sourceTool` that is not the credential’s `toolId` is `origin-spoof-forbidden`. |
| **Rotation** | the old record is revoked at `version + 1` and the new one names `rotatedFromCredentialId`; the old token stops answering at once. |
| **Provisioning bound** | 30 a minute (`scopedService.provisionRatePerMinute`) and 1 024 live records. |

### 3.4 The ingestion route (C-2, `D-637`)

`POST /channel/ingest/<module>/pushGraph`, on **this host's own MCP listener** (loopback; there is no public origin — `D-632`):

```json
{ "toolId": "astral-suite", "unitId": "u-1", "revision": 3, "graph": { "nodes": [ … ] } }
```

| Arm | Behaviour |
|---|---|
| **Credential** | `Authorization: Bearer <token>` — a scoped suite credential with `astral:push`. No header is 401; an unknown token is 401 (never a 403 oracle); a `toolId` that is not the credential's is 403 `origin-spoof-forbidden`. |
| **Path** | exactly `/channel/ingest/<module>/<operation>`; another path is not this route, a wrong method is 405, an unknown operation is 404 `channel-method-unknown`. |
| **Bounds** | `ingest.maxRequestBytes` (413 `channel-payload-oversize`), `ingest.maxConcurrentRequests` (429 `channel-busy`), `ingest.timeoutMs` (504 `channel-timeout`); a body that is not JSON is 400 `channel-payload-invalid`. |
| **Ownership** | the credential's `toolId` must be the unit's `sourceTool`; another tool's unit answers `content-store-unknown`. |
| **Revisions** | `revision` equal to the unit's and new bytes → `applied`; the same bytes → `noop`; behind → `stale`; ahead → `conflict`. Only `applied` writes. |

**The MCP-push decision.** A scoped suite credential authorizes **ingestion only**. It does not authenticate `provident.stream`, the MCP tools or any UI act: the stream and the tools stay on the app's own MCP authority (the operator's token or an agent token with its roles), so no new principal class reaches them. A consumer that wants both holds two credentials and two authorities, and this host never conflates them.

### 3.5 Guests, public viewers and their claims (D, `D-638`)

`src/main/auth/public-viewers.ts` is the public identity, **in memory only** — a restart logs every public viewer out, and no ProfileLayout entry exists for it:

| Surface | What it is |
|---|---|
| **Guest** | a token, its hash, a host and a lifetime (`guest.*`); it authorizes the public read of published `visibility:'public'` units and nothing else. Revoked and expired answer by name (`guest-session-revoked`, `guest-session-expired`). |
| **Viewer** | a validated OIDC principal as `AuthenticatedPublicViewerRef`: `principalRef` = `oidc:<issuer>#<sub>`, roles and scopes the PUBLIC host's. A privileged role (`admin`, `operator`, …) **refuses the whole claim set** rather than being filtered. |
| **Claims** | `validateOidcClaims`: issuer, audience, optional `azp`, `exp`/`nbf` with the canonical skew, `nonce`/`state` by hash, roles/scopes as bounded string lists, `viewer.claimMaxBytes` for the set. |
| **Sessions** | `verify` slides `lastSeenAt` and answers idle/expired by name; `rotate` mints a new session and revokes the old (`rotatedFromTokenHash`); `sweep` drops the dead in bounded pages. |
| **Cookies** | `cookieFor(kind, token, ttlMs)` returns the canonical descriptor and a `Max-Age` **floored** from the bound. This host sends no HTTP response (`D-632`), so the value is for a host that does. |

A viewer's context is what `ContentStore.provider` takes: the same gate that hides an `authenticated` unit from a guest shows it to a viewer, and both get the **same** `content-store-unknown` for a unit neither may see.

### 3.6 Signed bundles and the public-key trust store (E, `D-639`)

`src/main/modules/bundles.ts` admits a bundle or refuses it by name. **The private key never enters this host**: the trust store
(`<userData>/provident-bundle-trust.json`, 0600) holds public halves only, and a record carrying a PRIVATE key is refused.

**What is signed, stated exactly** (the corpus leaves the bytes to the host that lands first):

```
payload   = canonical JSON of the manifest WITHOUT signature, manifestDigest and assemblyDigest
manifestDigest = sha256(payload)
signature = base64url(ed25519(payload))
assemblyDigest = sha256(canonical {bundleId, appNamespace, manifestDigest, artifactDigests, ownedModules})
```

| Refusal | When |
|---|---|
| `bundle-malformed` | a member is missing or grammatical, the algorithm is not `ed25519`, or a path/name is out of grammar |
| `bundle-limit-refused` | manifest, signature, artifact count, path or trust-store bytes past the canonical bound |
| `bundle-namespace-refused` | the app namespace is not a bounded lowercase name |
| `bundle-publisher-untrusted` | no trusted key for that publisher AND namespace, or the key is past its validity |
| `bundle-digest-mismatch` | the manifest does not hash to its own `manifestDigest`, or an artifact does not match its digest (**quarantined**, never deleted) |
| `bundle-signature-invalid` | the signature does not verify with the trusted public key |
| `bundle-assembly-mismatch` | `assemblyDigest` is not this set of facts |
| `bundle-version-conflict` | another assembly stands at that bundle id |
| `bundle-install-refused` | the install rate is past its bound, or the tree could not be written |
| `admin-forbidden` | the caller is not the operator origin or the stdio admin |

Installs land under `module-artifacts/bundles/<appNamespace>/<bundleId>/` with a `bundle.json` carrying the manifest and the
install record; a failed verification after staging lands a `refusal.json` under `module-artifacts/quarantine/` and an install
record whose state is `quarantined`.

### 3.7 The host bridge (F, `D-640`)

`src/main/modules/bridge.ts` is the canonical `BridgePort`. Firmament stays external: the **transport is injected**, so a
battery drives every transition without a peer and TLS lives in the vault, not in this file.

| Surface | Behaviour |
|---|---|
| `connect(target)` | `offline` → `connecting` → `connected` or `failed`; a target is `provident-app` or `local-web-app`, its id a bounded name, and the set is bounded by `bridge.maxTargets`. |
| `getStatus(id?, target?)` | the wire status (`bridgeId`, `state`, `target`, `encryptedSession`), by id or by target; a stranger is `bridge-id-unknown`. |
| `disconnect(id)` | the transport's close, then `disconnected`. |
| `getStaticAddress(id)` | a `local-web-app`'s address with `provisioned` following the connection; a `provident-app` answers `bridge-static-address-unavailable`. |
| `getPhase1CacheStatus` | `bridge-cache-unsupported` — **`offline-caching` is a wire value this host refuses and never stores**. |
| `configure(record, authority)` | operator origin or stdio admin only; `remoteEndpoint` is `https:`/`wss:`, `clientCertSecretRef` is a **vault reference** (an inline PEM — let alone a private key — is `secret-ref-invalid`), and `encryptedSessionDisabled` rides the wire status. |

The port is landed and driven by its rows; its **injection into the mcp surface is G's**, because G is where a host facility's
tool exposure is decided.

### 3.8 Exposure, the admin registry and the public host (G, `D-641`)

| Surface | What it is |
|---|---|
| **Exposure** | `ToolExposureMetadata` with the canonical defaults (`mcpExposed: true`, `guiOnly: false`, `adminOnly: false`), a filter for a `tools/list` answer, and a **direct-call resolver that answers `tool-unknown` for a hidden name exactly as for an absent one** — no error message may confirm a tool the list hides. “Exposed AND UI-only” refuses `tool-exposure-conflict`; a registry keeps one record per name. |
| **Admin registry** | `AdminRoutePanelPort` over an in-memory registry: route/panel registration, `admin-route-collision` by path **and** method, per-module and total bounds, operator-surface only (`admin-origin-required`), withdrawal by the declaring module (`admin-forbidden`), `resolveRoute`, and `renderPanel`'s closed chrome writer (title and description as escaped TEXT, no module HTML). **The transport is IPC, not a route** (`D-644`): `dispatch({path, method, principalRef, roles, reauthAt})` carries the three gates — principal (`admin-auth-required`), `admin` role (`admin-forbidden`), fresh re-authentication (`re-auth-required`, `auth.reauthFreshnessMs`) — and every attempt is one row on the ONE audit trail (`auth/audit.jsonl`). The authority is MAIN's: the renderer supplies a path and a method and nothing else. |
| **Public host** | the canonical defaults (`http://public.localhost:3779`, bind `127.0.0.1`), CLI > env > config > defaults **member by member**, a separation check that the public origin is its own host, and a loopback-only bind (`host-origin-refused` above loopback). |
| **TLS** | `validateTlsConfig` admits **only** `mode: 'disabled'`; `native` and `trusted-proxy` answer `tls-required` because nothing binds, and an inline certificate or private key is `secret-ref-invalid`. The listener exception, written in code. |

**Exposure, wired** (`D-643`): `McpServerOptions.exposure` narrows the published set's **static half** as well as the module
activations, so a hidden tool is never registered — the SDK's own answer for it is the `unknown tool` an absent name gets, and
the non-enumeration is by construction rather than a refusal at the door. Absent is the 0.6.0 shape.

**The one open row is now closed** (`D-644`): the operator chose IPC/settings dispatch, so the registry's dispatch carries the
three gates and the audit, and `window.provident.admin` reads the registry and dispatches a route. The panel's *body* remains
the panel unit's; the chrome this registry draws is escaped text and nothing else.

## 4. Where each stage stands

| Stage | Surface | State |
|---|---|---|
| A | contracts, census, bounds, cookie descriptors, refusal names, the eleventh door | **landed** (`D-633`) |
| B | binary `content/` store, digest/CAS, atomic writes, path jail, file-access journal, reconstruction, visibility, `ContentDoor`, `ContentAssetStorePort`, `PublicContentProviderPort`, sanitized public projection | **landed** (`D-634`, `D-635`) |
| C | scoped credentials, Bearer and bridge-mTLS equivalence, non-public `pushGraph` ingestion | **landed** (`D-636`, `D-637`) |
| D | guest and viewer sessions, OIDC claim mapping, public cookies | **landed** (`D-638`) |
| E | signed bundles: Ed25519, public-key trust store, assembly, quarantine, operator/stdio installer | **landed** (`D-639`) |
| F | `BridgePort`, outbound mTLS by vault reference, no phase-1 cache | **port landed** (`D-640`); its mcp-surface injection is G's |
| G | exposure metadata and filtering, admin registry, public host config, TLS/proxy types | **landed** (`D-641`, `D-643`, `D-644`) |
| H | parity rows AC-01…AC-10, this guide’s final reading, `0.7.0` | pending |

A stage that lands changes this table in the same commit. A row that moves without a stage is a document defect.
