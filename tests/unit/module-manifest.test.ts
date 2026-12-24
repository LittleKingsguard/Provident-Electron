// tests/unit/module-manifest.test.ts — **THE PUBLISHED MANIFEST CONTRACT** (FR-20 §1a; `D-536`).
//
// The package now carries `types` / `exports` / `bin`, and `provident-electron/types` resolves to the emitted
// `dist/types/module-manifest.d.ts`. These rows pin the SOURCE side of that unit: the leaf re-exports exactly the
// manifest census, imports only the two dependency-free sources, and never pulls the IPC/envelope types or
// `provident-ssr`. The artifact side (no forbidden specifier in the emitted `.d.ts`) is
// `scripts/check-published-types.mjs`, run by `npm run build` — a source row cannot prove what tsc emits.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const read = (relative: string): string => readFileSync(new URL(`../../${relative}`, import.meta.url), 'utf8')

const LEAF = 'src/shared/module-manifest.ts'

/** **THE ONE CANONICAL LIST** (FR-20 §1a's requested shape, plus the tile tree `D-510` added). A name is published only
 *  when it appears here AND in the source it re-exports; a manifest member added upstream must be added here deliberately. */
const PUBLISHED = [
  'AuthProviderDeclaration',
  'AuthProviderMode',
  'AuthSurfaceKind',
  'BuiltinRole',
  'CapabilityPolicyRequest',
  'KeyDeclaration',
  'LocalProviderKind',
  'ModuleAppDeclaration',
  'ModuleAuthDeclaration',
  'ModuleCapabilities',
  'ModuleCoeffects',
  'ModuleDependency',
  'ModuleDialogueDeclaration',
  'ModuleFamilyDeclaration',
  'ModuleGroupDeclaration',
  'ModuleListenerDeclaration',
  'ModuleLoadingDeclaration',
  'ModuleManifest',
  'ModulePublicToolDeclaration',
  'ModuleRequires',
  'ModuleRoleDeclaration',
  'ModuleServiceDeclaration',
  'ModuleServiceLifecycle',
  'ModuleServiceReady',
  'ModuleSettingsDeclaration',
  'ModuleStorageDeclaration',
  'ModuleStyleDeclaration',
  'PaneConstraintDeclaration',
  'PaneDeclaration',
  'RoleGate',
  'RoleId',
  'ServiceCwd',
  'TabTemplateDeclaration',
  'TileAxis',
  'TileDeclaration',
  'TileKind',
  'ZoneDeclaration',
  // **THE ASTRAL–FIRMAMENT PARITY CENSUS** (`D-633`): forty names, one per record or port a consumer authors against.
  'AdminPanelRegistration',
  'AdminRoutePanelPort',
  'AdminRouteRegistration',
  'AstralAnswer',
  'AstralCookieDescriptor',
  'AstralHostSubsystem',
  'AstralJson',
  'AstralParityRow',
  'AstralReceipt',
  'AstralVerifiedCaller',
  'AuthenticatedPublicViewerRef',
  'BridgeConfigRecord',
  'BridgePort',
  'BridgeState',
  'BridgeStatus',
  'BridgeTarget',
  'BundleInstallRecord',
  'BundleTrustPort',
  'BundleTrustRecord',
  'ContentAssetMetadata',
  'ContentAssetStorePort',
  'ContentAssetWriteRequest',
  'ContentDoor',
  'ContentStoreContext',
  'ContentVisibility',
  'GuestSession',
  'HostedUnitMetadata',
  'ModuleIngestionProviderPort',
  'ModuleIngestionRequest',
  'ModuleIngestionResult',
  'OAuthOidcConnectorPort',
  'PublicContentProviderPort',
  'PublicPresentationConfig',
  'PublicViewerAuthState',
  'PublicViewerContext',
  'PublicViewerSession',
  'ScopedServiceCredential',
  'ScopedServiceScope',
  'SignedBundleManifest',
  'ToolExposureMetadata',
]

const reExportedNames = (text: string): string[] => {
  const names: string[] = []
  for (const match of text.matchAll(/export\s+type\s*\{([^}]*)\}/g)) {
    for (const raw of match[1].split(',')) {
      const name = raw.trim().replace(/\s+as\s+.*$/u, '')
      if (name !== '') names.push(name)
    }
  }
  return names
}

describe('the published manifest contract (FR-20 §1a)', () => {
  it('MM-1 — the leaf re-exports exactly the published census, in both directions', () => {
    const names = reExportedNames(read(LEAF)).sort()
    expect(names, 'MM-1 — a name is published only through src/shared/module-manifest.ts; add it here deliberately.').toEqual(
      [...PUBLISHED].sort(),
    )
  })

  it('MM-2 — every published name is declared by types.ts, tiles.ts or auth.ts', () => {
    const sources = read('src/shared/types.ts') + '\n' + read('src/shared/tiles.ts') + '\n' + read('src/shared/auth.ts') + '\n' + read('src/shared/astral-contracts.ts')
    for (const name of PUBLISHED) {
      expect(
        new RegExp(`export\\s+(?:interface|type|const|function|class)\\s+${name}\\b`).test(sources),
        `MM-2 — ${name} is published but neither types.ts nor tiles.ts declares it.`,
      ).toBe(true)
    }
  })

  it('MM-3 — the leaf imports only the dependency-free sources: no provident-ssr, no storeroom, no package.json, no node:', () => {
    const text = read(LEAF)
    const specifiers = [...text.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)].map((match) => match[1])
    expect(specifiers.length, 'MM-3 — the leaf must name its sources explicitly.').toBeGreaterThan(0)
    for (const specifier of specifiers) {
      expect(['./types.js', './tiles.js', './auth.js', './astral-contracts.js'], `MM-3 — ${specifier} is not part of the dependency-free closure.`).toContain(specifier)
    }
  })

  it('MM-4 — the IPC/MCP envelope is not published: the leaf never names DispatchRequest, RpcMethod or an IPC_ constant', () => {
    const code = read(LEAF)
      .split('\n')
      .filter((line) => !line.trim().startsWith('//'))
      .join('\n')
    for (const forbidden of ['DispatchRequest', 'RpcMethod', 'IPC_', 'HandlerContext']) {
      expect(code.includes(forbidden), `MM-4 — ${forbidden} belongs to the internal wire surface, not the manifest unit.`).toBe(
        false,
      )
    }
  })
})
