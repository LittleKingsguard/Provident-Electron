// strata:marked-file rework — pins today's module machinery; the storeroom rework replaces it whole (D-30)
// tests/integration/central-data/profile-file.test.ts — THE L2 BATTERY for `central-data`, part 3:
// persistence and the profile's bytes.
//
// THE CONTRACT: row 11 of the interface's battery table plus the written-name and restart clauses
// of docs/L2/central-data/persistence.md §1/§5/§6 and behaviour.md §3/§9 — including §9's TWO
// unreachability arms, which this file drives as two separate rows: a name that CANNOT be
// occupied refuses on all five tools, and a name that is ABSENT stays the cold tier.
//
// BOTH ARMS WERE RE-DERIVED BY D-80, AND NEITHER CLAIM WAS DROPPED. `DataSurfaceOptions.store` is
// REQUIRED and the surface's fallback construction is deleted, so a surface cannot be stood without an
// instance and the "where the construction refuses" half of arm two is gone with the construction: a
// `createProfileStore` over an absent parent or over a directory standing at its `filePath` THROWS
// (measured 2026-11-02), which is the boot's refusal and not a surface answer. Arm two therefore
// measures the state the product has — the profile's name REMOVED under the live store, which the
// reading answers `absent` and which the supplied instance re-creates on its next save — and arm one
// measures the reading on a name that cannot be occupied, with the store supplied from the boot so that
// the refusal is provably the READING's and not a store's.
//
// DISPOSITION UNDER THE READOUT (`D-134`, `D-30`, `D-143`) — TWO SITES RE-GRAINED IN PLACE, NEITHER RETIRED, AND A THIRD
// THAT WENT WITH ITS SITE. `PF-1` moves to the LEAF node `{_tier:'file', value:'x'}` that a passing read now answers,
// after a seeded `{}` image. **`PF-2` RETIRES WITH ITS SITE AND NOT WITH ITS CLAIM**: it was that same leaf after a
// foreign image the boot replaced by declaration, and `provident-storeroom` `1.11.0` made the arm unreachable — over a
// present, non-empty, unreadable image the CONSTRUCTION now refuses at rank `22` `FileImageRefused`, so no recovering
// write runs and no read follows one (the foreign-image row states the package change in its own words). `PF-3` is the
// one site here whose CLAIM moves and not only its grain: the profile's name is REMOVED under the live store, so the
// empty address answers `absent` at `[]` — the arm §2a declares, no store having answered and this module spelling no
// tier of its own to mint a node with. Every other row of this file — the one written name, the app's own boot image,
// the two unreachability arms, and the delete across a fresh surface — is UNTOUCHED: their subject is the profile's
// BYTES or an absence, and neither carries a node.
// **EACH RE-GRAINED SITE IS RED AT THIS HEAD FOR THE ABSENCE IT NAMES** until L4 lands `interface.md` §9's H-2, and the
// marker above stays, for the reason `surface.test.ts`'s header block states (D-30, D-31, D-134, `D-143`).
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { createDataSurface, type DataSurface } from '../../../src/main/data'
import { createProfileStore } from '../../../src/main/storeroom.js'
import { tabsConstraintDeclarations } from '../../../src/main/tabs-record/index'
import { viewConstraintDeclarations, viewDeclaredRoots } from '../../../src/main/view-record/index'
import { tabsDeclaredRoots } from '../../../src/main/tabs-record'

const PROFILE_FILE = 'provident-profile.json'

let profileDir: string
let profilePath: string

beforeEach(() => {
  profileDir = mkdtempSync(join(tmpdir(), 'central-data-profile-'))
  profilePath = join(profileDir, PROFILE_FILE)
})

afterEach(() => {
  rmSync(profileDir, { recursive: true, force: true })
})

const widened = (answer: unknown): Record<string, unknown> => answer as Record<string, unknown>
const coldList = { status: 'read', prefix: null, paths: [], count: 0 }

/** THE SURFACE'S OWN INSTANCE: one store at the profile's one name, handed to the surface the way `:302` hands it
 *  (D-80). `dir` names the store's file; `reading` is the directory the READING is pointed at, which is the same one
 *  except in the row that measures the two apart.
 *
 *  **AND IT IS A BARE STORE, WHICH THE APP'S BOOT IS NOT — SAID HERE BECAUSE `1.9.1` MADE THE DIFFERENCE VISIBLE.**
 *  `src/main/main.ts`'s construction batches the tab record's six declarations and (since `D-87`) the view record's two
 *  as its `constraints`, and **`tabs-must-stand` ACTS AT THE REGISTRATION INSTANT** — it judges `context.value`, not a
 *  handle — so over a fresh profile its repair writes the landing-seated record, and from `1.9.1` that write IS SAVED:
 *  the app's own boot leaves `160` bytes before any commit (measured 2026-11-03, driven below by `the app's own boot`),
 *  and **`panes-must-stand` IS THE SAME KIND OF PAIR ONE ROOT OVER**, so the boot's image carries both families since
 *  `D-87` — `221` bytes over a fresh profile, measured the same way.
 *  Every other row in this file measures the SURFACE over a bare store, which is the only instance this battery can
 *  stand without a boot's holder; the difference is the boot's, and it is the row below's subject rather than a
 *  premise these rows quietly assume. */
function surfaceAt(dir: string = profileDir, reading: string = dir): DataSurface {
  return createDataSurface({ profileDir: reading, store: createProfileStore({ filePath: join(dir, PROFILE_FILE) }), declaredRoots: [...tabsDeclaredRoots(), ...viewDeclaredRoots()] })
}

describe('central-data · persistence and the profile\'s bytes', () => {
  it('the single written name → a BARE store’s construction creates provident-profile.json at zero length, a read-only session writes no byte, and no .tmp, lock or sidecar ever stands beside it', () => {
    const s = surfaceAt()
    expect(readdirSync(profileDir), 'the one name, and nothing beside it (persistence §1, §5)').toEqual([PROFILE_FILE])
    // A BARE STORE: no constraint list, so no repair can land and nothing writes. The app's boot is NOT this
    // construction — it batches six declarations whose `tabs-must-stand` repair writes the landing record — and the row
    // below drives that one to its own reading (measured 2026-11-03).
    expect(statSync(profilePath).size, 'the construction’s empty image: the register is OPEN and holds nothing (D-80)').toBe(0)
    s.list({})
    s.read({ path: ['alpha'] })
    s.journal({})
    expect(readFileSync(profilePath, 'utf8'), 'a session that only reads lands no byte').toBe('')
    s.write({ path: ['alpha'], value: 'x' })
    expect(readdirSync(profileDir), 'persistence §1 — exactly one written name, before and after the commit').toEqual([PROFILE_FILE])
  })

  it('THE APP’S OWN BOOT: the two modules’ EIGHT declarations batched as `src/main/main.ts` batches them put both the landing record and the measured pane family on the disk before any commit, and the boot is the only writer until a caller acts (D-86; `1.9.1` item 1’s mechanism; D-87)', () => {
    // **THIS ROW EXISTS BECAUSE EVERY OTHER ROW IN THIS FILE STANDS A BARE STORE** (`surfaceAt`), and the app's boot is
    // a different construction: `tabsConstraintDeclarations(() => holder.current)` rides `cfg.constraints`, and
    // `tabs-must-stand` judges `context.value` rather than reaching for a handle, so over a fresh profile its repair
    // runs at the registration instant — while the holder is still null, which is exactly why that pair does not use
    // the `body` wrapper. From `1.9.1` the repair's `file`-tier write is settled into the file at the member that lands
    // it, so the profile carries `{tabs: {landing…, order:['landing']}}` when the constructor returns. Measured
    // 2026-11-03 on the installed tree; the holder is bound after the construction, exactly as `main.ts` binds it.
    const holder: { current: ReturnType<typeof createProfileStore> | null } = { current: null }
    // **THE BATCH IS THE ENTRY'S OWN, AND IT MOVED FROM SIX TO EIGHT UNDER `D-87`**: the tab record's six and the view
    // record's two, spread into ONE `createProfileStore` call exactly as `src/main/main.ts` spreads them. The panes
    // pair's repair is a `file`-tier write too, so it is settled into the same file by the same landing arm — which is
    // why this row's image carries TWO roots where it carried one. **AND IT CARRIES THREE FROM `D-98`**: the appearance
    // family moved from `mem` to `file` on the user's ruling that appearance preferences are durable, so
    // `theme-must-stand`'s creation repair is a SAVED write too, and the census below moves with it — the profile's
    // CONTENTS are what this row asserts, so a tier change is exactly the kind of move it exists to catch.
    const store = createProfileStore({
      filePath: profilePath,
      // **THE PANE IS A LOCAL DECLARED ID** (`D-398`: the foundation declares none): this file's fixture declares the panes its
      // profile bytes carry.
      constraints: [...tabsConstraintDeclarations(() => holder.current as never), ...viewConstraintDeclarations(() => holder.current as never, () => ['pane-inspector'])] as never,
    })
    holder.current = store
    expect(readdirSync(profileDir), 'the one written name, as in every row here').toEqual([PROFILE_FILE])
    const image = JSON.parse(readFileSync(profilePath, 'utf8')) as Record<string, unknown>
    expect(Object.keys(image), 'the boot wrote the pane family, the tab record and the appearance family, and nothing else at the root (the store’s image is key-ordered, so the reading is stable)').toEqual(['panes', 'tabs', 'theme'])
    expect(image['theme'], 'and the third root is the appearance family\'s creation-instant PLACEHOLDER — no attribute name, no token, so nothing can be applied from a boot (D-98)').toEqual({
      declaration: { value: '', removal: true },
    })
    const tabs = image['tabs'] as { landing?: { id?: unknown; active?: unknown }; order?: unknown }
    expect({ landing: tabs.landing?.id, active: tabs.landing?.active, order: tabs.order }, 'the landing entry seated and active, and the order naming exactly it — the repair’s own value, whole').toEqual({ landing: 'landing', active: true, order: ['landing'] })
    // **AND THE MEASURED DEFAULT FAMILY, WHOLE, AT BOTH AXIS MEMBERS OF EVERY DECLARED PANE** (`D-189`, `D-192`): the
    // split renamed `pane-a`'s `size` to `height` and minted its `width` from the same measured figure, and the family
    // widened to the menus pane, whose record carries its `zone` instead of a stored clamp (`D-183`, `D-186`) — **and then
    // to the SECOND ZONE-RESIDENT PANE `pane-inspector`, in the SAME zone and with the SAME shape**. **AND FROM `S-26`
    // THE FOUNDATION'S SET IS TWO**: `pane-menus` is declared by its MODULE, and this construction stands before the
    // registry and before the second repair pass — so the CREATION instant writes the foundation's two and the module's
    // pane is `standMissingFamilies`' (`AN-31`'s fix (a), the same split the row above reads). A repair that stopped
    // writing a foundation pane reds HERE, in the boot's own bytes, before any caller act can hide the omission.
    expect(image['panes'], 'the measured default family at the CREATION instant: the foundation\'s ONE declared pane (the stage pane and the menus pane are their modules\', S-26/S-27)').toEqual({
      'pane-inspector': { width: 100, height: 100, zone: 'top' },
    })
    expect(statSync(profilePath).size, 'and the file stands at the byte length that value serialises to, before any caller act (the length is derived, not pinned: the stamp is a clock reading)').toBe(readFileSync(profilePath, 'utf8').length)
    expect(statSync(profilePath).size, 'which is not zero: the boot’s own save is the difference this row exists to state').toBeGreaterThan(0)
    // A READ ONLY SESSION MOVES NOTHING AFTER IT: the surface over the same instance answers and lands no byte.
    const stood = readFileSync(profilePath)
    const surface = createDataSurface({ profileDir, store, declaredRoots: [...tabsDeclaredRoots(), ...viewDeclaredRoots()] })
    surface.list({})
    surface.read({ path: ['alpha'] })
    surface.journal({})
    expect(readFileSync(profilePath).equals(stood), 'a session that only reads writes no byte after the boot').toBe(true)
  })

  it('a profile seeded with the store\'s own empty image ({}) → list count 0, read absent, and the next write commits with the bytes then carrying that row', () => {
    writeFileSync(profilePath, '{}')
    const s = surfaceAt()
    expect(s.list({})).toEqual(coldList)
    expect(s.read({ path: ['alpha'] })).toEqual({ status: 'absent', path: ['alpha'] })
    expect(s.write({ path: ['alpha'], value: 'x' })).toMatchObject({ status: 'committed', path: ['alpha'] })
    // PF-1 — RE-GRAINED IN PLACE (§2a): the seeded image held no row, so the commit's version is the only one and its
    // node names `file`, the tier the write defaulted to.
    expect(s.read({ path: ['alpha'] })).toEqual({ status: 'read', kind: 'row', path: ['alpha'], value: { _tier: 'file', value: 'x' } })
    expect(readFileSync(profilePath, 'utf8').includes('alpha'), 'the bytes now describe the state the act left').toBe(true)
  })

  it('a foreign, unparsable profile image is seeded → the boot REFUSES it at rank `22` `FileImageRefused`, diagnosed by name, and the corrupt bytes stand', () => {
    const foreign = 'this is not the store\'s image\n'
    writeFileSync(profilePath, foreign)
    // **THE GRAIN MOVED WITH THE PACKAGE, AND THE ROW SAYS SO IN ITS OWN WORDS SO THE NEXT READER DOES NOT READ A VERSION
    // CHANGE AS A REGRESSION.** `provident-storeroom` went `1.10.0` → `1.11.0`, a MINOR, and its `RELEASE-NOTES.md`
    // §1.11.0 item 2 carries it verbatim: *"A BOOT REFUSES IT TOO — AND A BOOT OVER A CORRUPT IMAGE NOW REFUSES RATHER
    // THAN OPENING A STORE OVER IT"* — **the rank that carries it is `22` `FileImageRefused`** (§1.11.0 item 5: *"The
    // STORE mints this one at the construction's step `7` … and the corrupt bytes stand"*; `D-126` item 2, `PIN-11`).
    // **THIS ROW ASSERTED `1.10.0`'S ARM** — a store answering an instance indistinguishable from an empty path, which
    // the next write then replaced — and `1.10.0`'s arm is superseded, not broken: over the same bytes `1.10.0`'s boot
    // opened and `1.11.0`'s refuses. **THE ROW'S SUBJECT IS UNMOVED AND IT IS THE WHOLE POINT OF THE RE-GRAIN**: an
    // unparsable image is DIAGNOSED, never silently tolerated — so this row reds if the construction answers a store
    // again, and it reds on the refusal's own members below if the diagnosis stops naming WHICH file and WHAT it wanted.
    const caught = ((): { readonly refused: boolean; readonly refusal: Record<string, unknown> } => {
      try {
        createProfileStore({ filePath: profilePath })
      } catch (refusal) {
        return { refused: true, refusal: refusal as Record<string, unknown> }
      }
      return { refused: false, refusal: {} }
    })()
    expect(caught.refused, 'the construction REFUSES the image; a store answering over it is `1.10.0`\'s arm and not this one').toBe(true)
    if (!caught.refused) return
    const refusal = caught.refusal
    expect(refusal.status, 'rank `22` `FileImageRefused` — whose SUBJECT is the store\'s own image, not the constraint list (19/20)').toBe('FileImageRefused')
    expect(refusal.address, '§1.11.0 item 5 — `address: null` as its truth: no address is the subject of this one').toBeNull()
    expect(refusal.log, 'and no pass ran: the refusal composes before the package\'s first ask, so its log is empty and not absent').toEqual([])
    expect(String(refusal.message), 'the sentence names the shape it wanted, so the diagnosis is a sentence and not a status alone').toContain('is not an image this store reads')
    expect(String(refusal.message), 'and its subject is the `filePath`\'s own spelling — a caller reads WHICH file it refused').toContain(profilePath)
    // **AND THE CORRUPT BYTES STAND** — the notes' own clause, and the reason there is no rollback to compose: nothing
    // was written to the file, so nothing is withdrawn from it either.
    expect(readFileSync(profilePath, 'utf8'), 'the image the loader could not read is still the image on the disk').toBe(foreign)
    expect(statSync(profilePath).size, 'byte for byte: the refusing read truncated nothing').toBe(Buffer.byteLength(foreign))
    expect(readdirSync(profileDir), 'and no second name stands beside it — no .tmp, no lock, no sidecar (persistence §1, §5)').toEqual([PROFILE_FILE])
    // THE CONTROL THE NOTES STATE IN THEIR OWN SENTENCE: *"A ZERO-LENGTH FILE AND AN ABSENT FILE ARE STILL NO IMAGE AND
    // CROSS NO CODE"*. So the refusal is keyed on a PRESENT, NON-EMPTY, UNREADABLE image — not on the path existing — and
    // a row that reds here is red for the wrong reason.
    writeFileSync(profilePath, '')
    expect(() => createProfileStore({ filePath: profilePath }), 'a zero-length file is no image: the store opens over it').not.toThrow()
  })

  it('a profileDir whose name cannot be occupied → store-unreachable on every tool, the store never consulted, and nothing created', () => {
    // ARM ONE OF §9's TWO, RE-DERIVED BY D-80. The blocked name is a REGULAR FILE standing where the directory must
    // be, so `lstat('<blocked>/provident-profile.json')` fails `ENOTDIR` and the reading answers `unreachable`. The
    // instance is the boot's and lives at the healthy directory: the two are deliberately APART here, which is the
    // one thing this row can show that no store can — **the reading is taken at a NAME and ahead of the instance**
    // (`design.md` §2), so its answer does not depend on which instance was handed in. A reading that consulted the
    // store would answer `occupied` and serve the row below instead of refusing.
    const blocked = join(profileDir, 'blocked')
    writeFileSync(blocked, 'not a directory')
    const s = surfaceAt(profileDir, blocked)
    for (const answer of [
      widened(s.read({ path: ['alpha'] })),
      widened(s.write({ path: ['alpha'], value: 'x' })),
      widened(s.delete({ path: ['alpha'] })),
      widened(s.list({})),
      widened(s.journal({})),
    ]) {
      expect({ status: answer.status, reason: answer.reason }, 'behaviour §5 — a storeCreate that refuses answers store-unreachable and creates nothing').toEqual({ status: 'refused', reason: 'store-unreachable' })
      expect(typeof answer.message, 'message is always present').toBe('string')
    }
    expect(statSync(blocked).isFile(), 'the blocked path is untouched').toBe(true)
    expect(existsSync(join(blocked, PROFILE_FILE)), 'no instance, no file, no byte').toBe(false)
  })

  it('an ABSENT name under the live store → the cold tier on read/list/delete, the window unmoved on journal, and the next write re-creates the name', () => {
    // `behaviour.md` §9 / ASM-L2-7 — THE OTHER ARM, and it is NOT the arm above: the profile's name does not stand and
    // nothing forbids it, so the reading answers the cold tier rather than a refusal. THE STATE THIS ROW USED TO MEASURE
    // IS GONE (D-80) and the row is re-derived onto the one the product has: a name REMOVED under a live store. Its old
    // second half — "the first write is where the construction refuses, creating nothing" — belonged to a construction
    // this module no longer performs; a supplied instance does not refuse there at all, it recreates its own file and
    // saves the register it holds, which is the arm `behaviour.md` §9 already declared in its last row.
    const s = surfaceAt()
    s.write({ path: ['alpha'], value: 'x' })
    rmSync(profilePath)
    expect(s.list({}), 'list answers the cold tier, not a refusal').toEqual(coldList)
    expect(s.read({ path: ['alpha'] }), 'and NOT the row the instance still holds: the reading is taken first').toEqual({ status: 'absent', path: ['alpha'] })
    // PF-3 — RE-GRAINED, AND THIS ROW'S CLAIM MOVES WITH THE SHAPE (§2a). The name does NOT stand, so the reading
    // answers the COLD tier ahead of any store: no store answered, there is no node to compile a readout from, and this
    // module spells no tier of its own to mint one with — so the empty address answers `absent` at `[]`, never the
    // `{kind:'branch', value:{}}` the surface used to compose (D-80, D-101, D-134).
    expect(s.read({ path: [] })).toEqual({ status: 'absent', path: [] })
    expect(s.delete({ path: ['alpha'] }), 'the empty receipt §6 declares, reached with no store refusal leaving this module').toEqual({ status: 'committed', path: ['alpha'], removed: false, tiers: [], cursor: null, repaired: false, log: [] })
    expect(s.journal({}), 'journal is not refused and not emptied: the name is merely absent, so the window answers as it stood').toEqual({
      status: 'read',
      from: 0,
      through: 1,
      floor: 0,
      entries: [{ cursor: 1, kind: 'write', path: ['alpha'], changedTo: 'present' }],
      count: 1,
    })
    expect(s.write({ path: ['beta'], value: 2 }), 'the first write after the name went commits through the supplied instance').toMatchObject({ status: 'committed', path: ['beta'] })
    expect(readdirSync(profileDir), 'which re-creates its own one name and no second one').toEqual([PROFILE_FILE])
    expect(readFileSync(profilePath, 'utf8'), 'the saved image is the register the instance held: the row written before the name went comes back with it').toContain('alpha')
  })

  it('a file-tier delete stays deleted across a fresh surface → read {absent} and list count 0 after re-entry', () => {
    const first = surfaceAt()
    first.write({ path: ['alpha'], value: 'x' })
    expect(first.delete({ path: ['alpha'] })).toMatchObject({ status: 'committed', removed: true })
    const second = surfaceAt()
    expect(second.read({ path: ['alpha'] })).toEqual({ status: 'absent', path: ['alpha'] })
    expect(second.list({})).toEqual(coldList)
  })
})
