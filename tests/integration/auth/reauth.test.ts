// tests/integration/auth/reauth.test.ts — **THE RE-AUTHENTICATION INSTANT** (FR-PROVIDENT-ELECTRON-01, `D-644`): the admin
// dispatch's freshness gate reads it, so it is SET at every session establishment and CLEARED at sign-out — one write, at the
// one place a session is minted. UNMARKED and GATING (`D-40`).
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterAll, describe, expect, it } from 'vitest'

import { createAuthService } from '../../../src/main/auth/service.js'

const scratch: string[] = []
afterAll(() => {
  for (const dir of scratch.splice(0)) {
    try {
      rmSync(dir, { recursive: true, force: true })
    } catch { /* best effort on a teardown path */ }
  }
})

const service = () => {
  const root = mkdtempSync(join(tmpdir(), 'auth-reauth-'))
  scratch.push(root)
  return createAuthService({
    appRoot: root,
    userDataDir: join(root, 'user-data'),
    osUser: 'tester',
    modules: () => [],
    log: () => undefined,
    now: () => new Date('2026-12-24T00:00:00.000Z'),
    env: {},
  })
}

describe('auth · the re-authentication instant (`D-644`)', () => {
  it('RA-1 · IT IS SET WHEN A SESSION OPENS AND CLEARED WHEN IT CLOSES — the admin dispatch’s freshness gate has an honest input', () => {
    const auth = service()
    const setup = auth.setupLocal('tester', 'a-long-password')
    expect(setup.status, 'the first account sets the door up').toBe('answered')
    expect(auth.reauthAt(), 'a session stands, so the instant does').toBeTypeOf('number')
    const first = auth.reauthAt()!
    expect(Number.isFinite(first)).toBe(true)

    auth.logout()
    expect(auth.reauthAt(), 'a signed-out host has no instant to offer').toBeUndefined()

    const again = auth.loginLocal('tester', 'a-long-password')
    expect(again.status).toBe('answered')
    expect(auth.reauthAt(), 'a fresh login sets a fresh instant').toBeTypeOf('number')
  })
})
