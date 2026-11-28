// tests/integration/module-system/inverses.test.ts — `M-23`, the row `S-23` files: the inverse table and its release
// (`docs/L3/module-system/inverses.md` §2–§4). UNMARKED and GATING (`D-40`).
//
// WHY INTEGRATION (`D-324`): the table and the release are pure over an injected verb pair, so a row drives a fake and no
// store, no registry and no process.
//
// **WHAT IT MEASURES.** One handle is one row; a release calls the verb once per row and only for its own module; the
// authority's THROW (`removeListener`'s non-removal arm) is a VALUE and does not stop the other rows; a second release
// changes nothing; and the subscriber-versus-owner rule is the table's, read at `holdInverse` rather than assumed.
import { describe, expect, it } from 'vitest'

import { createInverseTable, holdInverse, releaseAll, type ReleaseAnswer } from '../../../src/main/modules/inverses.js'

/** A verb pair that records, and can refuse BY KIND — the authority's throw is the `listener` arm's. */
const verbsRecording = (options: { readonly throwListener?: string } = {}): {
  readonly verbs: { listener: (handle: string) => void; constraint: (pair: string) => void }
  readonly calls: string[]
} => {
  const calls: string[] = []
  return {
    calls,
    verbs: {
      listener: (handle) => {
        calls.push(`listener:${handle}`)
        if (options.throwListener === handle) throw new Error(`removeListener: ${handle} is not a real removal`)
      },
      constraint: (pair) => {
        calls.push(`constraint:${pair}`)
      },
    },
  }
}

describe('module-system · the inverses (`S-23`, `C4` (ii))', () => {
  it('M-23(i) · ONE HANDLE, ONE ROW, ONE RELEASE — a module releases its own rows and no other module\'s', () => {
    const table = createInverseTable()
    expect(holdInverse(table, 'alpha', { handle: 'h-1', kind: 'listener', subject: 'tabs' }), 'the first row is taken').toBe(true)
    expect(holdInverse(table, 'alpha', { handle: 'h-1', kind: 'listener', subject: 'tabs' }), 'the SAME handle is not a second row — a double release would call the verb twice').toBe(false)
    expect(holdInverse(table, 'alpha', { handle: 'c-1', kind: 'constraint', subject: 'panes/pane-a' })).toBe(true)
    expect(holdInverse(table, 'beta', { handle: 'h-2', kind: 'listener', subject: 'tabs' })).toBe(true)

    const { verbs, calls } = verbsRecording()
    const answers = releaseAll(table, 'alpha', verbs)
    expect(answers.map((answer) => [answer.handle, answer.status]), 'the two rows, released in the order taken').toEqual([['h-1', 'released'], ['c-1', 'released']])
    expect(calls, 'and each verb called once, the kind deciding which').toEqual(['listener:h-1', 'constraint:c-1'])
    // THE OTHER MODULE IS UNTOUCHED — the property that makes S-24's move local (`C-5`).
    expect(releaseAll(table, 'beta', verbs).map((answer) => answer.handle), 'the second module still holds its own').toEqual(['h-2'])
  })

  it('M-23(ii) · THE THROW IS A VALUE — a non-removal answers `refused` with the authority\'s sentence and the other rows still release', () => {
    const table = createInverseTable()
    holdInverse(table, 'alpha', { handle: 'h-throws', kind: 'listener', subject: 'tabs' })
    holdInverse(table, 'alpha', { handle: 'c-ok', kind: 'constraint', subject: 'panes/pane-a' })
    const { verbs } = verbsRecording({ throwListener: 'h-throws' })
    let threw: unknown = null
    let answers: readonly ReleaseAnswer[] = []
    try {
      answers = releaseAll(table, 'alpha', verbs)
    } catch (error) {
      threw = error
    }
    expect(threw, 'the release itself never throws — a deactivation that runs twice must not red the boot (`D-74`)').toBeNull()
    expect(answers[0], 'the refused row carries the authority\'s own sentence, as a value').toMatchObject({ handle: 'h-throws', status: 'refused' })
    expect(answers[0]?.reason, 'and the reason is the throw\'s message, not a re-worded one').toContain('is not a real removal')
    expect(answers[1], 'and the row AFTER it still released — one refusal stops no other (`C-3`\'s containment, one table over)').toMatchObject({ handle: 'c-ok', status: 'released' })
  })

  it('M-23(iii) · A DOUBLE RELEASE CHANGES NOTHING — the second call answers no rows and calls no verb', () => {
    const table = createInverseTable()
    holdInverse(table, 'alpha', { handle: 'h-1', kind: 'listener', subject: 'tabs' })
    const { verbs, calls } = verbsRecording()
    expect(releaseAll(table, 'alpha', verbs)).toHaveLength(1)
    calls.length = 0
    expect(releaseAll(table, 'alpha', verbs), 'the table holds nothing for it now — the rows were removed WHILE released').toEqual([])
    expect(calls, 'and no verb was called a second time').toEqual([])
    // AND AN ALREADY-REFUSED ROW IS THE SAME CLASS: it was taken out when it was released, so its throw is not re-run.
    const refusing = createInverseTable()
    holdInverse(refusing, 'beta', { handle: 'h-throws', kind: 'listener', subject: 'tabs' })
    const failing = verbsRecording({ throwListener: 'h-throws' })
    releaseAll(refusing, 'beta', failing.verbs)
    failing.calls.length = 0
    expect(releaseAll(refusing, 'beta', failing.verbs), 'a partial teardown leaves no row to re-run').toEqual([])
    expect(failing.calls).toEqual([])
  })

  it('M-23(iv) · THE TABLE RECORDS WHAT THE HOLDER OWNS — a crossing subscription is held only where the module owns the address', () => {
    const table = createInverseTable()
    // The rule is `C-3`'s and it is the CALLER's to apply: this row states the table's half, which is that a row is a row.
    // A subscriber at a foundation root has no handle, so nothing is held and nothing is released — the `subject` says why.
    holdInverse(table, 'alpha', { handle: 'own:panes/pane-a', kind: 'constraint', subject: 'panes/pane-a' })
    const { verbs, calls } = verbsRecording()
    const answers = releaseAll(table, 'alpha', verbs)
    expect(answers.map((answer) => answer.subject), 'only the owned pair is in the table').toEqual(['panes/pane-a'])
    expect(calls, 'and the crossing subscriber — which registered no handle — is not released here').toEqual(['constraint:own:panes/pane-a'])
  })
})
