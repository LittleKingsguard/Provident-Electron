// tests/unit/capability-signer.test.ts — **THE ED25519 ISSUER'S ROWS** (FR-FOUNDATION-01, 0.5.0): the claims a token carries
// (the builtin role subset, the human-empty/agent-empty arms, the origin, the opaque `sub`, the live session), the exact
// time predicates, the ring's provision/overlap/retire life, and the separate control capability. Every token is verified
// with `node:crypto` against the ring's public half, so a serializer drift fails here rather than at the bridge.

import { createPublicKey, verify } from 'node:crypto'

import { describe, expect, it } from 'vitest'

import type { HostInvocationContext, InvocationCaller } from '../../src/shared/module-contract.js'
import { CAPABILITY_MAX_TOKEN_BYTES } from '../../src/shared/capability.js'
import { createCapabilityRing, generateControlKeyPair, signControlCapability } from '../../src/main/modules/capability-signer.js'

const caller = (overrides: Partial<InvocationCaller> = {}): HostInvocationContext => ({
  principalId: 'principal-1',
  roles: ['guest', 'user', 'admin', 'module:emerald-editor.Editor'],
  kind: 'human',
  transport: 'window',
  sessionId: 'session-1',
  correlationId: 'corr-1',
  invocation: Symbol('invocation'),
  ...overrides,
})

const decode = (token: string): { header: unknown; payload: unknown; signingInput: string } => {
  const [header, payload, signature] = token.split('.')
  if (header === undefined || payload === undefined || signature === undefined) throw new Error('not a token')
  return { header: JSON.parse(Buffer.from(header, 'base64url').toString('utf8')), payload: JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')), signingInput: `${header}.${payload}` }
}

describe('capability signer · the Ed25519 issuer (FR-FOUNDATION-01)', () => {
  it('CG-1 — a token carries the builtin role subset, the origin, the opaque principal and the live session, and verifies', () => {
    const ring = createCapabilityRing({ keyIdRef: 'ring-1', now: () => 1_000_000 })
    const issued = ring.issue({
      module: 'emerald-editor',
      invocation: caller(),
      audience: 'emerald-gnosis',
      scope: 'emerald-store:gnosis',
    })
    expect(issued.ok).toBe(true)
    if (!issued.ok) return
    const { header, payload, signingInput } = decode(issued.token)
    expect(header).toEqual({ alg: 'Ed25519', kid: issued.kid })
    expect(payload).toMatchObject({
      v: 1,
      aud: 'emerald-gnosis',
      scope: 'emerald-store:gnosis',
      sub: 'principal-1',
      module: 'emerald-editor',
      // The module role is NOT signed; the builtin set is, in precedence order.
      roles: ['guest', 'user', 'admin'],
      kind: 'human',
      transport: 'window',
      sessionId: 'session-1',
      iat: 1_000_000,
      exp: 1_060_000,
      kid: issued.kid,
    })
    expect((payload as { jti: string }).jti).toMatch(/^[0-9a-f]{32}$/u)
    const [headerPart, payloadPart, signaturePart] = issued.token.split('.')
    expect(`${headerPart}.${payloadPart}`).toBe(signingInput)
    const key = ring.snapshot(1_000_000)[0]
    expect(key, 'the issuing key is in the ring').toBeDefined()
    const ok = verify(null, Buffer.from(signingInput, 'utf8'), createPublicKey(key!.publicKey), Buffer.from(signaturePart!, 'base64url'))
    expect(ok, 'the signature verifies with the public half').toBe(true)
  })

  it('CG-2 — a human with no builtin role is signed as guest; an agent signs an empty role set and no session', () => {
    const ring = createCapabilityRing({ keyIdRef: 'ring-1', now: () => 1_000_000 })
    const human = ring.issue({ module: 'm', invocation: caller({ roles: ['module:m.Role'] }), audience: 'a', scope: 's' })
    expect(human.ok && human.claims.roles).toEqual(['guest'])
    const agent = ring.issue({ module: 'm', invocation: caller({ kind: 'agent', transport: 'stdio', roles: ['user'], sessionId: undefined }), audience: 'a', scope: 's' })
    expect(agent.ok && agent.claims.roles).toEqual([])
    expect(agent.ok && agent.claims.sessionId).toBeUndefined()
  })

  it('CG-3 — the time predicates and the token size bound hold at issuance', () => {
    const ring = createCapabilityRing({ keyIdRef: 'ring-1', now: () => 1_000_000 })
    expect(ring.issue({ module: 'm', invocation: caller(), audience: 'a', scope: 's', ttlMs: 300_001 })).toMatchObject({ ok: false, reason: 'capability-time' })
    expect(ring.issue({ module: 'm', invocation: caller(), audience: 'a', scope: 's', ttlMs: 0 })).toMatchObject({ ok: false, reason: 'capability-time' })
    const issued = ring.issue({ module: 'm', invocation: caller(), audience: 'a', scope: 's', ttlMs: 300_000 })
    expect(issued.ok).toBe(true)
    if (issued.ok) expect(Buffer.byteLength(issued.token, 'utf8')).toBeLessThanOrEqual(CAPABILITY_MAX_TOKEN_BYTES)
  })

  it('CG-4 — the ring provisions a fresh kid, overlaps the old one and retires it; no live key refuses by name', () => {
    let now = 1_000_000
    const ring = createCapabilityRing({ keyIdRef: 'ring-1', now: () => now })
    const first = ring.snapshot()[0]!
    const second = ring.provision()
    expect(second.kid).not.toBe(first.kid)
    expect(ring.snapshot().map((key) => key.kid)).toEqual([first.kid, second.kid])
    expect(ring.active().at(-1)!.kid, 'the newest key issues').toBe(second.kid)
    expect(ring.overlap(first.kid, 1_500_000)).toBe(true)
    now = 1_400_000
    expect(ring.active().at(-1)!.kid, 'the overlapped kid still verifies but never issues').toBe(second.kid)
    expect(ring.snapshot().map((key) => key.kid), 'both kids remain in the snapshot through the overlap').toEqual([first.kid, second.kid])
    now = 1_600_000
    expect(ring.snapshot().map((key) => key.kid), 'past the overlap it is not live').toEqual([second.kid])
    expect(ring.retire(second.kid)).toBe(true)
    expect(ring.issue({ module: 'm', invocation: caller(), audience: 'a', scope: 's' })).toMatchObject({ ok: false, reason: 'capability-key-unavailable' })
  })

  it('CG-5 — the control capability is a separate closed schema, bound to the connection nonce and signed by the control key', () => {
    // The control private key is generated for the row; only its public half verifies.
    const pair = generateControlKeyPair()
    const signed = signControlCapability({ kid: 'control-1', privateKeyPem: pair.privateKey, connNonce: 'a'.repeat(32), now: 1_000_000 })
    expect(signed.ok).toBe(true)
    if (!signed.ok) return
    expect(signed.claims).toMatchObject({ v: 1, typ: 'control', aud: 'provident-control', scope: 'service-control', sub: 'host', connNonce: 'a'.repeat(32), kid: 'control-1' })
    const [header, payload, signature] = signed.token.split('.')
    expect(verify(null, Buffer.from(`${header}.${payload}`, 'utf8'), createPublicKey(pair.publicKey), Buffer.from(signature!, 'base64url'))).toBe(true)
    expect(signControlCapability({ kid: 'control-1', privateKeyPem: pair.privateKey, connNonce: 'short' })).toMatchObject({ ok: false, reason: 'connNonce' })
    expect(signControlCapability({ kid: 'control-1', privateKeyPem: 'not-a-key', connNonce: 'a'.repeat(32) })).toMatchObject({ ok: false, reason: 'key' })
  })
})
