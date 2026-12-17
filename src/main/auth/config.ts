// src/main/auth/config.ts — **THE APP-OWNED AUTH DESCRIPTOR** (`D-567`, `D-568`): `app.auth.json` at the app root,
// a sibling of `app.modules.json` (`UR-06`, `D-448`). It names the seeded admin and the local arms and carries NO
// SECRET: a client secret is the operator's admin surface (A3/A4), and a local password is set by first-run setup.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

export interface AppAuthProvider {
  readonly id: string
  readonly label?: string
  readonly mode: 'oidc' | 'oauth2'
  readonly issuer: string
  readonly clientId: string
  readonly scopes?: readonly string[]
  readonly userinfoEndpoint?: string
  readonly subjectClaim?: string
  readonly redirectPort?: number
}

export interface AppAuthConfig {
  readonly schema: 'app-auth/1'
  readonly admin?: { readonly provider: 'local' | 'os' | 'oidc'; readonly subject: string }
  readonly local?: { readonly os?: boolean }
  readonly session?: { readonly idleMinutes?: number }
  readonly providers?: readonly AppAuthProvider[]
}

export interface AppAuthReading {
  readonly config: AppAuthConfig
  readonly refusals: readonly { readonly name: string; readonly reason: string }[]
}

const DEFAULT: AppAuthConfig = { schema: 'app-auth/1' }
const fail = (reason: string): AppAuthReading => ({ config: DEFAULT, refusals: [{ name: 'app.auth.json', reason }] })

const LOOPBACK = new Set(['127.0.0.1', '::1', '[::1]', 'localhost'])
const urlOf = (value: unknown): string | null => {
  if (typeof value !== 'string' || value.trim() === '') return null
  let url: URL
  try { url = new URL(value) } catch { return null }
  if (url.protocol === 'https:') return value
  if (url.protocol === 'http:' && LOOPBACK.has(url.hostname)) return value
  return null
}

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
  let providers: AppAuthProvider[] | undefined
  if (held.providers !== undefined) {
    if (!Array.isArray(held.providers)) return fail('app-auth-malformed:providers')
    const seen = new Set<string>()
    providers = []
    for (const [index, entry] of held.providers.entries()) {
      if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) return fail(`app-auth-malformed:providers[${index}]`)
      const row = entry as Record<string, unknown>
      const id = typeof row.id === 'string' ? row.id : ''
      if (!/^[a-z][a-z0-9-]*$/u.test(id) || seen.has(id)) return fail(`app-auth-malformed:providers[${index}].id`)
      seen.add(id)
      if (row.clientSecret !== undefined || row.secret !== undefined) return fail(`app-auth-malformed:providers[${index}].secret`)
      if (row.mode !== 'oidc' && row.mode !== 'oauth2') return fail(`app-auth-malformed:providers[${index}].mode`)
      const issuer = urlOf(row.issuer)
      if (issuer === null) return fail(`app-auth-malformed:providers[${index}].issuer`)
      if (typeof row.clientId !== 'string' || row.clientId.trim() === '' || row.clientId.length > 512) return fail(`app-auth-malformed:providers[${index}].clientId`)
      let scopes: string[] | undefined
      if (row.scopes !== undefined) {
        if (!Array.isArray(row.scopes) || row.scopes.some((scope) => typeof scope !== 'string' || scope.trim() === '' || scope.length > 128)) {
          return fail(`app-auth-malformed:providers[${index}].scopes`)
        }
        scopes = row.scopes as string[]
      }
      let userinfoEndpoint: string | undefined
      if (row.userinfoEndpoint !== undefined) {
        const endpoint = urlOf(row.userinfoEndpoint)
        if (endpoint === null) return fail(`app-auth-malformed:providers[${index}].userinfoEndpoint`)
        userinfoEndpoint = endpoint
      }
      if (row.mode === 'oauth2' && userinfoEndpoint === undefined) return fail(`app-auth-malformed:providers[${index}].userinfoEndpoint`)
      if (row.subjectClaim !== undefined && (typeof row.subjectClaim !== 'string' || row.subjectClaim.trim() === '' || row.subjectClaim.length > 128)) {
        return fail(`app-auth-malformed:providers[${index}].subjectClaim`)
      }
      if (row.redirectPort !== undefined && (typeof row.redirectPort !== 'number' || !Number.isInteger(row.redirectPort) || row.redirectPort < 1 || row.redirectPort > 65_535)) {
        return fail(`app-auth-malformed:providers[${index}].redirectPort`)
      }
      providers.push({
        id,
        ...(typeof row.label === 'string' && row.label.trim() !== '' ? { label: row.label } : {}),
        mode: row.mode,
        issuer,
        clientId: row.clientId,
        ...(scopes === undefined ? {} : { scopes }),
        ...(userinfoEndpoint === undefined ? {} : { userinfoEndpoint }),
        ...(typeof row.subjectClaim === 'string' ? { subjectClaim: row.subjectClaim } : {}),
        ...(row.redirectPort === undefined ? {} : { redirectPort: row.redirectPort }),
      })
    }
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
  return { config: { schema: 'app-auth/1', ...(admin === undefined ? {} : { admin }), ...(local === undefined ? {} : { local }), ...(session === undefined ? {} : { session }), ...(providers === undefined ? {} : { providers }) }, refusals: [] }
}
