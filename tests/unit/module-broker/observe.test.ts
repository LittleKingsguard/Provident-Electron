// tests/unit/module-broker/observe.test.ts — **THE ONE POLL** (`D-376`): `observeJournal` is the cursor read `channel.observe`
// delegates to. The clock is Vitest's; no Electron, no IPC, no boot. UNMARKED and GATING.
import { afterEach, describe, expect, it, vi } from 'vitest'

import { observeJournal } from '../../../src/shared/journal-observer.js'
import type { BrokerRecord } from '../../../src/shared/module-broker.js'

const record = (seq: number): BrokerRecord => ({
  seq, at: 0, name: 'provident.log', span: `s${seq}`, from: 'main', outcome: 'delivered', data: { seq },
})

const pageOf = (rows: readonly BrokerRecord[]) => ({
  records: rows,
  cursor: rows.length === 0 ? 0 : (rows[rows.length - 1]?.seq ?? 0),
})

afterEach(() => {
  vi.useRealTimers()
})

describe('observeJournal — one read in flight, the cursor carried, once and failure contained', () => {
  it('OB-1 — the first read starts at `since: 0`, the cursor advances, and a stop ends the polling', async () => {
    vi.useFakeTimers()
    const rows = [record(1), record(2)]
    const read = vi.fn(async (query?: { readonly since?: number }) => {
      const since = query?.since ?? 0
      return pageOf(rows.filter((row) => row.seq > since))
    })
    const seen: number[] = []
    const stop = observeJournal(read, undefined, (row) => { seen.push(row.seq) }, { intervalMs: 10 })
    await vi.advanceTimersByTimeAsync(0)
    expect(seen).toEqual([1, 2])
    expect(read.mock.calls[0]?.[0]).toMatchObject({ since: 0 })
    stop()
    const calls = read.mock.calls.length
    await vi.advanceTimersByTimeAsync(100)
    expect(read.mock.calls.length, 'a stopped observer reads nothing more').toBe(calls)
  })

  it('OB-2 — `once` stops after the first record and never reads again', async () => {
    vi.useFakeTimers()
    const read = vi.fn(async () => pageOf([record(1), record(2)]))
    const seen: number[] = []
    const stop = observeJournal(read, { name: 'provident.log' }, (row) => { seen.push(row.seq) }, { intervalMs: 10, once: true })
    await vi.advanceTimersByTimeAsync(0)
    expect(seen).toEqual([1])
    const calls = read.mock.calls.length
    await vi.advanceTimersByTimeAsync(100)
    expect(read.mock.calls.length).toBe(calls)
    stop()
  })

  it('OB-3 — a handler that throws does not stop the next record; a failed read retries next tick', async () => {
    vi.useFakeTimers()
    let attempt = 0
    const read = vi.fn(async () => {
      attempt += 1
      if (attempt === 1) throw new Error('read-boom')
      return pageOf([record(1), record(2)])
    })
    const seen: number[] = []
    const stop = observeJournal(read, undefined, (row) => {
      if (row.seq === 1) throw new Error('observer-boom')
      seen.push(row.seq)
    }, { intervalMs: 10 })
    await vi.advanceTimersByTimeAsync(0)
    expect(read.mock.calls.length, 'the failed first read was caught').toBe(1)
    await vi.advanceTimersByTimeAsync(10)
    expect(seen, 'the second tick delivered, and the first record\'s throw did not stop the second').toEqual([2])
    stop()
  })

  it('OB-4 — the query is carried to every read, with the cursor overriding `since`', async () => {
    vi.useFakeTimers()
    const read = vi.fn(async (query?: { readonly since?: number; readonly name?: string }) => {
      void query
      return pageOf([])
    })
    const stop = observeJournal(read, { since: 5, name: 'provident.log' }, () => undefined, { intervalMs: 10 })
    await vi.advanceTimersByTimeAsync(10)
    expect(read.mock.calls.every((call) => call[0]?.name === 'provident.log'), 'the filter rides every read').toBe(true)
    expect(read.mock.calls[0]?.[0]?.since, 'the first read starts at the query\'s cursor').toBe(5)
    stop()
  })
})
