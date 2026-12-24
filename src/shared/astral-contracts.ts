// src/shared/astral-contracts.ts — **THE ASTRAL–FIRMAMENT PARITY CENSUS** (FR-PROVIDENT-ELECTRON-01; `D-631`, `D-633`).
//
// WHAT THIS FILE IS. Provident-Node's D-33…D-44 corpus is DESIGN-ONLY, so there is no running Node behaviour to follow:
// this is that design's shared-contract half, transcribed so both hosts read ONE set of records, ports, cookie
// descriptors, bounds and refusal names before either implements them. It holds TYPES, FROZEN TABLES and ONE absent arm —
// no I/O, no clock, no randomness, no `node:` import, no Electron and no host module — which is what lets it sit in the
// published declaration closure beside `module-manifest.ts` (`scripts/check-published-types.mjs`).
//
// WHAT IT IS NOT. No content store, no credential store, no session store, no bundle installer, no bridge. Those are
// Stages B–G, and each lands with its own rows; the one runtime value here is the ABSENT arm, which refuses by name.
//
// THE HOST-SURFACE EXCEPTIONS LIVE IN `ASTRAL_PARITY_MATRIX`, never in a reader's head: desktop Electron serves no public
// HTTP origin (`D-632`), so the listener, the `GET /<slug>` route, asset serving and the TLS/ACME/SNI mechanics are an
// ACCEPTED parity break — while every module-facing record, port, refusal name and status shape stays required.
//
// **CORRECTION THE REVIEW OWED** (`D-633`): the review spoke of keeping `DoorAuthority`/`CallerClass` closed. Electron has
// no such union — its authority is `InvocationCaller`'s `kind`/`transport` plus each door's own declaration — so the
// requirement is discharged by NOT introducing one: the public viewer's authority class below is its own closed literal
// and never widens a module door.
import type { Refusal } from './refusal.js'

/** **AN ANSWER, NEVER A THROW** (`D-105`): every port below answers its value or a refusal naming the arm. */
export type AstralAnswer<T> = T | Refusal

/** **A PLAIN JSON VALUE** as the parity corpus means it: no `undefined` in a member, no class instance, no prototype. */
export type AstralJson =
  | string
  | number
  | boolean
  | null
  | readonly AstralJson[]
  | { readonly [key: string]: AstralJson }

/** Every record below is version 1 until a parity decision says otherwise. */
export const ASTRAL_SCHEMA_VERSION = 1 as const

/** **THE RECEIPT A CONTENT WRITE ANSWERS** — the storage receipt's shape, structurally, so this file imports nothing. */
export interface AstralReceipt {
  readonly receiptId: string
  readonly at: number
  readonly digest?: string
}

/** **WHO A STORE OR CREDENTIAL OPERATION SPEAKS FOR** — a verified module invocation, or the host's own subsystem. */
export interface AstralVerifiedCaller {
  readonly callerClass: 'operator' | 'module' | 'viewer'
  readonly principalRef: string
  readonly moduleName?: string
  readonly requestId?: string
}

export interface AstralHostSubsystem {
  readonly subsystem: string
  readonly requestId?: string
}

/** The two context arms a content-store operation carries: a verified caller, or the host acting for itself. */
export type ContentStoreContext = AstralVerifiedCaller | AstralHostSubsystem

/** **THE CLOSED VISIBILITY VOCABULARY** (D-37 follow-up): omitted means `public`; any other value is
 *  `content-store-malformed`/`value-not-admitted` and never a third arm. */
export type ContentVisibility = 'public' | 'authenticated'

/** **A HOSTED UNIT** (canonical `HostedUnitMetadata`): the unit the module authored and the host publishes. `state` is the
 *  unit's own lifecycle; `visibility` the viewer gate above; both are values the store validates, never free text. */
export interface HostedUnitMetadata {
  readonly schemaVersion: 1
  readonly unitId: string
  readonly slug: string
  readonly title: string
  readonly state: 'draft' | 'published' | 'unpublished' | 'deleted'
  readonly revision: number
  readonly contentHash: string
  readonly sourceTool: string
  readonly updatedAt: number
  readonly version: number
  readonly presentationRef?: string
  readonly publishedAt?: number
  readonly deletedAt?: number
  readonly publicHost?: string
  readonly sourceModule?: string
  readonly visibility?: ContentVisibility
}

/** **ONE ASSET OF ONE UNIT** (canonical `ContentAssetMetadata`): the digest is the CAS key, the size the bound, and the
 *  path a REFUSED jail (`content-store-path-refused`) — never a host path. */
export interface ContentAssetMetadata {
  readonly schemaVersion: 1
  readonly assetId: string
  readonly unitId: string
  readonly unitSlug: string
  readonly assetPath: string
  readonly contentType: string
  readonly sizeBytes: number
  readonly contentDigest: string
  readonly state: 'committed' | 'withdrawn' | 'quarantined'
  readonly createdAt: number
  readonly updatedAt: number
  readonly version: number
  readonly visibility?: ContentVisibility
  readonly cacheControl?: string
  readonly sourceModule?: string
  readonly ownerAuthorityId?: string
  readonly unitRevision?: number
  readonly requestId?: string
  readonly quarantineRef?: string
}

/** **THE PRESENTATION THE PROJECTION RENDERS** (canonical `PublicPresentationConfig`): a MODE and, at most, token
 *  references — never raw HTML, never a script, never a link (`public-presentation-refused`). */
export interface PublicPresentationConfig {
  readonly schemaVersion: 1
  readonly unitId: string
  readonly mode: 'graph' | 'document' | 'list'
  readonly version: number
  readonly updatedAt: number
  readonly themeTokens?: Readonly<Record<string, string>>
  readonly layoutRef?: string
  readonly allowedNodeKinds?: readonly string[]
  readonly sanitizerGrammarVersion?: string
  readonly updatedBy?: string
}

/** **ONE ASSET WRITE** (canonical `ContentAssetWriteRequest`): the bytes are the body, the digest the CAS key when the
 *  author supplies it, and the path is judged by the jail before anything is written. */
export interface ContentAssetWriteRequest {
  readonly schemaVersion: 1
  readonly unitId: string
  readonly unitSlug: string
  readonly assetPath: string
  readonly contentType: string
  readonly bytes: Uint8Array
  readonly contentDigest?: string
  readonly visibility?: ContentVisibility
  readonly cacheControl?: string
  readonly sourceModule?: string
  readonly requestId?: string
}

/** **THE PUBLIC VIEWER'S AUTHENTICATED REF** (canonical `AuthenticatedPublicViewerRef`): what a validated OIDC claim set
 *  becomes. Roles and scopes are the PUBLIC host's, and no arm of them reaches the operator gate. */
export interface AuthenticatedPublicViewerRef {
  readonly principalRef: string
  readonly issuer: string
  readonly subject: string
  readonly roles: readonly string[]
  readonly scopes: readonly string[]
  readonly expiresAt: number
}

/** **WHAT A PUBLIC REQUEST IS ASKED AS**: the host, the request, and either a guest session or a validated viewer. The
 *  authority literal is CLOSED and this file adds no third arm (`D-633`). */
export interface PublicViewerContext {
  readonly schemaVersion: 1
  readonly publicHost: string
  readonly requestId: string
  readonly authority: 'guest' | 'authenticated-viewer'
  readonly guestSession?: GuestSession
  readonly viewer?: AuthenticatedPublicViewerRef
}

/** **A GUEST SESSION** (canonical `GuestSession`): in memory only, never a durable root, never a `DoorAuthority` arm. */
export interface GuestSession {
  readonly schemaVersion: 1
  readonly guestSessionId: string
  readonly authorityClass: 'guest'
  readonly tokenHash: string
  readonly publicHost: string
  readonly createdAt: number
  readonly expiresAt: number
  readonly lastSeenAt: number
  readonly state: 'active' | 'revoked' | 'expired'
  readonly version: number
  readonly rotatedFromTokenHash?: string
  readonly rotatedAt?: number
  readonly revokedAt?: number
  readonly ipHash?: string
  readonly requestId?: string
}

/** **A PUBLIC VIEWER SESSION** (canonical `PublicViewerSession`): the token is a ONE-WAY HASH here; the raw token is never
 *  persisted, returned or logged. */
export interface PublicViewerSession {
  readonly schemaVersion: 1
  readonly viewerSessionId: string
  readonly principalRef: string
  readonly issuer: string
  readonly subject: string
  readonly publicHost: string
  readonly roles: readonly string[]
  readonly scopes: readonly string[]
  readonly tokenHash: string
  readonly createdAt: number
  readonly expiresAt: number
  readonly lastSeenAt: number
  readonly state: 'active' | 'revoked' | 'expired'
  readonly version: number
  readonly rotatedFromTokenHash?: string
  readonly rotatedAt?: number
  readonly revokedAt?: number
  readonly ipHash?: string
  readonly requestId?: string
}

/** **THE SINGLE-USE AUTHORIZATION STATE** (canonical `PublicViewerAuthState`): hashes only, in memory only, consumed once. */
export interface PublicViewerAuthState {
  readonly schemaVersion: 1
  readonly stateId: string
  readonly stateHash: string
  readonly nonceHash: string
  readonly codeChallenge: string
  readonly codeChallengeHash: string
  readonly verifierHash: string
  readonly browserSessionKey: string
  readonly providerId: string
  readonly returnPath: string
  readonly createdAt: number
  readonly expiresAt: number
  readonly state: 'active' | 'consumed' | 'expired' | 'revoked'
  readonly version: number
  readonly redirectUri?: string
  readonly consumedAt?: number
  readonly revokedAt?: number
  readonly requestId?: string
}

/** **A SIGNED BUNDLE'S MANIFEST** (canonical `SignedBundleManifest`): Ed25519 only in phase 1, the publisher's PUBLIC key
 *  lives in the trust store, and the private key never enters this host. */
export interface SignedBundleManifest {
  readonly schemaVersion: 1
  readonly bundleId: string
  readonly appNamespace: string
  readonly version: string
  readonly publisherKeyId: string
  readonly signatureAlgorithm: 'ed25519'
  readonly signature: string
  readonly manifestDigest: string
  readonly artifactDigests: readonly string[]
  readonly ownedModules: readonly string[]
  readonly issuedAt?: number
  readonly description?: string
  readonly assemblyDigest?: string
  readonly minHostVersion?: string
  readonly bundleFileCount?: number
}

/** **ONE TRUSTED PUBLISHER KEY** (canonical `BundleTrustRecord`): a PUBLIC key, its namespace scope and its validity. */
export interface BundleTrustRecord {
  readonly schemaVersion: 1
  readonly publisherKeyId: string
  readonly algorithm: 'ed25519'
  readonly publicKey: string
  readonly publicKeyFormat: 'spki-pem' | 'raw-base64url'
  readonly state: 'trusted' | 'revoked'
  readonly addedAt: number
  readonly addedBy: string
  readonly version: number
  readonly label?: string
  readonly appNamespaces?: readonly string[]
  readonly notBefore?: number
  readonly notAfter?: number
  readonly revokedAt?: number
  readonly revokedBy?: string
  readonly reason?: string
}

/** **ONE INSTALL RECORD** (canonical `BundleInstallRecord`): what was verified, when, and where it stands now. */
export interface BundleInstallRecord {
  readonly schemaVersion: 1
  readonly bundleId: string
  readonly appNamespace: string
  readonly manifestDigest: string
  readonly artifactDigests: readonly string[]
  readonly publisherKeyId: string
  readonly assemblyDigest: string
  readonly verifiedAt: number
  readonly state: 'installed' | 'disabled' | 'quarantined' | 'revoked'
  readonly version: number
  readonly installedAt?: number
  readonly disabledAt?: number
  readonly revokedAt?: number
  readonly refusal?: string
  readonly commitRef?: string
}

/** **A BRIDGE TARGET** — a WIRE shape, so it carries NO `schemaVersion` (canonical, D-39 follow-up). */
export interface BridgeTarget {
  readonly targetId: string
  readonly kind: 'provident-app' | 'local-web-app'
  readonly label?: string
}

/** The bridge's state machine. `offline-caching` is a WIRE value the phase-1 host REFUSES by name. */
export type BridgeState =
  | 'offline'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'failed'
  | 'disconnected'
  | 'offline-caching'

/** **A BRIDGE STATUS** — a WIRE shape, so it carries NO `schemaVersion` (canonical, D-39 follow-up). */
export interface BridgeStatus {
  readonly bridgeId: string
  readonly state: BridgeState
  readonly target: BridgeTarget
  readonly encryptedSession: boolean
  readonly staticAddress?: string
}

/** **A BRIDGE'S CONFIG RECORD** — the durable side, so it DOES carry `schemaVersion`; secrets are vault references. */
export interface BridgeConfigRecord {
  readonly schemaVersion: 1
  readonly bridgeId: string
  readonly target: BridgeTarget
  readonly remoteEndpoint: string
  readonly clientCertSecretRef: string
  readonly enabled: boolean
  readonly version: number
  readonly caCertificateSecretRef?: string
  readonly label?: string
  readonly updatedAt?: number
  readonly updatedBy?: string
  readonly encryptedSessionDisabled?: boolean
}

/** **A TOOL'S EXPOSURE METADATA** (canonical `ToolExposureMetadata`): the three booleans ARE the defaults' carriers. */
export interface ToolExposureMetadata {
  readonly schemaVersion: 1
  readonly toolName: string
  readonly mcpExposed: boolean
  readonly guiOnly: boolean
  readonly adminOnly: boolean
  readonly moduleName?: string
  readonly group?: string
  readonly scope?: string
  readonly description?: string
  readonly inputSchemaRef?: string
  readonly invocationSource?: string
}

/** **AN ADMIN ROUTE REGISTRATION** (canonical `AdminRouteRegistration`): the operator-origin surface only. */
export interface AdminRouteRegistration {
  readonly schemaVersion: 1
  readonly routeId: string
  readonly moduleName: string
  readonly path: string
  readonly methods: readonly string[]
  readonly surface: 'operator'
  readonly reauthRequired: boolean
  readonly version: number
  readonly panelId?: string
  readonly label?: string
  readonly requiredRoles?: readonly string[]
  readonly requiredScopes?: readonly string[]
  readonly auditCategory?: string
  readonly description?: string
  readonly enabled?: boolean
}

/** **AN ADMIN PANEL REGISTRATION** (canonical `AdminPanelRegistration`). */
export interface AdminPanelRegistration {
  readonly schemaVersion: 1
  readonly panelId: string
  readonly routeId: string
  readonly moduleName: string
  readonly title: string
  readonly surface: 'operator'
  readonly reauthRequired: boolean
  readonly version: number
  readonly order?: number
  readonly description?: string
  readonly requiredRoles?: readonly string[]
  readonly requiredScopes?: readonly string[]
  readonly entryRef?: string
  readonly refreshMs?: number
}

/** **THE CLOSED SCOPED-SERVICE SCOPE REGISTRY** (canonical `scopedServiceScopes`): one value, and a second needs a
 *  parity decision rather than a string. */
export type ScopedServiceScope = 'astral:push'

/** **A SCOPED SUITE CREDENTIAL** (canonical `ScopedServiceCredential`): HASH ONLY — the raw token exists once, at issue. */
export interface ScopedServiceCredential {
  readonly schemaVersion: 1
  readonly credentialId: string
  readonly tokenHash: string
  readonly toolId: string
  readonly scopes: readonly ScopedServiceScope[]
  readonly createdAt: number
  readonly version: number
  readonly expiresAt?: number
  readonly revokedAt?: number
  readonly rotatedFromCredentialId?: string
  readonly bridgeIdentityFingerprintRef?: string
  readonly label?: string
  readonly createdBy?: string
  readonly lastUsedAt?: number
  readonly requestId?: string
}

/** **THE INGESTION REQUEST** (canonical `ModuleIngestionRequest`): one closed operation, one credential reference. */
export interface ModuleIngestionRequest {
  readonly schemaVersion: 1
  readonly moduleName: string
  readonly operation: 'pushGraph'
  readonly credentialRef: {
    readonly schemaVersion: 1
    readonly credentialId: string
    readonly toolId: string
    readonly scopes: readonly ScopedServiceScope[]
  }
  readonly body: AstralJson
  readonly requestId?: string
}

/** **THE INGESTION RESULT** (canonical `ModuleIngestionResult`). */
export interface ModuleIngestionResult {
  readonly state: 'applied' | 'noop' | 'stale' | 'conflict'
  readonly revision?: number
  readonly contentHash?: string
  readonly detailRef?: string
}

/** **THE CONTENT DOOR** — `MainHalfCtx`'s ELEVENTH KEY (canonical `ContentDoor`; D-24 amended to eleven by this unit).
 *  Module-facing: the module authors units, presentations and assets; the store is the host's, and every answer is a
 *  value or a refusal. */
export interface ContentDoor {
  listUnits(query?: { cursor?: string; limit?: number }): Promise<AstralAnswer<{ items: HostedUnitMetadata[]; nextCursor?: string; complete: boolean }>>
  readUnit(unitId: string): Promise<AstralAnswer<{ metadata: HostedUnitMetadata; graph: AstralJson; presentation?: PublicPresentationConfig }>>
  writeUnit(metadata: HostedUnitMetadata, opts?: { expectedVersion?: number }): Promise<AstralAnswer<{ metadata: HostedUnitMetadata; receipt?: AstralReceipt }>>
  setPresentation(config: PublicPresentationConfig, opts?: { expectedVersion?: number }): Promise<AstralAnswer<{ config: PublicPresentationConfig; receipt?: AstralReceipt }>>
  putAsset(input: ContentAssetWriteRequest): Promise<AstralAnswer<{ metadata: ContentAssetMetadata; contentDigest: string; receipt?: AstralReceipt }>>
  listAssets(unitId: string, query?: { cursor?: string; limit?: number }): Promise<AstralAnswer<{ items: ContentAssetMetadata[]; nextCursor?: string; complete: boolean }>>
}

/** **THE CONTENT STORE'S OWN PORT** (canonical `ContentAssetStorePort`): the durable side, every verb carrying its
 *  caller context. Implemented by the content store; consumed by the host runtime and the module system. */
export interface ContentAssetStorePort {
  readUnit(unitId: string, context: ContentStoreContext): Promise<AstralAnswer<{ metadata: HostedUnitMetadata; presentation?: PublicPresentationConfig }>>
  writeUnit(metadata: HostedUnitMetadata, opts: { expectedVersion?: number; context: ContentStoreContext }): Promise<AstralAnswer<{ metadata: HostedUnitMetadata; durabilityReceipt: AstralReceipt }>>
  listUnits(query: { cursor?: string; limit?: number } | undefined, context: ContentStoreContext): Promise<AstralAnswer<{ items: HostedUnitMetadata[]; nextCursor?: string; complete: boolean }>>
  readPresentation(unitId: string, context: ContentStoreContext): Promise<AstralAnswer<PublicPresentationConfig>>
  writePresentation(config: PublicPresentationConfig, opts: { expectedVersion?: number; context: ContentStoreContext }): Promise<AstralAnswer<{ config: PublicPresentationConfig; durabilityReceipt: AstralReceipt }>>
  putAsset(input: ContentAssetWriteRequest, context: ContentStoreContext): Promise<AstralAnswer<{ metadata: ContentAssetMetadata; contentDigest: string; durabilityReceipt: AstralReceipt }>>
  readAsset(unitId: string, assetPath: string, context: ContentStoreContext): Promise<AstralAnswer<{ metadata: ContentAssetMetadata; bytes: Uint8Array }>>
  listAssets(unitId: string, query: { cursor?: string; limit?: number } | undefined, context: ContentStoreContext): Promise<AstralAnswer<{ items: ContentAssetMetadata[]; nextCursor?: string; complete: boolean }>>
  withdrawAsset(unitId: string, assetPath: string, opts: { expectedVersion?: number; context: ContentStoreContext }): Promise<AstralAnswer<{ metadata: ContentAssetMetadata; durabilityReceipt: AstralReceipt }>>
}

/** **THE PUBLIC PROJECTION'S PROVIDER** (canonical `PublicContentProviderPort`): every operation is VIEWER-GATED — a guest
 *  sees published `public` units only, an authenticated viewer may also see `authenticated`, and a hidden unit is a
 *  non-enumerating not-found rather than a title. */
export interface PublicContentProviderPort {
  listPublishedUnits(query: { cursor?: string; limit?: number } | undefined, viewer: PublicViewerContext): Promise<AstralAnswer<{ items: HostedUnitMetadata[]; nextCursor?: string; complete: boolean }>>
  readPublishedUnit(unitIdOrSlug: string, viewer: PublicViewerContext): Promise<AstralAnswer<{ metadata: HostedUnitMetadata; graph: AstralJson; presentation?: PublicPresentationConfig }>>
  readPublicPresentation(unitId: string, viewer: PublicViewerContext): Promise<AstralAnswer<PublicPresentationConfig>>
  listPublicAssets(unitId: string, viewer: PublicViewerContext): Promise<AstralAnswer<ContentAssetMetadata[]>>
}

/** **THE INGESTION PROVIDER** (canonical `ModuleIngestionProviderPort`): the module system's half of the one non-public
 *  ingestion operation. */
export interface ModuleIngestionProviderPort {
  ingest(request: ModuleIngestionRequest): Promise<AstralAnswer<ModuleIngestionResult>>
}

/** **THE BRIDGE PORT** (canonical `BridgePort`): status, connect, disconnect, and the two phase-1 absences answered by
 *  name. Firmament stays external; this host holds no phase-1 cache. */
export interface BridgePort {
  getStatus(bridgeId?: string, target?: BridgeTarget): Promise<AstralAnswer<BridgeStatus>>
  connect(target: BridgeTarget): Promise<AstralAnswer<BridgeStatus>>
  disconnect(bridgeId: string): Promise<AstralAnswer<BridgeStatus>>
  getStaticAddress(bridgeId: string): Promise<AstralAnswer<{ bridgeId: string; staticAddress: string; provisioned: boolean }>>
  getPhase1CacheStatus(bridgeId: string): Promise<AstralAnswer<never>>
}

/** **THE BUNDLE TRUST PORT** (canonical `BundleTrustPort`): public keys only. */
export interface BundleTrustPort {
  lookupPublisherKey(publisherKeyId: string, appNamespace: string): Promise<AstralAnswer<BundleTrustRecord>>
  listTrustRecords(): Promise<AstralAnswer<{ records: BundleTrustRecord[]; revision: number; digest: string }>>
}

/** **THE ADMIN ROUTE/PANEL PORT** (canonical `AdminRoutePanelPort`): registration, dispatch and the sanitized panel. */
export interface AdminRoutePanelPort {
  registerRoute(route: AdminRouteRegistration): Promise<AstralAnswer<{ registered: boolean; routeId: string }>>
  unregisterRoute(routeId: string, moduleName: string): Promise<AstralAnswer<{ unregistered: boolean }>>
  registerPanel(panel: AdminPanelRegistration): Promise<AstralAnswer<{ registered: boolean; panelId: string }>>
  unregisterPanel(panelId: string, moduleName: string): Promise<AstralAnswer<{ unregistered: boolean }>>
  listRegistrations(): Promise<AstralAnswer<{ routes: AdminRouteRegistration[]; panels: AdminPanelRegistration[] }>>
  resolveRoute(path: string, method: string): Promise<AstralAnswer<{ route: AdminRouteRegistration; panel?: AdminPanelRegistration }>>
  renderPanel(panelId: string, context: { readonly panelId: string; readonly principalRef: string; readonly requestId: string }): Promise<AstralAnswer<{ panel: AdminPanelRegistration; content: string }>>
}

/** **THE OIDC CONNECTOR'S ONE VERB** (canonical `OAuthOidcConnectorPort`): the host validates and maps claims; the
 *  connector never grants an operator/admin arm. */
export interface OAuthOidcConnectorPort {
  validate(input: {
    readonly issuer: string
    readonly audience: string
    readonly azp?: string
    readonly token: string
    readonly claims: AstralJson
    readonly nonce?: string
    readonly state?: string
    readonly pkceVerifier?: string
    readonly now: number
  }): Promise<AstralAnswer<AuthenticatedPublicViewerRef>>
}

/** **A PUBLIC COOKIE DESCRIPTOR** (canonical `cookies`): the attributes THE HOST SETS, not a browser default. */
export interface AstralCookieDescriptor {
  readonly name: string
  readonly origin: 'public'
  readonly httpOnly: true
  readonly sameSite: 'Lax' | 'Strict'
  readonly secure: 'under TLS'
  readonly path: string
  readonly domain: null
  readonly maxAge: string
}

/** **THE TWO PUBLIC COOKIES THIS HOST DEFINES** (canonical names; `Max-Age` derived from the session bound, never a
 *  literal). The app and operator cookies are NOT here: Electron has no app-origin HTTP surface, so it sets neither —
 *  `ASTRAL_PARITY_MATRIX`'s app-cookie row names that as an accepted break (`D-632`). */
export const ASTRAL_PUBLIC_COOKIES: readonly AstralCookieDescriptor[] = Object.freeze([
  {
    name: 'provident_guest_session',
    origin: 'public',
    httpOnly: true,
    sameSite: 'Lax',
    secure: 'under TLS',
    path: '/',
    domain: null,
    maxAge: 'floor(guest.sessionTtlMs/1000)',
  },
  {
    name: 'provident_public_viewer_session',
    origin: 'public',
    httpOnly: true,
    sameSite: 'Lax',
    secure: 'under TLS',
    path: '/',
    domain: null,
    maxAge: 'floor(viewer.sessionTtlMs/1000)',
  },
] as const)

/** **THE CLOSED SCOPE REGISTRY** (canonical `scopedServiceScopes`). */
export const ASTRAL_SCOPED_SERVICE_SCOPES: readonly ScopedServiceScope[] = Object.freeze(['astral:push'] as const)

/** **THE PROFILE ENTRIES THE PARITY SET ADDS** (canonical `profileLayout.entries`, filtered to the surfaces this host
 *  places). The TLS certificate layout's own entries are the listener exception's and are NOT placed (`D-632`), which is
 *  why this list stops at the bundle trust store's file. */
export const ASTRAL_PROFILE_ENTRIES: readonly string[] = Object.freeze([
  'content/',
  'content/units/',
  'content/assets/',
  'content/presentation/',
  'content/quarantine/',
  'module-artifacts/bundles/',
  'module-artifacts/bundles/<appNamespace>/<bundleId>/',
  'module-artifacts/quarantine/',
  'provident-bundle-trust.json',
] as const)

/** **THE PARITY CENSUS'S BOUNDS** (canonical `limits.json`, the nine groups this host's surfaces read). Every number is
 *  the canonical default, copied once; a change upstream is a parity decision and a new reading here. */
export const ASTRAL_LIMITS = Object.freeze({
  public: Object.freeze({
    maxRequestBytes: 1048576,
    maxResponseBytes: 4194304,
    maxSlugBytes: 128,
    maxPathBytes: 1024,
    maxPathDepth: 16,
    maxAssetBytes: 4194304,
    maxUnitBytes: 67108864,
    maxAssetsPerUnit: 512,
    maxContentTypeBytes: 128,
    maxRenderBytes: 4194304,
    renderTimeoutMs: 10000,
    maxPresentationBytes: 65536,
    allowedHostsMax: 64,
    maxConcurrentRequests: 128,
    requestsPerSecPerIp: 100,
    rateBurst: 200,
    assetCacheMaxAgeSec: 86400,
  }),
  guest: Object.freeze({
    sessionTtlMs: 3600000,
    sessionIdleTtlMs: 900000,
    sessionRotationIntervalMs: 900000,
    sessionMaxActive: 1024,
    sessionMaxPerIp: 64,
    sessionOutstandingMax: 1,
    sessionIssueRatePerMinutePerIp: 60,
    sessionIssueBurst: 120,
    requestsPerSecPerSession: 50,
    rateBurst: 100,
    sessionStoreMaxBytes: 4194304,
    sessionRecordMaxBytes: 16384,
    sweepIntervalMs: 60000,
    sweepLimitMax: 256,
  }),
  viewer: Object.freeze({
    sessionTtlMs: 3600000,
    sessionIdleTtlMs: 900000,
    sessionRotationIntervalMs: 900000,
    sessionMaxActive: 1024,
    sessionMaxPerHost: 64,
    sessionOutstandingMax: 1,
    sessionIssueRatePerMinutePerIp: 60,
    sessionIssueBurst: 120,
    requestsPerSecPerSession: 50,
    rateBurst: 100,
    sessionStoreMaxBytes: 4194304,
    sessionRecordMaxBytes: 16384,
    sweepIntervalMs: 60000,
    sweepLimitMax: 256,
    claimMaxBytes: 16384,
  }),
  bundle: Object.freeze({
    maxBundleBytes: 67108864,
    maxManifestBytes: 1048576,
    maxSignatureBytes: 65536,
    maxArtifacts: 256,
    maxFiles: 4096,
    maxPathBytes: 1024,
    maxPathDepth: 16,
    maxAppNamespaceBytes: 128,
    maxPublisherKeys: 256,
    maxTrustRecords: 256,
    trustStoreMaxBytes: 1048576,
    verifyTimeoutMs: 30000,
    installRatePerMinute: 10,
  }),
  bridge: Object.freeze({
    connectTimeoutMs: 15000,
    handshakeTimeoutMs: 10000,
    keepaliveIntervalMs: 30000,
    keepaliveTimeoutMs: 90000,
    reconnectBackoffMinMs: 1000,
    reconnectBackoffMaxMs: 60000,
    reconnectJitterRatio: 0.2,
    reconnectMaxAttempts: 10,
    maxTargets: 16,
    maxMessageBytes: 1048576,
    maxQueuedFrames: 256,
    maxStaticAddressBytes: 512,
    certRefreshIntervalMs: 300000,
  }),
  admin: Object.freeze({
    maxRoutes: 64,
    maxPanels: 64,
    maxRoutesPerModule: 16,
    maxPanelsPerModule: 8,
    routeMaxPathBytes: 256,
    routeMaxMethods: 8,
    panelMaxBytes: 262144,
    panelRegistrationMaxBytes: 65536,
    panelRenderTimeoutMs: 5000,
    routeRatePerMinute: 120,
    panelMaxSections: 64,
  }),
  contentStore: Object.freeze({
    maxAssetBytes: 4194304,
    maxUnitBytes: 67108864,
    maxAssetsPerUnit: 512,
    maxHostedUnits: 10000,
    maxPathBytes: 1024,
    maxPathDepth: 16,
    maxSegmentBytes: 255,
    maxListingEntries: 10000,
    maxListingBytes: 2097152,
    maxContentTypeBytes: 128,
    maxUnitMetadataBytes: 1048576,
    writeRatePerSec: 50,
    writeBurst: 100,
    globalTempMaxBytes: 16777216,
    perUnitTempMaxBytes: 8388608,
    quotaPolicy: 'none-monitored',
    usageReportIntervalMs: 300000,
    usageAlertBytes: 1073741824,
    freeSpaceReserveBytes: 268435456,
    optionalQuotaBytes: 0,
  }),
  scopedService: Object.freeze({
    tokenMinBytes: 32,
    tokenMaxBytes: 512,
    maxCredentials: 1024,
    credentialRecordMaxBytes: 8192,
    defaultLifetimeMs: 2592000000,
    maxLifetimeMs: 7776000000,
    provisionRatePerMinute: 30,
  }),
  ingest: Object.freeze({
    maxRequestBytes: 1048576,
    maxResponseBytes: 1048576,
    timeoutMs: 15000,
    maxConcurrentRequests: 64,
    requestsPerSecPerCredential: 50,
    rateBurst: 100,
  }),
  fileAccess: Object.freeze({
    maxEventBytes: 4096,
    logMaxEntries: 10000,
    logMaxBytes: 8388608,
    checkpointIntervalEvents: 1000,
    reconstructionPageEntries: 500,
    maxEventsPerModulePerSec: 100,
    maxEventsPerModuleBurst: 200,
  }),
  auth: Object.freeze({
    reauthFreshnessMs: 300000,
    oidcStateTtlMs: 600000,
    oidcNonceTtlMs: 600000,
    clockSkewMaxMs: 60000,
  }),
} as const)

/** **THE PARITY SET'S FAULT POINTS** (canonical `faultPoints`, filtered to the surfaces THIS host implements): the named
 *  instants a battery — or a later injection seam — may stand at, one per arm, and never a free-form label. The listener and
 *  TLS points are absent with the listener (`D-632`). */
export const ASTRAL_FAULT_POINTS: readonly string[] = Object.freeze([
  'admin.before-panel-register',
  'admin.before-panel-render',
  'admin.before-route-dispatch',
  'admin.before-route-register',
  'auth.before-guest-session-issue',
  'auth.before-guest-session-revoke',
  'auth.before-guest-session-rotate',
  'auth.before-public-viewer-session-issue',
  'auth.before-public-viewer-session-rotate',
  'auth.before-public-viewer-session-revoke',
  'auth.before-scoped-credential-provision',
  'auth.before-scoped-credential-revoke',
  'auth.before-scoped-credential-rotate',
  'bridge.after-connect',
  'bridge.after-disconnect',
  'bridge.after-state-transition',
  'bridge.before-connect',
  'bridge.before-disconnect',
  'bridge.before-state-transition',
  'bundle.after-artifact-write',
  'bundle.after-verify-before-commit',
  'bundle.before-artifact-write',
  'bundle.before-verify',
  'content.after-asset-commit',
  'content.before-asset-commit',
  'content.before-quarantine-rename',
  'host.before-ingestion-dispatch',
  'public.after-projection-render',
  'public.before-asset-serve',
  'public.before-projection-render',
] as const)

/** **ONE ROW OF THE PARITY MATRIX.** `parity` means module-facing and REQUIRED; `exception` means a host-surface
 *  difference this corpus names (never a silent gap); `open` means the operator has not settled it yet. */
export interface AstralParityRow {
  readonly area: string
  readonly reading: 'parity' | 'exception' | 'open'
  readonly surface: string
  readonly stillRequired: string
}

/** **THE PARITY MATRIX** (FR-PROVIDENT-ELECTRON-01's twelve areas). The exception rows are the WHOLE of this host's
 *  parity breaks: the public HTTP listener and serving surface (`D-632`), the TLS/ACME/SNI mechanics behind it, and the
 *  app/operator cookies that only exist on an app-origin HTTP surface. The admin transport row stays `open` until Stage G. */
export const ASTRAL_PARITY_MATRIX: readonly AstralParityRow[] = Object.freeze([
  {
    area: 'shared contracts/census',
    reading: 'parity',
    surface: 'records, ports, cookie descriptors, bounds, profile entries and refusal names in this file',
    stillRequired: 'the whole file; `MainHalfCtx` carries the eleventh door',
  },
  {
    area: 'content store',
    reading: 'parity',
    surface: 'binary `content/` store, digest/CAS, atomic writes, path jail, file-access events, reconstruction',
    stillRequired: 'Stage B',
  },
  {
    area: 'content door and visibility',
    reading: 'parity',
    surface: '`ContentDoor` on every main half; `public`/`authenticated` gate',
    stillRequired: 'the door answers `content-store-unavailable` until Stage B lands the store',
  },
  {
    area: 'scoped credentials and ingestion',
    reading: 'parity',
    surface: 'hash-only credential store, Bearer and bridge-mTLS equivalence, non-public `pushGraph` ingestion',
    stillRequired: 'Stage C',
  },
  {
    area: 'guest and viewer sessions',
    reading: 'parity',
    surface: 'guest session, viewer auth state/session/cookies, OIDC claim mapping',
    stillRequired: 'Stage D; no operator arm is ever reachable from them',
  },
  {
    area: 'signed bundles',
    reading: 'parity',
    surface: 'Ed25519 manifest/trust/install records, assembly identity, quarantine, operator/stdio-only installer',
    stillRequired: 'Stage E; the host holds public keys only',
  },
  {
    area: 'host bridge',
    reading: 'parity',
    surface: '`BridgePort` status/connect/disconnect, outbound mTLS by vault reference',
    stillRequired: 'Stage F; no phase-1 cache',
  },
  {
    area: 'tool exposure and admin registry',
    reading: 'parity',
    surface: 'exposure metadata and filtering, admin route/panel registry, re-auth and CSRF',
    stillRequired: 'Stage G',
  },
  {
    area: 'admin transport',
    reading: 'open',
    surface: 'the operator-origin HTTP route',
    stillRequired: 'the operator has not settled IPC/settings-panel dispatch versus a route; the registry contract is parity either way',
  },
  {
    area: 'public host configuration',
    reading: 'parity',
    surface: 'naming, validation, precedence and a secret-free status shape',
    stillRequired: 'Stage G; the LISTENER is the exception below',
  },
  {
    area: 'public HTTP serving',
    reading: 'exception',
    surface: 'no public origin, no `GET /<slug>`, no asset serving, no rate/concurrency arm at a listener',
    stillRequired: 'the projection contract, sanitizer, visibility gate and `PublicContentProviderPort` (Stage B); `D-632`',
  },
  {
    area: 'TLS/ACME/SNI and trusted proxy',
    reading: 'exception',
    surface: 'no certificate lifecycle, no SNI swap, no ACME order, no proxy trust decision at a listener',
    stillRequired: 'the shared config/status types and the refusal names above, published even though nothing binds (`D-632`)',
  },
  {
    area: 'app and operator cookies',
    reading: 'exception',
    surface: 'no `provident_app_session`, no `provident_operator_admin`: Electron has no app-origin HTTP surface',
    stillRequired: 'the window/OS session remains the app authority; the public cookies above are still defined (`D-632`)',
  },
] as const)

/** **THE ABSENT ARM: A HOST THAT PLACES NO CONTENT STORE** (`D-633`). A fixture, or a build before Stage B, still resolves
 *  the door and refuses every verb `content-store-unavailable` — an absence named by a value, never an inert member and
 *  never a fabricated root (`D-129`'s rule at this door). */
export function unavailableContentDoor(moduleName: string): ContentDoor {
  const refuse = (verb: string): Refusal => ({
    status: 'refused',
    reason: 'content-store-unavailable',
    subject: moduleName,
    message: `the host serves no content store, so '${verb}' is not placed`,
  })
  return {
    listUnits: async () => refuse('listUnits'),
    readUnit: async () => refuse('readUnit'),
    writeUnit: async () => refuse('writeUnit'),
    setPresentation: async () => refuse('setPresentation'),
    putAsset: async () => refuse('putAsset'),
    listAssets: async () => refuse('listAssets'),
  }
}
