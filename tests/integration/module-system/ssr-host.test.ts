// tests/integration/module-system/ssr-host.test.ts — **THE MAIN-SIDE SSR HOST** (`D-454`): a headless `Runtime` under the
// DOM shim, the same construction the Node battery host uses, so a module's MAIN half can resolve a live node handle
// instead of a permanently `null` member. UNMARKED and GATING (`D-40`).
import { describe, expect, it } from 'vitest'

import { createModuleExecutor } from '../../../src/main/modules/index.js'
import { createSsrHost } from '../../../src/main/ssr-host.js'
import { demoEnvelope } from '../../../src/shared/demo-envelope.js'
import { appVersion, type ModuleHost } from '../../../src/shared/module-contract.js'

const envelope = {
  template: {
    root: {
      type: 'div',
      css: { id: 'ssr-root' },
      children: [{ type: 'div', css: { id: 'ssr-probe' }, content: 'probe' }],
    },
  },
  content: [],
  clientConfig: { runInstantiation: true, runRendering: true },
}

const storeStub = () => ({
  listen: () => 'handle',
  register: () => undefined,
  removeListener: () => undefined,
  unlisten: () => undefined,
}) as never

describe('module-system · the main-side SSR host (`D-454`)', () => {
  it('SSR-1 · THE HOST RESOLVES ITS OWN NODE AND REFUSES A FOREIGN DESCRIPTOR OR AN ABSENT NODE', () => {
    const host = createSsrHost({ envelope })
    const descriptor = { kind: 'pane' as const, module: 'ssr-probe', template: 'pane-ssr', nodeId: 'ssr-probe' }
    const handle = host.nodeFor('ssr-probe', descriptor)
    expect(handle, 'the host’s own node resolves').not.toBe(null)
    expect(typeof handle?.tree.getNode, 'and carries the live tree read surface').toBe('function')
    expect(typeof handle?.clientAPI.apply, 'and the live clientAPI apply surface').toBe('function')
    expect(host.nodeFor('other-module', descriptor), 'a foreign module is refused').toBe(null)
    expect(host.nodeFor('ssr-probe', { ...descriptor, nodeId: 'absent' }), 'an absent node answers null').toBe(null)
  })

  it('SSR-3 · THE HOST CAN RENDER THE SAME GRAPH DOCUMENT WHEN ASKED, for a digital twin', () => {
    const host = createSsrHost()
    const census = host.render(demoEnvelope())
    expect(census.inTree, 'the shared authored document boots in the twin').toBeGreaterThan(0)
    const handle = host.nodeFor('demo', { kind: 'stage', module: 'demo', template: 'landing', nodeId: 'app-surface' })
    expect(handle, 'and its nodes resolve through the same host').not.toBe(null)
    expect(typeof handle?.clientAPI.apply, 'with a live clientAPI').toBe('function')
  })

  it('SSR-2 · A MAIN-HALF MODULE REACHES THE SSR HOST THROUGH `ctx.node`', () => {
    const host = createSsrHost({ envelope })
    const moduleHost: ModuleHost = {
      store: storeStub(),
      appVersion,
      sendRegistration: () => undefined,
      log: () => undefined,
      nodeFor: (module, descriptor) => host.nodeFor(module, descriptor),
    }
    const executor = createModuleExecutor(moduleHost)
    const source = JSON.stringify({
      name: 'ssr-probe',
      version: '1.0.0',
      capabilities: { tools: ['probe'] },
      entry: 'function (ctx) { ctx.tool("probe", function () { return ctx.node({ kind: "pane", module: "ssr-probe", template: "pane-ssr", nodeId: "ssr-probe" }) }) }',
    })
    const verdicts = executor.install({ kind: 'source', source })
    expect(verdicts[0]?.status, 'the module activates').toBe('installed')
    const answer = executor.invoke('module:ssr-probe.probe', undefined)
    expect(answer, 'the main half received the live handle, not null').not.toBe(null)
    expect(typeof (answer as { clientAPI?: { apply?: unknown } }).clientAPI?.apply, 'with the live clientAPI').toBe('function')
  })
})
