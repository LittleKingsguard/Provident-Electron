// tests/integration/renderer-wiring/stage-paint.test.ts — `M-20`, the row `S-20` files: the stage paint
// (`docs/L3/renderer-wiring/stage-paint.md` §2–§4). UNMARKED and GATING (`D-40`).
//
// WHY INTEGRATION (`D-324`): the seat, the action table and the reading are in-process facts. The booted rows are
// `M-2b`/`M-11`/`M-13`'s, filed at this step in `tests/e2e/module-channel/`; this row is the driver's own.
//
// **WHAT IT MEASURES.** That the action table is the ONLY door (a stage resolves through it or is refused by name), that
// ONE page shows at a time (exactly one `display: block` per paint and every other seat page `none`), that the paint is
// **command-shaped and mints nothing** (every command is a `state-slice` on `css.style`), and that a reading with no
// resolved stage leaves the landing/error arms exactly as they stood.
import { describe, expect, it } from 'vitest'

import type { TabsClientReading } from '../../../src/renderer/tabs-client.js'
import type { CapabilityRouter } from '../../../src/renderer/extensions.js'
import { composeStageTable, driveStageDisplay } from '../../../src/renderer/renderer.js'
import { TABS_ERROR_PAGE_ID, TABS_LANDING_PAGE_ID } from '../../../src/shared/demo-envelope.js'
import type { TabTemplateDeclaration } from '../../../src/shared/types.js'

interface Recorded {
  readonly kind?: string
  readonly node?: string
  readonly mutation?: readonly { readonly targetProp?: string; readonly value?: unknown }[]
}

/** A runtime that RECORDS the commands the paint issues — the only observable a node-less row has, and the one that makes
 *  "no mint" measurable rather than asserted. */
const recordingRuntime = (): { readonly runtime: never; readonly calls: Recorded[] } => {
  const calls: Recorded[] = []
  return {
    calls,
    runtime: { applyCommand: (command: Recorded) => { calls.push(command); return { status: 'applied' } } } as never,
  }
}

/** A router whose action table publishes exactly what the row says it does. */
const routerWith = (stages: readonly { readonly name: string; readonly answer: () => unknown }[]): CapabilityRouter =>
  ({ actions: () => stages.map((stage) => ({ module: 'fixture-module', name: stage.name, fn: stage.answer })) }) as unknown as CapabilityRouter

const template = (key: string, stage: string): TabTemplateDeclaration => ({ key, stage, label: `label of ${key}`, target: `target of ${key}` })

/** A committed reading with exactly one active row — the shape `driveStageDisplay` reads. */
const readingWith = (activeIds: readonly string[], rows: readonly { readonly id: string; readonly target: string; readonly active: boolean }[] = []): TabsClientReading =>
  ({ status: 'committed', order: rows.map((row) => row.id), landing: activeIds[0] ?? '', rows, witness: { landing: { activeIds }, error: {} } }) as unknown as TabsClientReading

describe('renderer-wiring · the stage paint (`S-20`, `docs/L3/renderer-wiring/stage-paint.md`)', () => {
  it('M-20(i) · THE ACTION TABLE IS THE ONLY DOOR AND ONE PAGE SHOWS — the template resolves its page and the seat\'s others hide', () => {
    const table = composeStageTable(routerWith([{ name: 'fixture-stage', answer: () => 'fixture-page' }]), [template('fixture-tab', 'fixture-stage')])
    expect(table.refused, 'a stage the action table publishes resolves').toEqual([])
    expect([...table.stages], 'and it answers the authored page\'s node id, held by the instant that composed it').toEqual([['fixture-tab', 'fixture-page']])

    const { runtime, calls } = recordingRuntime()
    const answer = driveStageDisplay(readingWith(['fixture-tab']), runtime)
    expect(answer.shown, 'the active tab\'s own template decides the page').toBe('fixture-page')
    const shown = calls.filter((call) => (call.mutation?.[0]?.value as string | undefined) === 'display: block')
    expect(shown.map((call) => call.node), 'EXACTLY ONE page shows — the seat invariant the two foundation pages already keep').toEqual(['fixture-page'])
    const hidden = calls.filter((call) => (call.mutation?.[0]?.value as string | undefined) === 'display: none').map((call) => call.node).sort()
    expect(hidden, 'and every other page in the seat hides: both foundation pages, and no page is hidden twice').toEqual([TABS_ERROR_PAGE_ID, TABS_LANDING_PAGE_ID].sort())
  })

  it('M-20(ii) · A MISS IS NAMED AND LEAVES THE FOUNDATION ARM STANDING — an unpublished stage is refused, and no paint is issued', () => {
    const table = composeStageTable(routerWith([]), [template('fixture-tab', 'nobody-publishes-this')])
    expect(table.stages.size, 'no stage is held for a name the action table does not publish').toBe(0)
    expect(table.refused, 'and the refusal names the template key and the rule').toEqual([{ subject: 'fixture-tab', reason: 'template-stage-unresolved' }])

    const { runtime, calls } = recordingRuntime()
    const answer = driveStageDisplay(readingWith(['fixture-tab']), runtime)
    expect(answer, 'a reading whose key holds no stage answers `null` and writes NOTHING — the landing/error arms stand').toEqual({ shown: null, status: null })
    expect(calls, 'and the row proves it by the command list, not by a captured string').toEqual([])
  })

  it('M-20(iii) · NO MINT — every command the paint issues is a `state-slice` on `css.style`, and no other kind is ever composed', () => {
    composeStageTable(routerWith([{ name: 'fixture-stage', answer: () => 'fixture-page' }]), [template('fixture-tab', 'fixture-stage')])
    const { runtime, calls } = recordingRuntime()
    driveStageDisplay(readingWith(['fixture-tab']), runtime)
    expect(calls.length, 'the seat is three pages here, so the paint is three commands').toBe(3)
    expect(calls.every((call) => call.kind === 'state-slice'), 'a mint would need a different command kind; there is none').toBe(true)
    expect(calls.every((call) => call.mutation?.length === 1 && call.mutation[0]?.targetProp === 'css.style'), 'and each writes the ONE display member').toBe(true)
  })

  it('M-20(v) — D-503: a runtime row’s own target is the shown page; a closed runtime row hides its page', () => {
    composeStageTable(routerWith([]), [])
    const { runtime, calls } = recordingRuntime()
    const runtimeRow = { id: 'my-module:doc-1', target: 'doc-page', active: true }
    const answer = driveStageDisplay(readingWith(['my-module:doc-1'], [runtimeRow]), runtime)
    expect(answer.shown, 'the row target is the page when no composed table names the row').toBe('doc-page')
    const shown = calls.filter((call) => (call.mutation?.[0]?.value as string | undefined) === 'display: block')
    expect(shown.map((call) => call.node), 'exactly one page shows').toEqual(['doc-page'])
    const hidden = calls.filter((call) => (call.mutation?.[0]?.value as string | undefined) === 'display: none').map((call) => call.node).sort()
    expect(hidden, 'and the foundation pages hide').toEqual([TABS_ERROR_PAGE_ID, TABS_LANDING_PAGE_ID].sort())
    calls.length = 0
    const closed = driveStageDisplay(readingWith([], []), runtime)
    expect(closed, 'a record with no active row decides no page').toEqual({ shown: null, status: null })
    expect(calls.filter((call) => call.node === 'doc-page' && call.mutation?.[0]?.value === 'display: none').length, 'but the closed runtime page is hidden').toBe(1)
  })

  it('M-20(iv) · A READING THAT IS NOT `committed`, OR NOT ONE ACTIVE ROW, PAINTS NOTHING — the arm `D-127` made load-bearing', () => {
    composeStageTable(routerWith([{ name: 'fixture-stage', answer: () => 'fixture-page' }]), [template('fixture-tab', 'fixture-stage')])
    const { runtime, calls } = recordingRuntime()
    expect(driveStageDisplay({ status: 'absent', reason: 'no-get-route' } as never, runtime), 'an absent reading is not a record').toEqual({ shown: null, status: null })
    expect(driveStageDisplay(readingWith(['fixture-tab', 'second-tab']), runtime), 'and two active rows decide nothing — the record\'s own witness refuses that state').toEqual({ shown: null, status: null })
    expect(calls, 'neither arm writes a byte').toEqual([])
  })
})
