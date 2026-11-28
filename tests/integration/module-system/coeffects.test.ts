// tests/integration/module-system/coeffects.test.ts — `M-22`, the row `S-22` files: the co-effects' classification and
// their dependent index (`docs/L3/module-system/coeffects.md` §5). UNMARKED and GATING (`D-40`).
//
// WHY INTEGRATION (`D-324`): the classification is a PURE FUNCTION over facts a row builds, and the index is a map walk.
// No boot, no registry instance, no store — the facts are handed, which is `ASM-CE-4`'s own rule and the reason these rows
// can vary a provision without a process.
//
// **THE RANGE GRAMMAR IS THE RESOLVER'S ONE COMPARATOR** (`satisfies`: `>=`, `<=`, `>`, `<`, `=`), never semver's caret:
// a co-effect's `modules` verdict reuses that function so the two answers cannot disagree about a version (`AN-21`'s lesson).
//
// **WHAT IT MEASURES, AND WHAT IT DOES NOT.** Four arms: every kind in both directions, `unknown` held apart from
// `unsatisfied`, the index naming exactly the dependents, and a classification that NEVER un-admits. **The published set's
// movement after a move is `S-24`'s row**, and no arm here claims it.
import { describe, expect, it } from 'vitest'

import { activationOf, classifyCoeffects, dependentsOf, type CoeffectFacts } from '../../../src/main/modules/coeffects.js'
import type { ModuleCoeffects } from '../../../src/shared/module-contract.js'

/** The fact set a row builds: one admitted module, one declared root, one pane, one group, one placeholder. */
const facts = (over: Partial<CoeffectFacts> = {}): CoeffectFacts => ({
  modules: [{ name: 'provider', version: '2.0.0' }],
  addresses: [['tabs']],
  panes: ['pane-x'],
  groups: ['read'],
  placeholders: ['module-list'],
  ...over,
})

describe('module-system · the co-effects (`S-22`, `C4` (i))', () => {
  it('M-22(i) · THE FIVE KINDS, EACH SATISFIED AND EACH UNSATISFIED — every answer names its KIND and its SUBJECT', () => {
    const all: ModuleCoeffects = {
      modules: [{ name: 'provider', versionRange: '>=2.0.0' }],
      addresses: [['tabs', 'order']],
      panes: ['pane-x'],
      groups: ['read'],
      placeholders: ['module-list'],
    }
    const met = classifyCoeffects(all, facts())
    expect(met.class, 'a declaration every query answers is satisfied').toBe('satisfied')
    expect(met.verdicts.map((verdict) => verdict.kind), 'one verdict per declared co-effect, in the declaration\'s order').toEqual(['modules', 'addresses', 'panes', 'groups', 'placeholders'])
    expect(met.verdicts.every((verdict) => verdict.class === 'satisfied'), 'each names its kind AND its subject, never a bare boolean').toBe(true)
    expect(met.verdicts[1]?.subject, 'an address is its own subject, joined the way the store spells one').toBe('tabs/order')

    const unmet = classifyCoeffects(all, facts({ modules: [], addresses: [], panes: [], groups: [], placeholders: [] }))
    expect(unmet.class, 'the worst class wins').toBe('unsatisfied')
    expect(unmet.verdicts.map((verdict) => verdict.class), 'each kind answers its own absence').toEqual(['unknown', 'unsatisfied', 'unsatisfied', 'unsatisfied', 'unsatisfied'])
  })

  it('M-22(ii) · `unknown` IS ITS OWN CLASS — a missing provider is told apart from a wrong version', () => {
    const declaration: ModuleCoeffects = { modules: [{ name: 'provider', versionRange: '>=2.0.0' }] }
    const absent = classifyCoeffects(declaration, facts({ modules: [] }))
    expect(absent.verdicts[0], 'the provider is NOT HERE, and the answer says so').toEqual({ kind: 'modules', subject: 'provider >=2.0.0', class: 'unknown' })
    expect(absent.class, 'and the module\'s class is `unknown`, not `unsatisfied`').toBe('unknown')
    const wrong = classifyCoeffects(declaration, facts({ modules: [{ name: 'provider', version: '1.4.0' }] }))
    expect(wrong.verdicts[0], 'the provider IS HERE and the version is wrong — a different answer for a different fact').toEqual({ kind: 'modules', subject: 'provider >=2.0.0', class: 'unsatisfied' })
    expect(wrong.class).toBe('unsatisfied')
    // AND `unsatisfied` OUTRANKS `unknown` IN THE OVERALL CLASS: a stronger statement is not buried by a weaker one.
    const both = classifyCoeffects({ modules: [{ name: 'absent', versionRange: '>=1.0.0' }, { name: 'provider', versionRange: '>=9.0.0' }] }, facts())
    expect(both.class).toBe('unsatisfied')
  })

  it('M-22(iii) · THE DEPENDENT INDEX NAMES ONLY THE DEPENDENTS — a move re-classifies the modules that name it and no others', () => {
    const index = new Map<string, ModuleCoeffects | undefined>([
      ['alpha', { panes: ['pane-x'] }],
      ['beta', { panes: ['pane-x'], groups: ['read'] }],
      ['gamma', { panes: ['pane-y'] }],
    ])
    expect(dependentsOf({ kind: 'panes', subject: 'pane-x' }, index), 'exactly the two that NAME it, in the admission order handed').toEqual(['alpha', 'beta'])
    expect(dependentsOf({ kind: 'panes', subject: 'pane-y' }, index), 'and the module on the other pane is not in the answer').toEqual(['gamma'])
    expect(dependentsOf({ kind: 'groups', subject: 'read' }, index), 'the index is per-kind: the same module can depend on one kind and not another').toEqual(['beta'])
    expect(dependentsOf({ kind: 'placeholders', subject: 'module-list' }, index), 'and a move nothing names answers nothing').toEqual([])
  })

  it('M-22(iv) · A CO-EFFECT NEVER UN-ADMITS — `inactive` is a second answer beside the resolver\'s admission', () => {
    expect(activationOf(true, 'satisfied'), 'admitted and satisfied is active').toBe('active')
    expect(activationOf(true, 'unsatisfied'), 'admitted and unsatisfied is INACTIVE — and still admitted: the two answers are read side by side').toBe('inactive')
    expect(activationOf(true, 'unknown'), 'and `unknown` behaves as unsatisfied for activation, while its class stays its own').toBe('inactive')
    expect(activationOf(false, 'satisfied'), 'a module the resolver refused is inactive whatever its co-effects say').toBe('inactive')
  })
})
