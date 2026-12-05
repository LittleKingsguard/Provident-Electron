// src/renderer/realm-data.ts — **THE RENDERER'S REALM DATA ARM** (`D-355`, `D-357`): the second `createDataSurface`
// instance, over the renderer's store, behind the main→renderer pair. The surface is host-neutral (`surface.ts`), the
// declared roots arrive with the request so the guard is the composition's and not a second spelling (D-53), and
// `readOnly` makes the two mutating verbs answer `read-only` before any byte moves.
//
// **WHY THIS FILE IS NOT UNDER `src/main/data/`.** The five operations are shared, but the INSTANCE is the renderer's
// and its store is the WebAssembly arm. The module's entry (`src/main/data/index.ts`) binds the profile's reading and
// this file binds neither — the store-only mode of `DataSurfaceCoreOptions`.

import { commitLog } from '../shared/commit-log.js'
import { createDataSurface } from '../main/data/surface.js'
// **THE ROOTS THE REALM OWNS FROM STAGE 1** (`D-359`): the view record's own constants, so the whitelist cannot drift from
// the family declarations.
import { VIEW_DRAG_ADDRESS, VIEW_PANES_ADDRESS, VIEW_THEME_ADDRESS, VIEW_ZONES_ADDRESS } from '../main/view-record/index.js'
import { TABS_RECORD_ADDRESS } from '../main/tabs-record/index.js'
import type { DataSurface, DataDeclaredRoot } from '../main/data/types.js'
import type { RealmDataAnswer, RealmDataReply, RealmDataRequest } from '../shared/data-channels.js'
import type { StoreSurface } from '../shared/module-contract.js'

/** The store the answerer drives: the realm construction's own `StoreSurface` (`createRealmStore`). */
export type RealmDataStore = StoreSurface

/**
 * **THE ONE ANSWERER, KEYED BY THE ROOTS THE REQUEST CARRIES.** The roots are identical on every request from one
 * composition, so the surface is constructed once and a changed set reconstructs it — the cache is a comparison of
 * the request's own declaration and never a clock or a second source. A `read`/`list`/`journal` answer is the module's
 * own shape; the surface is synchronous, so the reply is too.
 */
export function createRealmDataAnswerer(
  store: RealmDataStore,
  /** **THE FAMILY ROOTS AN AGENT MAY WRITE** (`D-469`): the renderer's census answers the roots whose `authority` admits
   *  the agent; absent is none, which is the module-only default. */
  agentWritableRoots: () => readonly string[] = () => [],
): (request: RealmDataRequest) => RealmDataReply {
  let held: { readonly key: string; readonly surface: DataSurface } | null = null
  // **THE THREE FAMILIES THE REALM OWNS** (`D-359`): `zones`, `theme` and `drag` are writable through this arm; `panes`
  // stays main until Stage 2 and `tabs` until Stage 3, so both answer `read-only` at the surface.
  const baseWritable = [VIEW_PANES_ADDRESS[0], VIEW_ZONES_ADDRESS[0], VIEW_THEME_ADDRESS[0], VIEW_DRAG_ADDRESS[0], TABS_RECORD_ADDRESS[0]]
  const surfaceFor = (roots: readonly DataDeclaredRoot[]): DataSurface => {
    // The agent-writable family roots are part of the CACHE KEY: a declaration that gains `module+agent` rebuilds the
    // surface, and a root that loses it stops accepting the agent without a restart.
    const extra = agentWritableRoots()
    const key = JSON.stringify([roots, [...extra].sort()])
    if (held === null || held.key !== key) {
      held = {
        key,
        surface: createDataSurface({ store, declaredRoots: roots, writableRoots: [...baseWritable, ...extra], commitLog }),
      }
    }
    return held.surface
  }
  return (request: RealmDataRequest): RealmDataReply => {
    const surface = surfaceFor(request.declaredRoots)
    const answer: RealmDataAnswer =
      request.verb === 'read'
        ? surface.read(request.args)
        : request.verb === 'write'
          ? surface.write(request.args)
          : request.verb === 'delete'
            ? surface.delete(request.args)
            : request.verb === 'list'
              ? surface.list(request.args)
              : request.verb === 'journal'
                ? surface.journal(request.args)
                : surface.rollback(request.args)
    return { id: request.id, answer }
  }
}
