// tests/integration/module-system/seed.test.ts — `M-26-SEED`, the row `S-26`'s shape (a) files: the census seed
// (`docs/L3/menus-module/design.md` §2, `D-326`). UNMARKED and GATING (`D-40`).
//
// WHY INTEGRATION (`D-324`): the seeder is a pure function over an injected store, and the artifact reader is a directory
// walk. No boot, no process.
//
// **WHAT IT MEASURES.** A name the store lacks is written ONCE with its manifest's version; a name it holds is skipped and
// its row is UNTOUCHED (a disabled or updated module is never re-seeded over); seeding twice changes nothing; a malformed
// artifact is NAMED and the others still seed; and a missing artifact directory is an empty set, because a tree built
// before any module exists is lawful.
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, describe, expect, it } from 'vitest'

import { readModuleArtifacts, seedModuleCensus, type SeedStore } from '../../../src/main/modules/seed.js'

const dirs: string[] = []
const scratch = (): string => {
  const dir = mkdtempSync(join(tmpdir(), 'provident-seed-'))
  dirs.push(dir)
  return dir
}
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true })
})

/** A store whose `put` records and REPLACES — the two verbs the seeder narrows to, and nothing wider. A held row carries
 *  the version (and the operator's `disabled`) the seeder judges; `put` is an UPSERT, as the real registry's is. */
const storeWith = (
  held: readonly { readonly name: string; readonly version?: string; readonly disabled?: boolean }[] = [],
): SeedStore & { readonly written: Map<string, { version: string; source: string; capabilities?: Record<string, unknown> }> } => {
  const written = new Map<string, { version: string; source: string; capabilities?: Record<string, unknown> }>()
  const rows = new Map<string, { readonly version?: string; readonly disabled?: boolean }>(held.map((row) => [row.name, { ...(row.version === undefined ? {} : { version: row.version }), ...(row.disabled === undefined ? {} : { disabled: row.disabled }) }]))
  return {
    written,
    get: (name) => (rows.has(name) ? rows.get(name) : undefined),
    put: (record) => {
      written.set(record.name, { version: record.version, source: record.source, ...(record.capabilities === undefined ? {} : { capabilities: record.capabilities as Record<string, unknown> }) })
      rows.set(record.name, { version: record.version })
      return record
    },
  }
}

const artifact = (name: string, version = '1.0.0'): { name: string; source: string } => ({
  name,
  source: JSON.stringify({ name, version, capabilities: {} }),
})
/** A built artifact whose declared surface is not empty — the shape a real module's manifest carries. */
const artifactWith = (name: string, capabilities: Record<string, unknown>): { name: string; source: string } => ({
  name,
  source: JSON.stringify({ name, version: '1.0.0', capabilities }),
})

describe('module-system · the census seed (`S-26` shape (a), `D-326`)', () => {
  it('M-26-SEED(i) · AN ABSENT NAME IS SEEDED AND A SAME-VERSION ROW IS SKIPPED — and a CHANGED version REPLACES its row (`D-16`)', () => {
    const store = storeWith([{ name: 'held-module', version: '1.0.0' }, { name: 'changed-module', version: '1.0.0' }])
    const answer = seedModuleCensus(store, [
      artifact('new-module', '2.1.0'),
      artifact('held-module', '1.0.0'),
      artifact('changed-module', '1.1.0'),
    ])
    expect(answer.seeded, 'the absent name is written').toEqual(['new-module'])
    expect(answer.skipped, 'the same-version row is NAMED as skipped — never silently re-written').toEqual(['held-module'])
    expect(answer.updated, 'and the changed artifact REPLACES its row, named as updated (`D-16`)').toEqual(['changed-module'])
    expect(store.written.get('new-module'), 'the version comes from the manifest, not a default').toEqual({
      version: '2.1.0',
      source: expect.stringContaining('"new-module"') as unknown as string,
      capabilities: {},
    })
    expect(store.written.get('changed-module')?.version, 'the update carries the artifact\'s version').toBe('1.1.0')
    expect([...store.written.keys()], 'and the held module is not in the write set').toEqual(['new-module', 'changed-module'])
  })

  it('M-26-SEED(i-a) · THE SEED NEVER MOVES BACKWARD — an operator row NEWER than the artifact is skipped, not downgraded (`D-16`)', () => {
    const store = storeWith([{ name: 'operator-newer', version: '2.0.0' }])
    const answer = seedModuleCensus(store, [artifact('operator-newer', '1.0.0')])
    expect(answer.seeded, 'nothing is written').toEqual([])
    expect(answer.updated, 'and nothing is updated').toEqual([])
    expect(answer.skipped, 'the newer row is skipped by name').toEqual(['operator-newer'])
    expect(store.written.size, 'the store saw no write, so the operator\'s row stands').toBe(0)
  })

  it('M-26-SEED(i-b) · AN OPERATOR-DISABLED ROW IS NEVER RE-SEEDED OVER, WHATEVER ITS ARTIFACT SAYS (`D-16`)', () => {
    const store = storeWith([{ name: 'disabled-module', version: '1.0.0', disabled: true }])
    const answer = seedModuleCensus(store, [artifact('disabled-module', '9.9.9')])
    expect(answer.seeded, 'nothing is written for it').toEqual([])
    expect(answer.updated, 'and it is not updated either').toEqual([])
    expect(answer.skipped, 'it is skipped by name').toEqual(['disabled-module'])
    expect(store.written.size, 'the store saw no write').toBe(0)
  })

  it('M-26-SEED(ii) · SEEDING TWICE CHANGES NOTHING — the second pass is all skips', () => {
    const store = storeWith()
    const artifacts = [artifact('alpha'), artifact('beta')]
    expect(seedModuleCensus(store, artifacts).seeded).toEqual(['alpha', 'beta'])
    const again = seedModuleCensus(store, artifacts)
    expect(again.seeded, 'nothing is written a second time').toEqual([])
    expect(again.skipped, 'and both are named as skipped').toEqual(['alpha', 'beta'])
    expect(store.written.size, 'the write set is unchanged').toBe(2)
  })

  it('M-26-SEED(iii) · A MALFORMED ARTIFACT IS NAMED AND THE OTHERS STILL SEED — two reasons, both by name', () => {
    const store = storeWith()
    const answer = seedModuleCensus(store, [
      { name: 'unparsable', source: '{ not json' },
      { name: 'not-a-manifest', source: '["array"]' },
      artifact('good'),
    ])
    expect(answer.refused, 'each refusal names the artifact and its own reason').toEqual([
      { name: 'unparsable', reason: 'artifact-unparsable' },
      { name: 'not-a-manifest', reason: 'artifact-not-a-manifest' },
    ])
    expect(answer.seeded, 'and the sound artifact beside them still seeded').toEqual(['good'])
  })

  it('M-26-SEED(v) · THE DECLARED SURFACE RIDES THE ROW — a seeded row without it is a pane main and the renderer cannot read', () => {
    // **THE DEFECT THIS ARM WAS WRITTEN FOR, MEASURED AT `S-26`'S FIRST BOOT**: the seeder wrote `{name, version, source}`
    // and no `capabilities`, so the census row carried no pane declaration, main's registry composed nothing for it, and
    // `pane-menus`' record was never minted — the live leg's `AL-8` read a family of two. `S-8` says the row carries the
    // DECLARED SURFACE; this arm is that sentence at the seed.
    const store = storeWith()
    const panes = [{ paneId: 'pane-fixture', head: 'fixture-head', body: 'fixture-body' }]
    expect(seedModuleCensus(store, [artifactWith('menus', { panes })]).seeded).toEqual(['menus'])
    expect(store.written.get('menus')?.capabilities, 'the manifest\'s own `capabilities` object, whole, on the row').toEqual({ panes })
    // AND A MANIFEST WITH NO MEMBER WRITES NONE — absent stays absent, never an empty object invented here.
    const bare = storeWith()
    seedModuleCensus(bare, [artifact('bare')])
    expect(bare.written.get('bare'), '`capabilities: {}` is the artifact\'s own member; a missing one is `undefined`').toEqual({
      version: '1.0.0',
      source: expect.stringContaining('"bare"') as unknown as string,
      capabilities: {},
    })
  })

  it('M-26-SEED(iv) · THE ARTIFACT READER — a missing directory is lawful and empty; a present one reads `*.json` in order', () => {
    expect(readModuleArtifacts(join(scratch(), 'no-such-dir')), 'a tree built before any module exists seeds nothing').toEqual([])
    const notADir = join(scratch(), 'not-a-directory')
    writeFileSync(notADir, 'x')
    expect(readModuleArtifacts(notADir), 'a path that is a file is the same empty set, never a `readdirSync` throw').toEqual([])
    const dir = scratch()
    writeFileSync(join(dir, 'b.json'), artifact('b').source)
    writeFileSync(join(dir, 'a.json'), artifact('a').source)
    writeFileSync(join(dir, 'notes.txt'), 'not an artifact')
    mkdirSync(join(dir, 'sub.json'))
    expect(readModuleArtifacts(dir).map((entry) => entry.name), 'only `*.json` FILES, sorted, the base as the name').toEqual(['a', 'b'])
  })
})
