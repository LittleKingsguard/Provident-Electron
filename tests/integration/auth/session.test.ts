// tests/integration/auth/session.test.ts — **THE SESSION SERVICE AT THE LOCAL-AUTH SEAM** (`D-567`/A2). Authored after the
// `D-30` sweep, unmarked and gating. The service is real; `app.auth.json` and the account file are real files in a scratch
// root; the module rows are the only doubles.
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterAll, describe, expect, it } from 'vitest'

import { createAuthService, type AuthModuleRow } from '../../../src/main/auth/service.js'
import { readUsers } from '../../../src/main/auth/users.js'
import { visibleCapabilities } from '../../../src/main/auth/view.js'
import type { ModuleCapabilities } from '../../../src/shared/types.js'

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

const roots = (): { readonly root: string; readonly userData: string } => {
  const root = mkdtempSync(join(tmpdir(), 'auth-session-'))
  scratch.push(root)
  return { root, userData: join(root, 'user-data') }
}

const capabilities = (auth: ModuleCapabilities['auth']): ModuleCapabilities => ({ ...(auth === undefined ? {} : { auth }) })

const service = (root: string, userData: string, modules: readonly AuthModuleRow[], logs: string[] = [], env: Record<string, string | undefined> = {}) =>
  createAuthService({
    appRoot: root,
    userDataDir: userData,
    osUser: 'tester',
    modules: () => modules,
    log: (line) => { logs.push(line) },
    now: () => new Date('2026-12-17T00:00:00.000Z'),
    env,
  })

describe('auth session — open/enforced, setup, local and OS arms', () => {
  it('A2-1 — an unconfigured app is open: the local owner holds the built-ins and every declared module role', () => {
    const { root, userData } = roots()
    const modules: AuthModuleRow[] = [
      { name: 'notes', capabilities: capabilities({ roles: [{ id: 'customer' }] }) },
      { name: 'reports', capabilities: capabilities({ roles: [{ id: 'analyst' }] }) },
    ]
    const auth = service(root, userData, modules)
    const state = auth.status()
    expect(state.mode).toBe('open')
    expect(state.setupRequired).toBe(false)
    expect(state.session.authenticated, 'the local owner is the open-mode session').toBe(true)
    expect(state.session.roles, 'the built-ins and both module roles stand').toEqual([
      'guest', 'user', 'admin', 'module:notes.customer', 'module:reports.analyst',
    ])
    expect(auth.roles()).toContain('module:notes.customer')
    expect(state.providers.map((provider) => provider.id), 'the password arm is always offered').toContain('local')
  })

  it('A2-2 — a module asks for setup: the ask is named, the first local admin moves the app to enforced, and the password is never stored', () => {
    const { root, userData } = roots()
    const modules: AuthModuleRow[] = [{ name: 'vault', capabilities: capabilities({ setup: 'required' }) }]
    const auth = service(root, userData, modules)
    expect(auth.status().setupRequired, 'the module ask is the per-module setup flag').toBe(true)
    const created = auth.setupLocal('admin', 'correct horse battery')
    expect(created.status).toBe('answered')
    if (created.status !== 'answered') return
    expect(created.auth.mode).toBe('enforced')
    expect(created.auth.setupRequired, 'the ask is satisfied by the account').toBe(false)
    expect(created.auth.session.roles).toEqual(['guest', 'user', 'admin'])

    const accounts = readUsers(userData)
    expect(accounts.users.map((user) => user.username)).toEqual(['admin'])
    const path = join(userData, 'auth', 'users.json')
    const text = readFileSync(path, 'utf8')
    expect(text.includes('correct horse battery'), 'the file carries a salt and a hash, never the password').toBe(false)
    expect(statSync(path).mode & 0o777, 'the account file is private').toBe(0o600)

    expect(auth.loginLocal('admin', 'wrong'), 'a wrong password is a named refusal').toMatchObject({ status: 'refused', reason: 'auth-invalid-credentials' })
    const login = auth.loginLocal('admin', 'correct horse battery')
    expect(login).toMatchObject({ status: 'answered' })
    if (login.status === 'answered') expect(login.auth.session.authenticated).toBe(true)
    const out = auth.logout()
    expect(out.session.authenticated).toBe(false)
    expect(out.session.roles).toEqual(['guest'])
    const again = auth.loginLocal('admin', 'correct horse battery')
    expect(again).toMatchObject({ status: 'answered' })
  })

  it('A2-3 — a seeded local admin is enforced and setup is allowed only for that seeded name', () => {
    const { root, userData } = roots()
    writeFileSync(join(root, 'app.auth.json'), JSON.stringify({ schema: 'app-auth/1', admin: { provider: 'local', subject: 'alice' } }))
    const auth = service(root, userData, [])
    const initial = auth.status()
    expect(initial.mode).toBe('enforced')
    expect(initial.setupRequired, 'the seeded local account is missing').toBe(true)
    expect(initial.session.authenticated).toBe(false)
    expect(auth.setupLocal('bob', 'correct horse battery'), 'a different name cannot take the seed').toMatchObject({ status: 'refused', reason: 'auth-user-exists' })
    const created = auth.setupLocal('alice', 'correct horse battery')
    expect(created.status).toBe('answered')
    if (created.status === 'answered') {
      expect(created.auth.setupRequired).toBe(false)
      expect(created.auth.session.roles).toEqual(['guest', 'user', 'admin'])
    }
    expect(auth.loginLocal('alice', 'correct horse battery')).toMatchObject({ status: 'answered' })
    expect(auth.loginLocal('alice', 'nope')).toMatchObject({ status: 'refused', reason: 'auth-invalid-credentials' })
  })

  it('A2-4 — the OS arm is opt-in, creates its own account, and refuses a password login for it', () => {
    const { root, userData } = roots()
    writeFileSync(join(root, 'app.auth.json'), JSON.stringify({ schema: 'app-auth/1', local: { os: true }, admin: { provider: 'os', subject: 'tester' } }))
    const auth = service(root, userData, [])
    expect(auth.status().providers.map((provider) => provider.localKind)).toContain('os')
    const login = auth.loginOs()
    expect(login.status).toBe('answered')
    if (login.status === 'answered') {
      expect(login.auth.session.roles).toEqual(['guest', 'user', 'admin'])
      expect(login.auth.session.identity).toMatchObject({ provider: 'os', subject: 'tester' })
    }
    expect(readUsers(userData).users[0]).toMatchObject({ username: 'tester', os: true, admin: true })
    expect(auth.loginLocal('tester', 'anything'), 'the OS account has no password arm').toMatchObject({ status: 'refused', reason: 'auth-invalid-credentials' })
    expect(auth.logout().session.roles).toEqual(['guest'])
    expect(auth.loginOs()).toMatchObject({ status: 'answered' })

    const { root: deniedRoot, userData: deniedData } = roots()
    const denied = service(deniedRoot, deniedData, [])
    expect(denied.loginOs()).toMatchObject({ status: 'refused', reason: 'auth-os-refused' })
  })

  it('A2-5 — a module added after boot re-drives the open role set and bumps the revision', () => {
    const { root, userData } = roots()
    const modules: AuthModuleRow[] = [{ name: 'notes', capabilities: capabilities({ roles: [{ id: 'customer' }] }) }]
    const auth = service(root, userData, modules)
    const before = auth.status()
    expect(before.session.roles).not.toContain('module:reports.analyst')
    modules.push({ name: 'reports', capabilities: capabilities({ roles: [{ id: 'analyst' }] }) })
    const after = auth.refresh()
    expect(after.session.roles).toContain('module:reports.analyst')
    expect(after.session.revision, 'the role set moved, so a cached decision is invalidated').toBeGreaterThan(before.session.revision)
  })

  it('A2-7 — the session projection changes the visible pane set on login and logout; a setup-required module is withheld', () => {
    const { root, userData } = roots()
    const modules: AuthModuleRow[] = [
      { name: 'notes', capabilities: capabilities({ roles: [{ id: 'customer' }] }) },
      { name: 'vault', capabilities: capabilities({ setup: 'required' }) },
    ]
    const auth = service(root, userData, modules)
    const notes: ModuleCapabilities = {
      panes: [
        { paneId: 'pane-public', head: 'h1', body: 'b1' },
        { paneId: 'pane-admin', head: 'h2', body: 'b2' },
      ],
      auth: { gates: { panes: { 'pane-admin': ['admin'] } } },
    }
    const vault: ModuleCapabilities = { panes: [{ paneId: 'pane-vault', head: 'h3', body: 'b3' }], auth: { setup: 'required' } }
    const open = auth.status()
    expect(visibleCapabilities(notes, open)?.panes?.map((pane) => pane.paneId), 'the open owner sees both panes').toEqual(['pane-public', 'pane-admin'])
    expect(visibleCapabilities(vault, open)?.panes ?? [], 'the setup-required module is withheld').toEqual([])

    auth.setupLocal('admin', 'correct horse battery')
    expect(visibleCapabilities(notes, auth.status())?.panes?.map((pane) => pane.paneId), 'the admin sees both').toEqual(['pane-public', 'pane-admin'])
    auth.logout()
    expect(visibleCapabilities(notes, auth.status())?.panes?.map((pane) => pane.paneId), 'a guest sees only the public pane').toEqual(['pane-public'])
    auth.loginLocal('admin', 'correct horse battery')
    expect(visibleCapabilities(notes, auth.status())?.panes?.map((pane) => pane.paneId), 'and the admin sees both again').toEqual(['pane-public', 'pane-admin'])
  })

  it('A5-1 — an admin issues a per-user agent token; a guest cannot; revoke removes it', () => {
    const { root, userData } = roots()
    const auth = service(root, userData, [])
    const issued = auth.issueAgentToken('ci-agent')
    expect(issued.status).toBe('answered')
    if (issued.status !== 'answered') return
    expect(issued.issued.roles).toContain('admin')
    expect(auth.agentRoles(issued.issued.token), 'the token resolves to its captured roles').toContain('admin')
    expect(auth.agentTokens(), 'the list carries no token value').toMatchObject([
      { id: issued.issued.id, label: 'ci-agent', roles: issued.issued.roles, createdAt: issued.issued.createdAt },
    ])
    expect('token' in (auth.agentTokens()[0] as object), 'the token value is not in the list').toBe(false)
    auth.setupLocal('admin', 'correct horse battery')
    auth.logout()
    expect(auth.issueAgentToken('guest-attempt'), 'a guest cannot issue').toMatchObject({ status: 'refused', reason: 'auth-forbidden' })
    expect(auth.revokeAgentToken(issued.issued.id), 'a guest cannot revoke').toBe(false)
    auth.loginLocal('admin', 'correct horse battery')
    expect(auth.revokeAgentToken(issued.issued.id)).toBe(true)
    expect(auth.agentRoles(issued.issued.token)).toBeNull()
  })

  it('A5-3 — an issued token survives a restart by its hash; the file holds no plaintext; revoke persists', () => {
    const { root, userData } = roots()
    const first = service(root, userData, [])
    const issued = first.issueAgentToken('ci', { groups: ['read', 'dispatch'], expiresInDays: 30 })
    expect(issued.status).toBe('answered')
    if (issued.status !== 'answered') return
    const path = join(userData, 'auth', 'agents.json')
    const text = readFileSync(path, 'utf8')
    expect(text.includes(issued.issued.token), 'the plaintext is never written').toBe(false)
    expect(/"hash": "[0-9a-f]{64}"/.test(text), 'the file holds a sha256 digest').toBe(true)
    expect(statSync(path).mode & 0o777, 'the credential file is private').toBe(0o600)
    expect(issued.issued.expiresAt, 'the lifetime is stamped from the service clock').toBe('2027-01-16T00:00:00.000Z')

    const second = service(root, userData, [])
    expect(second.agentRoles(issued.issued.token), 'a restart still recognizes the token').toContain('admin')
    expect(second.agentAuthority(issued.issued.token)?.groups, 'and its scope rides with it').toEqual(['read', 'dispatch'])
    expect(second.revokeAgentToken(issued.issued.id)).toBe(true)
    const third = service(root, userData, [])
    expect(third.agentRoles(issued.issued.token), 'the revocation is durable too').toBeNull()
  })

  it('A5-4 — an unattended credential is seeded from the env with explicit roles, and unsetting it revokes it', () => {
    const { root, userData } = roots()
    const env = {
      PROVIDENT_AGENT_TOKEN: 'env-only-secret',
      PROVIDENT_AGENT_ROLES: 'user,module:notes.reader',
      PROVIDENT_AGENT_GROUPS: 'read',
      PROVIDENT_AGENT_LABEL: 'automation',
    }
    const first = service(root, userData, [], [], env)
    expect(first.agentAuthority('env-only-secret')).toEqual({ roles: ['user', 'module:notes.reader'], groups: ['read'], id: expect.any(String) })
    expect(first.agentTokens()).toMatchObject([{ label: 'automation', origin: 'env', groups: ['read'] }])
    const restart = service(root, userData, [], [], env)
    expect(restart.agentRoles('env-only-secret'), 'the same env token re-seeds the same record').toContain('module:notes.reader')
    const unset = service(root, userData, [], [], {})
    expect(unset.agentRoles('env-only-secret'), 'unsetting the variable prunes the env credential').toBeNull()

    const logs: string[] = []
    const refused = service(root, userData, [], logs, { PROVIDENT_AGENT_TOKEN: 'no-roles' })
    expect(refused.agentRoles('no-roles'), 'an env token without declared roles is never admitted').toBeNull()
    expect(logs, 'and the refusal is named').toContain('auth-agent-seed-refused')
  })

  it('A5-5 — a token scope and lifetime are validated, never silently narrowed', () => {
    const { root, userData } = roots()
    const auth = service(root, userData, [])
    expect(auth.issueAgentToken('bad-group', { groups: ['bogus'] })).toMatchObject({ status: 'refused', reason: 'auth-scope-refused' })
    expect(auth.issueAgentToken('bad-days', { expiresInDays: 0 })).toMatchObject({ status: 'refused', reason: 'auth-scope-refused' })
    const scoped = auth.issueAgentToken('read-only', { groups: ['read'], expiresInDays: 1 })
    expect(scoped.status).toBe('answered')
    if (scoped.status !== 'answered') return
    expect(auth.agentAuthority(scoped.issued.token)).toEqual({ roles: scoped.issued.roles, groups: ['read'], id: scoped.issued.id })
    expect(scoped.issued.expiresAt).toBe('2026-12-18T00:00:00.000Z')
    const later = createAuthService({
      appRoot: root,
      userDataDir: userData,
      osUser: 'tester',
      modules: () => [],
      log: () => {},
      now: () => new Date('2026-12-19T00:00:00.000Z'),
      env: {},
    })
    expect(later.agentRoles(scoped.issued.token), 'an expired token answers nothing').toBeNull()
  })

  it('A5-6 — issue and revoke leave audit rows carrying the acting session, the id and the outcome', () => {
    const { root, userData } = roots()
    const auth = service(root, userData, [])
    const issued = auth.issueAgentToken('audited')
    expect(issued.status).toBe('answered')
    if (issued.status !== 'answered') return
    expect(auth.revokeAgentToken(issued.issued.id)).toBe(true)
    const path = join(userData, 'auth', 'audit.jsonl')
    const rows = readFileSync(path, 'utf8').trim().split('\n').map((line) => JSON.parse(line) as Record<string, unknown>)
    expect(rows.map((row) => row.act)).toEqual(['agent.issue', 'agent.revoke'])
    expect(rows[0]).toMatchObject({ by: { kind: 'session', provider: 'os', subject: 'tester' }, id: issued.issued.id, label: 'audited', outcome: 'ok' })
    expect(rows[1]).toMatchObject({ id: issued.issued.id, outcome: 'ok' })
    expect(statSync(path).mode & 0o777, 'the audit file is private').toBe(0o600)
  })

  it('A5-2 — the admin can install a passphrase vault; a guest cannot', async () => {
    const { root, userData } = roots()
    const auth = service(root, userData, [])
    const memory = new Map<string, string>()
    const next = {
      arm: async () => 'passphrase' as const,
      seal: async (key: string, value: string) => { memory.set(key, value); return true },
      open: async (key: string) => memory.get(key) ?? null,
      remove: async (key: string) => memory.delete(key),
      keys: async () => [...memory.keys()],
    }
    expect(await auth.setVaultPassphrase(next)).toBe(true)
    expect(await auth.vaultArm()).toBe('passphrase')
    auth.setupLocal('admin', 'correct horse battery')
    auth.logout()
    expect(await auth.setVaultPassphrase(next), 'a guest cannot replace the vault').toBe(false)
  })

  it('A2-7 — the live session id is minted at sign-in, replaced by the next session and cleared at sign-out (FR-FOUNDATION-01)', () => {
    const { root, userData } = roots()
    const auth = service(root, userData, [])
    const open = auth.status().session.sessionId
    expect(open, 'the open-mode session carries the live id').toMatch(/^[0-9a-f]{32}$/u)
    expect(auth.sessionId()).toBe(open)
    const created = auth.setupLocal('admin', 'correct horse battery')
    expect(created.status).toBe('answered')
    const signedIn = auth.status().session.sessionId
    expect(signedIn, 'a new sign-in replaces the id').not.toBe(open)
    expect(auth.sessionId()).toBe(signedIn)
    const out = auth.logout()
    expect(out.session.sessionId, 'sign-out clears the id with the session').toBeUndefined()
    expect(auth.sessionId()).toBeUndefined()
    const back = auth.loginLocal('admin', 'correct horse battery')
    expect(back.status).toBe('answered')
    expect(auth.status().session.sessionId).toMatch(/^[0-9a-f]{32}$/u)
  })

  it('A2-6 — a malformed descriptor is named and the app stays open', () => {
    const { root, userData } = roots()
    writeFileSync(join(root, 'app.auth.json'), JSON.stringify({ schema: 'app-auth/1', admin: { provider: 'nope', subject: 'x' } }))
    const logs: string[] = []
    const auth = service(root, userData, [], logs)
    expect(auth.status().mode).toBe('open')
    expect(logs).toContain('auth-config-refused')
  })
})
