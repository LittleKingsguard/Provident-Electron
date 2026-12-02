// src/main/module-channel/journal.ts — **THE ONE RECORD SHAPE** (Stage 1, `D-368`/`D-370`): a bounded ring on main, a
// monotone `seq`, and a read that filters by name/module/outcome — never a kind branch. The realm reports its delivery
// settlements as `provident.delivery` events; main records them with everything else, so one trace spans both sides.
//
// No store, no transport, no `src/renderer` import. The ring is the debug budget (`maxJournalLength`'s one number).
import type { BrokerRecord, JournalPage, JournalQuery } from '../../shared/module-broker.js'

export interface BrokerJournal {
  /** Append one record; the journal assigns `seq`. */
  append(record: Omit<BrokerRecord, 'seq'>): BrokerRecord
  read(query?: JournalQuery): JournalPage
  size(): number
  /** **THE ONE BUDGET** (`D-376`): the ring follows `maxJournalLength`; `undefined` restores the default. */
  resize(limit?: number): void
}

/** **A BOUNDED PORTABLE PROJECTION** (`C-2`'s rule, reused): a function/symbol/bigint/cycle never reaches the ring, and a
 *  value larger than the cap is replaced by its marker rather than truncated mid-shape. */
const CAP = 2048

export function project(value: unknown): unknown {
  if (value === undefined) return undefined
  try {
    const text = JSON.stringify(value, (_key, held: unknown) => {
      if (typeof held === 'function' || typeof held === 'symbol' || typeof held === 'bigint') return '[unportable]'
      return held
    })
    if (text === undefined) return '[unportable]'
    return text.length > CAP ? '[over-cap]' : JSON.parse(text)
  } catch {
    return '[unportable]'
  }
}

/** The event's attempt where its payload names one (`D-372`); a non-retried event names none. */
export function attemptOf(value: unknown): number | undefined {
  if (value === null || typeof value !== 'object') return undefined
  const held = (value as { readonly attempt?: unknown }).attempt
  return typeof held === 'number' && Number.isInteger(held) ? held : undefined
}

/** The event's caller where its payload names one; the turn names several and is left undefined. */
export function moduleOf(value: unknown): string | undefined {
  if (value === null || typeof value !== 'object') return undefined
  const held = (value as { readonly module?: unknown }).module
  return typeof held === 'string' && held !== '' ? held : undefined
}

export function createBrokerJournal(limit = 500): BrokerJournal {
  let capacity = limit !== undefined && limit > 0 ? limit : 500
  const ring: BrokerRecord[] = []
  let seq = 0

  return {
    append(record) {
      const held: BrokerRecord = { ...record, seq: (seq += 1), data: project(record.data) }
      ring.push(held)
      if (ring.length > capacity) ring.shift()
      return held
    },
    read(query) {
      const since = query?.since ?? 0
      const limitOut = query?.limit ?? capacity
      const records = ring.filter((record) => {
        if (record.seq <= since) return false
        if (query?.name !== undefined && record.name !== query.name) return false
        if (query?.module !== undefined && record.module !== query.module) return false
        if (query?.outcome !== undefined && record.outcome !== query.outcome) return false
        return true
      }).slice(-Math.max(1, limitOut))
      return { records, cursor: records.length === 0 ? since : (records[records.length - 1]?.seq ?? since) }
    },
    size() {
      return ring.length
    },
    resize(next) {
      capacity = next !== undefined && next > 0 ? next : 500
      while (ring.length > capacity) ring.shift()
    },
  }
}

