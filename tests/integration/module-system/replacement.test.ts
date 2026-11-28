// tests/integration/module-system/replacement.test.ts — `M-25`, the row `S-25` files: component-scoped replacement
// (`docs/L3/module-system/replacement.md` §2–§5). UNMARKED and GATING (`D-40`).
//
// WHY INTEGRATION (`D-324`): the runtime, a contribution and a withdrawal are one process's facts — and this row drives the
// REAL `Runtime`, so the arm that matters (the old forest ABSENT and the new one standing) is measured on a document and not
// on a recording.
//
// **THE BOUND IS STATED AND NOT TESTED** (`M-25(iv)`): a COMPILED subtree's replacement has no inverse in the package, and a
// row that asserted a behaviour for it would be testing the package's silence as if it were ours (`H-1` discharged the
// re-emit, `D-314`). No arm below compiles.
import { describe, expect, it } from 'vitest'

import { installShim, mountEl } from '../../../src/shared/dom-shim.js'
import { demoEnvelope } from '../../../src/shared/demo-envelope.js'
import { Runtime } from '../../../src/renderer/runtime.js'
import type { CapabilityRouter } from '../../../src/renderer/extensions.js'
import { replaceModule } from '../../../src/renderer/renderer.js'
import type { GraphContribution } from '../../../src/shared/module-contract.js'

/** One contributed forest with a single id-bearing node under a real authored parent — `pane-inspector`, the `top` zone's
 *  other pane since `S-26` moved `pane-menus` into its module (a fixture naming a moved node's address is a fixture that
 *  tests the absence, not the composition). */
const forest = (id: string): GraphContribution => ({
  parent: 'pane-inspector',
  nodes: [{ type: 'div', css: { id }, props: { id } }],
})

/** A router whose contribution list is the NEW forest — the shape `registerModule` leaves behind after an update. */
const routerOver = (module: string, contribution: GraphContribution): CapabilityRouter =>
  ({ contributions: () => [{ module, contribution }], actions: () => [], modules: () => [module], fire: () => ({ status: 'refused' }) }) as unknown as CapabilityRouter

const boot = (): Runtime => {
  installShim()
  const runtime = new Runtime({ mount: mountEl() as never, envelope: demoEnvelope() })
  runtime.bootstrap()
  return runtime
}

const idsOf = (runtime: Runtime): string[] => runtime.listTargets().nodes.map((node) => node.propsId ?? node.cssId).filter((id): id is string => typeof id === 'string')

describe('module-system · component-scoped replacement (`S-25`, `C4` (iv))', () => {
  it('M-25(i) · WITHDRAW THEN COMPOSE — the previous forest\'s id is ABSENT and the new one stands, measured on the document', () => {
    const runtime = boot()
    // THE PREVIOUS FOREST, composed the way a first frame composes it.
    runtime.contribute([forest('fixture-old')])
    expect(idsOf(runtime), 'the control: the first forest stands').toContain('fixture-old')
    // THE REPLACEMENT: the same module, its previous ids named by the router's own answer.
    const answer = replaceModule(runtime, routerOver('fixture-module', forest('fixture-new')), 'fixture-module', ['fixture-old'])
    const ids = idsOf(runtime)
    expect(ids, 'the OLD id left the document — withdraw ran before the new forest merged').not.toContain('fixture-old')
    expect(ids, 'and the NEW one stands — a compose-first implementation would have SKIPPED it on the retained id check').toContain('fixture-new')
    expect(answer.withdrawn, 'the answer names the withdrawn ids beside the added ones (`D-70`: one answer, both halves)').toEqual(['fixture-old'])
    expect(answer.added, 'and the added').toEqual(['fixture-new'])
  })

  it('M-25(ii) · ONE MODULE\'S IDS AND NO OTHER\'S — a second module\'s nodes are untouched by the first\'s replacement', () => {
    const runtime = boot()
    runtime.contribute([forest('fixture-first'), forest('fixture-second')])
    expect(idsOf(runtime).filter((id) => id.startsWith('fixture-')).sort(), 'both stand before the replacement').toEqual(['fixture-first', 'fixture-second'])
    replaceModule(runtime, routerOver('fixture-module', forest('fixture-replaced')), 'fixture-module', ['fixture-first'])
    const held = idsOf(runtime).filter((id) => id.startsWith('fixture-')).sort()
    expect(held, 'the other module\'s id is not a casualty of this one\'s replacement — the "component-scoped" claim').toEqual(['fixture-replaced', 'fixture-second'])
  })

  it('M-25(iii) · A FIRST INSTALL IS THE SAME CALL WITH NO WITHDRAWAL — one entry point, two cases, both halves in the answer', () => {
    const runtime = boot()
    const first = replaceModule(runtime, routerOver('fixture-module', forest('fixture-only')), 'fixture-module', [])
    expect(first.withdrawn, 'no previous forest, so nothing was withdrawn — and the member is PRESENT as an empty list, never absent').toEqual([])
    expect(first.added, 'and the composition is the ordinary install').toEqual(['fixture-only'])
    expect(idsOf(runtime), 'which stands').toContain('fixture-only')
  })
})
