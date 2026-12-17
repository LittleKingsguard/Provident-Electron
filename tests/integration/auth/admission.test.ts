// tests/integration/auth/admission.test.ts — **THE AUTH BLOCK AT THE ADMISSION SEAM** (`D-567`): the grammar's
// declarations are judged against the manifest, the dependency closure and the declaration keys, and the executor is
// driven once to prove `index.ts` actually calls the judge. Authored after the `D-30` sweep; unmarked and gating.
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterAll, describe, expect, it } from 'vitest'

import { admitAuth } from '../../../src/main/auth/admission.js'
import { createModuleExecutor } from '../../../src/main/modules/index.js'
import type { LoadedModule } from '../../../src/main/modules/loader.js'
import { createProfileStore } from '../../../src/main/storeroom.js'
import type { AuthProviderDeclaration, ModuleAuthDeclaration } from '../../../src/shared/auth.js'
import type { ModuleManifest } from '../../../src/shared/types.js'

const scratch: string[] = []
afterAll(() => {
  for (const dir of scratch.splice(0)) {
    try {
      rmSync(dir, { recursive: true, force: true })
    } catch {
      /* best effort on a teardown path */
    }
  }
})

const loaded = (manifest: ModuleManifest): LoadedModule => ({ manifest, origin: 'source', text: JSON.stringify(manifest) })
const base = (name: string, auth?: ModuleAuthDeclaration): ModuleManifest => ({
  name,
  version: '1.0.0',
  capabilities: {
    tools: ['read'],
    panes: [{ paneId: 'pane-notes', head: 'head-notes', body: 'body-notes' }],
    families: [{ root: 'notes' }],
    addresses: [['notes']],
    listeners: [{ address: ['notes'] }],
    ...(auth === undefined ? {} : { auth }),
  },
})
const reasonOf = (manifest: ModuleManifest, manifests: ReadonlyMap<string, ModuleManifest> = new Map()): string | null => {
  const answer = admitAuth(loaded(manifest), { manifests })
  return answer.ok ? null : answer.reason
}
const withProvider = (provider: unknown): ModuleManifest => {
  const manifest = base('notes')
  return {
    ...manifest,
    capabilities: { ...manifest.capabilities, auth: { providers: [provider as AuthProviderDeclaration] } },
  }
}

describe('auth admission — the manifest, the closure and the gate keys', () => {
  it('AG-1 — a well-formed block with roles, providers, a default, gates and setup is admitted', () => {
    const manifest = base('notes', {
      roles: [{ id: 'customer', label: 'Customer' }],
      providers: [
        { id: 'google', mode: 'oidc', issuer: 'https://accounts.google.com', clientId: 'client', scopes: ['openid', 'profile'] },
        { id: 'local', mode: 'local', localKind: 'os' },
      ],
      default: ['user'],
      setup: 'required',
      gates: {
        tools: { read: ['user'] },
        panes: { 'pane-notes': ['module:notes.customer'] },
        families: { notes: ['user'] },
        listeners: { notes: ['admin'] },
        events: { sync: ['admin'] },
      },
    })
    expect(admitAuth(loaded(manifest), { manifests: new Map([['notes', manifest]]) }), 'every member is lawful').toEqual({ ok: true })
  })

  it('AG-2 — a built-in/namespaced role declaration is reserved, a duplicate is named, and a bad id/label is malformed', () => {
    expect(reasonOf(base('a', { roles: [{ id: 'admin' }] })), 'the built-ins are not a module declaration').toBe('auth-role-reserved')
    expect(reasonOf(base('a', { roles: [{ id: 'module:other.Role' }] })), 'a module cannot declare another namespace').toBe('auth-role-reserved')
    expect(reasonOf(base('a', { roles: [{ id: 'Customer' }, { id: 'Customer' }] }))).toBe('auth-role-duplicate')
    expect(reasonOf(base('a', { roles: [{ id: 'bad id' }] }))).toBe('auth-role-malformed')
    expect(reasonOf(base('a', { roles: [{ id: 'customer', label: '' }] }))).toBe('auth-malformed')
  })

  it('AG-3 — a gate reads the own/dependency closure, refuses a foreign owner outside `requires`, and is provisional when the owner is absent', () => {
    const parent: ModuleManifest = {
      name: 'google-connect',
      version: '1.0.0',
      capabilities: { auth: { roles: [{ id: 'GoogleAccount' }] } },
    }
    const child: ModuleManifest = {
      ...base('notes', { gates: { panes: { 'pane-notes': ['module:google-connect.GoogleAccount'] } } }),
      requires: { modules: [{ name: 'google-connect', versionRange: '^1' }] },
    }
    expect(reasonOf(child, new Map([['google-connect', parent], ['notes', child]])), 'a required role stands').toBeNull()
    expect(reasonOf(child, new Map([['notes', child]])), 'an absent owner is provisional, as a foreign constraint handle is').toBeNull()
    expect(reasonOf({ ...child, requires: undefined }), 'an owner outside `requires` is refused').toBe('auth-role-unrequired')
    expect(
      reasonOf(
        { ...child, capabilities: { ...child.capabilities, auth: { gates: { panes: { 'pane-notes': ['module:google-connect.Missing'] } } } } },
        new Map([['google-connect', parent], ['notes', child]]),
      ),
      'a standing owner that does not declare the role is unknown',
    ).toBe('auth-role-unknown')
    expect(reasonOf(base('notes', { gates: { panes: { 'pane-notes': ['module:notes.Missing'] } } }))).toBe('auth-role-unknown')
    expect(reasonOf(base('notes', { gates: { panes: { 'pane-notes': ['customer'] } } })), 'a module role is namespaced').toBe('auth-role-unknown')
    expect(reasonOf(base('notes', { gates: { panes: { 'pane-notes': ['guest'] } } }))).toBeNull()
  })

  it('AG-4 — a gate key must name a declaration (events by shape), and an empty gate is malformed', () => {
    expect(reasonOf(base('a', { gates: { panes: { missing: ['user'] } } }))).toBe('auth-gate-unknown')
    expect(reasonOf(base('a', { gates: { surfaces: { x: ['user'] } } as never }))).toBe('auth-gate-unknown')
    expect(reasonOf(base('a', { gates: { events: { 'provident.turn': ['admin'] } } })), 'the foundation namespace is not a module event gate').toBe('auth-gate-unknown')
    expect(reasonOf(base('a', { gates: { events: { 'module:notes.sync': ['admin'] } } })), 'a full module name is not a bare event gate').toBe('auth-gate-unknown')
    expect(reasonOf(base('a', { gates: { tools: { read: [] } } }))).toBe('auth-gate-malformed')
    expect(reasonOf(base('a', { gates: { addresses: { notes: ['user'] } } }))).toBeNull()
    expect(reasonOf(base('a', { gates: { listeners: { notes: ['user'] } } }))).toBeNull()
    const tiled: ModuleManifest = {
      ...base('a', { gates: { tiles: { window: ['admin'] } } }),
      capabilities: {
        ...base('a').capabilities,
        tiles: [{ id: 'window', kind: 'layout', axis: 'vertical', children: [{ id: 'stage', kind: 'stage' }] }],
      },
    }
    expect(reasonOf(tiled)).toBeNull()
    expect(reasonOf(base('a', { gates: { tiles: { window: ['admin'] } } })), 'no tile tree means no tile id').toBe('auth-gate-unknown')
  })

  it('AG-5 — provider declarations are mode-shaped, secret-free, and loopback-http is the only non-https arm', () => {
    expect(reasonOf(withProvider({ id: 'google', mode: 'oidc', issuer: 'https://accounts.google.com', clientId: 'client' }))).toBeNull()
    expect(reasonOf(withProvider({ id: 'local', mode: 'local', localKind: 'password' }))).toBeNull()
    expect(reasonOf(withProvider({ id: 'local', mode: 'local', localKind: 'os' }))).toBeNull()
    expect(reasonOf(withProvider({ id: 'google', mode: 'oidc', issuer: 'https://accounts.google.com', clientId: 'c', clientSecret: 'shh' }))).toBe('auth-provider-malformed')
    expect(reasonOf(withProvider({ id: 'google', mode: 'oidc', issuer: 'http://example.com', clientId: 'c' }))).toBe('auth-provider-malformed')
    expect(reasonOf(withProvider({ id: 'google', mode: 'oidc', issuer: 'http://127.0.0.1:8080', clientId: 'c' }))).toBeNull()
    expect(reasonOf(withProvider({ id: 'oauth', mode: 'oauth2', issuer: 'https://example.com', clientId: 'c' }))).toBe('auth-provider-malformed')
    expect(reasonOf(withProvider({ id: 'oauth', mode: 'oauth2', issuer: 'https://example.com', clientId: 'c', userinfoEndpoint: 'https://example.com/userinfo' }))).toBeNull()
    expect(reasonOf(withProvider({ id: 'local', mode: 'local', issuer: 'https://example.com' }))).toBe('auth-provider-malformed')
    expect(reasonOf(withProvider({ id: 'google', mode: 'oidc', issuer: 'https://example.com', clientId: 'c', redirectPort: 0 }))).toBe('auth-provider-malformed')
    expect(reasonOf(withProvider({ id: 'Bad', mode: 'oidc', issuer: 'https://example.com', clientId: 'c' }))).toBe('auth-provider-malformed')
    expect(reasonOf(base('a', { providers: [{ id: 'google', mode: 'oidc', issuer: 'https://example.com', clientId: 'c' }, { id: 'google', mode: 'oidc', issuer: 'https://example.com', clientId: 'c' }] }))).toBe('auth-provider-duplicate')
    const withRole = base('a', { roles: [{ id: 'Customer' }], providers: [{ id: 'google', mode: 'oidc', issuer: 'https://example.com', clientId: 'c', grants: ['Customer'] }] })
    expect(reasonOf(withRole), 'a grant names the module own role').toBeNull()
    expect(reasonOf(base('a', { providers: [{ id: 'google', mode: 'oidc', issuer: 'https://example.com', clientId: 'c', grants: ['Customer'] }] })), 'a grant cannot name an undeclared role').toBe('auth-role-unknown')
  })

  it('AG-6 — setup is the closed two-arm set', () => {
    expect(reasonOf(base('a', { setup: 'optional' }))).toBeNull()
    expect(reasonOf(base('a', { setup: 'always' as never }))).toBe('auth-setup-malformed')
  })

  it('AG-7 — the executor calls the judge: a reserved role rejects, a valid block installs', () => {
    const dir = mkdtempSync(join(tmpdir(), 'auth-admission-'))
    scratch.push(dir)
    const store = createProfileStore({ filePath: join(dir, 'profile.json') })
    const executor = createModuleExecutor({
      store,
      appVersion: () => '0.0.0',
      sendRegistration: () => {},
      log: () => {},
    })
    const entry = 'function (ctx) { void ctx }'
    const bad = executor.install({
      kind: 'source',
      source: JSON.stringify({
        name: 'bad-auth',
        version: '1.0.0',
        entry,
        capabilities: { auth: { roles: [{ id: 'admin' }] } },
      }),
    })
    expect(bad[0]?.status, 'the reserved declaration is refused at install').toBe('rejected')
    expect(bad[0]?.reason, 'the verdict carries the refusal name and its subject').toContain('auth-role-reserved')
    expect(bad[0]?.reason).toContain('admin')

    const good = executor.install({
      kind: 'source',
      source: JSON.stringify({
        name: 'good-auth',
        version: '1.0.0',
        entry: 'function (ctx) { ctx.tool("ping", function () { return 1 }) }',
        capabilities: {
          tools: ['ping'],
          auth: { roles: [{ id: 'customer' }], gates: { tools: { ping: ['module:good-auth.customer'] } } },
        },
      }),
    })
    expect(good[0]?.status, 'the valid block reaches activation').toBe('installed')
  })
})
