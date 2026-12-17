// src/main/auth/users.ts — **THE LOCAL ACCOUNT FILE** (`D-567`/A2). It is a 0600 JSON file under the app's `userData`:
// durable, dependency-free, and independent of the module census. A password is never stored; only a per-user salt and a
// scrypt hash. The vault (A4) seals refresh tokens and client secrets; this file holds no token and no plaintext password.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'

import type { RoleId } from '../../shared/auth.js'

/** scrypt's declared parameters — stored WITH each hash so a future cost change can re-hash on a successful login. */
export interface PasswordParams {
  readonly N: number
  readonly r: number
  readonly p: number
  readonly keylen: number
}
export const PASSWORD_PARAMS: PasswordParams = { N: 32_768, r: 8, p: 1, keylen: 32 }
const MAXMEM = 64 * 1024 * 1024

export interface StoredUser {
  readonly username: string
  readonly displayName?: string
  readonly salt: string
  readonly hash: string
  readonly params: PasswordParams
  /** **AN OS-TRUST ACCOUNT HAS NO PASSWORD** (`D-568`): the OS login is the proof; `loginLocal` refuses this row. */
  readonly os?: boolean
  readonly roles: readonly RoleId[]
  readonly admin: boolean
  readonly createdAt: string
}

export interface UserReading {
  readonly users: readonly StoredUser[]
  readonly refusal?: string
}

const USERS_RELATIVE = join('auth', 'users.json')

/** Read the account file; an absent file is an empty table, a malformed one is NAMED and treated as empty (never fatal). */
export function readUsers(userDataDir: string): UserReading {
  const path = join(userDataDir, USERS_RELATIVE)
  let text: string
  try {
    text = readFileSync(path, 'utf8')
  } catch {
    return { users: [] }
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return { users: [], refusal: 'auth-users-malformed:unparsable' }
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return { users: [], refusal: 'auth-users-malformed:not-an-object' }
  const rows = (parsed as { users?: unknown }).users
  if (!Array.isArray(rows)) return { users: [], refusal: 'auth-users-malformed:users' }
  const users: StoredUser[] = []
  for (const row of rows) {
    if (row === null || typeof row !== 'object' || Array.isArray(row)) continue
    const held = row as Record<string, unknown>
    if (typeof held.username !== 'string' || held.username === '') continue
    if (typeof held.salt !== 'string' || typeof held.hash !== 'string') continue
    const params = held.params
    if (params === null || typeof params !== 'object' || Array.isArray(params)) continue
    const p = params as Record<string, unknown>
    if (typeof p.N !== 'number' || typeof p.r !== 'number' || typeof p.p !== 'number' || typeof p.keylen !== 'number') continue
    if (typeof held.admin !== 'boolean') continue
    if (!Array.isArray(held.roles) || held.roles.some((role) => typeof role !== 'string')) continue
    users.push({
      username: held.username,
      ...(typeof held.displayName === 'string' ? { displayName: held.displayName } : {}),
      salt: held.salt,
      hash: held.hash,
      params: { N: p.N, r: p.r, p: p.p, keylen: p.keylen },
      ...(held.os === true ? { os: true } : {}),
      roles: held.roles as RoleId[],
      admin: held.admin,
      createdAt: typeof held.createdAt === 'string' ? held.createdAt : new Date(0).toISOString(),
    })
  }
  return { users }
}

/** Write the account file atomically and privately (0700 directory, 0600 file, temp + rename). */
export function writeUsers(userDataDir: string, users: readonly StoredUser[]): { readonly ok: true } | { readonly ok: false; readonly reason: string } {
  const path = join(userDataDir, USERS_RELATIVE)
  try {
    mkdirSync(dirname(path), { recursive: true, mode: 0o700 })
    const temp = `${path}.${process.pid}.${randomBytes(4).toString('hex')}.tmp`
    writeFileSync(temp, JSON.stringify({ version: 1, users }, null, 2), { encoding: 'utf8', mode: 0o600 })
    renameSync(temp, path)
    return { ok: true }
  } catch (error) {
    return { ok: false, reason: error instanceof Error ? error.message : String(error) }
  }
}

/** A new salt and hash; the plaintext is never returned or stored. */
export function hashPassword(password: string): { readonly salt: string; readonly hash: string; readonly params: PasswordParams } {
  const salt = randomBytes(16)
  const hash = scryptSync(password, salt, PASSWORD_PARAMS.keylen, {
    N: PASSWORD_PARAMS.N,
    r: PASSWORD_PARAMS.r,
    p: PASSWORD_PARAMS.p,
    maxmem: MAXMEM,
  })
  return { salt: salt.toString('base64'), hash: hash.toString('base64'), params: PASSWORD_PARAMS }
}

/** Timing-safe verification; a malformed/absent row answers false rather than throwing. */
export function verifyPassword(password: string, user: StoredUser): boolean {
  if (user.os === true) return false
  try {
    const salt = Buffer.from(user.salt, 'base64')
    const expected = Buffer.from(user.hash, 'base64')
    const actual = scryptSync(password, salt, user.params.keylen, {
      N: user.params.N,
      r: user.params.r,
      p: user.params.p,
      maxmem: MAXMEM,
    })
    return expected.length === actual.length && timingSafeEqual(expected, actual)
  } catch {
    return false
  }
}
