// tests/unit/auth/panel-state.test.ts — **THE SIGN-IN SURFACE'S PURE STATE** (`D-574`/A2b). Authored after the `D-30`
// sweep; unmarked and gating. No DOM: the panel's render path is not this row's subject, the open/mode decision is.
import { describe, expect, it } from 'vitest'

import { authPanelState } from '../../../src/shared/auth-panel.js'
import type { AuthStatus } from '../../../src/shared/auth.js'

const status = (overrides: Partial<AuthStatus> = {}): AuthStatus => ({
  mode: 'enforced',
  setupRequired: false,
  session: { authenticated: false, roles: ['guest'], revision: 0 },
  providers: [{ id: 'local', mode: 'local', localKind: 'password' }],
  ...overrides,
})

describe('auth panel state', () => {
  it('AP-1 — an open-mode owner with no ask sees no panel; an enforced guest sees the sign-in', () => {
    expect(authPanelState(status({ mode: 'open', session: { authenticated: true, roles: ['guest', 'user', 'admin'], revision: 0 } })).open).toBe(false)
    const guest = authPanelState(status())
    expect(guest.open).toBe(true)
    expect(guest.mode).toBe('login')
    expect(guest.title).toBe('Sign in')
  })

  it('AP-2 — a setup ask opens the setup form even when the owner is authenticated; the OS arm is offered only when declared', () => {
    const setup = authPanelState(status({ mode: 'open', setupRequired: true, session: { authenticated: true, roles: ['guest', 'user', 'admin'], revision: 0 } }))
    expect(setup.open).toBe(true)
    expect(setup.mode).toBe('setup')
    expect(setup.title).toBe('Set up the local admin')
    expect(setup.canOs).toBe(false)
    const os = authPanelState(status({ providers: [{ id: 'os', mode: 'local', localKind: 'os' }, { id: 'local', mode: 'local', localKind: 'password' }] }))
    expect(os.canOs).toBe(true)
    const providers = authPanelState(status({ providers: [{ id: 'module:google-connect.google', label: 'Google', mode: 'oidc' }] }))
    expect(providers.providers).toEqual([{ id: 'module:google-connect.google', label: 'Google' }])
  })

  it('AP-3 — an authenticated enforced session closes the panel', () => {
    const state = authPanelState(status({ session: { authenticated: true, identity: { provider: 'local', subject: 'admin' }, roles: ['guest', 'user', 'admin'], revision: 1 } }))
    expect(state.open).toBe(false)
  })
})
