// src/main/modules/index.ts — `createModuleExecutor` and `L2` §11's FIVE doors (`design.md` §3–§4).
//
// `install` is §4–§5 in one act: load, admit, resolve against the host's ONE application number, then
// activate in the RESOLVER's order and not the delivery's; `deactivate` is §4's inverse; `activations()`
// answers the records in that same order, so no caller sorts (`D-304`); and `invoke` is THE DOOR — the
// ONE route by which the transport reaches a `module:<name>.<tool>` handler, reading the handler map the
// standing record's own activation filled, AT THE TURN, so a name `deactivate` has deleted is refused by
// value rather than run (`L2` §11, `ASM-MS-4`, `D-105`). The host gains NO fifth member: the door is what
// the executor ANSWERS, and the host is only what it is GIVEN.
import type {
  StorageTable,
  Activation,
  CoeffectFacts,
  ModuleCoeffects,
  DeactivationVerdict,
  InvocationCaller,
  InvocationRefusal,
  ModuleDelivery,
  ModuleExecutor,
  ModuleHost,
  ModuleManifest,
  ModuleStatus,
  ModuleVerdict,
  RefusalName,
} from '../../shared/module-contract.js'
import { FOUNDATION, admitAddresses, admitApp, admitConstraints, admitDeclaration, admitDialogues, admitFamilies, admitPublicTools, admitRequests, admitServices, admitSettings, admitSource, admitStorage, admitStyles, admitTiles } from './admission.js'
import { admitAuth } from '../auth/admission.js'
import { activate, withdraw, type ActivationOutcome, type ActiveRecord } from './activation.js'
import { activationOf, classifyCoeffects } from './coeffects.js'
import { resolveMove, type ProvisionMove } from './moves.js'
import { loadDelivery, type LoadedModule } from './loader.js'
import { registrationFrame } from './handles.js'
import { mintInvocation, settleInvocation } from './invocation.js'
import { resolve, type Candidate } from './resolver.js'
import { findConstraintCycle, type ConstraintRow } from '../../shared/module-broker.js'
import { publicToolsOf } from '../../shared/app-namespace.js'
import { effectiveScope, type ScopedCapabilities } from '../../shared/store-scope.js'
import type { ModuleAppDeclaration } from '../../shared/types.js'

/** The refusal shape both admission and the resolver answer with — a name AND its subject. */
type Reasoned = { readonly reason: RefusalName; readonly subject: string }

export function createModuleExecutor(host: ModuleHost): ModuleExecutor {
  /** **THE TWO SETS** (`D-331`): `held` is ADMITTED (a manifest stands, active or not) and `records`/`order` are ACTIVE.
   *  Before the move source they were one set; the classification needs the split, because a module whose co-effects are
   *  unsatisfied is INSTALLED and INACTIVE — and it must keep its manifest, or a later provision could not re-activate it
   *  (`ASM-AC-2`: activation IS `activate`, and there is no second install path). */
  const held = new Map<string, LoadedModule>()
  let admittedOrder: readonly string[] = []
  const records = new Map<string, ActiveRecord>()
  let order: readonly string[] = []
  /** **THE LAST ACTIVATION'S REFUSAL, BY NAME** (`D-463`): written at every refusal site and cleared whenever the name
   *  activates (or is lawfully deactivated), so `status()` reads the SAME instant the two sets answer. It is not a fourth
   *  state: a name absent from this table has no refusal, and `records` alone decides `loaded`. */
  const refusals = new Map<string, Reasoned>()

  /** The facts the classification reads: the host's answer where the composition supplies one (the app's three stores);
   *  otherwise the executor's own — the ACTIVE modules, and the addresses their listeners provisioned. */
  const factsOf = (): CoeffectFacts => {
    const supplied = host.facts
    if (supplied !== undefined) {
      try {
        return supplied()
      } catch (error) {
        host.log('coeffect-facts-threw', message(error))
      }
    }
    const modules = order
      .filter((name) => records.has(name))
      .map((name) => ({ name, version: (records.get(name) as ActiveRecord).version }))
    const addresses: (readonly (string | number)[])[] = []
    for (const name of order) {
      const record = records.get(name)
      if (record === undefined) continue
      for (const listener of record.listeners) addresses.push(listener.address)
    }
    return { modules, addresses, panes: [], groups: [], placeholders: [] }
  }

  /** Every admitted module's co-effects, in the order it was admitted — the index `dependentsOf` reads. */
  const coeffectsOf = (): ReadonlyMap<string, ModuleCoeffects | undefined> => {
    const out = new Map<string, ModuleCoeffects | undefined>()
    for (const name of admittedOrder) {
      const module = held.get(name)
      if (module !== undefined) out.set(name, module.manifest.coeffects)
    }
    return out
  }

  /** The activator set's IDENTITY for the announcement's gate — a name, its version and the tools it publishes. */
  const activationKey = (): string =>
    order
      .filter((name) => records.has(name))
      .map((name) => {
        const record = records.get(name) as ActiveRecord
        return `${name}\u0000${record.version}\u0000${[...record.tools].sort().join(',')}`
      })
      .join('\u0001')

  /** **THE ONE ANNOUNCEMENT** (`D-330`): every change to the activator set calls this once, after its write. TOTAL — a host
   *  with no sink answers nothing, and a sink that throws is CONTAINED (the act it reports already landed). */
  const announce = (): void => {
    // **THE BRANDING FOLLOWS THE SAME SET** (`D-497`): the last active declarer wins, and a deactivation recomputes the
    // winner from the standing order, so a module that owns the app name/icon never outlives its activation. The sink is
    // called whether or not a branding host stands; an absent one is the node-fixture arm.
    syncBranding()
    const sink = host.onActivationChanged
    if (sink === undefined) return
    try {
      sink()
    } catch (error) {
      host.log('activation-sink-threw', message(error))
    }
  }

  /** **THE ACTIVE BRANDING, BY THE RESOLVER'S LAST WORD** (`D-497`): the last active module in `order` that declares
   *  `capabilities.app`. One global name/icon, so a second declarer wins only while it is active; the host is told only when
   *  the effective declaration CHANGED, and `null` is the default (the foundation's own name, no custom icon, no loading). */
  let lastBranding = ''
  const effectiveBranding = (): ModuleAppDeclaration | null => {
    for (let index = order.length - 1; index >= 0; index -= 1) {
      const app = records.get(order[index])?.manifest.capabilities?.app
      if (app !== undefined) return app
    }
    return null
  }
  const syncBranding = (): void => {
    const app = effectiveBranding()
    const key = app === null ? '' : JSON.stringify(app)
    if (key === lastBranding) return
    lastBranding = key
    try {
      host.appBranding?.(app)
    } catch (error) {
      host.log('app-branding-threw', message(error))
    }
  }

  /** **THE EFFECTIVE STORE SCOPE OF EVERY ADMITTED NAME** (`D-468`): a module's own declared addresses and families,
   *  plus every root declared by a module it requires. The `held` map is the ONE manifest table the executor owns, so the
   *  main half and the client frame read the same declaration. */
  const scopeOf = (name: string): readonly (readonly (string | number)[])[] =>
    effectiveScope(name, new Map<string, ScopedCapabilities | undefined>(
      [...held].map(([heldName, module]) => [heldName, module.manifest.capabilities]),
    ))

  const rejected = (module: LoadedModule, refusal: Reasoned): ModuleVerdict => ({
    status: 'rejected',
    name: module.manifest.name,
    version: module.manifest.version,
    // THE NAME *AND* the thing it refused (`ASM-MS-3`, `D-105`).
    reason: `${refusal.reason}: ${refusal.subject}`,
  })

  const sendFrame = (manifest: ModuleManifest): void => {
    const frame = registrationFrame(manifest)
    if (frame !== null) host.sendRegistration(frame)
  }

  /** The withdrawal WITHOUT the announcement or the move: the move's own performing half calls it, so a dependent's
   *  deactivation does not re-enter the raise. */
  const withdrawActive = (name: string): DeactivationVerdict => {
    const record = records.get(name)
    if (record === undefined) return { status: 'no-op', name }
    const failures = withdraw(record, host.store)
    if (failures.length > 0) return { status: 'rejected', name, reason: failures[0] as string }
    records.delete(name)
    refusals.delete(name)
    order = order.filter((standing) => standing !== name)
    return { status: 'deactivated', name }
  }

  /** The activation from the ADMITTED manifest — the inverse of `withdrawActive`, and the only activation path. */
  const activateAdmitted = (name: string): boolean => {
    const module = held.get(name)
    if (module === undefined || records.has(name)) return false
    let made: ActivationOutcome
    try {
      made = activate(module, host, scopeOf(name))
    } catch (error) {
      made = { ok: false, reason: 'entry-threw', subject: message(error) }
    }
    if (!made.ok) {
      refusals.set(name, { reason: made.reason, subject: made.subject })
      host.log('re-activation-refused', `${name}: ${made.reason}: ${made.subject}`)
      return false
    }
    refusals.delete(name)
    records.set(name, made.record)
    order = admittedOrder.filter((entry) => records.has(entry))
    return true
  }

  /** **THE MOVE SOURCE** (`S-24` §3, `D-331`): each module that changed raises the provisions it NAMED — its panes, groups,
   *  placeholders, listener addresses — and, for the modules kind, ONE SUBJECT PER DEPENDENCY DECLARATION that names it (the
   *  declaration's own `name + range` spelling is the subject `dependentsOf` compares). A bounded fixpoint (eight rounds)
   *  carries a chain; `resolveMove` answers only the DIFFERENCE, so a settled set costs one empty round. */
  const raiseMoves = (movers: readonly string[]): void => {
    let wave = [...new Set(movers)]
    for (let round = 0; round < 8 && wave.length > 0; round += 1) {
      const state = {
        coeffects: coeffectsOf(),
        facts: factsOf(),
        admitted: new Set(held.keys()),
        active: new Set(order),
      }
      const moves: ProvisionMove[] = []
      const seen = new Set<string>()
      const push = (kind: ProvisionMove['kind'], subject: string): void => {
        if (subject === '') return
        const key = `${kind}\u0000${subject}`
        if (seen.has(key)) return
        seen.add(key)
        moves.push({ kind, subject })
      }
      for (const name of wave) {
        const manifest = held.get(name)?.manifest
        if (manifest === undefined) continue
        for (const pane of manifest.capabilities.panes ?? []) push('panes', pane.paneId)
        for (const group of manifest.capabilities.groups ?? []) push('groups', group.id)
        for (const placeholder of manifest.capabilities.placeholders ?? []) push('placeholders', placeholder)
        for (const listener of manifest.capabilities.listeners ?? []) push('addresses', listener.address.join('/'))
        for (const [, other] of held) {
          for (const dependency of other.manifest.coeffects?.modules ?? []) {
            if (dependency.name === name) push('modules', `${dependency.name} ${dependency.versionRange}`)
          }
        }
      }
      const nextDeactivate = new Set<string>()
      const nextActivate = new Set<string>()
      for (const move of moves) {
        const answer = resolveMove(move, state)
        for (const name of answer.deactivate) if (state.active.has(name)) nextDeactivate.add(name)
        for (const name of answer.activate) if (!state.active.has(name)) nextActivate.add(name)
      }
      if (nextDeactivate.size === 0 && nextActivate.size === 0) return
      for (const name of nextDeactivate) withdrawActive(name)
      for (const name of nextActivate) activateAdmitted(name)
      announce()
      wave = [...nextDeactivate, ...nextActivate]
    }
  }

  const install = (delivery: ModuleDelivery): readonly ModuleVerdict[] => {
    const before = activationKey()
    let loaded: readonly LoadedModule[]
    try {
      loaded = loadDelivery(delivery)
    } catch (error) {
      // A delivery that is not a manifest is CONTAINED as a verdict and never thrown across the door.
      return [{ status: 'rejected', name: '', version: '', entry: `entry-malformed: ${message(error)}` } as unknown as ModuleVerdict]
    }

    // **EVERY DELIVERED NAME'S OLD REFUSAL IS RETIRED BEFORE THIS DELIVERY IS JUDGED** (`D-463`): each answer below either
    // clears it (installed/updated/no-op/inactive) or writes this delivery's own refusal, so the table never lags a name.
    for (const module of loaded) refusals.delete(module.manifest.name)
    const refused = new Map<string, Reasoned>()
    // **ONE NAME, ONE MANIFEST** (`D-414`): a delivery carrying two under one name used to coalesce silently (the map kept the
    // last), so a module could be replaced by a duplicate inside its own delivery. The name is refused, and both entries
    // with it — a verdict naming the name is the only answer that does not pick a winner.
    const nameCounts = new Map<string, number>()
    for (const module of loaded) nameCounts.set(module.manifest.name, (nameCounts.get(module.manifest.name) ?? 0) + 1)
    for (const [name, count] of nameCounts) {
      if (count > 1) refused.set(name, { reason: 'module-duplicate', subject: name })
    }
    // **THE AUTH GATES READ THE WHOLE SET'S ROLE DECLARATIONS** (`D-567`): the held modules and this delivery are the
    // closure the per-manifest judge sees, so a foreign role's owner can be checked when it stands.
    const admissionManifests = new Map<string, ModuleManifest>()
    for (const [name, module] of held) admissionManifests.set(name, module.manifest)
    for (const module of loaded) admissionManifests.set(module.manifest.name, module.manifest)
    for (const module of loaded) {
      for (const check of [
        admitSource,
        admitApp,
        admitTiles,
        admitServices,
        admitStorage,
        admitFamilies,
        admitStyles,
        admitSettings,
        admitDialogues,
        (candidate: LoadedModule) => admitPublicTools(candidate, host.appNamespace ?? null),
        (candidate: LoadedModule) => admitDeclaration(candidate, FOUNDATION),
        admitRequests,
        admitConstraints,
        admitAddresses,
        (candidate: LoadedModule) => admitAuth(candidate, { manifests: admissionManifests }),
      ]) {
        const admission = check(module)
        if (!admission.ok && !refused.has(module.manifest.name)) refused.set(module.manifest.name, admission)
      }
    }

    const incoming = new Map<string, LoadedModule>()
    for (const module of loaded) {
      if (!refused.has(module.manifest.name)) incoming.set(module.manifest.name, module)
    }

    // **ONE AUTHOR PER FAMILY ROOT, ACROSS THE SET** (`C-5`, `C-19`): a module names a root and the host mints it, so two
    // modules naming one root would be two repairs at one address. The standing set is read first — a standing module's
    // declaration was judged at its own install — then this delivery's, in order; the second claimant is refused by name
    // and leaves `incoming` before the resolver sees it.
    const familyOwners = new Map<string, string>()
    for (const [name, module] of held) {
      if (incoming.has(name) || !admittedOrder.includes(name)) continue
      for (const family of module.manifest.capabilities?.families ?? []) {
        const root = typeof family?.root === 'string' ? family.root : ''
        if (root !== '') familyOwners.set(root, name)
      }
    }
    for (const [name, module] of incoming) {
      for (const family of module.manifest.capabilities?.families ?? []) {
        const root = typeof family?.root === 'string' ? family.root : ''
        if (root === '') continue
        const owner = familyOwners.get(root)
        if (owner !== undefined && owner !== name) {
          refused.set(name, { reason: 'family-malformed', subject: `${root}:taken` })
          incoming.delete(name)
          break
        }
        familyOwners.set(root, name)
      }
    }

    // **ONE PUBLIC NAME, ONE OWNER, ACROSS THE SET** (`UR-03a`, `D-447`): the namespace is the app's, so two modules
    // mapping the same `<namespace>.<leaf>` are two spellings of one public tool. The second claimant is REFUSED and
    // leaves `incoming` before the resolver sees it; the first mapping is untouched.
    const publicOwners = new Map<string, string>()
    for (const [name, module] of held) {
      if (incoming.has(name) || !admittedOrder.includes(name)) continue
      for (const mapping of publicToolsOf(module.manifest, host.appNamespace ?? null)) {
        if (mapping.name !== '') publicOwners.set(mapping.name, name)
      }
    }
    for (const [name, module] of incoming) {
      for (const mapping of publicToolsOf(module.manifest, host.appNamespace ?? null)) {
        const owner = publicOwners.get(mapping.name)
        if (owner !== undefined && owner !== name) {
          refused.set(name, { reason: 'app-namespace-claimed', subject: mapping.name })
          incoming.delete(name)
          break
        }
        publicOwners.set(mapping.name, name)
      }
    }

    // **THE CONSTRAINT GRAPH IS GLOBAL AND CHECKED BEFORE THE PLAN** (`D-366`, Stage 0): a standing module's rows plus this
    // delivery's, as one graph. A cycle necessarily touches an incoming module — a standing one was checked at its own
    // install — so the DECLARING incoming modules are refused by their first row's id and leave `incoming` before the
    // resolver sees them. Nothing routes a row yet; this only refuses a set that could never have a lawful order.
    const graph: ConstraintRow[] = []
    for (const [name, module] of held) {
      if (incoming.has(name) || !admittedOrder.includes(name)) continue
      for (const constraint of module.manifest.capabilities?.constraints ?? []) graph.push({ module: name, constraint })
    }
    for (const [name, module] of incoming) {
      for (const constraint of module.manifest.capabilities?.constraints ?? []) graph.push({ module: name, constraint })
    }
    const cycle = findConstraintCycle(graph)
    if (cycle !== null) {
      for (const row of cycle) {
        if (!incoming.has(row.module)) continue
        refused.set(row.module, { reason: 'constraint-cycle', subject: row.constraint.id })
      }
      for (const row of cycle) incoming.delete(row.module)
    }

    // The ADMITTED set first, in the order it stands, then this delivery's additions — a re-delivered name REPLACES its
    // standing candidate rather than standing twice (`L2` §7).
    const candidates: readonly Candidate[] = [
      ...admittedOrder
        .filter((name) => held.has(name) && !incoming.has(name))
        .map((name) => candidateOf((held.get(name) as LoadedModule).manifest)),
      ...[...incoming.values()].map((module) => candidateOf(module.manifest)),
    ]

    // **THE REFUSAL TABLE IS SEATED BEFORE THE PLAN** (`D-463`): every name this delivery refused by admission, family,
    // public-name or cycle is readable as a status even where the plan never ran.
    for (const [name, refusal] of refused) refusals.set(name, refusal)

    const plan = resolve(candidates, host.appVersion())
    if (!plan.ok) {
      for (const module of loaded) {
        if (!refusals.has(module.manifest.name)) refusals.set(module.manifest.name, { reason: plan.reason, subject: plan.subject })
      }
      return loaded.map((module) => rejected(module, refused.get(module.manifest.name) ?? plan))
    }

    const answered = new Map<string, ModuleVerdict>()
    for (const module of loaded) {
      const refusal = refused.get(module.manifest.name)
      if (refusal !== undefined) answered.set(module.manifest.name, rejected(module, refusal))
    }

    for (const name of plan.order) {
      const module = incoming.get(name)
      if (name !== undefined && module !== undefined) held.set(name, module)
    }
    admittedOrder = [...new Set(plan.order)].filter((name) => held.has(name))

    // **ACTIVATION BY CLASSIFICATION** (`S-24`): a module is activated iff its co-effects are satisfied against the facts
    // read NOW — so a batch whose order matters activates in the resolver's order, and a module whose provider is in the
    // same delivery is classified AFTER it.
    const movers: string[] = []
    for (const name of admittedOrder) {
      const module = incoming.get(name)
      const standing = records.get(name)
      if (module === undefined) continue // a standing admitted module the resolver did not re-order into this delivery
      if (standing !== undefined && standing.version === module.manifest.version) {
        // THE SAME NAME AT THE SAME VERSION IS A `no-op` THAT RE-SENDS THE FRAME (and re-classifies nothing).
        sendFrame(standing.manifest)
        refusals.delete(name)
        answered.set(name, { status: 'no-op', name, version: standing.version })
        continue
      }
      if (standing !== undefined) {
        const failures = withdraw(standing, host.store)
        if (failures.length === 0) records.delete(name)
      }
      const wanted = activationOf(true, classifyCoeffects(module.manifest.coeffects, factsOf()).class)
      if (wanted === 'inactive') {
        // INSTALLED AND INACTIVE: the row stands, its manifest is held, and a later provision re-activates it.
        refusals.delete(name)
        answered.set(name, { status: standing === undefined ? 'installed' : 'updated', name, version: module.manifest.version })
        continue
      }
      let made: ActivationOutcome
      try {
        made = activate(module, host, scopeOf(name))
      } catch (error) {
        made = { ok: false, reason: 'entry-threw', subject: message(error) }
      }
      if (made.ok) {
        records.set(name, made.record)
        refusals.delete(name)
        movers.push(name)
        answered.set(name, { status: standing === undefined ? 'installed' : 'updated', name, version: made.record.version })
      } else {
        refusals.set(name, { reason: made.reason, subject: made.subject })
        answered.set(name, rejected(module, made))
      }
    }

    // THE ORDER IS THE RESOLVER'S ANSWER, and only what actually STANDS is in it.
    order = admittedOrder.filter((name) => records.has(name))
    if (activationKey() !== before) announce()
    raiseMoves(movers)

    return loaded.map((module) => answered.get(module.manifest.name) as ModuleVerdict)
  }

  const deactivate = (name: string): DeactivationVerdict => {
    const verdict = withdrawActive(name)
    if (verdict.status === 'deactivated') {
      announce()
      // **A WITHDRAWAL IS A MOVE** (`D-331`): the provisions this module named are gone, so its dependents re-resolve.
      raiseMoves([name])
    }
    return verdict
  }

  /** **THE TWO SOURCES THE EXECUTOR CANNOT OBSERVE** (`D-332`): a group enable/disable (the crossing's `security.set`) and
   *  the registry's recomposition both change the FACTS without moving a module. This re-classifies every admitted module
   *  against the facts that stand now, applies only the DIFFERENCE, and announces/raises as any other set change does. */
  const reclassify = (): void => {
    const before = activationKey()
    const movers: string[] = []
    for (const name of admittedOrder) {
      const module = held.get(name)
      if (module === undefined) continue
      const wanted = activationOf(true, classifyCoeffects(module.manifest.coeffects, factsOf()).class)
      const standing = records.has(name)
      if (wanted === 'active' && !standing) {
        if (activateAdmitted(name)) movers.push(name)
      } else if (wanted === 'inactive' && standing) {
        if (withdrawActive(name).status === 'deactivated') movers.push(name)
      }
    }
    if (activationKey() !== before) announce()
    raiseMoves(movers)
  }

  /** The ADMITTED modules whose co-effects are unsatisfied, in admission order (`D-337`). */
  const inactive = (): readonly string[] => admittedOrder.filter((name) => held.has(name) && !records.has(name))

  /** **THE MODULE'S LIVE STORAGE TABLE** (`C-18`, `D-426`): the client half's request route executes against the table the
   *  activation already holds, read by name at the call. A module that is not active answers `undefined` — the channel
   *  turns that into `storage-unavailable`, never an inert handle. */
  const storageOf = (module: string): StorageTable | undefined => records.get(module)?.storage

  /** **THE ACTIVATION STATUS AT THIS INSTANT** (`D-463`): `loaded` is the ACTIVE set and `refusal` the table above, read
   *  per call. It composes no third state; the census record stays the census record. */
  const status = (name: string): ModuleStatus => {
    const refusal = refusals.get(name)
    return {
      loaded: records.has(name),
      ...(refusal === undefined ? {} : { refusal: { reason: refusal.reason, subject: refusal.subject } }),
    }
  }

  const activations = (): readonly Activation[] =>
    order
      .filter((name) => records.has(name))
      .map((name) => {
        const record = records.get(name) as ActiveRecord
        return {
          name: record.name,
          version: record.version,
          tools: record.tools,
          listeners: record.listeners,
          publicTools: publicToolsOf(record.manifest, host.appNamespace ?? null),
        }
      })

  // THE DOOR (`L2` §11, `ASM-MS-4`): a standing record's handler map, READ AT THE TURN — never a table a listing handed
  // out, answering that handler's own value VERBATIM with `args` travelling BY IDENTITY, and its two refusals as VALUES
  // naming the name it could not run (`D-105`).
  /** **THE DOOR, AND AN ASYNC HANDLER'S REJECTION IS THE SAME REFUSAL A THROW IS** (`D-493`): a sync handler returns
   *  its value; a handler that answers a thenable returns a promise settled to that value — or to `handler-threw` with
   *  the rejection's message, so the MCP tool, the menu arm and `ctx.call` all read one closed refusal shape and no
   *  caller needs a second rejection arm. `args` still travels by identity, with no schema and no wrapper. */
  const invoke = (toolName: string, args: unknown, caller?: InvocationCaller): unknown | Promise<unknown> => {
    for (const name of order) {
      const record = records.get(name)
      const handler = record?.handlers.get(toolName)
      if (handler === undefined || record === undefined) continue
      // **THE HANDLE IS MINTED FOR THIS INVOCATION AND CONSUMED AT ITS SETTLE** (FR-FOUNDATION-01): the MCP connection's
      // authority or the window session's is the caller; a host-internal/fixture call carries none and mints none (a
      // capability-mode service request then refuses). The handler receives the context as an additive second argument.
      const context = caller === undefined ? undefined : mintInvocation(caller, record.name)
      const settle = (): void => { if (context !== undefined) settleInvocation(context.invocation) }
      try {
        const answer = handler(args, context)
        if (answer !== null && (typeof answer === 'object' || typeof answer === 'function') && typeof (answer as { readonly then?: unknown }).then === 'function') {
          return Promise.resolve(answer).then(
            (settled: unknown) => { settle(); return settled },
            (error: unknown) => { settle(); return refuse('handler-threw', toolName, message(error)) },
          )
        }
        settle()
        return answer
      } catch (error) {
        settle()
        return refuse('handler-threw', toolName, message(error))
      }
    }
    return refuse('tool-unknown', toolName, `no activated handler publishes ${toolName}`)
  }

  return { install, deactivate, activations, invoke, reclassify, inactive, storageOf, status }
}

/** The door's two answers, each a VALUE that names its subject and throws nothing (`L2` §11, `D-105`). */
function refuse(reason: 'tool-unknown' | 'handler-threw', subject: string, sentence: string): InvocationRefusal {
  return { status: 'refused', reason, subject, message: sentence }
}

function candidateOf(manifest: ModuleManifest): Candidate {
  return { name: manifest.name, version: manifest.version, requires: manifest.requires }
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}
