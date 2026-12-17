// src/shared/auth-panel.ts — **THE SIGN-IN SURFACE'S PURE STATE** (`D-574`/A2b): when the isolated auth host is up, and
// which act it offers. No DOM, no bridge, no `provident-ssr` — the renderer's panel and the unit battery read one function.
import type { AuthStatus } from './auth.js'

export interface AuthPanelState {
  readonly open: boolean
  readonly mode: 'setup' | 'login'
  readonly canOs: boolean
  readonly title: string
  readonly hint: string
}

/** Open for first-run setup, or for a guest on an enforced app. The open-mode owner with no ask sees nothing. */
export function authPanelState(status: AuthStatus): AuthPanelState {
  const setup = status.setupRequired
  const open = setup || (status.mode === 'enforced' && !status.session.authenticated)
  return {
    open,
    mode: setup ? 'setup' : 'login',
    canOs: status.providers.some((provider) => provider.localKind === 'os'),
    title: setup ? 'Set up the local admin' : 'Sign in',
    hint: setup
      ? 'This app needs its first local admin before the requested surfaces can stand.'
      : 'Sign in with a local account, or use the operating-system account where the app enables it.',
  }
}
