// src/main/modules/activation.ts — compile `entry`, run it with the MAIN half's five-member ctx (`C-17`'s service
// door is the fifth, `D-350`),
// collect the runtime declarations and tool registrations, register ONE store entry per DECLARED
// listener, mint the `ActiveRecord`, and run the inverse (`L2` §6, §9, §10; `design.md` §4).
//
// NOTHING REACHES THE STORE BEFORE THE COMPARISON: the four members are a literal, the store member
// refuses EVERY verb `reentrant-call` as a VALUE (`D-311`), and `compare` runs in both directions
// before `listen`/`register` is called once — so a refused activation leaves no store entry behind.
import {
  absentModuleAuth,
  moduleHandle,
  toolName,
  type HostInvocationContext,
  type ListenerBinding,
  type MainHalfCtx,
  type MainHalfStoreSurface,
  type ModuleHost,
  type ModuleManifest,
  type Refusal,
  type RefusalName,
  type StorageTable,
  type DialogueTable,
  type StoreSurface,
} from '../../shared/module-contract.js'
import type { Address, Listener } from 'provident-storeroom'
import { FOUNDATION, compare, declaredListeners, isFoundationTool, type Registrations } from './admission.js'
import { listenerHandle, registrationFrame } from './handles.js'
import { serviceTable, type ServiceTable } from './services.js'
import { unavailableStorageTable } from '../../shared/storage-door.js'
import { unavailableDialogueTable } from '../../shared/dialogue-door.js'
import { unavailableContentDoor } from '../../shared/astral-contracts.js'
import { addressWithinScope, foundationPairId, ownsStoreListenerHandle, pairOf, type StoreAddress } from '../../shared/store-scope.js'
import type { LoadedModule } from './loader.js'

export interface ActiveRecord {
  readonly name: string
  readonly version: string
  readonly manifest: ModuleManifest
  readonly tools: readonly string[]
  readonly listeners: readonly ListenerBinding[]
  /** THE DOOR's map, keyed by the FULL published name: what this activation's run filled, and what
   *  `invoke` reads AT THE TURN. It rides the RECORD and never `Activation`, so no listing consumer is
   *  handed a callable that outlives its activation (`L2` §11, `ASM-MS-4`). */
  readonly handlers: ReadonlyMap<string, (args: unknown, invocation?: HostInvocationContext) => unknown | Promise<unknown>>
  /** **THE ACTIVATION'S SERVICE TABLE** (`C-17`, `D-350`): one aborter per activation, so `withdraw` has ONE inverse to
   *  run and an in-flight request cannot outlive the module that raised it. */
  readonly services: ServiceTable
  /** **THE ACTIVATION'S STORAGE TABLE** (`C-18`, `D-403`): the declared roots the host placed, closed by `withdraw` — the
   *  files persist, the ACCESS does not (`S-23`'s rule at this door). */
  readonly storage: StorageTable
  /** **THE ACTIVATION'S DIALOGUE TABLE** (`C-23`, `D-413`): the declared dialogs the host can show, closed by `withdraw` —
   *  the grants die with the activation and no capability survives it. */
  readonly dialogues: DialogueTable
  /** **THE STORE CONSTRAINT PAIRS THIS ACTIVATION ADDED** (`D-468`): the withdrawal's inverse, so a module-installed
   *  shape cannot outlive its module. Only the pairs the module itself created; the host's family repair is not one. */
  readonly constraints: readonly { readonly address: unknown; readonly id: string }[]
  /** **THE DIRECT STORE LISTENERS THIS ACTIVATION INSTALLED** (`D-470`): their handles, so the withdrawal removes them. */
  readonly storeListeners: readonly string[]
}

export type ActivationOutcome =
  | { readonly ok: true; readonly record: ActiveRecord }
  | { readonly ok: false; readonly reason: RefusalName; readonly subject: string }

/** The mutable carrier the ctx writes through; `Registrations` is its read-only face for `compare`. */
interface RegistrationState {
  readonly tools: Set<string>
  readonly mains: Map<string, ((address: readonly string[]) => unknown) | null>
  readonly handlers: Map<string, (args: unknown, invocation?: HostInvocationContext) => unknown | Promise<unknown>>
  refusal: Refusal | null
}

export function activate(module: LoadedModule, host: ModuleHost, scope: readonly StoreAddress[] = []): ActivationOutcome {
  const manifest = module.manifest
  const state: RegistrationState = { tools: new Set(), mains: new Map(), handlers: new Map(), refusal: null }
  const registrations: Registrations = state
  // THE TABLE IS BUILT BEFORE THE ENTRY RUNS, so a `ctx.service` call from the entry's own body resolves; its `abort` is
  // the activation's inverse, and the table is dropped with the record.
  // **THE HOST BUILDS THE TABLE** (`D-599`, FR-25): the supervisor is a main-only object (it imports node builtins), so this
  // graph asks the host for the table exactly as it asks for `storageFor`/`dialogueFor`; absent is the pure 0.3.x table.
  const services: ServiceTable = host.serviceFor?.(manifest) ?? serviceTable(manifest.capabilities)
  // **AND THE STORAGE TABLE, BUILT BESIDE IT** (`C-18`, `D-403`): before the entry runs, so `ctx.storage` resolves from the
  // module's own body. **THE HOST BUILDS IT** (`storageFor`) — this graph reaches the renderer's bundle, so it imports no
  // filesystem — and its ABSENT arm resolves the names and refuses every verb `storage-unavailable`.
  const storage = host.storageFor?.(manifest) ?? unavailableStorageTable(manifest.capabilities)
  // **AND THE DIALOGUE TABLE, BUILT BESIDE IT** (`C-23`, `D-413`): the HOST shows the dialog and holds the grant, so this
  // graph imports no Electron and no fs; absent answers the pure arm, which resolves the names and refuses every verb.
  const dialogues = host.dialogueFor?.(manifest) ?? unavailableDialogueTable(manifest.capabilities)
  /** The pairs this activation adds, by id: the withdrawal's inverse (`D-468`). */
  const pairs = new Map<string, { readonly address: unknown; readonly id: string }>()
  /** The direct store listeners this activation installs, by handle and the handler NAME it named (`D-472`). */
  const storeListeners = new Map<string, string>()

  const ctx: MainHalfCtx = {
    store: moduleStore(host, manifest.name, scope, pairs, storeListeners),
    // **THE MAIN HALF'S LIVE-NODE RESOLVER** (`D-453`): a host with an SSR runtime answers the handle for the descriptor;
    // this app's main host leaves `nodeFor` absent, so the member answers `null` and is never inert.
    node: (descriptor) => host.nodeFor?.(manifest.name, descriptor) ?? null,
    service: (name) => services.handle(name),
    storage: (name) => storage.handle(name),
    dialogue: (name) => dialogues.handle(name),
    declare: (declaration) => {
      // THE DECLARATION'S HANDLE, AND NOT ITS ADDRESS (`AN-23`): two declarations at ONE address with distinct `client`
      // names are two declarations (`C-3`, `ASM-MC-7`), so keying this map by the address collapsed the second main over
      // the first and handed BOTH client halves the last one.
      const key = listenerHandle(manifest.name, declaration)
      // THE DECLARATION'S MAIN HALF ARRIVES IN ONE OF ITS TWO LAWFUL SPELLINGS: the MANIFEST carries it
      // as a function-STRING, and the ENTRY — already compiled code — hands the live function. Both are
      // the same half, so `compileMain` is the identity on the second and never a second member.
      const spelled: unknown = (declaration as { readonly main?: unknown }).main
      let compiled: ((address: readonly string[]) => unknown) | null = null
      if (typeof spelled === 'function') {
        compiled = spelled as (address: readonly string[]) => unknown
      } else if (typeof spelled === 'string' && spelled !== '') {
        try {
          compiled = compileSource(spelled) as (address: readonly string[]) => unknown
        } catch (error) {
          state.refusal ??= refusal('entry-malformed', key, message(error))
        }
      }
      state.mains.set(key, compiled)
      return moduleHandle(manifest.name, key)
    },
    tool: (tool, handler) => {
      const name = toolName(manifest.name, tool)
      if (isFoundationTool(tool, FOUNDATION)) {
        state.refusal ??= refusal('foundation-tool', name, `${name} occupies the foundation's own namespace`)
      }
      state.tools.add(name)
      // THE MAP THE DOOR READS (§3): keyed by the FULL published name, the closure the entry itself
      // handed `tool`, so `invoke` runs it with the state this run created (`D-307`, guardrail 12).
      state.handlers.set(name, handler)
      return name
    },
    log: (line, detail) => host.log(`module:${manifest.name}: ${line}`, detail),
    // **THE SIXTH KEY** (`D-375`): the host's event bus, bound to this module; a node fixture with no bus answers `false`
    // and a no-op withdrawal, which is an absence and not an inert member on a real host.
    events: {
      emit: (name, data) => host.events?.emit(manifest.name, name, data) ?? false,
      on: (name, fn) => host.events?.on(manifest.name, name, fn) ?? (() => undefined),
    },
    auth: host.authFor?.(manifest.name) ?? absentModuleAuth(),
    // **THE ELEVENTH KEY** (FR-PROVIDENT-ELECTRON-01, `D-633`): the host places the content door; absent, the pure arm
    // names the module and refuses every verb `content-store-unavailable`. Stage B lands the store behind this seam.
    content: host.contentFor?.(manifest.name) ?? unavailableContentDoor(manifest.name),
  }

  const entry = manifest.entry
  if (typeof entry === 'string' && entry !== '') {
    let run: (passed: MainHalfCtx) => unknown
    try {
      run = compileSource(entry) as (passed: MainHalfCtx) => unknown
    } catch (error) {
      return { ok: false, reason: 'entry-malformed', subject: message(error) }
    }
    try {
      run(ctx)
    } catch (error) {
      return { ok: false, reason: 'entry-threw', subject: message(error) }
    }
  }

  const mismatch = compare(manifest.capabilities, registrations, manifest.name)
  if (mismatch !== null) return { ok: false, reason: mismatch.reason, subject: mismatch.subject }
  if (state.refusal !== null) return { ok: false, reason: state.refusal.reason, subject: state.refusal.subject }

  const bindings: ListenerBinding[] = []
  for (const declaration of declaredListeners(manifest.capabilities)) {
    const handle = listenerHandle(manifest.name, declaration)
    const main = state.mains.get(handle) ?? null
    if (typeof declaration.main === 'string' && declaration.main !== '' && main === null) {
      return { ok: false, reason: 'declaration-overstated', subject: handle }
    }
    bindings.push({ address: declaration.address, handle, ...(main === null ? {} : { main }) })
    try {
      // ONE store entry per DECLARATION, under the declaration's ONE handle (`D-307`, `L2` §4). The
      // watching is a SET of addresses and the declaration names one (`C-3`'s chosen narrowing).
      host.store.listen(handle, [declaration.address])
      // The body the store holds: the entry's own main half, or the PASSTHROUGH arm the channel reads —
      // never an absence (`D-307`). `contained` is the containment `U3`'s binding inherits.
      host.store.register(handle, bindable(main ?? passthrough(declaration.address)))
    } catch (error) {
      return { ok: false, reason: 'entry-threw', subject: `${handle}: ${message(error)}` }
    }
  }

  const frame = registrationFrame(manifest)
  if (frame !== null) host.sendRegistration(frame)
  // **THE SPAWN IS QUEUED AFTER THE ENTRY RETURNS** (`D-599`, FR-25): a module's synchronous `ctx.events.on('service-ready', …)`
  // is installed before this microtask runs, so the ready event cannot precede its listener. The activation itself never blocks.
  const startServices = services.start
  if (startServices !== undefined) queueMicrotask(() => { void startServices.call(services) })

  return {
    ok: true,
    record: {
      name: manifest.name,
      version: manifest.version,
      manifest,
      tools: [...state.tools],
      listeners: bindings,
      handlers: state.handlers,
      services,
      storage,
      dialogues,
      constraints: [...pairs.values()],
      storeListeners: [...storeListeners.keys()],
    },
  }
}

/** The inverses, contained: BOTH of one entry's own store-side verbs as a UNIT, in reverse of the
 *  registration order, each inside its own `catch`. A failed body-withdrawal ABORTS that entry's pair,
 *  so the watching the retry needs is never consumed (`L2` §6, guardrail 10). */
export function withdraw(record: ActiveRecord, store: StoreSurface): readonly string[] {
  const failures: string[] = []
  // **THE SERVICE INVERSE RUNS FIRST** (`C-17`, `S-23`): a withdrawal stops the module's egress before its store entries
  // are torn down, so nothing a deactivate leaves in flight can land after the module is gone. Idempotent, and total.
  record.services.abort()
  // **AND THE STORAGE DOOR CLOSES** (`C-18`, `D-403`): the files stay — durability is the capability — and every handle the
  // module still holds answers `storage-withdrawn`, so nothing can write after the activation is gone.
  record.storage.close()
  // **AND THE DIALOGUE DOOR CLOSES** (`C-23`): a handle the module still holds answers `dialogue-withdrawn`, and the grant the
  // operator's last pick created does not outlive the activation.
  record.dialogues.close()
  // **THE MODULE'S DIRECT STORE LISTENERS LEAVE WITH IT** (`D-470`): the same inverse the declared listeners take.
  for (const handle of record.storeListeners) {
    for (const verb of ['removeListener', 'unlisten'] as const) {
      try {
        store[verb](handle as never)
      } catch {
        /* contained: already gone, or the store's own refusal — the withdrawal still completes */
      }
    }
  }
  // **THE MODULE'S OWN STORE CONSTRAINTS LEAVE WITH IT** (`D-468`): a module-installed shape cannot outlive the activation.
  // A pair already gone is not a withdrawal failure; the removal is contained per pair.
  for (const pair of record.constraints) {
    try {
      store.removeConstraint(pair as never)
    } catch {
      /* already removed, or the store's own refusal — the withdrawal still completes */
    }
  }
  for (const binding of [...record.listeners].reverse()) {
    for (const verb of ['removeListener', 'unlisten'] as const) {
      try {
        store[verb](binding.handle)
      } catch (error) {
        failures.push(`${binding.handle}: ${message(error)}`)
        break
      }
    }
    if (failures.length > 0) break
  }
  return failures
}

/** **THE MAIN HALF'S STORE IS THE HOST'S STORE** (`D-467`), SCOPED TO ITS DECLARED ADDRESSES (`D-468`): reads and writes the
 *  app's own store through the same facade the channel's writer owns, so every write it makes is a journaled turn and its
 *  deliveries fire as any other's. Four bounds stand:
 *  · the four LISTENER verbs are refused `listener-declaration-required` — a main half declares listeners through
 *    `capabilities.listeners` or `ctx.declare`, never by naming a store handle;
 *  · `write`/`delete` must lie within the activation's EFFECTIVE scope (its `addresses`, its families' `[root]`s and the
 *    roots declared by the modules it requires) — a foreign address is `store-foreign`;
 *  · store constraints are scoped to that same data, and to pair ids it created; a foundation handle namespace is never
 *    its to name (`D-466`);
 *  · a mutating verb called while a delivery is in flight answers `reentrant-call` (`host.reentrant`), so the writer's
 *    turn is never re-entered from a listener body.
 *  A node fixture with no writer still answers the same refusals rather than throwing (`D-105`). */
function moduleStore(
  host: ModuleHost,
  name: string,
  scope: readonly StoreAddress[],
  pairs: Map<string, { readonly address: unknown; readonly id: string }>,
  listeners: Map<string, string>,
): MainHalfStoreSurface {
  const constraintVerbs: ReadonlySet<string> = new Set(['addConstraint', 'constraintOn', 'constraintOff', 'removeConstraint'])
  const refusal = (reason: RefusalName, subject: string, message: string): Refusal => ({ status: 'refused', reason, subject, message })
  const turn = (verb: string): Refusal | null => host.reentrant?.() === true
    ? refusal('reentrant-call', verb, `a main half's '${verb}' from inside a delivery would re-enter the channel's write turn`)
    : null
  const writeScope = (verb: string, address: unknown): Refusal | null => addressWithinScope(address, scope)
    ? null
    : refusal('store-foreign', JSON.stringify(address ?? null), `the address ${JSON.stringify(address ?? null)} is outside this module's declared store data (its addresses, its families' roots and its dependencies' declared addresses) (${verb})`)
  const guard = (verb: string, pair: unknown, needsOwn: boolean): Refusal | null => {
    if (!constraintVerbs.has(verb)) return null
    const held = pairOf(pair)
    if (held.id === '') return refusal('constraint-malformed', verb, 'a store constraint pair must carry its own non-empty id')
    if (foundationPairId(held.id)) {
      return refusal('constraint-id-refused', held.id, `'${held.id}' is a foundation-owned handle namespace; a module names its own store constraint id`)
    }
    if (needsOwn && !pairs.has(held.id)) {
      return refusal('constraint-foreign', held.id, `'${held.id}' is not a pair this module created; a module enables, disables and removes only its own store constraints`)
    }
    for (const address of held.addresses) {
      if (!addressWithinScope(address, scope)) {
        return refusal('constraint-foreign', JSON.stringify(address), `the address ${JSON.stringify(address)} is outside this module's declared store data`)
      }
    }
    return null
  }
  /** **A DIRECT STORE LISTENER MUST NAME THE MODULE'S OWN `module:<name>:store:<key>`** (`D-470`): the declaration path's
   *  `#`-spelled handles and another module's namespace are not its to take. */
  const listenerScope = (verb: string, handle: unknown): Refusal | null => ownsStoreListenerHandle(name, handle)
    ? null
    : refusal('listener-handle-refused', String(handle), `a direct store listener names 'module:${name}:store:<key>'; a declaration handle and another module's namespace are not its to take (${verb})`)
  const listenerAddresses = (verb: string, addresses: unknown): Refusal | null => {
    if (!Array.isArray(addresses)) return refusal('constraint-malformed', verb, 'a store listener names a set of addresses')
    for (const address of addresses) {
      if (!addressWithinScope(address, scope)) {
        return refusal('store-foreign', JSON.stringify(address), `the listener address ${JSON.stringify(address)} is outside this module's declared store data`)
      }
    }
    return null
  }
  const remember = (pair: unknown): void => {
    const held = pairOf(pair)
    if (held.id === '' || held.addresses.length === 0) return
    // The pair's ORIGINAL `address` member (a single address or a set) is the removal's shape; a flattened first element
    // would remove only one address of a multi-address pair.
    const spelled = (pair !== null && typeof pair === 'object' ? (pair as { readonly address?: unknown }).address : undefined) ?? held.addresses[0]
    pairs.set(held.id, { id: held.id, address: spelled })
  }
  const surface = {
    read: (...args: Parameters<StoreSurface['read']>) => host.store.read(...args),
    readLiteral: (...args: Parameters<StoreSurface['readLiteral']>) => host.store.readLiteral(...args),
    readTiered: (...args: Parameters<StoreSurface['readTiered']>) => host.store.readTiered(...args),
    rollback: (...args: Parameters<StoreSurface['rollback']>) => host.store.rollback(...args),
    write: (...args: Parameters<StoreSurface['write']>) => {
      const blocked = turn('write') ?? writeScope('write', args[0])
      if (blocked !== null) return blocked as never
      return host.store.write(...args)
    },
    delete: (...args: Parameters<StoreSurface['delete']>) => {
      const blocked = turn('delete') ?? writeScope('delete', args[0])
      if (blocked !== null) return blocked as never
      return host.store.delete(...args)
    },
    constraints: () => host.store.constraints(),
    addConstraint: (...args: Parameters<StoreSurface['addConstraint']>) => {
      const blocked = turn('addConstraint') ?? guard('addConstraint', args[0], false)
      if (blocked !== null) return blocked as never
      const answer = host.store.addConstraint(...args)
      remember(args[0])
      return answer
    },
    constraintOn: (...args: Parameters<StoreSurface['constraintOn']>) => {
      const blocked = turn('constraintOn') ?? guard('constraintOn', args[0], true)
      if (blocked !== null) return blocked as never
      return host.store.constraintOn(...args)
    },
    constraintOff: (...args: Parameters<StoreSurface['constraintOff']>) => {
      const blocked = turn('constraintOff') ?? guard('constraintOff', args[0], true)
      if (blocked !== null) return blocked as never
      return host.store.constraintOff(...args)
    },
    removeConstraint: (...args: Parameters<StoreSurface['removeConstraint']>) => {
      const blocked = turn('removeConstraint') ?? guard('removeConstraint', args[0], true)
      if (blocked !== null) return blocked as never
      const answer = host.store.removeConstraint(...args)
      pairs.delete(pairOf(args[0]).id)
      return answer
    },
    listen: (handle: string, addresses: readonly (readonly (string | number)[])[], name?: string) => {
      const blocked = turn('listen') ?? listenerScope('listen', handle) ?? listenerAddresses('listen', addresses)
      if (blocked !== null) return blocked as never
      const answer = host.store.listen(handle as never, addresses as never)
      listeners.set(handle, typeof name === 'string' && name !== '' ? name : handle)
      return answer
    },
    unlisten: (handle: string) => {
      const blocked = turn('unlisten') ?? listenerScope('unlisten', handle)
      if (blocked !== null) return blocked as never
      const answer = host.store.unlisten(handle as never)
      listeners.delete(handle)
      return answer
    },
    register: (handle: string, listener: (address: never, name: string) => unknown) => {
      const blocked = turn('register') ?? listenerScope('register', handle)
      if (blocked !== null) return blocked as never
      // **THE HANDLER NAME RIDES THE DELIVERY** (`D-472`): the body registered at the handle is the channel/facade's, and
      // it hands the module's body `(address, name)` so one body can tell which listener fired.
      const name = listeners.get(handle) ?? handle
      return host.store.register(handle as never, ((address: never) => listener(address, name)) as never)
    },
    removeListener: (handle: string) => {
      const blocked = turn('removeListener') ?? listenerScope('removeListener', handle)
      if (blocked !== null) return blocked as never
      const answer = host.store.removeListener(handle as never)
      listeners.delete(handle)
      return answer
    },
  }
  return surface as unknown as MainHalfStoreSurface
}

/** The body a main-less declaration stands on: the channel carries the address to its client half. */
function passthrough(address: readonly string[]): (delivered: readonly string[]) => unknown {
  return (delivered) => {
    void address
    return delivered
  }
}

/** The store's `Listener` is `(Address) => void`; the declaration's half is `(string[]) => unknown`. This is a TYPE
 *  adapter and NOT containment: the MAIN HALF'S THROW IS THE CHANNEL BINDING'S to contain (`S-11`, `D-105`), and the
 *  value the body answers must reach the store's loop so the receipt carries it. */
function bindable(body: (address: readonly string[]) => unknown): Listener {
  return ((address: Address) => body(address as readonly string[])) as Listener
}

/** **THE MAIN REALM'S ONE COMPILER FOR CODE THAT ARRIVES AS SOURCE TEXT** (`D-345`, `AN-36`): a module's `entry`, a
 *  listener declaration's `main` half and — since `S-19`'s grammar rev — a constraint body that crossed as a
 *  function-STRING all come through here, so a fourth spelling would be a second compiler and a review's red. A source
 *  that will not compile, or that compiles to something other than a function, THROWS: the caller names the refusal
 *  (`entry-malformed` at activation, `template-constraint-unresolved` at the tab-template owner's pass) and never
 *  re-words this sentence. */
export function compileSource(source: string): (passed: never) => unknown {
  const factory: unknown = new Function(`"use strict"; return (${source});`)()
  if (typeof factory !== 'function') throw new Error('the delivered source is not a function')
  return factory as (...args: never[]) => unknown
}

function refusal(reason: RefusalName, subject: string, detail: string): Refusal {
  return { status: 'refused', reason, subject, message: `${reason}: ${subject} (${detail})` }
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}
