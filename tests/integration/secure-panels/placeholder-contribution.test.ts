// tests/integration/secure-panels/placeholder-contribution.test.ts — `M-21`, the row `S-21` files: the placeholder
// contribution (`docs/L3/secure-panels/placeholder-contribution.md` §2–§5). UNMARKED and GATING (`D-40`).
//
// WHY INTEGRATION (`D-324`): the envelope, the contribution and the translated graph are one process's facts, and the
// pane's roster battery is `M-10`'s beside this file.
//
// **WHAT THIS ROW MEASURES, AND THE HALF IT DOES NOT.** It measures the MECHANISM the landing builds: a contribution under
// a pinned placeholder lands as children BEFORE the translation, a parent that is not a placeholder is a named skip, and
// the fill redefines nothing. **IT DOES NOT CLAIM THE APP's CALL SITE**: `SecurePanels` is constructed before the channel's
// first frame, so `main()` hands NO contributions at this landing and a post-boot fill has no composition instant in this
// graph — the page's §3 names that as owed, and no arm here pretends otherwise.
import { describe, expect, it } from 'vitest'

import { installShim, mountEl } from '../../../src/shared/dom-shim.js'
import { SecurePanels } from '../../../src/renderer/secure-panels.js'
import { paneRegistry } from './foundation-registry.js'
import type { GraphContribution } from '../../../src/shared/module-contract.js'

interface AuthoredNode {
  readonly content?: unknown
  readonly props?: { readonly id?: string }
  readonly css?: { readonly id?: string }
}

/** The pane's authored nodes, read off the supervisor — the only witness a node-less row has (the `M-10` instrument). */
const nodesOf = (panels: SecurePanels): AuthoredNode[] =>
  (panels as unknown as { supervisor: { allNodes(): AuthoredNode[] } }).supervisor.allNodes()

const idsOf = (panels: SecurePanels): string[] =>
  nodesOf(panels).map((node) => (typeof node.css?.id === 'string' ? node.css.id : node.props?.id)).filter((id): id is string => typeof id === 'string')

const withContributions = (contributions: readonly GraphContribution[]): SecurePanels => {
  installShim()
  return new SecurePanels(mountEl() as never, { registry: paneRegistry(), contributions })
}

/** One contributed forest: a marker node and a child carrying a handler of the MODULE's own (`S-21` arm (iv)'s claim). */
const fill = (parent: string, marker: string): GraphContribution => ({
  parent,
  nodes: [{
    type: 'div',
    css: { id: marker },
    props: { id: marker },
    children: [{ type: 'button', css: { id: `${marker}-act` }, props: { id: `${marker}-act` }, content: 'act', handlers: [{ name: 'fixture-act', event: 'click', body: 'function () { return "fixture" }' }] }],
  }],
})

describe('secure-panels · the placeholder contribution (`S-21`, `C-8`)', () => {
  it('M-21(i) · THE FILL LANDS UNDER A PINNED ID BEFORE THE TRANSLATION — and the control proves the landing is the contribution\'s', () => {
    const bare = idsOf(withContributions([]))
    const filled = idsOf(withContributions([fill('module-list', 'fixture-fill')]))
    expect(bare, 'the control: with no contribution the marker is absent').not.toContain('fixture-fill')
    expect(filled, 'with one it is IN THE TRANSLATED GRAPH — the merge ran before `translateLegacy`').toContain('fixture-fill')
    expect(filled, 'and its child came with it').toContain('fixture-fill-act')
    expect(filled.length - bare.length, 'the fill is an ADDITION and nothing else: exactly the two contributed nodes').toBe(2)
  })

  it('M-21(ii) · A PARENT THAT IS NOT A PLACEHOLDER IS A NAMED SKIP — an authored id outside the set adds nothing', () => {
    const bare = withContributions([])
    // `settings-pane` IS an authored node and is NOT one of `PLACEHOLDER_IDS`: the skip is the set's rule and not the walk's.
    const skipped = withContributions([fill('settings-pane', 'fixture-wrong')])
    expect(idsOf(skipped), 'nothing lands under a parent the fifth domain does not pin').not.toContain('fixture-wrong')
    // **AN ADDITION MOVES A COUNT, WHICH IS WHY THIS ONE ARM COUNTS**: the engine mints instance-scoped wire ids
    // (`preempt-node-…`), so no by-name comparison across two constructions is available — and for "nothing was added" the
    // node count is exactly the instrument that bites.
    expect(idsOf(skipped).length, 'and the graph is otherwise unchanged — no node was added by the skipped fill').toBe(idsOf(bare).length)
    // AND A PLACEHOLDER ID THAT NO AUTHORED NODE CARRIES IS THE SAME CLASS: the walk finds nothing and says so.
    const orphan = withContributions([fill('no-such-region', 'fixture-orphan')])
    expect(idsOf(orphan), 'a pinned id absent from the envelope adds nothing either').not.toContain('fixture-orphan')
    expect(idsOf(orphan).length, 'and its count is the envelope\'s own').toBe(idsOf(bare).length)
  })

  it('M-21(iii) · THE FILL REDEFINES NOTHING — the placeholder\'s own `content` is what the pane authored, before and after', () => {
    const contentOf = (panels: SecurePanels, id: string): unknown => nodesOf(panels).find((node) => node.css?.id === id || node.props?.id === id)?.content
    const before = contentOf(withContributions([]), 'module-list')
    const after = contentOf(withContributions([fill('module-list', 'fixture-fill')]), 'module-list')
    expect(after, 'the module adds children; the id\'s own content is the pane\'s paint\'s (`ASM-PC-3`, `D-129`)').toBe(before)
  })

  it('M-21(iv) · THE SECOND INSTANT — a post-boot fill re-composes the document, and the rebuilt graph is live', async () => {
    const panels = withContributions([])
    expect(idsOf(panels), 'the control: nothing of the late fill stands').not.toContain('fixture-late')
    const answer = panels.fillPlaceholders([fill('module-list', 'fixture-late')])
    expect(answer.seated, 'the fill seats the pinned parent it named').toEqual(['module-list'])
    expect(answer.skipped, 'and skips nothing').toEqual([])
    expect(idsOf(panels), 'the contributed node is IN THE TRANSLATED GRAPH after the second instant').toContain('fixture-late')
    // **THE COST IS STRUCTURAL AND THE ROW DOES NOT PRETEND TO A NUMBER** (`CH-48`): the Supervisor is REPLACED, so the
    // pane's history (undo, condense) does not survive a fill — the engine's depth after a rebuild is the rebuild's own acts,
    // not the operator's. What the row CAN measure is that the rebuilt graph is LIVE: a toggle still dispatches after it.
    expect(typeof panels.journalDepth(), 'the depth is the rebuilt graph\'s, and no assertion is made about its value').toBe('number')
    await panels.dispatch('toggle:read')
    // AND A SECOND FILL RE-MERGES THE WHOLE SET: a skip for a parent outside the pinned four is named, and the first
    // fill's node is still there (one authority over the document, `D-129`).
    const again = panels.fillPlaceholders([fill('settings-pane', 'fixture-wrong')])
    expect(again.skipped, 'a parent outside the set is named by the same rule the constructor uses').toEqual(['settings-pane'])
    expect(idsOf(panels), 'and the earlier fill survives the second one').toContain('fixture-late')
  })
})
