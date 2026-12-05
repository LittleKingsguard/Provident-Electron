// src/main/data/index.ts — the module's entry and the ONLY file another module imports: it exports exactly the
// surface `interface.md` §2 declares and nothing else (`signatures.md` §1; D-11). Every other file under
// `src/main/data/` is private to the module.
//
// **FROM `D-357` THIS FILE IS ALSO THE COMPOSITION'S TWO-FACTORY DOOR** (`D-355`): `createDataSurface` binds the
// profile's READING and the seam's LOG READER to the host-neutral five operations (`surface.ts`), and
// `createDataRouter` widens the answer site with the `host` argument — `'profile'` (the default) dispatches to that
// surface, `'realm'` asks the renderer's store through the port, and `write`/`delete` on the realm answer `read-only`
// without crossing. The renderer's realm arm imports `surface.ts` directly (the host-neutral factory) and never this
// file, so nothing here reaches the main process's filesystem or package.

export type {
  DataPath,
  DataTier,
  DataHost,
  DataRefusalReason,
  DataLedger,
  DataLogEntry,
  DataReadNode,
  DataReadAnswer,
  DataWriteAnswer,
  DataDeleteAnswer,
  DataListAnswer,
  DataJournalEntry,
  DataJournalAnswer,
  DataRollbackAnswer,
  DataDeclaredRoot,
  DataReading,
  DataStoreVerbs,
  DataSurfaceCoreOptions,
  DataSurfaceOptions,
  DataSurface,
  DataRouter,
  DataRealmPort,
  DataAnswerSource,
  DataToolName,
} from './types.js'

export { DATA_TOOL_NAMES } from './types.js'
export {
  createRealmDataPort,
  createRealmViewPort,
  createRealmTabsPort,
  readRealmImage,
  saveRealmImage,
  REALM_IMAGE_ADDRESS,
  REALM_DATA_TIMEOUT_MS,
} from './realm-port.js'
export type { RealmDataPortTransport, RealmViewPortTransport, RealmTabsPortTransport } from './realm-port.js'

import { parseHost } from './args.js'
import { sentence } from './mapper.js'
import { readProfile } from './store.js'
import { createDataSurface as createCoreSurface } from './surface.js'
import type {
  DataLedger,
  DataReadAnswer,
  DataDeleteAnswer,
  DataJournalAnswer,
  DataRollbackAnswer,
  DataListAnswer,
  DataDeclaredRoot,
  DataRealmPort,
  DataRouter,
  DataSurface,
  DataSurfaceOptions,
  DataWriteAnswer,
} from './types.js'
import { commitLog } from '../storeroom.js'

/** **THE PROFILE SURFACE, AND IT IS THE ONE EVERY EXISTING CALLER ALREADY HAD** (`D-80`, `D-101`): the reading is
 *  `readProfile(profileDir)` and the log reader is the seam's `commitLog` (now the shared implementation, re-exported
 *  by the seam — `D-357`). Nothing else about the five operations moved. */
export function createDataSurface(options: DataSurfaceOptions): DataSurface {
  return createCoreSurface({
    store: options.store,
    declaredRoots: options.declaredRoots,
    journalLength: options.journalLength,
    probe: () => readProfile(options.profileDir),
    commitLog,
  })
}

function ledger(reason: 'read-only' | 'no-store-host', path?: readonly (string | number)[]): DataLedger {
  return {
    status: 'refused',
    reason,
    message: sentence(reason),
    ...(path === undefined ? {} : { path: [...path] }),
  }
}

/** **THE WIDENED ANSWER SITE** (`D-355`): parse the `host` member, then dispatch. An omitted `host` is `'profile'`,
 *  so every existing caller is byte-identical; a value outside the domain is `malformed-arguments` naming the member;
 *  `'realm'` with no renderer store answers `no-store-host`; and the two mutating verbs on the realm answer `read-only`
 *  BEFORE the port is asked, so a Stage-0 agent cannot write the renderer's records through this door.
 *
 *  **THE PROFILE ARM STILL OWNS ITS OWN ARGUMENT REFUSALS**: the router validates only `host`; `path`, `tier`, `value`
 *  and `cursor` remain the surface's, and a malformed call reaches that surface exactly as it did. */
export function createDataRouter(options: {
  profile: DataSurface
  realm?: DataRealmPort
  /** The realm's declared roots, read per call so a family installed after boot is routable and writable at its own root. */
  realmRoots?: readonly DataDeclaredRoot[] | (() => readonly DataDeclaredRoot[])
}): DataRouter {
  const rootsNow = (): readonly DataDeclaredRoot[] => typeof options.realmRoots === 'function' ? options.realmRoots() : options.realmRoots ?? []
  /** **AN OMITTED HOST FOLLOWS THE ROOT** (`D-469`): a path at or under a realm-declared root is the realm's, so an agent
   *  writing a family need not know which process holds it; an explicit `host` always wins. */
  const autoRealm = (args: unknown): boolean => {
    const carried = args !== null && typeof args === 'object' && !Array.isArray(args) ? (args as Record<string, unknown>) : null
    if (carried === null || Object.prototype.hasOwnProperty.call(carried, 'host')) return false
    const path = carried.path
    if (!Array.isArray(path)) return false
    return rootsNow().some((root) => root.address.length > 0
      && root.address.length <= path.length
      && root.address.every((segment, index) => segment === path[index]))
  }
  const dispatch = async (
    verb: 'read' | 'write' | 'delete' | 'list' | 'journal' | 'rollback',
    args: unknown,
  ): Promise<DataReadAnswer | DataWriteAnswer | DataDeleteAnswer | DataListAnswer | DataJournalAnswer | DataRollbackAnswer> => {
    const parsed = parseHost(args)
    if (!parsed.ok) return parsed.ledger
    // **THE OMITTED HOST IS DECIDED BY THE ROOT** (`D-469`): the parse's `profile` default stands only when the address is
    // not a realm-declared root. An explicit `host` is the caller's and is never re-decided here.
    const host = parsed.host === 'profile' && autoRealm(args) ? 'realm' : parsed.host
    if (host === 'profile') return options.profile[verb](args)
    // **THE REALM ARM'S ROOT WHITELIST IS THE REALM SURFACE'S** (`D-359`): from Stage 1 it owns `zones`, the third view root and `drag`, so a
    // write there crosses and commits while `panes`/`tabs` answers `read-only` at the far end. The router refuses only the
    // absent host; it does not compose a second whitelist.
    if (options.realm === undefined) return ledger('no-store-host')
    return options.realm.request(verb, args, rootsNow())
  }
  return {
    read: (args) => dispatch('read', args) as Promise<DataReadAnswer>,
    write: (args) => dispatch('write', args) as Promise<DataWriteAnswer>,
    delete: (args) => dispatch('delete', args) as Promise<DataDeleteAnswer>,
    list: (args) => dispatch('list', args) as Promise<DataListAnswer>,
    journal: (args) => dispatch('journal', args) as Promise<DataJournalAnswer>,
    rollback: (args) => dispatch('rollback', args) as Promise<DataRollbackAnswer>,
  }
}
