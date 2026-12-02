// tests/integration/renderer-wiring/pane-focus.test.ts — `F-1`/`F-2`/`F-3`, Stage C's focus (`D-391`, FR-07 item 3):
// the template's state, ONE focused pane, no family and no `focusable` opt-in. UNMARKED and GATING (`D-40`).
//
// WHY INTEGRATION (`D-324`): the subject is a MEMBER and a MARK over a composed census plus the element/event pair the wiring
// installs — one process's facts. **AND WHY NOT `AL-19`**: no MCP route moves DOM focus (`provident.dispatch` runs a node's
// handler, `code.*` edits the envelope, and a driver envelope tears the graph down — `AN-46`), so a rendered `focusin` cannot
// be driven from outside the page; this row fires the very listeners the wiring attached, which is the exact seam.
import { afterEach, describe, expect, it } from 'vitest'

import { installShim, mountEl } from '../../../src/shared/dom-shim.js'
import { demoEnvelope } from '../../../src/shared/demo-envelope.js'
import { Runtime } from '../../../src/renderer/runtime.js'
import type { CapabilityRouter } from '../../../src/renderer/extensions.js'
import {
  blurPane,
  composePaneCensus,
  composePaneTemplates,
  focusPane,
  focusedPaneId,
  forgetComposedPane,
  installPaneFocus,
  nodeIdForPane,
} from '../../../src/renderer/renderer.js'
import type { PaneDeclaration } from '../../../src/shared/types.js'

/** The shim element's own listener table: the row fires the listeners the wiring attached, and nothing else. */
interface Firable {
  readonly listeners?: Record<string, Array<(event: unknown) => void>>
}
const fire = (element: unknown, type: string, event: unknown = {}): number => {
  const held = (element as Firable | null | undefined)?.listeners?.[type] ?? []
  for (const handler of [...held]) handler(event)
  return held.length
}
/** The mark ON THE NODE — the host container's `props['is-focused']`, read the way the paint's own turn reads it. */
const markOf = (runtime: Runtime, paneId: string): unknown => {
  const nodeId = nodeIdForPane(paneId)
  if (nodeId === null) return undefined
  // **THE MARK IS READ WHERE THE SHEET READS IT: THE ELEMENT'S ATTRIBUTE** (`state-slice` applies through the adapter, and
  // `nodeState` answers the authored base — the same reading `AL-16` takes of `status` from the rendered markup).
  const element = runtime.elementForNodeId(nodeId) as unknown as { readonly attrs?: Record<string, unknown> } | null
  return element?.attrs?.['is-focused']
}

const boot = (): Runtime => {
  installShim()
  const runtime = new Runtime({ mount: mountEl() as never, envelope: demoEnvelope() })
  runtime.bootstrap()
  return runtime
}

/** ONE content-only pane composed into an ALREADY-BOOTED runtime — the census is process-wide, so two panes are two calls on
 *  ONE runtime (each needs its own router: the census reads the module's own records). */
const composePane = (runtime: Runtime, paneId: string): void => {
  const head = { type: 'div', css: { id: `${paneId}-head` }, props: { id: `${paneId}-head` } }
  const body = { type: 'div', css: { id: `${paneId}-body` }, props: { id: `${paneId}-body` } }
  const records = [
    { module: `focus-${paneId}`, contribution: { parent: `title-slot-${paneId}`, nodes: [head] } },
    { module: `focus-${paneId}`, contribution: { parent: `body-slot-${paneId}`, nodes: [body] } },
  ]
  const router = { contributions: () => records, actions: () => [], modules: () => [`focus-${paneId}`] } as unknown as CapabilityRouter
  const declaration: PaneDeclaration = { paneId, zone: 'top', head: `${paneId}-head`, body: `${paneId}-body` }
  composePaneTemplates(runtime, router, [{ module: `focus-${paneId}`, pane: declaration }])
  runtime.contribute(records.map((record) => record.contribution))
  composePaneCensus(router, [{ module: `focus-${paneId}`, pane: declaration }])
}

afterEach(() => {
  // THE MEMBER IS MODULE-LEVEL: a row that leaves it set would hand the next row a focus it never wrote.
  forgetComposedPane('pane-focus-a')
  forgetComposedPane('pane-focus-b')
})

describe('renderer-wiring · the template\'s focus (`D-391`, FR-07 item 3)', () => {
  it('F-1 — ONE FOCUSED PANE: a focusin marks its container, a second pane\'s clears the first, and `focusout` clears only to the OUTSIDE', () => {
    // **ONE RUNTIME AND TWO PANES**: the member is module-level and the census is process-wide, but the ELEMENTS are the
    // runtime's — so both panes are composed into ONE document, which is the only tree the pair can be installed over.
    const runtime = boot()
    composePane(runtime, 'pane-focus-a')
    composePane(runtime, 'pane-focus-b')
    const installed = installPaneFocus(runtime)
    expect(installed.attached, 'both composed panes carry the pair').toBe(2)
    expect(focusedPaneId(), 'nothing is focused before a focus event').toBe(null)
    const containerA = runtime.elementForNodeId('pane-focus-a')
    const containerB = runtime.elementForNodeId('pane-focus-b')
    expect(fire(containerA, 'focusin'), 'the pair the wiring installed is the one this row fires').toBe(1)
    expect(focusedPaneId(), 'the focused member is the pane whose container heard it').toBe('pane-focus-a')
    expect(markOf(runtime, 'pane-focus-a'), 'and its container carries `is-focused`').toBe('true')
    expect(markOf(runtime, 'pane-focus-b'), 'while the other carries nothing').toBe(undefined)
    fire(containerB, 'focusin')
    expect(focusedPaneId(), 'a second pane\'s focus MOVES the member').toBe('pane-focus-b')
    expect(markOf(runtime, 'pane-focus-a'), 'and the first mark is cleared — one pane at a time').toBe(undefined)
    expect(markOf(runtime, 'pane-focus-b')).toBe('true')
    // **THE NON-NULL TARGET, IN A REALM WITHOUT `contains`**: this shim carries no ancestry test (its own no-new-surface rows
    // forbid one), so the move's relation is UNMEASURABLE and the mark stands — the stated absence, not a guessed blur
    // (`D-127`). The real DOM HAS `contains`, and the branch there is the inside/outside pair the wiring states.
    fire(containerB, 'focusout', { relatedTarget: runtime.elementForNodeId('pane-head-pane-focus-b') })
    expect(focusedPaneId(), 'an unjudgeable focus move does not clear the pane').toBe('pane-focus-b')
    // THE OUTSIDE ARM: null, or a node the container does not hold, is the clear.
    fire(containerB, 'focusout', { relatedTarget: null })
    expect(focusedPaneId(), 'and a focusout to nothing clears the member').toBe(null)
    expect(markOf(runtime, 'pane-focus-b'), 'and the mark with it').toBe(undefined)
  })

  it('F-2 — THE WITHDRAWAL CLEARS IT: a focused pane the census forgets leaves no member and no mark', () => {
    const runtime = boot()
    composePane(runtime, 'pane-focus-a')
    installPaneFocus(runtime)
    fire(runtime.elementForNodeId('pane-focus-a'), 'focusin')
    expect(focusedPaneId()).toBe('pane-focus-a')
    forgetComposedPane('pane-focus-a')
    expect(focusedPaneId(), 'the pane\'s entry leaving the census clears the member').toBe(null)
    expect(nodeIdForPane('pane-focus-a'), 'and the lookup answers its stated null').toBe(null)
  })

  it('F-3 — A PANE WITH NO CONTAINER IS NOT MARKED: the act refuses and the previous pane keeps its focus', () => {
    const runtime = boot()
    composePane(runtime, 'pane-focus-a')
    installPaneFocus(runtime)
    fire(runtime.elementForNodeId('pane-focus-a'), 'focusin')
    focusPane(runtime, 'pane-nobody')
    expect(focusedPaneId(), 'an unresolvable pane cannot take the focus from a marked one').toBe('pane-focus-a')
    blurPane(runtime, 'pane-nobody')
    expect(focusedPaneId(), 'and a blur from a non-focused pane changes nothing').toBe('pane-focus-a')
    blurPane(runtime, 'pane-focus-a')
    expect(focusedPaneId(), 'while the focused pane\'s own blur clears it').toBe(null)
  })
})
