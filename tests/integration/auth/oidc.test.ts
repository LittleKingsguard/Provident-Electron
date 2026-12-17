// tests/integration/auth/oidc.test.ts — **THE PROVIDER ENGINE AT THE FAKE-PROVIDER SEAM** (`D-576`/A3). A real loopback
// listener, a real discovery/JWKS/token exchange, and a locally signed ID token; the only double is the provider itself
// and the browser opener. No network leaves the loopback.
import { createHash, generateKeyPairSync, sign, type KeyObject } from 'node:crypto'
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import type { AddressInfo } from 'node:net'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterAll, describe, expect, it } from 'vitest'

import { createAuthService, type AuthModuleRow } from '../../../src/main/auth/service.js'
import type { Vault } from '../../../src/main/auth/vault.js'
import { createOidcClient, OidcRefusal } from '../../../src/main/auth/oidc.js'
import type { AuthStatus } from '../../../src/shared/auth.js'

const scratch: string[] = []
afterAll(() => {
  for (const dir of scratch.splice(0)) {
    try {
      rmSync(dir, { recursive: true, force: true })
    } catch {
      /* best effort */
    }
  }
})

interface ProviderState {
  readonly server: Server
  readonly issuer: string
  readonly privateKey: KeyObject
  readonly publicJwk: Record<string, unknown>
  pending: { nonce: string; challenge: string; redirect: string } | null
  wrongNonce: boolean
  requireSecret?: string
}

const startProvider = async (): Promise<ProviderState> => {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
  const publicJwk = { ...(publicKey.export({ format: 'jwk' }) as Record<string, unknown>), kid: 'test-key', use: 'sig', alg: 'RS256' }
  let state: ProviderState
  const server = createServer(async (req: IncomingMessage, res: ServerResponse) => {
    const url = new URL(req.url ?? '/', state.issuer)
    const json = (status: number, body: unknown): void => {
      res.writeHead(status, { 'content-type': 'application/json' })
      res.end(JSON.stringify(body))
    }
    if (url.pathname === '/oidc/.well-known/openid-configuration') {
      json(200, {
        issuer: state.issuer,
        authorization_endpoint: `${state.issuer}/authorize`,
        token_endpoint: `${state.issuer}/token`,
        jwks_uri: `${state.issuer}/jwks`,
        userinfo_endpoint: `${state.issuer}/userinfo`,
      })
      return
    }
    if (url.pathname === '/oidc/jwks') {
      json(200, { keys: [state.publicJwk] })
      return
    }
    if (url.pathname === '/oidc/authorize') {
      const redirect = url.searchParams.get('redirect_uri') ?? ''
      const nonce = url.searchParams.get('nonce') ?? ''
      const challenge = url.searchParams.get('code_challenge') ?? ''
      const returnedState = url.searchParams.get('state') ?? ''
      state.pending = { nonce, challenge, redirect }
      res.writeHead(302, { location: `${redirect}?code=test-code&state=${encodeURIComponent(returnedState)}` })
      res.end()
      return
    }
    if (url.pathname === '/oidc/token' && req.method === 'POST') {
      let body = ''
      for await (const chunk of req) body += String(chunk)
      const form = new URLSearchParams(body)
      const pending = state.pending
      if (form.get('grant_type') === 'refresh_token') {
        json(200, { access_token: 'refreshed-access', token_type: 'Bearer', expires_in: 3600 })
        return
      }
      if (state.requireSecret !== undefined && form.get('client_secret') !== state.requireSecret) {
        json(401, { error: 'invalid_client', error_description: 'the client secret did not match' })
        return
      }
      const verifier = form.get('code_verifier') ?? ''
      const challenge = createHash('sha256').update(verifier).digest('base64url')
      if (pending === null || challenge !== pending.challenge) {
        json(400, { error: 'invalid_grant', error_description: 'the PKCE verifier did not match' })
        return
      }
      const nonce = state.wrongNonce ? `${pending.nonce}-wrong` : pending.nonce
      const issuedAt = Math.floor(Date.now() / 1000)
      const header = { alg: 'RS256', kid: 'test-key', typ: 'JWT' }
      const claims = { iss: state.issuer, aud: 'test-client', sub: 'alice', nonce, name: 'Alice Example', email: 'alice@example.test', iat: issuedAt, exp: issuedAt + 300 }
      const encoded = (value: unknown): string => Buffer.from(JSON.stringify(value)).toString('base64url')
      const signingInput = `${encoded(header)}.${encoded(claims)}`
      const signature = sign('sha256', Buffer.from(signingInput), state.privateKey).toString('base64url')
      const idToken = `${signingInput}.${signature}`
      json(200, { access_token: 'access-1', id_token: idToken, refresh_token: 'refresh-1', token_type: 'Bearer', expires_in: 3600 })
      return
    }
    json(404, { error: 'not_found' })
  })
  await new Promise<void>((resolve) => { server.listen(0, '127.0.0.1', () => { resolve() }) })
  const address = server.address() as AddressInfo
  state = {
    server,
    issuer: `http://127.0.0.1:${String(address.port)}/oidc`,
    privateKey,
    publicJwk,
    pending: null,
    wrongNonce: false,
  }
  scratch.push(join(tmpdir(), `oidc-provider-${String(process.pid)}-${String(address.port)}`))
  return state
}

const stopProvider = async (provider: ProviderState): Promise<void> => {
  await new Promise<void>((resolve) => { provider.server.close(() => { resolve() }) })
}

describe('auth provider — discovery, PKCE, loopback, ID-token verification and refresh', () => {
  it('A3-1 — the client completes a code+PKCE flow through the loopback and verifies the ID token', async () => {
    const provider = await startProvider()
    try {
      const client = createOidcClient({
        openUrl: async (url) => { await (await fetch(url)).text() },
        timeoutMs: 5_000,
      })
      const identity = await client.begin({
        id: 'test',
        mode: 'oidc',
        issuer: provider.issuer,
        clientId: 'test-client',
        scopes: ['openid', 'profile'],
      })
      expect(identity).toMatchObject({ provider: 'test', subject: 'alice', displayName: 'Alice Example' })
      expect(identity.accessToken).toBe('access-1')
      expect(identity.refreshToken).toBe('refresh-1')
      expect(provider.pending?.nonce, 'the flow sent a nonce').toBeTruthy()
      const refreshed = await client.refresh({ id: 'test', mode: 'oidc', issuer: provider.issuer, clientId: 'test-client' }, 'refresh-1')
      expect(refreshed.accessToken).toBe('refreshed-access')
    } finally {
      await stopProvider(provider)
    }
  })

  it('A3-2 — a wrong nonce is refused, and the loopback is closed', async () => {
    const provider = await startProvider()
    provider.wrongNonce = true
    try {
      const client = createOidcClient({ openUrl: async (url) => { await (await fetch(url)).text() }, timeoutMs: 5_000 })
      await expect(client.begin({ id: 'test', mode: 'oidc', issuer: provider.issuer, clientId: 'test-client' })).rejects.toMatchObject({
        reason: 'auth-provider-refused',
      } satisfies Partial<OidcRefusal>)
    } finally {
      await stopProvider(provider)
    }
  })

  it('A3-4 — a provider that requires a client secret gets it from the caller; without it the flow is refused', async () => {
    const provider = await startProvider()
    provider.requireSecret = 'shh'
    try {
      const client = createOidcClient({ openUrl: async (url) => { await (await fetch(url)).text() }, timeoutMs: 5_000 })
      await expect(client.begin({ id: 'test', mode: 'oidc', issuer: provider.issuer, clientId: 'test-client' })).rejects.toMatchObject({
        reason: 'auth-provider-refused',
      })
      const identity = await client.begin({ id: 'test', mode: 'oidc', issuer: provider.issuer, clientId: 'test-client', clientSecret: 'shh' })
      expect(identity.subject).toBe('alice')
    } finally {
      await stopProvider(provider)
    }
  })

  it('A3-3 — a module provider logs in the session and grants its declared role; an unknown provider is a value refusal', async () => {
    const provider = await startProvider()
    try {
      const root = mkdtempSync(join(tmpdir(), 'auth-oidc-service-'))
      scratch.push(root)
      const modules: AuthModuleRow[] = [{
        name: 'google-connect',
        capabilities: {
          auth: {
            roles: [{ id: 'GoogleAccount' }],
            providers: [{
              id: 'google',
              mode: 'oidc',
              issuer: provider.issuer,
              clientId: 'test-client',
              scopes: ['openid', 'profile'],
              grants: ['GoogleAccount'],
            }],
          },
        },
      }]
      const auth = createAuthService({
        appRoot: root,
        userDataDir: join(root, 'user-data'),
        osUser: 'tester',
        modules: () => modules,
        openUrl: async (url) => { await (await fetch(url)).text() },
        providerTimeoutMs: 5_000,
        log: () => {},
      })
      const initial = auth.status()
      expect(initial.providers.map((entry) => entry.id)).toContain('module:google-connect.google')
      const answer = await auth.loginProvider('module:google-connect.google')
      expect(answer.status).toBe('answered')
      if (answer.status !== 'answered') return
      const status: AuthStatus = answer.auth
      expect(status.mode).toBe('enforced')
      expect(status.session.authenticated).toBe(true)
      expect(status.session.identity).toMatchObject({ provider: 'oidc', subject: 'alice' })
      expect(status.session.roles).toContain('module:google-connect.GoogleAccount')
      expect(await auth.loginProvider('module:google-connect.missing')).toMatchObject({ status: 'refused', reason: 'auth-provider-unknown' })

      // **A4b — THE OPERATOR'S SECRET** (the vault is the store): an admin seals it, a guest cannot change it, and the
      // provider flow reads it back. The secret itself never appears in the status.
      const memory = new Map<string, string>()
      const vault: Vault = {
        arm: async () => 'passphrase',
        seal: async (key, value) => { memory.set(key, value); return true },
        open: async (key) => memory.get(key) ?? null,
        remove: async (key) => memory.delete(key),
        keys: async () => [...memory.keys()],
      }
      const secretRoot = mkdtempSync(join(tmpdir(), 'auth-secret-service-'))
      scratch.push(secretRoot)
      const required = await startProvider()
      required.requireSecret = 'shh'
      try {
        const secretAuth = createAuthService({
          appRoot: secretRoot,
          userDataDir: join(secretRoot, 'user-data'),
          osUser: 'tester',
          modules: () => [{
            name: 'google-connect',
            capabilities: {
              auth: {
                roles: [{ id: 'GoogleAccount' }],
                providers: [{ id: 'google', mode: 'oidc', issuer: required.issuer, clientId: 'test-client', grants: ['GoogleAccount'] }],
              },
            },
          }],
          vault,
          openUrl: async (url) => { await (await fetch(url)).text() },
          providerTimeoutMs: 5_000,
          log: () => {},
        })
        expect(await secretAuth.setProviderSecret('module:google-connect.google', 'shh')).toMatchObject({ status: 'answered' })
        expect(await secretAuth.providerSecrets()).toEqual([{ id: 'module:google-connect.google', sealed: true }])
        secretAuth.setupLocal('admin', 'correct horse battery')
        secretAuth.logout()
        expect(await secretAuth.setProviderSecret('module:google-connect.google', 'other'), 'a guest cannot set a secret').toMatchObject({
          status: 'refused',
          reason: 'auth-forbidden',
        })
        const login = await secretAuth.loginProvider('module:google-connect.google')
        expect(login.status).toBe('answered')
        if (login.status === 'answered') expect(login.auth.session.roles).toContain('module:google-connect.GoogleAccount')
      } finally {
        await stopProvider(required)
      }
    } finally {
      await stopProvider(provider)
    }
  })
})
