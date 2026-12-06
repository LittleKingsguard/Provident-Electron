// tests/unit/renderer-wiring/zone-pane-bounds.test.ts — **A ZONE-RESIDENT PANE'S DRAG CLAMP IS THE WINDOW'S, NOT THE
// STAGE'S `200`** (`D-485`; the user, verbatim: *"Menus pane can't be widened enough to allow all items to fit in one row,
// stop overriding/capping user size preference"*), and **THE HOST'S BODY SLOT IS THE BOX THE OPEN MENU IS RELEASED FROM**
// (the same report, second half: *"Menu dropdowns are sandboxed into the pane instead of dropping outside the pane
// boundary"*).
//
// THE SUBJECT AND WHY THIS FILE EXISTS. `readPaneBounds` answered `defaultPaneGeometry(id).bounds`, which every pane's
// derivation fills with `{min: 0, max: 200}`; a zone-resident pane lawfully stores NO `bounds` (`D-186`, `D-129`), so the
// fallback pair became its clamp by accident of a shared derivation — `clampToBounds` then capped every drag at the STAGE
// pane's `200`, and the menus pane could not be widened past it. The read now answers THE RECORD FIRST, and an absent pair
// on a zoned pane with the WINDOW's extent on the axis that pane adjusts. `ZB-1` measures that extent through the returned
// `boundsOf`; `ZB-2` is the control that the stage pane's stored pair is still answered verbatim; `ZB-3` is the declared
// degradation in a realm that cannot measure.
//
// THE SHEET ROW (`ZB-4`) reads the page sheet itself: the overflow release that makes an open `.menus-menu` visible outside
// its pane named `#menus-body` and the four zones, but `D-270` moved the record's scroll to the HOST'S BODY SLOT
// (`.pane-body`), so the box that actually clipped the panel was missing from the list. The row pins the body slot into the
// release; whether that MEASURES as an overlay is a layout claim this sheet cannot make (`D-178`'s unseeable family).
//
// WHAT THIS GREEN IS WORTH (`AGENTS.md`, `D-27`): the node suite runs under a layout-less DOM shim, so `ZB-1`…`ZB-3` are
// ENVELOPE-green readings over the returned seam and `ZB-4` is a source reading of the sheet — the live instruments are
// `npm run panes` and a real-window drag.

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { afterEach, describe, expect, it } from 'vitest'

import { DEFAULT_PANE_ID, DEFAULT_PANE_BOUNDS, MENUS_PANE_ID, viewThemePlaceholder } from '../../../src/shared/view-shape.js'
import { createPaneDrag, getViewClient, type PaneDragSurface } from '../../../src/renderer/renderer.js'
import type { ViewCommittedReading } from '../../../src/renderer/view-client.js'

const SHEET = fileURLToPath(new URL('../../../src/renderer/index.html', import.meta.url))

/** **THE WINDOW THIS PROBE MEASURES THROUGH** — `zoneExtentOf` reads `window.innerWidth`/`innerHeight`; the node realm has
 *  no `window` at all, which is exactly `ZB-3`'s degradation, so `ZB-1` installs this double and restores the absence. */
interface WindowDouble {
  readonly innerWidth: number
  readonly innerHeight: number
  readonly provident?: unknown
}

const setWindow = (value: WindowDouble | undefined): void => {
  const holder = globalThis as Record<string, unknown>
  if (value === undefined) delete holder['window']
  else holder['window'] = value
}

/** One committed reading in the client's own shape — the families `ZB-1`…`ZB-3` read. */
const readingOf = (panes: ViewCommittedReading['panes']): ViewCommittedReading => ({
  status: 'committed',
  panes,
  zones: [],
  theme: viewThemePlaceholder(),
  source: { panes: 'record', zones: 'default', theme: 'default' },
})

/** **THE COMPOSITION'S OWN BOUNDS SEAM, TAKEN AT ITS DECLARED FACTORY** — `createPaneDrag` is where `readPaneBounds`
 *  lives, and its returned surface is the same one `startGutterAffordance` hands the affordance. No runtime is needed:
 *  the read is the shape's and the head floor is a MEASUREMENT an absent measurer answers `null` to (`D-250`). */
const surface = (): PaneDragSurface => createPaneDrag({ view: getViewClient() }, {})

afterEach(() => {
  setWindow(undefined)
  // THE SHAPE IS A SINGLETON: a row must not leave its adopted families for the next one (`adopt` replaces whole).
  getViewClient().adopt(readingOf([]))
})

describe('D-485 · the zone-resident pane’s clamp and the sheet’s clipping box', () => {
  it('ZB-1 · A `top` PANE’S CLAMP IS THE WINDOW’S WIDTH — the menus pane can be widened past the stage’s `200`', () => {
    setWindow({ innerWidth: 900, innerHeight: 700 })
    const gutter = surface()
    getViewClient().adopt(readingOf([{ id: MENUS_PANE_ID, width: 400, height: 100, zone: 'top' }]))
    expect(
      gutter.boundsOf({ id: MENUS_PANE_ID }, MENUS_PANE_ID),
      'the absence of a stored pair on a zoned pane answers the window’s extent, never the stage default’s 200',
    ).toEqual({ min: DEFAULT_PANE_BOUNDS.min, max: 900 })
  })

  it('ZB-2 · THE STORED PAIR STILL WINS — the stage pane answers its own record verbatim (the `M-3` control)', () => {
    setWindow({ innerWidth: 900, innerHeight: 700 })
    const gutter = surface()
    const pair = { min: 40, max: 800 }
    getViewClient().adopt(readingOf([{ id: DEFAULT_PANE_ID, width: 100, height: 100, bounds: pair }]))
    expect(
      gutter.boundsOf({ id: DEFAULT_PANE_ID }, DEFAULT_PANE_ID),
      'a pane that stores bounds is clamped by them — the window extent is only the absent pair’s answer',
    ).toEqual(pair)
  })

  it('ZB-3 · A REALM THAT CANNOT MEASURE KEEPS THE DECLARED PAIR — no `NaN`, no invented extent', () => {
    setWindow(undefined)
    const gutter = surface()
    getViewClient().adopt(readingOf([{ id: MENUS_PANE_ID, width: 400, height: 100, zone: 'top' }]))
    expect(
      gutter.boundsOf({ id: MENUS_PANE_ID }, MENUS_PANE_ID),
      'an absent measurer degrades to the measured default pair, and the drag still gets a usable clamp',
    ).toEqual({ min: DEFAULT_PANE_BOUNDS.min, max: DEFAULT_PANE_BOUNDS.max })
  })

  it('ZB-6 · **A COLLAPSED ZONE’S RESIZE STRIP TAKES NO LANE** — the 14px box is out of the flow, so the stage reaches the bar (`D-490`)', () => {
    const sheet = readFileSync(SHEET, 'utf8')
    const at = sheet.indexOf(':has(> #top[collapsed="true"]) > #zone-top-horizontal,')
    expect(at, 'the collapsed-strip rule stands').toBeGreaterThan(-1)
    const rule = sheet.slice(at, sheet.indexOf('}', at))
    expect(rule, 'the collapsed arm REMOVES the lane (`display: none`)').toContain('display: none;')
    expect(rule, 'and no hidden-but-standing 14px lane is left behind').not.toContain('visibility: hidden;')
    expect(rule, 'the rule is scoped to collapsed zones, so the expanded strip keeps its lane').toContain('[collapsed="true"]')
  })

  it('ZB-5 · **A COLLAPSED `top`/`bottom` ZONE PUTS ITS HEAD BACK IN THE HORIZONTAL ROW** — the vertical lane’s content length must not become the zone’s `auto` height (`D-488`)', () => {
    const sheet = readFileSync(SHEET, 'utf8')
    // THE EXPANDED FORM IS THE CONTROL: D-477's vertical lane still stands for a pane in its zone.
    expect(sheet, 'the expanded top/bottom lane is still the sidebar-mode lane').toContain('writing-mode: sideways-lr;')
    const collapsedAt = sheet.indexOf('[collapsed="true"] > .pane-in-top > .pane-head,')
    expect(collapsedAt, 'a collapsed top/bottom head rule stands').toBeGreaterThan(-1)
    const ruleEnd = sheet.indexOf('}', collapsedAt)
    const rule = sheet.slice(collapsedAt, ruleEnd)
    expect(rule, 'and it returns the head to the horizontal row').toContain('writing-mode: horizontal-tb;')
    const gripAt = sheet.indexOf('[collapsed="true"] > .pane-in-top > .pane-head > .pane-grab,', collapsedAt)
    expect(gripAt, 'the grip’s lane release is re-stated for the collapsed row').toBeGreaterThan(-1)
    const gripRule = sheet.slice(gripAt, sheet.indexOf('}', gripAt))
    expect(gripRule, 'to the authored 14px bar, over D-477’s height:auto !important').toContain('height: 14px !important;')
  })

  it('ZB-4 · THE SHEET RELEASES THE HOST’S BODY SLOT — the box `D-270` moved the scroll to joins the open-menu release', () => {
    const sheet = readFileSync(SHEET, 'utf8')
    // THE RELEASE IS ONE RULE LIST (`D-485`): the body slot that actually scrolls must be in it, or the open panel is
    // clipped at the pane’s body edge — the exact half of the user’s report this row guards against regressing.
    expect(sheet, 'the host body slot is released while a menu is focused').toContain('.pane-body:has(.menus-menu:focus-within)')
    const releaseAt = sheet.indexOf('.pane-body:has(.menus-menu:focus-within)')
    const ruleEnd = sheet.indexOf('}', releaseAt)
    expect(sheet.slice(releaseAt, ruleEnd), 'and the release is `overflow: visible !important`').toContain('overflow: visible !important')
  })
})
