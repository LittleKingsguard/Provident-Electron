// src/main/auth/config.ts — **THE APP-OWNED AUTH DESCRIPTOR** (`D-567`, `D-568`): `app.auth.json` at the app root,
// a sibling of `app.modules.json` (`UR-06`, `D-448`). It names the seeded admin and the local arms and carries NO
// SECRET: a client secret is the operator's admin surface (A3/A4), and a local password is set by first-run setup.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

export interface AppAuthConfig {
  readonly schema: 'app-auth/1'
  readonly admin?: { readonly provider: 'local' | 'os' | 'oidc'; readonly subject: string }
  readonly local?: { readonly os?: boolean }
  readonly session?: { readonly idleMinutes?: number }
}

export interface AppAuthReading {
  readonly config: AppAuthConfig
  readonly refusals: readonly { readonly name: string; readonly reason: string }[]
}

const DEFAULT: AppAuthConfig = { schema: 'app-auth/1' }
const fail = (reason: string): AppAuthReading => ({ config: DEFAULT, refusals: [{ name: 'app.auth.json', reason }] })

/** Read and validate the descriptor; a malformed file is NAMED and the app stays in open mode (D-448's degradation). */
export function readAppAuthConfig(root: string): AppAuthReading {
  const path = join(root, 'app.auth.json')
  if (!existsSync(path)) return { config: DEFAULT, refusals: [] }
  let parsed: unknown
  try {
    parsed = JSON.parse(readFileSync(path, 'utf8'))
  } catch {
    return fail('app-auth-malformed:unparsable')
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return fail('app-auth-malformed:not-an-object')
  const held = parsed as Record<string, unknown>
  if (held.schema !== undefined && held.schema !== 'app-auth/1') return fail('app-auth-malformed:schema')
  let admin: AppAuthConfig['admin']
  if (held.admin !== undefined) {
    if (held.admin === null || typeof held.admin !== 'object' || Array.isArray(held.admin)) return fail('app-auth-malformed:admin')
    const row = held.admin as Record<string, unknown>
    if (row.provider !== 'local' && row.provider !== 'os' && row.provider !== 'oidc') return fail('app-auth-malformed:admin.provider')
    if (typeof row.subject !== 'string' || row.subject.trim() === '' || row.subject.length > 255) return fail('app-auth-malformed:admin.subject')
    admin = { provider: row.provider, subject: row.subject }
  }
  let local: AppAuthConfig['local']
  if (held.local !== undefined) {
    if (held.local === null || typeof held.local !== 'object' || Array.isArray(held.local)) return fail('app-auth-malformed:local')
    const row = held.local as Record<string, unknown>
    if (row.os !== undefined && typeof row.os !== 'boolean') return fail('app-auth-malformed:local.os')
    local = row.os === undefined ? {} : { os: row.os }
  }
  let session: AppAuthConfig['session']
  if (held.session !== undefined) {
    if (held.session === null || typeof held.session !== 'object' || Array.isArray(held.session)) return fail('app-auth-malformed:session')
    const row = held.session as Record<string, unknown>
    if (row.idleMinutes !== undefined) {
      if (typeof row.idleMinutes !== 'number' || !Number.isInteger(row.idleMinutes) || row.idleMinutes < 1 || row.idleMinutes > 10_080) {
        return fail('app-auth-malformed:session.idleMinutes')
      }
      session = { idleMinutes: row.idleMinutes }
    } else {
      session = {}
    }
  }
  return { config: { schema: 'app-auth/1', ...(admin === undefined ? {} : { admin }), ...(local === undefined ? {} : { local }), ...(session === undefined ? {} : { session }) }, refusals: [] }
}
