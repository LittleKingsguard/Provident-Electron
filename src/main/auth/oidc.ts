// src/main/auth/oidc.ts — **THE OIDC/OAUTH2 ENGINE** (`D-576`/A3): discovery, Authorization Code + PKCE, a loopback
// redirect, token exchange, ID-token verification through the provider's JWKS, and the OAuth2 UserInfo arm. The browser is
// the external user-agent (RFC 8252); the loopback listener is the redirect (RFC 8252 §7.3); `state` and `nonce` are
// checked (RFC 8252 §8.9, OIDC Core §3.1.3.7). No token is written by this file; the service keeps them in memory.
import { createHash, randomBytes } from 'node:crypto'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'

import type { AuthProviderDeclaration } from '../../shared/auth.js'
import { verifyJwt, type Jwk } from './jwt.js'

export interface OidcProviderConfig {
  readonly id: string
  readonly label?: string
  readonly mode: 'oidc' | 'oauth2'
  readonly issuer: string
  readonly clientId: string
  readonly scopes?: readonly string[]
  readonly userinfoEndpoint?: string
  readonly subjectClaim?: string
  readonly redirectPort?: number
  /** Optional for a public client; the operator may seal one for a provider that still requires it (A4b). */
  readonly clientSecret?: string
}

export interface OidcIdentity {
  readonly provider: string
  readonly subject: string
  readonly displayName?: string
  readonly claims: Readonly<Record<string, unknown>>
  readonly accessToken?: string
  readonly refreshToken?: string
  readonly expiresAt?: number
}

export interface OidcClient {
  begin(provider: OidcProviderConfig): Promise<OidcIdentity>
  refresh(provider: OidcProviderConfig, refreshToken: string): Promise<{ readonly accessToken?: string; readonly refreshToken?: string; readonly expiresAt?: number }>
}

export type OidcRefusalReason = 'auth-provider-timeout' | 'auth-provider-refused' | 'auth-provider-failed'

export class OidcRefusal extends Error {
  constructor(readonly reason: OidcRefusalReason, message: string) {
    super(message)
    this.name = 'OidcRefusal'
  }
}

interface Discovery {
  readonly issuer: string
  readonly authorization_endpoint: string
  readonly token_endpoint: string
  readonly jwks_uri: string
  readonly userinfo_endpoint?: string
}

export interface OidcClientOptions {
  readonly openUrl?: (url: string) => void | Promise<void>
  readonly fetch?: typeof fetch
  readonly timeoutMs?: number
  readonly now?: () => number
}

const b64url = (bytes: Buffer): string => bytes.toString('base64url')
const randomToken = (): string => b64url(randomBytes(32))
const pkce = (): { readonly verifier: string; readonly challenge: string } => {
  const verifier = b64url(randomBytes(48))
  return { verifier, challenge: b64url(createHash('sha256').update(verifier).digest()) }
}
const asString = (value: unknown): string | undefined => (typeof value === 'string' && value !== '' ? value : undefined)
const asNumber = (value: unknown): number | undefined => (typeof value === 'number' && Number.isFinite(value) ? value : undefined)

export function createOidcClient(options: OidcClientOptions = {}): OidcClient {
  const doFetch = options.fetch ?? fetch
  const now = options.now ?? ((): number => Date.now())
  const timeoutMs = options.timeoutMs ?? 300_000
  const discovery = new Map<string, Promise<Discovery>>()
  const jwks = new Map<string, { readonly at: number; readonly keys: readonly Jwk[] }>()
  const JWKS_TTL_MS = 5 * 60_000

  const request = async (url: string, init?: RequestInit): Promise<Response> => {
    const controller = new AbortController()
    const timer = setTimeout(() => { controller.abort() }, Math.min(timeoutMs, 30_000))
    try {
      return await doFetch(url, { ...init, signal: controller.signal })
    } finally {
      clearTimeout(timer)
    }
  }

  const discover = async (issuer: string): Promise<Discovery> => {
    let held = discovery.get(issuer)
    if (held === undefined) {
      held = (async (): Promise<Discovery> => {
        let response: Response
        try {
          response = await request(`${issuer.replace(/\/$/u, '')}/.well-known/openid-configuration`, { headers: { accept: 'application/json' } })
        } catch (error) {
          throw new OidcRefusal('auth-provider-failed', `the provider discovery could not be reached: ${error instanceof Error ? error.message : String(error)}`)
        }
        if (!response.ok) throw new OidcRefusal('auth-provider-failed', `the provider discovery answered HTTP ${String(response.status)}`)
        let body: unknown
        try {
          body = await response.json()
        } catch {
          throw new OidcRefusal('auth-provider-failed', 'the provider discovery is not JSON')
        }
        const row = body !== null && typeof body === 'object' && !Array.isArray(body) ? body as Record<string, unknown> : {}
        const declaredIssuer = asString(row.issuer)
        const authorization = asString(row.authorization_endpoint)
        const token = asString(row.token_endpoint)
        const jwks = asString(row.jwks_uri)
        if (declaredIssuer !== issuer || authorization === undefined || token === undefined || jwks === undefined) {
          throw new OidcRefusal('auth-provider-failed', 'the provider discovery is missing an endpoint or names another issuer')
        }
        return { issuer, authorization_endpoint: authorization, token_endpoint: token, jwks_uri: jwks, ...(asString(row.userinfo_endpoint) === undefined ? {} : { userinfo_endpoint: asString(row.userinfo_endpoint) as string }) }
      })()
      discovery.set(issuer, held)
      held.catch(() => { discovery.delete(issuer) })
    }
    return held
  }

  /** **THE PROVIDER'S JWKS**, fetched and cached for five minutes; an unknown `kid` forces one refetch (key rotation). */
  const jwksFor = async (uri: string, force = false): Promise<readonly Jwk[]> => {
    const held = jwks.get(uri)
    if (!force && held !== undefined && now() - held.at < JWKS_TTL_MS) return held.keys
    let response: Response
    try {
      response = await request(uri, { headers: { accept: 'application/json' } })
    } catch (error) {
      throw new OidcRefusal('auth-provider-failed', `the provider JWKS could not be reached: ${error instanceof Error ? error.message : String(error)}`)
    }
    if (!response.ok) throw new OidcRefusal('auth-provider-failed', `the provider JWKS answered HTTP ${String(response.status)}`)
    let body: unknown
    try {
      body = await response.json()
    } catch {
      throw new OidcRefusal('auth-provider-failed', 'the provider JWKS is not JSON')
    }
    const keys = body !== null && typeof body === 'object' && !Array.isArray(body) && Array.isArray((body as { keys?: unknown }).keys)
      ? ((body as { keys: unknown[] }).keys).filter((key): key is Jwk => key !== null && typeof key === 'object' && !Array.isArray(key)) as unknown as readonly Jwk[]
      : []
    if (keys.length === 0) throw new OidcRefusal('auth-provider-failed', 'the provider JWKS carries no key')
    jwks.set(uri, { at: now(), keys })
    return keys
  }

  const exchange = async (config: OidcProviderConfig, body: URLSearchParams): Promise<Record<string, unknown>> => {
    const meta = await discover(config.issuer)
    let response: Response
    try {
      response = await request(meta.token_endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' },
        body,
      })
    } catch (error) {
      throw new OidcRefusal('auth-provider-failed', `the token endpoint could not be reached: ${error instanceof Error ? error.message : String(error)}`)
    }
    let answer: unknown
    try {
      answer = await response.json()
    } catch {
      throw new OidcRefusal('auth-provider-failed', 'the token endpoint did not answer JSON')
    }
    const row = answer !== null && typeof answer === 'object' && !Array.isArray(answer) ? answer as Record<string, unknown> : {}
    if (!response.ok) {
      throw new OidcRefusal('auth-provider-refused', asString(row.error_description) ?? asString(row.error) ?? `the token endpoint answered HTTP ${String(response.status)}`)
    }
    return row
  }

  const verifyIdToken = async (config: OidcProviderConfig, idToken: string, nonce: string | null): Promise<Readonly<Record<string, unknown>>> => {
    const meta = await discover(config.issuer)
    const options = {
      issuer: config.issuer,
      audience: config.clientId,
      nonce,
      now,
      clockToleranceMs: 60_000,
    }
    let answer = verifyJwt(idToken, await jwksFor(meta.jwks_uri), options)
    // **A KEY ROTATION IS ONE REFETCH, NOT A REFUSAL**: an unknown `kid`/signature miss refreshes the set once.
    if (!answer.ok && /JWK|signature/u.test(answer.reason)) {
      answer = verifyJwt(idToken, await jwksFor(meta.jwks_uri, true), options)
    }
    if (!answer.ok) throw new OidcRefusal('auth-provider-refused', `the ID token was refused: ${answer.reason}`)
    return answer.claims
  }

  const identityFrom = async (config: OidcProviderConfig, tokens: Record<string, unknown>, nonce: string | null): Promise<OidcIdentity> => {
    const accessToken = asString(tokens.access_token)
    const refreshToken = asString(tokens.refresh_token)
    const expiresIn = asNumber(tokens.expires_in)
    const idToken = asString(tokens.id_token)
    let claims: Readonly<Record<string, unknown>> = {}
    let subject: string | undefined
    let displayName: string | undefined
    if (idToken !== undefined) {
      const payload = await verifyIdToken(config, idToken, nonce)
      claims = payload
      subject = asString(payload.sub)
      displayName = asString(payload.name) ?? asString(payload.email) ?? asString(payload.preferred_username)
    }
    if (subject === undefined) {
      // **THE OAUTH2 ARM** (`D-576`): no ID token means the provider's UserInfo is the identity source.
      const userinfo = config.userinfoEndpoint ?? (await discover(config.issuer)).userinfo_endpoint
      if (userinfo === undefined || accessToken === undefined) {
        throw new OidcRefusal('auth-provider-refused', 'the provider returned neither an ID token nor a reachable UserInfo identity')
      }
      let response: Response
      try {
        response = await request(userinfo, { headers: { authorization: `Bearer ${accessToken}`, accept: 'application/json' } })
      } catch (error) {
        throw new OidcRefusal('auth-provider-failed', `the UserInfo endpoint could not be reached: ${error instanceof Error ? error.message : String(error)}`)
      }
      if (!response.ok) throw new OidcRefusal('auth-provider-refused', `the UserInfo endpoint answered HTTP ${String(response.status)}`)
      let body: unknown
      try {
        body = await response.json()
      } catch {
        throw new OidcRefusal('auth-provider-failed', 'the UserInfo endpoint did not answer JSON')
      }
      const row = body !== null && typeof body === 'object' && !Array.isArray(body) ? body as Record<string, unknown> : {}
      claims = row
      const claim = config.subjectClaim ?? 'sub'
      subject = asString(row[claim])
      displayName = asString(row.name) ?? asString(row.email) ?? asString(row.preferred_username)
    }
    if (subject === undefined) throw new OidcRefusal('auth-provider-refused', 'the provider identity carries no subject')
    return {
      provider: config.id,
      subject,
      ...(displayName === undefined ? {} : { displayName }),
      claims,
      ...(accessToken === undefined ? {} : { accessToken }),
      ...(refreshToken === undefined ? {} : { refreshToken }),
      ...(expiresIn === undefined ? {} : { expiresAt: now() + expiresIn * 1000 }),
    }
  }

  const callbackUrl = async (config: OidcProviderConfig): Promise<{ server: Server; redirectUri: string; received: Promise<URL> }> => {
    let resolve: (url: URL) => void = (): void => {}
    let reject: (error: Error) => void = (): void => {}
    const received = new Promise<URL>((done, fail) => { resolve = done; reject = fail })
    const server = createServer((req, res) => {
      const url = new URL(req.url ?? '/', 'http://127.0.0.1')
      if (url.pathname !== '/auth/callback') {
        res.writeHead(404, { 'content-type': 'text/plain' })
        res.end('not found')
        return
      }
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' })
      res.end('<!doctype html><title>Sign in</title><p>You can close this window and return to the app.</p>')
      resolve(url)
    })
    server.on('error', (error) => { reject(new OidcRefusal('auth-provider-failed', `the loopback redirect could not start: ${error.message}`)) })
    await new Promise<void>((done, fail) => {
      server.listen(config.redirectPort ?? 0, '127.0.0.1', () => { done() })
      server.once('error', (error) => { fail(error) })
    })
    const address = server.address() as AddressInfo
    return { server, redirectUri: `http://127.0.0.1:${String(address.port)}/auth/callback`, received }
  }

  const begin = async (config: OidcProviderConfig): Promise<OidcIdentity> => {
    const meta = await discover(config.issuer)
    const state = randomToken()
    const nonce = config.mode === 'oidc' ? randomToken() : null
    const verifier = pkce()
    const { server, redirectUri, received } = await callbackUrl(config)
    const auth = new URL(meta.authorization_endpoint)
    const scopes = config.scopes === undefined || config.scopes.length === 0 ? (config.mode === 'oidc' ? ['openid', 'profile', 'email'] : []) : [...config.scopes]
    if (config.mode === 'oidc' && !scopes.includes('openid')) scopes.unshift('openid')
    auth.searchParams.set('response_type', 'code')
    auth.searchParams.set('client_id', config.clientId)
    auth.searchParams.set('redirect_uri', redirectUri)
    if (scopes.length > 0) auth.searchParams.set('scope', scopes.join(' '))
    auth.searchParams.set('state', state)
    if (nonce !== null) auth.searchParams.set('nonce', nonce)
    auth.searchParams.set('code_challenge', verifier.challenge)
    auth.searchParams.set('code_challenge_method', 'S256')
    let timer: NodeJS.Timeout | undefined
    try {
      if (options.openUrl === undefined) throw new OidcRefusal('auth-provider-failed', 'no browser opener is configured')
      await options.openUrl(auth.toString())
      const timeout = new Promise<never>((_done, fail) => {
        timer = setTimeout(() => { fail(new OidcRefusal('auth-provider-timeout', 'the provider login did not return in time')) }, timeoutMs)
      })
      const returned = await Promise.race([received, timeout])
      if (returned.searchParams.get('state') !== state) throw new OidcRefusal('auth-provider-refused', 'the authorization response state did not match')
      const error = returned.searchParams.get('error')
      if (error !== null) throw new OidcRefusal('auth-provider-refused', returned.searchParams.get('error_description') ?? error)
      const code = returned.searchParams.get('code')
      if (code === null) throw new OidcRefusal('auth-provider-refused', 'the authorization response carried no code')
      const tokens = await exchange(config, new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
        client_id: config.clientId,
        code_verifier: verifier.verifier,
        ...(config.clientSecret === undefined ? {} : { client_secret: config.clientSecret }),
      }))
      return await identityFrom(config, tokens, nonce)
    } finally {
      if (timer !== undefined) clearTimeout(timer)
      await new Promise<void>((done) => { server.close(() => { done() }) })
    }
  }

  const refresh = async (config: OidcProviderConfig, refreshToken: string): Promise<{ readonly accessToken?: string; readonly refreshToken?: string; readonly expiresAt?: number }> => {
    const tokens = await exchange(config, new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      client_id: config.clientId,
      ...(config.clientSecret === undefined ? {} : { client_secret: config.clientSecret }),
    }))
    if (typeof tokens.id_token === 'string') await verifyIdToken(config, tokens.id_token, null)
    return {
      ...(asString(tokens.access_token) === undefined ? {} : { accessToken: asString(tokens.access_token) as string }),
      ...(asString(tokens.refresh_token) === undefined ? {} : { refreshToken: asString(tokens.refresh_token) as string }),
      ...(asNumber(tokens.expires_in) === undefined ? {} : { expiresAt: now() + (asNumber(tokens.expires_in) as number) * 1000 }),
    }
  }

  return { begin, refresh }
}

/** The provider a module declares, in the service's namespace (`module:<module>.<id>`). */
export function moduleProviderId(module: string, id: string): string {
  return `module:${module}.${id}`
}

/** The declaration-to-config projection; the admission already judged the shape. */
export function providerConfigOf(module: string, declaration: AuthProviderDeclaration): OidcProviderConfig | null {
  if (declaration.mode !== 'oidc' && declaration.mode !== 'oauth2') return null
  if (typeof declaration.issuer !== 'string' || typeof declaration.clientId !== 'string') return null
  return {
    id: moduleProviderId(module, declaration.id),
    ...(declaration.label === undefined ? {} : { label: declaration.label }),
    mode: declaration.mode,
    issuer: declaration.issuer,
    clientId: declaration.clientId,
    ...(declaration.scopes === undefined ? {} : { scopes: declaration.scopes }),
    ...(declaration.userinfoEndpoint === undefined ? {} : { userinfoEndpoint: declaration.userinfoEndpoint }),
    ...(declaration.subjectClaim === undefined ? {} : { subjectClaim: declaration.subjectClaim }),
    ...(declaration.redirectPort === undefined ? {} : { redirectPort: declaration.redirectPort }),
  }
}
