// tests/integration/auth/public-viewers.test.ts — **GUEST AND PUBLIC-VIEWER SESSIONS** (FR-PROVIDENT-ELECTRON-01, Stage D;
// `D-638`). In-memory sessions, the claim validator, the rotation's inverse, the cookies the canonical table names, and the
// sweep. UNMARKED and GATING (`D-40`).
import { createHash } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { beginViewerAuth, consumeViewerAuth, cookieFor, createPublicSessions, validateOidcClaims } from '../../../src/main/auth/public-viewers.js'
import { createContentStore } from '../../../src/main/content-store/index.js'
import type { AuthenticatedPublicViewerRef, PublicViewerContext } from '../../../src/shared/astral-contracts.js'
import type { Refusal } from '../../../src/shared/refusal.js'

let clock = 1_700_000_000_000
let root = ''

beforeEach(() => {
  clock = 1_700_000_000_000
  root = mkdtempSync(join(tmpdir(), 'provident-viewers-'))
})
afterEach(() => rmSync(root, { recursive: true, force: true }))

const sha = (value: string): string => createHash('sha256').update(value, 'utf8').digest('hex')
const refusalOf = (answer: unknown): Refusal => {
  const held = answer as Refusal
  if (held?.status !== 'refused') throw new Error(`expected a refusal, got ${JSON.stringify(answer)}`)
  return held
}
const answered = <T>(answer: T | Refusal): T => {
  if ((answer as Refusal)?.status === 'refused') throw new Error(`expected an answer, got ${JSON.stringify(answer)}`)
  return answer as T
}
const claims = (over: Record<string, unknown> = {}) => ({
  iss: 'https://issuer.example', aud: 'provident-public', sub: 'subject-1', exp: Math.floor(clock / 1000) + 600,
  roles: ['reader'], scopes: ['units:read'], ...over,
})
const expectations = () => ({ issuer: 'https://issuer.example', audience: 'provident-public', now: clock })

describe('public-viewers · guests, viewers and claims (`D-638`)', () => {
  it('DJ-1 · A GUEST SESSION ROUND-TRIPS AND IS ANSWERED BY NAME AFTER REVOCATION — the context it yields is the guest arm, and an unknown token is `guest-session-invalid`', () => {
    const sessions = createPublicSessions()
    const issued = answered(sessions.issueGuest({ publicHost: 'public.localhost', now: clock }))
    expect(issued.session.authorityClass).toBe('guest')
    expect(issued.session.tokenHash, 'the record carries the hash, never the token').not.toBe(issued.token)

    const live = answered(sessions.verifyGuest(issued.token, clock))
    expect(live.guestSessionId).toBe(issued.session.guestSessionId)
    const context = sessions.guestContext(live, 'req-1')
    expect(context).toMatchObject({ authority: 'guest', publicHost: 'public.localhost' })

    answered(sessions.revokeGuest(issued.session.guestSessionId, clock))
    expect(refusalOf(sessions.verifyGuest(issued.token, clock)).reason, 'a revoked guest is answered REVOKED, not invalid').toBe('guest-session-revoked')
    expect(refusalOf(sessions.verifyGuest('A'.repeat(43), clock)).reason).toBe('guest-session-invalid')
  })

  it('DJ-2 · THE LIFETIME AND THE IDLE BOUND — an expired session and an idle one both answer `guest-session-expired`', () => {
    const sessions = createPublicSessions()
    const expired = answered(sessions.issueGuest({ publicHost: 'public.localhost', now: clock }))
    clock += 3_600_000 + 1
    expect(refusalOf(sessions.verifyGuest(expired.token, clock)).reason).toBe('guest-session-expired')

    clock = 1_700_000_000_000
    const idle = answered(sessions.issueGuest({ publicHost: 'public.localhost', now: clock }))
    clock += 900_000 + 1
    expect(refusalOf(sessions.verifyGuest(idle.token, clock)).reason).toBe('guest-session-expired')
  })

  it('DJ-3 · A VALIDATED VIEWER REACHES THE PROVIDER’S GATE — the claims become a ref, the ref becomes a session, and the session’s context sees an `authenticated` unit a guest may not', async () => {
    const ref = answered(validateOidcClaims(claims(), expectations()))
    expect(ref).toMatchObject({ issuer: 'https://issuer.example', subject: 'subject-1', roles: ['reader'] })
    const sessions = createPublicSessions()
    const issued = answered(sessions.issueViewer({ ref, publicHost: 'public.localhost', now: clock }))
    const live = answered(sessions.verifyViewer(issued.token, clock))
    const context = sessions.viewerContext(live, 'req-2')
    expect(context.authority).toBe('authenticated-viewer')
    expect(context.viewer?.principalRef).toBe(ref.principalRef)

    const store = createContentStore({ root: join(root, 'content') })
    await store.reconstruct()
    const door = store.doorFor('ac-mod')
    answered(await door.writeUnit({ schemaVersion: 1, unitId: 'u-auth', slug: 'members', title: 'Members', state: 'published', revision: 1, contentHash: '', sourceTool: 't', updatedAt: 0, version: 1, visibility: 'authenticated' }))
    const guestContext: PublicViewerContext = sessions.guestContext(answered(sessions.issueGuest({ publicHost: 'public.localhost', now: clock })).session, 'req-3')
    expect(refusalOf(await store.provider.readPublishedUnit('u-auth', guestContext)).reason, 'a guest does not see an authenticated unit').toBe('content-store-unknown')
    expect(answered(await store.provider.readPublishedUnit('u-auth', context)).metadata.unitId).toBe('u-auth')
  })

  it('DJ-4 · THE CLAIM VALIDATOR REFUSES BY NAME — the wrong issuer, the wrong audience, an expired set, a privileged role and an oversize set', () => {
    expect(refusalOf(validateOidcClaims(claims({ iss: 'https://evil.example' }), expectations())).reason).toBe('oidc-claim-refused')
    expect(refusalOf(validateOidcClaims(claims({ aud: 'another-app' }), expectations())).reason).toBe('oidc-claim-refused')
    expect(refusalOf(validateOidcClaims(claims({ exp: Math.floor(clock / 1000) - 3600 }), expectations())).reason).toBe('oidc-claim-refused')
    expect(refusalOf(validateOidcClaims(claims({ roles: ['admin'] }), expectations())).reason, 'a public viewer never carries a privileged role').toBe('oidc-claim-refused')
    expect(refusalOf(validateOidcClaims(claims({ pad: 'x'.repeat(20_000) }), expectations())).reason).toBe('oidc-claim-refused')
    const withNonce = claims({ nonce: 'a-nonce', state: 'a-state' })
    expect(answered(validateOidcClaims(withNonce, { ...expectations(), nonceHash: sha('a-nonce'), stateHash: sha('a-state') })).subject).toBe('subject-1')
    expect(refusalOf(validateOidcClaims(withNonce, { ...expectations(), nonceHash: sha('other') })).reason).toBe('oidc-state-mismatch')
  })

  it('DJ-5 · ROTATION IS THE OLD SESSION’S INVERSE — the new token works, the old one answers revoked, and the record names the hash it replaced', () => {
    const ref: AuthenticatedPublicViewerRef = answered(validateOidcClaims(claims(), expectations()))
    const sessions = createPublicSessions()
    const first = answered(sessions.issueViewer({ ref, publicHost: 'public.localhost', now: clock }))
    const rotated = answered(sessions.rotateViewer(first.session.viewerSessionId, clock))
    expect(rotated.session.rotatedFromTokenHash).toBe(first.session.tokenHash)
    expect(answered(sessions.verifyViewer(rotated.token, clock)).viewerSessionId).toBe(rotated.session.viewerSessionId)
    expect(refusalOf(sessions.verifyViewer(first.token, clock)).reason, 'the replaced session is answered REVOKED').toBe('auth-required')
    expect(rotated.revoked.state).toBe('revoked')
  })

  it('DJ-6 · THE COOKIES ARE THE CANONICAL DESCRIPTORS WITH A DERIVED MAX-AGE — the guest and viewer names, their attributes, and a floored second count', () => {
    const guest = answered(cookieFor('guest', 'a-token', 3_600_000))
    expect(guest.descriptor).toMatchObject({ name: 'provident_guest_session', origin: 'public', httpOnly: true, sameSite: 'Lax', path: '/', domain: null })
    expect(guest.maxAgeSec).toBe(3_600)
    const viewer = answered(cookieFor('viewer', 'a-token', 1_500))
    expect(viewer.descriptor.name).toBe('provident_public_viewer_session')
    expect(viewer.maxAgeSec, 'a partial second is floored, never rounded up').toBe(1)
    expect(refusalOf(cookieFor('guest', '', 1_000)).reason).toBe('auth-required')
  })

  it('DJ-8 · THE AUTHORIZATION STATE IS SINGLE-USE AND HASHED — the state, the nonce and the verifier match by hash, one browser session key, and a REPLAY refuses', () => {
    const started = beginViewerAuth({ providerId: 'connector-1', returnPath: '/units/hello', browserSessionKey: 'browser-1', now: clock })
    expect(started.record.stateHash, 'the record holds hashes, never the values').not.toBe(started.state)
    expect(started.record.verifierHash).not.toBe(started.codeVerifier)
    expect(started.record.codeChallenge, 'S256, base64url').toBe(createHash('sha256').update(started.codeVerifier, 'utf8').digest('base64url'))

    const consumed = consumeViewerAuth(started.record, { state: started.state, nonce: started.nonce, codeVerifier: started.codeVerifier, browserSessionKey: 'browser-1', now: clock })
    expect('status' in consumed, 'a well-formed consumption is a record, not a refusal').toBe(false)
    if ('status' in consumed) throw new Error('unreachable')
    expect(consumed.state).toBe('consumed')
    expect(refusalOf(consumeViewerAuth(consumed, { state: started.state, nonce: started.nonce, codeVerifier: started.codeVerifier, browserSessionKey: 'browser-1', now: clock })).reason, 'a replay refuses').toBe('oidc-state-mismatch')

    const second = beginViewerAuth({ providerId: 'connector-1', returnPath: '/', browserSessionKey: 'browser-1', now: clock })
    expect(refusalOf(consumeViewerAuth(second.record, { state: second.state, nonce: 'wrong', browserSessionKey: 'browser-1', now: clock })).reason).toBe('oidc-state-mismatch')
    expect(refusalOf(consumeViewerAuth(second.record, { state: second.state, nonce: second.nonce, browserSessionKey: 'another-browser', now: clock })).reason, 'the browser session key is part of the flow').toBe('oidc-state-mismatch')
    clock += 3_600_001
    expect(refusalOf(consumeViewerAuth(second.record, { state: second.state, nonce: second.nonce, browserSessionKey: 'browser-1', now: clock })).reason).toBe('oidc-state-mismatch')
  })

  it('DJ-7 · THE SWEEP REMOVES THE DEAD AND KEEPS THE LIVING — expired and revoked sessions leave, a live one stays', () => {
    const sessions = createPublicSessions()
    const live = answered(sessions.issueGuest({ publicHost: 'public.localhost', now: clock }))
    const stale = answered(sessions.issueGuest({ publicHost: 'public.localhost', now: clock }))
    answered(sessions.revokeGuest(stale.session.guestSessionId, clock))
    const swept = sessions.sweep(clock)
    expect(swept.removed).toBeGreaterThanOrEqual(1)
    expect(answered(sessions.verifyGuest(live.token, clock)).guestSessionId, 'the live session survives the sweep').toBe(live.session.guestSessionId)
    expect(refusalOf(sessions.verifyGuest(stale.token, clock)).reason, 'and the swept one is gone').toBe('guest-session-invalid')
  })
})
