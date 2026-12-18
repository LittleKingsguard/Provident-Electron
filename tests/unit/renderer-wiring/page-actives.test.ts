// tests/unit/renderer-wiring/page-actives.test.ts — **A PAGE IS SHOWN WHEN ANY ROW TARGETING IT IS ACTIVE** (D-81, `D-592`).
// The downstream measured four rows sharing one page (`stage-doc`) and a per-row display drive where the last INACTIVE row
// hid a page the active row was showing, on every layout paint. This row pins the grouping the layout drive now uses.
import { describe, expect, it } from 'vitest'

import { pageActivesOf } from '../../../src/renderer/tabs-client.js'
import type { TabsRecordRow } from '../../../src/shared/types.js'

const row = (id: string, target: string, active: boolean): TabsRecordRow => ({ id, target, active } as TabsRecordRow)

describe('tabs-client · the page-active grouping (D-81)', () => {
  it('PA-1 — several rows on one page: active wins over later inactive rows, and a no-target row is skipped', () => {
    const actives = pageActivesOf([
      row('stage-doc', 'stage-doc', true),
      row('stage-runtime', 'stage-doc', false),
      row('doc-current', 'stage-doc', false),
      row('landing', 'tabs-landing-page', false),
      row('blank', '', true),
    ])
    expect(actives.get('stage-doc'), 'one active row keeps the shared page shown').toBe(true)
    expect(actives.get('tabs-landing-page'), 'a page with only inactive rows is hidden').toBe(false)
    expect(actives.has(''), 'an empty target never becomes a page').toBe(false)
    expect([...actives.keys()].sort(), 'one entry per page, not per row').toEqual(['stage-doc', 'tabs-landing-page'])
  })
})
