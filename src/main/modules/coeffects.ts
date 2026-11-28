// src/main/modules/coeffects.ts — **THE CO-EFFECTS' CLASSIFICATION AND THEIR DEPENDENT INDEX** (`S-22`, `C4` (i);
// `docs/L3/module-system/coeffects.md` §1–§3).
//
// WHAT THIS IS, AND WHAT IT IS NOT. `requires` is the MANIFEST'S ADMISSION GATE — a version floor and a dependency list,
// judged once by `resolve()` — and this file never re-asks it. A CO-EFFECT is the RUNTIME'S question: the modules,
// addresses, panes, groups and placeholders a module's BEHAVIOUR depends on, re-read as those provisions come and go. The
// two answers are read side by side and are never folded into one (`ASM-CE-1`): an unsatisfied co-effect answers
// `inactive` and the module STAYS ADMITTED.
//
// PURE, AND THE FACTS ARE HANDED (`ASM-CE-4`): every function here takes the registry's own five queries as arguments, so a
// row can vary the facts and no function reaches a global. The callers are the boot's composition and, later, `S-24`'s
// activate/deactivate turn — this file observes nothing and moves nothing.
import type { ModuleCoeffects } from '../../shared/module-contract.js'
import { satisfies } from './resolver.js'

/** **THREE CLASSES, AND THE THIRD IS KEPT** (`ASM-CE-3`, `D-105`): `unknown` names *"the provider is not here"* while
 *  `unsatisfied` names *"here and wrong"*, and a reader diagnosing a module must be able to tell them apart. */
export type CoeffectClass = 'satisfied' | 'unsatisfied' | 'unknown'

/** The five kinds, each answered by one of the registry's own queries — a sixth would be a foundation edit (`C-4`). */
export type CoeffectKind = 'modules' | 'addresses' | 'panes' | 'groups' | 'placeholders'

/** **THE FACTS, HANDED AND NEVER REACHED** (`ASM-CE-4`): the admitted rows and the registry's four set queries. */
export interface CoeffectFacts {
  readonly modules: readonly { readonly name: string; readonly version: string }[]
  readonly addresses: readonly (readonly (string | number)[])[]
  readonly panes: readonly string[]
  readonly groups: readonly string[]
  readonly placeholders: readonly string[]
}

/** ONE CO-EFFECT'S ANSWER: its kind, its subject and its class — a VALUE naming both (`D-105`), never a bare boolean. */
export interface CoeffectVerdict {
  readonly kind: CoeffectKind
  readonly subject: string
  readonly class: CoeffectClass
}

const underAddress = (address: readonly (string | number)[], root: readonly (string | number)[]): boolean =>
  address.length >= root.length && root.every((part, at) => address[at] === part)

/** **A SET MEMBERSHIP IS `satisfied` OR `unsatisfied`; `unknown` IS THE MODULES KIND'S ALONE** (`coeffects.md` §2): a pane,
 *  a group, a placeholder and an address are answered by the FOUNDATION's own queries as well as a module's, so their
 *  absence is a fact about the set and not about a provider that has not arrived. A module dependency has a provider by
 *  definition, and "not admitted yet" is the `unknown` this classification exists to keep distinct. */
function classOfMembership(found: boolean): CoeffectClass {
  return found ? 'satisfied' : 'unsatisfied'
}

/** Classify one module's co-effects. The worst class wins, and `unsatisfied` outranks `unknown` — a module named by a
 *  dependency that is admitted at the wrong version is a stronger statement than one whose provider is absent. */
export function classifyCoeffects(
  coeffects: ModuleCoeffects | undefined,
  facts: CoeffectFacts,
): { readonly verdicts: readonly CoeffectVerdict[]; readonly class: CoeffectClass } {
  const verdicts: CoeffectVerdict[] = []
  if (coeffects === undefined) return { verdicts, class: 'satisfied' }

  for (const dependency of coeffects.modules ?? []) {
    const met = facts.modules.find((row) => row.name === dependency.name)
    const held: CoeffectClass = met === undefined ? 'unknown' : satisfies(met.version, dependency.versionRange) ? 'satisfied' : 'unsatisfied'
    verdicts.push({ kind: 'modules', subject: `${dependency.name} ${dependency.versionRange}`, class: held })
  }
  for (const address of coeffects.addresses ?? []) {
    verdicts.push({ kind: 'addresses', subject: address.join('/'), class: classOfMembership(facts.addresses.some((root) => underAddress(address, root))) })
  }
  for (const pane of coeffects.panes ?? []) verdicts.push({ kind: 'panes', subject: pane, class: classOfMembership(facts.panes.includes(pane)) })
  for (const group of coeffects.groups ?? []) verdicts.push({ kind: 'groups', subject: group, class: classOfMembership(facts.groups.includes(group)) })
  for (const placeholder of coeffects.placeholders ?? []) verdicts.push({ kind: 'placeholders', subject: placeholder, class: classOfMembership(facts.placeholders.includes(placeholder)) })

  const classes = new Set(verdicts.map((verdict) => verdict.class))
  const overall: CoeffectClass = classes.has('unsatisfied') ? 'unsatisfied' : classes.has('unknown') ? 'unknown' : 'satisfied'
  return { verdicts, class: overall }
}

/** **THE DEPENDENT INDEX** (`ASM-CE-2`, `M-22(iii)`): the modules whose co-effects NAME the moved fact, in the order they
 *  are handed. **IT IS A CORRECTNESS RULE AND NOT AN OPTIMISATION**: re-classifying everything would be lawful and would
 *  make every move cost the unit's size, which is what `S-24`'s activate/deactivate cannot afford. */
export function dependentsOf(
  moved: { readonly kind: CoeffectKind; readonly subject: string },
  coeffectsByModule: ReadonlyMap<string, ModuleCoeffects | undefined>,
): readonly string[] {
  const out: string[] = []
  // A MAP IS THE INDEX'S OWN SHAPE: its iteration order is the admission order the resolver answered, so the answer needs no
  // sort (`D-304`'s rule, one module over).
  for (const [module, coeffects] of coeffectsByModule) {
    if (coeffects === undefined) continue
    const named = moved.kind === 'modules'
      ? (coeffects.modules ?? []).some((dependency) => `${dependency.name} ${dependency.versionRange}` === moved.subject)
      : moved.kind === 'addresses'
        ? (coeffects.addresses ?? []).some((address) => address.join('/') === moved.subject)
        : moved.kind === 'panes'
          ? (coeffects.panes ?? []).includes(moved.subject)
          : moved.kind === 'groups'
            ? (coeffects.groups ?? []).includes(moved.subject)
            : (coeffects.placeholders ?? []).includes(moved.subject)
    if (named) out.push(module)
  }
  return out
}

/** **ACTIVATION IS A SECOND ANSWER AND NEVER AN ADMISSION** (`coeffects.md` §3, `M-22(iv)`): an admitted module with an
 *  `unsatisfied` or `unknown` classification is `inactive` — its tools leave the published set until the provision returns
 *  — while its admission stands. `S-24` is this answer's consumer. */
export function activationOf(admitted: boolean, classification: CoeffectClass): 'active' | 'inactive' {
  if (!admitted) return 'inactive'
  return classification === 'satisfied' ? 'active' : 'inactive'
}
