// tests/integration/central-data/ancestry.test.ts — **THE ANCESTRY IS A CONSTRAINT'S INVARIANT, NOT A WRITE'S ACT**
// (`D-346`; `docs/L2/central-data/behaviour.md` §2). UNMARKED and GATING (`D-40`, `AGENTS.md`).
/**
 * ============================================================================
 * WHAT THIS BATTERY EXISTS FOR, IN ONE SENTENCE.
 *
 * The store refuses a nested write whose parent does not stand (`AddressNotFound`), and this surface answers
 * `parent-absent` — that has been filed as a fact since `AN-25`. **`D-346` reads the fact as the RULE it is**: a write
 * never creates its parent, so the ancestry a tree needs is DECLARED and REPAIRED by constraints, and the refusal is
 * the signal that the ancestry is undeclared. This file drives the four arms of that rule over the app's REAL
 * declaration batches — the view record's three `*-must-stand` families — and over the real store and surface.
 *
 *   · ANC-1 — the pair MINTS the root at the construction's first ask; a nested write under it lands, and the write
 *     CREATES NOTHING: the root's members are exactly the pair's before and after.
 *   · ANC-2 — over a store carrying NO pair the same nested write refuses `parent-absent`, and nothing is created.
 *   · ANC-3 — the pair RE-STANDS a root a delete removed, inside that delete's own commit (`triggered` names it), and
 *     the nested write lands again.
 *   · ANC-4 — an UNDECLARED intermediate refuses, and the store's sentence names the keys that do stand: a signal to
 *     declare, never a case for auto-create.
 *
 * THE SURFACE'S OWN `delete` IS LEAF-ONLY (`ReadTargetIsBranch` answers the empty receipt, `docs/L3/central-data/
 * signatures.md` §3), so ANC-3 drives the STORE's delete — the act the repair answers — and then the surface's write
 * for the consequence. No other row reaches past the surface.
 * ============================================================================
 */
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, describe, expect, it } from 'vitest'

import { createDataSurface, type DataSurface } from '../../../src/main/data'
import { createProfileStore } from '../../../src/main/storeroom'
import { tabsConstraintDeclarations, tabsDeclaredRoots } from '../../../src/main/tabs-record'
import { viewConstraintDeclarations, viewDeclaredRoots } from '../../../src/main/view-record'

const PROFILE_FILE = 'provident-profile.json'
const dirs: string[] = []
afterEach(() => { for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true }) })

/** The construction's own act, with the thunks a boot has: the store is created FIRST (so the creation's first ask
 *  reads `null`), then the holder answers it — which is what `src/main/main.ts`'s `storeHolder` does. */
function surfaceWithFamilies(): DataSurface {
  const dir = mkdtempSync(join(tmpdir(), 'central-data-ancestry-'))
  dirs.push(dir)
  const holder: { current: ReturnType<typeof createProfileStore> | null } = { current: null }
  const store = createProfileStore({
    filePath: join(dir, PROFILE_FILE),
    constraints: [
      // **THE PANE IS A LOCAL DECLARED ID** (`D-398`: the foundation declares none): this row's subject is the ANCESTRY, so its
      // fixture declares the one pane its writes address.
      ...viewConstraintDeclarations(() => holder.current as never, () => ['pane-inspector']),
      ...tabsConstraintDeclarations(() => holder.current as never),
    ].map((entry) => ({ address: entry.address, id: entry.id, constraint: entry.constraint })) as never,
    listeners: [],
  })
  holder.current = store
  return createDataSurface({ profileDir: dir, store, declaredRoots: [...tabsDeclaredRoots(), ...viewDeclaredRoots()] })
}

/** A store carrying no pair: the rule's own control, built the same way and with nothing declared. */
function surfaceWithoutFamilies(): DataSurface {
  const dir = mkdtempSync(join(tmpdir(), 'central-data-ancestry-bare-'))
  dirs.push(dir)
  return createDataSurface({
    profileDir: dir,
    store: createProfileStore({ filePath: join(dir, PROFILE_FILE) }),
    declaredRoots: [...tabsDeclaredRoots(), ...viewDeclaredRoots()],
  })
}

describe('central-data · the ancestry is a constraint-repaired invariant (`D-346`)', () => {
  it('ANC-1 · THE PAIR MINTS THE ROOT AND THE NESTED WRITE CREATES NOTHING — the write finds an ancestry that already stands', () => {
    const s = surfaceWithFamilies()
    const before = s.read({ path: ['panes'] })
    expect(before.status, 'the construction’s first ask stood the root: no write ran yet').toBe('read')
    if (before.status !== 'read') throw new Error('unreachable')
    expect(before.kind, 'and it is the pair’s RECORD — a branch whose members are the declared panes').toBe('branch')
    expect(Object.keys(before.value as Record<string, unknown>), 'the declared pane record is the one member').toContain('pane-inspector')
    const written = s.write({ path: ['panes', 'pane-inspector', 'width'], value: 120 })
    expect(written.status, 'a nested write under a standing ancestry lands').toBe('committed')
    if (written.status !== 'committed') throw new Error('unreachable')
    expect(written.repaired, 'and no pair rewrote it: the pair passed, it did not create').toBe(false)
    expect(written.log.map((entry) => entry.id), 'the root’s pair is the one asked, and it named itself').toContain('panes-must-stand')
    const after = s.read({ path: ['panes'] })
    if (after.status !== 'read') throw new Error('unreachable')
    expect(Object.keys(after.value as Record<string, unknown>), 'THE WRITE CREATED NO MEMBER: the ancestry is exactly what the pair stood').toEqual(
      Object.keys(before.value as Record<string, unknown>),
    )
  })

  it('ANC-2 · WITH NO PAIR THE SAME WRITE REFUSES `parent-absent` AND NOTHING IS CREATED — the control that keeps the rule from being an accident', () => {
    const s = surfaceWithoutFamilies()
    expect(s.read({ path: ['panes'] }), 'nothing stood the root, so nothing stands').toEqual({ status: 'absent', path: ['panes'] })
    const refused = s.write({ path: ['panes', 'pane-inspector', 'width'], value: 120 })
    expect(refused.status, 'the parent does not stand').toBe('refused')
    if (refused.status !== 'refused') throw new Error('unreachable')
    expect(refused.reason, 'the surface’s own word').toBe('parent-absent')
    expect(s.read({ path: ['panes'] }), 'A WRITE NEVER CREATES ITS PARENT — the root is still absent after the refusal').toEqual({ status: 'absent', path: ['panes'] })
  })

  it('ANC-3 · THE PAIR RE-STANDS A DELETED ROOT INSIDE THE DELETE’S OWN COMMIT — and the nested write lands again', () => {
    const dir = mkdtempSync(join(tmpdir(), 'central-data-ancestry-delete-'))
    dirs.push(dir)
    const holder: { current: ReturnType<typeof createProfileStore> | null } = { current: null }
    const store = createProfileStore({
      filePath: join(dir, PROFILE_FILE),
      constraints: viewConstraintDeclarations(() => holder.current as never, () => ['pane-inspector']).map((entry) => ({
        address: entry.address,
        id: entry.id,
        constraint: entry.constraint,
      })) as never,
      listeners: [],
    })
    holder.current = store
    const s = createDataSurface({ profileDir: dir, store, declaredRoots: [...tabsDeclaredRoots(), ...viewDeclaredRoots()] })
    const root = (store.read(['panes'], 'file') as unknown as Record<string, unknown>)['_tier'] === undefined
    expect(root, 'the root stands before the delete').toBe(true)
    // THE STORE'S OWN DELETE, because the surface's is leaf-only (`signatures.md` §3's `ReadTargetIsBranch` arm).
    const record = store.delete(['panes'], 'file') as unknown as { triggered?: readonly { handle: string }[] }
    expect((record.triggered ?? []).map((entry) => entry.handle), 'the delete fired the root’s pair').toContain('panes-must-stand')
    expect(store.read(['panes'], 'file'), 'and the repair stood the record again INSIDE that commit').not.toBeNull()
    const written = s.write({ path: ['panes', 'pane-inspector', 'width'], value: 120 })
    expect(written.status, 'so the next nested write meets a standing ancestry and lands').toBe('committed')
  })

  it('ANC-4 · AN UNDECLARED INTERMEDIATE STILL REFUSES — the sentence names the keys that stand, so the signal is `declare`, never `auto-create`', () => {
    const s = surfaceWithFamilies()
    const refused = s.write({ path: ['panes', 'not-a-pane', 'width'], value: 90 })
    expect(refused.status).toBe('refused')
    if (refused.status !== 'refused') throw new Error('unreachable')
    expect(refused.reason).toBe('parent-absent')
    expect(refused.message, 'the store’s own sentence names the members that do stand').toContain('panes are')
    expect(s.read({ path: ['panes', 'not-a-pane'] }), 'and nothing was minted for it').toEqual({ status: 'absent', path: ['panes', 'not-a-pane'] })
  })
})
