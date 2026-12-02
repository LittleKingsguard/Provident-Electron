// src/shared/journal-observer.ts — **THE ONE POLL** (`D-376`): `channel.observe` is not a second route and not a push; it is a
// cursor read of the broker journal, one read in flight, `once` stopping after the first matching record. The preload
// supplies the reader; this file owns the loop so the battery can drive it without Electron.
import type { BrokerRecord, JournalPage, JournalQuery } from './module-broker.js'

export interface JournalObserverOptions {
  readonly intervalMs?: number
  readonly once?: boolean
}

/** Start observing; the returned function stops at once. A failed read is the poller's own and the next tick retries; a
 *  handler that throws does not stop the poll (the next record still arrives). */
export function observeJournal(
  read: (query?: JournalQuery) => Promise<JournalPage>,
  query: JournalQuery | undefined,
  handler: (record: BrokerRecord) => void,
  options?: JournalObserverOptions,
): () => void {
  let cursor = query?.since ?? 0
  let live = true
  const tick = async (): Promise<void> => {
    if (!live) return
    try {
      const page = await read({ ...(query ?? {}), since: cursor })
      cursor = page.cursor
      for (const record of page.records) {
        if (!live) return
        try {
          handler(record)
        } catch {
          // An observer's failure is its own; the next record still arrives.
        }
        if (options?.once === true) {
          live = false
          return
        }
      }
    } catch {
      // A failed read is the poller's own; the next tick retries and the caller is not told a lie.
    }
  }
  const timer = setInterval(() => { void tick() }, options?.intervalMs ?? 100)
  void tick()
  return () => {
    live = false
    clearInterval(timer)
  }
}
