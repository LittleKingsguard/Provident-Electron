// tests/unit/renderer-wiring/render-descriptor.test.ts — **THE DECLARED STAGE PAGE'S DESCRIPTOR** (FR-23 §1, `D-585`). Authored
// after the `D-30` sweep: unmarked and gating. The pure mapping is driven in both stage spellings, beside the runtime-row arm
// and the pane arm, so the downstream's D-63 ("a declared page's apply emits no descriptor") has a falsifier.
import { describe, expect, it } from 'vitest'

import { descriptorFor } from '../../../src/renderer/render-descriptor.js'

const lookup = (options: { runtime?: { id: string; module: string } | null; pages?: Record<string, string>; owner?: string } = {}) => ({
  runtimeRow: () => options.runtime ?? null,
  heldStages: new Map(Object.entries(options.pages ?? { 'tab-a': 'stage-page-a' })),
  templateOwner: (key: string) => (key === 'tab-a' && (options.owner ?? 'alpha') === 'alpha' ? { owner: 'alpha' } : { owner: 'beta' }),
})

describe('renderer-wiring · the applied space resolves to its template (FR-23)', () => {
  it('RD-1 — a DECLARED stage page emits under its template in BOTH spellings (`stage` and `stage:<page>`)', () => {
    expect(descriptorFor('stage:stage-page-a', 'alpha', 'stage-page-a', lookup()), 'the explicit page id is the downstream’s spelling').toEqual({ kind: 'stage', template: 'tab-a' })
    expect(descriptorFor('stage', 'alpha', 'stage-page-a', lookup()), 'and the no-argument spelling still names the same template').toEqual({ kind: 'stage', template: 'tab-a' })
  })

  it('RD-3 — a page several templates share resolves to the AUTHORING owner’s declared key, never the first key in the table', () => {
    const shared = {
      runtimeRow: () => null,
      heldStages: new Map([['doc-current', 'stage-doc'], ['stage-runtime', 'stage-doc'], ['stage-doc', 'stage-doc']]),
      templateOwner: (key: string) => key === 'doc-current' ? { owner: 'astrographer-shell' } : { owner: 'provident-stage' },
      isRuntimeKey: (key: string) => key === 'stage-runtime',
    }
    expect(descriptorFor('stage:stage-doc', 'provident-stage', 'stage-doc', shared), 'the first key is another module’s; the author’s DECLARED key wins over its runtime sibling').toEqual({ kind: 'stage', template: 'stage-doc' })
    expect(descriptorFor('stage:stage-doc', 'astrographer-shell', 'stage-doc', shared), 'the other owner still resolves its own key').toEqual({ kind: 'stage', template: 'doc-current' })
  })

  it('RD-2 — a RUNTIME row wins its own template, a FOREIGN owner gets nothing, and a pane names its pane', () => {
    expect(descriptorFor('stage:runtime-page', 'alpha', 'runtime-page', lookup({ runtime: { id: 'row-9', module: 'alpha' } })), 'the runtime row is the template key').toEqual({ kind: 'stage', template: 'row-9' })
    expect(descriptorFor('stage:runtime-page', 'alpha', 'runtime-page', lookup({ runtime: { id: 'row-9', module: 'beta' } })), 'a runtime row of another module does not answer').toBe(null)
    expect(descriptorFor('stage:stage-page-a', 'beta', 'stage-page-a', lookup()), 'a declared page of another template does not answer').toBe(null)
    expect(descriptorFor('pane:pane-a', 'alpha', 'pane-a-body', lookup()), 'a pane space names its pane').toEqual({ kind: 'pane', template: 'pane-a' })
    expect(descriptorFor('mount:alpha-body', 'alpha', 'alpha-body', lookup()), 'an unrecognised space answers nothing').toBe(null)
  })
})
