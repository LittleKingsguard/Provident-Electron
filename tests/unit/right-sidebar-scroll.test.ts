// tests/unit/right-sidebar-scroll.test.ts — **THE RIGHT SIDEBAR'S SCROLL IS VERTICAL ONLY** (`D-556`).
//
// This is a SOURCE pin, stated as one: the behaviour is CSS layout and its live measurement is the rendered window in
// `strata/records/right-sidebar-scroll.md` (the before/after screenshots and the painted inline styles). The rows here keep
// the three declarations from drifting out of the sheet: the sidebar body never opens a horizontal lane, the zone's
// perpendicular axis is hidden, and the menus' INNER wrapper — not only the host's slot — is the column that stacks the
// names in a rail.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const sheet = readFileSync(new URL('../../src/renderer/index.html', import.meta.url), 'utf8')

/** The declaration block whose selector list begins at `selector` (the first `{` after it, through its matching `}`). */
function blockOf(selector: string): string {
  const at = sheet.indexOf(selector)
  if (at < 0) throw new Error(`the sheet carries no rule at ${JSON.stringify(selector)}`)
  const open = sheet.indexOf('{', at)
  const close = sheet.indexOf('}', open)
  return sheet.slice(open + 1, close)
}

describe('the right sidebar scrolls on one axis only (D-556)', () => {
  it('RS-1 — the sidebar ZONE hides its perpendicular axis, so a wide child cannot open a horizontal lane across the pane', () => {
    const zone = blockOf('#left, #right {')
    expect(zone).toContain('overflow-x: hidden')
    expect(zone).toContain('flex-direction: column')
  })

  it('RS-2 — the sidebar BODY is a vertical scroller: the pane\'s height is never spent on a horizontal scrollbar', () => {
    const body = blockOf('.pane-in-left > .pane-body,\n    .pane-in-right > .pane-body {')
    expect(body).toContain('overflow-x: hidden')
    expect(body).toContain('flex-direction: column')
  })

  it('RS-3 — the menus INNER wrapper is the column that stacks the names; the host slot alone is not enough', () => {
    const wrapper = blockOf('.pane-in-left > .pane-body > #menus-body,')
    expect(wrapper).toContain('display: flex')
    expect(wrapper).toContain('flex-direction: column')
    const chip = blockOf('.pane-in-left > .pane-body > #menus-body > .menus-menu,')
    expect(chip).toContain('flex: 0 0 auto')
  })

  it('RS-4 — a sidebar pane grows to its content (one scroller, the ZONE) and a window resize re-drives the plan', () => {
    const renderer = readFileSync(new URL('../../src/renderer/renderer.ts', import.meta.url), 'utf8')
    expect(renderer, 'the record figure is a floor, not a nested scrollport').toContain("style['min-height'] = 'max-content'")
    expect(renderer, 'the resize turn is registered').toContain("window.addEventListener('resize'")
    expect(renderer, 'and it re-plans at the new viewport').toContain('reDriveTileLayout(getModuleClient().shape())')
  })
})
