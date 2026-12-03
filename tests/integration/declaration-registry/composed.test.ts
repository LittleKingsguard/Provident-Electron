// tests/integration/declaration-registry/composed.test.ts — the INTEGRATION battery `docs/L3/declaration-registry/design.md`
// §6 names beside the unit one: the composition over two carriers, a foundation id claimed by a module, a consumer that
// reads the registry instead of its literal, and the two realms' one projection. UNMARKED and GATING (`D-40`).
//
// WHY INTEGRATION: the registry is a pure function, so "integration" here means the CROSSING's rows — a carrier set as the
// census delivers it (`ModuleRecord.capabilities` by shape) composed with the FOUNDATION's own literals, which is the pair
// both realms hand (`ASM-DR-4`). No store, no boot: `tests/unit/declaration-registry/` owns the five functions alone, and
// this file owns their use together.
import { describe, expect, it } from 'vitest'

import { DECLARED_PANE_IDS, DECLARED_ZONE_IDS } from '../../../src/shared/view-shape.js'
import { TOOL_GROUP_IDS } from '../../../src/shared/types.js'
import { createRegistry, declarationsOf, type DeclarationCarrier } from '../../../src/shared/registry/index.js'

/** The foundation input both realms hand — `main.ts` and `renderer.ts` compose it from the same literals (`ASM-DR-4`). */
const FOUNDATION = { pane: DECLARED_PANE_IDS, zone: DECLARED_ZONE_IDS, group: TOOL_GROUP_IDS, tool: [], placeholder: [] } as const

/** One delivered census row, by the shape `declarationsOf` reads: the name and the declared surface. */
const carrier = (name: string, capabilities: Record<string, unknown>): DeclarationCarrier => ({ name, capabilities })

const composed = (...carriers: readonly DeclarationCarrier[]) => createRegistry(FOUNDATION, carriers.flatMap((row) => declarationsOf(row)))

describe('declaration-registry · the composed set over the crossing’s carriers', () => {
  it('M-6b · TWO MODULES DECLARING INTO ONE DOMAIN, IN ACTIVATION ORDER — the composed set is the foundation then the carriers', () => {
    const answer = composed(
      carrier('module-a', { panes: [{ paneId: 'pane-a1', head: 'a1-head', body: 'a1-body' }], tools: ['tool-a'] }),
      carrier('module-b', { panes: [{ paneId: 'pane-b1', head: 'b1-head', body: 'b1-body' }], tools: ['tool-b'] }),
    )
    expect(answer.refused, 'two lawful carriers are admitted whole').toEqual([])
    expect(answer.registry.declaredPaneIds(), 'the foundation first, then each carrier in the order handed').toEqual([
      ...DECLARED_PANE_IDS,
      'pane-a1',
      'pane-b1',
    ])
    expect(answer.registry.declaredTools(), 'and the tool domain composes the same way').toEqual(['tool-a', 'tool-b'])
  })

  it('M-6b(ii) · A MODULE CLAIMING ANOTHER MODULE\'S ID IS REFUSED BY NAME, and the set keeps what it admitted (`D-398`: the foundation declares no pane)', () => {
    // **THE FOUNDATION HAS NO PANE TO CLAIM SINCE `D-398`** — the inspector left with the demo module — so the collision the
    // registry judges is MODULE against MODULE, and it is the same arm: the first author wins, the second is refused BY NAME.
    const claimed = 'pane-shared'
    const answer = composed(
      carrier('first-author', { panes: [{ paneId: claimed, head: 'x-head', body: 'x-body' }] }),
      carrier('shadow', { panes: [{ paneId: claimed, head: 'y-head', body: 'y-body' }] }),
    )
    expect(answer.refused, 'the collision is a VALUE naming its subject, never a throw and never an override').toEqual([
      { status: 'refused', reason: 'declaration-duplicate', subject: claimed },
    ])
    expect(answer.registry.declaredPaneIds(), 'and the FIRST author\'s set stands').toEqual([...DECLARED_PANE_IDS, claimed])
  })

  it('M-6b(iii) · A CONSUMER READS THE REGISTRY, NOT ITS LITERAL — the module id is visible through the query', () => {
    // A consumer written against `DECLARED_PANE_IDS` would be blind to the module pane; one written against the registry
    // answers the composed set. The row models both, so the difference is named rather than assumed.
    const answer = composed(carrier('module-a', { panes: [{ paneId: 'pane-a1', head: 'a1-head', body: 'a1-body' }] }))
    const literalConsumer = (): readonly string[] => DECLARED_PANE_IDS
    const registryConsumer = (): readonly string[] => answer.registry.declaredPaneIds()
    expect(literalConsumer(), 'the literal consumer cannot see the module pane').not.toContain('pane-a1')
    expect(registryConsumer(), 'and the registry consumer does').toContain('pane-a1')
    // AND THE ACCESSOR PROJECTION IS THE QUERY ITSELF (`S-6`'s one-entry shape): a consumer reading one and a row reading
    // the other cannot describe two sets.
    expect(answer.registry.declaredZoneIds(), 'a domain with no module entries answers the foundation’s literal').toEqual([...DECLARED_ZONE_IDS])
  })

  it('M-6b(iv) · THE TWO REALMS’ ONE PROJECTION — the same foundation input and the same carriers answer the same five domains', () => {
    const carriers = [
      carrier('module-a', {
        panes: [{ paneId: 'pane-a1', head: 'a1-head', body: 'a1-body' }],
        zones: ['rail'],
        groups: [{ id: 'gx', label: 'gx', tools: ['tool-a'] }],
        tools: ['tool-a'],
        placeholders: ['module-list'],
      }),
    ]
    const main = createRegistry(FOUNDATION, carriers.flatMap((row) => declarationsOf(row)))
    const renderer = createRegistry(FOUNDATION, carriers.flatMap((row) => declarationsOf(row)))
    for (const domain of ['declaredPaneIds', 'declaredZoneIds', 'declaredGroups', 'declaredTools', 'declaredPlaceholders'] as const) {
      expect(renderer.registry[domain](), `${domain} is the SAME answer in both realms — one projection, one row`).toEqual(main.registry[domain]())
    }
    // AND THE PROJECTION IS `declarationsOf`'S OWN: the carrier's one entry per domain is what both composes read.
    expect(declarationsOf(carriers[0] as DeclarationCarrier).map((entry) => entry.domain).sort(), 'one entry per declared domain').toEqual([
      'group',
      'pane',
      'placeholder',
      'tool',
      'zone',
    ])
  })
})
