// src/shared/module-manifest.ts — **THE PUBLISHED MANIFEST CONTRACT** (FR-20 §1a; `D-536`).
//
// WHY THIS FILE EXISTS. A downstream app authors modules against this foundation's manifest
// types, but `src/shared/types.ts` is an internal module: it also carries the IPC/MCP
// envelope (`DispatchRequest`, `RpcMethod`, the `IPC_*` constants) and its declaration closure
// is only dependency-free by accident. FR-20 §1a asks for ONE published leaf that re-exports
// the manifest block and nothing else, so a consumer can `import type … from
// 'provident-electron/types'` without vendoring a structural copy (the drift the consumer's
// generated vendor had already paid for twice).
//
// THE CONTRACT IS THE RE-EXPORT LIST BELOW, AND `tests/unit/module-manifest.test.ts` PINS IT:
// a name added to `types.ts`/`tiles.ts` is not published until it appears here, and a name
// here that the source no longer declares fails by name. `tsconfig.publish.json` emits the
// closure to `dist/types/`; `scripts/check-published-types.mjs` refuses a declaration that
// imports `provident-ssr`, `provident-storeroom`, `package.json` or a `node:` builtin — the
// dependency-free half of FR-20 A2, checked at build time rather than discovered at compile
// time (the consumer paid that bill once already).
//
// WHAT IS DELIBERATELY ABSENT. The IPC/MCP envelope, the renderer/main wiring types and
// `module-contract.ts` (which imports `provident-ssr`'s `HandlerContext`). A consumer that
// needs the wire surface reads the foundation's own docs; the published unit is the manifest.
export type {
  ModuleAppDeclaration,
  ModuleCapabilities,
  ModuleCoeffects,
  ModuleDependency,
  ModuleDialogueDeclaration,
  ModuleFamilyDeclaration,
  ModuleGroupDeclaration,
  ModuleListenerDeclaration,
  ModuleLoadingDeclaration,
  ModuleManifest,
  ModulePublicToolDeclaration,
  ModuleRequires,
  CapabilityPolicyRequest,
  ModuleServiceDeclaration,
  ModuleServiceLifecycle,
  ModuleServiceReady,
  ServiceCwd,
  ModuleSettingsDeclaration,
  ModuleStorageDeclaration,
  ModuleStyleDeclaration,
  PaneConstraintDeclaration,
  PaneDeclaration,
  TabTemplateDeclaration,
  ZoneDeclaration,
  KeyDeclaration,
} from './types.js'

// The auth block is part of a manifest's `capabilities.auth` (`D-567`), so the published unit
// carries the declaration too. `auth.ts` is pure (type-only imports), so the closure stays clean.
export type {
  AuthProviderDeclaration,
  AuthProviderMode,
  AuthSurfaceKind,
  BuiltinRole,
  LocalProviderKind,
  ModuleAuthDeclaration,
  ModuleRoleDeclaration,
  RoleGate,
  RoleId,
} from './auth.js'

// The tile tree is part of a manifest's `capabilities.tiles` (`D-510`), so the published unit
// carries the declaration too. `tiles.ts` is pure (no imports), so the closure stays clean.
export type { TileAxis, TileDeclaration, TileKind } from './tiles.js'

// **THE ASTRAL–FIRMAMENT PARITY CENSUS** (FR-PROVIDENT-ELECTRON-01, `D-633`): a module authors content units, exposure
// metadata and admin registrations against these records and ports, so a consumer that is asked to write one against this
// foundation must be able to name the type it writes. The file imports only `refusal.ts` (which imports nothing), and its
// two FROZEN TABLES and its absent-arm factory are runtime values a type-only leaf does not carry — the numbers live in
// `docs/guides/astral-parity.md` and in the source.
export type {
  AdminPanelRegistration,
  AdminRoutePanelPort,
  AdminRouteRegistration,
  AstralAnswer,
  AstralCookieDescriptor,
  AstralHostSubsystem,
  AstralJson,
  AstralParityRow,
  AstralReceipt,
  AstralVerifiedCaller,
  AuthenticatedPublicViewerRef,
  BridgeConfigRecord,
  BridgePort,
  BridgeState,
  BridgeStatus,
  BridgeTarget,
  BundleInstallRecord,
  BundleTrustPort,
  BundleTrustRecord,
  ContentAssetMetadata,
  ContentAssetStorePort,
  ContentAssetWriteRequest,
  ContentDoor,
  ContentStoreContext,
  ContentVisibility,
  GuestSession,
  HostedUnitMetadata,
  ModuleIngestionProviderPort,
  ModuleIngestionRequest,
  ModuleIngestionResult,
  OAuthOidcConnectorPort,
  PublicContentProviderPort,
  PublicPresentationConfig,
  PublicViewerAuthState,
  PublicViewerContext,
  PublicViewerSession,
  ScopedServiceCredential,
  ScopedServiceScope,
  SignedBundleManifest,
  ToolExposureMetadata,
} from './astral-contracts.js'
