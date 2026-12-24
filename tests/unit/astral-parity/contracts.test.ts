// tests/unit/astral-contracts/census.test.ts — **THE ASTRAL–FIRMAMENT PARITY CENSUS** (FR-PROVIDENT-ELECTRON-01; `D-633`).
//
// These rows pin the SOURCE side of Stage A: the records/ports/limits/cookies/refusal names the parity corpus publishes,
// the parity matrix that names this host's ONE accepted break (`D-632`), and the eleventh `MainHalfCtx` key's absent arm.
// UNMARKED and GATING (`D-40`): the file was authored after the rework sweep, and every answer it reads is a value.
//
// WHAT IS NOT HERE: no content store, no credential store, no session store, no installer, no bridge. Stage A is a census;
// a row that needed a subsystem would be a Stage B–G row.
import { describe, expect, it } from 'vitest'

import {
  ASTRAL_FAULT_POINTS,
  ASTRAL_LIMITS,
  ASTRAL_PARITY_MATRIX,
  ASTRAL_PROFILE_ENTRIES,
  ASTRAL_PUBLIC_COOKIES,
  ASTRAL_SCOPED_SERVICE_SCOPES,
  unavailableContentDoor,
} from '../../../src/shared/astral-contracts.js'
import { activate } from '../../../src/main/modules/activation.js'
import type { ContentDoor } from '../../../src/shared/astral-contracts.js'
import type { LoadedModule } from '../../../src/main/modules/loader.js'
import type { ModuleHost, Refusal, RefusalName } from '../../../src/shared/module-contract.js'

const refusalOf = (answer: unknown): Refusal => {
  const held = answer as Refusal
  if (held.status !== 'refused') throw new Error(`expected a refusal, got ${JSON.stringify(answer)}`)
  return held
}

/** **THE PARITY SET'S REFUSAL NAMES**, typed against the closed union so a name the union drops fails THE TYPECHECK, and
 *  counted at run time so a name silently absorbed into an existing family fails HERE (`D-105`'s one-vocabulary rule). */
const PARITY_REFUSALS: readonly RefusalName[] = [
  'admin-auth-required',
  'admin-forbidden',
  'admin-origin-required',
  'admin-panel-invalid',
  'admin-panel-unknown',
  'admin-required',
  'admin-route-collision',
  'admin-route-invalid',
  'admin-route-unknown',
  'panel-unreachable',
  're-auth-required',
  'csrf-refused',
  'auth-required',
  'scope-insufficient',
  'scope-invalid',
  'token-scope-invalid',
  'unknown-credential',
  'invalid-credentials',
  'security-malformed',
  'origin-spoof-forbidden',
  'content-store-malformed',
  'content-store-unknown',
  'content-store-unavailable',
  'content-store-withdrawn',
  'content-store-path-refused',
  'content-store-body-refused',
  'content-store-limit-refused',
  'content-store-type-refused',
  'content-store-failed',
  'content-store-version-conflict',
  'public-presentation-refused',
  'public-route-reserved',
  'public-slug-refused',
  'public-surface-unavailable',
  'host-origin-refused',
  'host-origin-required',
  'guest-session-invalid',
  'guest-session-expired',
  'guest-session-revoked',
  'guest-session-refused',
  'guest-authority-forbidden',
  'oidc-claim-refused',
  'oidc-state-mismatch',
  'bundle-malformed',
  'bundle-limit-refused',
  'bundle-signature-invalid',
  'bundle-publisher-untrusted',
  'bundle-digest-mismatch',
  'bundle-namespace-refused',
  'bundle-assembly-mismatch',
  'bundle-version-conflict',
  'bundle-install-refused',
  'bridge-target-invalid',
  'bridge-target-unknown',
  'bridge-id-unknown',
  'bridge-state-refused',
  'bridge-connect-failed',
  'bridge-auth-failed',
  'bridge-static-address-unavailable',
  'bridge-cache-unsupported',
  'tool-metadata-malformed',
  'tool-exposure-conflict',
  'config-invalid',
  'tls-required',
  'tls-certificate-unavailable',
  'tls-domain-conflict',
  'tls-acme-failed',
  'trusted-proxy-refused',
  'secret-ref-invalid',
  'secret-ref-refused',
  'render-content-refused',
  'render-style-refused',
  'render-url-refused',
  'value-not-admitted',
  'value-polluted',
  // **THE INGESTION ROUTE'S SEVEN** (`D-637`): the non-public operation's own bounds and dispatch arms.
  'channel-payload-invalid',
  'channel-payload-oversize',
  'channel-method-unknown',
  'channel-method-forbidden',
  'channel-timeout',
  'channel-busy',
  'channel-rate-limited',
]

const HOST: ModuleHost = {
  store: {} as never,
  appVersion: () => '0.0.0',
  sendRegistration: () => undefined,
  log: () => undefined,
}

const moduleOf = (entry: string): LoadedModule => ({
  manifest: { name: 'ac-mod', version: '1.0.0', capabilities: {}, entry },
  origin: 'source',
  text: entry,
})

describe('astral-contracts · the parity census (`D-633`)', () => {
  it('AC-1 · THE MATRIX IS THE TWELVE AREAS PLUS THE ADMIN-TRANSPORT QUESTION — three named exceptions, one open row, and every row still says what is required', () => {
    expect(ASTRAL_PARITY_MATRIX.length, 'thirteen rows: nine parity, three exceptions, one open').toBe(13)
    const exceptions = ASTRAL_PARITY_MATRIX.filter((row) => row.reading === 'exception').map((row) => row.area)
    expect(exceptions, 'the operator’s 2026-12-24 answer (`D-632`) is these three and no fourth — no silent exception').toEqual([
      'public HTTP serving',
      'TLS/ACME/SNI and trusted proxy',
      'app and operator cookies',
    ])
    expect(ASTRAL_PARITY_MATRIX.filter((row) => row.reading === 'open').map((row) => row.area), 'the admin TRANSPORT is the one unsettled question; its registry contract is parity either way').toEqual(['admin transport'])
    for (const row of ASTRAL_PARITY_MATRIX) {
      expect(row.stillRequired, `${row.area} names what lands even when its surface is excepted`).not.toBe('')
    }
    const projection = ASTRAL_PARITY_MATRIX.find((row) => row.area === 'public HTTP serving')
    expect(projection?.stillRequired, 'the serving break cannot mask the projection contract, the sanitizer or the gate').toContain('PublicContentProviderPort')
  })

  it('AC-2 · THE TWO PUBLIC COOKIES ARE THE CANONICAL NAMES WITH THE CANONICAL ATTRIBUTES — HttpOnly, Lax, `/`, no domain, and a Max-Age DERIVED from the session bound', () => {
    expect(ASTRAL_PUBLIC_COOKIES.map((cookie) => cookie.name)).toEqual(['provident_guest_session', 'provident_public_viewer_session'])
    for (const cookie of ASTRAL_PUBLIC_COOKIES) {
      expect(cookie).toMatchObject({ origin: 'public', httpOnly: true, sameSite: 'Lax', secure: 'under TLS', path: '/', domain: null })
      expect(cookie.maxAge, 'a literal second count would be a second authority beside the bound').toMatch(/^floor\((guest|viewer)\.sessionTtlMs\/1000\)$/u)
    }
  })

  it('AC-3 · THE SCOPE REGISTRY IS CLOSED AT `astral:push` — one value, and a second needs a parity decision', () => {
    expect(ASTRAL_SCOPED_SERVICE_SCOPES).toEqual(['astral:push'])
  })

  it('AC-4 · THE BOUNDS ARE THE CANONICAL DEFAULTS across the nine groups this host reads — and `tls.*` is ABSENT, the listener being the named exception', () => {
    expect(Object.keys(ASTRAL_LIMITS)).toEqual(['public', 'guest', 'viewer', 'bundle', 'bridge', 'admin', 'contentStore', 'scopedService', 'ingest', 'fileAccess', 'auth'])
    expect(ASTRAL_LIMITS.contentStore.maxAssetBytes, 'contentStore.maxAssetBytes').toBe(4_194_304)
    expect(ASTRAL_LIMITS.contentStore.maxUnitBytes, 'contentStore.maxUnitBytes').toBe(67_108_864)
    expect(ASTRAL_LIMITS.contentStore.maxAssetsPerUnit, 'contentStore.maxAssetsPerUnit').toBe(512)
    expect(ASTRAL_LIMITS.contentStore.quotaPolicy, 'a policy string is carried, not invented').toBe('none-monitored')
    expect(ASTRAL_LIMITS.public.maxSlugBytes, 'public.maxSlugBytes').toBe(128)
    expect(ASTRAL_LIMITS.public.renderTimeoutMs, 'public.renderTimeoutMs').toBe(10_000)
    expect(ASTRAL_LIMITS.guest.sessionTtlMs, 'guest.sessionTtlMs').toBe(3_600_000)
    expect(ASTRAL_LIMITS.viewer.claimMaxBytes, 'viewer.claimMaxBytes').toBe(16_384)
    expect(ASTRAL_LIMITS.bundle.maxBundleBytes, 'bundle.maxBundleBytes').toBe(67_108_864)
    expect(ASTRAL_LIMITS.bundle.verifyTimeoutMs, 'bundle.verifyTimeoutMs').toBe(30_000)
    expect(ASTRAL_LIMITS.bridge.connectTimeoutMs, 'bridge.connectTimeoutMs').toBe(15_000)
    expect(ASTRAL_LIMITS.bridge.reconnectJitterRatio, 'a ratio is a number, not a promise').toBe(0.2)
    expect(ASTRAL_LIMITS.admin.maxRoutes, 'admin.maxRoutes').toBe(64)
    expect(ASTRAL_LIMITS.scopedService.maxLifetimeMs, 'scopedService.maxLifetimeMs').toBe(7_776_000_000)
    expect(ASTRAL_LIMITS.ingest.timeoutMs, 'ingest.timeoutMs').toBe(15_000)
    expect(ASTRAL_LIMITS.fileAccess.logMaxEntries, 'fileAccess.logMaxEntries — the journal’s ring (`D-634`)').toBe(10_000)
    expect(ASTRAL_LIMITS.fileAccess.maxEventBytes, 'fileAccess.maxEventBytes').toBe(4_096)
    expect(ASTRAL_LIMITS.auth.reauthFreshnessMs, 'auth.reauthFreshnessMs — the admin dispatch’s freshness bound (`D-643`)').toBe(300_000)
    expect((ASTRAL_LIMITS as Record<string, unknown>).tls, 'no TLS bounds: nothing here binds a listener').toBeUndefined()
  })

  it('AC-5 · THE PROFILE ENTRIES ARE THE CONTENT AND BUNDLE SET — and no `tls/` root, because no certificate ever lands', () => {
    expect(ASTRAL_PROFILE_ENTRIES).toEqual([
      'content/',
      'content/units/',
      'content/assets/',
      'content/presentation/',
      'content/quarantine/',
      'module-artifacts/bundles/',
      'module-artifacts/bundles/<appNamespace>/<bundleId>/',
      'module-artifacts/quarantine/',
      'provident-bundle-trust.json',
    ])
    expect(ASTRAL_PROFILE_ENTRIES.some((entry) => entry.startsWith('tls/')), 'the listener exception reaches the profile layout too').toBe(false)
  })

  it('AC-6 · EVERY PARITY REFUSAL NAME IS IN THE CLOSED UNION — 75 names, one per arm, none an alias and none a non-refusal', () => {
    expect(PARITY_REFUSALS.length).toBe(82)
    expect(new Set(PARITY_REFUSALS).size, 'a duplicate is a name doing two arms’ work').toBe(82)
    for (const name of PARITY_REFUSALS) {
      expect(name, 'a refusal is a lowercase-hyphenated value').toMatch(/^[a-z][a-z0-9-]*$/u)
    }
  })

  it('AC-9 · THE FAULT POINTS ARE THE CANONICAL NAMES THIS HOST IMPLEMENTS — one spelling per instant, and none of the listener’s', () => {
    expect(ASTRAL_FAULT_POINTS.length, 'thirty points: the six families this host placed').toBe(30)
    expect(new Set(ASTRAL_FAULT_POINTS).size, 'no instant is named twice').toBe(30)
    for (const point of ASTRAL_FAULT_POINTS) {
      expect(point, `'${point}' is a canonical family.phase`).toMatch(/^(admin|auth|bridge|bundle|content|host|public)\.(before|after|during)/u)
    }
    expect(ASTRAL_FAULT_POINTS.some((point) => point.startsWith('tls.')), 'the listener exception reaches the fault points too').toBe(false)
  })

  it('AC-7 · THE ABSENT ARM REFUSES EVERY VERB `content-store-unavailable` — the module is the subject, and nothing is fabricated', async () => {
    const door: ContentDoor = unavailableContentDoor('ac-mod')
    const answers = [
      await door.listUnits(),
      await door.readUnit('unit-1'),
      await door.writeUnit({} as never),
      await door.setPresentation({} as never),
      await door.putAsset({} as never),
      await door.listAssets('unit-1'),
    ]
    for (const answer of answers) {
      const refusal = refusalOf(answer)
      expect(refusal.reason).toBe('content-store-unavailable')
      expect(refusal.subject).toBe('ac-mod')
    }
  })

  it('AC-8 · THE ELEVENTH KEY IS ON EVERY MAIN HALF — a host that places no store hands the absent arm, and one that places a store hands ITS door', async () => {
    const entry = 'function (ctx) { globalThis.__contentDoor = ctx.content }'
    const made = activate(moduleOf(entry), HOST)
    expect(made.ok).toBe(true)
    const absent = (globalThis as { __contentDoor?: ContentDoor }).__contentDoor
    expect(refusalOf(await absent!.listUnits()).reason, 'no host store is an absence named by a value').toBe('content-store-unavailable')

    const placed = unavailableContentDoor('ac-placed')
    const withStore = activate(moduleOf(entry), { ...HOST, contentFor: () => placed })
    expect(withStore.ok).toBe(true)
    expect((globalThis as { __contentDoor?: ContentDoor }).__contentDoor, 'the host’s own door is threaded, not a copy').toBe(placed)
  })
})
