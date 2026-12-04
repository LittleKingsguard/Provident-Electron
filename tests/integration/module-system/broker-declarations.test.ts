// tests/integration/module-system/broker-declarations.test.ts — **THE BROKER'S DECLARATIONS, ADMITTED AND CARRIED**
// (Stage 0, `D-366`/`D-367`/`D-369`). UNMARKED and GATING (`D-40`).
//
// WHAT IS DRIVEN: the REAL `admitRequests`, `admitConstraints` and `createModuleExecutor` over a stub host and a stub
// store; the REAL `registrationFrame` composition through an install. No live boot, no Electron, no network.
//
// THE SPLIT THIS FILE MEASURES: the readers (`tests/unit/module-broker/grammar.test.ts`) keep a row BY SHAPE; the
// admission here holds the RELATIONAL facts — a request names a declared tool, an own constraint reference names a
// declaration, a foreign one names a required module, an id is unique — and the executor refuses a GRAPH WITH A CYCLE
// before the resolver sees it. **NOTHING ROUTES YET**: the frame carries the declarations and the realm reads none.
import { describe, expect, it } from 'vitest'

import { admitConstraints, admitRequests } from '../../../src/main/modules/admission.js'
import { createModuleExecutor } from '../../../src/main/modules/index.js'
import type { LoadedModule } from '../../../src/main/modules/loader.js'
import type { ModuleHost, StoreSurface } from '../../../src/shared/module-contract.js'
import type { ModuleManifest } from '../../../src/shared/types.js'

const loaded = (manifest: ModuleManifest): LoadedModule =>
  ({ manifest, origin: 'source', text: JSON.stringify(manifest) })

const manifestOf = (extra: Partial<ModuleManifest>): ModuleManifest =>
  ({ name: 'probe', version: '1.0.0', capabilities: {}, ...extra })

/** The four store verbs `activate`/`withdraw` reach on this path; every other member is not exercised here. */
const storeStub = (): StoreSurface => ({
  listen: () => 'handle',
  register: () => undefined,
  removeListener: () => undefined,
  unlisten: () => undefined,
} as unknown as StoreSurface)

const hostOf = (received: unknown[]): ModuleHost => ({
  store: storeStub(),
  appVersion: () => '0.0.0',
  sendRegistration: (frame) => { received.push(frame) },
  log: () => undefined,
})

describe('requests — a page-callable tool is a declared tool and nothing else', () => {
  it('B-1 · a request that names a declared tool is admitted', () => {
    const module = loaded(manifestOf({ capabilities: { tools: ['search'], requests: [{ tool: 'search', retryable: true }] } }))
    expect(admitRequests(module)).toEqual({ ok: true })
  })

  it('B-2 · a request naming an undeclared tool is `request-undeclared`, by name', () => {
    const module = loaded(manifestOf({ capabilities: { tools: ['search'], requests: [{ tool: 'write' }] } }))
    expect(admitRequests(module)).toEqual({ ok: false, reason: 'request-undeclared', subject: 'write' })
  })

  it('B-3 · one tool named twice is ONE refusal, and a full `module:<n>.<t>` spelling is read bare', () => {
    expect(admitRequests(loaded(manifestOf({
      capabilities: { tools: ['search'], requests: [{ tool: 'search' }, { tool: 'search' }] },
    })))).toEqual({ ok: false, reason: 'request-malformed', subject: 'search' })
    expect(admitRequests(loaded(manifestOf({
      capabilities: { tools: ['search'], requests: [{ tool: 'module:probe.search' }] },
    })))).toEqual({ ok: true })
  })
})

describe('constraints — one row is one edge, and a foreign edge needs `requires`', () => {
  const withListener = (constraint: { id: string; target: string; after?: string; transform?: string; onMissing?: 'block' | 'fire'; onFailure?: 'block' | 'fire' }): LoadedModule =>
    loaded(manifestOf({
      capabilities: {
        listeners: [
          { address: ['slot'], client: 'a' },
          { address: ['slot'], client: 'd' },
        ],
        constraints: [constraint],
      },
    }))

  it('B-4 · an own `after` edge naming a declared listener is admitted', () => {
    expect(admitConstraints(withListener({ id: 'd-after-a', target: 'module:probe#d', after: 'module:probe#a' })))
      .toEqual({ ok: true })
  })

  it('B-5 · a duplicate id is `constraint-duplicate`, an unknown own handle `constraint-unknown`', () => {
    const twice = loaded(manifestOf({
      capabilities: {
        listeners: [{ address: ['slot'], client: 'd' }],
        constraints: [
          { id: 'one', target: 'module:probe#d', after: 'module:probe#d' },
          { id: 'one', target: 'module:probe#d', after: 'module:probe#d' },
        ],
      },
    }))
    expect(admitConstraints(twice)).toEqual({ ok: false, reason: 'constraint-duplicate', subject: 'one' })
    expect(admitConstraints(withListener({ id: 'x', target: 'module:probe#d', after: 'module:probe#missing' })))
      .toEqual({ ok: false, reason: 'constraint-unknown', subject: 'x:module:probe#missing' })
  })

  it('B-6 · a foreign handle is `constraint-unrequired` unless the owner is in `requires`, in which case it is admitted', () => {
    const foreign = withListener({ id: 'b-before-a', target: 'module:other#d', after: 'module:probe#a' })
    expect(admitConstraints(foreign)).toEqual({ ok: false, reason: 'constraint-unrequired', subject: 'b-before-a:module:other#d' })
    const required: LoadedModule = {
      ...foreign,
      manifest: {
        ...foreign.manifest,
        requires: { modules: [{ name: 'other', versionRange: '^1.0.0' }] },
      },
    }
    expect(admitConstraints(required)).toEqual({ ok: true })
  })

  it('B-7 · a reference that names no module at all is `constraint-malformed`', () => {
    expect(admitConstraints(withListener({ id: 'x', target: 'probe#d', after: 'module:probe#a' })))
      .toEqual({ ok: false, reason: 'constraint-malformed', subject: 'x:probe#d' })
  })
})

describe('constraints — two transformers on one target need an order', () => {
  it('B-10 — an unordered pair of transformers is `constraint-ambiguous`; an `after` path between them is admitted', () => {
    const ambiguous = loaded(manifestOf({
      capabilities: {
        listeners: [
          { address: ['slot'], client: 'd' },
          { address: ['slot'], client: 'e' },
          { address: ['slot'], client: 'f' },
        ],
        constraints: [
          { id: 'by-e', target: 'module:probe#d', transform: 'module:probe#e' },
          { id: 'by-f', target: 'module:probe#d', transform: 'module:probe#f' },
        ],
      },
    }))
    expect(admitConstraints(ambiguous)).toEqual({
      ok: false,
      reason: 'constraint-ambiguous',
      subject: 'module:probe#d:by-e:by-f',
    })
    const ordered = loaded(manifestOf({
      capabilities: {
        listeners: [
          { address: ['slot'], client: 'd' },
          { address: ['slot'], client: 'e' },
          { address: ['slot'], client: 'f' },
        ],
        constraints: [
          { id: 'by-e', target: 'module:probe#d', transform: 'module:probe#e' },
          { id: 'f-after-e', target: 'module:probe#f', after: 'module:probe#e' },
          { id: 'by-f', target: 'module:probe#d', transform: 'module:probe#f' },
        ],
      },
    }))
    expect(admitConstraints(ordered), 'e before f makes the pair lawful').toEqual({ ok: true })
  })
})

describe('the registration frame carries the three declaration sets', () => {
  it('B-8 · one install sends ONE frame: the policies under their own handles, and both admitted sets verbatim', () => {
    const received: unknown[] = []
    const executor = createModuleExecutor(hostOf(received))
    const verdicts = executor.install({
      kind: 'source',
      source: JSON.stringify({
        name: 'frame-probe',
        version: '1.0.0',
        client: 'function (ctx) { void ctx }',
        entry: 'function (ctx) { ctx.tool("probe", function () { return 1 }) }',
        capabilities: {
          tools: ['probe'],
          listeners: [
            { address: ['slot'], client: 'a' },
            { address: ['slot'], client: 'd', policy: { timeoutMs: 25, retries: 2 } },
          ],
          constraints: [{ id: 'd-after-a', target: 'module:frame-probe#d', after: 'module:frame-probe#a' }],
          requests: [{ tool: 'probe', retryable: true }],
        },
      }),
    })
    expect(verdicts.map((verdict) => verdict.status)).toEqual(['installed'])
    expect(received).toHaveLength(1)
    expect(received[0]).toEqual({
      module: 'frame-probe',
      client: 'function (ctx) { void ctx }',
      tools: ['probe'],
      policies: [{ handle: 'module:frame-probe#d', policy: { timeoutMs: 25, retries: 2 } }],
      constraints: [{ id: 'd-after-a', target: 'module:frame-probe#d', after: 'module:frame-probe#a' }],
      requests: [{ tool: 'probe', retryable: true }],
    })
  })
})

describe('the graph is checked before the resolver sees a delivery', () => {
  it('B-9 · a self-cycle is `constraint-cycle` at the install gate, so no module with a cycle is activated', () => {
    const executor = createModuleExecutor(hostOf([]))
    const verdicts = executor.install({
      kind: 'source',
      source: JSON.stringify({
        name: 'cycle-probe',
        version: '1.0.0',
        client: 'function (ctx) { void ctx }',
        capabilities: {
          listeners: [{ address: ['slot'], client: 'd' }],
          constraints: [{ id: 'self', target: 'module:cycle-probe#d', after: 'module:cycle-probe#d' }],
        },
      }),
    })
    expect(verdicts.map((verdict) => verdict.status)).toEqual(['rejected'])
    expect(verdicts[0]?.reason).toBe('constraint-cycle: self')
  })
})
