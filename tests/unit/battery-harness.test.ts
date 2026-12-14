// tests/unit/battery-harness.test.ts — **FR-20 P3: ONE SKELETON, AND A MISSING CAPABILITY FAILS** (`D-540`).
//
// The declaration is a claim about what ran: transport/dom/guard each have a closed vocabulary, a malformed declaration is
// refused at declare time, and the post-hoc check names every disagreement. `waitFor` is the one polling helper; a timeout
// is a NAMED failure.
import { describe, expect, it } from 'vitest'

// @ts-expect-error — a plain .mjs tool, outside the TS graph; the row exercises it as a consumer would.
import { assertCapabilities, capabilityViolation, declareCapabilities, TRANSPORTS, DOMS, GUARDS, waitFor } from '../../scripts/battery-harness.mjs'

describe('the battery skeleton (FR-20 P3)', () => {
  it('BH-1 — the vocabulary is closed: an unknown transport/dom/guard is refused at declare time', () => {
    expect(TRANSPORTS).toEqual(['stdio', 'http'])
    expect(DOMS).toEqual(['none', 'cdp'])
    expect(GUARDS).toEqual(['none', 'child'])
    expect(() => declareCapabilities('x', { transport: 'carrier-pigeon', dom: 'none', guard: 'none' })).toThrow(/transport/)
    expect(() => declareCapabilities('x', { transport: 'stdio', dom: 'gpu', guard: 'none' })).toThrow(/dom/)
    expect(() => declareCapabilities('x', { transport: 'stdio', dom: 'none', guard: 'maybe' })).toThrow(/guard/)
    expect(() => declareCapabilities('', { transport: 'stdio', dom: 'none', guard: 'none' })).toThrow(/label/)
  })

  it('BH-2 — a matching declaration has no violations, and the line names all three members', () => {
    const declaration = declareCapabilities('fixture', { transport: 'stdio', dom: 'none', guard: 'child' })
    expect(capabilityViolation(declaration, { transport: 'stdio', evaluates: 0, guarded: 2 })).toEqual([])
    expect(`${declaration.label} ${declaration.transport} ${declaration.dom} ${declaration.guard}`).toBe('fixture stdio none child')
  })

  it('BH-3 — a declared capability that did NOT happen FAILS, in both directions, by name', () => {
    const cdp = declareCapabilities('cdp', { transport: 'stdio', dom: 'cdp', guard: 'none' })
    expect(capabilityViolation(cdp, { transport: 'stdio', evaluates: 0, guarded: 0 })).toEqual([
      'declared dom=cdp but performed 0 page evaluates',
    ])
    const none = declareCapabilities('none', { transport: 'stdio', dom: 'none', guard: 'none' })
    expect(capabilityViolation(none, { transport: 'stdio', evaluates: 2, guarded: 0 })).toEqual([
      'declared dom=none but performed 2 page evaluates',
    ])
    expect(capabilityViolation(none, { transport: 'http', evaluates: 0, guarded: 0 })).toEqual([
      'declared transport=stdio but opened http',
    ])
    const child = declareCapabilities('child', { transport: 'stdio', dom: 'none', guard: 'child' })
    expect(capabilityViolation(child, { transport: 'stdio', evaluates: 0, guarded: 0 })).toEqual([
      'declared guard=child but no spawned child is reachable by the parent-exit guard',
    ])
    expect(capabilityViolation(none, { transport: 'stdio', evaluates: 0, guarded: 1 })).toEqual([
      'declared guard=none but 1 spawned child(ren) are guarded',
    ])
    expect(() => assertCapabilities('child', child, { transport: 'stdio', evaluates: 0, guarded: 0 })).toThrow(/guard=child/)
  })

  it('BH-4 — waitFor answers the first truthy value and names its label on timeout', async () => {
    let turns = 0
    await expect(waitFor('turns', () => ++turns >= 3, { timeoutMs: 2000, intervalMs: 5 })).resolves.toBe(true)
    await expect(waitFor('never', () => false, { timeoutMs: 40, intervalMs: 5 })).rejects.toThrow(/never: timed out/)
  })
})
