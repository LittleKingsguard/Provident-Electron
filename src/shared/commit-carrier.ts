// src/shared/commit-carrier.ts — **THE BROWSER-SAFE COMMIT-POSITION PREDICATE** (`D-359`, `D-361`). The strict class test
// lives on the Node side (`src/main/tabs-record/carrier.ts`): it adds `node:util`'s `types.isProxy` arm, which a browser
// bundle cannot resolve. This projection is the own-`pending` + array arm the renderer's two records use; the strict
// predicate is passed explicitly where a Node store's carriers arrive, so the app keeps the Proxy refusal.

/** A commit position as this projection admits it: an own `pending` that is present, not `undefined`, and an array. */
export type CarrierCheck = (value: unknown) => value is { readonly pending: readonly unknown[] }

export const carrierCheck: CarrierCheck = (value): value is { readonly pending: readonly unknown[] } => {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false
  try {
    if (!Object.hasOwn(value, 'pending')) return false
    const pending = (value as { readonly pending?: unknown }).pending
    return pending !== undefined && Array.isArray(pending)
  } catch {
    return false
  }
}
