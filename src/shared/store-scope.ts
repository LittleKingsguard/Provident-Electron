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
