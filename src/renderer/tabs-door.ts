// src/renderer/tabs-door.ts — **THE CLIENT HALF'S TAB DOOR** (`C-22`, `D-409`): the realm's tab record behind a policy the
// callers cannot widen — a module READS the record, OPENS a tab for a template IT declared and CLOSES one whose key it
// declared. **NO REORDER MEMBER**: the record's `order` is its owner's (`ASM-TT-1`), and an opened tab is a BACKGROUND tab —
// showing one is the tab act's (`provident.focus`), never this door's.
//
// The ownership check is an ARGUMENT (`ownerOf`), read at every call, so the door itself holds no census: the renderer hands
// the live reading, and a test hands a map.
import type { Refusal, TabsActAnswer, TabsDoor, TabsListAnswer } from '../shared/module-contract.js'
import type { TabTemplateDeclaration, TabsRecordRow } from '../shared/types.js'

/** The record's surface this door uses — `TabsRecord`'s three verbs and no member beyond them. */
export interface TabsDoorRecord {
  /** **WIDENED STRUCTURALLY, NOT IMPORTED**: the record's own `TabsRecordReading | TabsRecordAnswer` lives in a MAIN module
   *  whose import graph reaches `node:fs` (the activation it compiles), and this file is on the renderer's bundle — so the
   *  union is spelled here by its MEMBERS and the caller's record is assignable without the import. */
  read(): {
    readonly status: 'committed' | 'refused'
    readonly order?: readonly string[]
    readonly landing?: string
    readonly rows?: readonly TabsRecordRow[]
    readonly reason?: string
    readonly message?: string
  }
  commit(row: TabsRecordRow): { readonly status: 'committed' | 'refused'; readonly reason?: string; readonly message?: string; readonly repaired?: boolean }
  remove(id: string): { readonly status: 'committed' | 'refused'; readonly reason?: string; readonly message?: string; readonly repaired?: boolean }
}

/** **THE OWNERSHIP READING** (`C-22`): the loaded module that declares a template under `key`, or `null`. The renderer reads
 *  it from the live census; a row passes a map. */
export type TabOwnerOf = (key: string) => { readonly owner: string; readonly template: TabTemplateDeclaration } | null

const refusal = (reason: 'tabs-unavailable' | 'tabs-foreign' | 'tabs-unknown', subject: string, message: string): TabsActAnswer => ({
  status: 'refused',
  reason,
  subject,
  message,
})

export function createTabsDoor(module: string, record: TabsDoorRecord, ownerOf: TabOwnerOf): TabsDoor {
  const act = (answer: { readonly status: 'committed' | 'refused'; readonly reason?: string; readonly message?: string; readonly repaired?: boolean }, id: string): TabsActAnswer => ({
    status: answer.status,
    id,
    ...(answer.reason === undefined ? {} : { reason: answer.reason }),
    ...(answer.message === undefined ? {} : { message: answer.message }),
    ...(answer.repaired === undefined ? {} : { repaired: answer.repaired }),
  })
  return {
    list: async (): Promise<TabsListAnswer | Refusal> => {
      const reading = record.read()
      if (reading.rows === undefined) {
        return { status: 'refused', reason: 'tabs-unavailable', subject: 'list', message: reading.message ?? 'the tab record did not answer' }
      }
      return { status: 'answered', order: reading.order ?? [], landing: reading.landing ?? '', rows: reading.rows }
    },
    open: async (key: string): Promise<TabsActAnswer> => {
      const held = ownerOf(key)
      if (held === null) return refusal('tabs-unknown', key, 'no loaded module declares a template under that key')
      if (held.owner !== module) return refusal('tabs-foreign', key, `the template '${key}' is ${held.owner}'s, not this module's`)
      return act(record.commit({ id: held.template.key, target: held.template.target, active: false, label: held.template.label }), key)
    },
    focus: async (key: string): Promise<TabsActAnswer> => {
      const held = ownerOf(key)
      if (held === null) return refusal('tabs-unknown', key, 'no loaded module declares a template under that key')
      if (held.owner !== module) return refusal('tabs-foreign', key, `the template '${key}' is ${held.owner}'s, not this module's`)
      const reading = record.read()
      const standing = (reading.rows ?? []).find((row) => row.id === held.template.key)
      // **THE ROW IS THE READING'S WHEN IT STANDS, THE TEMPLATE'S WHEN IT DOES NOT**: one commit either way, `active: true` and a
      // fresh `lastActiveAt`; the record's `exactly-one-active` repair deactivates the previous row inside the caller's own
      // commit (the `provident.focus` act's rule, one door over). **NO OTHER ROW IS NAMED.**
      const row = standing === undefined
        ? { id: held.template.key, target: held.template.target, active: true, label: held.template.label, lastActiveAt: new Date().toISOString() }
        : { ...standing, active: true, lastActiveAt: new Date().toISOString() }
      return act(record.commit(row), key)
    },
    close: async (key: string): Promise<TabsActAnswer> => {
      const held = ownerOf(key)
      if (held === null) return refusal('tabs-unknown', key, 'no loaded module declares a template under that key')
      if (held.owner !== module) return refusal('tabs-foreign', key, `the template '${key}' is ${held.owner}'s, not this module's`)
      return act(record.remove(key), key)
    },
  }
}
