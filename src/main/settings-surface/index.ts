// src/main/settings-surface/index.ts — THE SURFACE (D-17, D-18): the operator path's ONE reference
// to the instance, the six verbs `src/main/main.ts` delegates — `read`, `set` and `transition` for
// its three security routes, `attach` the composition's only gate edge, `state` and `commit` for
// the app-state rows. The declared surface is `docs/L3/security-store-storeroom/signatures.md` §3
// and nothing else; the design is `design-settings-surface.md` §2-§7.
//
// IT SEES THE INSTANCE THROUGH READ, WRITE AND LISTENERS ALONE — the same interface a foreign
// consumer gets from the package — so the instance knows nothing about this file and its tests can
// drive it without the instance's code (D-17). Held here: the sink, the one subscription's
// withdrawal and the group list this module last applied to the gate. NEVER a copy of the record
// (design §1, §8 ASM-1).
//
// THE TWO STRINGS ARE IMPORTED FROM THEIR LANDED HOME and never re-spelled, so one refusal has one
// sentence and one closed pair has one spelling (PAR-13; design §1 ASM-6). No `node:fs`, no
// `electron`, no `provident-storeroom` import, no IPC handler registered here, no rendered element
// and no MCP drive: the three handler registrations stay in `main.ts` (exception §2 E-3).
import { TIER4_CLOSED, TIER4_CLOSED_MESSAGE } from '../mcp-server.js'
import { createOperatorSettings, type AppStateLegacy, type AppStateRow, type OperatorSettings, type OperatorSettingsRecord, type OperatorSettingsReceipt } from '../operator-settings/index.js'

import type { ExclusionState } from '../security.js'

export type { ExclusionState } from '../security.js'

export type SecurityWriteReceipt =
  | { status: 'committed'; cursor: number; opId: string }
  | { status: 'refused'; reason: string; message: string
      address: readonly (string | number)[] | null }
export type Tier4WriteAnswer = SecurityWriteReceipt       // one form; `tier4-closed` is not one (D-16)
export type Tier4ClosedRefusal = { status: 'refused'; reason: 'tier4-closed'; message: string }

/** THE STRUCTURAL SINK: a live `ProvidentMcpServer` satisfies it as it stands, with no second
 *  declaration and no group spelling in this file. It is NEVER widened — no member that clears the
 *  token, no reader of the gate's groups (interface §5; design §7; ASM-7, ASM-5). */
export interface SettingsGateSink {
  applyGatePatch(patch: { token?: string | null; groups?: string[]; disable?: string[] }): unknown
  applyExclusion(state: ExclusionState): unknown
  readonly gate: { exclusionState(): ExclusionState }
}

export type SettingsSetAnswer = { token: string | null; enabled: string[]; allowGuest: boolean; maxJournalLength?: number
  write: SecurityWriteReceipt; exclusion: ExclusionState }
export type SettingsReadAnswer = { token: string | null; enabled: string[]; allowGuest: boolean; maxJournalLength?: number
  read: Tier4ClosedRefusal | null; exclusion: ExclusionState
  /** **THE PANE'S OPEN STATE, ON THE READ THE REALM ALREADY TAKES** (`D-125`; `D-82` clause 2). The renderer renders the
   *  operator surface from a DELIVERY, and a delivery is a re-read — so the datum it renders from has to be on this answer.
   *  It is the fourth address's value as the instance read it, and this module composes nothing: the crossing owns `{open}`. */
  pane: { open: boolean } }
export type SettingsTransitionAnswer =
  | { applied: true; state: ExclusionState }
  | { applied: false; state: ExclusionState; reason?: 'malformed-state' }

/** THE INSTANCE'S APP-STATE ANSWER, as this surface hands it on: the row, the boot-time diagnosis
 *  alias and the four members, none of them re-composed here (interface §3; signatures §4). */
export type SettingsAppStateRow = AppStateRow
export type SettingsLegacyAnswer = AppStateLegacy
export interface SettingsAppStateAnswer {
  rows: SettingsAppStateRow[]
  legacy: SettingsLegacyAnswer
  unrepresentable: string[]
  storage: 'standing' | 'unreachable'
}
/** The channel's answer, which this module mints: the committed arm carries NO ordinal because the
 *  bridge answer it serves has none and `preload.ts` is byte-identical (interface §3 `ASM-L2-4`). */
export type SettingsCommitAnswer =
  | { status: 'committed' }
  | { status: 'refused'; reason: string; message: string
      address: readonly (string | number)[] | null }

/** **THE PANE'S ANSWER, AND IT IS THE `commit` FORM RATHER THAN A NEW VOCABULARY** (`D-123`): the instance hands this
 *  module the store's own receipt, so the committed arm says `{status:'committed'}` and the refused arm carries the
 *  store's three members verbatim. Its own input arm — a non-boolean — answers this module's `ValueRefusedAtBoundary`
 *  with `address:null`, the shape every shape arm of this crossing already answers. */
export type SettingsPaneAnswer =
  | { status: 'committed' }
  | { status: 'refused'; reason: string; message: string
      address: readonly (string | number)[] | null }

export interface SettingsSurface {
  read(): SettingsReadAnswer
  set(patch: { token?: string | null; groups?: string[]; disable?: string[]
    allowGuest?: boolean; maxJournalLength?: number | null }): SettingsSetAnswer
  transition(state: unknown): SettingsTransitionAnswer
  attach(sink: SettingsGateSink): void
  state(): SettingsAppStateAnswer
  commit(rows: readonly SettingsAppStateRow[]): SettingsCommitAnswer
  /** **THE PANE'S OPEN STATE, WRITTEN BY THE REALM'S ACT** (`D-123`; `D-82` clause 4): one `mem` write at the instance's
   *  fourth address, and NOTHING ELSE — this verb decides no lockout, closes no port and reads no pair. The invariant is
   *  the constraint the instance holds, and the port is the exclusion's delivery's consequence. */
  pane(open: unknown): SettingsPaneAnswer
}

/** The carrier's closed read token: `tier4-closed` is a READ outcome and never a write outcome, and
 *  no third state exists (D-16; interface §3, §5). */
const TIER4_CLOSED_REFUSAL: Tier4ClosedRefusal = { status: 'refused', reason: TIER4_CLOSED, message: TIER4_CLOSED_MESSAGE }

/** THE ONE COMPOSER of the sink's patch. `token` crosses ONLY while a non-empty string stands,
 *  because the gate admits that member as a non-empty string wherever it is PRESENT and rejects the
 *  WHOLE patch — `groups` included — for any other value, so a `token:null` would leave the boot
 *  patch and every later group patch silently unapplied on exactly the first-run profile
 *  (src/main/security.ts:176-179; design §5 ASM-7; exception §2 E-2, E-3). */
function patchOf(record: OperatorSettingsRecord): { token?: string; groups: string[]; allowGuest: boolean } {
  const token = record.token
  const groups = [...record.enabled]
  if (typeof token === 'string' && token !== '') return { token, groups, allowGuest: record.allowGuest }
  return { groups, allowGuest: record.allowGuest }
}

export function createSettingsSurface(options: { userDataDir: string; journalLength?: number
  /** **THE GROUP DOMAIN, PASSED THROUGH TO THE INSTANCE AND ASKED ONLY AT ITS WRITES** (`S-9`; `docs/L3/operator-settings/
   *  valid-groups.md`): `main.ts` hands the registry's `declaredGroups()`, and the option is absent-able so a surface a node
   *  test drives answers the foundation's own six. It carries a THUNK and not a set because this surface is constructed
   *  before the registry stands (`AN-30`'s fix (a)), and the read never consults it. */
  groups?: () => readonly string[]
  /** **THE APP-STATE ROWS' CHANGE PUSH** (`D-104`): called INSIDE the instance's delivery body and never at a call site,
   *  a poll or a boot-order re-read — the composition hands it a broadcast, the renderer's own listener re-reads, and no
   *  file but this one's own instance knows which address delivered (the address constant is the instance's, `D-53`). It
   *  is OPTIONAL and absent-able because a surface driven by a node test has no window to push to. */
  onAppStateChanged?: () => void
  /** **THE SECURITY RECORD'S CHANGE PUSH** (`D-106`): called INSIDE the instance's delivery body and never at a call site,
   *  a poll or a boot-order re-read — the composition hands it a broadcast, the renderer's own listener re-reads. It is one
   *  callback for BOTH addresses the record's body answers, because it carries NEITHER: which of the two moved is this
   *  module's business (it re-patches the gate from the same reading) and the realm's answer to either is the whole
   *  record's re-read. Optional and absent-able for the `onAppStateChanged` reason. */
  onSecurityChanged?: () => void
  /** **THE EXCLUSION'S OWN DELIVERY, HANDED THE STATE IT LANDED AS** (`D-123`; `D-82` clause 2 — *"listeners carry data back
   *  to renderer or other consumers on change"*). It is called INSIDE `onDelivery`'s exclusion branch, AFTER the gate has
   *  been patched from the same reading, so the consumer sees the state the enforcement already holds. **IT IS THE PORT'S
   *  OWN EDGE AND NOT THE TRANSITION'S**: the constraint's repair writes the pair from inside a `write` that never passes
   *  through `transition`, so a hook at the transition site would miss exactly the landing that the invariant exists for.
   *  Optional and absent-able for the two callbacks' reason above. */
  onExclusionChanged?: (state: ExclusionState) => void }): SettingsSurface {
  // THE INSTANCE IS CONSTRUCTED HERE, ONCE, AND HELD HERE: the operator path's single reference
  // (interface §5 `ASM-L2-8`; D-18). No second instance, no second `filePath`, no second name.
  const settings: OperatorSettings = createOperatorSettings(options)
  let sink: SettingsGateSink | null = null
  let appliedGroups: string[] = []
  let off: (() => void) | null = null

  // THE SUBSCRIPTION IS THE CHANGE PATH: the re-patch happens INSIDE this body, never at a call
  // site, a poll or a boot-order re-read, and the delivery's one argument is the address — never
  // the value and never which member moved (D-17; design §6; guide §6.4).
  const onDelivery = (address: readonly (string | number)[]): void => {
    // **THE RECORD AND THE PAIR CROSS TOO** (`D-106`). This body is the crossing's ONLY delivery for `['operator-settings']`
    // and `['operator-exclusion']` — the app-state rows are routed to `onAppStateDelivery` below by the instance's own
    // address constant — so one call here is one delivery to the realm, whatever moved. It is made BEFORE the sink's arms
    // and outside them: a surface with no sink attached (a composition whose gate was never built) still tells the realm,
    // and a throw from the broadcast stops at the broadcast exactly as the app-state body's does.
    try {
      options.onSecurityChanged?.()
    } catch {
      /* the consumer's own throw is the consumer's: a push that failed is not a delivery the store should pay for */
    }
    const held = sink
    const record = settings.read()
    // **NO PROJECTION IS WRITTEN HERE ANY MORE** (`D-117`). This body and `attach` below used to copy
    // the record's exclusion predicate into `src/main/tier4-state.ts`'s module-level holder, which no
    // file under `src/` read: the ENFORCEMENT TRUTH is the gate's own record (`security.ts`'s
    // `_exclusion`, patched by the sink's `applyExclusion` two arms down), and the holder duplicated
    // it. The holder, its two writer sites and the rows whose only subject it was are retired; what this
    // body does with the record — `read()` it ONCE and hand both additive members and the gate patch
    // from it — is untouched (exception §2 E-3, corrected at `§6`; L1 `§3`).
    if (held === null) return
    // The exclusion branch RETURNS before the patch arm, which is what keeps one delivery to one
    // sink call; an unknown address applying both arms is the total reading of the domain.
    // **AND THE PORT FOLLOWS THE RECORD HERE, BEFORE THE SINK ARM RETURNS** (`D-123`): the exclusion's delivery is the
    // ONE site every route reaches — an operator transition, the constraint's repair writing the pair from a pane write,
    // and a boot's own attach — so the listener that must drop is driven from here and never from a call site. The
    // consumer's own throw is contained exactly as the broadcast's is, because a port that failed to drop is not a
    // delivery the store should pay for.
    if (address[0] === 'operator-exclusion') {
      if (held !== null) held.applyExclusion(record.exclusion)
      try {
        options.onExclusionChanged?.(record.exclusion)
      } catch {
        /* the consumer's own throw is the consumer's */
      }
      return
    }
    // The removal set is THIS module's own last-applied list, because the gate's `applyPatch` adds
    // `groups` and removes only what `disable` names and the sink declares no enabled reader:
    // passing the record's set alone would leave a revoked group enabled (design §6 ASM-5).
    const removed = appliedGroups.filter((name) => !record.enabled.includes(name))
    held.applyGatePatch({ ...patchOf(record), disable: removed })
    appliedGroups = [...record.enabled]
  }

  // **THE APP-STATE ROWS' OWN BODY** (`D-104`, closing `D-82`'s `V3`): the third address carries a WHOLE value the record's
  // read does not project, so the only thing this body does is hand the change on — no store read, no gate call, no holder
  // write, and no composed answer. The composition's broadcast is what reaches the renderer; a surface whose composition
  // supplied none pushes to no one and still contains the delivery.
  const onAppStateDelivery = (): void => {
    try {
      options.onAppStateChanged?.()
    } catch {
      /* the consumer's own throw is the consumer's: a push that failed is not a delivery the store should pay for */
    }
  }

  const read = (): SettingsReadAnswer => {
    // ONE reading of the row feeds BOTH additive members, so the two cannot carry two states, and the
    // reading is the INSTANCE's row — the only record either member is derived from (design §2;
    // interface §5; ASM-L2-2). **THE HOLDER THIS NOTE USED TO CONTRAST WITH IS DELETED** (`D-117`).
    const record = settings.read()
    const open = record.exclusion === 'mcp-disabled'
    const answer: SettingsReadAnswer = {
      token: record.token,
      enabled: [...record.enabled],
      allowGuest: record.allowGuest,
      read: open ? TIER4_CLOSED_REFUSAL : null,
      exclusion: record.exclusion,
      // ONE reading of the instance's row feeds all three additive members, so they cannot carry three states.
      pane: { open: record.pane.open },
    }
    if (record.maxJournalLength !== undefined) answer.maxJournalLength = record.maxJournalLength
    return answer
  }

  const set = (patch: { token?: string | null; groups?: string[]; disable?: string[]
    allowGuest?: boolean; maxJournalLength?: number | null }): SettingsSetAnswer => {
    // Each declared position is read ONCE, guarded so no value throws: `groups`/`disable` only when
    // they are arrays, `token` only when the property is present, and `maxJournalLength` whenever it
    // is — `null`, `NaN` and `Infinity` included, because the INSTANCE judges those.
    let hasToken = false
    let token: unknown
    let groups: readonly unknown[] = []
    let disable: readonly unknown[] = []
    let hasCap = false
    let max: unknown
    let hasGuest = false
    let guest: unknown
    try {
      const source = patch as unknown as Record<string, unknown> | null
      if (source !== null && typeof source === 'object') {
        const own = (name: string): boolean => Object.prototype.hasOwnProperty.call(source, name)
        if (own('token')) { hasToken = true; token = source.token }
        if (Array.isArray(source.groups)) groups = source.groups
        if (Array.isArray(source.disable)) disable = source.disable
        if (own('allowGuest')) { hasGuest = true; guest = source.allowGuest }
        if (own('maxJournalLength')) { hasCap = true; max = source.maxJournalLength }
      }
    } catch {
      // An outside patch position names nothing: the merge then runs over the record as it stands.
      hasToken = false
      hasCap = false
      hasGuest = false
      groups = []
      disable = []
    }
    // The merge base is the durable row: the record's own order first, then each `groups` name not
    // already held appended in the caller's own order, then each `disable` name removed. The group
    // set itself is the INSTANCE's second live copy, so a non-group string is dropped there
    // (design §3; D-11, D-15; behaviour §2).
    const current = settings.read()
    const enabled = [...current.enabled]
    for (const name of groups) if (typeof name === 'string' && !enabled.includes(name)) enabled.push(name)
    for (const name of disable) {
      if (typeof name !== 'string') continue
      const at = enabled.indexOf(name)
      if (at !== -1) enabled.splice(at, 1)
    }
    // ONE write, never a mixed patch, never an `exclusion` member here, and a `token` the patch did
    // not carry is NOT sent: an explicit `token: undefined` is outside the instance's member domain
    // and would refuse the whole patch (design §3; interface §5).
    const receipt: OperatorSettingsReceipt = settings.write({
      ...(hasToken ? { token: token as string | null } : {}),
      enabled,
      ...(hasGuest ? { allowGuest: guest as boolean } : {}),
      ...(hasCap ? { maxJournalLength: max as number | null } : {}),
    })
    // The answer is minted AFTER the store has delivered, so the gate already holds the granted
    // groups when the operator reads it (design §3; behaviour §10).
    const post = settings.read()
    const answer: SettingsSetAnswer = { token: post.token, enabled: [...post.enabled], allowGuest: post.allowGuest, write: receipt, exclusion: post.exclusion }
    if (post.maxJournalLength !== undefined) answer.maxJournalLength = post.maxJournalLength
    return answer
  }

  const transition = (state: unknown): SettingsTransitionAnswer => {
    const current = settings.read().exclusion
    // `malformed-state` is the INPUT arm alone and is total over every outside value: a boolean, a
    // number, an object, an array, `undefined`, `null`, an unknown string, a case variant, a padded
    // string — and no store call is made (design §4; interface §5.1; behaviour §10).
    if (state !== 'mcp-enabled' && state !== 'mcp-disabled') return { applied: false, state: current, reason: 'malformed-state' }
    // One `mem` write, and the answer carries NO receipt member: the receipt is observed on `set`
    // and the state on `read().exclusion` (interface §5.1 `ASM-L2-4`).
    const receipt = settings.write({ exclusion: state })
    // `{applied:false, state}` WITH NO `reason` key is the store's arm, constructed without the
    // property so `'reason' in answer` is false (design §4; interface §5.1).
    if (receipt.status === 'refused') return { applied: false, state: settings.read().exclusion }
    return { applied: true, state: settings.read().exclusion }
  }

  const attach = (heldSink: SettingsGateSink): void => {
    // A second `attach` REPLACES the sink and registers no second listener, so the instance keeps
    // the one subscription D-17 declares (design §5 ASM-3).
    sink = heldSink
    // SUBSCRIBE FIRST: no change can fall between the acts (design §5 ASM-3; guide §6.1). **THE ONE SUBSCRIPTION CARRIES
    // TWO BODIES** (`D-104`): `onDelivery` for the record and the pair, and the app-state rows' push, which the instance
    // routes by its OWN address constant — so this file names no address and an app-state delivery never re-patches the
    // gate from a record that did not move.
    if (off === null) off = settings.subscribe(onDelivery, onAppStateDelivery)
    const record = settings.read()
    // THE BOOT TERMINAL LANDS HERE: the record is re-patched onto the gate and the boot `mcp-enabled`
    // is applied — a self-transition is lawful (design §5; behaviour §10). Two sink calls at `attach`,
    // one patch and one exclusion. **AND THE HOLDER WRITE THAT STOOD HERE IS DELETED WITH THE HOLDER**
    // (`D-117`): these two sink calls ARE the record's enforcement, and the gate's own `_exclusion` is
    // what `mcp-server.ts`'s `exclusionTurn` asks at every turn.
    heldSink.applyGatePatch(patchOf(record))
    appliedGroups = [...record.enabled]
    heldSink.applyExclusion(record.exclusion)
  }

  // THE TWO DELEGATING VERBS ARE LOCALS OF THIS FACTORY, beside the four above: no module-scope name
  // is added, and neither verb composes, filters, sorts or validates a name or a value — the
  // instance owns the record and the argument's own shape is the ONE thing it judges (interface §3
  // `ASM-L2-5`; signatures §5; design §3).
  const state = (): SettingsAppStateAnswer => settings.readAppState()

  const commit = (rows: readonly SettingsAppStateRow[]): SettingsCommitAnswer => {
    const receipt = settings.writeAppState(rows)
    // THE COMMITTED ARM DROPS THE ORDINALS, because the channel this serves answers exactly
    // `{status:'committed'}` and `preload.ts` is byte-identical (interface §3 `ASM-L2-4`); the
    // refused arm carries the store's own three members VERBATIM and re-spells none of them.
    if (receipt.status === 'committed') return { status: 'committed' }
    return { status: 'refused', reason: receipt.reason, message: receipt.message, address: receipt.address }
  }

  // **THE PANE'S ONE VERB** (`D-123`): the input arm is this module's and total over every outside value — a number, a
  // string, `null`, `undefined`, an object and an array all refuse BY NAME with no store call — and the store's answer is
  // handed on in the `commit` shape. It reads no record and composes no value: the instance owns `{open}`.
  const pane = (open: unknown): SettingsPaneAnswer => {
    if (typeof open !== 'boolean') {
      return { status: 'refused', reason: 'ValueRefusedAtBoundary', message: 'open is a boolean', address: null }
    }
    const receipt = settings.writePane(open)
    if (receipt.status === 'committed') return { status: 'committed' }
    return { status: 'refused', reason: receipt.reason, message: receipt.message, address: receipt.address }
  }

  return { read, set, transition, attach, state, commit, pane }
}
