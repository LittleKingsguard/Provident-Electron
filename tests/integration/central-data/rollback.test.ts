// tests/integration/central-data/rollback.test.ts — **THE DECLARED UNDO** (`D-427`): the profile register's change window is
// the public handle, and the store's own `rollback` reverses one committed act. UNMARKED and GATING (`D-40`; authored
// after the D-30 sweep).
//
// WHAT IS DRIVEN: the REAL `createDataSurface` over a REAL `createProfileStore` and a REAL temporary profile directory —
// the same harness the unit battery uses, and no live boot, no Electron and no network.
import { describe, expect, it } from 'vitest'

import { createDataSurface, type DataSurface } from '../../../src/main/data'
import type { Refusal } from '../../../src/shared/module-contract.js'
import { bootProfileStore, declaredRoots, makeProfileDir, removeProfileDir } from '../../unit/central-data/support/temp-profile'

const created: string[] = []
function surfaceAt(options: { readonly journalLength?: number } = {}): DataSurface {
  const profileDir = makeProfileDir()
  created.push(profileDir)
  return createDataSurface({
    profileDir,
    store: bootProfileStore(profileDir),
    declaredRoots: declaredRoots(),
    ...(options.journalLength === undefined ? {} : { journalLength: options.journalLength }),
  })
}

const refusalOf = (answer: unknown): Refusal & { readonly floor?: number; readonly through?: number } => {
  const held = answer as Refusal & { readonly floor?: number; readonly through?: number }
  if (held.status !== 'refused') throw new Error(`expected a refusal, got ${JSON.stringify(answer)}`)
  return held
}

describe('central-data · the declared undo (`D-427`)', () => {
  it('RB-1 · A WRITE UNDOES BY ITS CURSOR — the subtree stands where it stood before the act, and the window records the undo', () => {
    const surface = surfaceAt()
    expect(surface.write({ path: ['alpha'], value: 'first' })).toMatchObject({ status: 'committed', cursor: 1 })
    const rolled = surface.rollback({ cursor: 1 })
    expect(rolled, 'the undo answers the store\'s own record').toMatchObject({
      status: 'rolled-back',
      cursor: 1,
      path: ['alpha'],
      cursorAfter: 2,
    })
    if (rolled.status !== 'rolled-back') throw new Error('unreachable')
    expect(rolled.opId, 'the op is the store\'s, echoed from the record').toEqual(expect.any(String))
    expect(rolled.undoneOps, 'and the reversal names every op it undid').toContain(rolled.opId)
    expect(surface.read({ path: ['alpha'] }), 'the row is gone: it stood nowhere before the write').toMatchObject({ status: 'absent' })
    // **THE UNDO IS ITSELF A CHANGE** (`D-427`): the window carries the write and its reversal, in order.
    expect(surface.journal({}), 'the window records both acts').toMatchObject({
      status: 'read',
      count: 2,
      entries: [
        { cursor: 1, kind: 'write', path: ['alpha'], changedTo: 'present' },
        { cursor: 2, kind: 'rollback', path: ['alpha'], changedTo: 'restored' },
      ],
    })
  })

  it('RB-2 · THE SECOND WRITE REPLACES, AND ITS UNDO RESTORES THE FIRST — the subtree is restored, not merely emptied', () => {
    const surface = surfaceAt()
    surface.write({ path: ['alpha'], value: 'first' })
    expect(surface.write({ path: ['alpha'], value: 'second' })).toMatchObject({ status: 'committed', cursor: 2 })
    expect(surface.rollback({ cursor: 2 })).toMatchObject({ status: 'rolled-back', cursor: 2 })
    expect(surface.read({ path: ['alpha'] }), 'the value the first write left stands again').toMatchObject({
      status: 'read', kind: 'row', path: ['alpha'], value: { _tier: 'file', value: 'first' },
    })
  })

  it('RB-3 · A DELETE UNDOES TOO — the removed versions come back at the tiers they stood at', () => {
    const surface = surfaceAt()
    surface.write({ path: ['alpha'], value: 'kept' })
    const removed = surface.delete({ path: ['alpha'] })
    expect(removed).toMatchObject({ status: 'committed', removed: true, tiers: ['file'] })
    if (removed.status !== 'committed' || removed.cursor === null) throw new Error('unreachable')
    expect(surface.rollback({ cursor: removed.cursor })).toMatchObject({ status: 'rolled-back', path: ['alpha'] })
    expect(surface.read({ path: ['alpha'] }), 'the delete\'s own journal record restores what it removed').toMatchObject({
      status: 'read', kind: 'row', path: ['alpha'], value: { _tier: 'file', value: 'kept' },
    })
  })

  it('RB-4 · THE CURSOR IS THE ONLY PUBLIC HANDLE — an unknown one is `cursor-unknown` WITH the window bounds, and a bad one never reaches the store', () => {
    const surface = surfaceAt()
    surface.write({ path: ['alpha'], value: 'x' })
    const unknown = refusalOf(surface.rollback({ cursor: 99 }))
    expect(unknown, 'a cursor this process never minted is refused by name').toMatchObject({ status: 'refused', reason: 'cursor-unknown', floor: 0, through: 1 })
    // **A CURSOR BELOW THE RETAINED FLOOR IS THE SAME ANSWER** (`D-12`'s re-anchor rule, one act over): the window keeps one
    // entry, so the first write falls out when the second lands and its op id is gone with it.
    const small = surfaceAt({ journalLength: 1 })
    small.write({ path: ['alpha'], value: 'one' })
    small.write({ path: ['alpha'], value: 'two' })
    expect(refusalOf(small.rollback({ cursor: 1 })), 'the dropped cursor is below the floor').toMatchObject({
      status: 'refused', reason: 'cursor-unknown', floor: 1, through: 2,
    })
    expect(refusalOf(small.rollback({})), 'and the member is REQUIRED').toMatchObject({ status: 'refused', reason: 'malformed-arguments' })
    for (const cursor of [-1, 1.5, '2'] as const) {
      expect(refusalOf(surface.rollback({ cursor })), `a cursor outside the domain (${String(cursor)}) never reaches the store`).toMatchObject({
        status: 'refused', reason: 'malformed-arguments',
      })
    }
    expect(surface.read({ path: ['alpha'] }), 'and none of the refusals moved a byte').toMatchObject({ status: 'read', kind: 'row' })
  })
})

// **THE TEMP PROFILES ARE THE ROWS' OWN**: removed after the file, as the unit battery's harness does.
describe('central-data · the declared undo: cleanup', () => {
  it('removes the profiles the rows stood', () => {
    for (const profileDir of created.splice(0)) removeProfileDir(profileDir)
    expect(created).toEqual([])
  })
})
