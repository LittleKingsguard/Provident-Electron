// src/shared/capability.ts — **THE HOST-CAPABILITY CONTRACT'S PURE HALF** (FR-FOUNDATION-01, `0.5.0`; the canonical contract
// reconciled in `D-26`/`D-27`). It owns the mode token, the closed grammar of the policy request/snapshot, the canonical
// JSON/base64url the token's exact bytes are made of, the policy digest input, the role set and its precedence, and the
// time/size predicates. **NO `node:` IMPORT**: the renderer's graph reaches `src/shared` and the published leaf; the
// Ed25519 signature and the SHA-256 digest are the main's (`node:crypto`), never this file's.
import type { BuiltinRole } from './auth.js'
import type {
  CapabilityPolicyRequest,
  CapabilityPolicySnapshot,
  ServiceAuthMode,
} from './types.js'

/** **THE LOCKED MODE TOKEN** (`D-26`): the consumer's canonical word, mutually exclusive with the other credential arms. */
export const CAPABILITY_MODE: ServiceAuthMode = 'host-capability'
/** The token's lifetime ceiling and the clock-skew allowance, in MILLISECONDS (the canonical's units). */
export const CAPABILITY_MAX_TTL_MS = 300_000
export const CAPABILITY_MAX_SKEW_MS = 30_000
/** The raw bearer token's UTF-8 byte ceiling, measured before any decode/parse (the bridge's pre-parse step). */
export const CAPABILITY_MAX_TOKEN_BYTES = 8_192
/** The control channel's frame ceiling, measured before any JSON parse. */
export const CONTROL_MAX_MESSAGE_BYTES = 65_536
/** The service-level policy's allowlist bound (the canonical's 64; 64 admitted, 65 refused). */
export const MAX_POLICY_MODULES = 64
/** The capability-mode module-name grammar (the canonical's; capability mode only — see the admission). */
export const CAPABILITY_MODULE_NAME = /^[a-z][a-z0-9-]{0,63}$/u
/** The policy's string fields' bound. */
const CAPABILITY_TEXT_MAX = 128

export interface CapabilityHeader {
  readonly alg: 'Ed25519'
  readonly kid: string
}

export interface CapabilityClaims {
  readonly v: 1
  readonly aud: string
  readonly scope: string
  readonly sub: string
  readonly module: string
  readonly roles: readonly BuiltinRole[]
  readonly kind: 'human' | 'agent'
  readonly transport: 'stdio' | 'http' | 'window'
  readonly sessionId?: string
  readonly iat: number
  readonly exp: number
  readonly jti: string
  readonly kid: string
}

export interface ControlClaims {
  readonly v: 1
  readonly typ: 'control'
  readonly aud: 'provident-control'
  readonly scope: 'service-control'
  readonly sub: 'host'
  readonly connNonce: string
  readonly iat: number
  readonly exp: number
  readonly jti: string
  readonly kid: string
}

/** The canonical JSON: sorted object keys, compact separators, no `undefined`, no non-finite number, no function/symbol. */
function canonicalValue(value: unknown, path: string): unknown {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return value
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error(`canonical JSON: a non-finite number at ${path}`)
    return value
  }
  if (Array.isArray(value)) return value.map((entry, index) => canonicalValue(entry, `${path}[${String(index)}]`))
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      const held = (value as Record<string, unknown>)[key]
      if (held === undefined) continue
      out[key] = canonicalValue(held, `${path}.${key}`)
    }
    return out
  }
  throw new Error(`canonical JSON: ${typeof value} at ${path} is not canonical`)
}

/** **THE ONE CANONICAL JSON** the token and the policy digest are made of (the consumer's `canonicalJsonStringify`). */
export function canonicalJson(value: unknown): string {
  return JSON.stringify(canonicalValue(value, '$'))
}

const BASE64URL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'

/** **BASE64URL WITHOUT PADDING** (RFC 4648 §5), over UTF-8 bytes. */
export function base64url(value: string | Uint8Array): string {
  const bytes = typeof value === 'string' ? new TextEncoder().encode(value) : value
  let out = ''
  let index = 0
  for (; index + 2 < bytes.length; index += 3) {
    const word = (bytes[index]! << 16) | (bytes[index + 1]! << 8) | bytes[index + 2]!
    out += BASE64URL[word >> 18]! + BASE64URL[(word >> 12) & 63]! + BASE64URL[(word >> 6) & 63]! + BASE64URL[word & 63]!
  }
  const rest = bytes.length - index
  if (rest === 1) {
    const word = bytes[index]! << 16
    out += BASE64URL[word >> 18]! + BASE64URL[(word >> 12) & 63]!
  } else if (rest === 2) {
    const word = (bytes[index]! << 16) | (bytes[index + 1]! << 8)
    out += BASE64URL[word >> 18]! + BASE64URL[(word >> 12) & 63]! + BASE64URL[(word >> 6) & 63]!
  }
  return out
}

/** **THE EXACT SIGNING INPUT**: the base64url of each canonical JSON, joined by one dot. */
export function capabilitySigningInput(header: CapabilityHeader, claims: CapabilityClaims | ControlClaims): string {
  return `${base64url(canonicalJson(header))}.${base64url(canonicalJson(claims))}`
}

/** **THE EXACT TOKEN**: the signing input, one dot, the base64url signature bytes. */
export function capabilityToken(header: CapabilityHeader, claims: CapabilityClaims | ControlClaims, signature: Uint8Array): string {
  return `${capabilitySigningInput(header, claims)}.${base64url(signature)}`
}

/** The raw token's UTF-8 length (the pre-parse ceiling's measure). */
export function capabilityTokenBytes(token: string): number {
  return new TextEncoder().encode(token).length
}

/** **THE POLICY'S DIGEST INPUT** — sorted keys, compact separators, the allowlist sorted-unique (`D-26`/`D-27`). The main
 *  hashes this string with SHA-256; the consumer's canonical digest is the same bytes. */
export function capabilityPolicyCanonicalJson(policy: {
  readonly audience: string
  readonly scope: string
  readonly allowedModules: readonly string[]
  readonly keyIdRef: string
}): string {
  return canonicalJson({
    audience: policy.audience,
    scope: policy.scope,
    allowedModules: [...new Set(policy.allowedModules)].sort(),
    keyIdRef: policy.keyIdRef,
  })
}

/** **THE BUILTIN ROLE SUBSET** a token carries, in a fixed order (the canonical's `roles` set; module roles are never signed). */
export function capabilityRolesOf(roles: readonly string[]): readonly BuiltinRole[] {
  const out: BuiltinRole[] = []
  for (const role of ['guest', 'user', 'admin'] as const) if (roles.includes(role)) out.push(role)
  return out
}

/** The effective role by the canonical precedence `admin > user > guest`, or `null` for an empty set. */
export function effectiveCapabilityRole(roles: readonly string[]): BuiltinRole | null {
  if (roles.includes('admin')) return 'admin'
  if (roles.includes('user')) return 'user'
  if (roles.includes('guest')) return 'guest'
  return null
}

/** **THE MODULE-NAME CONFORMITY** (capability mode only; the grammar is not widened). */
export function moduleNameConforms(name: string): boolean {
  return CAPABILITY_MODULE_NAME.test(name)
}

const textProblem = (value: unknown): boolean =>
  typeof value !== 'string' || value.length < 1 || value.length > CAPABILITY_TEXT_MAX || /[\u0000-\u001f]/u.test(value)

/** **THE MANIFEST'S POLICY REQUEST** (`{audience, scope, keyIdRef}`), refused by field; the allowlist and the digest are the
 *  operator's and a manifest carrying either is refused (no self-proof). */
export function capabilityRequestProblem(value: unknown): string | null {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return 'capability'
  const request = value as Record<string, unknown>
  for (const key of Object.keys(request)) {
    if (key !== 'audience' && key !== 'scope' && key !== 'keyIdRef') return `capability.${key}`
  }
  if (textProblem(request['audience'])) return 'capability.audience'
  if (textProblem(request['scope'])) return 'capability.scope'
  if (textProblem(request['keyIdRef'])) return 'capability.keyIdRef'
  return null
}

/** **THE OPERATOR SNAPSHOT** (the service-level policy): the request fields, the sorted-unique allowlist (1..64, the module
 *  grammar), the host-computed digest, and the approval's provenance. */
export function capabilitySnapshotProblem(value: unknown): string | null {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return 'capabilityPolicy'
  const snapshot = value as Record<string, unknown>
  for (const key of Object.keys(snapshot)) {
    if (!['audience', 'scope', 'keyIdRef', 'allowedModules', 'policyDigest', 'approvedAt', 'approvedBy'].includes(key)) {
      return `capabilityPolicy.${key}`
    }
  }
  const request = capabilityRequestProblem({ audience: snapshot['audience'], scope: snapshot['scope'], keyIdRef: snapshot['keyIdRef'] })
  if (request !== null) return request.replace('capability.', 'capabilityPolicy.')
  const modules = snapshot['allowedModules']
  if (!Array.isArray(modules) || modules.length < 1 || modules.length > MAX_POLICY_MODULES) return 'capabilityPolicy.allowedModules'
  const seen = new Set<string>()
  for (const module of modules) {
    if (typeof module !== 'string' || !moduleNameConforms(module) || seen.has(module)) return 'capabilityPolicy.allowedModules'
    seen.add(module)
  }
  // The canonical snapshot stores the allowlist SORTED-UNIQUE; an unsorted array is a second spelling of the same policy.
  for (let index = 1; index < modules.length; index += 1) {
    if ((modules[index - 1] as string) >= (modules[index] as string)) return 'capabilityPolicy.allowedModules'
  }
  if (typeof snapshot['policyDigest'] !== 'string' || !/^[0-9a-f]{64}$/u.test(snapshot['policyDigest'])) return 'capabilityPolicy.policyDigest'
  if (typeof snapshot['approvedAt'] !== 'string' || snapshot['approvedAt'] === '') return 'capabilityPolicy.approvedAt'
  if (typeof snapshot['approvedBy'] !== 'string' || snapshot['approvedBy'] === '') return 'capabilityPolicy.approvedBy'
  return null
}

/** **THE TIME PREDICATES** (the canonical's exact rules): integer ms, `0 < exp-iat <= 300000`, `exp > now` strict,
 *  `iat <= now+30000`; an old `iat` is not a skew refusal. */
export function capabilityTimeProblem(claims: { readonly iat: unknown; readonly exp: unknown }, now: number): string | null {
  const iat = claims.iat
  const exp = claims.exp
  if (typeof iat !== 'number' || !Number.isInteger(iat)) return 'iat'
  if (typeof exp !== 'number' || !Number.isInteger(exp)) return 'exp'
  if (!(exp > iat)) return 'exp<=iat'
  if (exp - iat > CAPABILITY_MAX_TTL_MS) return 'ttl'
  if (!(exp > now)) return 'expired'
  if (iat > now + CAPABILITY_MAX_SKEW_MS) return 'iat-skew'
  return null
}

/** A module's policy request as the effective config carries it (a copy, never the manifest object). */
export function capabilityRequestOf(value: CapabilityPolicyRequest): CapabilityPolicyRequest {
  return { audience: value.audience, scope: value.scope, keyIdRef: value.keyIdRef }
}

/** The snapshot's request fields, as a plain request (for the field-by-field comparison). */
export function capabilitySnapshotRequest(snapshot: CapabilityPolicySnapshot): CapabilityPolicyRequest {
  return { audience: snapshot.audience, scope: snapshot.scope, keyIdRef: snapshot.keyIdRef }
}
