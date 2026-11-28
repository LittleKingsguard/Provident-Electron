// src/main/modules/moves.ts — **ACTIVATION BY CLASSIFICATION: THE MOVE** (`S-24`, `C4` (iii);
// `docs/L3/module-system/activation.md` §2–§3).
//
// **AND THE NAME IS `moves.ts` BECAUSE `activation.ts` WAS ALREADY TAKEN** (`PR-11`): the executor's own module mints the
// `ActiveRecord`s and runs `withdraw` there, and this pass's first write aimed at that path and OVERWROTE it — a tracked
// file replaced because the tree was not looked at before the pen. The name is now the free one, and the executor's
// `deactivate` is what this file's port calls.
//
// WHAT THIS IS. A MOVE — a provision or a withdrawal, named `{kind, subject}` — is answered by the modules that NAME it
// (`dependentsOf`, `S-22`), each re-classified (`classifyCoeffects`) and read through `activationOf`. **THE DIFFERENCE AGAINST
// THE CURRENT SET IS THE WHOLE ANSWER**: a module already inactive that stays inactive is asked for nothing, so a move that
// changes nothing performs nothing.
//
// WHAT IT DOES NOT DO. It raises no move (§3: the move's SOURCES are the executor's, the crossing's and the registry's, and
// none of them calls a re-resolution yet — named as the unit's one missing event source). It reads no global: the facts, the
// co-effects, the admitted set and the active set are all handed, so a row drives it whole.
import type { ModuleCoeffects } from '../../shared/module-contract.js'
import { activationOf, classifyCoeffects, dependentsOf, type CoeffectFacts, type CoeffectKind } from './coeffects.js'
import { releaseAll, type InverseTable, type InverseVerbs, type ReleaseAnswer } from './inverses.js'

/** **THE MOVE'S SHAPE AND NOT ITS SOURCE** (`ASM-AC-4`): which kind of provision moved, and which one. */
export interface ProvisionMove {
  readonly kind: CoeffectKind
  readonly subject: string
}

/** **THE PORT THE TURN PERFORMS THROUGH** (`ASM-AC-3`): the executor's withdrawal and the host's re-install, narrowed. A row
 *  passes fakes; the app passes its own instances, and no value of either reaches this file. */
export interface ActivationPort {
  /** The executor's own verdict — a VALUE, never a throw (`D-105`): `{status:'withdrawn'}` or a refusal with its reason. */
  readonly deactivate: (name: string) => { readonly status?: string; readonly reason?: string }
  /** The host's re-install: activation IS `activate` (`src/main/modules/activation.ts`), and `ModuleExecutor` carries no
   *  `activate` member (`ASM-AC-2`). */
  readonly reinstall: (name: string) => void
}

/** What a move resolved: the two lists, in the dependent order, each naming only the CHANGES. */
export interface MoveAnswer {
  readonly deactivate: readonly string[]
  readonly activate: readonly string[]
}

/** **THE PURE HALF**: the dependents, their new classes, and the difference against the active set. */
export function resolveMove(
  move: ProvisionMove,
  state: {
    readonly coeffects: ReadonlyMap<string, ModuleCoeffects | undefined>
    readonly facts: CoeffectFacts
    readonly admitted: ReadonlySet<string>
    readonly active: ReadonlySet<string>
  },
): MoveAnswer {
  const deactivate: string[] = []
  const activate: string[] = []
  for (const module of dependentsOf(move, state.coeffects)) {
    const wanted = activationOf(state.admitted.has(module), classifyCoeffects(state.coeffects.get(module), state.facts).class)
    const standing = state.active.has(module)
    if (wanted === 'inactive' && standing) deactivate.push(module)
    if (wanted === 'active' && !standing) activate.push(module)
  }
  return { deactivate, activate }
}

/** What the turn performed: every released row, every withdrawal's verdict, and how many modules were re-installed. */
export interface MovePerformed {
  readonly released: readonly ReleaseAnswer[]
  readonly withdrawn: readonly { readonly module: string; readonly verdict: { readonly status?: string; readonly reason?: string } }[]
  readonly reinstalled: number
}

/** **THE PERFORMING HALF**: for each deactivation, **RELEASE THEN WITHDRAW** — a released listener must not outlive the
 *  record that armed it (`ASM-AC-2`) — then the port's own order for activations. A refused withdrawal is carried as a value
 *  and stops no other module (`C-3`'s containment, one turn over). */
export function applyMove(
  lists: MoveAnswer,
  parts: {
    readonly table: InverseTable
    readonly verbs: InverseVerbs
    readonly port: ActivationPort
  },
): MovePerformed {
  const released: ReleaseAnswer[] = []
  const withdrawn: { module: string; verdict: { status?: string; reason?: string } }[] = []
  for (const module of lists.deactivate) {
    released.push(...releaseAll(parts.table, module, parts.verbs))
    try {
      withdrawn.push({ module, verdict: parts.port.deactivate(module) })
    } catch (error) {
      withdrawn.push({ module, verdict: { status: 'refused', reason: error instanceof Error ? error.message : String(error) } })
    }
  }
  let reinstalled = 0
  for (const module of lists.activate) {
    parts.port.reinstall(module)
    reinstalled += 1
  }
  return { released, withdrawn, reinstalled }
}
