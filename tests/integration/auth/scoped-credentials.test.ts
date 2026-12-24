// tests/integration/auth/scoped-credentials.test.ts — **THE SCOPED SUITE CREDENTIAL** (FR-PROVIDENT-ELECTRON-01, Stage C;
// `D-636`). Real files under a real temporary profile: hash-only persistence, the closed scope registry, the lifetime, the
// rotation's inverse, the two transports and the provisioning bound. UNMARKED and GATING (`D-40`).
import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { createScopedCredentialStore, hashScopedToken } from '../../../src/main/auth/scoped-credentials.js'
import type { ScopedCredentialStore } from '../../../src/main/auth/scoped-credentials.js'
import type { Refusal } from '../../../src/shared/refusal.js'

let userData = ''
let clock = 1_700_000_000_000

beforeEach(() => {
  userData = mkdtempSync(join(tmpdir(), 'provident-scoped-'))
  clock = 1_700_000_000_000
})

afterEach(() => {
  rmSync(userData, { recursive: true, force: true })
})

const storeOf = (): ScopedCredentialStore => createScopedCredentialStore({ userData, now: () => clock })
const OPERATOR = { kind: 'operator-origin', principalRef: 'operator' } as const
const provision = (store: ScopedCredentialStore, over: Record<string, unknown> = {}) =>
  store.provision({ schemaVersion: 1, toolId: 'astral-suite', scopes: ['astral:push'], createdBy: 'operator', ...over } as never, OPERATOR)
const refusalOf = (answer: { readonly ok: boolean }): Refusal => {
  if (answer.ok) throw new Error('expected a refusal')
  return (answer as unknown as { readonly refusal: Refusal }).refusal
}
const valueOf = <T>(answer: { readonly ok: boolean }): T => {
  if (!answer.ok) throw new Error(`expected a value, got ${JSON.stringify((answer as unknown as { refusal: unknown }).refusal)}`)
  return (answer as unknown as { readonly value: T }).value
}

describe('scoped-credentials · the suite credential (`D-636`)', () => {
  it('SC-1 · A PROVISIONED CREDENTIAL VERIFIES, AND THE LOOKUP NEVER CARRIES THE SECRET — the plaintext exists in the provision answer alone', () => {
    const store = storeOf()
    const issued = valueOf<{ credentialId: string; tokenSecret: string; credential: { toolId: string; scopes: readonly string[] } }>(provision(store))
    expect(issued.tokenSecret.length, 'a 32-byte token is 43 base64url characters').toBeGreaterThanOrEqual(32)
    expect(issued.credential.toolId).toBe('astral-suite')
    expect(issued.credential.scopes).toEqual(['astral:push'])

    const verified = store.verify({ transport: 'http-bearer', authorizationHeader: `Bearer ${issued.tokenSecret}`, requiredScopes: ['astral:push'], now: clock })
    expect(verified.ok && verified.decision.credentialId).toBe(issued.credentialId)

    const looked = store.lookup(issued.credentialId)
    expect(looked.ok).toBe(true)
    if (!looked.ok) throw new Error('unreachable')
    expect(JSON.stringify(looked.credential), 'the lookup carries no token and no hash').not.toContain(issued.tokenSecret)
    expect(Object.keys(looked.credential)).not.toContain('tokenHash')
    expect(store.list().map((row) => row.credentialId)).toEqual([issued.credentialId])
  })

  it('SC-2 · THE FILE IS HASH-ONLY, 0600, AND THE HASH IS THE ONE SPELLING — the plaintext appears in no byte of it', () => {
    const store = storeOf()
    const issued = valueOf<{ credentialId: string; tokenSecret: string }>(provision(store))
    const file = join(userData, 'auth', 'scoped-credentials.json')
    const text = readFileSync(file, 'utf8')
    expect(text, 'the plaintext token is nowhere on disk').not.toContain(issued.tokenSecret)
    const parsed = JSON.parse(text) as { records: { credentialId: string; tokenHash: string }[] }
    expect(parsed.records[0].tokenHash).toBe(hashScopedToken(issued.credentialId, issued.tokenSecret))
    expect(statSync(file).mode & 0o777, 'the record file is private').toBe(0o600)
  })

  it('SC-3 · THE SCOPE REGISTRY IS CLOSED AND THE TOOL ID IS GRAMMATICAL — a second scope, an empty set and a malformed tool each refuse', () => {
    const store = storeOf()
    expect(refusalOf(provision(store, { scopes: ['astral:other'] })).reason).toBe('scope-invalid')
    expect(refusalOf(provision(store, { scopes: [] })).reason).toBe('scope-invalid')
    expect(refusalOf(provision(store, { toolId: 'Astral Suite' })).reason).toBe('security-malformed')
    expect(refusalOf(provision(store, { expiresAt: clock + 400 * 24 * 60 * 60 * 1000 })).reason, 'past the canonical maximum lifetime').toBe('security-malformed')
    expect(refusalOf(store.provision({ schemaVersion: 1, toolId: 'x', scopes: ['astral:push'], createdBy: 'op' } as never, { kind: 'module' as never, principalRef: 'm' })).reason, 'a module never mints a credential').toBe('admin-forbidden')
  })

  it('SC-4 · THE LIFETIME IS THE RECORD’S — the default is the canonical one, an expired credential refuses, and a revoked one refuses even before its expiry', () => {
    const store = storeOf()
    const issued = valueOf<{ credentialId: string; tokenSecret: string; credential: { expiresAt?: number } }>(provision(store))
    expect(issued.credential.expiresAt, 'the default lifetime is the canonical thirty days').toBe(clock + 30 * 24 * 60 * 60 * 1000)
    expect(store.verify({ transport: 'http-bearer', authorizationHeader: `Bearer ${issued.tokenSecret}`, requiredScopes: ['astral:push'], now: clock }).ok, 'the credential works on the day it was minted').toBe(true)
    clock += 31 * 24 * 60 * 60 * 1000
    expect(refusalOf(store.verify({ transport: 'http-bearer', authorizationHeader: `Bearer ${issued.tokenSecret}`, requiredScopes: ['astral:push'], now: clock })).reason).toBe('auth-required')

    const fresh = valueOf<{ credentialId: string; tokenSecret: string }>(provision(store))
    expect(store.revoke({ schemaVersion: 1, credentialId: fresh.credentialId, expectedVersion: 1, reason: 'done' }, OPERATOR).ok).toBe(true)
    expect(refusalOf(store.verify({ transport: 'http-bearer', authorizationHeader: `Bearer ${fresh.tokenSecret}`, requiredScopes: ['astral:push'], now: clock })).reason).toBe('auth-required')
    expect(refusalOf(store.revoke({ schemaVersion: 1, credentialId: fresh.credentialId, expectedVersion: 1, reason: 'again' }, OPERATOR)).reason, 'the version moved with the revoke').toBe('security-malformed')
  })

  it('SC-5 · ROTATION IS THE OLD TOKEN’S INVERSE — the new token works, the old one is refused, and the record names what it replaced', () => {
    const store = storeOf()
    const first = valueOf<{ credentialId: string; tokenSecret: string }>(provision(store))
    const rotated = valueOf<{ credentialId: string; tokenSecret: string; credential: { rotatedFromCredentialId?: string }; revoked: { version: number; revokedAt?: number } }>(
      store.rotate({ schemaVersion: 1, credentialId: first.credentialId, expectedVersion: 1 }, OPERATOR),
    )
    expect(rotated.credential.rotatedFromCredentialId).toBe(first.credentialId)
    expect(rotated.revoked.version).toBe(2)
    expect(rotated.revoked.revokedAt).toBe(clock)
    expect(store.verify({ transport: 'http-bearer', authorizationHeader: `Bearer ${rotated.tokenSecret}`, requiredScopes: ['astral:push'], now: clock }).ok).toBe(true)
    expect(refusalOf(store.verify({ transport: 'http-bearer', authorizationHeader: `Bearer ${first.tokenSecret}`, requiredScopes: ['astral:push'], now: clock })).reason, 'the replaced credential is answered REVOKED, not as an unknown token').toBe('auth-required')
    expect(refusalOf(store.rotate({ schemaVersion: 1, credentialId: rotated.credentialId, expectedVersion: 9 }, OPERATOR)).reason).toBe('security-malformed')
  })

  it('SC-6 · BEARER OR BRIDGE-mTLS, NEVER A THIRD POSITION — a missing or malformed header refuses, a source-tool mismatch is spoofing, and a bridge identity is its fingerprint', () => {
    const store = storeOf()
    const issued = valueOf<{ credentialId: string; tokenSecret: string }>(provision(store))
    expect(refusalOf(store.verify({ transport: 'mcp-bearer', requiredScopes: ['astral:push'], now: clock })).reason, 'no header is no authority').toBe('auth-required')
    expect(refusalOf(store.verify({ transport: 'http-bearer', authorizationHeader: `Basic ${issued.tokenSecret}`, requiredScopes: ['astral:push'], now: clock })).reason).toBe('auth-required')
    expect(refusalOf(store.verify({ transport: 'http-bearer', authorizationHeader: `Bearer ${'A'.repeat(43)}`, requiredScopes: ['astral:push'], now: clock })).reason).toBe('unknown-credential')
    expect(refusalOf(store.verify({ transport: 'http-bearer', authorizationHeader: `Bearer ${issued.tokenSecret}`, sourceTool: 'someone-else', requiredScopes: ['astral:push'], now: clock })).reason).toBe('origin-spoof-forbidden')

    const bridged = valueOf<{ tokenSecret: string }>(provision(store, { toolId: 'astral-bridge', bridgeIdentityFingerprintRef: 'sha256:abc' }))
    expect(refusalOf(store.verify({ transport: 'bridge-mtls', requiredScopes: ['astral:push'], now: clock })).reason, 'a bridge caller names its identity').toBe('auth-required')
    expect(store.verify({ transport: 'bridge-mtls', bridgeFingerprintRef: 'sha256:abc', sourceTool: 'astral-bridge', requiredScopes: ['astral:push'], now: clock }).ok).toBe(true)
    expect(refusalOf(store.verify({ transport: 'bridge-mtls', bridgeFingerprintRef: 'sha256:nope', requiredScopes: ['astral:push'], now: clock })).reason).toBe('unknown-credential')
    void bridged
  })

  it('SC-7 · THE PROVISIONING RATE IS A BOUND — the thirty-first mint in one minute refuses, and the store still answers what it holds', () => {
    const store = storeOf()
    for (let index = 0; index < 30; index += 1) expect(provision(store).ok).toBe(true)
    expect(refusalOf(provision(store)).reason, 'the canonical per-minute bound').toBe('security-malformed')
    expect(store.list().length).toBe(30)
    clock += 61_000
    expect(provision(store).ok, 'a new minute is a new window').toBe(true)
  })
})
