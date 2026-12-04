// tests/integration/module-system/tabs-door.test.ts — **THE CLIENT HALF'S TAB DOOR** (`C-22`, `D-409`): a module READS the
// realm's tab record, OPENS a tab for a template it declared and CLOSES one whose key it declared — never another module's,
// and never the order. UNMARKED and GATING (`D-40`).
//
// WHAT IS DRIVEN: the REAL `createRealmTabsPlan` over a REAL `provident-storeroom` instance (the `C-16` surface), the REAL
// `createTabsDoor`, and the REAL `CapabilityRouter` for the absent door. No mock of the record, no live boot, no Electron.
import { describe, expect, it } from 'vitest'
import { storeCreate } from 'provident-storeroom'

import { CapabilityRouter } from '../../../src/renderer/extensions.js'
import { createRealmTabsPlan } from '../../../src/renderer/realm-tabs.js'
import { createTabsDoor, type TabOwnerOf } from '../../../src/renderer/tabs-door.js'
import type { StoreSurface } from '../../../src/shared/module-contract.js'
import type { TabTemplateDeclaration } from '../../../src/shared/types.js'

const OWN: TabTemplateDeclaration = { key: 'mine', label: 'Mine', target: 'mine-page', stage: 'mine-stage' }
const THEIRS: TabTemplateDeclaration = { key: 'theirs', label: 'Theirs', target: 'theirs-page', stage: 'theirs-stage' }
const ownerOf: TabOwnerOf = (key) => {
  if (key === OWN.key) return { owner: 'my-module', template: OWN }
  if (key === THEIRS.key) return { owner: 'other-module', template: THEIRS }
  return null
}

/** A REAL realm tab record over a REAL store, its creation constraints adopted at construction (`D-361`). */
const recordOf = () => {
  const plan = createRealmTabsPlan()
  // **THE REGISTER MUST BE `file`** (`C-16` item (ii)): the tab record's creation constraints write at that tier, and a
  // `mem` register refuses them at their own registration — the realm store's `saveCall` is what promotes it, so the
  // fixture supplies one (a queue that discards, as the renderer's does not).
  const store = storeCreate({
    journalLength: 400,
    listeners: [],
    constraints: plan.constraints as never,
    saveCall: () => ({ success: true, message: [] }),
  })
  const realmTabs = plan.attach(store as unknown as StoreSurface)
  return realmTabs.record
}

const reasonOf = (answer: unknown): string => {
  const held = answer as { status?: unknown; reason?: unknown; subject?: unknown }
  return `${String(held.status)}:${String(held.reason)}:${String(held.subject)}`
}

describe('module-system · the client tab door (`C-22`, `D-409`)', () => {
  it('TB-1 · `list` ANSWERS THE RECORD’S OWN READING — the order, the landing and the rows, with no second shape', async () => {
    const record = recordOf()
    const door = createTabsDoor('my-module', record, ownerOf)
    const answer = await door.list()
    if (!('status' in answer) || answer.status !== 'answered') throw new Error(`list refused: ${JSON.stringify(answer)}`)
    const reading = record.read()
    if (!('order' in reading)) throw new Error('the record did not answer a reading')
    expect(answer.order, 'the door’s order is the record’s').toEqual(reading.order)
    expect(answer.landing, 'and its landing').toBe(reading.landing)
    expect(answer.rows.map((row) => row.id), 'and its rows').toEqual(reading.rows.map((row) => row.id))
  })

  it('TB-2 · `open` COMPOSES THE MODULE’S OWN TEMPLATE — a row for its key, seated by the record’s own repair', async () => {
    const record = recordOf()
    const door = createTabsDoor('my-module', record, ownerOf)
    const opened = await door.open('mine')
    expect(reasonOf(opened), 'the module opens the tab its own template declares').toBe('committed:undefined:undefined')
    const answer = await door.list()
    if (!('status' in answer) || answer.status !== 'answered') throw new Error('unreachable')
    expect(answer.rows.map((row) => row.id), 'and the row stands in the record').toContain('mine')
    expect(answer.order, 'seated in the order by the record’s own repair, never by this door').toContain('mine')
    expect(answer.rows.find((row) => row.id === 'mine')?.active, 'an opened tab is a BACKGROUND tab: showing it is the tab act’s').toBe(false)
  })

  it('TB-3 · THE POLICY IS THE DOOR’S — a foreign key is `tabs-foreign`, a key nobody declares is `tabs-unknown`, on both acts', async () => {
    const record = recordOf()
    const door = createTabsDoor('my-module', record, ownerOf)
    expect(reasonOf(await door.open('theirs')), 'another module’s template is refused by name').toBe('refused:tabs-foreign:theirs')
    expect(reasonOf(await door.close('theirs')), 'and so is closing one').toBe('refused:tabs-foreign:theirs')
    expect(reasonOf(await door.open('nobody')), 'a key no loaded module declares is unknown').toBe('refused:tabs-unknown:nobody')
    expect(reasonOf(await door.close('nobody')), 'on both acts').toBe('refused:tabs-unknown:nobody')
  })

  it('TB-4 · `close` REMOVES THE MODULE’S OWN TAB — and the record’s repairs own the order and the activeness that follow', async () => {
    const record = recordOf()
    const door = createTabsDoor('my-module', record, ownerOf)
    await door.open('mine')
    const closed = await door.close('mine')
    expect(reasonOf(closed), 'the module closes the tab it opened').toBe('committed:undefined:undefined')
    const answer = await door.list()
    if (!('status' in answer) || answer.status !== 'answered') throw new Error('unreachable')
    expect(answer.rows.map((row) => row.id), 'and the row is gone').not.toContain('mine')
    expect(answer.order, 'with the order repaired by the record, not by the door').not.toContain('mine')
  })

  it('TB-5 · A REALM WITH NO RECORD IS `tabs-unavailable` — the ctx member exists and refuses by name, never inert', async () => {
    const router = new CapabilityRouter()
    let seen: string[] = []
    router.registerModule('probe', (ctx) => {
      seen = Object.keys(ctx).sort()
      void ctx
    })
    expect(seen, 'the client ctx carries the member').toContain('tabs')
    const ctx = (router as unknown as { deps: unknown }).deps
    void ctx
    // THE ABSENT DOOR through a ctx the router actually hands: a module body captures it.
    let door: { list: () => Promise<unknown> } | null = null
    router.registerModule('probe-two', (ctx) => {
      door = ctx.tabs as unknown as { list: () => Promise<unknown> }
    })
    expect(door, 'the ctx hands the door').not.toBeNull()
    const answer = await door!.list()
    expect(reasonOf(answer), 'and a realm with no record refuses every verb by name').toBe('refused:tabs-unavailable:list')
  })
  it('TB-6 · `focus` ACTIVATES THE MODULE\'S OWN TAB — find-or-open, the record\'s exactly-one-active repair, and the two refusals (`UR-02`)', async () => {
    const record = recordOf()
    const door = createTabsDoor('my-module', record, ownerOf)
    await door.open('mine')
    const before = record.read()
    const previousLanding = 'landing' in before ? before.landing : ''
    const focused = await door.focus('mine')
    expect(reasonOf(focused), 'the module activates the tab its own template declares').toBe('committed:undefined:undefined')
    const answer = await door.list()
    if (!('status' in answer) || answer.status !== 'answered') throw new Error('unreachable')
    expect(answer.landing, 'the record\'s landing is the focused key').toBe('mine')
    expect(answer.rows.find((row) => row.id === 'mine')?.active, 'and the row reads active').toBe(true)
    if (previousLanding !== 'mine') {
      expect(answer.rows.find((row) => row.id === previousLanding)?.active, 'the standing row was deactivated by the record\'s repair').toBe(false)
    }
    // **FIND-OR-OPEN**: a template that was never opened is opened and activated in one act.
    const second = recordOf()
    const secondDoor = createTabsDoor('my-module', second, ownerOf)
    expect(reasonOf(await secondDoor.focus('mine')), 'focus on an unopened template opens it').toBe('committed:undefined:undefined')
    const secondReading = second.read()
    expect('landing' in secondReading ? secondReading.landing : '', 'and activates it').toBe('mine')
    // **THE POLICY IS THE OPEN ACT'S**: foreign and unknown keys are refused by name, and no row is touched.
    expect(reasonOf(await secondDoor.focus('theirs'))).toBe('refused:tabs-foreign:theirs')
    expect(reasonOf(await secondDoor.focus('nobody'))).toBe('refused:tabs-unknown:nobody')
  })

})
