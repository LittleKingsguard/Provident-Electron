// tests/unit/module-system/auth-ctx.test.ts — **THE CLIENT HALF'S AUTH VIEW** (`D-581`/A5b): a read-only role snapshot and
// the change subscription the realm hands its modules. Main still enforces; this row is the ctx member and its firing.
import { describe, expect, it } from 'vitest'

import { CapabilityRouter } from '../../../src/renderer/extensions.js'

describe('module auth ctx', () => {
  it('AC-1 — the client ctx carries roles/has and its onChange hears a role change', () => {
    let roles: readonly string[] = ['guest']
    const watchers = new Set<(next: readonly string[]) => void>()
    const router = new CapabilityRouter({
      authFor: () => ({
        roles: () => roles,
        has: (role) => roles.includes(role),
        onChange: (handler) => { watchers.add(handler); return () => { watchers.delete(handler) } },
      }),
    })
    let seen: readonly string[] = []
    let heard: readonly string[] = []
    let admin = false
    router.registerModule('auth-probe', (ctx) => {
      seen = [...ctx.auth.roles()]
      admin = ctx.auth.has('admin')
      ctx.auth.onChange((next) => { heard = [...next] })
    })
    expect(seen).toEqual(['guest'])
    expect(admin).toBe(false)
    roles = ['guest', 'admin']
    for (const watcher of watchers) watcher(roles)
    expect(heard).toEqual(['guest', 'admin'])
  })
})
