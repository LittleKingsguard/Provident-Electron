// src/main/data/realm-port.ts — **THE MAIN→RENDERER PAIR AND THE REALM IMAGE, IMPLEMENTED BEHIND THE DATA MODULE'S
// OWN DOOR** (`D-355`, `D-354` §2a; `D-357`). The transport is injected, so this file names no `ipcMain` and no
// `webContents`: `src/main/main.ts` supplies `canSend`/`send`/`onReply`, and the module owns the id, the bounded wait
// and the two named refusals. The image helpers are the reserved record's read/write, and they take the store the
// composition already owns — this file constructs nothing (`D-80`).
//
// **NO VERB IN THIS FILE IS A STORE VERB.** The port forwards `read`/`list`/`journal` to the renderer; `write` and
// `delete` never reach here (the router answers `read-only` first, `D-355`), and the image helpers use the profile
// store's own write/read at the reserved address `['realm']`. The package is named nowhere.

import { sentence } from './mapper.js'
import type { ProfileStore } from './store.js'
import type {
  DataDeclaredRoot,
  DataJournalAnswer,
  DataLedger,
  DataListAnswer,
  DataReadAnswer,
} from './types.js'
import type {
  RealmDataAnswer,
  RealmDataReply,
  RealmDataRequest,
  RealmDataVerb,
  RealmImageAnswer,
  RealmTabsReply,
  RealmTabsRequest,
  RealmTabsRoute,
  RealmViewReply,
  RealmViewRequest,
  RealmViewRoute,
} from '../../shared/data-channels.js'

/** The reserved profile address the realm store's whole image stands at (`D-354` §2a). ONE spelling; the renderer and
 *  the composition read it through the helpers below and never compose the address themselves. */
export const REALM_IMAGE_ADDRESS: readonly string[] = ['realm']

/** **THE BOUNDED WAIT** (`D-355`): a renderer that does not answer inside this window is a named value, never a hung
 *  tool call. The figure is generous for a same-process reply and short enough that an agent is not left waiting. */
export const REALM_DATA_TIMEOUT_MS = 3000

export interface RealmDataPortTransport {
  /** Whether a renderer store stands to receive a request at all. */
  canSend(): boolean
  send(request: RealmDataRequest): void
  /** Register the reply reader once. The composition owns the channel; this file owns the correlation. */
  onReply(handler: (reply: RealmDataReply) => void): void
}

export interface RealmDataPort {
  request(verb: RealmDataVerb, args: unknown, declaredRoots: readonly DataDeclaredRoot[]): Promise<RealmDataAnswer>
}

function refusal(reason: 'no-store-host' | 'realm-timeout'): DataLedger {
  // **THE TIMEOUT IS A TRANSIENT, NOT AN AUTHORITY REFUSAL** (`D-85`, `D-589`): `retryable` tells a caller to read again
  // rather than treat the answer as a policy denial. `no-store-host` is not retryable — there is no host to become one.
  return { status: 'refused', reason, message: sentence(reason), ...(reason === 'realm-timeout' ? { retryable: true } : {}) }
}

export function createRealmDataPort(
  transport: RealmDataPortTransport,
  timeoutMs: number = REALM_DATA_TIMEOUT_MS,
): RealmDataPort {
  let nextId = 1
  const pending = new Map<number, (answer: RealmDataAnswer) => void>()
  transport.onReply((reply: RealmDataReply) => {
    const settle = pending.get(reply.id)
    if (settle === undefined) return
    pending.delete(reply.id)
    settle(reply.answer)
  })
  return {
    request(verb, args, declaredRoots) {
      // **NO HOST IS A VALUE, AND IT IS ASKED BEFORE AN ID IS MINTED** (`D-355`): a request that no renderer can
      // receive leaves no pending entry and no timer behind.
      if (!transport.canSend()) return Promise.resolve(refusal('no-store-host'))
      const id = nextId
      nextId += 1
      return new Promise<RealmDataAnswer>((resolve) => {
        const timer = setTimeout(() => {
          pending.delete(id)
          resolve(refusal('realm-timeout'))
        }, timeoutMs)
        pending.set(id, (answer) => {
          clearTimeout(timer)
          resolve(answer)
        })
        try {
          transport.send({ id, verb, args, declaredRoots })
        } catch {
          // A transport that throws is a host that could not receive: same value as a refused send, and no timer.
          pending.delete(id)
          clearTimeout(timer)
          resolve(refusal('no-store-host'))
        }
      })
    },
  }
}

/** **THE PROFILE RECORD'S READ** (`D-354` §2a): the reserved address's literal where it stands and is a non-empty
 *  string, and `null` everywhere else — absence, a non-string, an empty image (which the store itself refuses as a
 *  seed) and a refused tier all mean *"no image to seed"*, and none of them throws. */
export function readRealmImage(store: ProfileStore): string | null {
  try {
    const held = store.read(REALM_IMAGE_ADDRESS, 'file') as unknown
    return typeof held === 'string' && held !== '' ? held : null
  } catch {
    return null
  }
}

/** **THE PROFILE RECORD'S WRITE** (`D-354` §2a): one `file`-tier write at the reserved address, and the verdict is the
 *  saver's own `{success, message}` shape. An empty image and a non-string are refused before the store is asked; a
 *  refusal the store throws is a failed save carrying its own sentence, never a throw out of this function. */
export function saveRealmImage(store: ProfileStore, image: unknown): RealmImageAnswer {
  if (typeof image !== 'string' || image === '') {
    return { success: false, message: ['the realm image is not a non-empty string'] }
  }
  try {
    store.write(REALM_IMAGE_ADDRESS, 'file', image)
    return { success: true, message: [] }
  } catch (caught) {
    const message = caught !== null && typeof caught === 'object' && typeof (caught as { message?: unknown }).message === 'string'
      ? (caught as { message: string }).message
      : 'the realm image did not land'
    return { success: false, message: [message] }
  }
}

/** The pair's answer type, re-exported for the composition's transport signature. */
export type { RealmDataAnswer }


// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// THE VIEW COMMITS' PAIR — the bridge's `view.commit*` routes forward to the renderer's realm record from `D-359`
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════

export interface RealmViewPortTransport {
  canSend(): boolean
  send(request: RealmViewRequest): void
  onReply(handler: (reply: RealmViewReply) => void): void
}

export interface RealmViewPort {
  request(route: RealmViewRoute, args: readonly unknown[]): Promise<unknown>
}

/** **THE VIEW COMMITS' BOUNDED PAIR** (`D-359`): the same id/correlation/timeout discipline as the data pair, with the
 *  renderer's view-record answer as its value. The four routes are the moved families'; `commitPane` stays main's. */
export function createRealmViewPort(
  transport: RealmViewPortTransport,
  timeoutMs: number = REALM_DATA_TIMEOUT_MS,
): RealmViewPort {
  let nextId = 1
  const pending = new Map<number, (answer: unknown) => void>()
  transport.onReply((reply: RealmViewReply) => {
    const settle = pending.get(reply.id)
    if (settle === undefined) return
    pending.delete(reply.id)
    settle(reply.answer)
  })
  const refused = (reason: 'no-store-host' | 'realm-timeout'): unknown => ({
    status: 'refused',
    reason,
    message: sentence(reason),
    address: null,
    ...(reason === 'realm-timeout' ? { retryable: true } : {}),
  })
  return {
    request(route, args) {
      if (!transport.canSend()) return Promise.resolve(refused('no-store-host'))
      const id = nextId
      nextId += 1
      return new Promise<unknown>((resolve) => {
        const timer = setTimeout(() => {
          pending.delete(id)
          resolve(refused('realm-timeout'))
        }, timeoutMs)
        pending.set(id, (answer) => {
          clearTimeout(timer)
          resolve(answer)
        })
        try {
          transport.send({ id, route, args })
        } catch {
          pending.delete(id)
          clearTimeout(timer)
          resolve(refused('no-store-host'))
        }
      })
    },
  }
}


// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// THE TAB RECORD'S PAIR — the bridge's `tabs.read`/`commit`/`remove` routes forward from `D-361`
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════

export interface RealmTabsPortTransport {
  canSend(): boolean
  send(request: RealmTabsRequest): void
  onReply(handler: (reply: RealmTabsReply) => void): void
}

export interface RealmTabsPort {
  request(route: RealmTabsRoute, args: readonly unknown[]): Promise<unknown>
}

export function createRealmTabsPort(transport: RealmTabsPortTransport, timeoutMs: number = REALM_DATA_TIMEOUT_MS): RealmTabsPort {
  let nextId = 1
  const pending = new Map<number, (answer: unknown) => void>()
  transport.onReply((reply: RealmTabsReply) => {
    const settle = pending.get(reply.id)
    if (settle === undefined) return
    pending.delete(reply.id)
    settle(reply.answer)
  })
  const refused = (reason: 'no-store-host' | 'realm-timeout'): unknown => ({
    status: 'refused',
    reason,
    message: sentence(reason),
    address: null,
    ...(reason === 'realm-timeout' ? { retryable: true } : {}),
  })
  return {
    request(route, args) {
      if (!transport.canSend()) return Promise.resolve(refused('no-store-host'))
      const id = nextId
      nextId += 1
      return new Promise<unknown>((resolve) => {
        const timer = setTimeout(() => {
          pending.delete(id)
          resolve(refused('realm-timeout'))
        }, timeoutMs)
        pending.set(id, (answer) => {
          clearTimeout(timer)
          resolve(answer)
        })
        try {
          transport.send({ id, route, args })
        } catch {
          pending.delete(id)
          clearTimeout(timer)
          resolve(refused('no-store-host'))
        }
      })
    },
  }
}
