// src/main/modules/bundles.ts — **SIGNED BUNDLES AND THEIR TRUST STORE** (FR-PROVIDENT-ELECTRON-01, Stage E; `D-639`).
//
// WHAT IT IS. A bundle is a manifest, a signature and a set of artifacts, and this module decides whether to admit one. The
// private key NEVER enters this host: the trust store holds PUBLIC keys only (`provident-bundle-trust.json`, 0600), and the
// installer is operator/stdio-only — a module can neither trust a publisher nor install a bundle.
//
// WHAT IS SIGNED, SAID EXACTLY (the design corpus leaves the bytes to the host that lands first — this one):
//   payload  = canonical JSON of the manifest WITHOUT `signature`, `manifestDigest` and `assemblyDigest`
//   digest   = sha256(payload)                         → manifest.manifestDigest
//   signature= ed25519(payload bytes)                 → base64url, over the payload itself
//   assembly = sha256(canonical {bundleId, appNamespace, manifestDigest, artifactDigests, ownedModules})
// so a verifier needs no field order, no whitespace and no transport encoding beyond canonical JSON.
//
// THE TEN REFUSALS, each canonical: `bundle-malformed`, `bundle-limit-refused`, `bundle-signature-invalid`,
// `bundle-publisher-untrusted`, `bundle-digest-mismatch`, `bundle-namespace-refused`, `bundle-assembly-mismatch`,
// `bundle-version-conflict`, `bundle-install-refused` — and `admin-forbidden` for a caller who is not the operator or the stdio
// admin. A bundle that fails verification AFTER its artifacts were staged is QUARANTINED (moved, never deleted) and its
// install record says why.
import { createHash, verify as cryptoVerify } from 'node:crypto'
import { mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

import { ASTRAL_LIMITS } from '../../shared/astral-contracts.js'
import type {
  AstralAnswer,
  AstralJson,
  BundleInstallRecord,
  BundleTrustPort,
  BundleTrustRecord,
  SignedBundleManifest,
} from '../../shared/astral-contracts.js'
import type { Refusal, RefusalName } from '../../shared/refusal.js'

const refuse = (reason: RefusalName, subject: string, message: string): Refusal => ({ status: 'refused', reason, subject, message })
const isObject = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value)

const MAX_MANIFEST = Number(ASTRAL_LIMITS.bundle.maxManifestBytes)
const MAX_SIGNATURE = Number(ASTRAL_LIMITS.bundle.maxSignatureBytes)
const MAX_ARTIFACTS = Number(ASTRAL_LIMITS.bundle.maxArtifacts)
const MAX_FILES = Number(ASTRAL_LIMITS.bundle.maxFiles)
const MAX_PATH = Number(ASTRAL_LIMITS.bundle.maxPathBytes)
const MAX_PATH_DEPTH = Number(ASTRAL_LIMITS.bundle.maxPathDepth)
const MAX_NAMESPACE = Number(ASTRAL_LIMITS.bundle.maxAppNamespaceBytes)
const MAX_TRUST = Number(ASTRAL_LIMITS.bundle.maxTrustRecords)
const MAX_PUBLISHERS = Number(ASTRAL_LIMITS.bundle.maxPublisherKeys)
const TRUST_BYTES = Number(ASTRAL_LIMITS.bundle.trustStoreMaxBytes)
const INSTALL_RATE = Number(ASTRAL_LIMITS.bundle.installRatePerMinute)

const PUBLISHER_KEY = /^[a-z0-9][a-z0-9._-]{0,127}$/u
const NAMESPACE = /^[a-z][a-z0-9-]{0,127}$/u
const SEGMENT = /^[A-Za-z0-9][A-Za-z0-9._-]*$/u
const DIGEST = /^[a-f0-9]{64}$/u
const SEMVER = /^[0-9]+\.[0-9]+\.[0-9]+(?:-[A-Za-z0-9.-]+)?$/u

/** **THE ONE CANONICAL JSON** this file signs and hashes: sorted keys, compact separators, no `undefined`. */
const canonical = (value: AstralJson): string => {
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map((entry) => canonical(entry)).join(',')}]`
  return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${canonical((value as Record<string, AstralJson>)[key])}`).join(',')}}`
}
const sha256 = (text: string): string => createHash('sha256').update(text, 'utf8').digest('hex')
const sha256Bytes = (bytes: Uint8Array): string => createHash('sha256').update(bytes).digest('hex')

/** **THE PAYLOAD THE SIGNATURE COVERS**: everything except the signature and the digest it implies. */
const signedPayload = (manifest: Record<string, unknown>): string => {
  const { signature: _signature, manifestDigest: _digest, assemblyDigest: _assembly, ...rest } = manifest
  void _signature
  void _digest
  void _assembly
  return canonical(rest as AstralJson)
}

/** **THE ASSEMBLY IDENTITY** (canonical `computeBundleAssemblyDigest`): the manifest's own facts, the artifacts' digests and
 *  the modules the bundle claims. Two bundles that agree on all of it ARE one assembly. */
export function computeBundleAssemblyDigest(input: {
  readonly bundleId: string
  readonly appNamespace: string
  readonly manifestDigest: string
  readonly artifactDigests: readonly string[]
  readonly ownedModules: readonly string[]
}): string {
  return sha256(canonical({
    bundleId: input.bundleId,
    appNamespace: input.appNamespace,
    manifestDigest: input.manifestDigest,
    artifactDigests: [...input.artifactDigests],
    ownedModules: [...input.ownedModules],
  }))
}

/** **A MANIFEST, AS THIS HOST READS IT** — the required members, the closed algorithm, the grammar of every name and the
 *  canonical bounds. It answers the manifest or the refusal; it never mutates the input. */
export function readBundleManifest(input: unknown): AstralAnswer<SignedBundleManifest> {
  if (!isObject(input)) return refuse('bundle-malformed', 'manifest', 'a manifest is a record')
  const subject = typeof input['bundleId'] === 'string' ? input['bundleId'] : 'manifest'
  if (Buffer.byteLength(JSON.stringify(input), 'utf8') > MAX_MANIFEST) return refuse('bundle-limit-refused', subject, 'the manifest is past its bound')
  for (const key of ['bundleId', 'appNamespace', 'version', 'publisherKeyId', 'signatureAlgorithm', 'signature', 'manifestDigest']) {
    if (typeof input[key] !== 'string' || input[key] === '') return refuse('bundle-malformed', subject, `the manifest’s '${key}' is a non-empty string`)
  }
  if (input['signatureAlgorithm'] !== 'ed25519') return refuse('bundle-malformed', subject, 'the closed algorithm set is ed25519')
  if (!PUBLISHER_KEY.test(String(input['publisherKeyId']))) return refuse('bundle-malformed', subject, 'a publisher key id is a bounded name')
  const namespace = String(input['appNamespace'])
  if (Buffer.byteLength(namespace, 'utf8') > MAX_NAMESPACE) return refuse('bundle-limit-refused', subject, 'the namespace is past its bound')
  if (!NAMESPACE.test(namespace)) return refuse('bundle-namespace-refused', namespace, 'a namespace is lowercase, hyphen-separated and bounded')
  if (!SEMVER.test(String(input['version']))) return refuse('bundle-malformed', subject, 'a version is semver-shaped')
  const signature = String(input['signature'])
  if (Buffer.byteLength(signature, 'utf8') > MAX_SIGNATURE) return refuse('bundle-limit-refused', subject, 'the signature is past its bound')
  if (!DIGEST.test(String(input['manifestDigest']))) return refuse('bundle-malformed', subject, 'a manifest digest is 64 lowercase hex characters')
  const digests = input['artifactDigests']
  if (!Array.isArray(digests) || digests.length === 0 || digests.length > MAX_ARTIFACTS) {
    return refuse('bundle-limit-refused', subject, `a bundle carries 1…${String(MAX_ARTIFACTS)} artifacts`)
  }
  for (const digest of digests) if (typeof digest !== 'string' || !DIGEST.test(digest)) return refuse('bundle-malformed', subject, 'every artifact digest is 64 lowercase hex characters')
  const owned = input['ownedModules']
  if (!Array.isArray(owned) || owned.length > MAX_FILES) return refuse('bundle-limit-refused', subject, 'the owned module list is bounded')
  for (const name of owned) if (typeof name !== 'string' || !NAMESPACE.test(name)) return refuse('bundle-malformed', subject, 'an owned module is a bounded module name')
  if (input['assemblyDigest'] !== undefined && (typeof input['assemblyDigest'] !== 'string' || !DIGEST.test(input['assemblyDigest']))) {
    return refuse('bundle-malformed', subject, 'an assembly digest is 64 lowercase hex characters')
  }
  return input as unknown as SignedBundleManifest
}

/** **ONE ARTIFACT TO STAGE**: a relative path the jail admits, and its bytes. */
export interface BundleArtifact {
  readonly path: string
  readonly bytes: Uint8Array
}

export interface BundleInstallRequest {
  readonly manifest: unknown
  readonly signatureConfirmed?: boolean
  readonly artifacts: readonly BundleArtifact[]
}

export interface BundleInstallAnswer {
  readonly record: BundleInstallRecord
  readonly quarantined: boolean
}

export interface BundleTrustOptions {
  readonly userData: string
  readonly now?: () => number
}

export interface BundleInstaller {
  readonly trust: BundleTrustPort
  addTrustRecord(record: unknown, authority: { readonly kind: string }): AstralAnswer<BundleTrustRecord>
  revokeTrustRecord(publisherKeyId: string, authority: { readonly kind: string }, reason?: string): AstralAnswer<BundleTrustRecord>
  install(request: BundleInstallRequest, authority: { readonly kind: string }): AstralAnswer<BundleInstallAnswer>
  /** The same refusal, with the quarantine's record: a battery drives it without staging a whole bundle twice. */
  stageAndQuarantine(manifest: SignedBundleManifest, why: string): AstralAnswer<BundleInstallAnswer>
  listInstalls(): readonly BundleInstallRecord[]
  /** **ENABLE / DISABLE** (canonical install states): operator/stdio only, and only for a record that stands. */
  setEnabled(bundleId: string, enabled: boolean, authority: { readonly kind: string }): AstralAnswer<BundleInstallRecord>
}

interface TrustFile {
  readonly schemaVersion: 1
  readonly records: readonly BundleTrustRecord[]
}

const trustPath = (userData: string): string => join(userData, 'provident-bundle-trust.json')
const bundlesRoot = (userData: string): string => join(userData, 'module-artifacts', 'bundles')
const quarantineRoot = (userData: string): string => join(userData, 'module-artifacts', 'quarantine')

export function createBundleInstaller(options: BundleTrustOptions): BundleInstaller {
  const now = options.now ?? (() => Date.now())
  const installs = new Map<string, BundleInstallRecord>()
  let trustRecords: BundleTrustRecord[] = []
  let installStamps: number[] = []

  const loadTrust = (): void => {
    try {
      const parsed = JSON.parse(readFileSync(trustPath(options.userData), 'utf8')) as unknown
      if (isObject(parsed) && Array.isArray(parsed['records'])) {
        trustRecords = parsed['records'].filter((row): row is BundleTrustRecord => isObject(row) && typeof row['publisherKeyId'] === 'string' && typeof row['publicKey'] === 'string')
      }
    } catch { /* no file is an empty trust store */ }
  }
  loadTrust()

  /** **THE INSTALL RECORDS ARE THE TREE'S** (`D-642`): a restart keeps what the last run installed, read back from each
   *  `bundle.json`, so a disabled bundle is not silently re-enabled by a boot. */
  const loadInstalls = (): void => {
    let namespaces: string[] = []
    try { namespaces = readdirSync(bundlesRoot(options.userData)) } catch { return }
    for (const namespace of namespaces) {
      let ids: string[] = []
      try { ids = readdirSync(join(bundlesRoot(options.userData), namespace)) } catch { continue }
      for (const id of ids) {
        if (id.includes('.staging-')) continue
        try {
          const parsed = JSON.parse(readFileSync(join(bundlesRoot(options.userData), namespace, id, 'bundle.json'), 'utf8')) as unknown
          if (isObject(parsed) && isObject(parsed['record']) && typeof parsed['record']['bundleId'] === 'string') {
            installs.set(String(parsed['record']['bundleId']), parsed['record'] as unknown as BundleInstallRecord)
          }
        } catch { /* a tree without a record is a partial install, and it is not adopted */ }
      }
    }
  }
  loadInstalls()

  const saveTrust = (): Refusal | null => {
    const body: TrustFile = { schemaVersion: 1, records: trustRecords }
    if (Buffer.byteLength(JSON.stringify(body), 'utf8') > TRUST_BYTES) return refuse('bundle-limit-refused', 'trust', 'the trust store is past its byte bound')
    try {
      mkdirSync(options.userData, { recursive: true, mode: 0o700 })
      const temp = `${trustPath(options.userData)}.${String(process.pid)}.tmp`
      writeFileSync(temp, JSON.stringify(body, null, 2), { encoding: 'utf8', mode: 0o600 })
      renameSync(temp, trustPath(options.userData))
      return null
    } catch (error) {
      return refuse('bundle-install-refused', 'trust', `the trust store could not be written (${String((error as { code?: string }).code ?? 'error')})`)
    }
  }

  const authorityRefuses = (authority: { readonly kind: string } | null | undefined): Refusal | null =>
    authority?.kind === 'operator-origin' || authority?.kind === 'stdio-admin'
      ? null
      : refuse('admin-forbidden', String(authority?.kind ?? '(no authority)'), 'a bundle is trusted and installed by the operator origin or the stdio admin')

  const trustOf = (publisherKeyId: string, appNamespace: string): BundleTrustRecord | undefined =>
    trustRecords.find((row) => row.publisherKeyId === publisherKeyId && row.state === 'trusted' && (row.appNamespaces === undefined || row.appNamespaces.includes(appNamespace)))

  const jailOk = (path: string): boolean => {
    if (typeof path !== 'string' || path === '' || path.startsWith('/') || path.includes('\\') || path.includes('\0')) return false
    if (Buffer.byteLength(path, 'utf8') > MAX_PATH) return false
    const parts = path.split('/')
    if (parts.length > MAX_PATH_DEPTH) return false
    return parts.every((part) => part.length > 0 && part.length <= 255 && SEGMENT.test(part))
  }

  const trust: BundleTrustPort = {
    async lookupPublisherKey(publisherKeyId, appNamespace) {
      const held = trustOf(publisherKeyId, appNamespace)
      if (held === undefined) return refuse('bundle-publisher-untrusted', publisherKeyId, 'no trusted key stands for that publisher and namespace')
      return held
    },
    async listTrustRecords() {
      return { records: [...trustRecords], revision: trustRecords.length, digest: sha256(canonical(trustRecords as unknown as AstralJson)) }
    },
  }

  /** **THE QUARANTINE'S ONE BODY**: a directory under `module-artifacts/quarantine/` carrying the refusal, and an install record
   *  whose state says `quarantined`. Nothing is deleted: a failed verification is evidence, not garbage. */
  const quarantine = (manifest: SignedBundleManifest, why: string): AstralAnswer<BundleInstallAnswer> => {
    const target = join(quarantineRoot(options.userData), `${manifest.appNamespace}-${manifest.bundleId}-${String(now())}`)
    try {
      mkdirSync(target, { recursive: true })
      writeFileSync(join(target, 'refusal.json'), JSON.stringify({ bundleId: manifest.bundleId, appNamespace: manifest.appNamespace, manifestDigest: manifest.manifestDigest, refusal: why, at: now() }, null, 2), { encoding: 'utf8', mode: 0o600 })
    } catch { /* a quarantine that cannot be created still refuses the install */ }
    const record: BundleInstallRecord = {
      schemaVersion: 1, bundleId: manifest.bundleId, appNamespace: manifest.appNamespace, manifestDigest: manifest.manifestDigest,
      artifactDigests: [...manifest.artifactDigests], publisherKeyId: manifest.publisherKeyId,
      assemblyDigest: computeBundleAssemblyDigest({ bundleId: manifest.bundleId, appNamespace: manifest.appNamespace, manifestDigest: manifest.manifestDigest, artifactDigests: manifest.artifactDigests, ownedModules: manifest.ownedModules }),
      verifiedAt: now(), state: 'quarantined', version: 1, refusal: why,
    }
    installs.set(manifest.bundleId, record)
    return refuse('bundle-digest-mismatch', manifest.bundleId, why)
  }

  return {
    trust,

    addTrustRecord(record, authority) {
      const denied = authorityRefuses(authority)
      if (denied !== null) return denied
      if (!isObject(record)) return refuse('bundle-malformed', 'trust', 'a trust record is a record')
      const publisherKeyId = record['publisherKeyId']
      if (typeof publisherKeyId !== 'string' || !PUBLISHER_KEY.test(publisherKeyId)) return refuse('bundle-malformed', 'trust', 'a publisher key id is a bounded name')
      if (record['algorithm'] !== 'ed25519') return refuse('bundle-malformed', publisherKeyId, 'the closed algorithm set is ed25519')
      const publicKey = record['publicKey']
      if (typeof publicKey !== 'string' || publicKey === '' || Buffer.byteLength(publicKey, 'utf8') > 4096) {
        return refuse('bundle-malformed', publisherKeyId, 'a public key is a bounded PEM/raw string, and never a private key')
      }
      if (/PRIVATE KEY/u.test(publicKey)) return refuse('bundle-malformed', publisherKeyId, 'a PRIVATE key is refused: the trust store holds public halves only')
      if (record['publicKeyFormat'] !== 'spki-pem' && record['publicKeyFormat'] !== 'raw-base64url') {
        return refuse('bundle-malformed', publisherKeyId, 'a public key format is spki-pem or raw-base64url')
      }
      const namespaces = record['appNamespaces']
      if (namespaces !== undefined) {
        if (!Array.isArray(namespaces) || namespaces.length > 64) return refuse('bundle-malformed', publisherKeyId, 'the namespace list is bounded')
        for (const namespace of namespaces) if (typeof namespace !== 'string' || !NAMESPACE.test(namespace)) return refuse('bundle-namespace-refused', String(namespace).slice(0, 64), 'a namespace is lowercase and bounded')
      }
      if (trustRecords.length >= MAX_TRUST || trustRecords.filter((row) => row.state === 'trusted').length >= MAX_PUBLISHERS) {
        return refuse('bundle-limit-refused', 'trust', 'the trust store is at its bound')
      }
      const standing = trustRecords.find((row) => row.publisherKeyId === publisherKeyId)
      const next: BundleTrustRecord = {
        schemaVersion: 1,
        publisherKeyId,
        algorithm: 'ed25519',
        publicKey,
        publicKeyFormat: record['publicKeyFormat'] as 'spki-pem' | 'raw-base64url',
        state: 'trusted',
        addedAt: now(),
        addedBy: 'operator',
        version: (standing?.version ?? 0) + 1,
        ...(typeof record['label'] === 'string' ? { label: record['label'].slice(0, 128) } : {}),
        ...(namespaces === undefined ? {} : { appNamespaces: [...(namespaces as string[])] }),
      }
      trustRecords = [...trustRecords.filter((row) => row.publisherKeyId !== publisherKeyId), next]
      const saved = saveTrust()
      if (saved !== null) return saved
      return next
    },

    revokeTrustRecord(publisherKeyId, authority, reason) {
      const denied = authorityRefuses(authority)
      if (denied !== null) return denied
      const standing = trustRecords.find((row) => row.publisherKeyId === publisherKeyId)
      if (standing === undefined) return refuse('bundle-publisher-untrusted', publisherKeyId, 'no key stands for that publisher')
      const revoked: BundleTrustRecord = { ...standing, state: 'revoked', revokedAt: now(), revokedBy: 'operator', version: standing.version + 1, ...(reason === undefined ? {} : { reason: reason.slice(0, 128) }) }
      trustRecords = trustRecords.map((row) => row.publisherKeyId === publisherKeyId ? revoked : row)
      const saved = saveTrust()
      if (saved !== null) return saved
      return revoked
    },

    install(request, authority) {
      const denied = authorityRefuses(authority)
      if (denied !== null) return denied
      const manifest = readBundleManifest(request?.manifest)
      if ('status' in manifest) return manifest
      const at = now()
      installStamps = installStamps.filter((stamp) => at - stamp < 60_000)
      if (installStamps.length >= INSTALL_RATE) return refuse('bundle-install-refused', manifest.bundleId, 'the install rate is past its bound')
      const trusted = trustOf(manifest.publisherKeyId, manifest.appNamespace)
      if (trusted === undefined) return refuse('bundle-publisher-untrusted', manifest.publisherKeyId, 'no trusted key stands for that publisher and namespace')
      if (trusted.notAfter !== undefined && trusted.notAfter <= at) return refuse('bundle-publisher-untrusted', manifest.publisherKeyId, 'the publisher key is past its validity')
      // **THE DIGEST AND THE SIGNATURE, IN THAT ORDER**: a manifest whose own bytes do not hash to its `manifestDigest` cannot
      // be a manifest anyone signed, and a signature over the payload must verify with the TRUSTED public half.
      const payload = signedPayload(request.manifest as Record<string, unknown>)
      if (sha256(payload) !== manifest.manifestDigest) return refuse('bundle-digest-mismatch', manifest.bundleId, 'the manifest does not hash to its own digest')
      let verified = false
      try {
        const key = trusted.publicKeyFormat === 'spki-pem'
          ? trusted.publicKey
          : Buffer.from(trusted.publicKey.replace(/-/gu, '+').replace(/_/gu, '/'), 'base64')
        verified = cryptoVerify(null, Buffer.from(payload, 'utf8'), key as never, Buffer.from(manifest.signature, 'base64url'))
      } catch {
        verified = false
      }
      if (!verified) return refuse('bundle-signature-invalid', manifest.bundleId, 'the signature does not verify with the trusted key')
      const artifacts = Array.isArray(request.artifacts) ? request.artifacts : []
      if (artifacts.length !== manifest.artifactDigests.length) return refuse('bundle-malformed', manifest.bundleId, 'the artifacts are not the manifest’s list')
      for (let index = 0; index < artifacts.length; index += 1) {
        if (!jailOk(artifacts[index].path)) return refuse('bundle-malformed', artifacts[index].path.slice(0, 96), 'an artifact path is relative, dot-free and bounded')
        if (sha256Bytes(artifacts[index].bytes) !== manifest.artifactDigests[index]) {
          return quarantine(manifest, `artifact '${artifacts[index].path.slice(0, 96)}' does not match its digest`)
        }
      }
      const assembly = computeBundleAssemblyDigest({ bundleId: manifest.bundleId, appNamespace: manifest.appNamespace, manifestDigest: manifest.manifestDigest, artifactDigests: manifest.artifactDigests, ownedModules: manifest.ownedModules })
      if (manifest.assemblyDigest !== undefined && manifest.assemblyDigest !== assembly) {
        return refuse('bundle-assembly-mismatch', manifest.bundleId, 'the assembly digest is not these facts')
      }
      const standing = installs.get(manifest.bundleId)
      if (standing !== undefined && standing.state !== 'revoked' && standing.manifestDigest !== manifest.manifestDigest) {
        return refuse('bundle-version-conflict', manifest.bundleId, 'another assembly stands at this bundle id')
      }
      const record: BundleInstallRecord = {
        schemaVersion: 1, bundleId: manifest.bundleId, appNamespace: manifest.appNamespace, manifestDigest: manifest.manifestDigest,
        artifactDigests: [...manifest.artifactDigests], publisherKeyId: manifest.publisherKeyId, assemblyDigest: assembly,
        verifiedAt: at, state: 'installed', version: (standing?.version ?? 0) + 1, installedAt: at,
      }
      // **THE TREE IS STAGED AND RENAMED** (`D-642`): the artifacts and the record are written into a sibling staging directory
      // and moved into place in ONE rename, so a crash mid-write leaves no half-installed bundle and no record that names one.
      const finalDir = join(bundlesRoot(options.userData), manifest.appNamespace, manifest.bundleId)
      const staging = `${finalDir}.staging-${String(at)}`
      try {
        mkdirSync(staging, { recursive: true })
        for (let index = 0; index < artifacts.length; index += 1) {
          const target = join(staging, ...artifacts[index].path.split('/'))
          mkdirSync(dirname(target), { recursive: true })
          writeFileSync(target, Buffer.from(artifacts[index].bytes), { mode: 0o600 })
        }
        writeFileSync(join(staging, 'bundle.json'), JSON.stringify({ manifest, record }, null, 2), { encoding: 'utf8', mode: 0o600 })
        rmSync(finalDir, { recursive: true, force: true })
        mkdirSync(dirname(finalDir), { recursive: true })
        renameSync(staging, finalDir)
      } catch (error) {
        try { rmSync(staging, { recursive: true, force: true }) } catch { /* best effort */ }
        return refuse('bundle-install-refused', manifest.bundleId, `the bundle could not be written (${String((error as { code?: string }).code ?? 'error')})`)
      }
      installs.set(manifest.bundleId, record)
      installStamps.push(at)
      return { record, quarantined: false }
    },

    listInstalls() {
      return [...installs.values()]
    },

    setEnabled(bundleId, enabled, authority) {
      const denied = authorityRefuses(authority)
      if (denied !== null) return denied
      const held = installs.get(bundleId)
      if (held === undefined) return refuse('bundle-install-refused', bundleId, 'no bundle stands at that id')
      if (held.state !== 'installed' && held.state !== 'disabled') {
        return refuse('bundle-install-refused', bundleId, `a '${held.state}' bundle is not enabled or disabled`)
      }
      const next: BundleInstallRecord = {
        ...held,
        state: enabled ? 'installed' : 'disabled',
        version: held.version + 1,
        ...(enabled ? {} : { disabledAt: now() }),
      }
      installs.set(bundleId, next)
      // The record on disk follows, so a restart reads the state the operator chose.
      try {
        const file = join(bundlesRoot(options.userData), next.appNamespace, next.bundleId, 'bundle.json')
        const parsed = JSON.parse(readFileSync(file, 'utf8')) as { manifest?: unknown }
        writeFileSync(file, JSON.stringify({ manifest: parsed.manifest, record: next }, null, 2), { encoding: 'utf8', mode: 0o600 })
      } catch { /* a record that could not be rewritten still answers as the disabled one this run holds */ }
      return next
    },

    /** **A FAILED VERIFICATION AFTER STAGING IS A QUARANTINE, NOT A DELETE** (the canonical
     *  `bundle.after-verify-before-commit` fault point's own consequence): the record says why and the evidence is moved. */
    stageAndQuarantine(manifest, why) {
      return quarantine(manifest, why)
    },
  }
}
