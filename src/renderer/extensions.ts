// src/renderer/extensions.ts — THE REALM HALF (`L1` §3 `S-2b`): the client ctx as its OWN five-member
// literal, the module's `client` source evaluated here, the delivery table `onDelivery` stands on, the
// named-action table the engine matches at dispatch, and the contribution records `U4`'s ordered point
// reads (`docs/L3/module-system/design.md` §6, `signatures.md` §3).
//
// THE REPLACED `ModuleCtx` RETIRES WHOLE AND IS NOT EXTENDED (`D-305`, `L2` §3): `captureView`,
// `onRender`, `emit`, `transform`, `uploadQueue` and `fetch` are gone — six members, four of them stubs
// or unwired, and `transform` the post-compile string class this rebuild forbids (`D-231`). A member
// present-but-inert is unspellable: the ctx this file hands an entry is a literal of EXACTLY
// `{store, onDelivery, action, graph, log}` and `declare`/`tool` are main's alone.
//
// NO dispatch-time resolver and no source text in graph data: `action` installs a LIVE closure keyed by
// name (`C-10`, `D-313`). The batch that calls `fire` is `module-channel`'s and never this file's.
import { absentModuleAuth, moduleHandle } from '../shared/module-contract.js'
import type { ChannelEntry } from '../shared/module-channels.js'
import type { CallPolicy, ModuleEvents } from '../shared/module-broker.js'
import type {
  CallAnswer,
  ClientHalfCtx,
  ClientStoreSurface,
  ContributionHandle,
  DeliveryHandle,
  GraphContribution,
  LiveNodeHandle,
  ModuleAuth,
  Refusal,
  RegistrationFrame,
  RenderNodeDescriptor,
  RenderSurface,
  StorageHandle,
  TabsActAnswer,
  TabsDoor,
  TabsListAnswer,
} from '../shared/module-contract.js'

import { MENUS_MODULE_NAME, MENUS_SLOT_IDS } from '../shared/types.js'
import { unavailableRenderSurface } from './module-render.js'

export type { ClientHalfCtx, GraphContribution, DeliveryHandle, ContributionHandle }

/** **A MENUS-SLOT CONTRIBUTION'S ONE RULE** (`UR-04`'s replacement, `D-449`): only a module that declares the `menus`
 *  module as a dependency may add items under one of the pane's slot ids, and each item whose `props.role` names a
 *  module tool must name THIS module's own declared tool. `null` is lawful; a string is the refusal's own sentence, and
 *  the caller logs it and records no contribution. **THE MENUS MODULE ITSELF IS EXEMPT** (it authors the slots, and its
 *  body contribution is under the pane's body slot, not a menu slot). */
export function menusContributionRefusal(module: string, contribution: GraphContribution, frame: RegistrationFrame | undefined): string | null {
  if (!MENUS_SLOT_IDS.includes(contribution.parent)) return null
  if (module === MENUS_MODULE_NAME) return null
  const requiresMenus = (frame?.requires?.modules ?? []).some((dependency) => dependency.name === MENUS_MODULE_NAME)
  if (!requiresMenus) return `${module} contributes to '${contribution.parent}' without requiring ${MENUS_MODULE_NAME}`
  const declared = new Set((frame?.tools ?? []).map((tool) => tool.startsWith('module:') ? tool.replace(/^module:[^.]*\./, '') : tool))
  const prefix = `module:${module}.`
  const walk = (nodes: readonly unknown[]): string | null => {
    for (const node of nodes) {
      if (node === null || typeof node !== 'object' || Array.isArray(node)) continue
      const held = node as { readonly props?: Readonly<Record<string, unknown>>; readonly children?: readonly unknown[] }
      const role = held.props?.['role']
      if (typeof role === 'string' && role.startsWith('module:')) {
        if (!role.startsWith(prefix)) return `${role} is not ${module}'s own tool`
        const tool = role.slice(prefix.length)
        if (tool === '' || !declared.has(tool)) return `${role} is not declared by ${module}`
      }
      if (Array.isArray(held.children)) {
        const nested = walk(held.children)
        if (nested !== null) return nested
      }
    }
    return null
  }
  return walk(contribution.nodes)
}

/** What the realm is handed. An ABSENT store is the named refusal `no-store-host`, not a stub. */
export interface ClientHalfDeps {
  /** At `U3` the channel hands its own ASYNC surface here and owns the turn (`D-311`). */
  readonly store?: ClientStoreSurface
  /** **THE PER-MODULE PROXY** (Stage 1, `D-370`): the same nine verbs with the caller named on every request. Absent
   *  falls back to `store`, so the ambient surface stays lawful where the broker does not stand. */
  readonly storeFor?: (module: string) => ClientStoreSurface
  readonly log?: (line: string, detail?: unknown) => void
  /** The broker's log route: the module named, the line carried to the journal. Absent falls back to `log`. */
  readonly logFor?: (module: string) => (line: string, detail?: unknown) => void
  /** **THE CALL ROUTE** (`D-371`): the caller's own declared tool, over the broker. Absent answers `call-unavailable`. */
  readonly callFor?: (module: string) => (tool: string, args?: unknown, policy?: CallPolicy) => Promise<CallAnswer>
  /** **THE EVENT BUS** (`D-375`): `emit`/`on` for this module. Absent is a no-op surface (a node fixture, not a host). */
  readonly eventsFor?: (module: string) => ModuleEvents
  /** **THE TAB DOOR** (`C-22`, `D-409`): the realm record and the caller's own template keys. Absent answers
   *  `tabs-unavailable` on every member, which is an absence and never an inert door (`D-129`). */
  readonly tabsFor?: (module: string) => TabsDoor
  /** **THE STORAGE DOOR, OVER THE BROKER** (`C-18`, `D-426`): `storage(name)` answers the module's own declared root through
   *  the wire. Absent answers `storage-unavailable` on every verb — a fixture with no main half is lawful, and the refusal
   *  names the missing door rather than handing back an inert member. */
  readonly storageFor?: (module: string) => (name: string) => StorageHandle
  /** **THE LIVE-NODE RESOLVER** (`D-453`): the host's runtime answers the `tree`/`clientAPI` handle for a pane/stage
   *  descriptor. Absent answers `null` on every call — a node fixture has no runtime, and that is an absence, not an
   *  inert member. */
  readonly nodeFor?: (module: string, descriptor: RenderNodeDescriptor) => LiveNodeHandle | null
  /** **THE RUNTIME RENDER SURFACE** (`D-464`): the realm's host answers the caller's `pane`/`stage`/`mount`/`withdraw`
   *  surface. Absent answers `render-unavailable` on every member — a node fixture has no runtime, an absence and not an
   *  inert target (`D-129`). */
  readonly renderFor?: (module: string) => RenderSurface
  /** **THE GRAPH AUTHORING HOOK** (`D-483`): a `ctx.graph` call made AFTER the client source's evaluation (a handler/event
   *  turn) is a render intent for an owned space; returning `true` means the pipeline took it and the static record is not
   *  written. Absent or `false` is the definition-time/static contribution path. */
  readonly graphFor?: (module: string, contribution: GraphContribution) => boolean
  /** **THE SESSION'S AUTH VIEW** (`D-581`): read-only roles and the change subscription; absent is the guest arm. */
  readonly authFor?: (module: string) => ModuleAuth
}

/** **THE ABSENT TAB DOOR** (`C-22`): a realm with no record still resolves the member and refuses every verb by name — a
 *  fixture is lawful without a tab record, and the refusal says which door was missing. */
const unavailableTabs = (): TabsDoor => {
  const refuse = (verb: string): Refusal => ({ status: 'refused', reason: 'tabs-unavailable', subject: verb, message: 'the realm holds no tab record' })
  return {
    list: async (): Promise<TabsListAnswer | Refusal> => refuse('list'),
    open: async (): Promise<TabsActAnswer> => refuse('open'),
    focus: async (): Promise<TabsActAnswer> => refuse('focus'),
    close: async (): Promise<TabsActAnswer> => refuse('close'),
    update: async (): Promise<TabsActAnswer> => refuse('update'),
  }
}

/** What ONE registration frame did (`S-23`'s realm inverse): whether it EVALUATED a source (a repeated delivery of the same
 *  text did not), and which authored ids it withdrew on the way — the runtime's to remove from the document. */
export interface RegistrationAnswer {
  readonly registered: boolean
  readonly withdrawn: readonly string[]
}

export interface ClientListenerRecord {
  readonly module: string
  readonly listener: string
  readonly handle: DeliveryHandle
}

export interface ActionRecord {
  readonly module: string
  readonly name: string
  /** THE CLOSURE THE MODULE REGISTERED (`C-10`, `D-313`): the host-side table's readable answer, so `renderer-wiring`'s
   *  install reads no private map and wraps nothing. */
  readonly fn: (ctx: never, ...args: unknown[]) => unknown
}

export interface ContributionRecord {
  readonly module: string
  readonly contribution: GraphContribution
}

export type DeliveryOutcome = {
  readonly status: 'delivered' | 'refused'
  readonly handle: DeliveryHandle
  readonly reason?: string
}

/** The capability router: ONE registration frame in, ONE five-member ctx out. */
export class CapabilityRouter {
  private readonly deps: ClientHalfDeps
  private registered: string[] = []
  private listenerRecords: ClientListenerRecord[] = []
  private actionRecords: ActionRecord[] = []
  private contributionRecords: ContributionRecord[] = []
  private readonly bodies = new Map<DeliveryHandle, (entry: ChannelEntry) => void>()
  private readonly handlers = new Map<string, (ctx: never, ...args: unknown[]) => unknown>()
  /** THE SOURCE EACH MODULE WAS REGISTERED WITH (`S-23`'s realm inverse): the census's re-send repeats the SAME source and
   *  adds nothing, while an UPDATE delivers a DIFFERENT one and REPLACES the module's registrations. A function entry keeps
   *  a marker, because the in-tree arm has no text to compare. */
  private readonly sources = new Map<string, string>()
  private noHost: ClientStoreSurface | null = null
  /** True only while the client source is being evaluated: `ctx.graph` then authors the static composition. */
  private evaluating = false

  /** Zero-arg stays lawful (`L2` §12's `I-2` constructs it so). */
  constructor(deps: ClientHalfDeps = {}) {
    this.deps = deps
  }

  /** A STRING is `L2` §9's `{module, client}` payload EVALUATED here; a function is the in-tree arm. */
  registerModule(module: string, entry: string | ((ctx: ClientHalfCtx) => void), frame?: RegistrationFrame): RegistrationAnswer {
    if (typeof module !== 'string' || module === '' || module.includes('.') || module.includes(':')) {
      this.log(`module register: invalid name ${JSON.stringify(String(module))} (no '.' and no ':')`)
      return { registered: false, withdrawn: [] }
    }
    // ONE frame per module — UNLESS THE SOURCE CHANGED (`S-23`'s realm inverse, `D-318`): the boot census RE-SENDS the same
    // frames and must add nothing, while `module.update` delivers a DIFFERENT source and must leave the OLD half GONE. So a
    // re-delivery of the same text is the no-op it always was, and a changed one WITHDRAWS this module's records first.
    const source = typeof entry === 'string' ? entry : `\u0000function:${String(entry)}`
    const standing = this.sources.get(module)
    let withdrawn: readonly string[] = []
    if (this.registered.includes(module)) {
      if (standing === source) return { registered: false, withdrawn: [] }
      withdrawn = this.withdrawModule(module)
    }
    this.sources.set(module, source)
    this.registered = [...this.registered, module]
    const ctx: ClientHalfCtx = {
      store: this.storeFor(module),
      // **THE DESCRIPTOR IS THE EVENT'S, THE HANDLE IS THE HOST'S** (`D-453`): the event stays transport-safe; this member
      // resolves the live reference for the caller's own pane/stage, or answers `null`.
      node: (descriptor) => this.deps.nodeFor?.(module, descriptor) ?? null,
      onDelivery: (listener, fn) => {
        const handle = moduleHandle(module, listener)
        this.listenerRecords = [...this.listenerRecords, { module, listener, handle }]
        this.bodies.set(handle, fn)
        return handle
      },
      action: (name, fn) => {
        this.actionRecords = [...this.actionRecords, { module, name, fn }]
        this.handlers.set(actionKey(module, name), fn)
      },
      graph: (contribution) => {
        const refusal = menusContributionRefusal(module, contribution, frame)
        if (refusal !== null) {
          this.log(`menus-contribution-refused: ${refusal}`, { module, parent: contribution.parent })
          return moduleHandle(module, `graph:${contribution.parent}`)
        }
        // **A POST-EVALUATION `ctx.graph` IS AN AUTHORING INTENT** (`D-483`): the pipeline owns the owned space and the
        // foundation applies it; the static composition list grows only during the client source's own evaluation.
        if (!this.evaluating && this.deps.graphFor?.(module, contribution) === true) {
          return moduleHandle(module, `graph:${contribution.parent}`)
        }
        this.contributionRecords = [...this.contributionRecords, { module, contribution }]
        return moduleHandle(module, `graph:${contribution.parent}`)
      },
      log: this.logFor(module),
      call: this.callFor(module),
      events: this.eventsFor(module),
      auth: this.deps.authFor?.(module) ?? absentModuleAuth(),
      tabs: this.deps.tabsFor?.(module) ?? unavailableTabs(),
      storage: this.storageFor(module),
      // **THE RUNTIME FOREST SURFACE** (`D-464`): the host's own; absent is a named refusal on every verb.
      render: this.deps.renderFor?.(module) ?? unavailableRenderSurface(),
    }
    if (typeof entry === 'string') {
      let run: (passed: ClientHalfCtx) => void
      try {
        run = evaluate(entry)
      } catch (error) {
        this.log('entry-malformed', message(error))
        return { registered: true, withdrawn }
      }
      this.evaluating = true
      try {
        run(ctx)
      } catch (error) {
        this.log('entry-threw', message(error))
      } finally {
        this.evaluating = false
      }
      return { registered: true, withdrawn }
    }
    this.evaluating = true
    try {
      entry(ctx)
    } catch (error) {
      this.log('entry-threw', message(error))
    } finally {
      this.evaluating = false
    }
    return { registered: true, withdrawn }
  }

  /** THE INVERSE, AT THE REALM GRAIN (`S-23`): every record this module stood on is dropped — its listeners and their
   *  bodies, its actions and their closures, its graph contributions — so the replacement starts from nothing. **The
   *  AUTHORED nodes it contributed are the RUNTIME's to remove** (`Runtime.withdraw`), because only the document knows
   *  which nodes a contribution added; this method answers the ids it was holding, so the caller can ask. */
  withdrawModule(module: string): readonly string[] {
    const ids: string[] = []
    for (const record of this.contributionRecords) {
      if (record.module !== module) continue
      collectAuthoredIds(record.contribution.nodes, ids)
    }
    this.registered = this.registered.filter((name) => name !== module)
    this.listenerRecords = this.listenerRecords.filter((record) => record.module !== module)
    this.actionRecords = this.actionRecords.filter((record) => record.module !== module)
    this.contributionRecords = this.contributionRecords.filter((record) => record.module !== module)
    for (const handle of [...this.bodies.keys()]) if (handle.startsWith(`module:${module}#`)) this.bodies.delete(handle)
    for (const key of [...this.handlers.keys()]) if (key.startsWith(`${module}\u0000`)) this.handlers.delete(key)
    this.sources.delete(module)
    return ids
  }

  modules(): readonly string[] {
    return [...this.registered]
  }

  listeners(): readonly ClientListenerRecord[] {
    return [...this.listenerRecords]
  }

  actions(): readonly ActionRecord[] {
    return [...this.actionRecords]
  }

  contributions(): readonly ContributionRecord[] {
    return [...this.contributionRecords]
  }

  /** The realm's ONE delivery entry: contained per handle, so one half's throw stops no other (`D-307`). The CLIENT
   *  half is fired with the ENTRY, so it reads the arm, the address, the data and the refusal it was handed
   *  (`ASM-MC-6`, `L1` §6 `M-11`). */
  fire(handle: DeliveryHandle, entry: ChannelEntry): DeliveryOutcome {
    const body = this.bodies.get(handle)
    if (body === undefined) return { status: 'refused', handle, reason: 'no-client-half: no listener stands under this handle' }
    try {
      body(entry)
      return { status: 'delivered', handle }
    } catch (error) {
      return { status: 'refused', handle, reason: message(error) }
    }
  }

  /** The realm's inverse of ONE registration frame; `false` where the module was never registered. */
  withdraw(module: string): boolean {
    if (!this.registered.includes(module)) return false
    const listeners = this.listenerRecords.filter((record) => record.module === module)
    for (const record of listeners) this.bodies.delete(record.handle)
    this.registered = this.registered.filter((name) => name !== module)
    this.listenerRecords = this.listenerRecords.filter((record) => record.module !== module)
    this.actionRecords = this.actionRecords.filter((record) => record.module !== module)
    this.contributionRecords = this.contributionRecords.filter((record) => record.module !== module)
    return true
  }

  private log(line: string, detail?: unknown): void {
    this.deps.log?.(line, detail)
  }

  /** The GIVEN writer, by identity — never a copy (`L2` §10, `D-311`). */
  /** The module's own proxy where the broker stands, else the ambient surface (`D-370`). */
  private storeFor(module: string): ClientStoreSurface {
    return this.deps.storeFor === undefined ? this.storeSurface() : this.deps.storeFor(module)
  }

  /** The module's own call route where the broker stands, else a named refusal (`D-371`). */
  private callFor(module: string): (tool: string, args?: unknown, policy?: CallPolicy) => Promise<CallAnswer> {
    if (this.deps.callFor !== undefined) return this.deps.callFor(module)
    return (tool) => Promise.resolve({
      status: 'refused',
      reason: 'call-unavailable',
      subject: tool,
      message: `no broker stands for ${module}'s call (${tool})`,
    })
  }

  /** **THE STORAGE DOOR** (`D-426`): the wire's own per-module door where the broker stands, else a named refusal. */
  private storageFor(module: string): (name: string) => StorageHandle {
    if (this.deps.storageFor !== undefined) return this.deps.storageFor(module)
    return unavailableStorage()
  }

  /** **THE MODULE'S EVENT SURFACE** (`D-375`): the broker's `emit`/`on` where it stands, else the named absence. */
  private eventsFor(module: string): ModuleEvents {
    if (this.deps.eventsFor !== undefined) return this.deps.eventsFor(module)
    return { emit: () => false, on: () => () => undefined }
  }

  /** The module's own log route where the broker stands, else the ambient sink. */
  private logFor(module: string): (line: string, detail?: unknown) => void {
    return this.deps.logFor === undefined ? (line, detail) => this.log(line, detail) : this.deps.logFor(module)
  }

  private storeSurface(): ClientStoreSurface {
    if (this.deps.store !== undefined) return this.deps.store
    this.noHost ??= noStoreHost()
    return this.noHost
  }
}

const actionKey = (module: string, name: string): string => `${module}\u0000${name}`

/** Every authored id a contributed forest carries, in document order (`css.id` first, then `props.id`, recursing). */
function collectAuthoredIds(nodes: readonly unknown[], into: string[]): void {
  for (const node of nodes) {
    const held = node as { readonly css?: { readonly id?: unknown }; readonly props?: Readonly<Record<string, unknown>>; readonly children?: readonly unknown[] }
    if (typeof held.css?.id === 'string') into.push(held.css.id)
    else if (typeof held.props?.['id'] === 'string') into.push(held.props['id'] as string)
    if (Array.isArray(held.children)) collectAuthoredIds(held.children, into)
  }
}

/** A client source is a function-STRING delivered as DATA and evaluated HERE (`C-15`, `D-308`). */
function evaluate(source: string): (ctx: ClientHalfCtx) => void {
  const factory: unknown = new Function(`"use strict"; return (${source});`)()
  if (typeof factory !== 'function') throw new Error('the delivered client source is not a function')
  return factory as (ctx: ClientHalfCtx) => void
}

/** **THE ABSENT STORAGE DOOR** (`C-18`, `D-426`): a realm with no main half resolves every name and refuses every verb
 *  `storage-unavailable`, as a RESOLVED value — an absence, never an inert member (`D-129`). */
function unavailableStorage(): (name: string) => StorageHandle {
  const refuse = (verb: string, root: string): Refusal => ({
    status: 'refused',
    reason: 'storage-unavailable',
    subject: `${root}:${verb}`,
    message: `this realm holds no storage host, so \`${verb}\` on '${root}' places nothing`,
  })
  return (name) => ({
    read: (path) => Promise.resolve(refuse('read', name)) as Promise<never>,
    write: (path, text) => Promise.resolve(refuse('write', name)) as Promise<never>,
    list: (path) => Promise.resolve(refuse('list', name)) as Promise<never>,
    remove: (path) => Promise.resolve(refuse('remove', name)) as Promise<never>,
  }) as StorageHandle
}

/** No writer handed in: EVERY data verb answers the named refusal `no-store-host`, as a RESOLVED value (`D-105`). */
function noStoreHost(): ClientStoreSurface {
  const refused = (verb: string): Refusal => ({
    status: 'refused',
    reason: 'no-store-host',
    subject: verb,
    message: `the realm holds no store writer yet, so \`${verb}\` is a request the channel executes at U3`,
  })
  const surface = {
    read: () => Promise.resolve(refused('read')),
    readLiteral: () => Promise.resolve(refused('readLiteral')),
    readTiered: () => Promise.resolve(refused('readTiered')),
    rollback: () => Promise.resolve(refused('rollback')),
    write: () => Promise.resolve(refused('write')),
    delete: () => Promise.resolve(refused('delete')),
    constraints: () => Promise.resolve(refused('constraints')),
    constraintOn: () => Promise.resolve(refused('constraintOn')),
    constraintOff: () => Promise.resolve(refused('constraintOff')),
    addConstraint: () => Promise.resolve(refused('addConstraint')),
    removeConstraint: () => Promise.resolve(refused('removeConstraint')),
    // **THE LISTENER VERBS TOO** (`D-470`): with no store there is nothing to listen to, so each names the absence rather
    // than an inert handle.
    listen: () => Promise.resolve(refused('listen')),
    unlisten: () => Promise.resolve(refused('unlisten')),
    register: () => Promise.resolve(refused('register')),
    removeListener: () => Promise.resolve(refused('removeListener')),
  }
  return surface as unknown as ClientStoreSurface
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}
