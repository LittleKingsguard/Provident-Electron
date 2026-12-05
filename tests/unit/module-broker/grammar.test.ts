// tests/unit/module-broker/grammar.test.ts — **THE BROKER'S GRAMMAR** (Stage 0, `D-369`): the pure readers, their bounds,
// the name table, and the global cycle finder. UNMARKED and GATING (`D-40`).
//
// WHAT THIS ROW IS: the shapes `src/shared/module-broker.ts` declares are DATA, and every fact below is read off them
// by a pure call — no store, no transport, no boot. **The parse/admission split is the subject**: a malformed member is
// DROPPED by the reader (`D-12a`), and the relational checks that need the manifest live in `admission.ts` (its own
// battery). **NOTHING HERE ROUTES ANYTHING**; the broker's first delivery is Stage 1's.
import { describe, expect, it } from 'vitest'

import {
  BROKER_EVENTS,
  BROKER_LIMITS,
  findConstraintCycle,
  handleOwner,
  readConstraintDeclaration,
  readDeliveryPolicy,
  readRequestDeclaration,
  replyEvent,
  toolEvent,
  type ConstraintDeclaration,
} from '../../../src/shared/module-broker.js'

describe('the policy reader — kept by shape and bounds, or dropped whole', () => {
  it('G-1 · a full lawful policy round-trips, and unknown members are not carried', () => {
    const policy = readDeliveryPolicy({ timeoutMs: 25, retries: 2, retryIntervalMs: 5, once: true, priority: -3, extra: 'ignored' })
    expect(policy).toEqual({ timeoutMs: 25, retries: 2, retryIntervalMs: 5, once: true, priority: -3 })
    expect(Object.keys(policy ?? {})).toEqual(['timeoutMs', 'retries', 'retryIntervalMs', 'once', 'priority'])
  })

  it('G-2 · every bound is the limit and one past it is a DROPPED policy, not a coerced number', () => {
    expect(readDeliveryPolicy({ timeoutMs: BROKER_LIMITS.timeoutMs.max })).toEqual({ timeoutMs: 60_000 })
    expect(readDeliveryPolicy({ timeoutMs: BROKER_LIMITS.timeoutMs.max + 1 })).toBeUndefined()
    expect(readDeliveryPolicy({ timeoutMs: 0 })).toBeUndefined()
    expect(readDeliveryPolicy({ timeoutMs: 1.5 })).toBeUndefined()
    expect(readDeliveryPolicy({ retries: BROKER_LIMITS.retries.max })).toEqual({ retries: 5 })
    expect(readDeliveryPolicy({ retries: 6 })).toBeUndefined()
    expect(readDeliveryPolicy({ retryIntervalMs: 0 })).toEqual({ retryIntervalMs: 0 })
    expect(readDeliveryPolicy({ retryIntervalMs: 10_001 })).toBeUndefined()
    expect(readDeliveryPolicy({ priority: BROKER_LIMITS.priority.min })).toEqual({ priority: -10 })
    expect(readDeliveryPolicy({ priority: 11 })).toBeUndefined()
  })

  it('G-3 · a wrong type drops the WHOLE policy, so the listener keeps the default and no half-policy stands', () => {
    expect(readDeliveryPolicy({ timeoutMs: 5, once: 'yes' })).toBeUndefined()
    expect(readDeliveryPolicy({ timeoutMs: '5' })).toBeUndefined()
    expect(readDeliveryPolicy({})).toBeUndefined()
    expect(readDeliveryPolicy(null)).toBeUndefined()
    expect(readDeliveryPolicy([])).toBeUndefined()
  })
})

describe('the constraint reader — one edge, after XOR transform', () => {
  it('G-4 · an `after` row and a `transform` row are each kept whole', () => {
    expect(readConstraintDeclaration({ id: 'e1', target: 'module:a#d', after: 'module:a#c' }))
      .toEqual({ id: 'e1', target: 'module:a#d', after: 'module:a#c' })
    expect(readConstraintDeclaration({ id: 'e2', target: 'module:a#d', transform: 'module:b#e', onFailure: 'fire' }))
      .toEqual({ id: 'e2', target: 'module:a#d', transform: 'module:b#e', onFailure: 'fire' })
  })

  it('G-5 · both, neither, an empty id/target, or a bad switch drops the ROW and keeps the module', () => {
    expect(readConstraintDeclaration({ id: 'e', target: 'module:a#d', after: 'module:a#c', transform: 'module:b#e' })).toBeUndefined()
    expect(readConstraintDeclaration({ id: 'e', target: 'module:a#d' })).toBeUndefined()
    expect(readConstraintDeclaration({ id: '', target: 'module:a#d', after: 'module:a#c' })).toBeUndefined()
    expect(readConstraintDeclaration({ id: 'e', target: '', after: 'module:a#c' })).toBeUndefined()
    expect(readConstraintDeclaration({ id: 'e', target: 'module:a#d', after: 'module:a#c', onMissing: 'skip' })).toBeUndefined()
    expect(readConstraintDeclaration({ id: 'e', target: 'module:a#d', after: 'module:a#c', onFailure: 1 })).toBeUndefined()
  })
})

describe('the request reader — one declared tool, retryable only when stated', () => {
  it('G-6 · a row keeps the tool, and `retryable: true` only when it is exactly the boolean', () => {
    expect(readRequestDeclaration({ tool: 'search' })).toEqual({ tool: 'search' })
    expect(readRequestDeclaration({ tool: 'search', retryable: false })).toEqual({ tool: 'search' })
    expect(readRequestDeclaration({ tool: 'search', retryable: true })).toEqual({ tool: 'search', retryable: true })
    expect(readRequestDeclaration({ tool: '' })).toBeUndefined()
    expect(readRequestDeclaration({ tool: 'search', retryable: 'true' })).toBeUndefined()
    expect(readRequestDeclaration(undefined)).toBeUndefined()
  })
})

describe('the name table and the handle owner', () => {
  it('G-7 · control events are `provident.*`, a call is `module:<n>.<t>`, and its reply is that name plus `:reply`', () => {
    expect(BROKER_EVENTS).toEqual({
      turn: 'provident.turn',
      registration: 'provident.registration',
      store: 'provident.store',
      storage: 'provident.storage',
      render: 'provident.render',
      delivery: 'provident.delivery',
      log: 'provident.log',
    })
    expect(toolEvent('a', 'search')).toBe('module:a.search')
    expect(replyEvent('module:a.search')).toBe('module:a.search:reply')
  })

  it('G-8 · the owner is read from the handle prefix, and a handle that names no module answers null', () => {
    expect(handleOwner('module:alpha#d')).toBe('alpha')
    expect(handleOwner('module:alpha.search')).toBe('alpha')
    expect(handleOwner('alpha#d')).toBeNull()
    expect(handleOwner('provident.turn')).toBeNull()
  })
})

describe('the cycle finder — the graph is global and its answer is the rows on the cycle', () => {
  const row = (module: string, constraint: ConstraintDeclaration): { module: string; constraint: ConstraintDeclaration } => ({ module, constraint })

  it('G-9 · a DAG has no cycle, and a diamond is not one', () => {
    const graph = [
      row('a', { id: '1', target: 'module:a#d', after: 'module:a#a' }),
      row('a', { id: '2', target: 'module:a#d', after: 'module:a#b' }),
      row('a', { id: '3', target: 'module:a#d', after: 'module:a#c' }),
      row('b', { id: '4', target: 'module:a#d', transform: 'module:b#e' }),
      row('b', { id: '5', target: 'module:b#e', after: 'module:a#a' }),
      row('b', { id: '6', target: 'module:b#e', after: 'module:a#b' }),
    ]
    expect(findConstraintCycle(graph)).toBeNull()
  })

  it('G-10 · a self-edge is a cycle, and it answers the row that closes it', () => {
    const self = row('a', { id: 'loop', target: 'module:a#d', after: 'module:a#d' })
    expect(findConstraintCycle([self])).toEqual([self])
  })

  it('G-11 · a cycle across TWO modules answers both rows, so each declarer can be refused and named', () => {
    const first = row('a', { id: 'a-before-b', target: 'module:b#e', after: 'module:a#d' })
    const second = row('b', { id: 'b-before-a', target: 'module:a#d', after: 'module:b#e' })
    const found = findConstraintCycle([first, second])
    expect(found).not.toBeNull()
    expect(new Set((found ?? []).map((entry) => entry.constraint.id))).toEqual(new Set(['a-before-b', 'b-before-a']))
    expect(new Set((found ?? []).map((entry) => entry.module))).toEqual(new Set(['a', 'b']))
  })

  it('G-12 · an edge whose endpoints are not on a cycle answers null', () => {
    const graph = [
      row('a', { id: 'tail', target: 'module:a#d', after: 'module:a#a' }),
      row('b', { id: 'into-a', target: 'module:a#a', after: 'module:b#e' }),
    ]
    expect(findConstraintCycle(graph)).toBeNull()
  })
})
