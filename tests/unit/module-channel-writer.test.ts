// tests/unit/module-channel-writer.test.ts — **D-80 / D-565: A THROWN STORE REFUSAL IS PRINTABLE**.
//
// The storeroom's JS arm throws a plain `{status, message, log, address}`. The channel writer used to rethrow it unchanged,
// so a host's `'threw: ' + error` printed `[object Object]` — and a whole unit's diagnosis was wrong behind that string. The
// writer now rethrows a non-Error refusal as an `Error` whose message names the status, the message and the address, with
// the original on `.refusal`; an `Error` passes through and a lawful value is untouched.
import { describe, expect, it } from 'vitest'

import { createChannelWriter } from '../../src/main/module-channel/writer.js'

const writerWith = (write: (...args: readonly unknown[]) => unknown) =>
  createChannelWriter({
    store: { write, delete: () => ({ status: 'deleted' }), addConstraint: () => ({ status: 'committed' }) } as never,
    emit: () => {},
    bindings: () => [],
  })

describe('the channel writer — a refusal is printable (D-80)', () => {
  it('MW-1 — a plain-object refusal is rethrown as an Error naming the status, the message and the address', () => {
    const refusal = { status: 'refused', message: 'a record with a null member cannot be a value', address: ['notes'], log: [] }
    const writer = writerWith(() => {
      throw refusal
    })
    let caught: unknown = null
    try {
      writer.act('write', [['notes'], 'file', { preImages: null }])
    } catch (error) {
      caught = error
    }
    expect(caught, 'the refusal is a THROW a log line can print').toBeInstanceOf(Error)
    expect((caught as Error).message).toContain('the store refused (refused): a record with a null member cannot be a value')
    expect((caught as Error).message).toContain('["notes"]')
    expect((caught as { refusal?: unknown }).refusal, 'the original object rides for a caller that reads it').toBe(refusal)
  })

  it('MW-2 — an Error passes through unchanged, and a lawful value is untouched', () => {
    const original = new Error('the store is closed')
    const failing = writerWith(() => {
      throw original
    })
    expect(() => failing.act('write', [])).toThrow(original)

    const value = { status: 'committed' }
    const passing = writerWith(() => value)
    expect(passing.act('write', [])).toBe(value)
  })

  it('MW-3 — a refusal with no message is rendered from its log lines', () => {
    const writer = writerWith(() => {
      throw { status: 'failed', log: [{ message: 'disk full' }, 'retry later'] }
    })
    expect(() => writer.act('write', [])).toThrow(/the store refused \(failed\): disk full; retry later/)
  })
})
