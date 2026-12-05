// src/shared/store-scope.ts — **THE OWN-DATA RULE FOR STORE CONSTRAINTS** (`D-466`/`D-467`): the client half and the
// main half apply ONE spelling of "the module's own data", so a pair's addresses and its foundation-owned namespaces are
// judged identically on both sides of the broker. Pure: no store, no refusal value, no transport.
import type { RefusalName } from './module-contract.js'

/** A pair's own id and its address set, read from the `ConstraintPair` the caller supplied. */
export interface ConstraintPairParts {
  readonly id: string
  readonly addresses: readonly (readonly unknown[])[]
}

/** A pair's `address` is ONE address (an array of scalars) or a SET of addresses (an array of arrays). */
export function addressesIn(address: unknown): readonly (readonly unknown[])[] {
  if (!Array.isArray(address)) return []
  const first = address[0]
  if (Array.isArray(first)) return address.filter((entry): entry is readonly unknown[] => Array.isArray(entry))
  return [address as readonly unknown[]]
}

export function pairOf(value: unknown): ConstraintPairParts {
  const held = value !== null && typeof value === 'object' ? (value as { readonly id?: unknown; readonly address?: unknown }) : {}
  return { id: typeof held.id === 'string' ? held.id : '', addresses: addressesIn(held.address) }
}

/** `address` lies at or under `root`; an empty root owns nothing (so a missing declaration is not a wildcard). */
export function within(address: readonly unknown[], root: readonly unknown[]): boolean {
  return root.length > 0 && root.length <= address.length && root.every((segment, index) => segment === address[index])
}

/** **A FOUNDATION-OWNED PAIR ID** (`D-466`): a listener handle or the host's family repair. A module never names one. */
export function foundationPairId(id: string): boolean {
  return id.startsWith('module:') || id.startsWith('family-')
}

/** The reason a module's pair is refused before the store sees it, or `null` when it is the module's to act on. The
 *  caller supplies the refusal text, because each half's wording names its own surface. */
export type PairRefusal = { readonly reason: RefusalName; readonly subject: string }

/** **ONE DECLARED STORE ADDRESS** (`D-468`): an address PREFIX; its descendants are included. */
export type StoreAddress = readonly (string | number)[]

/** The capability members the scope reader needs; a manifest's own `capabilities` (or a census row's) satisfies it. */
export interface ScopedCapabilities {
  readonly addresses?: readonly (readonly (string | number)[])[]
  readonly families?: readonly { readonly root?: unknown }[]
  readonly requires?: { readonly modules?: readonly { readonly name?: unknown }[] }
}

/** The module's OWN declared roots: its `addresses` plus each family's `[root]`. */
export function declaredRoots(capabilities: ScopedCapabilities | undefined): StoreAddress[] {
  const out: StoreAddress[] = []
  for (const address of capabilities?.addresses ?? []) {
    if (Array.isArray(address) && address.length > 0) out.push(address)
  }
  for (const family of capabilities?.families ?? []) {
    const root = typeof family?.root === 'string' ? family.root : ''
    if (root !== '') out.push([root])
  }
  return out
}

/** **THE EFFECTIVE SCOPE** (`D-468`): the module's own declared roots plus every root declared by a module it requires,
 *  transitively (the resolver has already refused a cycle, and the visited set bounds a hostile declaration). One
 *  spelling for the executor's main half and the renderer's client half. */
export function effectiveScope(name: string, manifests: ReadonlyMap<string, ScopedCapabilities | undefined>): StoreAddress[] {
  const out: StoreAddress[] = []
  const keyed = new Set<string>()
  const seen = new Set<string>()
  const visit = (module: string, depth: number): void => {
    if (depth > 16 || seen.has(module)) return
    seen.add(module)
    const capabilities = manifests.get(module)
    for (const root of declaredRoots(capabilities)) {
      const key = JSON.stringify(root)
      if (keyed.has(key)) continue
      keyed.add(key)
      out.push(root)
    }
    for (const dependency of capabilities?.requires?.modules ?? []) {
      const required = typeof dependency?.name === 'string' ? dependency.name : ''
      if (required !== '') visit(required, depth + 1)
    }
  }
  visit(name, 0)
  return out
}

/** Whether an address lies at or under any root of the scope; an empty scope owns nothing. */
export function addressWithinScope(address: unknown, scope: readonly StoreAddress[]): boolean {
  if (!Array.isArray(address)) return false
  return scope.some((root) => within(address as readonly unknown[], root))
}

/** **A MODULE'S OWN STORE-LISTENER HANDLE** (`D-470`): `module:<name>:store:<key>`. The `#`-spelled handles are the
 *  declaration path's (`module:<name>#<client|address>`); the `:` spelling is disjoint from them AND from another
 *  module's namespace, so a direct store listener can never collide with a declaration's body or a family repair. */
export function storeListenerHandle(module: string, key: string): string {
  return `module:${module}:store:${key}`
}

export function ownsStoreListenerHandle(module: string, handle: unknown): boolean {
  if (typeof handle !== 'string') return false
  const prefix = `module:${module}:store:`
  return handle.length > prefix.length && handle.startsWith(prefix)
}
