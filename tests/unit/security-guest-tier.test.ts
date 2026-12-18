// tests/unit/security-guest-tier.test.ts — **THE GUEST TIER IS AN ABSENCE, NOT A CREDENTIAL** (D-86, `D-591`). Authored after
// the `D-30` sweep: unmarked and gating. The HTTP row in `tests/integration/mcp-surface/http-credential.test.ts` drives the
// connection; this row pins the pure gate's three answers so the rule cannot move without one of them failing.
import { describe, expect, it } from 'vitest'

import { authorized } from '../../src/main/security.js'

describe('security · the guest tier (D-86)', () => {
  it('SG-1 — `allowGuest` admits NO credential and nothing else: a wrong bearer stays false and the shared token stays true', () => {
    expect(authorized({}, 'shared', true), 'a credential-less request is the guest').toBe(true)
    expect(authorized({ authorization: 'Bearer wrong' }, 'shared', true), 'a presented unknown credential is not the guest').toBe(false)
    expect(authorized({ authorization: 'Bearer shared' }, 'shared', true), 'the shared token is still the operator').toBe(true)
    expect(authorized({}, 'shared', false), 'without the opt-in the pair is unchanged').toBe(false)
    expect(authorized({}, 'shared'), 'the default is false').toBe(false)
  })
})
