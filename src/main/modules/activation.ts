// src/main/modules/activation.ts — compile `entry`, run it with the MAIN half's five-member ctx (`C-17`'s service
// door is the fifth, `D-350`),
// collect the runtime declarations and tool registrations, register ONE store entry per DECLARED
// listener, mint the `ActiveRecord`, and run the inverse (`L2` §6, §9, §10; `design.md` §4).
//
// NOTHING REACHES THE STORE BEFORE THE COMPARISON: the four members are a literal, the store member
// refuses EVERY verb `reentrant-call` as a VALUE (`D-311`), and `compare` runs in both directions
// before `listen`/`register` is called once — so a refused activation leaves no store entry behind.
import {
  moduleHandle,
  toolName,
  type ListenerBinding,
  type MainHalfCtx,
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
  readonly handlers: ReadonlyMap<string, (args: unknown) => unknown>
  /** **THE ACTIVATION'S SERVICE TABLE** (`C-17`, `D-350`): one aborter per activation, so `withdraw` has ONE inverse to
   *  run and an in-flight request cannot outlive the module that raised it. */
  readonly services: ServiceTable
  /** **THE ACTIVATION'S STORAGE TABLE** (`C-18`, `D-403`): the declared roots the host placed, closed by `withdraw` — the
   *  files persist, the ACCESS does not (`S-23`'s rule at this door). */
  readonly storage: StorageTable
  /** **THE ACTIVATION'S DIALOGUE TABLE** (`C-23`, `D-413`): the declared dialogs the host can show, closed by `withdraw` —
   *  the grants die with the activation and no capability survives it. */
  readonly dialogues: DialogueTable
}

export type ActivationOutcome =
  | { readonly ok: true; readonly record: ActiveRecord }
  | { readonly ok: false; readonly reason: RefusalName; readonly subject: string }

/** The mutable carrier the ctx writes through; `Registrations` is its read-only face for `compare`. */
interface RegistrationState {
  readonly tools: Set<string>
  readonly mains: Map<string, ((address: readonly string[]) => unknown) | null>
  readonly handlers: Map<string, (args: unknown) => unknown>
  refusal: Refusal | null
}

export function activate(module: LoadedModule, host: ModuleHost): ActivationOutcome {
  const manifest = module.manifest
  const state: RegistrationState = { tools: new Set(), mains: new Map(), handlers: new Map(), refusal: null }
  const registrations: Registrations = state
  // THE TABLE IS BUILT BEFORE THE ENTRY RUNS, so a `ctx.service` call from the entry's own body resolves; its `abort` is
  // the activation's inverse, and the table is dropped with the record.
  const services = serviceTable(manifest.capabilities)
  // **AND THE STORAGE TABLE, BUILT BESIDE IT** (`C-18`, `D-403`): before the entry runs, so `ctx.storage` resolves from the
  // module's own body. **THE HOST BUILDS IT** (`storageFor`) — this graph reaches the renderer's bundle, so it imports no
  // filesystem — and its ABSENT arm resolves the names and refuses every verb `storage-unavailable`.
  const storage = host.storageFor?.(manifest) ?? unavailableStorageTable(manifest.capabilities)
  // **AND THE DIALOGUE TABLE, BUILT BESIDE IT** (`C-23`, `D-413`): the HOST shows the dialog and holds the grant, so this
  // graph imports no Electron and no fs; absent answers the pure arm, which resolves the names and refuses every verb.
  const dialogues = host.dialogueFor?.(manifest) ?? unavailableDialogueTable(manifest.capabilities)

  const ctx: MainHalfCtx = {
    store: refusingStore(),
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

/** The MAIN half's store: every verb a `Refusal` by name, in place of a throw (`D-105`, `L2` §10). */
function refusingStore(): StoreSurface {
  const refused = (verb: string): Refusal => ({
    status: 'refused',
    reason: 'reentrant-call',
    subject: verb,
    message: `a main half opens no store verb: the channel owns every write turn (${verb})`,
  })
  const surface = {
    read: () => refused('read'),
    readLiteral: () => refused('readLiteral'),
    readTiered: () => refused('readTiered'),
    rollback: () => refused('rollback'),
    write: () => refused('write'),
    delete: () => refused('delete'),
    constraints: () => refused('constraints'),
    listen: () => refused('listen'),
    unlisten: () => refused('unlisten'),
    addConstraint: () => refused('addConstraint'),
    constraintOn: () => refused('constraintOn'),
    constraintOff: () => refused('constraintOff'),
    removeConstraint: () => refused('removeConstraint'),
    register: () => refused('register'),
    removeListener: () => refused('removeListener'),
  }
  return surface as unknown as StoreSurface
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
