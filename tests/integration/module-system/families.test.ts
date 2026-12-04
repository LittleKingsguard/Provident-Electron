// tests/integration/module-system/families.test.ts — **THE DECLARED FAMILY DOOR** (`C-19`, `D-405`): a module names a durable
// record family, and the host mints it with ONE repair of its own. UNMARKED and GATING (`D-40`).
//
// WHAT IS DRIVEN: the REAL `familyConstraintOf`/`familyDeclarationsOf`/`familyPairOf`, the REAL `admitFamilies`, the REAL
// executor `install` gate, and a REAL `provident-storeroom` instance (the `C-16` surface main's profile store is; the realm
// arm is the same fifteen members — `M-29`). No mock of the store, no live boot, no Electron.
//
// THE DOWNSTREAM'S ASK (`D-3`): *"a module still cannot express display, documents, links or templates as a record family."*
// These rows are that sentence's mechanics: the declaration is the allow-list, the repair is the HOST's (a module cannot
// ship a body — `AN-36`), and the family outlives the activation that declared it.
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterAll, describe, expect, it } from 'vitest'
import { storeCreate } from 'provident-storeroom'

import { admitFamilies } from '../../../src/main/modules/admission.js'
import { createModuleExecutor } from '../../../src/main/modules/index.js'
import { createProfileStore } from '../../../src/main/storeroom.js'
import { appVersion, type ModuleHost } from '../../../src/shared/module-contract.js'
import { FAMILY_TIER_MEM, familyConstraintOf, familyDeclarationsOf, familyPairOf } from '../../../src/shared/family-door.js'
import { createRealmDataAnswerer } from '../../../src/renderer/realm-data.js'
import type { LoadedModule } from '../../../src/main/modules/loader.js'

const scratch: string[] = []
afterAll(() => {
  for (const dir of scratch) rmSync(dir, { recursive: true, force: true })
})

const fresh = () => storeCreate({ journalLength: 400, listeners: [], constraints: [] })
/** The same in-memory store, re-named for the row that needs a SECOND instance beside the durable fixture. */
const freshen = () => fresh()
const capabilitiesOf = (families: unknown): LoadedModule['manifest']['capabilities'] => ({ families } as never)
const moduleOf = (name: string, families: unknown): LoadedModule => ({
  manifest: { name, version: '1.0.0', capabilities: capabilitiesOf(families), entry: 'function (ctx) { void ctx }' },
  origin: 'source',
  text: 'function (ctx) { void ctx }',
})

describe('module-system · the declared family door (`C-19`, `D-405`)', () => {
  it('FM-1 · A DECLARED FAMILY IS MINTED BY THE HOST — the constraint writes the DECLARED record at the root, in a real store', () => {
    const store = fresh()
    const family = { root: 'documents', record: { order: [], items: {} } }
    const pair = familyPairOf('docs-module', 'documents')
    expect(pair, 'the pair names the root and an id that carries the module').toEqual({ address: ['documents'], id: 'family-docs-module-documents' })
    store.addConstraint(pair, familyConstraintOf(family) as never)
    expect(store.read(['documents']), 'the repair minted the record the declaration states — the same read the app makes').toEqual({ order: [], items: {} })
    // **THE MODULE OWNS WHAT IT WRITES UNDER THE ROOT** and nothing rewrites it.
    store.write(['documents', 'items', 'one'], 'mem', { title: 'One' })
    expect(store.read(['documents', 'items', 'one']), 'a member the module writes stands where it wrote it').toEqual({ title: 'One' })
    expect(store.read(['documents']), 'and the family is not replaced by the leaf write').toEqual({ order: [], items: { one: { title: 'One' } } })
  })

  it('FM-2 · AN ABSENT RECORD MINTS `{}` — a family is a record, and the empty one is the declared absence', () => {
    const store = fresh()
    store.addConstraint(familyPairOf('docs-module', 'links'), familyConstraintOf({ root: 'links' }) as never)
    expect(store.read(['links']), 'no `record` member is the empty record, never an absent family').toEqual({})
    // AND A SECOND REGISTRATION INSTANT IS NOT A SECOND WRITE: the record the module already has is never replaced.
    store.write(['links', 'home'], 'mem', 'https://example.test')
    store.addConstraint(familyPairOf('docs-module', 'links'), familyConstraintOf({ root: 'links' }) as never)
    expect(store.read(['links']), 'a re-registered constraint finds the family standing and mints nothing').toEqual({ home: 'https://example.test' })
  })

  it('FM-3 · A LEAF WRITE IS NEVER JUDGED AS ABSENCE — the body answers `true` beneath the root, so a family is never replaced', () => {
    const family = { root: 'links', record: { home: 'about:blank' } }
    const constraint = familyConstraintOf(family)
    // THE ROOT'S THREE POSITIONS: a value that is not a plain object is absence and carries a repair.
    const atRoot = constraint({ address: ['links'], tier: 'mem', value: undefined }) as { repair?: unknown } | true
    expect(atRoot === true ? 'no repair' : typeof atRoot.repair, 'an absent root mints').toBe('function')
    const standing = constraint({ address: ['links'], tier: 'mem', value: { home: 'x' } })
    expect(standing, 'a record that stands is left alone').toBe(true)
    // A LEAF WRITE HANDS THE BODY A SCALAR (`D-138` H13): it must never be read as the family's absence.
    expect(constraint({ address: ['links', 'home'], tier: 'mem', value: 'https://example.test' }), 'a member write is the module\'s own shape and is not repaired').toBe(true)
  })

  it('FM-4 · THE DERIVATION IS THE LOADED SET\'S, AND IT SKIPS WHAT ADMISSION WOULD REFUSE — total, never a throw', () => {
    const shape = {
      modules: [
        { name: 'docs-module', capabilities: capabilitiesOf([{ root: 'documents', record: { order: [] } }]) },
        { name: 'other-module', capabilities: capabilitiesOf([{ root: 'links' }]) },
        { name: 'third-module', capabilities: capabilitiesOf([{ root: 'panes' }]) },
      ],
      loaded: ['docs-module', 'other-module', 'third-module'],
    }
    expect(familyDeclarationsOf(shape), 'the declared roots, in row order, and the foundation root skipped').toEqual([
      { module: 'docs-module', family: { root: 'documents', record: { order: [] } } },
      { module: 'other-module', family: { root: 'links' } },
    ])
    expect(familyDeclarationsOf({ modules: shape.modules, loaded: ['other-module'] }), 'an unloaded row answers nothing (`AN-33`)').toEqual([
      { module: 'other-module', family: { root: 'links' } },
    ])
    expect(familyDeclarationsOf({}), 'an absent shape is the empty list').toEqual([])
    expect(familyDeclarationsOf({ modules: [{ name: 'm', capabilities: capabilitiesOf([{ root: 'Bad.Root' }]) }], loaded: ['m'] }), 'a bad root is skipped by the same reader admission refuses it with').toEqual([])
  })

  it('FM-5 · ADMISSION REFUSES FIVE FAULTS BY NAME, AND A SOUND DECLARATION IS ADMITTED', () => {
    const reason = (families: unknown): string => {
      const answer = admitFamilies(moduleOf('fam-adm', families))
      return answer.ok ? '(admitted)' : `${answer.reason}:${answer.subject}`
    }
    expect(reason([{ root: 'documents' }]), 'a name and a record-shaped default are admitted').toBe('(admitted)')
    expect(reason([{}]), 'a root is required').toBe('family-malformed:(no root)')
    expect(reason([{ root: 'Bad.Root' }]), 'the root is the module\'s own namespace: lowercase, no dot').toBe('family-malformed:Bad.Root')
    expect(reason([{ root: 'panes' }]), 'a foundation family has an owner and is refused').toBe('family-malformed:panes:foundation')
    expect(reason([{ root: 'documents' }, { root: 'documents' }]), 'a duplicate root is ONE refusal naming it').toBe('family-malformed:documents:duplicate')
    expect(reason([{ root: 'documents', record: ['not', 'a', 'record'] }]), 'the initial value is a RECORD (an array is a value, not a family)').toBe('family-malformed:documents:record')
    expect(reason([{ root: 'documents', record: 'text' }]), 'and so is a scalar').toBe('family-malformed:documents:record')
  })

  it('FM-6 · ONE AUTHOR PER ROOT — a second module naming a standing family root is refused by the install gate', () => {
    const dir = mkdtempSync(join(tmpdir(), 'provident-families-'))
    scratch.push(dir)
    const store = createProfileStore({ filePath: join(dir, 'provident-profile.json') })
    const host: ModuleHost = { store, appVersion, sendRegistration: () => undefined, log: () => undefined }
    const executor = createModuleExecutor(host)
    const source = (name: string): string => JSON.stringify({
      name,
      version: '1.0.0',
      entry: 'function (ctx) { void ctx }',
      capabilities: { families: [{ root: 'documents', record: { order: [] } }] },
    })
    const first = executor.install({ kind: 'source', source: source('fam-first') })
    expect(first[0]?.status, 'the first claimant installs').toBe('installed')
    const second = executor.install({ kind: 'source', source: source('fam-second') })
    expect(second[0]?.status, 'the second claimant is REFUSED, not activated').toBe('rejected')
    expect(String(second[0]?.reason ?? ''), 'and the refusal names the root and the fact').toContain('family-malformed: documents:taken')
    expect(executor.activations().map((activation) => activation.name), 'and only the first stands').toEqual(['fam-first'])
  })

  it('FM-7 · THE INVERSE REMOVES THE CONSTRAINT AND KEEPS THE BYTES — a deactivated module writes nothing more, and nothing is deleted', () => {
    const store = fresh()
    const pair = familyPairOf('docs-module', 'documents')
    store.addConstraint(pair, familyConstraintOf({ root: 'documents', record: { order: [] } }) as never)
    store.write(['documents', 'order'], 'mem', ['one'])
    store.removeConstraint(pair)
    expect(store.read(['documents']), 'the family stands after the constraint is gone: durability is the capability').toEqual({ order: ['one'] })
    // THE CONSTRAINT IS WHAT MINTS, SO WITH IT REMOVED A COLD ROOT NO LONGER COMES BACK — and the module's bytes are the
    // module's to delete, not the inverse's.
    store.delete(['documents'], 'mem')
    // **A DELETED ADDRESS HOLDS NO KEYS, AND THE STORE SAYS SO** (`read` refuses one rather than answering `undefined`):
    // with the pair gone nothing re-mints it, which is the inverse's whole reading.
    expect(() => store.read(['documents']), 'and a deleted family is not re-minted by a constraint that no longer stands').toThrow(/does not exist in 'address'/)
  })
  it('FM-8 · THE DECLARATION CHOOSES DURABILITY — the constraint writes at the tier the host chose, `file` for a durable family and `mem` by default (`D-423`)', () => {
    // **THE TIER IS THE CONSTRAINT'S, AND THIS ROW READS IT OFF THE WRITE THE REPAIR MAKES** — the store's own register semantics
    // differ by arm (a `file` child is lawful only where the register is `file`), so the row measures the DOOR'S choice, not the
    // arm's; the durable arm's placement is the host's (`renderer.ts`), and its skip is named there.
    const tierOf = (family: { readonly root: string; readonly record?: Readonly<Record<string, unknown>>; readonly durable?: boolean }, tier: string): { readonly address: readonly string[]; readonly tier: string } => {
      let seen: { readonly address: readonly string[]; readonly tier: string } | null = null
      const repair = (familyConstraintOf(family, tier) as (context: unknown) => unknown)({ address: [family.root], tier: null, value: undefined }) as { repair?: (context: unknown) => unknown }
      expect(typeof repair.repair, 'an absent root carries a repair').toBe('function')
      repair.repair?.({ write: (address: readonly string[], written: string) => { seen = { address, tier: written }; return { ok: true, op: null } } })
      if (seen === null) throw new Error('the repair wrote nothing')
      return seen
    }
    expect(tierOf({ root: 'documents', durable: true }, 'file'), 'a durable family writes at `file`').toEqual({ address: ['documents'], tier: 'file' })
    expect(tierOf({ root: 'links' }, 'mem'), 'and a silent declaration writes at `mem`').toEqual({ address: ['links'], tier: 'mem' })
    expect(tierOf({ root: 'links' }, 'mem').tier, 'the default the door exports is `mem`').toBe(FAMILY_TIER_MEM)
    // **A NON-BOOLEAN `durable` IS REFUSED BY NAME** at admission, never read as a truthy spelling.
    const answer = admitFamilies(moduleOf('durable-adm', [{ root: 'documents', durable: 'yes' }]))
    expect(answer.ok ? '(admitted)' : `${answer.reason}:${answer.subject}`).toBe('family-malformed:documents:durable')
  })

  it('FM-9 · THE AGENT MAY READ A MODULE FAMILY AND MAY NOT WRITE IT — the refusal is the RULING (`D-422`)', () => {
    const store = freshen()
    store.write(['documents'], 'mem', { order: [], items: {} })
    const answerer = createRealmDataAnswerer(store as never) as unknown as (request: {
      id: number
      verb: 'read' | 'write' | 'delete'
      args: unknown
      declaredRoots: readonly never[]
    }) => { readonly answer: { readonly status: string; readonly reason?: string } }
    const read = answerer({ id: 1, verb: 'read', args: { path: ['documents'] }, declaredRoots: [] })
    expect(read.answer.status, 'a read crosses no family ownership: the family is visible').toBe('read')
    for (const verb of ['write', 'delete'] as const) {
      const args = verb === 'delete' ? { path: ['documents', 'x'], tier: 'mem' } : { path: ['documents', 'x'], value: 1, tier: 'mem' }
      const refused = answerer({ id: 2, verb, args, declaredRoots: [] })
      expect(refused.answer, `${verb}: the agent does not compose a module's data (the ruling is REFUSE)`).toMatchObject({ status: 'refused', reason: 'read-only' })
    }
  })

})
