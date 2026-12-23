// tests/unit/capability.test.ts — **THE HOST-CAPABILITY CONTRACT'S PURE ROWS** (FR-FOUNDATION-01, 0.5.0): the canonical JSON,
// base64url, signing input, policy digest input, the closed request/snapshot grammar, the role set and the time predicates.
//
// **THE SHARED VECTOR IS THE CONFORMANCE FIXTURE** (the canonical `capabilityValidation.sharedTestVectors`, D-27): the exact
// header/payload canonical strings, base64url values, signing input, Ed25519 signature, token, verification public key (SPKI
// PEM + DER base64url), policy canonical JSON and digest are the SAME BYTES the consumer bridge's tests verify. The values
// below are a COPY of Emerald's `strata/canonical/contracts.json` (2026-12-22); a serializer change on either side reds this
// row on the same bytes. The fixture's private key is never stored, only its public key.

import { createHash, createPublicKey, generateKeyPairSync, sign, verify } from 'node:crypto'

import { describe, expect, it } from 'vitest'

import {
  CAPABILITY_MAX_TOKEN_BYTES,
  CAPABILITY_MAX_TTL_MS,
  MAX_POLICY_MODULES,
  base64url,
  canonicalJson,
  capabilityPolicyCanonicalJson,
  capabilityRequestProblem,
  capabilitySigningInput,
  capabilitySnapshotProblem,
  capabilityToken,
  capabilityTokenBytes,
  capabilityTimeProblem,
  effectiveCapabilityRole,
  capabilityRolesOf,
  moduleNameConforms,
  type CapabilityClaims,
} from '../../src/shared/capability.js'

// ── THE PUBLISHED VECTOR (a copy; Emerald strata/canonical/contracts.json, D-27) ─────────────────────────────────────────
const VECTOR = {
  header: { alg: 'Ed25519' as const, kid: 'kid-vector-1' },
  payload: {
    v: 1 as const,
    aud: 'emerald-gnosis',
    scope: 'emerald-store:gnosis',
    sub: 'principal-vector-1',
    module: 'emerald-editor',
    roles: ['admin'] as const,
    kind: 'human' as const,
    transport: 'window' as const,
    sessionId: 'session-vector-1',
    iat: 1767225600000,
    exp: 1767225900000,
    jti: '0123456789abcdef0123456789abcdef',
    kid: 'kid-vector-1',
  },
  headerCanonicalJson: '{"alg":"Ed25519","kid":"kid-vector-1"}',
  payloadCanonicalJson:
    '{"aud":"emerald-gnosis","exp":1767225900000,"iat":1767225600000,"jti":"0123456789abcdef0123456789abcdef","kid":"kid-vector-1","kind":"human","module":"emerald-editor","roles":["admin"],"scope":"emerald-store:gnosis","sessionId":"session-vector-1","sub":"principal-vector-1","transport":"window","v":1}',
  headerBase64url: 'eyJhbGciOiJFZDI1NTE5Iiwia2lkIjoia2lkLXZlY3Rvci0xIn0',
  payloadBase64url:
    'eyJhdWQiOiJlbWVyYWxkLWdub3NpcyIsImV4cCI6MTc2NzIyNTkwMDAwMCwiaWF0IjoxNzY3MjI1NjAwMDAwLCJqdGkiOiIwMTIzNDU2Nzg5YWJjZGVmMDEyMzQ1Njc4OWFiY2RlZiIsImtpZCI6ImtpZC12ZWN0b3ItMSIsImtpbmQiOiJodW1hbiIsIm1vZHVsZSI6ImVtZXJhbGQtZWRpdG9yIiwicm9sZXMiOlsiYWRtaW4iXSwic2NvcGUiOiJlbWVyYWxkLXN0b3JlOmdub3NpcyIsInNlc3Npb25JZCI6InNlc3Npb24tdmVjdG9yLTEiLCJzdWIiOiJwcmluY2lwYWwtdmVjdG9yLTEiLCJ0cmFuc3BvcnQiOiJ3aW5kb3ciLCJ2IjoxfQ',
  signingInput:
    'eyJhbGciOiJFZDI1NTE5Iiwia2lkIjoia2lkLXZlY3Rvci0xIn0.eyJhdWQiOiJlbWVyYWxkLWdub3NpcyIsImV4cCI6MTc2NzIyNTkwMDAwMCwiaWF0IjoxNzY3MjI1NjAwMDAwLCJqdGkiOiIwMTIzNDU2Nzg5YWJjZGVmMDEyMzQ1Njc4OWFiY2RlZiIsImtpZCI6ImtpZC12ZWN0b3ItMSIsImtpbmQiOiJodW1hbiIsIm1vZHVsZSI6ImVtZXJhbGQtZWRpdG9yIiwicm9sZXMiOlsiYWRtaW4iXSwic2NvcGUiOiJlbWVyYWxkLXN0b3JlOmdub3NpcyIsInNlc3Npb25JZCI6InNlc3Npb24tdmVjdG9yLTEiLCJzdWIiOiJwcmluY2lwYWwtdmVjdG9yLTEiLCJ0cmFuc3BvcnQiOiJ3aW5kb3ciLCJ2IjoxfQ',
  signatureBase64url: 'Jyh9IjvYbUE81kdA6GgEY-S8MZGYGqubHFdlgH9nDaqpkEk_YT_h7fb9h9sqvLN8DdWjZgqrYk_pNci1-sMwBA',
  token:
    'eyJhbGciOiJFZDI1NTE5Iiwia2lkIjoia2lkLXZlY3Rvci0xIn0.eyJhdWQiOiJlbWVyYWxkLWdub3NpcyIsImV4cCI6MTc2NzIyNTkwMDAwMCwiaWF0IjoxNzY3MjI1NjAwMDAwLCJqdGkiOiIwMTIzNDU2Nzg5YWJjZGVmMDEyMzQ1Njc4OWFiY2RlZiIsImtpZCI6ImtpZC12ZWN0b3ItMSIsImtpbmQiOiJodW1hbiIsIm1vZHVsZSI6ImVtZXJhbGQtZWRpdG9yIiwicm9sZXMiOlsiYWRtaW4iXSwic2NvcGUiOiJlbWVyYWxkLXN0b3JlOmdub3NpcyIsInNlc3Npb25JZCI6InNlc3Npb24tdmVjdG9yLTEiLCJzdWIiOiJwcmluY2lwYWwtdmVjdG9yLTEiLCJ0cmFuc3BvcnQiOiJ3aW5kb3ciLCJ2IjoxfQ.Jyh9IjvYbUE81kdA6GgEY-S8MZGYGqubHFdlgH9nDaqpkEk_YT_h7fb9h9sqvLN8DdWjZgqrYk_pNci1-sMwBA',
  verificationPublicKeyPem:
    '-----BEGIN PUBLIC KEY-----\nMCowBQYDK2VwAyEAPlhCJJP3E/y2+J6ygo/CyOqbMm9q8nsqcUoX2YrA/X8=\n-----END PUBLIC KEY-----\n',
  verificationPublicKeySpkiDerBase64url: 'MCowBQYDK2VwAyEAPlhCJJP3E_y2-J6ygo_CyOqbMm9q8nsqcUoX2YrA_X8',
  policy: {
    audience: 'emerald-gnosis',
    scope: 'emerald-store:gnosis',
    allowedModules: ['emerald-editor', 'emerald-intelligence', 'emerald-refactor', 'emerald-tests'],
    keyIdRef: 'ring-vector-1',
  },
  policyCanonicalJson:
    '{"allowedModules":["emerald-editor","emerald-intelligence","emerald-refactor","emerald-tests"],"audience":"emerald-gnosis","keyIdRef":"ring-vector-1","scope":"emerald-store:gnosis"}',
  policyDigest: '26e4f6b2fe14ead412790b5554ca152490b457adae6f835e686b80ab0475229e',
} as const

describe('capability · the host-capability contract (FR-FOUNDATION-01)', () => {
  it('CAP-1 — **THE SHARED VECTOR**: the exact canonical JSON, base64url, signing input, token, policy digest and Ed25519 signature both sides test', () => {
    expect(canonicalJson(VECTOR.header), 'the header canonical JSON is the published bytes').toBe(VECTOR.headerCanonicalJson)
    expect(canonicalJson(VECTOR.payload), 'the payload canonical JSON is the published bytes').toBe(VECTOR.payloadCanonicalJson)
    expect(base64url(VECTOR.headerCanonicalJson), 'the header base64url is unpadded').toBe(VECTOR.headerBase64url)
    expect(base64url(VECTOR.payloadCanonicalJson), 'the payload base64url is unpadded').toBe(VECTOR.payloadBase64url)
    expect(capabilitySigningInput(VECTOR.header, VECTOR.payload as unknown as CapabilityClaims), 'the signing input is headerB64.payloadB64').toBe(VECTOR.signingInput)
    expect(
      capabilityToken(VECTOR.header, VECTOR.payload as unknown as CapabilityClaims, Buffer.from(VECTOR.signatureBase64url, 'base64url')),
      'the token is signingInput.signatureB64',
    ).toBe(VECTOR.token)
    const key = createPublicKey(VECTOR.verificationPublicKeyPem)
    expect(key.export({ type: 'spki', format: 'der' }).toString('base64url'), 'the verification key DER matches the published base64url').toBe(
      VECTOR.verificationPublicKeySpkiDerBase64url,
    )
    expect(
      verify(null, Buffer.from(VECTOR.signingInput, 'utf8'), key, Buffer.from(VECTOR.signatureBase64url, 'base64url')),
      'the published Ed25519 signature verifies over the published signing input',
    ).toBe(true)
    expect(capabilityPolicyCanonicalJson(VECTOR.policy), 'the policy canonical JSON (sorted keys, sorted-unique allowlist)').toBe(VECTOR.policyCanonicalJson)
    expect(
      createHash('sha256').update(VECTOR.policyCanonicalJson, 'utf8').digest('hex'),
      'the policy digest is SHA-256 over the published canonical JSON',
    ).toBe(VECTOR.policyDigest)
    expect(capabilityTokenBytes(VECTOR.token), 'the published token is under the 8 KiB ceiling').toBeLessThanOrEqual(CAPABILITY_MAX_TOKEN_BYTES)
  })

  it('CAP-2 — the signer’s round trip and the token size bound', () => {
    const { privateKey, publicKey } = generateKeyPairSync('ed25519')
    const now = 1767225600000
    const claims: CapabilityClaims = {
      v: 1,
      aud: 'a',
      scope: 's',
      sub: 'principal',
      module: 'm',
      roles: ['admin'],
      kind: 'human',
      transport: 'window',
      sessionId: 'session',
      iat: now,
      exp: now + CAPABILITY_MAX_TTL_MS,
      jti: '0123456789abcdef0123456789abcdef',
      kid: 'kid-1',
    }
    const header = { alg: 'Ed25519' as const, kid: 'kid-1' }
    const input = capabilitySigningInput(header, claims)
    const token = capabilityToken(header, claims, sign(null, Buffer.from(input, 'utf8'), privateKey))
    expect(verify(null, Buffer.from(input, 'utf8'), publicKey, Buffer.from(token.split('.')[2]!, 'base64url')), 'a fresh signature verifies').toBe(true)
    expect(capabilityTimeProblem(claims, now), 'the issued claims are inside every predicate').toBeNull()
    expect(capabilityTokenBytes(token)).toBeLessThanOrEqual(CAPABILITY_MAX_TOKEN_BYTES)
    expect(capabilityTokenBytes('x'.repeat(CAPABILITY_MAX_TOKEN_BYTES + 1)), 'the ceiling is measured on the raw token').toBe(CAPABILITY_MAX_TOKEN_BYTES + 1)
  })

  it('CAP-3 — the exact time predicates: `0 < exp-iat <= 300000`, `exp > now` strict, `iat <= now+30000`; an old iat is not a skew refusal', () => {
    const now = 1767225600000
    const at = (iat: number, exp: number): string | null => capabilityTimeProblem({ iat, exp }, now)
    expect(at(now - 1_000, now), 'exp == now is expired').toBe('expired')
    expect(at(now - 1_000, now - 1), 'exp < now is expired').toBe('expired')
    expect(at(now, now), 'exp == iat is refused').toBe('exp<=iat')
    expect(at(now, now + 300_000), 'the 300000 ms TTL is accepted').toBeNull()
    expect(at(now, now + 300_001), '300001 ms is refused').toBe('ttl')
    expect(at(now, now), 'a zero-lifetime token is refused').not.toBeNull()
    expect(at(now + 30_000, now + 30_000 + 300_000), 'iat == now+30000 with the full TTL is accepted').toBeNull()
    expect(at(now + 30_001, now + 30_001 + 300_000), 'iat == now+30001 is a future skew refusal').toBe('iat-skew')
    expect(at(now - 60_000, now - 60_000 + 300_000), 'an old iat (60 s) is accepted until its exp').toBeNull()
  })

  it('CAP-4 — the closed request and snapshot grammar: the manifest asks, the operator’s snapshot is the policy', () => {
    expect(capabilityRequestProblem({ audience: 'a', scope: 's', keyIdRef: 'ring' })).toBeNull()
    expect(capabilityRequestProblem({ audience: 'a', scope: 's', keyIdRef: 'ring', policyDigest: 'x' })).toBe('capability.policyDigest')
    expect(capabilityRequestProblem({ audience: 'a', scope: 's', keyIdRef: 'ring', allowedModules: ['m'] })).toBe('capability.allowedModules')
    expect(capabilityRequestProblem({ audience: '', scope: 's', keyIdRef: 'ring' })).toBe('capability.audience')
    expect(capabilityRequestProblem(null)).toBe('capability')

    const modules = Array.from({ length: MAX_POLICY_MODULES }, (_, index) => `m-${String(index)}`)
    const snapshot = (allowedModules: string[], digest: string = VECTOR.policyDigest) => ({
      audience: 'a',
      scope: 's',
      keyIdRef: 'ring',
      allowedModules,
      policyDigest: digest,
      approvedAt: '2026-12-22T00:00:00Z',
      approvedBy: 'operator',
    })
    expect(capabilitySnapshotProblem(snapshot([...modules].sort())), '64 sorted-unique modules are admitted').toBeNull()
    expect(capabilitySnapshotProblem(snapshot([...modules, 'm-64'].sort())), '65 modules are refused').toBe('capabilityPolicy.allowedModules')
    expect(capabilitySnapshotProblem(snapshot(['m', 'm'])), 'a duplicate is refused').toBe('capabilityPolicy.allowedModules')
    expect(capabilitySnapshotProblem(snapshot(['m-2', 'm-1'])), 'an unsorted allowlist is refused').toBe('capabilityPolicy.allowedModules')
    expect(capabilitySnapshotProblem(snapshot(['bad module'])), 'the allowlist uses the module grammar').toBe('capabilityPolicy.allowedModules')
    expect(capabilitySnapshotProblem(snapshot(['m'], 'not-a-digest')), 'the digest is 64 hex').toBe('capabilityPolicy.policyDigest')
  })

  it('CAP-5 — the role set, the precedence and the module-name grammar', () => {
    expect(capabilityRolesOf(['admin', 'operator', 'user']), 'only the builtin role subset is signed, in a fixed order').toEqual(['user', 'admin'])
    expect(capabilityRolesOf(['operator']), 'a non-builtin role is never signed').toEqual([])
    expect(effectiveCapabilityRole(['user', 'admin']), 'admin outranks user').toBe('admin')
    expect(effectiveCapabilityRole(['guest', 'user'])).toBe('user')
    expect(effectiveCapabilityRole(['operator']), 'no builtin role is no effective role').toBeNull()
    expect(moduleNameConforms('emerald-editor')).toBe(true)
    expect(moduleNameConforms('Bad_Name')).toBe(false)
    expect(moduleNameConforms('a'.repeat(65))).toBe(false)
    expect(moduleNameConforms('a'.repeat(64))).toBe(true)
  })
})
