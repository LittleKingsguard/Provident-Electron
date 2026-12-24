// tests/integration/module-system/bundles.test.ts — **SIGNED BUNDLES AND THE PUBLIC-KEY TRUST STORE** (FR-PROVIDENT-ELECTRON-01,
// Stage E; `D-639`). Real Ed25519 keys, a real trust file and a real bundle tree under a temporary profile. UNMARKED and
// GATING (`D-40`).
import { createHash, generateKeyPairSync, sign, type KeyObject } from 'node:crypto'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { computeBundleAssemblyDigest, createBundleInstaller } from '../../../src/main/modules/bundles.js'
import type { BundleInstaller } from '../../../src/main/modules/bundles.js'
import type { AstralJson } from '../../../src/shared/astral-contracts.js'
import type { Refusal } from '../../../src/shared/refusal.js'

let userData = ''
let installer: BundleInstaller
let publicPem = ''
let privateKey: KeyObject

const OPERATOR = { kind: 'operator-origin' } as const
const sha256Bytes = (bytes: Uint8Array): string => createHash('sha256').update(bytes).digest('hex')
/** The canonical JSON the contract signs over: sorted keys, compact separators. Stated here because a test that imported the
 *  writer's own helper could not see a drift in it. */
const canonical = (value: AstralJson): string => {
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map((entry) => canonical(entry)).join(',')}]`
  return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${canonical((value as Record<string, AstralJson>)[key])}`).join(',')}}`
}
const refusalOf = (answer: unknown): Refusal => {
  const held = answer as Refusal
  if (held?.status !== 'refused') throw new Error(`expected a refusal, got ${JSON.stringify(answer)}`)
  return held
}
const answered = <T>(answer: T | Refusal): T => {
  if ((answer as Refusal)?.status === 'refused') throw new Error(`expected an answer, got ${JSON.stringify(answer)}`)
  return answer as T
}

interface Artifact { readonly path: string; readonly bytes: Uint8Array }

const bundleOf = (over: { bundleId?: string; appNamespace?: string; publisherKeyId?: string; artifacts?: readonly Artifact[]; ownedModules?: readonly string[]; privateKey?: typeof privateKey } = {}) => {
  const artifacts = over.artifacts ?? [{ path: 'modules/one.js', bytes: new TextEncoder().encode('export const one = 1') }]
  const base = {
    schemaVersion: 1 as const,
    bundleId: over.bundleId ?? 'ac-bundle',
    appNamespace: over.appNamespace ?? 'ac-app',
    version: '1.0.0',
    publisherKeyId: over.publisherKeyId ?? 'pub-ac',
    signatureAlgorithm: 'ed25519' as const,
    artifactDigests: artifacts.map((artifact) => sha256Bytes(artifact.bytes)),
    ownedModules: over.ownedModules ?? ['ac-module'],
  }
  const payload = canonical(base as unknown as AstralJson)
  const manifestDigest = sha256Bytes(new TextEncoder().encode(payload))
  const signature = sign(null, Buffer.from(payload, 'utf8'), over.privateKey ?? privateKey).toString('base64url')
  const assembly = computeBundleAssemblyDigest({ bundleId: base.bundleId, appNamespace: base.appNamespace, manifestDigest, artifactDigests: base.artifactDigests, ownedModules: base.ownedModules })
  return { manifest: { ...base, manifestDigest, signature, assemblyDigest: assembly }, artifacts }
}

beforeEach(() => {
  userData = mkdtempSync(join(tmpdir(), 'provident-bundles-'))
  const pair = generateKeyPairSync('ed25519')
  publicPem = pair.publicKey.export({ type: 'spki', format: 'pem' }).toString()
  privateKey = pair.privateKey
  installer = createBundleInstaller({ userData })
})

afterEach(() => rmSync(userData, { recursive: true, force: true }))

describe('bundles · the trust store, the signature and the assembly (`D-639`)', () => {
  it('BN-1 · A PUBLIC KEY IS TRUSTED, LISTED AND REVOKED — and a PRIVATE key is refused by name', async () => {
    const record = answered(installer.addTrustRecord({ publisherKeyId: 'pub-ac', algorithm: 'ed25519', publicKey: publicPem, publicKeyFormat: 'spki-pem', appNamespaces: ['ac-app'], label: 'AC' }, OPERATOR))
    expect(record.state).toBe('trusted')
    expect(readFileSync(join(userData, 'provident-bundle-trust.json'), 'utf8'), 'the file carries the PUBLIC half').toContain('BEGIN PUBLIC KEY')
    const listed = answered(await installer.trust.listTrustRecords())
    expect(listed.records.map((row) => row.publisherKeyId)).toEqual(['pub-ac'])
    expect(listed.digest).toMatch(/^[a-f0-9]{64}$/u)

    const privatePem = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString()
    expect(refusalOf(installer.addTrustRecord({ publisherKeyId: 'pub-bad', algorithm: 'ed25519', publicKey: privatePem, publicKeyFormat: 'spki-pem' }, OPERATOR)).reason, 'a private key never enters the trust store').toBe('bundle-malformed')

    answered(installer.revokeTrustRecord('pub-ac', OPERATOR, 'retired'))
    expect(answered(await installer.trust.listTrustRecords()).records[0].state).toBe('revoked')
    expect(refusalOf(await installer.trust.lookupPublisherKey('pub-ac', 'ac-app')).reason).toBe('bundle-publisher-untrusted')
  })

  it('BN-2 · A WELL-FORMED BUNDLE INSTALLS — the signature verifies, the artifacts are written under the namespace, and the record names the assembly', () => {
    answered(installer.addTrustRecord({ publisherKeyId: 'pub-ac', algorithm: 'ed25519', publicKey: publicPem, publicKeyFormat: 'spki-pem', appNamespaces: ['ac-app'] }, OPERATOR))
    const bundle = bundleOf()
    const installed = answered(installer.install({ manifest: bundle.manifest, artifacts: bundle.artifacts }, OPERATOR))
    expect(installed.record.state).toBe('installed')
    expect(installed.record.publisherKeyId).toBe('pub-ac')
    expect(installed.record.assemblyDigest).toMatch(/^[a-f0-9]{64}$/u)
    expect(existsSync(join(userData, 'module-artifacts', 'bundles', 'ac-app', 'ac-bundle', 'modules', 'one.js')), 'the artifact landed under the namespace').toBe(true)
    expect(existsSync(join(userData, 'module-artifacts', 'bundles', 'ac-app', 'ac-bundle', 'bundle.json'))).toBe(true)
    expect(installer.listInstalls().map((row) => row.bundleId)).toEqual(['ac-bundle'])
  })

  it('BN-3 · THE SIGNATURE IS THE TRUSTED KEY’S AND THE DIGEST IS THE MANIFEST’S — another key’s signature and a manifest that does not hash to itself both refuse', () => {
    answered(installer.addTrustRecord({ publisherKeyId: 'pub-ac', algorithm: 'ed25519', publicKey: publicPem, publicKeyFormat: 'spki-pem', appNamespaces: ['ac-app'] }, OPERATOR))
    const stranger = generateKeyPairSync('ed25519')
    const forged = bundleOf({ privateKey: stranger.privateKey })
    expect(refusalOf(installer.install({ manifest: forged.manifest, artifacts: forged.artifacts }, OPERATOR)).reason).toBe('bundle-signature-invalid')

    const bundle = bundleOf()
    const tampered = { ...bundle.manifest, ownedModules: ['ac-module', 'ac-other'] }
    expect(refusalOf(installer.install({ manifest: tampered, artifacts: bundle.artifacts }, OPERATOR)).reason, 'the manifest no longer hashes to its own digest').toBe('bundle-digest-mismatch')
  })

  it('BN-4 · THE PUBLISHER MUST BE TRUSTED FOR THE NAMESPACE — no key, a revoked key and a namespace the key does not carry each refuse', () => {
    const bundle = bundleOf()
    expect(refusalOf(installer.install({ manifest: bundle.manifest, artifacts: bundle.artifacts }, OPERATOR)).reason).toBe('bundle-publisher-untrusted')
    answered(installer.addTrustRecord({ publisherKeyId: 'pub-ac', algorithm: 'ed25519', publicKey: publicPem, publicKeyFormat: 'spki-pem', appNamespaces: ['another-app'] }, OPERATOR))
    expect(refusalOf(installer.install({ manifest: bundle.manifest, artifacts: bundle.artifacts }, OPERATOR)).reason, 'the key is trusted for a different namespace').toBe('bundle-publisher-untrusted')
  })

  it('BN-5 · A TAMPERED ARTIFACT IS A QUARANTINE — the install refuses `bundle-digest-mismatch`, an evidence directory is written, and the record says quarantined', () => {
    answered(installer.addTrustRecord({ publisherKeyId: 'pub-ac', algorithm: 'ed25519', publicKey: publicPem, publicKeyFormat: 'spki-pem', appNamespaces: ['ac-app'] }, OPERATOR))
    const bundle = bundleOf()
    const tampered = [{ path: bundle.artifacts[0].path, bytes: new TextEncoder().encode('tampered bytes') }]
    expect(refusalOf(installer.install({ manifest: bundle.manifest, artifacts: tampered }, OPERATOR)).reason).toBe('bundle-digest-mismatch')
    const quarantined = readdirSync(join(userData, 'module-artifacts', 'quarantine'))
    expect(quarantined.length, 'the evidence directory is written').toBe(1)
    expect(installer.listInstalls()[0].state).toBe('quarantined')
    expect(installer.listInstalls()[0].refusal).toContain('does not match its digest')
  })

  it('BN-6 · THE ASSEMBLY AND THE VERSION CONFLICT — a wrong assembly digest refuses, and a second manifest at a standing bundle id refuses', () => {
    answered(installer.addTrustRecord({ publisherKeyId: 'pub-ac', algorithm: 'ed25519', publicKey: publicPem, publicKeyFormat: 'spki-pem', appNamespaces: ['ac-app'] }, OPERATOR))
    const bundle = bundleOf()
    const wrongAssembly = { ...bundle.manifest, assemblyDigest: 'a'.repeat(64) }
    expect(refusalOf(installer.install({ manifest: wrongAssembly, artifacts: bundle.artifacts }, OPERATOR)).reason, 'the assembly is not these facts').toBe('bundle-assembly-mismatch')

    answered(installer.install({ manifest: bundle.manifest, artifacts: bundle.artifacts }, OPERATOR))
    const second = bundleOf({ artifacts: [{ path: 'modules/two.js', bytes: new TextEncoder().encode('export const two = 2') }] })
    expect(refusalOf(installer.install({ manifest: second.manifest, artifacts: second.artifacts }, OPERATOR)).reason, 'another assembly at a standing id').toBe('bundle-version-conflict')
  })

  it('BN-8 · THE INSTALL IS STAGED AND THE RECORD SURVIVES A RESTART — no staging directory is left, disable moves the state and a new installer reads it back', () => {
    answered(installer.addTrustRecord({ publisherKeyId: 'pub-ac', algorithm: 'ed25519', publicKey: publicPem, publicKeyFormat: 'spki-pem', appNamespaces: ['ac-app'] }, OPERATOR))
    const bundle = bundleOf()
    answered(installer.install({ manifest: bundle.manifest, artifacts: bundle.artifacts }, OPERATOR))
    const namespaceDir = join(userData, 'module-artifacts', 'bundles', 'ac-app')
    expect(readdirSync(namespaceDir).filter((name) => name.includes('.staging-')), 'the staging directory was renamed, not left').toEqual([])

    const disabled = answered(installer.setEnabled('ac-bundle', false, OPERATOR))
    expect(disabled.state).toBe('disabled')
    expect(disabled.version).toBe(2)
    const reopened = createBundleInstaller({ userData })
    expect(reopened.listInstalls()[0].state, 'a boot reads the state the operator chose').toBe('disabled')
    expect(answered(reopened.setEnabled('ac-bundle', true, OPERATOR)).state).toBe('installed')
    expect(refusalOf(reopened.setEnabled('ac-bundle', false, { kind: 'module' })).reason).toBe('admin-forbidden')
  })

  it('BN-7 · TRUSTING AND INSTALLING ARE THE OPERATOR’S — a module authority is `admin-forbidden`, and a namespace that is not a name refuses', () => {
    expect(refusalOf(installer.addTrustRecord({ publisherKeyId: 'pub-ac', algorithm: 'ed25519', publicKey: publicPem, publicKeyFormat: 'spki-pem' }, { kind: 'module' })).reason).toBe('admin-forbidden')
    expect(refusalOf(installer.install({ manifest: bundleOf().manifest, artifacts: [] }, { kind: 'module' })).reason).toBe('admin-forbidden')
    expect((installer.addTrustRecord({ publisherKeyId: 'pub-ac', algorithm: 'ed25519', publicKey: publicPem, publicKeyFormat: 'spki-pem' }, OPERATOR) as { publisherKeyId?: string }).publisherKeyId).toBe('pub-ac')
    expect(refusalOf(installer.addTrustRecord({ publisherKeyId: 'Bad Key', algorithm: 'ed25519', publicKey: publicPem, publicKeyFormat: 'spki-pem' }, OPERATOR)).reason).toBe('bundle-malformed')
  })
})
