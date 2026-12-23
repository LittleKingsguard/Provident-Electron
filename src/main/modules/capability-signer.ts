// src/main/modules/capability-signer.ts — **THE HOST'S ED25519 ISSUER** (FR-FOUNDATION-01, `0.5.0`; D-26/D-27). The host holds
// the capability ring in memory (`keyIdRef` is the policy's stable ring id; kids rotate inside it and need no re-approval),
// signs one token per service request from the invocation handle's claims, and signs the control capability that opens the
// bridge's authenticated control channel. **THE PRIVATE KEYS NEVER LEAVE THIS PROCESS**: they are not in the operator file,
// not in a manifest, not in a status row, not in a log and not in the renderer.
//
// THE BYTES ARE THE CANONICAL'S (`src/shared/capability.ts`): canonical JSON, base64url-no-pad, the exact signing input,
// Ed25519 over UTF-8. The published shared vector (`CAP-1`) pins both serializers to the same bytes.
import { createPrivateKey, generateKeyPairSync, randomBytes, sign, type KeyObject } from 'node:crypto'

import {
  CAPABILITY_MAX_TOKEN_BYTES,
  CAPABILITY_MAX_TTL_MS,
  capabilityRolesOf,
  capabilitySigningInput,
  capabilityToken,
  capabilityTokenBytes,
  capabilityTimeProblem,
  type CapabilityClaims,
  type CapabilityHeader,
  type ControlClaims,
} from '../../shared/capability.js'
import type { HostInvocationContext } from '../../shared/module-contract.js'

/** One ring key: its kid, the private half (host-only), the public PEM the bridge receives, and its life. */
export interface CapabilityRingKey {
  readonly kid: string
  readonly privateKey: KeyObject
  readonly publicKey: string
  readonly notBefore: number
  readonly notAfter?: number
}

export interface CapabilityIssuanceInput {
  readonly module: string
  readonly invocation: HostInvocationContext
  readonly audience: string
  readonly scope: string
  /** The token's lifetime; absent is 60 s, the canonical ceiling is 300 s. */
  readonly ttlMs?: number
  /** Override for a deterministic row; absent is `Date.now()`. */
  readonly now?: number
}

export type CapabilityIssuance =
  | { readonly ok: true; readonly token: string; readonly claims: CapabilityClaims; readonly kid: string }
  | { readonly ok: false; readonly reason: 'capability-token-oversized' | 'capability-time' | 'capability-key-unavailable'; readonly message: string }

export interface CapabilityRing {
  /** The stable ring id the operator approved (`policy.keyIdRef`); no kid appears in the policy digest. */
  readonly keyIdRef: string
  /** The keys that are live at `now`; the first is the issuing key. */
  active(now?: number): readonly CapabilityRingKey[]
  /** Every key the ring holds, for the control snapshot (public halves only). */
  snapshot(now?: number): readonly CapabilityRingKey[]
  /** Generate and add a key; this is the `provisionKey` act's ring half. */
  provision(now?: number): CapabilityRingKey
  /** Keep an older kid verifying until `overlapUntil` (the `overlapKey` act). */
  overlap(kid: string, overlapUntil: number): boolean
  /** Stop issuing with a kid and drop it (the `retireKey` act). */
  retire(kid: string): boolean
  /** One token from one live invocation, with the canonical claims and the closed time predicates. */
  issue(input: CapabilityIssuanceInput): CapabilityIssuance
}

export interface CapabilityRingOptions {
  readonly keyIdRef: string
  /** Deterministic time for rows; absent is the wall clock. */
  readonly now?: () => number
  /** A test seam: the key generator; absent is Ed25519's own. */
  readonly generate?: () => { readonly privateKey: KeyObject; readonly publicKey: string }
}

const generateEd25519 = (): { readonly privateKey: KeyObject; readonly publicKey: string } => {
  const pair = generateKeyPairSync('ed25519')
  return {
    privateKey: pair.privateKey,
    publicKey: pair.publicKey.export({ type: 'spki', format: 'pem' }).toString(),
  }
}

const DEFAULT_TTL_MS = 60_000

export function createCapabilityRing(options: CapabilityRingOptions): CapabilityRing {
  const now = options.now ?? ((): number => Date.now())
  const generate = options.generate ?? generateEd25519
  const keys: CapabilityRingKey[] = []
  let counter = 0

  const provision = (at?: number): CapabilityRingKey => {
    const pair = generate()
    counter += 1
    // The kid is stable for the key's life and unique in the ring; the ring id makes it traceable to the approved policy
    // without making the kid part of the digest (`D-27`'s stable `keyIdRef`).
    const key: CapabilityRingKey = {
      kid: `${options.keyIdRef}-${String(counter)}-${randomBytes(3).toString('hex')}`,
      privateKey: pair.privateKey,
      publicKey: pair.publicKey,
      notBefore: at ?? now(),
    }
    keys.push(key)
    return key
  }
  // **ONE KEY AT START** (`D-27`): the first request must be signable before any rotation; the operator's re-approval
  // never waits on a key ceremony.
  provision()

  const live = (key: CapabilityRingKey, at: number): boolean =>
    key.notBefore <= at && (key.notAfter === undefined || at < key.notAfter)

  const ring: CapabilityRing = {
    keyIdRef: options.keyIdRef,
    active: (at?: number): readonly CapabilityRingKey[] => {
      const instant = at ?? now()
      return keys.filter((key) => live(key, instant))
    },
    snapshot: (at?: number): readonly CapabilityRingKey[] => {
      const instant = at ?? now()
      return keys.filter((key) => live(key, instant))
    },
    provision,
    overlap: (kid: string, overlapUntil: number): boolean => {
      const index = keys.findIndex((key) => key.kid === kid)
      if (index < 0) return false
      const held = keys[index] as CapabilityRingKey
      keys[index] = { ...held, notAfter: overlapUntil }
      return true
    },
    retire: (kid: string): boolean => {
      const index = keys.findIndex((key) => key.kid === kid)
      if (index < 0) return false
      keys.splice(index, 1)
      return true
    },
    issue: (input: CapabilityIssuanceInput): CapabilityIssuance => {
      const instant = input.now ?? now()
      const ttl = input.ttlMs ?? DEFAULT_TTL_MS
      if (!Number.isInteger(ttl) || ttl <= 0 || ttl > CAPABILITY_MAX_TTL_MS) {
        return { ok: false, reason: 'capability-time', message: `the lifetime must be 1..${String(CAPABILITY_MAX_TTL_MS)} ms` }
      }
      const active = ring.active(instant)
      // **THE NEWEST LIVE KEY ISSUES**: rotation provisions a fresh kid first, so the current kid is the last one that is
      // still live; the older keys remain verifiable for their overlap window (`D-27`).
      const key = active[active.length - 1]
      if (key === undefined) {
        return { ok: false, reason: 'capability-key-unavailable', message: `the '${options.keyIdRef}' ring has no live key` }
      }
      // **THE SIGNED ROLE SET IS THE BUILTIN SUBSET** (`D-26`): module roles never sign; a human is non-empty (the public
      // `guest` arm stands in when the gate allowed nothing else), an agent is empty. `operator` is the consumer's label
      // for `admin`, never a signed role.
      const roles = input.invocation.kind === 'agent' ? [] : capabilityRolesOf(input.invocation.roles)
      if (input.invocation.kind === 'human' && roles.length === 0) (roles as string[]).push('guest')
      const header: CapabilityHeader = { alg: 'Ed25519', kid: key.kid }
      const claims: CapabilityClaims = {
        v: 1,
        aud: input.audience,
        scope: input.scope,
        sub: input.invocation.principalId,
        module: input.module,
        roles: roles as CapabilityClaims['roles'],
        kind: input.invocation.kind,
        transport: input.invocation.transport,
        ...(input.invocation.sessionId === undefined ? {} : { sessionId: input.invocation.sessionId }),
        iat: instant,
        exp: instant + ttl,
        jti: randomBytes(16).toString('hex'),
        kid: key.kid,
      }
      const timeProblem = capabilityTimeProblem(claims, instant)
      if (timeProblem !== null) return { ok: false, reason: 'capability-time', message: `the claims violate ${timeProblem}` }
      const signature = sign(null, Buffer.from(capabilitySigningInput(header, claims), 'utf8'), key.privateKey)
      const token = capabilityToken(header, claims, new Uint8Array(signature))
      // **THE ISSUANCE SIZE IS CHECKED BEFORE THE TOKEN LEAVES** (the canonical's `MAX_CAPABILITY_TOKEN_BYTES`): the bridge
      // refuses an oversized raw token before parsing, so the host must never hand one over.
      if (capabilityTokenBytes(token) > CAPABILITY_MAX_TOKEN_BYTES) {
        return { ok: false, reason: 'capability-token-oversized', message: `the token exceeds ${String(CAPABILITY_MAX_TOKEN_BYTES)} bytes` }
      }
      return { ok: true, token, claims, kid: key.kid }
    },
  }
  return ring
}

/** **THE CONTROL CAPABILITY** (a separate closed schema; never accepted on a module route): the host proves its identity to
 *  the bridge for one connection, binding the token to the bridge-issued one-time `connNonce`. The private key is the
 *  operator-provisioned control key read from the vault, never the capability ring. */
export interface ControlSigningInput {
  readonly kid: string
  readonly privateKeyPem: string
  readonly connNonce: string
  readonly now?: number
  readonly ttlMs?: number
}

export type ControlSigning =
  | { readonly ok: true; readonly token: string; readonly claims: ControlClaims }
  | { readonly ok: false; readonly reason: string; readonly message: string }

export function signControlCapability(input: ControlSigningInput): ControlSigning {
  const instant = input.now ?? Date.now()
  const ttl = input.ttlMs ?? DEFAULT_TTL_MS
  if (!/^[0-9a-f]{32}$/u.test(input.connNonce)) return { ok: false, reason: 'connNonce', message: 'the connection nonce is 32 lowercase hex characters' }
  if (!Number.isInteger(ttl) || ttl <= 0 || ttl > CAPABILITY_MAX_TTL_MS) {
    return { ok: false, reason: 'ttl', message: `the lifetime must be 1..${String(CAPABILITY_MAX_TTL_MS)} ms` }
  }
  let privateKey: KeyObject
  try {
    privateKey = createPrivateKey(input.privateKeyPem)
  } catch {
    return { ok: false, reason: 'key', message: 'the control private key is not an Ed25519 private key' }
  }
  const header: CapabilityHeader = { alg: 'Ed25519', kid: input.kid }
  const claims: ControlClaims = {
    v: 1,
    typ: 'control',
    aud: 'provident-control',
    scope: 'service-control',
    sub: 'host',
    connNonce: input.connNonce,
    iat: instant,
    exp: instant + ttl,
    jti: randomBytes(16).toString('hex'),
    kid: input.kid,
  }
  const timeProblem = capabilityTimeProblem(claims, instant)
  if (timeProblem !== null) return { ok: false, reason: 'time', message: `the control claims violate ${timeProblem}` }
  const signature = sign(null, Buffer.from(capabilitySigningInput(header, claims), 'utf8'), privateKey)
  const token = capabilityToken(header, claims, new Uint8Array(signature))
  if (capabilityTokenBytes(token) > CAPABILITY_MAX_TOKEN_BYTES) {
    return { ok: false, reason: 'size', message: `the control token exceeds ${String(CAPABILITY_MAX_TOKEN_BYTES)} bytes` }
  }
  return { ok: true, token, claims }
}

/** The public PEM of a generated control key pair (the operator panel's provisioning read), and the private PEM it seals. */
export function generateControlKeyPair(): { readonly publicKey: string; readonly privateKey: string } {
  const pair = generateKeyPairSync('ed25519')
  return {
    publicKey: pair.publicKey.export({ type: 'spki', format: 'pem' }).toString(),
    privateKey: pair.privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(),
  }
}
