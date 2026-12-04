// strata:marked-file rework — pins today's module machinery; the storeroom rework replaces it whole (D-30)
// tests/integration/central-data/surface.test.ts — THE L2 BATTERY for `central-data`, part 1:
// the five operations through `createDataSurface`.
//
// THE CONTRACT: docs/L2/central-data/interface.md §1-§3, §6 and the "integration battery's
// surface" table (rows 1-8, with row 2's declared repair); docs/L2/central-data/behaviour.md
// §1-§7. Each row is one goal → one expected answer, and each filesystem row owns a fresh
// directory under os.tmpdir().
//
// EVERY ANSWER IS READ THROUGH THE DECLARED UNION (`interface.md` §2). No row widens the answer
// with a local view and no row casts it: the status word narrows the arm, and the members a row
// names are the members that arm declares — `floor`/`through` on the `cursor-unknown` ledger
// alone (§3). A refusal where the row needs an arm is a named FAILURE, never a skip. The
// subject is the real `createDataSurface` over the real store: no mock, no stub, no `todo`.
//
// DISPOSITION UNDER THE READOUT (`D-134`, `D-30`, `D-143`) — SIX BARE-VALUE SITES IN THIS BATTERY, ALL SIX RE-GRAINED
// IN PLACE AND NONE RETIRED. The shape this unit adopts puts a node where every passing `read` answer used to carry a
// bare `value`, so each row's own `value` moves to the release's node and NOTHING ELSE does: `SF-1` this row's OCCUPIED
// empty register answers the store's own `{_tier}` node, its single token read through the three-token domain and never
// pinned to one of them (§2a); `SF-2`, `SF-3`, `SF-5` and `SF-6` a written literal answers the LEAF `{_tier:'file',
// value}` — `file` being §1's default for a `write` that omits `tier`; `SF-4` a written container answers the OBJECT
// node with its members INLINE, the nested array as `{_tier, value:[…]}` and each element a node of its own (§2a, and
// this file's row 2 repair). The status word, the `kind`, the `path`, every `list` and `journal` answer and every
// refusal ledger stand exactly as filed.
// **EACH OF THE SIX IS RED AT THIS HEAD FOR THE ABSENCE IT NAMES AND NEVER FOR AN AUTHORING ERROR** (L1 `E-6`): the
// read still answers a BARE value until L4 lands `interface.md` §9's H-2, so each site reds by EQUALITY on the missing
// node. **AND THE MARKER ABOVE STAYS** (`D-30`): the mark reports on notice, and this edit is not the maintenance
// `D-31` removes, because the answer it states is the release's own — the bare value is not a pin with a shelf life
// but the previous release's answer, which this tree can no longer give (D-134, `D-143`).
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { createDataSurface, type DataSurface } from '../../../src/main/data'
import { createProfileStore } from '../../../src/main/storeroom.js'
import { tabsDeclaredRoots } from '../../../src/main/tabs-record'
import { viewDeclaredRoots } from '../../../src/main/view-record'

const PROFILE_FILE = 'provident-profile.json'

let profileDir: string
let profilePath: string

beforeEach(() => {
  profileDir = mkdtempSync(join(tmpdir(), 'central-data-surface-'))
  profilePath = join(profileDir, PROFILE_FILE)
})

afterEach(() => {
  rmSync(profileDir, { recursive: true, force: true })
})

const coldList = { status: 'read', prefix: null, paths: [], count: 0 } as const

/** **THE BOOT'S CONSTRUCTION, STOOD BY THE BATTERY** (`src/main/main.ts:132`): one instance at the profile's one
 *  name, handed to the surface the way `:302` hands it. `DataSurfaceOptions.store` is REQUIRED, so no row can stand
 *  a surface without one — and a construction creates its `filePath`, so the reading of a fresh profile answers
 *  `occupied` over an empty register, never `absent` (D-80). */
function surfaceAt(dir: string = profileDir): DataSurface {
  return createDataSurface({ profileDir: dir, store: createProfileStore({ filePath: join(dir, PROFILE_FILE) }), declaredRoots: [...tabsDeclaredRoots(), ...viewDeclaredRoots()] })
}

describe('central-data · the five operations through createDataSurface', () => {
  it('a first-ever profile is read → list {paths:[],count:0}, read {absent}, read [] {kind:"branch",value:{_tier}}, journal {from:0,through:0,count:0}, and a BARE store’s one name holds no byte', () => {
    const s = surfaceAt()
    expect(s.list({})).toEqual(coldList)
    expect(s.list(undefined), 'interface §1 — an omitted `arguments` is the same call as `{}`').toEqual(coldList)
    expect(s.read({ path: ['never'] })).toEqual({ status: 'absent', path: ['never'] })
    // SF-1 — RE-GRAINED IN PLACE (§1, §2a): the OCCUPIED empty register is a BRANCH whose node is the STORE's own,
    // `{_tier}` ALONE — one token from the three, never a set and never the `{}` this module used to compose — and the
    // token is read through that domain here, never pinned to one of the three (§2a: the register node's own token is
    // measured). The row's claim is unmoved: absence is answered `absent` above, and this is the one address that
    // answers a BRANCH with no row under it.
    expect(s.read({ path: [] }), 'SF-1 — the occupied empty register answers the STORE’s own node: `_tier` alone, and that token is one of the three, never a set').toEqual({ status: 'read', kind: 'branch', path: [], value: { _tier: expect.stringMatching(/^(file|mem|temp)$/) } })
    const j = s.journal(undefined)
    if (j.status !== 'read') throw new Error(`the journal must answer a reading on a first-ever profile; it answered ${JSON.stringify(j)}`)
    expect({ from: j.from, through: j.through, floor: j.floor, entries: j.entries, count: j.count })
      .toEqual({ from: 0, through: 0, floor: 0, entries: [], count: 0 })
    // RE-DERIVED, D-80. The row asserted that NOTHING stood at `<profileDir>/provident-profile.json`, which was the
    // cold tier of a surface that constructed on demand. The product's composition constructs once at boot, so the
    // name stands. **AND THIS SURFACE'S INSTANCE IS A BARE STORE** (`storeAt` passes no constraint list), so nothing
    // can have LANDED in it: the file is at zero length, which is what an empty register looks like on disk and what
    // no read, list or journal can move — while the APP'S OWN boot, whose construction batches six tab-record
    // declarations, writes the landing record and leaves `160` bytes (measured 2026-11-03, `D-86`; driven at
    // `profile-file.test.ts`'s *THE APP'S OWN BOOT* row).
    expect(existsSync(profilePath), 'the construction is what brings the one name into being (D-80)').toBe(true)
    expect(readFileSync(profilePath, 'utf8'), 'and this bare instance holds no byte: an OPEN register that holds nothing, never an absent one').toBe('')
  })

  it('a literal is written → write {committed, cursor:1} then read {kind:"row", value}; a second write serves the new value at cursor 2 with list.count unchanged', () => {
    const s = surfaceAt()
    expect(s.write({ path: ['alpha'], value: 'x' })).toEqual({ status: 'committed', path: ['alpha'], cursor: 1, repaired: false, log: [{ kind: 'commit', id: null, opId: expect.any(String), message: expect.any(String), state: null }] })
    // SF-2 — RE-GRAINED IN PLACE (§2a; §1's `file` default): a literal is §2a's LEAF node `{_tier, value}`, its ONE tier
    // being the tier of the version the read selected — the write named no `tier`, so that is `file` — and the row's own
    // `kind:'row'` is compiled from that node being a leaf.
    expect(s.read({ path: ['alpha'] })).toEqual({ status: 'read', kind: 'row', path: ['alpha'], value: { _tier: 'file', value: 'x' } })
    expect(existsSync(profilePath), 'the one name stands').toBe(true)
    expect(s.list({}), 'a `row` is a literal standing at that exact address, so `list` names that one path').toEqual({ status: 'read', prefix: null, paths: [['alpha']], count: 1 })
    expect(s.write({ path: ['alpha'], value: 'y' })).toEqual({ status: 'committed', path: ['alpha'], cursor: 2, repaired: false, log: [{ kind: 'commit', id: null, opId: expect.any(String), message: expect.any(String), state: null }] })
    // SF-3 — RE-GRAINED IN PLACE (§2a): the SECOND write's version is the one this read selects, at its own `file` tier.
    expect(s.read({ path: ['alpha'] })).toEqual({ status: 'read', kind: 'row', path: ['alpha'], value: { _tier: 'file', value: 'y' } })
    expect(s.list({}), 'a second write at the same path adds no row').toEqual({ status: 'read', prefix: null, paths: [['alpha']], count: 1 })
  })

  it('a container is written on its own fresh directory → write committed, read {kind:"branch", value}, list.count 2 naming the two leaf rows beneath it', () => {
    // THIS ROW OWNS A FRESH DIRECTORY: `beforeEach` has just created it and nothing has been
    // written through it, so the container meets an EMPTY register — never a literal standing
    // at the same address. That collision arm is nobody's assertion in this battery
    // (`interface.md` §"the integration battery's surface", row 2's repair), and no row
    // re-introduces it.
    const s = surfaceAt()
    expect(readFileSync(profilePath, 'utf8'), 'the fresh directory’s store is open and holds no row before the write (D-80)').toBe('')
    expect(s.write({ path: ['alpha'], value: { nested: [1, true] } })).toEqual({ status: 'committed', path: ['alpha'], cursor: 1, repaired: false, log: [{ kind: 'commit', id: null, opId: expect.any(String), message: expect.any(String), state: null }] })
    // SF-4 — RE-GRAINED IN PLACE (§2a, and this file's row 2 repair): the container is an OBJECT node with its member
    // INLINE, that member is an object node, its member is a dense ARRAY node `{_tier, value:[…]}` in index order, and
    // each element is its own LEAF node. Every token is `file`: the write named no `tier` and no other version stands.
    expect(s.read({ path: ['alpha'] }), 'a container is a BRANCH whose node carries its members INLINE, each a node of its own').toEqual({ status: 'read', kind: 'branch', path: ['alpha'], value: { _tier: 'file', nested: { _tier: 'file', value: [{ _tier: 'file', value: 1 }, { _tier: 'file', value: true }] } } })
    expect(s.list({}), '`list` answers the paths that hold a ROW (ASM-L2-2): the two literals beneath the container, and never the branch itself').toEqual({
      status: 'read',
      prefix: null,
      paths: [['alpha', 'nested', 0], ['alpha', 'nested', 1]],
      count: 2,
    })
  })

  it('a write beneath a parent that does not stand → refused parent-absent and nothing lands; a write at [] → refused root-not-writable', () => {
    const s = surfaceAt()
    s.write({ path: ['alpha'], value: 'x' })
    const before = readFileSync(profilePath)
    const orphan = s.write({ path: ['absent-parent', 'child'], value: 1 })
    if (orphan.status !== 'refused') throw new Error(`a write beneath an absent parent must answer the ledger; it answered ${JSON.stringify(orphan)}`)
    expect({ status: orphan.status, reason: orphan.reason }).toEqual({ status: 'refused', reason: 'parent-absent' })
    expect(s.write({ path: [], value: { whole: 'profile' } }), 'no one-call write of the whole profile (D-12)').toMatchObject({ status: 'refused', reason: 'root-not-writable' })
    expect(s.read({ path: ['absent-parent', 'child'] })).toEqual({ status: 'absent', path: ['absent-parent', 'child'] })
    expect(readFileSync(profilePath).equals(before), 'a refusal leaves the profile\'s bytes exactly as they stood').toBe(true)
  })

  it('the process is re-entered → a second surface over the same profileDir serves the same read and the same list, and its own journal starts empty', () => {
    const first = surfaceAt()
    first.write({ path: ['alpha'], value: 'kept' })
    const second = surfaceAt()
    // SF-5 — RE-GRAINED IN PLACE (§2a): the re-entered surface serves the same row as the same LEAF node, its token the
    // tier the write landed at.
    expect(second.read({ path: ['alpha'] })).toEqual({ status: 'read', kind: 'row', path: ['alpha'], value: { _tier: 'file', value: 'kept' } })
    expect(second.list({})).toEqual({ status: 'read', prefix: null, paths: [['alpha']], count: 1 })
    const j = second.journal({})
    if (j.status !== 'read') throw new Error(`a fresh surface's journal must answer a reading; it answered ${JSON.stringify(j)}`)
    expect({ through: j.through, entries: j.entries, count: j.count },
      'D-12 — the change sequence is this process\'s own: a fresh surface\'s journal is empty even though the store booted from bytes').toEqual({ through: 0, entries: [], count: 0 })
  })

  it('a malformed write is driven → refused malformed-arguments naming the member, the previous row still served, its bytes unchanged', () => {
    const s = surfaceAt()
    s.write({ path: ['alpha'], value: 'x' })
    const before = readFileSync(profilePath)
    const missing = s.write({ path: ['alpha'] })
    if (missing.status !== 'refused') throw new Error(`a write carrying no \`value\` must answer the ledger; it answered ${JSON.stringify(missing)}`)
    expect({ status: missing.status, reason: missing.reason }).toEqual({ status: 'refused', reason: 'malformed-arguments' })
    expect(missing.message, 'the refused member is named in the message').toContain('value')
    const extra = s.write({ path: ['alpha'], value: 'y', extra: 1 })
    if (extra.status !== 'refused') throw new Error(`a write carrying an undeclared key must answer the ledger; it answered ${JSON.stringify(extra)}`)
    expect({ status: extra.status, reason: extra.reason }).toEqual({ status: 'refused', reason: 'malformed-arguments' })
    expect(extra.message, 'an own key outside the declared set is refused BY NAME, never ignored').toContain('extra')
    // SF-6 — RE-GRAINED IN PLACE (§2a): the row a refused write left standing is still served, now as its LEAF node.
    expect(s.read({ path: ['alpha'] })).toEqual({ status: 'read', kind: 'row', path: ['alpha'], value: { _tier: 'file', value: 'x' } })
    expect(readFileSync(profilePath).equals(before), 'a refused write moves no byte').toBe(true)
  })

  it('a volatile spelling is written, read and deleted → refused volatile-path each time, list unmoved, and no mem./temp./secure. spelling in the profile\'s bytes', () => {
    const s = surfaceAt()
    s.write({ path: ['alpha'], value: 'x' })
    const before = s.list({})
    for (const spelling of ['mem.cache', 'temp.scratch', 'secure.vault']) {
      for (const answer of [
        s.write({ path: [spelling], value: 1 }),
        s.read({ path: [spelling] }),
        s.delete({ path: [spelling] }),
      ]) {
        if (answer.status !== 'refused') throw new Error(`the spelling \`${spelling}\` must be refused as volatile; it answered ${JSON.stringify(answer)}`)
        expect({ status: answer.status, reason: answer.reason }, `the first segment \`${spelling}\` is refused as a volatile spelling`).toEqual({ status: 'refused', reason: 'volatile-path' })
      }
    }
    expect(s.list({}), 'a refused volatile attempt leaves list unmoved').toEqual(before)
    const text = readFileSync(profilePath, 'utf8')
    for (const spelling of ['mem.', 'temp.', 'secure.']) {
      expect(text.includes(spelling), `the profile's bytes carry no \`${spelling}\` spelling`).toBe(false)
    }
  })

  it('a delete is driven → removed:true with tiers naming "file" and cursor 2, then read {absent}; a delete of an absent address answers removed:false, tiers:[], cursor:null with no store refusal reaching the caller', () => {
    const s = surfaceAt()
    s.write({ path: ['alpha'], value: 'x' })
    expect(s.delete({ path: ['alpha'] })).toEqual({ status: 'committed', path: ['alpha'], removed: true, tiers: ['file'], cursor: 2, repaired: false, log: [{ kind: 'commit', id: null, opId: expect.any(String), message: expect.any(String), state: null }] })
    expect(s.read({ path: ['alpha'] })).toEqual({ status: 'absent', path: ['alpha'] })
    expect(s.list({}), 'the deleted row is gone from list').toEqual({ status: 'read', prefix: null, paths: [], count: 0 })
    // `behaviour.md` §6 — where NO row stands at the address, the answer is the empty receipt:
    // never the store's own `AddressNotFound` served as an answer, as a `store-refused` ledger
    // or as a throw (exception §7 files the package side upstream, D-5).
    expect(s.delete({ path: ['beta'] }), 'the answer says no row was removed rather than claiming one, and names no tier and mints no cursor').toEqual({ status: 'committed', path: ['beta'], removed: false, tiers: [], cursor: null, repaired: false, log: [] })
    expect(s.delete({ path: [] }), 'a one-call wipe of the whole profile has no reversal (D-12)').toMatchObject({ status: 'refused', reason: 'root-not-writable' })
  })

  it('the journal is driven from a cursor → the write then the delete in that order with their cursors, `from` echoes the cursor, and no answer carries a reversal', () => {
    const s = surfaceAt()
    s.write({ path: ['alpha'], value: 'x' })
    s.delete({ path: ['alpha'] })
    const all = s.journal({})
    if (all.status !== 'read') throw new Error(`the whole window must answer a reading; it answered ${JSON.stringify(all)}`)
    expect(all.entries).toEqual([
      { cursor: 1, kind: 'write', path: ['alpha'], changedTo: 'present' },
      { cursor: 2, kind: 'delete', path: ['alpha'], changedTo: 'absent' },
    ])
    expect(all.count).toBe(2)
    const afterOne = s.journal({ cursor: 1 })
    if (afterOne.status !== 'read') throw new Error(`the window from cursor 1 must answer a reading; it answered ${JSON.stringify(afterOne)}`)
    expect(afterOne.from, '`from` echoes the requested cursor').toBe(1)
    expect(afterOne.entries).toEqual([{ cursor: 2, kind: 'delete', path: ['alpha'], changedTo: 'absent' }])
    expect(afterOne.count).toBe(1)
    const blob = JSON.stringify([all, afterOne])
    expect(/undo|replay|revert|inverse|restore/i.test(blob), 'D-12 — no answer carries a SECOND reversal').toBe(false)
    for (const member of ['undo', 'replay', 'revert', 'inverse']) {
      expect((s as unknown as Record<string, unknown>)[member], `D-12 — no second reversal entry point stands on this surface: ${member}`).toBeUndefined()
    }
    // **THE ONE DECLARED UNDO IS THE EXCEPTION** (`D-427`): the surface carries `rollback`, and the row above still refuses
    // every OTHER reversal spelling.
    expect(typeof (s as unknown as Record<string, unknown>).rollback, 'the one declared undo stands').toBe('function')
  })

  it('a stale cursor is driven → refused cursor-unknown, with the window\'s own floor and through read through the DECLARED ledger members', () => {
    const s = surfaceAt()
    s.write({ path: ['alpha'], value: 'x' })
    // THE DECLARED READING OF THE STALE CURSOR (`interface.md` §2/§3): the answer's own status
    // word narrows it to the `DataLedger` arm, and `floor`/`through` are that arm's declared
    // optional members — no widened local view, no cast, and no member the union does not carry.
    const stale = s.journal({ cursor: 99 })
    if (stale.status !== 'refused') throw new Error(`a cursor beyond the retained window must answer the ledger; it answered ${JSON.stringify(stale)}`)
    expect(stale.reason).toBe('cursor-unknown')
    expect(typeof stale.message, 'message is always present on every arm').toBe('string')
    expect({ floor: stale.floor, through: stale.through }, 'the refusal carries the window bounds so a caller re-anchors').toEqual({ floor: 0, through: 1 })
    const wrongType = s.journal({ cursor: 'x' })
    if (wrongType.status !== 'refused') throw new Error(`a cursor of the wrong type must answer the ledger; it answered ${JSON.stringify(wrongType)}`)
    expect({ status: wrongType.status, reason: wrongType.reason }, 'a cursor of the wrong type is a value, never a throw').toEqual({ status: 'refused', reason: 'malformed-arguments' })
    expect({ floor: wrongType.floor, through: wrongType.through }, '§3 — the window bounds ride the `cursor-unknown` arm ALONE').toEqual({ floor: undefined, through: undefined })
  })
})
