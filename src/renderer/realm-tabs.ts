// src/renderer/realm-tabs.ts — **THE REALM'S TAB RECORD** (`D-361`): the six declarations, the `order`/`landing` seats and
// `standTabTemplates` over the renderer's store, constructed before that store because a store adopts its constraints at
// construction. The record is the main module's, made browser-safe by the carrier injection; this file builds the delivery
// and the declarations, registers them (the wasm arm's `cfg.listeners` are inert, `AN-52`), and attaches the record.

import {
  createTabsDelivery,
  createTabsRecord,
  standTabTemplates,
  tabsConstraintDeclarations,
  tabsDeclaredRoots,
  type TabsConstraintDeclaration,
  type TabsDelivery,
  type TabsRecord,
} from '../main/tabs-record/index.js'
import type { TabTemplateDeclaration } from '../shared/types.js'
import type { StoreSurface } from '../shared/module-contract.js'

export interface RealmTabs {
  readonly record: TabsRecord
  /** The realm delivery's fan-out — the composite tabs client's second subscription. */
  subscribe(handler: () => void): () => void
  /** **THE TEMPLATES' SEAT** (`D-361`): the census's tab templates, seated in the realm record at boot and after a frame. */
  standTemplates(templates: readonly TabTemplateDeclaration[]): ReturnType<typeof standTabTemplates>
  release(): void
}

export interface RealmTabsPlan {
  readonly delivery: TabsDelivery
  readonly constraints: readonly TabsConstraintDeclaration[]
  readonly roots: ReturnType<typeof tabsDeclaredRoots>
  attach(store: StoreSurface): RealmTabs
}

export function createRealmTabsPlan(): RealmTabsPlan {
  const holder: { current: StoreSurface | null } = { current: null }
  const delivery = createTabsDelivery(() => {})
  const constraints = tabsConstraintDeclarations(() => holder.current as never)
  return {
    delivery,
    constraints,
    roots: tabsDeclaredRoots(),
    attach(store: StoreSurface): RealmTabs {
      holder.current = store
      // **`AN-52`** — the wasm arm's `cfg.listeners` are inert; the store's own `listen` + `register` pair fires. The
      // creation repairs have already run; the boot read after this returns covers the landing/order shape.
      for (const entry of delivery.entries) {
        store.listen(entry.handle, [entry.address])
        store.register(entry.handle, entry.listener as never)
      }
      const record = createTabsRecord({ store: store as never, delivery })
      return {
        record,
        subscribe: (handler) => delivery.subscribe(handler),
        standTemplates: (templates) => standTabTemplates(store as never, templates),
        release: () => {
          for (const entry of delivery.entries) {
            try {
              store.unlisten(entry.handle)
            } catch {
              // an already-withdrawn handle is not an error here
            }
          }
        },
      }
    },
  }
}
