// tests/e2e/modularity/subtraction.test.ts — `M-28`, the row `S-28` files: **THE FOUNDATION'S FIRST SUBTRACTION, WITH ITS
// CENSUS PAID** (`docs/L1/modularity.md` §3 `S-28`; `D-328`'s landing). UNMARKED and GATING (`tests/e2e/**` is never marked,
// `D-30`). GRAIN: a source-level measurement over the TREE (no `src/**` import, `D-27`), plus the two LIVE instruments named
// rather than re-measured — `AL-6`/`AL-7` (the menus turn's counts, `tests/e2e/app-layout/`) and `theme-control`'s
// `POST_CENSUS` (its owner's literal, `D-26`).
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const ROOT = fileURLToPath(new URL('../../../', import.meta.url))
const read = (path: string): string => readFileSync(`${ROOT}${path}`, 'utf8')

describe('modularity · the foundation\'s first subtraction, with its census paid (`S-28`)', () => {
  it('M-28(i) · THE PANE DOMAIN IS EMPTY — every pane the app renders is DECLARED BY A MODULE (`D-398`)', () => {
    const viewShape = read('src/shared/view-shape.ts')
    const declared = /export const DECLARED_PANE_IDS[^=]*=\s*\[([^\]]*)\]/.exec(viewShape)?.[1] ?? ''
    expect(declared.trim(), 'the foundation declares NO pane').toBe('')
    expect(declared, 'the menus pane is not the foundation\'s').not.toContain('MENUS_PANE_ID')
    expect(declared, 'and neither is the stage pane').not.toContain('DEFAULT_PANE_ID')
    // AND EACH MODULE DECLARES THE ONE IT AUTHORS (`C-4`, `ASM-MM-1`). **THE PANE/ZONE MANAGEMENT IS A FOUNDATION-OWNED
    // MODULE NOW** (`D-474`): `workspace` declares the gutter pane and the inspector, so the foundation build keeps them
    // when the sample is excluded; the demo no longer declares a pane.
    expect(read('src/modules/menus/index.ts'), 'the menus module declares `pane-menus`').toContain("paneId: PANE_ID")
    const workspace = read('src/modules/workspace/index.ts')
    expect(workspace, 'the workspace module declares `pane-a`').toContain("paneId: 'pane-a'")
    expect(workspace, 'and the inspector').toContain("paneId: 'pane-inspector'")
    expect(read('src/modules/demo/index.ts'), 'the sample declares no pane').not.toContain("paneId: 'pane-a'")
  })

  it('M-28(ii) · THE FOUNDATION AUTHORS THE PLACEHOLDER AND NOT THE CONTENT — `demo-contents` is the stage\'s one id; the pages are the module\'s', () => {
    const envelope = read('src/shared/demo-envelope.ts')
    // **THE PLACEHOLDER RETIRED** (`D-397`, D3): the STAGE carries its own id now, so the tab's template and the modules that
    // interact with it contribute straight into it — and the foundation authors no second id whose only job was a parent.
    expect(envelope, 'the stage carries its own id').toContain("const STAGE_ID = 'stage'")
    expect(envelope, 'and the stage node states it').toContain('css: { id: STAGE_ID, classes: [\'stage\'], style: stageStyle }')
    expect(envelope, 'while the placeholder is GONE').not.toContain('DEMO_CONTENTS_ID')
    // THE TWO PAGES ARE THE MODULE'S NODES — the envelope keeps their EXPORTED ADDRESSES and nothing else of them.
    const demo = read('src/modules/demo/index.ts')
    expect(demo, 'the pages are contributed under the STAGE\'s id').toContain('"parent": "stage"')
    expect(demo, 'the landing page is the module\'s').toContain('"id": "tabs-landing-page"')
    expect(demo, 'and the error page').toContain('"id": "tabs-error-page"')
    expect(envelope.includes('css: { id: TABS_LANDING_PAGE_ID'), 'the envelope no longer authors the page\'s NODE (it keeps the exported ADDRESS)').toBe(false)
    expect(envelope.includes('css: { id: TABS_ERROR_PAGE_ID'), 'nor the error page\'s').toBe(false)
    // **THE PANE'S PLACE AND CONTENT ARE THE MODULE'S; ITS CHROME IS THE HOST TEMPLATE'S** (`D-392`, D2b-2): the module
    // authors the ZONE inside the card and the pane's title/body/target — `gutter-pane`, the head row, the collapse control,
    // the grip and the strip are `composePaneTemplates`', so neither file authors them.
    // **THE ZONE IS IN THE JSON FOREST; THE TITLE, BODY AND TARGET ARE TS BUILDERS** — one file, two spellings, each its own.
    const workspace = read('src/modules/workspace/index.ts')
    expect(workspace, 'the workspace module authors the zone (`gutter-zone`)').toContain('"gutter-zone"')
    expect(envelope, 'and the envelope does not').not.toContain("'gutter-zone'")
    expect(read('src/modules/demo/index.ts'), 'and the sample does not').not.toContain('"gutter-zone"')
    for (const id of ['gutter-head', 'gutter-body', 'gutter-target', 'inspector-head', 'inspector-body']) {
      // THE MODULE'S IDS ARE TS OBJECTS IN ITS BUILDERS (`css: { id: '…' }`), and the envelope's are JSON literals — the two
      // spellings are each file's own, so the check is per-spelling and the equality is the ROW.
      expect(workspace, `the workspace module authors \`${id}\``).toContain(`id: '${id}'`)
      expect(envelope, `and the envelope authors no node under it`).not.toContain(`id: '${id}'`)
      expect(envelope, `nor as JSON`).not.toContain(`"${id}"`)
    }
    for (const id of ['gutter-pane', 'gutter-grab', 'gutter-collapse', 'gutter-horizontal']) {
      expect(workspace, `the retired chrome \`${id}\` is authored by NO module`).not.toContain(`id: '${id}'`)
      expect(workspace, `nor as JSON`).not.toContain(`"${id}"`)
      expect(read('src/modules/demo/index.ts'), `nor by the sample`).not.toContain(`id: '${id}'`)
    }
  })

  it('M-28(iii) · THE CENSUS IS THE OWNER\'S FIGURE AND THE TABLE IS TOTAL OVER WHAT THE FOUNDATION STILL DECLARES', () => {
    // **THE FIGURE IS `theme-control`'S AND IS READ FROM ITS OWN LITERAL** (`D-26`, `D-43`): a copy here would be a second
    // authority. `76` = the 75 objects the previous head counted (32 of them the demo module\'s now) + the placeholder.
    const census = read('tests/theme-control.test.ts')
    expect(/const POST_CENSUS = 55\b/.test(census), 'the authored-object census is the re-read `55` (both panes\' chrome retired, `D-392`/`D-399`)').toBe(true)
    // **THE PLACEHOLDER'S TERM IS RETIRED WITH THE PLACEHOLDER** (`D-397`, D3): the stage's own id replaces it, and the term
    // stands at zero rather than being deleted, so the sum still names what it used to count.
    expect(/const DEMO_PLACEHOLDER_AUTHORED_DELTA = 0\b/.test(census), 'the placeholder term is zero and still named').toBe(true)
    // AND THE FOUNDATION'S PANE TABLES ARE TOTAL OVER ITS ONE PANE, WITH THE COMPOSED FALLBACK ONE LINE AWAY (`S-18`).
    const renderer = read('src/renderer/renderer.ts')
    for (const table of ['PANE_NODE_IDS', 'PANE_HEAD_IDS', 'PANE_BODY_IDS']) {
      expect(renderer, `${table} is still the foundation's table`).toContain(`const ${table}`)
    }
    expect(renderer, 'the lookups answer `composedPanes` for a module pane').toContain('composedPanes.get(paneId)')
  })

  it('M-28(iv) · THE LIVE COUNTS ARE THEIR INSTRUMENTS\' AND ARE NAMED, NOT RE-MEASURED HERE', () => {
    // **WHAT THIS ROW DOES NOT SEE, SAID PLAINLY** (`D-27`, brief §6): `AL-6` and `AL-7` count the menus turn's items and
    // roles through `provident.get_rendered_html` on the built bundle, and `AL-1`/`AL-2`/`AL-10` read the demo contents'
    // rendered pages. Those rows are `tests/e2e/app-layout/`, they are unmarked and gating, and this row would be a second
    // instrument over the same surface. What it CAN say is that the three rows the subtraction names exist and are live.
    const layout = read('tests/e2e/app-layout/app-layout.test.ts')
    for (const row of ['AL-1', 'AL-2', 'AL-6', 'AL-7', 'AL-10']) {
      expect(layout, `${row} stands in the app-layout battery`).toContain(row)
    }
  })
})
