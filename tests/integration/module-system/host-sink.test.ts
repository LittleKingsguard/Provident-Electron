// tests/integration/module-system/host-sink.test.ts — `M-29`, the row `D-330` files: **THE ACTIVATION SINK**
// (`ModuleHost.onActivationChanged`). UNMARKED and GATING (`D-40`). GRAIN: INTEGRATION (`D-324`) — the executor, a host
// with a counting sink and the host's store in one process; the transport's re-publication is `mcp-surface`'s own row
// (`published-set.test.ts` drives `syncPublishedTools` directly), and the composition's wiring is `main.ts`'s one line.
//
// **WHAT THIS ROW MEASURES**: every act that changes the activator set announces ONCE — an install's activations, a
// `deactivate` — so the published surface can follow at its own instant; a host with NO sink stays lawful; and a sink
// that THROWS is the host's own failure, contained, never losing the act it reports.
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, describe, expect, it } from 'vitest'

import { createModuleExecutor } from '../../../src/main/modules/index.js'
import type { ModuleHost } from '../../../src/shared/module-contract.js'
import type { StoreSurface } from '../../../src/shared/module-contract.js'

const dirs: string[] = []
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true })
})

/** The host's store surface, narrowed to the verbs an activation touches — a module with NO listeners and NO entry calls
 *  none of them, so an empty object is the honest double for this row's modules. */
const store = {} as unknown as StoreSurface

const source = (name: string): string => JSON.stringify({ name, version: '1.0.0', capabilities: {} })

const hostWith = (sink?: () => void): ModuleHost & { readonly lines: string[] } => {
  const lines: string[] = []
  return {
    lines,
    store,
    appVersion: () => '0.0.0',
    sendRegistration: () => undefined,
    log: (line) => { lines.push(line) },
    ...(sink === undefined ? {} : { onActivationChanged: sink }),
  }
}

describe('module-system · the activation sink (`D-330`)', () => {
  it('M-29(i) · AN INSTALL ANNOUNCES ONCE, AND A DEACTIVATE ANNOUNCES ONCE — the set moves at its own instant', () => {
    let announced = 0
    const executor = createModuleExecutor(hostWith(() => { announced += 1 }))
    expect(executor.install({ kind: 'source', source: source('alpha') })[0]?.status, 'the module activates').toBe('installed')
    expect(announced, 'the install announcement: ONE per act, after the set stands').toBe(1)
    expect(executor.activations().map((entry) => entry.name), 'and the set it announced holds the module').toEqual(['alpha'])
    expect(executor.deactivate('alpha').status).toBe('deactivated')
    expect(announced, 'the deactivation is the second announcement').toBe(2)
    expect(executor.activations(), 'and the set it announced is empty').toEqual([])
    // **A NO-OP DEACTIVATION ANNOUNCES NOTHING**: nothing moved, so nothing is republished.
    expect(executor.deactivate('alpha').status).toBe('no-op')
    expect(announced, 'no set moved, so no announcement').toBe(2)
  })

  it('M-29(ii) · A HOST WITH NO SINK IS LAWFUL — the node fixtures and the demo construct one', () => {
    const executor = createModuleExecutor(hostWith())
    expect(executor.install({ kind: 'source', source: source('beta') })[0]?.status).toBe('installed')
    expect(executor.activations().map((entry) => entry.name)).toEqual(['beta'])
  })

  it('M-29(iii) · A SINK THAT THROWS IS THE HOST\'S OWN — contained, logged, and the act STANDS', () => {
    const host = hostWith(() => { throw new Error('the transport refused the re-publication') })
    const executor = createModuleExecutor(host)
    expect(executor.install({ kind: 'source', source: source('gamma') })[0]?.status, 'the sink cannot lose the activation').toBe('installed')
    expect(executor.activations().map((entry) => entry.name), 'the module stands').toEqual(['gamma'])
    expect(host.lines.some((line) => line.startsWith('activation-sink-threw')), 'and the failure is NAMED on the host\'s own channel').toBe(true)
  })
})
