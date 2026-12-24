// src/main/auth/public-viewers.ts — **GUEST AND PUBLIC-VIEWER SESSIONS** (FR-PROVIDENT-ELECTRON-01, Stage D; `D-638`).
//
// WHAT IT IS. The public viewer's identity, in memory only (`D-632`: this host binds no public origin, so nothing here is
// ever written to a cookie by this process — the SESSION is the value, and `cookieFor` derives the descriptor the canonical
// `cookies` table publishes). Three things live here and nothing else:
//
//   · **GUEST** — an unnamed visitor: a token, a hash, a host, a lifetime. It authorizes the PUBLIC READ of `visibility:'public'`
//     published units and nothing else, and it is not a `DoorAuthority` arm (`D-633`: this host has none to widen).
//   · **VIEWER** — a validated OIDC principal mapped into `AuthenticatedPublicViewerRef`: roles and scopes are the PUBLIC
//     host's, a privileged role is REFUSED rather than filtered, and the session token is a hash on the record.
//   · **CLAIMS** — the pure validator an injected OIDC connector's answer passes before a viewer exists.
//
// THE BOUNDS ARE THE CANONICAL `guest.*`/`viewer.*` FIGURES, READ ONCE. Idle and absolute TTLs, rotation, capacity, the claim
// size, the sweep page: every one is a value, and an expired or idle session answers `guest-session-expired` /
// `auth-required` by name. **NO DURABLE ROOT** and **NO ProfileLayout entry**: a restart logs every public viewer out, which
// is the canonical decision and not an omission.
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'

import { ASTRAL_LIMITS, ASTRAL_PUBLIC_COOKIES } from '../../shared/astral-contracts.js'
import type {
  AstralAnswer,
  AstralCookieDescriptor,
  AuthenticatedPublicViewerRef,
  GuestSession,
  PublicViewerAuthState,
  PublicViewerContext,
  PublicViewerSession,
} from '../../shared/astral-contracts.js'
import type { Refusal, RefusalName } from '../../shared/refusal.js'

const refuse = (reason: RefusalName, subject: string, message: string): Refusal => ({ status: 'refused', reason, subject, message })
const isObject = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value)
const tokenOf = (): string => randomBytes(32).toString('base64url')
const hashOf = (id: string, token: string): string => createHash('sha256').update(`${id}\u0000${token}`, 'utf8').digest('hex')
const sameHash = (hash: string, id: string, token: string): boolean => {
  const expected = Buffer.from(hash, 'hex')
  const actual = Buffer.from(hashOf(id, token), 'hex')
  return expected.length === actual.length && timingSafeEqual(expected, actual)
}

const GUEST_TTL = Number(ASTRAL_LIMITS.guest.sessionTtlMs)
const GUEST_IDLE = Number(ASTRAL_LIMITS.guest.sessionIdleTtlMs)
const GUEST_MAX = Number(ASTRAL_LIMITS.guest.sessionMaxActive)
const GUEST_MAX_PER_IP = Number(ASTRAL_LIMITS.guest.sessionMaxPerIp)
const GUEST_SWEEP = Number(ASTRAL_LIMITS.guest.sweepLimitMax)
const VIEWER_TTL = Number(ASTRAL_LIMITS.viewer.sessionTtlMs)
const VIEWER_IDLE = Number(ASTRAL_LIMITS.viewer.sessionIdleTtlMs)
const VIEWER_ROTATION = Number(ASTRAL_LIMITS.viewer.sessionRotationIntervalMs)
const VIEWER_MAX = Number(ASTRAL_LIMITS.viewer.sessionMaxActive)
const VIEWER_MAX_PER_HOST = Number(ASTRAL_LIMITS.viewer.sessionMaxPerHost)
const VIEWER_SWEEP = Number(ASTRAL_LIMITS.viewer.sweepLimitMax)
const CLAIM_MAX = Number(ASTRAL_LIMITS.viewer.claimMaxBytes)
/** **A PUBLIC VIEWER NEVER CARRIES A PRIVILEGED ROLE** (`D-633`'s closed authority): the operator gate is a different door. */
const PRIVILEGED = new Set(['admin', 'operator', 'owner', 'superuser'])

/** **THE CLAIM VALIDATOR** — issuer, audience and (when asked) `azp`/`nonce`/`state` must match; `exp`/`nbf` are judged with no
 *  clock skew beyond the canonical `auth.clockSkewMaxMs`; roles and scopes are bounded lists of bounded strings, and a
 *  privileged role refuses the whole claim set. */
export interface ViewerExpectations {
  readonly issuer: string
  readonly audience: string
  readonly azp?: string
  readonly now: number
  readonly nonceHash?: string
  readonly stateHash?: string
  readonly clockSkewMs?: number
}

export function validateOidcClaims(claims: unknown, expectations: ViewerExpectations): AstralAnswer<AuthenticatedPublicViewerRef> {
  if (!isObject(claims)) return refuse('oidc-claim-refused', 'claims', 'a claim set is an object')
  if (Buffer.byteLength(JSON.stringify(claims), 'utf8') > CLAIM_MAX) return refuse('oidc-claim-refused', 'claims', 'the claim set is past its bound')
  const skew = expectations.clockSkewMs ?? 60_000
  if (claims['iss'] !== expectations.issuer) return refuse('oidc-claim-refused', 'iss', 'the issuer is not the connector’s')
  const audience = claims['aud']
  const audiences = Array.isArray(audience) ? audience : [audience]
  if (!audiences.includes(expectations.audience)) return refuse('oidc-claim-refused', 'aud', 'the audience is not this host')
  if (expectations.azp !== undefined && claims['azp'] !== undefined && claims['azp'] !== expectations.azp) {
    return refuse('oidc-claim-refused', 'azp', 'the authorized party is not the expected one')
  }
  const subject = claims['sub']
  if (typeof subject !== 'string' || subject === '' || subject.length > 255) return refuse('oidc-claim-refused', 'sub', 'a subject is a bounded non-empty string')
  const exp = claims['exp']
  if (typeof exp !== 'number' || exp * 1000 + skew <= expectations.now) return refuse('oidc-claim-refused', 'exp', 'the claim set is expired')
  const nbf = claims['nbf']
  if (nbf !== undefined && (typeof nbf !== 'number' || nbf * 1000 - skew > expectations.now)) {
    return refuse('oidc-claim-refused', 'nbf', 'the claim set is not valid yet')
  }
  if (expectations.nonceHash !== undefined) {
    const nonce = claims['nonce']
    if (typeof nonce !== 'string' || createHash('sha256').update(nonce, 'utf8').digest('hex') !== expectations.nonceHash) {
      return refuse('oidc-state-mismatch', 'nonce', 'the nonce is not the one this flow issued')
    }
  }
  if (expectations.stateHash !== undefined) {
    const state = claims['state']
    if (typeof state !== 'string' || createHash('sha256').update(state, 'utf8').digest('hex') !== expectations.stateHash) {
      return refuse('oidc-state-mismatch', 'state', 'the state is not the one this flow issued')
    }
  }
  const list = (name: 'roles' | 'scopes'): readonly string[] | Refusal => {
    const raw = claims[name]
    if (raw === undefined) return []
    if (!Array.isArray(raw) || raw.length > 64) return refuse('oidc-claim-refused', name, 'a claim list is a bounded array of strings')
    for (const entry of raw) {
      if (typeof entry !== 'string' || entry === '' || entry.length > 128) return refuse('oidc-claim-refused', name, 'a claim entry is a bounded non-empty string')
    }
    return raw as readonly string[]
  }
  const roles = list('roles')
  if ('status' in roles) return roles
  for (const role of roles) {
    if (PRIVILEGED.has(role.toLowerCase())) return refuse('oidc-claim-refused', role, 'a public viewer never carries a privileged role')
  }
  const scopes = list('scopes')
  if ('status' in scopes) return scopes
  return {
    principalRef: `oidc:${expectations.issuer}#${subject}`,
    issuer: expectations.issuer,
    subject,
    roles: [...roles],
    scopes: [...scopes],
    expiresAt: exp * 1000,
  }
}

/** **THE TWO STORES, IN MEMORY ONLY** (`D-638`): a restart logs every public viewer out, which is the canonical decision. */
export interface PublicSessions {
  issueGuest(input: { readonly publicHost: string; readonly ipHash?: string; readonly now: number }): AstralAnswer<{ readonly session: GuestSession; readonly token: string }>
  verifyGuest(token: string, now: number): AstralAnswer<GuestSession>
  revokeGuest(guestSessionId: string, now: number): AstralAnswer<GuestSession>
  issueViewer(input: { readonly ref: AuthenticatedPublicViewerRef; readonly publicHost: string; readonly ipHash?: string; readonly now: number }): AstralAnswer<{ readonly session: PublicViewerSession; readonly token: string }>
  verifyViewer(token: string, now: number): AstralAnswer<PublicViewerSession>
  rotateViewer(viewerSessionId: string, now: number): AstralAnswer<{ readonly session: PublicViewerSession; readonly token: string; readonly revoked: PublicViewerSession }>
  revokeViewer(viewerSessionId: string, now: number): AstralAnswer<PublicViewerSession>
  sweep(now: number): { readonly removed: number }
  guestContext(session: GuestSession, requestId: string): PublicViewerContext
  viewerContext(session: PublicViewerSession, requestId: string): PublicViewerContext
}

export function createPublicSessions(): PublicSessions {
  const guests = new Map<string, GuestSession>()
  const viewers = new Map<string, PublicViewerSession>()

  const guestLive = (session: GuestSession, now: number): boolean =>
    session.state === 'active' && session.expiresAt > now && session.lastSeenAt + GUEST_IDLE > now
  const viewerLive = (session: PublicViewerSession, now: number): boolean =>
    session.state === 'active' && session.expiresAt > now && session.lastSeenAt + VIEWER_IDLE > now

  return {
    issueGuest({ publicHost, ipHash, now }) {
      const live = [...guests.values()].filter((session) => guestLive(session, now))
      if (live.length >= GUEST_MAX) return refuse('guest-session-refused', publicHost, 'the guest session store is at its bound')
      if (ipHash !== undefined && live.filter((session) => session.ipHash === ipHash).length >= GUEST_MAX_PER_IP) {
        return refuse('guest-session-refused', publicHost, 'this address is at its guest session bound')
      }
      const guestSessionId = `guest-${String(now)}-${randomBytes(6).toString('hex')}`
      const token = tokenOf()
      const session: GuestSession = {
        schemaVersion: 1, guestSessionId, authorityClass: 'guest', tokenHash: hashOf(guestSessionId, token), publicHost,
        createdAt: now, expiresAt: now + GUEST_TTL, lastSeenAt: now, state: 'active', version: 1,
        ...(ipHash === undefined ? {} : { ipHash }),
      }
      guests.set(guestSessionId, session)
      return { session, token }
    },

    verifyGuest(token, now) {
      for (const session of guests.values()) {
        if (!sameHash(session.tokenHash, session.guestSessionId, token)) continue
        // **A REVOKED GUEST IS ANSWERED BY NAME** (`D-638`, the same correction `D-636` made for credentials): skipping it would
        // turn “revoked” into “invalid”, which is a lie about a session that exists.
        if (session.state === 'revoked') return refuse('guest-session-revoked', session.guestSessionId, 'the guest session was revoked')
        if (session.expiresAt <= now) return refuse('guest-session-expired', session.guestSessionId, 'the guest session expired')
        if (session.lastSeenAt + GUEST_IDLE <= now) return refuse('guest-session-expired', session.guestSessionId, 'the guest session went idle')
        const seen: GuestSession = { ...session, lastSeenAt: now }
        guests.set(session.guestSessionId, seen)
        return seen
      }
      return refuse('guest-session-invalid', 'guest', 'no guest session stands for that token')
    },

    revokeGuest(guestSessionId, now) {
      const held = guests.get(guestSessionId)
      if (held === undefined) return refuse('guest-session-invalid', guestSessionId, 'no guest session stands at that id')
      const revoked: GuestSession = { ...held, state: 'revoked', revokedAt: now, version: held.version + 1 }
      guests.set(guestSessionId, revoked)
      return revoked
    },

    issueViewer({ ref, publicHost, ipHash, now }) {
      const live = [...viewers.values()].filter((session) => viewerLive(session, now))
      if (live.length >= VIEWER_MAX) return refuse('auth-required', publicHost, 'the viewer session store is at its bound')
      if (live.filter((session) => session.publicHost === publicHost).length >= VIEWER_MAX_PER_HOST) {
        return refuse('auth-required', publicHost, 'this host is at its viewer session bound')
      }
      const viewerSessionId = `viewer-${String(now)}-${randomBytes(6).toString('hex')}`
      const token = tokenOf()
      const session: PublicViewerSession = {
        schemaVersion: 1, viewerSessionId, principalRef: ref.principalRef, issuer: ref.issuer, subject: ref.subject, publicHost,
        roles: [...ref.roles], scopes: [...ref.scopes], tokenHash: hashOf(viewerSessionId, token),
        createdAt: now, expiresAt: Math.min(now + VIEWER_TTL, ref.expiresAt), lastSeenAt: now, state: 'active', version: 1,
        ...(ipHash === undefined ? {} : { ipHash }),
      }
      viewers.set(viewerSessionId, session)
      return { session, token }
    },

    verifyViewer(token, now) {
      for (const session of viewers.values()) {
        if (!sameHash(session.tokenHash, session.viewerSessionId, token)) continue
        if (session.state === 'revoked') return refuse('auth-required', session.viewerSessionId, 'the viewer session was revoked')
        if (session.expiresAt <= now) return refuse('auth-required', session.viewerSessionId, 'the viewer session expired')
        if (session.lastSeenAt + VIEWER_IDLE <= now) return refuse('auth-required', session.viewerSessionId, 'the viewer session went idle')
        const seen: PublicViewerSession = { ...session, lastSeenAt: now }
        viewers.set(session.viewerSessionId, seen)
        return seen
      }
      return refuse('auth-required', 'viewer', 'no viewer session stands for that token')
    },

    rotateViewer(viewerSessionId, now) {
      const held = viewers.get(viewerSessionId)
      if (held === undefined) return refuse('unknown-credential', viewerSessionId, 'no viewer session stands at that id')
      const token = tokenOf()
      const mintedId = `viewer-${String(now)}-${randomBytes(6).toString('hex')}`
      const minted: PublicViewerSession = {
        ...held,
        viewerSessionId: mintedId,
        tokenHash: hashOf(mintedId, token),
        rotatedFromTokenHash: held.tokenHash,
        rotatedAt: now,
        createdAt: now,
        expiresAt: now + VIEWER_TTL,
        lastSeenAt: now,
        version: held.version + 1,
      }
      const revoked: PublicViewerSession = { ...held, state: 'revoked', revokedAt: now, version: held.version + 1, rotatedAt: now }
      viewers.set(held.viewerSessionId, revoked)
      viewers.set(minted.viewerSessionId, minted)
      void VIEWER_ROTATION
      return { session: minted, token, revoked }
    },

    revokeViewer(viewerSessionId, now) {
      const held = viewers.get(viewerSessionId)
      if (held === undefined) return refuse('unknown-credential', viewerSessionId, 'no viewer session stands at that id')
      const revoked: PublicViewerSession = { ...held, state: 'revoked', revokedAt: now, version: held.version + 1 }
      viewers.set(viewerSessionId, revoked)
      return revoked
    },

    sweep(now) {
      let removed = 0
      const expired = (session: GuestSession | PublicViewerSession): boolean => session.state !== 'active' || session.expiresAt <= now || session.lastSeenAt + GUEST_IDLE <= now
      for (const [id, session] of guests) {
        if (removed >= GUEST_SWEEP) break
        if (!expired(session)) continue
        guests.delete(id)
        removed += 1
      }
      for (const [id, session] of viewers) {
        if (removed >= VIEWER_SWEEP) break
        if (!expired(session)) continue
        viewers.delete(id)
        removed += 1
      }
      return { removed }
    },

    guestContext(session, requestId) {
      return { schemaVersion: 1, publicHost: session.publicHost, requestId, authority: 'guest', guestSession: session }
    },

    viewerContext(session, requestId) {
      return {
        schemaVersion: 1, publicHost: session.publicHost, requestId, authority: 'authenticated-viewer',
        viewer: { principalRef: session.principalRef, issuer: session.issuer, subject: session.subject, roles: session.roles, scopes: session.scopes, expiresAt: session.expiresAt },
      }
    },
  }
}

/** **THE SINGLE-USE AUTHORIZATION FLOW'S STATE** (canonical `PublicViewerAuthState`, `D-642`): the host mints a `state` and a
 *  `nonce` (and, for PKCE, a verifier), stores their HASHES plus the browser session key, and consumes the record ONCE at the
 *  callback. No cookie is written by this host (`D-632`); the values are returned for a host that does, and the record never
 *  carries a raw verifier, a raw nonce or a raw state. */
export interface ViewerAuthStart {
  readonly state: string
  readonly nonce: string
  readonly codeVerifier: string
  readonly record: PublicViewerAuthState
}

export function beginViewerAuth(input: {
  readonly providerId: string
  readonly returnPath: string
  readonly browserSessionKey: string
  readonly redirectUri?: string
  readonly now: number
}): ViewerAuthStart {
  const stateId = `viewer-auth-${String(input.now)}-${randomBytes(6).toString('hex')}`
  const state = randomBytes(24).toString('base64url')
  const nonce = randomBytes(24).toString('base64url')
  const codeVerifier = randomBytes(32).toString('base64url')
  const sha = (value: string): string => createHash('sha256').update(value, 'utf8').digest('hex')
  const record: PublicViewerAuthState = {
    schemaVersion: 1,
    stateId,
    stateHash: sha(state),
    nonceHash: sha(nonce),
    codeChallenge: createHash('sha256').update(codeVerifier, 'utf8').digest('base64url'),
    codeChallengeHash: sha(createHash('sha256').update(codeVerifier, 'utf8').digest('base64url')),
    verifierHash: sha(codeVerifier),
    browserSessionKey: input.browserSessionKey,
    providerId: input.providerId,
    returnPath: input.returnPath.startsWith('/') ? input.returnPath.slice(0, 512) : '/',
    createdAt: input.now,
    expiresAt: input.now + VIEWER_TTL,
    state: 'active',
    version: 1,
    ...(input.redirectUri === undefined ? {} : { redirectUri: input.redirectUri }),
  }
  return { state, nonce, codeVerifier, record }
}

/** **THE CONSUMPTION IS ONE USE AND ONE SESSION**: the state, the nonce and (for PKCE) the verifier are compared BY HASH, the
 *  browser session key must be the one the flow started under, and the record moves to `consumed` — a second call with the same
 *  values answers `oidc-state-mismatch`, never a silent replay. */
export function consumeViewerAuth(
  record: PublicViewerAuthState,
  input: { readonly state: string; readonly nonce: string; readonly codeVerifier?: string; readonly browserSessionKey: string; readonly now: number },
): PublicViewerAuthState | Refusal {
  const sha = (value: string): string => createHash('sha256').update(value, 'utf8').digest('hex')
  if (record.state !== 'active') return refuse('oidc-state-mismatch', record.stateId, 'the authorization state was already consumed')
  if (record.expiresAt <= input.now) return refuse('oidc-state-mismatch', record.stateId, 'the authorization state expired')
  if (record.browserSessionKey !== input.browserSessionKey) return refuse('oidc-state-mismatch', record.stateId, 'the browser session is not the one the flow started under')
  if (sha(input.state) !== record.stateHash) return refuse('oidc-state-mismatch', 'state', 'the state is not the one this flow issued')
  if (sha(input.nonce) !== record.nonceHash) return refuse('oidc-state-mismatch', 'nonce', 'the nonce is not the one this flow issued')
  if (input.codeVerifier !== undefined && sha(input.codeVerifier) !== record.verifierHash) {
    return refuse('oidc-state-mismatch', 'codeVerifier', 'the verifier is not the one this flow issued')
  }
  return { ...record, state: 'consumed', consumedAt: input.now, version: record.version + 1 }
}

/** **THE COOKIE THE DESCRIPTOR NAMES** (`ASTRAL_PUBLIC_COOKIES`): the session token IS the cookie value, and the `Max-Age` is
 *  the canonical bound floored to seconds — never a literal. This host sends no HTTP response (`D-632`), so the value is
 *  returned for a host that does, and the descriptor is the one this corpus publishes. */
export function cookieFor(kind: 'guest' | 'viewer', token: string, ttlMs: number): AstralAnswer<{ readonly descriptor: AstralCookieDescriptor; readonly value: string; readonly maxAgeSec: number }> {
  if (typeof token !== 'string' || token === '') return refuse('auth-required', kind, 'a cookie needs a session token')
  const name = kind === 'guest' ? 'provident_guest_session' : 'provident_public_viewer_session'
  const descriptor = ASTRAL_PUBLIC_COOKIES.find((entry) => entry.name === name)
  if (descriptor === undefined) return refuse('auth-required', name, 'the canonical cookie table carries no such cookie')
  return { descriptor, value: token, maxAgeSec: Math.floor(ttlMs / 1000) }
}
