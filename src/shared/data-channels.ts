// src/shared/data-channels.ts — **THE REALM DATA PAIR AND THE REALM IMAGE PAIR, NAMED ONCE** (`D-355`, `D-354` §2a;
// `D-357`). The agent reaches the renderer's store through `provident.data.*` widened with a `host` argument; the
// main process forwards a READ/LIST/JOURNAL to the renderer and the renderer answers with the module's own shape.
// The image pair is the realm store's whole durability: the profile holds the store's image text at the reserved
// address `['realm']`, and the renderer hydrates from it and saves back through this pair.
//
// **THESE ARE NOT `IPC_DATA_*` CHANNELS.** The five `provident:data:*` channels are the profile surface's request
// routes and their count is pinned at five (`bridge-route.test.ts` `BR-9`); this file's names carry the realm
// vocabulary, so the pin is unmoved by construction rather than by permission.

import type { DataDeclaredRoot, DataDeleteAnswer, DataJournalAnswer, DataListAnswer, DataReadAnswer, DataRollbackAnswer, DataWriteAnswer } from '../main/data/index.js'

/** Main → renderer: one realm read/list/journal request, id-minted by the caller. */
export const IPC_REALM_DATA_REQUEST = 'provident:realm:data:request'
/** Renderer → main: the answer to one `IPC_REALM_DATA_REQUEST`, matched by its id. */
export const IPC_REALM_DATA_REPLY = 'provident:realm:data:reply'
/** Renderer → main: read the profile's reserved realm-image record, or `null` where it holds nothing. */
export const IPC_REALM_IMAGE_READ = 'provident:realm:image:read'
/** Renderer → main: write the realm store's image text into the profile's reserved record. */
export const IPC_REALM_IMAGE_SAVE = 'provident:realm:image:save'
/** Renderer → main: the resolved native title-bar pair the appearance declaration asks for (`D-354` §2c, `D-359`). */
export const IPC_REALM_OVERLAY = 'provident:realm:overlay'
/** Main → renderer: one view-record commit for the moved families, and its reply (`D-359`). The bridge's `view.commit*`
 *  routes stay the preload's surface and forward here, so an authored body (the demo envelope's zone strip, a driver) keeps
 *  its route while the record lives in the renderer. */
export const IPC_REALM_VIEW_REQUEST = 'provident:realm:view:request'
export const IPC_REALM_VIEW_REPLY = 'provident:realm:view:reply'
/** Renderer → main → renderer: a realm view-root delivery, re-broadcast on the preload's existing `view.onChanged` channel. */
export const IPC_REALM_VIEW_CHANGED = 'provident:realm:view:changed'
/** Renderer → main: the realm data/view arms are registered, so a realm request has a host. */
export const IPC_REALM_ARMED = 'provident:realm:armed'
/** Renderer → main → renderer: a realm tab-record delivery, re-broadcast on the preload's existing `tabs.onChanged` channel. */
export const IPC_REALM_TABS_CHANGED = 'provident:realm:tabs:changed'
/** Main → renderer: one tab-record route for the bridge's `tabs` member, and its reply (`D-361`). */
export const IPC_REALM_TABS_REQUEST = 'provident:realm:tabs:request'
export const IPC_REALM_TABS_REPLY = 'provident:realm:tabs:reply'

/** The three verbs Stage 0's realm arm answers. `write` and `delete` never cross in Stage 0 — they refuse `read-only`
 *  on the main side, so the request type cannot spell them (`D-355`). */
/** **THE FIVE VERBS THE REALM ARM ANSWERS FROM `D-359`** (`D-358` shape A, Stage 1): `read`/`list`/`journal` and the two
 *  mutating verbs — with the realm surface's `writableRoots` still refusing `panes`/`tabs`, so a write the renderer does
 *  not own answers `read-only` at the surface and not on this side of the pair. */
export type RealmDataVerb = 'read' | 'write' | 'delete' | 'list' | 'journal' | 'rollback'

export type RealmDataAnswer = DataReadAnswer | DataWriteAnswer | DataDeleteAnswer | DataListAnswer | DataJournalAnswer | DataRollbackAnswer

/** **ONE FORWARDED READ** (`D-355`): the caller's argument object UNTOUCHED, the id the reply matches, and the
 *  declared roots the renderer's surface instance is constructed with. The roots cross rather than being re-spelled
 *  in the renderer, so the guard and the main surface's guard cannot drift (D-53). */
export interface RealmDataRequest {
  readonly id: number
  readonly verb: RealmDataVerb
  readonly args: unknown
  readonly declaredRoots: readonly DataDeclaredRoot[]
}

export interface RealmDataReply {
  readonly id: number
  readonly answer: RealmDataAnswer
}

/** **THE IMAGE'S VERDICT, AND IT IS THE STORE'S OWN SHAPE** (`C-16`): `saveCall` answers `{success, message}` and the
 *  message is a LIST, so several sentences are one answer. An empty image is refused before it reaches the record. */
export type RealmTabsRoute = 'read' | 'commit' | 'remove'

export interface RealmTabsRequest {
  readonly id: number
  readonly route: RealmTabsRoute
  readonly args: readonly unknown[]
}

export interface RealmTabsReply {
  readonly id: number
  readonly answer: unknown
}

export type RealmViewRoute = 'read' | 'commitPane' | 'commitZones' | 'commitTheme' | 'commitDrag' | 'clearDrag'

export interface RealmViewRequest {
  readonly id: number
  readonly route: RealmViewRoute
  readonly args: readonly unknown[]
}

export interface RealmViewReply {
  readonly id: number
  readonly answer: unknown
}

export interface RealmOverlayPair {
  readonly color: string
  readonly symbolColor: string
}

export interface RealmImageAnswer {
  readonly success: boolean
  readonly message: readonly string[]
}
