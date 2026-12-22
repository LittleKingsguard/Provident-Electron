// tests/e2e/layout-paint/layout-paint.test.ts — **THE PAINT RECEIPT'S BATTERY** (`D-605`, FR-28): a consumer can measure
// that a LAYOUT DRIVE happened, on the app's own rendered surface, through one monotonic property the paint writes on the
// app root. The rows are `LP-1` and `LP-2`; they name no L1 row, because the receipt is the foundation's instrument and the
// design table this release reads is `docs/guides/services.md`'s lifecycle and `D-605`'s ruling, not a new L1 contract row.
//
// WHAT THE SUBJECT IS. The layout drive re-derives the same figures from the same record (the pane sizes are pinned), so a
// paint that runs is INVISIBLE in the markup: no attribute changes, no geometry moves. `D-605` rules that the drive writes
// `data-tile-layout="<n>"` on `APP_ROOT_ID` (`app-surface`) at its ENTRY, before any idempotent write, and only when it is
// actually driven. **THE VERSION GATE IS PART OF THE RULE** (`renderer.ts`'s `reDriveModuleShapePaints`): a delivery whose
// panes/zones did not move never reaches the drive, so a tabs-only delivery is NOT a layout turn and the receipt stands.
//
// THE TWO ROWS. `LP-1` writes a zone's `size` (a view-record family write at `host:'realm'`): the layout version moves, the
// drive runs, the receipt moves — and the page-display decision stays the per-page one. `LP-2` writes the tabs record: the
// tabs paint runs, the layout drive does not, and the receipt is unchanged over a bounded window. **THE PAIR IS THE POINT**:
// a receipt that moved on everything would prove nothing, and a receipt that moved on nothing would be a deleted row.
//
// THE HARNESS IS THE EXTRACTED SPAWNING BATTERY'S (`AN-20`): the host-wide live-boot lock, the reap with a zero proof, the
// artifact ensure, the bounded waits, the scratch profile and the stdio transport. One boot, held under the lock, reaped and
// proved gone before the profile goes (`D-74`, `D-94`). A `DISPLAY` is a prerequisite and never a skip (D-30, D-40).

import { rmSync } from 'node:fs'

import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Client } from '@modelcontextprotocol/sdk/client/index.js'
import {
  ROW_MS, asObject, boot, call, liveBootReleases, livePids, makeProfile, reap, scratchProfiles, sleep, str, type Boot,
} from '../harness/live-boot.js'

/** The app root's authored id — the element the receipt stands on (`APP_ROOT_ID`, `src/shared/demo-envelope.ts`). */
const APP_ROOT = 'app-surface'
/** The one property this battery reads (`D-605`). */
const RECEIPT = 'data-tile-layout'

let booted: Boot | null = null

beforeAll(async () => {
  booted = await boot(makeProfile('layout-paint'))
}, ROW_MS)

afterAll(async () => {
  let failure: Error | null = null
  if (booted !== null) {
    try {
      await booted.stop()
    } catch (error) {
      failure = error instanceof Error ? error : new Error(String(error))
    }
    booted = null
  }
  // THE INVARIANT IN `D-74`'S ORDER, WITH NOTHING SILENT: the reap report is the zero proof, the profiles go after it, and
  // the host-wide lock is released whatever this file measured.
  const report = reap([...scratchProfiles], [...livePids])
  for (const dir of scratchProfiles.splice(0)) {
    try {
      rmSync(dir, { recursive: true, force: true })
    } catch {
      /* best effort; the report below is the guarantee */
    }
  }
  for (const release of liveBootReleases.splice(0)) {
    try {
      release()
    } catch {
      /* a release that threw has still run its own removal */
    }
  }
  if (failure !== null) throw failure
  if (report.survivors.length > 0) {
    throw new Error(
      `layout-paint teardown: ${report.survivors.length} process(es) SURVIVED ${report.passes} SIGKILL sweep(s):\n` +
        report.survivors.map((row) => `  pid ${row.pid} (ppid ${row.ppid}) ${row.args}`).join('\n'),
    )
  }
})

const client = (): Client => {
  if (booted === null) {
    throw new Error('PREREQUISITE ERROR — no boot stands: `beforeAll` did not reach a handshake (D-74). This is a RED and never a skip.')
  }
  return booted.client
}

// ---- the rendered surface, and the receipt off it ---------------------------------------------------------
interface HtmlReading { html: string; truncated: boolean }
async function renderedHtml(): Promise<HtmlReading> {
  const answer = await call(client(), 'provident.get_rendered_html', {})
  const value = asObject(answer.value)
  const rendered = typeof value?.['renderedHtml'] === 'string' ? (value['renderedHtml'] as string) : ''
  const preview = typeof value?.['preview'] === 'string' ? (value['preview'] as string) : ''
  return { html: rendered !== '' ? rendered : preview, truncated: value?.['truncated'] === true }
}
/** **THE ONE ELEMENT'S OPENING TAG** — an attribute read scoped to the tag that carries the id, never a document-wide
 *  first match (the authored ids are not unique across runtime pages, `D-504`). */
function tagOf(html: string, id: string): string | null {
  const at = html.indexOf(`id="${id}"`)
  if (at < 0) return null
  const start = html.lastIndexOf('<', at)
  const end = html.indexOf('>', at)
  return start < 0 || end < 0 ? null : html.slice(start, end + 1)
}
/** The receipt, or `-1` when the app root or the property is absent. A missing property is a RED, never a zero. */
function turnOf(html: string): number {
  const tag = tagOf(html, APP_ROOT)
  if (tag === null) return -1
  const found = new RegExp(`\\b${RECEIPT}="([0-9]+)"`, 'u').exec(tag)
  return found === null ? -1 : Number(found[1])
}
/** THE SETTLED TURN: two consecutive reads that agree and are a number. A boot's own drives are still landing when the
 *  handshake resolves, so a row that took the first read would measure the boot, not its own act. */
async function settledTurn(): Promise<number> {
  let last = -1
  for (let poll = 0; poll < 60; poll += 1) {
    const reading = await renderedHtml()
    expect(reading.truncated, 'LP PREREQUISITE — the rendered answer must carry the PAGE, or an absence is the server’s guard.').toBe(false)
    const turn = turnOf(reading.html)
    if (turn > 0 && turn === last) return turn
    last = turn
    await sleep(100)
  }
  throw new Error(`LP PREREQUISITE — no layout receipt (the app root read ${String(last)}); a receipt that never stands cannot be moved.`)
}
/** The tabs record, in the shape `TabsRecordRow` declares: two rows, the landing active, the second inactive with no
 *  `error` witness (the stage stays on the landing page — this row's subject is the DELIVERY, not the switch). */
function tabsRecord(): Record<string, unknown> {
  const at = new Date().toISOString()
  return {
    landing: { id: 'landing', label: 'landing', target: 'tabs-landing-page', active: true, lastActiveAt: at },
    second: { id: 'second', label: 'second', target: 'tabs-error-page', active: false, lastActiveAt: at },
    order: ['landing', 'second'],
  }
}
/** ONE `provident.data.write` at a realm-resident root (`D-359`: `zones`, `theme`, `drag` and `tabs` are the realm's). */
async function writeAt(path: string[], tier: 'file' | 'mem' | 'temp', value: unknown) {
  return call(client(), 'provident.data.write', { path: [...path], tier, value, host: 'realm' })
}
const statusOfWrite = (answer: { value: unknown }): string | null => {
  const value = asObject(answer.value)
  return typeof value?.['status'] === 'string' ? (value['status'] as string) : null
}

describe('layout-paint — the receipt a consumer can measure (D-605, FR-28)', () => {
  it('LP-1 — a layout delivery moves `data-tile-layout` on the app root: the drive that re-derives identical figures still leaves evidence', async () => {
    const before = await settledTurn()
    const write = await writeAt(['zones', 'bottom', 'size'], 'mem', 41)
    expect(
      statusOfWrite(write),
      `LP-1 PREREQUISITE — the zone family write must COMMIT before a drive can follow it: \`data.write(['zones','bottom','size'])\` answered ${write.text}`,
    ).toBe('committed')
    // THE DRIVE FOLLOWS THE VIEW DELIVERY; A BOUNDED RE-READ IS THE ROW'S OWN TURN (a delivery is not the caller's turn).
    let after = before
    for (let poll = 0; poll < 60 && after <= before; poll += 1) {
      await sleep(100)
      after = turnOf((await renderedHtml()).html)
    }
    expect(
      after,
      `LP-1 — the receipt must MOVE after a layout delivery: it read ${String(before)} before the zone write and ${String(after)} after it over the bound.`,
    ).toBeGreaterThan(before)
    // AND THE PAINT'S OWN DECISION IS THE PER-PAGE ONE (`D-81`): the landing page stands, and no second page was asked for.
    const html = (await renderedHtml()).html
    const landing = tagOf(html, 'tabs-landing-page')
    expect(landing, 'LP-1 — the landing page must still stand after the drive it accompanied (the per-page decision).').not.toBe(null)
    expect(landing ?? '', 'LP-1 — the landing page is shown by the one active row that targets it.').not.toContain('display: none')
  })

  it('LP-2 — a tabs-only delivery is NOT a layout drive: the receipt stands over a bounded window (the version gate)', async () => {
    const before = await settledTurn()
    const write = await writeAt(['tabs'], 'file', tabsRecord())
    expect(
      statusOfWrite(write),
      `LP-2 PREREQUISITE — the tabs record must commit for its delivery to be the one this row watches: ${write.text}`,
    ).toBe('committed')
    // THE TABS PAINT RUNS; THE LAYOUT DRIVE MUST NOT. THE WINDOW IS BOUNDED AND THE MAXIMUM IS READ, so a single late drive
    // cannot pass as "the first poll missed it".
    let seen = before
    for (let poll = 0; poll < 12; poll += 1) {
      await sleep(100)
      seen = Math.max(seen, turnOf((await renderedHtml()).html))
    }
    expect(
      seen,
      `LP-2 — the version gate is part of the rule (\`D-605\`): a tabs-only delivery moved the receipt from ${String(before)} to ${String(seen)}, so the receipt is naming every delivery and not a layout drive.`,
    ).toBe(before)
  })
})
