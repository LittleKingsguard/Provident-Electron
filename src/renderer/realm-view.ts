// src/renderer/realm-view.ts — **THE REALM'S THREE-FAMILY VIEW RECORD** (`D-358` shape A, `D-359`): `zones`, `theme` and
// `drag` over the renderer's store, constructed BEFORE that store because a store adopts its constraints and listeners at
// construction. `panes` stays in main until Stage 2, so this plan declares and subscribes the three and never the fourth.
//
// **THE FACTORY IS THE MAIN ONE.** `createViewSurface` (browser-safe after the carrier injection) supplies the shape arms,
// the record's read and the five routes; this file only builds the delivery and the declarations the realm store adopts,
// then attaches the surface. No admission, sentence or repair is re-spelled here (D-53).
//
// **THE CREATION DELIVERIES FIRE INSIDE `createRealmStore`, BEFORE `attach`.** The delivery's sink is therefore a no-op;
// the composite view client subscribes after attaching and takes ONE stated boot read (`renderer.ts`'s `setRealmView`).

import { createViewSurface, type ViewSurface } from '../main/view-surface/index.js'
import {
  createViewDelivery,
  viewConstraintDeclarations,
  viewRealmDeclaredRoots,
  VIEW_REALM_ADDRESSES,
  type ViewConstraintDeclaration,
  type ViewDeclaredRoot,
  type ViewDelivery,
} from '../main/view-record/index.js'
import type { StoreSurface } from '../shared/module-contract.js'

export interface RealmView {
  /** The main surface's own read/commit shape, over the realm store. `read().panes` is the realm's (empty) pane family and
   *  is ignored; `zones` and `theme` are the ones this realm paints. */
  readonly surface: ViewSurface
  /** The realm delivery's fan-out — the composite view client's second subscription. */
  subscribe(handler: () => void): () => void
  /** Withdraw the store listeners this plan registered (the realm lives for the page's life; the release exists for the
   *  shape's discipline and for a battery). */
  release(): void
}

export interface RealmViewPlan {
  /** The `cfg.listeners` entries the realm store adopts. */
  readonly delivery: ViewDelivery
  /** The three paired families' declarations the realm store adopts at construction. */
  readonly constraints: readonly ViewConstraintDeclaration[]
  /** The three roots at their tiers — a projection, no address re-spelled. */
  readonly roots: readonly ViewDeclaredRoot[]
  /** Bind the constructed store, then construct the record over it and the delivery it adopted. */
  attach(store: StoreSurface): RealmView
}

export interface RealmViewPlanOptions {
  /** The declared pane and zone ids, asked at each instant — the foundation's plus the census's, exactly as main asks them. */
  readonly paneIds: () => readonly string[]
  /** **THE DECLARED ZONE, PER PANE** (`D-393`, D2b-1): the renderer's live declarations answer it, so a module's `zone` reaches
   *  the minted record through the same instant the ids do. */
  readonly paneZoneOf?: (paneId: string) => string | undefined
  /** **A DECLARED ZONE'S OWN SIZE** (`D-395`): the renderer's live declarations answer it, so a module zone's figure reaches
   *  the minted record and `zones-must-stand` admits it. */
  readonly zoneSizeOf?: (zoneId: string) => number | undefined
  readonly zoneIds: () => readonly string[]
}

export function createRealmViewPlan(options: RealmViewPlanOptions): RealmViewPlan {
  const holder: { current: StoreSurface | null } = { current: null }
  // The creation deliveries have no subscriber yet; the boot read after `attach` is the stated fill, and the composite
  // subscribes for every later delivery.
  const delivery = createViewDelivery(() => {}, VIEW_REALM_ADDRESSES)
  const constraints = viewConstraintDeclarations(
    () => holder.current as never,
    options.paneIds,
    options.zoneIds,
    undefined,
    VIEW_REALM_ADDRESSES,
    options.paneZoneOf,
    options.zoneSizeOf,
  )
  return {
    delivery,
    constraints,
    roots: viewRealmDeclaredRoots(),
    attach(store: StoreSurface): RealmView {
      holder.current = store
      // **THE WASM ARM'S `cfg.listeners` DOES NOT FIRE FROM `D-359`'S MEASUREMENT** (`AN-52`, upstream-owned): the same
      // entries the Node arm adopts at construction are inert on this arm, while the store's OWN `listen` + `register`
      // pair fires. The host therefore registers the delivery's entries after construction — `listen` first, then
      // `register` (the reverse order is refused: registration names a handle `listen` wrote). The creation repairs have
      // already run, so the boot read after this returns covers the shape.
      for (const entry of delivery.entries) {
        store.listen(entry.handle, [entry.address])
        store.register(entry.handle, entry.listener as never)
      }
      const surface = createViewSurface({
        store: store as never,
        delivery,
        paneIds: options.paneIds,
        ...(options.paneZoneOf === undefined ? {} : { paneZoneOf: options.paneZoneOf }),
        ...(options.zoneSizeOf === undefined ? {} : { zoneSizeOf: options.zoneSizeOf }),
        zoneIds: options.zoneIds,
      })
      return {
        surface,
        subscribe: (handler) => delivery.subscribe(handler),
        release: () => {
          for (const entry of delivery.entries) {
            try {
              store.unlisten(entry.handle)
            } catch {
              // the handle is the delivery's and an already-withdrawn one is not an error here
            }
          }
        },
      }
    },
  }
}
