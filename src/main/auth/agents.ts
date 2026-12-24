// src/main/auth/agents.ts — **THE AGENT CREDENTIAL FILE AND THE AUTH AUDIT TRAIL** (FR-24 `P2`/`P3`; `0.2.1`).
//
// The 0.2.0 issue route kept every token in an in-memory `Map`, so a restart revoked the operator's automation and the
// only record of "who minted what, when" died with the process. This file is the durable half: a 0600 JSON file under
// `<userData>/auth/` holding a token's **hash and metadata only** (the plaintext is returned once, at issue, and never
// written), and an append-only JSONL audit file beside it. A token therefore survives a restart by its hash; an audit row
// survives by its line.
//
// NO STORE, NO TRANSPORT, NO RENDERER. The service owns the policy (roles, scope, expiry, who may issue); this module owns
// the bytes. Both files are written atomically (temp + rename) and privately (0700 directory, 0600 file), the same shape
// `users.ts` uses for the account file.
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

import type { RoleId } from '../../shared/auth.js'

/** **ONE PERSISTED CREDENTIAL.** The plaintext exists only in the issue answer; `hash` is `sha256(id + NUL + token)` and
 *  is all this file ever holds. `origin:'env'` marks a record derived from `PROVIDENT_AGENT_TOKEN`, so a later boot without
 *  that variable prunes it; `origin:'issued'` is an operator's token and outlives any boot. */
export interface StoredAgentToken {
  readonly id: string
  readonly hash: string
  readonly label?: string
  readonly roles: readonly RoleId[]
  /** The token's tool-group scope. Absent/null means the app's enabled set (the 0.2.0 behaviour); `[]` means no group. */
  readonly groups?: readonly string[]
  readonly subject?: string
  readonly createdAt: string
  readonly expiresAt?: string
  readonly origin: 'issued' | 'env'
}

export interface AgentTokenReading {
  readonly tokens: readonly StoredAgentToken[]
  readonly refusal?: string
}

export type AgentFileWrite =
  | { readonly ok: true }
  | { readonly ok: false; readonly reason: string }

const AGENTS_RELATIVE = join('auth', 'agents.json')
const AUDIT_RELATIVE = join('auth', 'audit.jsonl')
const HASH = /^[0-9a-f]{64}$/u

/** **THE ONE HASH SPELLING**, over the id and the token: two tokens that happen to collide on value but not on id are
 *  different credentials, and a bare digest of the token would let a copied hash answer for another record. */
export function hashAgentToken(id: string, token: string): string {
  return createHash('sha256').update(`${id}\u0000${token}`, 'utf8').digest('hex')
}

/** Timing-safe verification of a stored hash; a malformed record or token answers false, never a throw. */
export function verifyAgentToken(record: StoredAgentToken, token: string): boolean {
  if (typeof token !== 'string' || token === '' || !HASH.test(record.hash)) return false
  const expected = Buffer.from(record.hash, 'hex')
  const actual = Buffer.from(hashAgentToken(record.id, token), 'hex')
  return expected.length === actual.length && timingSafeEqual(expected, actual)
}

/** A fresh opaque credential: a public id (listed, revocable) and a 256-bit secret (returned once, never stored). */
export function mintAgentToken(): { readonly id: string; readonly token: string } {
  return { id: randomBytes(12).toString('hex'), token: randomBytes(32).toString('base64url') }
}

/** The stable id an env-seeded token derives: the same token re-seeds the same record, a different one replaces it. */
export function envAgentTokenId(token: string): string {
  return `env-${createHash('sha256').update(token, 'utf8').digest('hex').slice(0, 16)}`
}

const rowIsStored = (value: unknown): value is StoredAgentToken => {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false
  const row = value as Record<string, unknown>
  return typeof row.id === 'string' && row.id !== ''
    && typeof row.hash === 'string' && HASH.test(row.hash)
    && Array.isArray(row.roles) && row.roles.every((role) => typeof role === 'string')
    && (row.groups === undefined
      || (Array.isArray(row.groups) && row.groups.every((group) => typeof group === 'string')))
    && typeof row.createdAt === 'string'
    && (row.expiresAt === undefined || typeof row.expiresAt === 'string')
    && (row.origin === 'issued' || row.origin === 'env')
}

/** Read the credential file; absent is an empty table, malformed is NAMED and treated as empty (never fatal). Rows that do
 *  not carry the declared shape are skipped: a hand-edited file cannot smuggle a role-less or hash-less token in. */
export function readAgentTokens(userDataDir: string): AgentTokenReading {
  const path = join(userDataDir, AGENTS_RELATIVE)
  let text: string
  try {
    text = readFileSync(path, 'utf8')
  } catch {
    return { tokens: [] }
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return { tokens: [], refusal: 'auth-agents-malformed:unparsable' }
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { tokens: [], refusal: 'auth-agents-malformed:not-an-object' }
  }
  const rows = (parsed as { tokens?: unknown }).tokens
  if (!Array.isArray(rows)) return { tokens: [], refusal: 'auth-agents-malformed:tokens' }
  return { tokens: rows.filter(rowIsStored) }
}

/** Write the credential file atomically and privately (0700 directory, 0600 file, temp + rename). */
export function writeAgentTokens(userDataDir: string, tokens: readonly StoredAgentToken[]): AgentFileWrite {
  const path = join(userDataDir, AGENTS_RELATIVE)
  try {
    mkdirSync(dirname(path), { recursive: true, mode: 0o700 })
    const temp = `${path}.${process.pid}.${randomBytes(4).toString('hex')}.tmp`
    writeFileSync(temp, `${JSON.stringify({ version: 1, tokens }, null, 2)}\n`, { encoding: 'utf8', mode: 0o600 })
    renameSync(temp, path)
    return { ok: true }
  } catch (error) {
    return { ok: false, reason: error instanceof Error ? error.message : String(error) }
  }
}

/** One audit row, exactly as it is appended. `by` names the acting session (or the env seed); `outcome:'refused'` rows are
 *  written too, so a denied act is as answerable as an accepted one. */
export interface AuthAuditRow {
  readonly at: string
  readonly act: 'agent.issue' | 'agent.revoke' | 'agent.seed' | 'agent.prune'
    | 'provider.secret.set' | 'provider.secret.clear'
    // **THE ADMIN REGISTRY'S ACTS** (`D-644`): the operator surface's registrations and dispatches share the ONE audit trail —
    // a second file for the same question would be a second authority beside this one.
    | 'admin.register' | 'admin.unregister' | 'admin.dispatch'
  readonly by: {
    readonly kind: 'session' | 'env'
    readonly provider?: string
    readonly subject?: string
    readonly roles?: readonly RoleId[]
  }
  readonly id?: string
  readonly label?: string
  readonly providerId?: string
  readonly roles?: readonly RoleId[]
  readonly groups?: readonly string[]
  readonly outcome: 'ok' | 'refused'
  readonly reason?: string
}

/** **APPEND-ONLY, ONE JSON OBJECT PER LINE.** A failed audit write is a logged value, never an act's failure: the act has
 *  already happened, and the log is evidence about it rather than its condition. */
export function appendAuthAudit(userDataDir: string, row: AuthAuditRow): boolean {
  const path = join(userDataDir, AUDIT_RELATIVE)
  try {
    mkdirSync(dirname(path), { recursive: true, mode: 0o700 })
    writeFileSync(path, `${JSON.stringify(row)}\n`, { encoding: 'utf8', mode: 0o600, flag: 'a' })
    return true
  } catch {
    return false
  }
}
