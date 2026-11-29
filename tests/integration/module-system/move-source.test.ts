// tests/integration/module-system/move-source.test.ts — `M-30`, the row `D-331` files: **THE EXECUTOR'S MOVE SOURCE**
// (`docs/L3/module-system/activation.md` §3's missing event) and **ACTIVATION BY CLASSIFICATION** (`S-24`). UNMARKED and
// GATING (`D-40`). GRAIN: INTEGRATION (`D-324`) — the executor, its admitted/active sets and the facts all in one process.
//
// **WHAT THIS ROW MEASURES**: a module whose co-effect names a provider is INSTALLED AND INACTIVE until the provider is
// active; installing the provider activates it in the same call; withdrawing the provider deactivates it; and a chain
// re-resolves to its fixpoint. `resolveMove`/`applyMove` are `M-24`'s; this row is the SOURCE that raises them.
import { describe, expect, it } from 'vitest'

import { createModuleExecutor } from '../../../src/main/modules/index.js'
import type { ModuleHost, StoreSurface } from '../../../src/shared/module-contract.js'

const store = {} as unknown as StoreSurface

const host = (): ModuleHost => ({
  store,
  appVersion: () => '0.0.0',
  sendRegistration: () => undefined,
  log: () => undefined,
})

const plain = (name: string): string => JSON.stringify({ name, version: '1.0.0', capabilities: {} })
const needs = (name: string, provider: string): string =>
  JSON.stringify({ name, version: '1.0.0', capabilities: {}, coeffects: { modules: [{ name: provider, versionRange: '1.0.0' }] } })

const names = (executor: ReturnType<typeof createModuleExecutor>): string[] =>
  executor.activations().map((entry) => entry.name).sort()

describe('module-system · the move source (`D-331`)', () => {
  it('M-30(i) · A DEPENDENT IS INSTALLED AND INACTIVE UNTIL ITS PROVIDER IS ACTIVE, THEN ACTIVATES IN THE SAME CALL', () => {
    const executor = createModuleExecutor(host())
    expect(executor.install({ kind: 'source', source: needs('beta', 'alpha') })[0]?.status, 'the dependent installs').toBe('installed')
    expect(names(executor), 'but it is NOT active: its co-effect is unsatisfied').toEqual([])
    expect(executor.inactive(), 'and the census projection names it (`D-337`, `AN-42`)').toEqual(['beta'])
    // THE PROVIDER ARRIVES — and the dependent activates from the move the install raises.
    expect(executor.install({ kind: 'source', source: plain('alpha') })[0]?.status).toBe('installed')
    expect(names(executor), 'the provider and its dependent are active, in the resolver\'s order').toEqual(['alpha', 'beta'])
  })

  it('M-30(ii) · WITHDRAWING THE PROVIDER DEACTIVATES THE DEPENDENT, AND RE-INSTALLING IT RE-ACTIVATES IT FROM THE ADMITTED MANIFEST', () => {
    const executor = createModuleExecutor(host())
    executor.install({ kind: 'source', source: plain('alpha') })
    executor.install({ kind: 'source', source: needs('beta', 'alpha') })
    expect(names(executor)).toEqual(['alpha', 'beta'])
    expect(executor.deactivate('alpha').status).toBe('deactivated')
    expect(names(executor), 'the dependent follows its provider down').toEqual([])
    // **THE MANIFEST SURVIVED THE WITHDRAWAL**: re-installing the provider re-activates the dependent WITHOUT a second
    // install of it (`ASM-AC-2`: the admitted set keeps the manifest; activation is `activate`).
    expect(executor.install({ kind: 'source', source: plain('alpha') })[0]?.status).toBe('installed')
    expect(names(executor), 'and the dependent follows it back up').toEqual(['alpha', 'beta'])
  })

  it('M-30(iii) · A CHAIN RE-RESOLVES TO ITS FIXPOINT — gamma follows beta follows alpha', () => {
    const executor = createModuleExecutor(host())
    executor.install({ kind: 'source', source: needs('gamma', 'beta') })
    executor.install({ kind: 'source', source: needs('beta', 'alpha') })
    expect(names(executor), 'nothing is active without the root').toEqual([])
    executor.install({ kind: 'source', source: plain('alpha') })
    expect(names(executor), 'one install walks the chain').toEqual(['alpha', 'beta', 'gamma'])
    executor.deactivate('alpha')
    expect(names(executor), 'and one withdrawal walks it back').toEqual([])
  })

  it('M-30(v) · THE TWO SOURCES THE EXECUTOR CANNOT OBSERVE — `reclassify()` follows a group or a declaration move', () => {
    // A host whose FACTS are mutable: the gate's enabled groups and the registry's declared panes are the app's, and their
    // moves are the two sources `main.ts` wires (the `security.set` handler and the census recomposition).
    const facts = { groups: [] as string[], panes: [] as string[] }
    const executor = createModuleExecutor({
      ...host(),
      facts: () => ({
        modules: [],
        addresses: [],
        panes: [...facts.panes],
        groups: [...facts.groups],
        placeholders: [],
      }),
    })
    executor.install({ kind: 'source', source: JSON.stringify({ name: 'gated', version: '1.0.0', capabilities: {}, coeffects: { groups: ['code'], panes: ['pane-x'] } }) })
    expect(names(executor), 'both provisions are off, so the module is admitted and INACTIVE').toEqual([])
    facts.groups.push('code')
    executor.reclassify()
    expect(names(executor), 'the group is ON but the pane is not declared — still inactive').toEqual([])
    facts.panes.push('pane-x')
    executor.reclassify()
    expect(names(executor), 'both provisions stand — the module activates with no install').toEqual(['gated'])
    facts.groups.length = 0
    executor.reclassify()
    expect(names(executor), 'the gate loses the group — the module deactivates').toEqual([])
    // AND A SETTLE COSTS NOTHING: re-classifying an unmoved set performs no change.
    executor.reclassify()
    expect(names(executor), 'a no-change re-classification leaves the set as it stands').toEqual([])
  })

  it('M-30(iv) · THE SETS ARE SPLIT — an admitted-inactive module is not a published activation', () => {
    const executor = createModuleExecutor(host())
    executor.install({ kind: 'source', source: needs('beta', 'alpha') })
    expect(executor.activations(), 'the inactive dependent publishes nothing').toEqual([])
    expect(executor.invoke('module:beta.any', {}), 'and its tools are not callable').toMatchObject({ status: 'refused', reason: 'tool-unknown' })
  })
})
