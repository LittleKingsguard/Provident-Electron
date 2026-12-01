// tests/integration/producing-runtime/css-style-boundary.test.ts — **`AN-51` ANSWERED AT `0.6.2`** (`D-353`): a managed
// `css.style` write with an OBJECT now lands as CSS TEXT, because the engine normalises at the css STATE boundary
// (`Node.compileLocal`'s merge) instead of at one route. The host's D-203 workaround (CSS text everywhere) is unchanged
// and still lawful — a string is byte-identical, which is the acceptance the filing asked for.
//
// WHAT IS DRIVEN: the REAL `Runtime` over the DOM shim and a two-node envelope; `renderedHtml()` is the adapter's own
// output, so a green here is the DOM the app would show, not the engine's state alone. The reverse/legacy export still
// carries the slice LAYER's raw object (the release declares the layer/state split); this row reads the STATE and the DOM
// and says so.
import { beforeAll, describe, expect, it } from 'vitest'

import { installShim, mountEl } from '../../../src/shared/dom-shim.js'
import { Runtime } from '../../../src/renderer/runtime.js'
import type { LegacyInitialData } from 'provident-ssr'

beforeAll(() => installShim())

const envelope = (): LegacyInitialData => ({
  template: {
    root: {
      type: 'div',
      props: { id: 'boundary-root' },
      children: [{ type: 'div', css: { id: 'boundary-target' }, props: { id: 'boundary-target' }, content: '' }],
    },
  },
  content: [],
  clientConfig: { runInstantiation: true, runRendering: true },
})

const runtimeWithTarget = (): Runtime => new Runtime({ mount: mountEl() as never, envelope: envelope() as never })

describe('producing-runtime · the css.style state boundary (`AN-51`, `0.6.2`)', () => {
  it('an OBJECT write lands as CSS TEXT — the answer is `applied` and the rendered attribute carries the declarations', () => {
    const runtime = runtimeWithTarget()
    const answer = runtime.applyCommand({
      kind: 'state-slice',
      node: 'boundary-target',
      mutation: [{ targetProp: 'css.style', mode: 'replace', value: { display: 'none', height: '40px' } }],
    })
    expect(answer.status, 'the write still reports success — and now it is true').toBe('applied')
    // THE STATE: the node's own `css.style` is text, which is the invariant the release enforces at ONE boundary.
    const state = runtime.nodeState('boundary-target') as unknown as { states: Array<{ css?: { style?: unknown } }> }
    expect(state.states[0]?.css?.style, 'the state boundary serialised the object').toBe('display: none; height: 40px;')
    // THE DOM: the adapter is a pure consumer and paints what the state carries — the declarations are in the HTML.
    const html = (runtime as unknown as { renderedHtml(): string }).renderedHtml()
    expect(html, 'the object write reached the rendered surface (D-203 measured the empty attribute it used to leave)').toContain('display: none')
    expect(html).toContain('height: 40px')
  })

  it('a STRING write is byte-identical — the host’s D-203 spelling is unchanged by the fix', () => {
    const runtime = runtimeWithTarget()
    runtime.applyCommand({
      kind: 'state-slice',
      node: 'boundary-target',
      mutation: [{ targetProp: 'css.style', mode: 'replace', value: 'display: block; height: 40px' }],
    })
    const state = runtime.nodeState('boundary-target') as unknown as { states: Array<{ css?: { style?: unknown } }> }
    expect(state.states[0]?.css?.style, 'a string is never re-serialised').toBe('display: block; height: 40px')
    expect((runtime as unknown as { renderedHtml(): string }).renderedHtml()).toContain('display: block')
  })
})
