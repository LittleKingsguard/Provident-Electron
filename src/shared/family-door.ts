// src/shared/family-door.ts — **THE FAMILY DECLARATION'S ONE READER AND ITS ONE HOST-AUTHORED REPAIR** (`C-19`, `D-405`).
// A module names a durable record family; the host mints it. **THE MODULE STATES THE ROOT AND ITS INITIAL RECORD, NEVER A
// REPAIR**: the store's repair is a function and a function is not manifest data (`AN-36`), so the one repair here is the
// host's — *"the declared record stands when the root holds none"* — and a module cannot substitute a body of its own.
//
// This file is PURE (no fs, no node builtin, no store import): the renderer's bundle constructs the constraint from it, and
// `admitFamilies` reads the same declaration, so the minted family and the judged one cannot be two spellings.
import type { ModuleCapabilities, ModuleFamilyDeclaration } from './types.js'
import { FOUNDATION_FAMILY_ROOTS } from './view-shape.js'

/** A ROOT IS THE MODULE'S OWN NAMESPACE — lowercase, no `.` and no `:` (`C-17`'s name rule at this door). */
export const FAMILY_ROOT = /^[a-z][a-z0-9-]*$/

/** **THE TWO TIERS A MODULE FAMILY MAY STAND AT** (`D-423`): `mem` is the realm's default beside `zones`; `file` is the
 *  durable arm and is lawful only on a register that is `file` (a `saveCall` bridge stands). **THE DECLARATION CHOOSES**
 *  (`durable: true`), and the host refuses to degrade silently when it cannot place it — a `mem` family declared durable
 *  would be the second authority `D-129` refuses. */
export const FAMILY_TIER_MEM = 'mem'
export const FAMILY_TIER_FILE = 'file'

/** **THE TIER IS `mem` BY DEFAULT, AND IT IS A MEASURED CHOICE RATHER THAN A PREFERENCE**: a `file` child under a `mem` register is
 *  refused by the store (*"'documents' outranks its parent anchor's tier"*), and the realm's register is `file` only when
 *  its `saveCall` is supplied — so `file` here would refuse the construction on a realm with no save bridge. `mem` is lawful
 *  under both registers, and the family stands beside `zones` (the realm's other `mem` family) in the image the store saves
 *  as a whole (`D-354` §2a). **A PER-FAMILY DURABILITY MEMBER IS A NAMED DEBT**, not implied by this constant. */
export const FAMILY_TIER = FAMILY_TIER_MEM

export function declaredFamilies(capabilities: ModuleCapabilities | undefined): readonly ModuleFamilyDeclaration[] {
  return capabilities?.families ?? []
}

/** The shape both instants read: the census's rows and the LOADED filter (`AN-33`). */
export interface FamilyShape {
  readonly modules?: readonly {
    readonly name: string
    readonly capabilities?: ModuleCapabilities
  }[]
  readonly loaded?: readonly string[]
}

/** **THE DECLARATIONS ONE MODULE SHAPE CARRIES**, in row order — the ONE derivation the boot, the frame path and the census
 *  reconcile read (`D-405`, the `D-389`/`D-404` rule one family over). Pure and total: an absent shape, an unloaded row or
 *  a malformed declaration answers nothing. */
export function familyDeclarationsOf(shape: FamilyShape): readonly { readonly module: string; readonly family: ModuleFamilyDeclaration }[] {
  const loaded = new Set(shape.loaded ?? [])
  const out: { readonly module: string; readonly family: ModuleFamilyDeclaration }[] = []
  for (const row of shape.modules ?? []) {
    if (!loaded.has(row.name)) continue
    for (const family of declaredFamilies(row.capabilities)) {
      const root = typeof family?.root === 'string' ? family.root : ''
      if (!FAMILY_ROOT.test(root) || FOUNDATION_FAMILY_ROOTS.includes(root)) continue
      out.push({ module: row.name, family })
    }
  }
  return out
}

/** **THE PAIR'S ONE SPELLING**: the constraint's address is the family's root, its id names the module and the root, so two
 *  modules cannot collide and one module cannot add the same family twice (`D-129`). */
export function familyPairOf(module: string, root: string): { readonly address: readonly string[]; readonly id: string } {
  return { address: [root], id: `family-${module}-${root}` }
}

const plain = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** **HOW FAR BELOW THE FAMILY'S ROOT A WRITE LANDED** — `null` for a context with no address, `[]` at the root itself. A
 *  leaf write under the root hands the body a SCALAR (`D-138` H13), so absence is judged ONLY at the root: answering a
 *  value beneath it as absence would replace the module's whole family inside a commit that still answered `committed`. */
function nodeOf(context: unknown, root: string): readonly string[] | null {
  if (!plain(context)) return null
  const address = context['address']
  if (!Array.isArray(address) || address[0] !== root) return null
  return address.slice(1).map((part) => String(part))
}

/** **THE HOST'S ONE REPAIR, AUTHORED HERE AND NOWHERE ELSE** (`C-19`): at the family's own root, a value that is not a plain
 *  object is absence, and the repair writes the DECLARED record on the family's tier through the context's own `write`
 *  route (`D-73`: the registration instant's three positions; the repair never reaches for a store handle, so it acts at
 *  the construction instant too). **A VALUE BENEATH THE ROOT IS THE MODULE'S OWN SHAPE AND IS NEVER JUDGED HERE** — a
 *  generic host repair has no opinion about a module's members, which is the whole difference between this door and the
 *  foundation's family-specific ones. */
export function familyConstraintOf(family: ModuleFamilyDeclaration, tier: string = FAMILY_TIER_MEM): (context: unknown) => unknown {
  const root = typeof family?.root === 'string' ? family.root : ''
  const record: Readonly<Record<string, unknown>> = plain(family?.record) ? family.record : {}
  return (context: unknown): unknown => {
    const node = nodeOf(context, root)
    // A write at or below a member is never the family's absence.
    if (node === null || node.length > 0) return true
    const held = plain(context) ? context['value'] : undefined
    if (plain(held)) return true
    return {
      message: `the '${root}' family does not stand`,
      repair: (repairContext: unknown): unknown => {
        const write = plain(repairContext) ? repairContext['write'] : undefined
        if (typeof write !== 'function') {
          return { ok: false, message: `the '${root}' family does not stand, and this repair reached no write route` }
        }
        const routeWrite = write as (address: readonly string[], tier: string, value: unknown) => unknown
        const receipt = routeWrite([root], tier, record)
        // **A REPAIR ANSWERS THE STORE'S CREDITED SHAPE** (`{ok, op}`, `D-72`): the registration instant credits the repair
        // by that answer and then asks the body again over its own landing — a raw write receipt would be a failed repair.
        return { ok: true, op: plain(receipt) ? receipt['op'] : null }
      },
    }
  }
}
