// src/renderer/tabs-door.ts — **THE CLIENT HALF'S TAB DOOR** (`C-22`, `D-409`; runtime targets `D-503`): the realm's tab
// record behind a policy the callers cannot widen — a module READS the record, OPENS a declared template (or a RUNTIME row
// under it), focuses/closes rows it owns, and updates a runtime row's label/target. **NO REORDER MEMBER**: the record's
// `order` is its owner's (`ASM-TT-1`), and an opened tab is a BACKGROUND tab — showing one is the tab act's
// (`provident.focus`), never this door's.
//
// **THE TWO ROW KINDS, AND WHY THEY DO NOT NEED TWO RECORDS**: a declared template's row id is its key; a runtime row's id
// is `<module>:<id ?? target>`, so the module prefix is the ownership proof (another module's prefix is not this door's)
// and the record's own six constraints still judge the row. `open(key, runtime)` requires the template's DECLARED
// constraint — that is the authorization for a runtime target — and the row's `target`/`label` are the module's data.
//
// The ownership check is an ARGUMENT (`ownerOf`), read at every call, so the door itself holds no census: the renderer hands
// the live reading, and a test hands a map.
import type { Refusal, TabsActAnswer, TabsDoor, TabsListAnswer, TabsRuntimePatch, TabsRuntimeTarget } from '../shared/module-contract.js'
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

const refusal = (reason: 'tabs-unavailable' | 'tabs-foreign' | 'tabs-unknown' | 'tabs-runtime-malformed' | 'tabs-runtime-unvalidated', subject: string, message: string): TabsActAnswer => ({
  status: 'refused',
  reason,
  subject,
  message,
})

/** **A PAGE ID THE RUNTIME TARGET MAY NAME** (`D-503`): the same bare identifier grammar the style door uses, so the value
 *  can become a node id without a second escape rule. */
const RUNTIME_PAGE_ID = /^[A-Za-z][A-Za-z0-9_-]*$/
/** The optional row-id suffix; the module prefix is added by the door. */
const RUNTIME_ROW_ID = /^[A-Za-z0-9][A-Za-z0-9._-]*$/
const MAX_TARGET = 200
const MAX_LABEL = 200
const MAX_ROW_ID = 160

const control = (text: string): boolean => /[\u0000-\u001f]/.test(text)

/** **THE RUNTIME ROW'S OWN REFUSAL** (`D-503`), stated once so every input member reads the same grammar. */
const runtimeFault = (runtime: TabsRuntimeTarget): string | null => {
  if (typeof runtime.target !== 'string' || runtime.target === '' || runtime.target.length > MAX_TARGET || !RUNTIME_PAGE_ID.test(runtime.target)) return 'target'
  if (runtime.label !== undefined && (typeof runtime.label !== 'string' || runtime.label.length > MAX_LABEL || control(runtime.label))) return 'label'
  if (runtime.id !== undefined && (typeof runtime.id !== 'string' || runtime.id === '' || runtime.id.length > MAX_ROW_ID || !RUNTIME_ROW_ID.test(runtime.id))) return 'id'
  return null
}

const patchFault = (patch: TabsRuntimePatch): string | null => {
  if (patch.label !== undefined && (typeof patch.label !== 'string' || patch.label.length > MAX_LABEL || control(patch.label))) return 'label'
  if (patch.target !== undefined && (typeof patch.target !== 'string' || patch.target === '' || patch.target.length > MAX_TARGET || !RUNTIME_PAGE_ID.test(patch.target))) return 'target'
  return null
}

export function createTabsDoor(module: string, record: TabsDoorRecord, ownerOf: TabOwnerOf): TabsDoor {
  const act = (answer: { readonly status: 'committed' | 'refused'; readonly reason?: string; readonly message?: string; readonly repaired?: boolean }, id: string): TabsActAnswer => ({
    status: answer.status,
    id,
    ...(answer.reason === undefined ? {} : { reason: answer.reason }),
    ...(answer.message === undefined ? {} : { message: answer.message }),
    ...(answer.repaired === undefined ? {} : { repaired: answer.repaired }),
  })
  const runtimePrefix = `${module}:`
  const isRuntimeRow = (key: string): boolean => key.startsWith(runtimePrefix)
  const standingRow = (key: string): TabsRecordRow | undefined => {
    const reading = record.read()
    return (reading.rows ?? []).find((row) => row.id === key)
  }
  return {
    list: async (): Promise<TabsListAnswer | Refusal> => {
      const reading = record.read()
      if (reading.rows === undefined) {
        return { status: 'refused', reason: 'tabs-unavailable', subject: 'list', message: reading.message ?? 'the tab record did not answer' }
      }
      return { status: 'answered', order: reading.order ?? [], landing: reading.landing ?? '', rows: reading.rows }
    },
    open: async (key: string, runtime?: TabsRuntimeTarget): Promise<TabsActAnswer> => {
      const held = ownerOf(key)
      if (held === null) return refusal('tabs-unknown', key, 'no loaded module declares a template under that key')
      if (held.owner !== module) return refusal('tabs-foreign', key, `the template '${key}' is ${held.owner}'s, not this module's`)
      if (runtime === undefined) {
        return act(record.commit({ id: held.template.key, target: held.template.target, active: false, label: held.template.label }), key)
      }
      const fault = runtimeFault(runtime)
      if (fault !== null) return refusal('tabs-runtime-malformed', key, `the runtime ${fault} is not a lawful ${fault === 'target' ? 'page id' : fault}`)
      // **THE DECLARED CONSTRAINT IS THE AUTHORIZATION** (`D-503`): a template with no constraint does not admit runtime
      // rows; a module that wants them declares the pair under its own key (the admission that already judges it).
      if (held.template.constraint === undefined) {
        return refusal('tabs-runtime-unvalidated', key, `the template '${key}' declares no constraint, so it cannot authorize a runtime target`)
      }
      const rowId = `${runtimePrefix}${runtime.id ?? runtime.target}`
      const standing = standingRow(rowId)
      const row: TabsRecordRow = standing === undefined
        ? { id: rowId, target: runtime.target, active: false, label: runtime.label ?? held.template.label }
        : {
            ...standing,
            target: runtime.target,
            ...(runtime.label === undefined ? {} : { label: runtime.label }),
          }
      return act(record.commit(row), rowId)
    },
    focus: async (key: string): Promise<TabsActAnswer> => {
      if (isRuntimeRow(key)) {
        const standing = standingRow(key)
        if (standing === undefined) return refusal('tabs-unknown', key, 'no runtime row stands under that id')
        return act(record.commit({ ...standing, active: true, lastActiveAt: new Date().toISOString() }), key)
      }
      const held = ownerOf(key)
      if (held === null) return refusal('tabs-unknown', key, 'no loaded module declares a template under that key')
      if (held.owner !== module) return refusal('tabs-foreign', key, `the template '${key}' is ${held.owner}'s, not this module's`)
      const standing = standingRow(held.template.key)
      // **THE ROW IS THE READING'S WHEN IT STANDS, THE TEMPLATE'S WHEN IT DOES NOT**: one commit either way, `active: true` and a
      // fresh `lastActiveAt`; the record's `exactly-one-active` repair deactivates the previous row inside the caller's own
      // commit (the `provident.focus` act's rule, one door over). **NO OTHER ROW IS NAMED.**
      const row = standing === undefined
        ? { id: held.template.key, target: held.template.target, active: true, label: held.template.label, lastActiveAt: new Date().toISOString() }
        : { ...standing, active: true, lastActiveAt: new Date().toISOString() }
      return act(record.commit(row), key)
    },
    close: async (key: string): Promise<TabsActAnswer> => {
      if (isRuntimeRow(key)) return act(record.remove(key), key)
      const held = ownerOf(key)
      if (held === null) return refusal('tabs-unknown', key, 'no loaded module declares a template under that key')
      if (held.owner !== module) return refusal('tabs-foreign', key, `the template '${key}' is ${held.owner}'s, not this module's`)
      return act(record.remove(key), key)
    },
    update: async (key: string, patch: TabsRuntimePatch): Promise<TabsActAnswer> => {
      if (!isRuntimeRow(key)) return refusal('tabs-unknown', key, 'update names a runtime row this module opened, never a declared template')
      const standing = standingRow(key)
      if (standing === undefined) return refusal('tabs-unknown', key, 'no runtime row stands under that id')
      const fault = patchFault(patch)
      if (fault !== null) return refusal('tabs-runtime-malformed', key, `the runtime ${fault} is not a lawful ${fault === 'target' ? 'page id' : fault}`)
      const row: TabsRecordRow = {
        ...standing,
        ...(patch.target === undefined ? {} : { target: patch.target }),
        ...(patch.label === undefined ? {} : { label: patch.label }),
      }
      return act(record.commit(row), key)
    },
  }
}
