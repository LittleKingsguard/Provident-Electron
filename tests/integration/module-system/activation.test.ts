// tests/integration/module-system/activation.test.ts — `M-24`, the row `S-24` files: activation by classification
// (`docs/L3/module-system/activation.md` §2–§5). UNMARKED and GATING (`D-40`).
//
// WHY INTEGRATION (`D-324`): both halves are pure over a port, so a row drives fakes and no executor, no store, no process.
//
// **WHAT IT MEASURES.** That a move names only the modules that NAME it; that the answer is the DIFFERENCE against the
// current set (a move that changes nothing performs nothing); that a deactivation RELEASES THEN WITHDRAWS; and that a refused
// withdrawal is a value which stops no other module. **The move's SOURCE is owed** (`activation.md` §3) and no arm claims a
// live move reached the executor.
import { describe, expect, it } from 'vitest'

import { applyMove, resolveMove } from '../../../src/main/modules/moves.js'
import { createInverseTable, holdInverse } from '../../../src/main/modules/inverses.js'
import type { CoeffectFacts } from '../../../src/main/modules/coeffects.js'
import type { ModuleCoeffects } from '../../../src/shared/module-contract.js'

const facts = (over: Partial<CoeffectFacts> = {}): CoeffectFacts => ({
  modules: [],
  addresses: [],
  panes: ['pane-x', 'pane-y'],
  groups: [],
  placeholders: [],
  ...over,
})

const index = (): Map<string, ModuleCoeffects | undefined> => new Map([
  ['alpha', { panes: ['pane-x'] }],
  ['beta', { panes: ['pane-x'] }],
  ['gamma', { panes: ['pane-y'] }],
])

describe('module-system · activation by classification (`S-24`)', () => {
  it('M-24(i) · A MOVE NAMES ONLY ITS DEPENDENTS — the module on another provision is in neither list', () => {
    const answer = resolveMove({ kind: 'panes', subject: 'pane-x' }, {
      coeffects: index(),
      facts: facts({ panes: [] }),
      admitted: new Set(['alpha', 'beta', 'gamma']),
      active: new Set(['alpha', 'beta', 'gamma']),
    })
    expect(answer.deactivate, 'the two that NAME the moved pane, in the dependent order').toEqual(['alpha', 'beta'])
    expect(answer.activate, 'and nothing else moves').toEqual([])
  })

  it('M-24(ii) · THE DIFFERENCE IS THE ANSWER — a module already in the wanted state is asked for nothing', () => {
    const state = {
      coeffects: index(),
      facts: facts({ panes: [] }),
      admitted: new Set(['alpha', 'beta', 'gamma']),
      active: new Set(['alpha']),
    }
    const partial = resolveMove({ kind: 'panes', subject: 'pane-x' }, state)
    expect(partial.deactivate, 'only the STANDING dependent is asked to deactivate — beta is already inactive and is asked for nothing').toEqual(['alpha'])
    const nothing = resolveMove({ kind: 'panes', subject: 'pane-x' }, { ...state, active: new Set(['gamma']) })
    expect(nothing, 'a move that changes nothing answers two empty lists').toEqual({ deactivate: [], activate: [] })
    // AND A PROVISION RESTORED ACTIVATES: the same dependents, read in the other direction.
    const restored = resolveMove({ kind: 'panes', subject: 'pane-x' }, {
      coeffects: index(),
      facts: facts(),
      admitted: new Set(['alpha', 'beta', 'gamma']),
      active: new Set(['gamma']),
    })
    expect(restored.activate, 'the provision stands again, so the two are re-installed').toEqual(['alpha', 'beta'])
    expect(restored.deactivate).toEqual([])
  })

  it('M-24(iii) · A DEACTIVATION RELEASES THEN WITHDRAWS — the order a reversed implementation reds on', () => {
    const table = createInverseTable()
    holdInverse(table, 'alpha', { handle: 'h-1', kind: 'listener', subject: 'tabs' })
    holdInverse(table, 'alpha', { handle: 'c-1', kind: 'constraint', subject: 'panes/pane-x' })
    const order: string[] = []
    const performed = applyMove({ deactivate: ['alpha'], activate: [] }, {
      table,
      verbs: { listener: () => { order.push('release:h-1') }, constraint: () => { order.push('release:c-1') } },
      port: { deactivate: () => { order.push('withdraw:alpha'); return { status: 'withdrawn' } }, reinstall: () => undefined },
    })
    expect(order, 'every release lands before the record is withdrawn').toEqual(['release:h-1', 'release:c-1', 'withdraw:alpha'])
    expect(performed.released.map((row) => row.status), 'both rows released').toEqual(['released', 'released'])
    expect(performed.withdrawn, 'and the executor\'s own verdict is carried').toEqual([{ module: 'alpha', verdict: { status: 'withdrawn' } }])
  })

  it('M-24(iv) · A REFUSED WITHDRAWAL IS A VALUE AND STOPS NO OTHER — and an activation is one re-install per module', () => {
    const table = createInverseTable()
    const performed = applyMove({ deactivate: ['alpha', 'beta'], activate: ['gamma'] }, {
      table,
      verbs: { listener: () => undefined, constraint: () => undefined },
      port: {
        deactivate: (name) => {
          if (name === 'alpha') throw new Error('withdraw refused: alpha is quarantined')
          return { status: 'withdrawn' }
        },
        reinstall: () => undefined,
      },
    })
    expect(performed.withdrawn[0], 'the throw becomes the verdict, with its own sentence').toMatchObject({ module: 'alpha', verdict: { status: 'refused' } })
    expect(performed.withdrawn[0]?.verdict.reason, 'never re-worded').toContain('quarantined')
    expect(performed.withdrawn[1], 'and beta still withdrew — one refusal stops no other (`C-3` containment, one turn over)').toMatchObject({ module: 'beta', verdict: { status: 'withdrawn' } })
    expect(performed.reinstalled, 'and the activated module was re-installed once').toBe(1)
  })
})
