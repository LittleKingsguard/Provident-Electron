// src/main/auth/jwt.ts — **THE ID-TOKEN VERIFIER** (`D-576`/A3). A JWS compact token is decoded, its signature is checked
// against the provider's JWK with `node:crypto`, and the OIDC claims are checked at the caller: `iss`, `aud`/`azp`, `exp`,
// `iat` and `nonce`. **No dependency is added**: the algorithms here are the ones a desktop OIDC provider actually uses
// (RS/PS/ES/EdDSA), and an algorithm outside the table is refused by name, never accepted by default.
import { constants, createPublicKey, verify, type KeyObject } from 'node:crypto'

export interface Jwk {
  readonly kty?: string
  readonly kid?: string
  readonly alg?: string
  readonly use?: string
  readonly [key: string]: unknown
}

export interface JwtHeader {
  readonly alg?: string
  readonly kid?: string
  readonly typ?: string
  readonly [key: string]: unknown
}

export interface DecodedJwt {
  readonly header: JwtHeader
  readonly claims: Readonly<Record<string, unknown>>
  readonly signingInput: Buffer
  readonly signature: Buffer
}

export interface JwtOptions {
  readonly issuer: string
  readonly audience: string
  /** `null` means "no nonce was sent"; a string must match the claim. */
  readonly nonce: string | null
  readonly now?: () => number
  readonly clockToleranceMs?: number
}

export type JwtAnswer =
  | { readonly ok: true; readonly claims: Readonly<Record<string, unknown>> }
  | { readonly ok: false; readonly reason: string }

const b64urlJson = (value: string): unknown => {
  const parsed: unknown = JSON.parse(Buffer.from(value, 'base64url').toString('utf8'))
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('not an object')
  return parsed
}

export function decodeJwt(token: string): DecodedJwt | null {
  if (typeof token !== 'string') return null
  const parts = token.split('.')
  if (parts.length !== 3) return null
  try {
    const header = b64urlJson(parts[0] as string) as JwtHeader
    const claims = b64urlJson(parts[1] as string) as Record<string, unknown>
    return {
      header,
      claims,
      signingInput: Buffer.from(`${parts[0]}.${parts[1]}`, 'utf8'),
      signature: Buffer.from(parts[2] as string, 'base64url'),
    }
  } catch {
    return null
  }
}

const ALGORITHMS: Readonly<Record<string, { readonly hash: 'sha256' | 'sha384' | 'sha512' | null; readonly kind: 'rsa' | 'pss' | 'ec' | 'ed' }>> = {
  RS256: { hash: 'sha256', kind: 'rsa' },
  RS384: { hash: 'sha384', kind: 'rsa' },
  RS512: { hash: 'sha512', kind: 'rsa' },
  PS256: { hash: 'sha256', kind: 'pss' },
  PS384: { hash: 'sha384', kind: 'pss' },
  PS512: { hash: 'sha512', kind: 'pss' },
  ES256: { hash: 'sha256', kind: 'ec' },
  ES384: { hash: 'sha384', kind: 'ec' },
  ES512: { hash: 'sha512', kind: 'ec' },
  EdDSA: { hash: null, kind: 'ed' },
}

const keyMatches = (jwk: Jwk, alg: string, kid: string | undefined): boolean => {
  if (jwk.use !== undefined && jwk.use !== 'sig') return false
  if (jwk.alg !== undefined && jwk.alg !== alg) return false
  if (kid !== undefined && jwk.kid !== undefined && jwk.kid !== kid) return false
  const expected = ALGORITHMS[alg]?.kind
  if (expected === 'rsa' || expected === 'pss') return jwk.kty === 'RSA'
  if (expected === 'ec') return jwk.kty === 'EC'
  if (expected === 'ed') return jwk.kty === 'OKP'
  return false
}

const verifySignature = (alg: string, input: Buffer, signature: Buffer, jwk: Jwk): boolean => {
  const held = ALGORITHMS[alg]
  if (held === undefined) return false
  let key: KeyObject
  try {
    key = createPublicKey({ key: jwk as unknown as JsonWebKey, format: 'jwk' })
  } catch {
    return false
  }
  try {
    if (held.kind === 'ed') return verify(null, input, key, signature)
    if (held.kind === 'pss') {
      return verify(held.hash as 'sha256' | 'sha384' | 'sha512', input, {
        key,
        padding: constants.RSA_PKCS1_PSS_PADDING,
        saltLength: constants.RSA_PSS_SALTLEN_DIGEST,
      }, signature)
    }
    if (held.kind === 'ec') {
      return verify(held.hash as 'sha256' | 'sha384' | 'sha512', input, { key, dsaEncoding: 'ieee-p1363' }, signature)
    }
    return verify(held.hash as 'sha256' | 'sha384' | 'sha512', input, key, signature)
  } catch {
    return false
  }
}

/** Verify a compact JWS against the given JWKs and the OIDC claim set. A key without a `kid` is tried by algorithm. */
export function verifyJwt(token: string, keys: readonly Jwk[], options: JwtOptions): JwtAnswer {
  const decoded = decodeJwt(token)
  if (decoded === null) return { ok: false, reason: 'the token is not a compact JWS' }
  const alg = typeof decoded.header.alg === 'string' ? decoded.header.alg : ''
  if (!(alg in ALGORITHMS)) return { ok: false, reason: `the token algorithm '${alg || '(none)'}' is not admitted` }
  const kid = typeof decoded.header.kid === 'string' ? decoded.header.kid : undefined
  const candidates = keys.filter((jwk) => keyMatches(jwk, alg, kid))
  if (candidates.length === 0) return { ok: false, reason: 'no JWK matches the token algorithm/kid' }
  if (!candidates.some((jwk) => verifySignature(alg, decoded.signingInput, decoded.signature, jwk))) {
    return { ok: false, reason: 'the token signature did not verify' }
  }
  const claims = decoded.claims
  const now = options.now === undefined ? Date.now() : options.now()
  const skew = options.clockToleranceMs ?? 60_000
  if (claims.iss !== options.issuer) return { ok: false, reason: 'the token issuer did not match' }
  const audience = claims.aud
  const audienceMatches = typeof audience === 'string'
    ? audience === options.audience
    : Array.isArray(audience)
      ? audience.includes(options.audience)
      : false
  if (!audienceMatches) return { ok: false, reason: 'the token audience did not match' }
  if (Array.isArray(audience) && audience.length > 1 && claims.azp !== options.audience) {
    return { ok: false, reason: 'the token authorized party did not match' }
  }
  if (typeof claims.exp !== 'number' || !Number.isFinite(claims.exp) || claims.exp * 1000 + skew < now) {
    return { ok: false, reason: 'the token is expired or states no expiry' }
  }
  if (typeof claims.iat !== 'number' || !Number.isFinite(claims.iat) || claims.iat * 1000 - skew > now) {
    return { ok: false, reason: 'the token states no issue time or was issued in the future' }
  }
  if (options.nonce !== null && claims.nonce !== options.nonce) {
    return { ok: false, reason: 'the token nonce did not match' }
  }
  return { ok: true, claims }
}
