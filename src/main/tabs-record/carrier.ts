// src/main/tabs-record/carrier.ts — **THE STRICT COMMIT-POSITION CLASS TEST, NODE-ONLY** (`D-73`, `D-361`). It lives beside
// the record rather than in `index.ts` so the record itself can be imported by the renderer: `node:util`'s `types.isProxy`
// is the one arm a browser bundle cannot resolve. `main.ts` passes this predicate to `tabsConstraintDeclarations`; the
// renderer gets `src/shared/commit-carrier.ts`'s own-`pending`/array projection. **NOTHING IS WEAKENED IN THE APP**: every
// landing repair on the Node store still gets the Proxy refusal, and the package's own `commitPositionRefusal` stays the
// model the test mirrors.
import { types } from 'node:util'

import type { TabsCommitCarrier } from './index.js'

export const isCommitCarrier = (value: unknown): value is TabsCommitCarrier => {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false
  if (types.isProxy(value)) return false
  if (!Object.hasOwn(value, 'pending')) return false
  let pending: unknown
  try {
    pending = (value as { readonly pending?: unknown }).pending
  } catch {
    return false
  }
  return pending !== undefined && Array.isArray(pending)
}
