// tests/unit/module-system/resolver.test.ts — **THE RANGE GRAMMAR** (`D-17`'s fix, `D-351`): `satisfies` reads the
// comparison operators and an exact triple, and NOTHING else — a caret or a tilde is not a range in this resolver, which
// is why `docs/guides/modules.md` writes an exact `x.y.z`. UNMARKED and GATING (`D-30`, `D-40`).
import { describe, expect, it } from 'vitest'

import { satisfies } from '../../../src/main/modules/resolver.js'

describe('module-system · the version-range grammar (`D-17`)', () => {
  it('accepts the five comparison operators and an exact triple', () => {
    expect(satisfies('0.1.0', '0.1.0'), 'an exact triple is equality').toBe(true)
    expect(satisfies('0.1.0', '=0.1.0')).toBe(true)
    expect(satisfies('0.1.0', '>=0.1.0')).toBe(true)
    expect(satisfies('0.1.0', '>0.0.9')).toBe(true)
    expect(satisfies('0.1.0', '<0.2.0')).toBe(true)
    expect(satisfies('0.1.0', '<=0.1.0')).toBe(true)
  })

  it('a caret or a tilde is NOT a range here — the guide writes an exact triple for that reason', () => {
    expect(satisfies('0.1.0', '^0.1.0'), 'a caret reads as unsatisfied, silently').toBe(false)
    expect(satisfies('0.1.0', '~0.1.0')).toBe(false)
  })

  it('an unsatisfied range and an unparsable one both answer false; the refusal is `application-version-unsatisfied`', () => {
    expect(satisfies('0.2.0', '>=0.3.0')).toBe(false)
    expect(satisfies('0.1.0', 'not-a-range')).toBe(false)
  })
})
