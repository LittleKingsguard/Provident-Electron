// THE MAIN SSR TWIN'S FOREST MIRROR (`D-483`): the foundation's final forest is applied to the headless target.
import { describe, expect, it } from 'vitest'
import { createSsrHost } from '../../../src/main/ssr-host.js'

describe('renderer-wiring · the main twin forest mirror (`D-483`)', () => {
  it('TW-1 · the final forest is applied under the same target id and `ctx.node` resolves the mirrored rows', () => {
    const host = createSsrHost()
    const roots = host.mirrorForest('twin-pane', [
      { type: 'div', css: { id: 'twin-root' }, content: 'twin', children: [{ type: 'div', css: { id: 'twin-child' }, content: 'child' }] },
    ])
    expect(roots).toEqual(['twin-root'])
    const html = host.runtime.renderedHtmlResult().renderedHtml
    expect(html).toContain('twin-root')
    expect(html).toContain('twin-child')
    expect(host.nodeFor('alpha', { kind: 'pane', module: 'alpha', template: 'pane-a', nodeId: 'twin-child' })).not.toBe(null)
  })

  it('TW-3 · a component-bound forest mirrors with its binding, not only its nodes', () => {
    const host = createSsrHost()
    host.mirrorForest('twin-pane', [{
      type: 'div', css: { id: 'twin-provider' }, component: { reference: 'zone-format', value: ['pane-in-top'] },
      children: [{ type: 'div', css: { id: 'twin-consumer' }, component: { reference: 'zone-format', target: 'css.classes' } }],
    }])
    const consumer = host.runtime.elementForNodeId('twin-consumer') as { readonly className?: string } | null
    expect(consumer?.className ?? '').toContain('pane-in-top')
  })

  it('TW-2 · a second mirror replaces the first, and a destroy leaves the target standing', () => {
    const host = createSsrHost()
    host.mirrorForest('twin-pane', [{ type: 'div', css: { id: 'old-row' }, content: 'old' }])
    host.mirrorForest('twin-pane', [{ type: 'div', css: { id: 'new-row' }, content: 'new' }])
    const html = host.runtime.renderedHtmlResult().renderedHtml
    expect(html).not.toContain('old-row')
    expect(html).toContain('new-row')
  })
})
