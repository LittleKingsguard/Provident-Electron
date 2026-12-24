// src/main/auth/scoped-credentials.ts — **THE SCOPED SUITE CREDENTIAL** (FR-PROVIDENT-ELECTRON-01, Stage C; `D-636`).
//
// WHAT IT IS. The canonical `ScopedServiceCredential`: a credential a SUITE TOOL holds to push into this host — today the one
// closed scope `astral:push`, and the one operation it authorizes is `pushGraph` ingestion (Stage C's route). It is NOT the
// agent token (`auth/agents.ts`, which authorizes the MCP surface) and NOT a role: those answer a different question, and
// this record carries its own `toolId`, its own scope set and its own lifetime.
//
// THE THREE RULES THAT MATTER:
//   · **HASH ONLY.** The plaintext token exists in the PROVISION answer and nowhere else — never in the file, never in a log,
//     never in a lookup answer. The record persists `tokenHash` = sha256(credentialId + NUL + token), the one spelling
//     `auth/agents.ts` already uses, compared in constant time.
//   · **THE SCOPE REGISTRY IS CLOSED** (`ASTRAL_SCOPED_SERVICE_SCOPES`): a second scope is a parity decision, not a string.
//   · **OPERATOR/STDIO ONLY FOR THE WRITES.** Provision, rotate and revoke take an authority that is either
//     `operator-origin` or `stdio-admin`; anything else is `admin-forbidden`. A module never mints a credential for itself.
//
// THE FILE IS `<userData>/auth/scoped-credentials.json`, 0600 in a 0700 directory, written atomically (temp + rename) — the
// same shape `users.ts` and `agents.ts` use, and the reason a token survives a restart by its hash.
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

import { ASTRAL_LIMITS, ASTRAL_SCOPED_SERVICE_SCOPES } from '../../shared/astral-contracts.js'
import type { ScopedServiceCredential, ScopedServiceScope } from '../../shared/astral-contracts.js'
import type { Refusal, RefusalName } from '../../shared/refusal.js'

const refuse = (reason: RefusalName, subject: string, message: string): Refusal => ({ status: 'refused', reason, subject, message })

/** **THE WRITE AUTHORITY.** Two arms and no third: the operator's origin, or the stdio admin. */
export interface ScopedCredentialAuthority {
  readonly kind: 'operator-origin' | 'stdio-admin'
  readonly principalRef: string
}

export interface ScopedProvisionRequest {
  readonly schemaVersion: 1
  readonly toolId: string
  readonly scopes: readonly ScopedServiceScope[]
  readonly expiresAt?: number
  readonly bridgeIdentityFingerprintRef?: string
  readonly label?: string
  readonly createdBy: string
  readonly requestId?: string
}

export interface ScopedProvisionResult {
  readonly credentialId: string
  /** **THE ONE TIME THE PLAINTEXT EXISTS** — returned here and never again. */
  readonly tokenSecret: string
  readonly credential: Omit<ScopedServiceCredential, 'tokenHash'>
}

export type ScopedTransport = 'http-bearer' | 'mcp-bearer' | 'bridge-mtls'

export interface ScopedVerifyRequest {
  readonly transport: ScopedTransport
  readonly authorizationHeader?: string
  readonly sourceTool?: string
  readonly bridgeFingerprintRef?: string
  readonly requiredScopes: readonly ScopedServiceScope[]
  readonly now: number
}

export interface ScopedServiceAuthDecision {
  readonly schemaVersion: 1
  readonly credentialId: string
  readonly toolId: string
  readonly scopes: readonly ScopedServiceScope[]
  readonly expiresAt?: number
}

export interface ScopedRotateRequest {
  readonly schemaVersion: 1
  readonly credentialId: string
  readonly expectedVersion: number
  readonly expiresAt?: number
  readonly requestId?: string
}

export interface ScopedRevokeRequest {
  readonly schemaVersion: 1
  readonly credentialId: string
  readonly expectedVersion: number
  readonly reason: string
  readonly requestId?: string
}

interface ScopedFile {
  readonly schemaVersion: 1
  readonly records: readonly ScopedServiceCredential[]
}

const TOOL_ID = /^[a-z][a-z0-9-]{0,63}$/u
const HASH = /^[0-9a-f]{64}$/u
const TOKEN = /^[A-Za-z0-9_-]{32,512}$/u

/** **THE ONE HASH SPELLING**, shared in shape with `auth/agents.ts` (`D-636`): the id is in the digest, so a copied hash
 *  cannot answer for a second record. */
export function hashScopedToken(credentialId: string, token: string): string {
  return createHash('sha256').update(`${credentialId}\u0000${token}`, 'utf8').digest('hex')
}

const verifyHash = (credentialId: string, hash: string, token: string): boolean => {
  if (!HASH.test(hash) || !TOKEN.test(token)) return false
  const expected = Buffer.from(hash, 'hex')
  const actual = Buffer.from(hashScopedToken(credentialId, token), 'hex')
  return expected.length === actual.length && timingSafeEqual(expected, actual)
}

const withoutHash = (record: ScopedServiceCredential): Omit<ScopedServiceCredential, 'tokenHash'> => {
  const { tokenHash: _tokenHash, ...rest } = record
  void _tokenHash
  return rest
}

export interface ScopedCredentialStore {
  provision(request: ScopedProvisionRequest, authority: ScopedCredentialAuthority): { readonly ok: true; readonly value: ScopedProvisionResult } | { readonly ok: false; readonly refusal: Refusal }
  verify(request: ScopedVerifyRequest): { readonly ok: true; readonly decision: ScopedServiceAuthDecision } | { readonly ok: false; readonly refusal: Refusal }
  rotate(request: ScopedRotateRequest, authority: ScopedCredentialAuthority): { readonly ok: true; readonly value: ScopedProvisionResult & { readonly revoked: Omit<ScopedServiceCredential, 'tokenHash'> } } | { readonly ok: false; readonly refusal: Refusal }
  revoke(request: ScopedRevokeRequest, authority: ScopedCredentialAuthority): { readonly ok: true; readonly credential: Omit<ScopedServiceCredential, 'tokenHash'> } | { readonly ok: false; readonly refusal: Refusal }
  lookup(credentialId: string): { readonly ok: true; readonly credential: Omit<ScopedServiceCredential, 'tokenHash'> } | { readonly ok: false; readonly refusal: Refusal }
  list(): readonly Omit<ScopedServiceCredential, 'tokenHash'>[]
}

/** **THE STORE'S OWN BOUNDS** — the canonical `scopedService.*` figures, read once. */
const MAX_CREDENTIALS = Number(ASTRAL_LIMITS.scopedService.maxCredentials)
const DEFAULT_LIFETIME = Number(ASTRAL_LIMITS.scopedService.defaultLifetimeMs)
const MAX_LIFETIME = Number(ASTRAL_LIMITS.scopedService.maxLifetimeMs)
const PROVISION_RATE = Number(ASTRAL_LIMITS.scopedService.provisionRatePerMinute)
const TOKEN_BYTES = 32

export interface ScopedCredentialOptions {
  /** The profile root; the file lands at `<userData>/auth/scoped-credentials.json`. */
  readonly userData: string
  readonly now?: () => number
}

export function createScopedCredentialStore(options: ScopedCredentialOptions): ScopedCredentialStore {
  const now = options.now ?? (() => Date.now())
  const file = `${options.userData}/auth/scoped-credentials.json`
  let records: ScopedServiceCredential[] = []
  let provisioned: number[] = []

  const load = (): void => {
    try {
      const parsed = JSON.parse(readFileSync(file, 'utf8')) as unknown
      if (parsed !== null && typeof parsed === 'object' && Array.isArray((parsed as ScopedFile).records)) {
        records = (parsed as ScopedFile).records.filter((row) => typeof row?.credentialId === 'string' && HASH.test(String(row?.tokenHash)))
      }
    } catch { /* no file is an empty store */ }
  }
  load()

  const save = (): Refusal | null => {
    const body: ScopedFile = { schemaVersion: 1, records }
    try {
      mkdirSync(dirname(file), { recursive: true, mode: 0o700 })
      const temp = `${file}.${String(process.pid)}.tmp`
      writeFileSync(temp, JSON.stringify(body, null, 2), { encoding: 'utf8', mode: 0o600 })
      renameSync(temp, file)
      return null
    } catch (error) {
      return refuse('security-malformed', 'scoped-credentials', `the host could not write the record file (${String((error as { code?: string }).code ?? 'error')})`)
    }
  }

  const authorityRefuses = (authority: ScopedCredentialAuthority): Refusal | null =>
    authority?.kind === 'operator-origin' || authority?.kind === 'stdio-admin'
      ? null
      : refuse('admin-forbidden', String(authority?.kind ?? '(no authority)'), 'a credential is provisioned, rotated or revoked by the operator origin or the stdio admin')

  const bounded = (request: { readonly expiresAt?: number; readonly toolId: string; readonly scopes: readonly ScopedServiceScope[] }): Refusal | null => {
    if (typeof request.toolId !== 'string' || !TOOL_ID.test(request.toolId)) {
      return refuse('security-malformed', String(request.toolId ?? '(no tool)').slice(0, 64), 'a tool id is lowercase and hyphen-separated')
    }
    if (!Array.isArray(request.scopes) || request.scopes.length === 0) {
      return refuse('scope-invalid', request.toolId, 'a credential carries at least one scope')
    }
    for (const scope of request.scopes) {
      if (!ASTRAL_SCOPED_SERVICE_SCOPES.includes(scope)) return refuse('scope-invalid', String(scope).slice(0, 64), 'the scope registry is closed')
    }
    const expiry = request.expiresAt ?? now() + DEFAULT_LIFETIME
    if (typeof expiry !== 'number' || expiry <= now() || expiry > now() + MAX_LIFETIME) {
      return refuse('security-malformed', request.toolId, 'a lifetime is positive, and no longer than the canonical maximum')
    }
    return null
  }

  const mint = (request: ScopedProvisionRequest, expiresAt: number, rotatedFrom?: string): { readonly record: ScopedServiceCredential; readonly token: string } => {
    const credentialId = `cred-${String(now())}-${randomBytes(6).toString('hex')}`
    const token = randomBytes(TOKEN_BYTES).toString('base64url')
    const record: ScopedServiceCredential = {
      schemaVersion: 1,
      credentialId,
      tokenHash: hashScopedToken(credentialId, token),
      toolId: request.toolId,
      scopes: [...request.scopes],
      createdAt: now(),
      version: 1,
      expiresAt,
      ...(rotatedFrom === undefined ? {} : { rotatedFromCredentialId: rotatedFrom }),
      ...(request.bridgeIdentityFingerprintRef === undefined ? {} : { bridgeIdentityFingerprintRef: request.bridgeIdentityFingerprintRef }),
      ...(request.label === undefined ? {} : { label: request.label.slice(0, 128) }),
      createdBy: request.createdBy.slice(0, 128),
      ...(request.requestId === undefined ? {} : { requestId: request.requestId.slice(0, 128) }),
    }
    return { record, token }
  }

  return {
    provision(request, authority) {
      const denied = authorityRefuses(authority)
      if (denied !== null) return { ok: false, refusal: denied }
      const invalid = bounded(request)
      if (invalid !== null) return { ok: false, refusal: invalid }
      const at = now()
      provisioned = provisioned.filter((stamp) => at - stamp < 60_000)
      if (provisioned.length >= PROVISION_RATE) return { ok: false, refusal: refuse('security-malformed', request.toolId, 'the provisioning rate is past its bound') }
      if (records.filter((row) => row.revokedAt === undefined).length >= MAX_CREDENTIALS) {
        return { ok: false, refusal: refuse('security-malformed', 'scoped-credentials', 'the store is past its credential bound') }
      }
      const { record, token } = mint(request, request.expiresAt ?? at + DEFAULT_LIFETIME)
      records = [...records, record]
      const saved = save()
      if (saved !== null) return { ok: false, refusal: saved }
      provisioned.push(at)
      return { ok: true, value: { credentialId: record.credentialId, tokenSecret: token, credential: withoutHash(record) } }
    },

    verify(request) {
      if (request.transport === 'bridge-mtls') {
        if (typeof request.bridgeFingerprintRef !== 'string' || request.bridgeFingerprintRef === '') {
          return { ok: false, refusal: refuse('auth-required', 'bridge-mtls', 'a bridge-mtls credential is named by its identity fingerprint') }
        }
        const held = records.find((row) => row.bridgeIdentityFingerprintRef === request.bridgeFingerprintRef)
        if (held === undefined) return { ok: false, refusal: refuse('unknown-credential', 'bridge-mtls', 'no credential stands for that bridge identity') }
        if (request.sourceTool !== undefined && request.sourceTool !== held.toolId) {
          return { ok: false, refusal: refuse('origin-spoof-forbidden', request.sourceTool, `the credential belongs to '${held.toolId}'`) }
        }
        return verifyRest(held, request)
      }
      // **BEARER ONLY, AND ONLY IN THE HEADER**: a body/query/cookie authority is not a position this seam reads at all, so a
      // caller that puts it there is refused by the absence of a header — the canonical `origin-spoof-forbidden` arm.
      const header = request.authorizationHeader
      if (typeof header !== 'string' || header === '') return { ok: false, refusal: refuse('auth-required', request.transport, 'an ingestion credential travels as `Authorization: Bearer …`') }
      const match = /^Bearer ([A-Za-z0-9_-]{32,512})$/u.exec(header.trim())
      if (match === null) return { ok: false, refusal: refuse('auth-required', request.transport, 'the header is one Bearer credential') }
      const token = match[1]
      // **A REVOKED RECORD IS STILL ANSWERED, AND ANSWERED BY NAME**: skipping it would turn 'revoked' into 'unknown', and the
      // caller that lost its credential would be told the wrong thing (`D-636`).
      for (const row of records) {
        if (!verifyHash(row.credentialId, row.tokenHash, token)) continue
        if (request.sourceTool !== undefined && request.sourceTool !== row.toolId) {
          return { ok: false, refusal: refuse('origin-spoof-forbidden', request.sourceTool, `the credential belongs to '${row.toolId}'`) }
        }
        return verifyRest(row, request)
      }
      return { ok: false, refusal: refuse('unknown-credential', request.transport, 'no credential stands for that token') }
    },

    rotate(request, authority) {
      const denied = authorityRefuses(authority)
      if (denied !== null) return { ok: false, refusal: denied }
      const held = records.find((row) => row.credentialId === request.credentialId)
      if (held === undefined) return { ok: false, refusal: refuse('unknown-credential', request.credentialId, 'no credential stands at that id') }
      if (held.version !== request.expectedVersion) return { ok: false, refusal: refuse('security-malformed', request.credentialId, `the standing version is ${String(held.version)}`) }
      const invalid = bounded({ toolId: held.toolId, scopes: held.scopes, ...(request.expiresAt === undefined ? {} : { expiresAt: request.expiresAt }) })
      if (invalid !== null) return { ok: false, refusal: invalid }
      const at = now()
      const revoked: ScopedServiceCredential = { ...held, revokedAt: at, version: held.version + 1 }
      const { record, token } = mint(
        { schemaVersion: 1, toolId: held.toolId, scopes: held.scopes, createdBy: authority.principalRef, ...(held.bridgeIdentityFingerprintRef === undefined ? {} : { bridgeIdentityFingerprintRef: held.bridgeIdentityFingerprintRef }) },
        request.expiresAt ?? at + DEFAULT_LIFETIME,
        held.credentialId,
      )
      records = [...records.filter((row) => row.credentialId !== held.credentialId), revoked, record]
      const saved = save()
      if (saved !== null) return { ok: false, refusal: saved }
      return { ok: true, value: { credentialId: record.credentialId, tokenSecret: token, credential: withoutHash(record), revoked: withoutHash(revoked) } }
    },

    revoke(request, authority) {
      const denied = authorityRefuses(authority)
      if (denied !== null) return { ok: false, refusal: denied }
      const held = records.find((row) => row.credentialId === request.credentialId)
      if (held === undefined) return { ok: false, refusal: refuse('unknown-credential', request.credentialId, 'no credential stands at that id') }
      if (held.version !== request.expectedVersion) return { ok: false, refusal: refuse('security-malformed', request.credentialId, `the standing version is ${String(held.version)}`) }
      const revoked: ScopedServiceCredential = { ...held, revokedAt: now(), version: held.version + 1 }
      records = records.map((row) => row.credentialId === held.credentialId ? revoked : row)
      const saved = save()
      if (saved !== null) return { ok: false, refusal: saved }
      void request.reason
      return { ok: true, credential: withoutHash(revoked) }
    },

    lookup(credentialId) {
      const held = records.find((row) => row.credentialId === credentialId)
      if (held === undefined) return { ok: false, refusal: refuse('unknown-credential', credentialId, 'no credential stands at that id') }
      return { ok: true, credential: withoutHash(held) }
    },

    list() {
      return records.map(withoutHash)
    },
  }

  /** **THE DECISION, ONCE THE TRANSPORT HAS NAMED A RECORD**: the scope check and the lifetime are the SAME reading for every
   *  transport, so a Bearer caller and a bridge-mTLS caller cannot differ. */
  function verifyRest(held: ScopedServiceCredential, request: ScopedVerifyRequest): { readonly ok: true; readonly decision: ScopedServiceAuthDecision } | { readonly ok: false; readonly refusal: Refusal } {
    const at = request.now
    if (held.revokedAt !== undefined) return { ok: false, refusal: refuse('auth-required', held.credentialId, 'the credential was revoked') }
    if (held.expiresAt !== undefined && held.expiresAt <= at) return { ok: false, refusal: refuse('auth-required', held.credentialId, 'the credential expired') }
    for (const scope of request.requiredScopes) {
      if (!held.scopes.includes(scope)) return { ok: false, refusal: refuse('scope-insufficient', scope, 'the credential does not carry that scope') }
    }
    return { ok: true, decision: { schemaVersion: 1, credentialId: held.credentialId, toolId: held.toolId, scopes: [...held.scopes], ...(held.expiresAt === undefined ? {} : { expiresAt: held.expiresAt }) } }
  }
}
