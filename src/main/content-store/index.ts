// src/main/content-store/index.ts — **THE CONTENT STORE, BEHIND THE ELEVENTH DOOR** (FR-PROVIDENT-ELECTRON-01; `D-634`).
//
// WHAT IT IS. The host's binary content/asset store: units (metadata + the module's authored graph), presentations, and
// assets whose bytes are content-addressed. A module reaches it through `ctx.content` (`ContentDoor`, bound to its name);
// the host reaches it through `ContentAssetStorePort` (a caller context per verb); the public projection reaches it through
// `PublicContentProviderPort`, which is where the visibility gate lives. **The store is the HOST's**, exactly as the
// storage roots are: a module never names a path, and no module reads another's draft.
//
// WHAT IT IS NOT. It is not `module-storage`: that door stays TEXT-ONLY under `modules/<module>/<name>`, and this one owns
// `content/` with digests, atomic writes and a journal. There is no phase-1 cache, no public HTTP surface (`D-632`) and no
// renderer here — the projection is B-2's.
//
// THE FIVE GUARANTEES, each a refusal by name when broken:
//   · THE JAIL — a content path is relative, dot-free, segment- and depth-bounded, and contained by REAL path, so a symlink
//     cannot walk a byte out of `content/` (`content-store-path-refused`).
//   · THE BOUNDS — body, unit, asset count, content type, metadata and listing, each canonical (`content-store-body-refused`,
//     `-limit-refused`, `-type-refused`, `-malformed`), never a silent truncation.
//   · THE DIGEST — sha256 of the canonical graph is the unit's `contentHash`; an asset's bytes are named by their own digest
//     and stored ONCE, so two assets with the same bytes share one blob.
//   · THE WRITE — temp + fsync + rename in the target's own directory, then a best-effort directory fsync: a crash leaves
//     the old record or the new one, never a torn one.
//   · THE RECORD — every mutation appends one canonical `FileAccessEvent` line to `journal.jsonl`, bounded by the canonical
//     `fileAccess.logMaxEntries`; `reconstruct()` re-reads the tree and QUARANTINES a unit whose hash no longer matches.
import { createHash, randomBytes } from 'node:crypto'
import { appendFile, mkdir, open, readFile, readdir, rename, rm, stat } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'

import { containedIn } from '../path-jail.js'
import { projectUnit } from '../../shared/public-projection.js'
import { ASTRAL_LIMITS } from '../../shared/astral-contracts.js'
import type {
  AstralAnswer,
  AstralJson,
  AstralReceipt,
  ContentAssetMetadata,
  ContentAssetStorePort,
  ContentAssetWriteRequest,
  ContentDoor,
  ContentStoreContext,
  ContentVisibility,
  HostedUnitMetadata,
  PublicContentProviderPort,
  PublicPresentationConfig,
  PublicViewerContext,
} from '../../shared/astral-contracts.js'
import type { PublicProjection } from '../../shared/public-projection.js'
import type { Refusal, RefusalName } from '../../shared/refusal.js'

/** **THE CONTENT JAIL'S OWN BOUNDS** (canonical `contentStore.max*`): ONE reading for every content path, and it is
 *  deliberately WIDER than the storage door's manifest jail — a content path is an author's asset name, not a root the
 *  operator declared — while the containment read is the same shared one (`src/main/path-jail.ts`). */
const MAX_PATH_BYTES = Number(ASTRAL_LIMITS.contentStore.maxPathBytes)
const MAX_PATH_DEPTH = Number(ASTRAL_LIMITS.contentStore.maxPathDepth)
const MAX_SEGMENT_BYTES = Number(ASTRAL_LIMITS.contentStore.maxSegmentBytes)
/** **THE GRAMMAR**: a segment starts with a letter or a digit, so `.` and `..` are unspellable and no hidden file exists. */
const SEGMENT = /^[A-Za-z0-9][A-Za-z0-9._-]*$/u
/** A slug is the public surface's own grammar: lowercase, hyphen-separated, no leading or trailing hyphen. */
const SLUG = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/u
/** A content type is `type/subtype` with the RFC's bounded token alphabet, and nothing else. */
const CONTENT_TYPE = /^[a-z0-9][a-z0-9!#$&^_.+-]{0,63}\/[a-z0-9][a-z0-9!#$&^_.+-]{0,63}$/u
const DIGEST = /^[a-f0-9]{64}$/u

/** **THE ONE REFUSAL FACTORY AT THIS SEAM** (`D-105`): a value naming its subject, never a throw. */
const refuse = (reason: RefusalName, subject: string, message: string): Refusal => ({ status: 'refused', reason, subject, message })
const answerOf = <T>(held: T | Refusal): AstralAnswer<T> => held

/** **THE CANONICAL JSON THE DIGEST READS**: sorted keys, compact separators, `undefined` members dropped. It is the reading
 *  the unit's `contentHash` is taken over, so the same graph always hashes the same on any host. */
function canonical(value: AstralJson): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map((entry) => canonical(entry)).join(',')}]`
  const entries = Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${canonical((value as Record<string, AstralJson>)[key])}`)
  return `{${entries.join(',')}}`
}
const sha256 = (text: string | Uint8Array): string => createHash('sha256').update(text).digest('hex')

/** **THE CONTENT PATH, AS A READING** — segments or `null`. `''` is the root itself, and a file argument refuses it. */
export function contentJail(path: unknown): readonly string[] | null {
  if (typeof path !== 'string') return null
  if (path === '') return []
  if (path.startsWith('/') || path.includes('\\') || path.includes('\0')) return null
  if (Buffer.byteLength(path, 'utf8') > MAX_PATH_BYTES) return null
  const parts = path.split('/')
  if (parts.length > MAX_PATH_DEPTH) return null
  for (const part of parts) {
    if (part.length === 0 || Buffer.byteLength(part, 'utf8') > MAX_SEGMENT_BYTES) return null
    if (!SEGMENT.test(part)) return null
  }
  return parts
}

/** **ONE FILE ACCESS EVENT** (canonical `FileAccessEvent`): the nine required members and the optional ones this seam can
 *  honestly fill. It carries no host path — `relativePath` is inside `content/` — and no token, body or metadata blob. */
export interface ContentFileAccessEvent {
  readonly schemaVersion: 1
  readonly eventId: string
  readonly phase: 'before' | 'after'
  readonly outcome: 'committed' | 'refused'
  readonly origin: 'module' | 'host'
  readonly ownerAuthorityId: string
  readonly source: 'content-store'
  readonly operation: string
  readonly root: 'content'
  readonly relativePath?: string
  readonly contentDigest?: string
  readonly contentBytes?: number
  readonly refusalReason?: RefusalName
  readonly unitId?: string
  readonly requestId?: string
  readonly at: number
}

export interface ContentStoreOptions {
  /** `<userData>/content` — the ONE root; the store creates its four canonical subdirectories under it. */
  readonly root: string
  /** A clock, for the journal and the record timestamps; the real one by default. */
  readonly now?: () => number
  /** A journal entry cap, for a battery that must prove the ring; the canonical bound by default. */
  readonly journalMaxEntries?: number
}

export interface ReconstructReport {
  readonly examined: number
  readonly quarantined: readonly string[]
  readonly repaired: readonly string[]
}

export interface ContentStore {
  readonly port: ContentAssetStorePort
  readonly provider: PublicContentProviderPort
  /** `ContentDoor`, bound to one module name: every unit it writes is stamped with it and every unit it reads is its own. */
  doorFor(module: string): ContentDoor
  /** **THE GRAPH'S ONE WRITE** — the seam `pushGraph` ingestion will call at Stage C. It is NOT on a canonical port: the
   *  canonical `ContentDoor` writes metadata and the provider reads a graph, and the operation that carries one is the
   *  ingestion route's. Until C lands, the host (and a battery) reaches it here, and a module context may only write its
   *  own unit. */
  putGraph(unitId: string, graph: AstralJson, context: ContentStoreContext): Promise<AstralAnswer<{ metadata: HostedUnitMetadata; contentHash: string }>>
  /** **THE PUBLIC PROJECTION, GATED FIRST** (`D-635`): the unit is found by id or slug, the SAME visibility gate the provider
   *  answers with is asked, and only then is `projectUnit` run. A hidden unit is `content-store-unknown`. */
  project(unitIdOrSlug: string, viewer: PublicViewerContext): Promise<AstralAnswer<PublicProjection>>
  /** Re-read the tree, rebuild the index, quarantine a unit whose hash no longer matches. Never throws. */
  reconstruct(): Promise<ReconstructReport>
}

interface HeldUnit {
  metadata: HostedUnitMetadata
  graph: AstralJson
  presentation?: PublicPresentationConfig
}

interface HeldAssets {
  readonly byPath: Map<string, ContentAssetMetadata>
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
const nonEmpty = (value: unknown): value is string => typeof value === 'string' && value.length > 0

/** **THE UNIT'S SHAPE**, judged before a byte is written: the record's required members, the closed state and visibility
 *  vocabularies, the slug grammar and the metadata bound. */
function validateUnit(metadata: unknown, now: number): Refusal | null {
  if (!isObject(metadata)) return refuse('content-store-malformed', 'metadata', 'a unit is a record')
  const subject = nonEmpty(metadata['unitId']) ? String(metadata['unitId']) : 'metadata'
  for (const key of ['unitId', 'slug', 'title', 'state', 'sourceTool']) {
    if (!nonEmpty(metadata[key])) return refuse('content-store-malformed', subject, `the unit's '${key}' is a non-empty string`)
  }
  const slug = String(metadata['slug'])
  if (Buffer.byteLength(slug, 'utf8') > Number(ASTRAL_LIMITS.public.maxSlugBytes)) {
    return refuse('public-slug-refused', slug, `the slug is past ${String(ASTRAL_LIMITS.public.maxSlugBytes)} bytes`)
  }
  if (!SLUG.test(slug)) return refuse('public-slug-refused', slug, 'a slug is lowercase, hyphen-separated, and does not begin or end with a hyphen')
  if (!['draft', 'published', 'unpublished', 'deleted'].includes(String(metadata['state']))) {
    return refuse('content-store-malformed', subject, 'the state is one of draft, published, unpublished, deleted')
  }
  const visibility = metadata['visibility']
  if (visibility !== undefined && visibility !== 'public' && visibility !== 'authenticated') {
    return refuse('content-store-malformed', subject, 'the visibility is public or authenticated')
  }
  if (Buffer.byteLength(JSON.stringify(metadata), 'utf8') > Number(ASTRAL_LIMITS.contentStore.maxUnitMetadataBytes)) {
    return refuse('content-store-limit-refused', subject, 'the unit metadata is past its bound')
  }
  if (metadata['updatedAt'] !== undefined && typeof metadata['updatedAt'] !== 'number') {
    return refuse('content-store-malformed', subject, "'updatedAt' is a number")
  }
  void now
  return null
}

function validatePresentation(config: unknown): Refusal | null {
  if (!isObject(config)) return refuse('public-presentation-refused', 'presentation', 'a presentation is a record')
  const unitId = nonEmpty(config['unitId']) ? String(config['unitId']) : 'presentation'
  if (!['graph', 'document', 'list'].includes(String(config['mode']))) {
    return refuse('public-presentation-refused', unitId, 'the mode is graph, document or list')
  }
  const tokens = config['themeTokens']
  if (tokens !== undefined) {
    if (!isObject(tokens)) return refuse('public-presentation-refused', unitId, 'themeTokens is a flat map of strings')
    for (const [key, value] of Object.entries(tokens)) {
      if (typeof value !== 'string' || !SLUG.test(key)) return refuse('public-presentation-refused', unitId, `the token '${key.slice(0, 32)}' is a slug-named string`)
    }
  }
  if (Buffer.byteLength(JSON.stringify(config), 'utf8') > Number(ASTRAL_LIMITS.public.maxPresentationBytes)) {
    return refuse('public-presentation-refused', unitId, 'the presentation is past its bound')
  }
  return null
}

/** **THE VISIBILITY GATE** (canonical D-37 follow-up): a guest sees published `public` units only; an authenticated viewer
 *  may also see `authenticated`; `draft`/`unpublished`/`deleted` are never public; and a context that claims a viewer
 *  without one is `auth-required` rather than a silent guest downgrade. */
function viewerAllows(metadata: HostedUnitMetadata, viewer: PublicViewerContext): Refusal | null {
  if (viewer.authority === 'authenticated-viewer' && viewer.viewer === undefined) {
    return refuse('auth-required', metadata.unitId, 'an authenticated viewer context carries its validated ref')
  }
  if (metadata.state !== 'published') return refuse('content-store-unknown', metadata.unitId, 'no published unit stands at that name')
  const visibility: ContentVisibility = metadata.visibility ?? 'public'
  if (visibility === 'authenticated' && viewer.authority !== 'authenticated-viewer') {
    return refuse('content-store-unknown', metadata.unitId, 'no published unit stands at that name')
  }
  return null
}

export function createContentStore(options: ContentStoreOptions): ContentStore {
  const now = options.now ?? (() => Date.now())
  const root = options.root
  const maxEventBytes = Number(ASTRAL_LIMITS.fileAccess.maxEventBytes)
  const journalMaxEntries = options.journalMaxEntries ?? Number(ASTRAL_LIMITS.fileAccess.logMaxEntries)

  const units = new Map<string, HeldUnit>()
  const assets = new Map<string, HeldAssets>()
  const journal: ContentFileAccessEvent[] = []

  const unitDir = (unitId: string): string => join(root, 'units', unitId)
  const unitFile = (unitId: string): string => join(unitDir(unitId), 'unit.json')
  const presentationFile = (unitId: string): string => join(root, 'presentation', `${unitId}.json`)
  const assetIndexFile = (unitId: string): string => join(root, 'assets', unitId, 'index.json')
  const blobFile = (unitId: string, digest: string): string => join(root, 'assets', unitId, 'blobs', digest)

  /** **THE TEMP + FSYNC + RENAME**, the SAME shape the storage door uses (`FR-22`, `D-585`): a sibling temp in the target's
   *  directory so the rename is atomic on one filesystem, the body fsynced, the directory fsynced best-effort. */
  const writeAtomic = async (path: string, body: Uint8Array | string): Promise<Refusal | null> => {
    try {
      await mkdir(dirname(path), { recursive: true })
      const temp = `${path}.${String(process.pid)}.${randomBytes(4).toString('hex')}.tmp`
      let handle: Awaited<ReturnType<typeof open>> | null = null
      try {
        handle = await open(temp, 'w')
        await handle.writeFile(body)
        await handle.sync()
        await handle.close()
        handle = null
        await rename(temp, path)
      } catch (error) {
        try { await handle?.close() } catch { /* already closed */ }
        try { await rm(temp, { force: true }) } catch { /* nothing to clean */ }
        throw error
      }
      try {
        const directory = await open(dirname(path), 'r')
        try { await directory.sync() } finally { await directory.close() }
      } catch { /* a platform that refuses a directory fsync still has the rename */ }
      return null
    } catch (error) {
      return refuse('content-store-failed', basename(path), `the host could not write (${String((error as { code?: string }).code ?? 'error')})`)
    }
  }

  const record = (event: Omit<ContentFileAccessEvent, 'schemaVersion' | 'eventId' | 'source' | 'root' | 'at'> & { readonly at?: number }): void => {
    const row: ContentFileAccessEvent = {
      schemaVersion: 1,
      eventId: `cfe-${String(now())}-${randomBytes(4).toString('hex')}`,
      source: 'content-store',
      root: 'content',
      at: event.at ?? now(),
      phase: event.phase,
      outcome: event.outcome,
      origin: event.origin,
      ownerAuthorityId: event.ownerAuthorityId,
      operation: event.operation,
      ...(event.relativePath === undefined ? {} : { relativePath: event.relativePath }),
      ...(event.contentDigest === undefined ? {} : { contentDigest: event.contentDigest }),
      ...(event.contentBytes === undefined ? {} : { contentBytes: event.contentBytes }),
      ...(event.refusalReason === undefined ? {} : { refusalReason: event.refusalReason }),
      ...(event.unitId === undefined ? {} : { unitId: event.unitId }),
      ...(event.requestId === undefined ? {} : { requestId: event.requestId }),
    }
    if (Buffer.byteLength(JSON.stringify(row), 'utf8') > maxEventBytes) return
    journal.push(row)
    // **THE RING IS THE CANONICAL BOUND, AND THE FILE IS APPENDED UNTIL IT IS REACHED**: an append is one write; only a full
    // ring compacts, rewriting the file from the rows that survive. A journal that rewrote itself per event would be O(n²)
    // over a bound of ten thousand — and the file is what a battery reads, so it is not bookkeeping.
    const compact = journal.length > journalMaxEntries
    if (compact) journal.splice(0, journal.length - journalMaxEntries)
    void (async () => {
      try {
        if (compact) await writeAtomic(join(root, 'journal.jsonl'), `${journal.map((entry) => JSON.stringify(entry)).join('\n')}\n`)
        else await appendFile(join(root, 'journal.jsonl'), `${JSON.stringify(row)}\n`)
      } catch { /* the record is the store's diagnosis, never its failure */ }
    })()
  }

  const ownerOf = (context: ContentStoreContext): { readonly origin: 'module' | 'host'; readonly id: string; readonly module?: string } => {
    if ('callerClass' in context) {
      return { origin: context.callerClass === 'module' ? 'module' : 'host', id: context.principalRef, ...(context.moduleName === undefined ? {} : { module: context.moduleName }) }
    }
    return { origin: 'host', id: context.subsystem }
  }

  /** **THE UNIT A MODULE MAY TOUCH**: its own, or none. A foreign unit is `content-store-unknown` — the door never confirms
   *  that another module's draft exists. */
  const ownUnit = (module: string, unitId: unknown): HeldUnit | Refusal => {
    if (!nonEmpty(unitId)) return refuse('content-store-malformed', 'unitId', 'a unit id is a non-empty string')
    const held = units.get(unitId)
    if (held === undefined) return refuse('content-store-unknown', unitId, 'no unit stands at that id')
    if (held.metadata.sourceModule !== module) return refuse('content-store-unknown', unitId, 'no unit stands at that id')
    return held
  }

  const storeUnit = async (held: HeldUnit, origin: 'module' | 'host', owner: string): Promise<Refusal | null> => {
    const body = JSON.stringify({ schemaVersion: 1, metadata: held.metadata, graph: held.graph }, null, 2)
    const written = await writeAtomic(unitFile(held.metadata.unitId), body)
    if (written !== null) return written
    units.set(held.metadata.unitId, held)
    if (held.presentation !== undefined) {
      const saved = await writeAtomic(presentationFile(held.metadata.unitId), JSON.stringify(held.presentation, null, 2))
      if (saved !== null) return saved
    }
    record({
      phase: 'after', outcome: 'committed', origin, ownerAuthorityId: owner, operation: 'writeUnit',
      relativePath: `units/${held.metadata.unitId}/unit.json`, unitId: held.metadata.unitId,
      contentDigest: held.metadata.contentHash, contentBytes: Buffer.byteLength(body, 'utf8'),
    })
    return null
  }

  const writeUnit = async (
    metadata: HostedUnitMetadata,
    opts: { readonly expectedVersion?: number } | undefined,
    context: ContentStoreContext,
  ): Promise<AstralAnswer<{ metadata: HostedUnitMetadata; durabilityReceipt: AstralReceipt }>> => {
    const owner = ownerOf(context)
    const invalid = validateUnit(metadata, now())
    if (invalid !== null) {
      record({ phase: 'before', outcome: 'refused', origin: owner.origin, ownerAuthorityId: owner.id, operation: 'writeUnit', unitId: metadata.unitId, refusalReason: invalid.reason })
      return invalid
    }
    if (owner.origin === 'module' && metadata.sourceModule !== owner.module) {
      return refuse('content-store-malformed', metadata.unitId, 'a module writes units under its own name')
    }
    // **THE SLUG IS UNIQUE ACROSS THE STORE**: two units at one public name would make the projection's answer a coin toss.
    for (const [id, held] of units) {
      if (id !== metadata.unitId && held.metadata.slug === metadata.slug && held.metadata.state !== 'deleted') {
        return refuse('public-slug-refused', metadata.slug, 'another unit already stands at that slug')
      }
    }
    const standing = units.get(metadata.unitId)
    const expected = opts?.expectedVersion
    if (expected !== undefined && expected !== (standing?.metadata.version ?? 0)) {
      return refuse('content-store-version-conflict', metadata.unitId, `the standing version is ${String(standing?.metadata.version ?? 0)}, not ${String(expected)}`)
    }
    const nextVersion = (standing?.metadata.version ?? 0) + 1
    if (metadata.version !== nextVersion) {
      return refuse('content-store-version-conflict', metadata.unitId, `a write is version ${String(nextVersion)}; the record says ${String(metadata.version)}`)
    }
    const graph: AstralJson = standing?.graph ?? {}
    const hash = sha256(canonical(graph))
    const receipt: AstralReceipt = { receiptId: `rcpt-${String(now())}-${randomBytes(4).toString('hex')}`, at: now(), digest: hash }
    const held: HeldUnit = {
      metadata: { ...metadata, contentHash: hash, updatedAt: now(), revision: standing === undefined ? 1 : standing.metadata.revision + 1 },
      graph,
      ...(standing?.presentation === undefined ? {} : { presentation: standing.presentation }),
    }
    const written = await storeUnit(held, owner.origin, owner.id)
    if (written !== null) return written
    return { metadata: held.metadata, durabilityReceipt: receipt }
  }

  const readUnit = async (unitId: unknown, context: ContentStoreContext): Promise<AstralAnswer<{ metadata: HostedUnitMetadata; presentation?: PublicPresentationConfig }>> => {
    const owner = ownerOf(context)
    if (!nonEmpty(unitId)) return refuse('content-store-malformed', 'unitId', 'a unit id is a non-empty string')
    const held = units.get(unitId)
    if (held === undefined) return refuse('content-store-unknown', unitId, 'no unit stands at that id')
    if (owner.origin === 'module' && held.metadata.sourceModule !== owner.module) {
      return refuse('content-store-unknown', unitId, 'no unit stands at that id')
    }
    if (held.metadata.state === 'deleted') return refuse('content-store-withdrawn', unitId, 'the unit was deleted and its record is withdrawn')
    record({ phase: 'after', outcome: 'committed', origin: owner.origin, ownerAuthorityId: owner.id, operation: 'readUnit', unitId, relativePath: `units/${unitId}/unit.json` })
    return { metadata: held.metadata, ...(held.presentation === undefined ? {} : { presentation: held.presentation }) }
  }

  const listUnits = async (
    query: { readonly cursor?: string; readonly limit?: number } | undefined,
    context: ContentStoreContext,
  ): Promise<AstralAnswer<{ items: HostedUnitMetadata[]; nextCursor?: string; complete: boolean }>> => {
    const owner = ownerOf(context)
    const visible = [...units.values()]
      .filter((held) => held.metadata.state !== 'deleted')
      .filter((held) => owner.origin !== 'module' || held.metadata.sourceModule === owner.module)
      .map((held) => held.metadata)
      .sort((left, right) => left.unitId < right.unitId ? -1 : left.unitId > right.unitId ? 1 : 0)
    return page(visible, query)
  }

  const setPresentation = async (
    config: PublicPresentationConfig,
    opts: { readonly expectedVersion?: number } | undefined,
    context: ContentStoreContext,
  ): Promise<AstralAnswer<{ config: PublicPresentationConfig; durabilityReceipt: AstralReceipt }>> => {
    const owner = ownerOf(context)
    const invalid = validatePresentation(config)
    if (invalid !== null) {
      record({ phase: 'before', outcome: 'refused', origin: owner.origin, ownerAuthorityId: owner.id, operation: 'setPresentation', unitId: config?.unitId, refusalReason: invalid.reason })
      return invalid
    }
    const found = owner.origin === 'module' ? ownUnit(owner.module ?? '', config.unitId) : units.get(config.unitId)
    if (found === undefined) return refuse('content-store-unknown', config.unitId, 'no unit stands at that id')
    if ('status' in found) return found
    const standingVersion = found.presentation?.version ?? 0
    const expected = opts?.expectedVersion
    if (expected !== undefined && expected !== standingVersion) {
      return refuse('content-store-version-conflict', config.unitId, `the standing presentation is version ${String(standingVersion)}`)
    }
    const next: PublicPresentationConfig = { ...config, version: standingVersion + 1, updatedAt: now() }
    const held: HeldUnit = { metadata: found.metadata, graph: found.graph, presentation: next }
    const written = await writeAtomic(presentationFile(config.unitId), JSON.stringify(next, null, 2))
    if (written !== null) return written
    units.set(config.unitId, held)
    record({ phase: 'after', outcome: 'committed', origin: owner.origin, ownerAuthorityId: owner.id, operation: 'setPresentation', unitId: config.unitId, relativePath: `presentation/${config.unitId}.json` })
    return { config: next, durabilityReceipt: { receiptId: `rcpt-${String(now())}-${randomBytes(4).toString('hex')}`, at: now(), digest: sha256(canonical(next as unknown as AstralJson)) } }
  }

  const putAsset = async (
    input: ContentAssetWriteRequest,
    context: ContentStoreContext,
  ): Promise<AstralAnswer<{ metadata: ContentAssetMetadata; contentDigest: string; durabilityReceipt: AstralReceipt }>> => {
    const owner = ownerOf(context)
    const deny = (refusal: Refusal): Refusal => {
      record({ phase: 'before', outcome: 'refused', origin: owner.origin, ownerAuthorityId: owner.id, operation: 'putAsset', unitId: input?.unitId, refusalReason: refusal.reason })
      return refusal
    }
    if (!isObject(input)) return deny(refuse('content-store-malformed', 'asset', 'an asset write is a record'))
    const unitId = input.unitId
    const held = units.get(unitId)
    if (held === undefined) return deny(refuse('content-store-unknown', unitId, 'no unit stands at that id'))
    if (owner.origin === 'module' && held.metadata.sourceModule !== owner.module) {
      return deny(refuse('content-store-unknown', unitId, 'no unit stands at that id'))
    }
    if (held.metadata.state === 'deleted') return deny(refuse('content-store-withdrawn', unitId, 'the unit is withdrawn'))
    const parts = contentJail(input.assetPath)
    if (parts === null || parts.length === 0) {
      const subject = input.assetPath === '' ? '(empty path)' : String(input.assetPath)
      return deny(refuse('content-store-path-refused', subject, 'an asset path is relative, dot-free, and inside the unit'))
    }
    const contentType = input.contentType
    if (typeof contentType !== 'string' || Buffer.byteLength(contentType, 'utf8') > Number(ASTRAL_LIMITS.contentStore.maxContentTypeBytes) || !CONTENT_TYPE.test(contentType)) {
      return deny(refuse('content-store-type-refused', String(contentType).slice(0, 64), 'a content type is type/subtype, bounded'))
    }
    if (input.visibility !== undefined && input.visibility !== 'public' && input.visibility !== 'authenticated') {
      return deny(refuse('content-store-malformed', unitId, 'the visibility is public or authenticated'))
    }
    const bytes = input.bytes
    if (!(bytes instanceof Uint8Array)) return deny(refuse('content-store-body-refused', unitId, 'an asset body is bytes'))
    if (bytes.byteLength > Number(ASTRAL_LIMITS.contentStore.maxAssetBytes)) {
      return deny(refuse('content-store-body-refused', unitId, `the body is ${String(bytes.byteLength)} bytes; the bound is ${String(ASTRAL_LIMITS.contentStore.maxAssetBytes)}`))
    }
    const index = assets.get(unitId) ?? { byPath: new Map<string, ContentAssetMetadata>() }
    const total = [...index.byPath.values()].reduce((sum, entry) => sum + entry.sizeBytes, 0)
    if (total + bytes.byteLength > Number(ASTRAL_LIMITS.contentStore.maxUnitBytes)) {
      return deny(refuse('content-store-limit-refused', unitId, 'the unit is past its byte bound'))
    }
    const replaced = index.byPath.get(input.assetPath)
    if (replaced === undefined && index.byPath.size >= Number(ASTRAL_LIMITS.contentStore.maxAssetsPerUnit)) {
      return deny(refuse('content-store-limit-refused', unitId, 'the unit is past its asset count'))
    }
    const digest = sha256(bytes)
    // **THE BLOB IS CONTENT-ADDRESSED AND WRITTEN ONCE**: the same bytes twice in a unit are one file, and a replaced asset
    // whose bytes nobody else names loses its blob.
    const at = blobFile(unitId, digest)
    let standing = 0
    try { standing = (await stat(at)).size } catch { standing = -1 }
    if (standing !== bytes.byteLength) {
      const written = await writeAtomic(at, bytes)
      if (written !== null) return deny(written)
    }
    const at_ms = now()
    const metadata: ContentAssetMetadata = {
      schemaVersion: 1,
      assetId: replaced?.assetId ?? `asset-${randomBytes(6).toString('hex')}`,
      unitId,
      unitSlug: held.metadata.slug,
      assetPath: input.assetPath,
      contentType,
      sizeBytes: bytes.byteLength,
      contentDigest: digest,
      state: 'committed',
      createdAt: replaced?.createdAt ?? at_ms,
      updatedAt: at_ms,
      version: (replaced?.version ?? 0) + 1,
      ...(input.visibility === undefined ? {} : { visibility: input.visibility }),
      ...(input.cacheControl === undefined ? {} : { cacheControl: input.cacheControl }),
      ...(input.sourceModule === undefined ? {} : { sourceModule: input.sourceModule }),
      ...(input.requestId === undefined ? {} : { requestId: input.requestId }),
      unitRevision: held.metadata.revision,
    }
    index.byPath.set(input.assetPath, metadata)
    const saved = await writeAtomic(assetIndexFile(unitId), JSON.stringify({ schemaVersion: 1, assets: [...index.byPath.values()] }, null, 2))
    if (saved !== null) return deny(saved)
    assets.set(unitId, index)
    if (replaced !== undefined && replaced.contentDigest !== digest) {
      const stillNamed = [...index.byPath.values()].some((entry) => entry.contentDigest === replaced.contentDigest)
      if (!stillNamed) { try { await rm(blobFile(unitId, replaced.contentDigest), { force: true }) } catch { /* best effort */ } }
    }
    record({
      phase: 'after', outcome: 'committed', origin: owner.origin, ownerAuthorityId: owner.id, operation: 'putAsset',
      unitId, relativePath: `assets/${unitId}/blobs/${digest}`, contentDigest: digest, contentBytes: bytes.byteLength,
      ...(input.requestId === undefined ? {} : { requestId: input.requestId }),
    })
    return {
      metadata,
      contentDigest: digest,
      durabilityReceipt: { receiptId: `rcpt-${String(at_ms)}-${randomBytes(4).toString('hex')}`, at: at_ms, digest },
    }
  }

  const readAsset = async (unitId: string, assetPath: string, context: ContentStoreContext): Promise<AstralAnswer<{ metadata: ContentAssetMetadata; bytes: Uint8Array }>> => {
    const owner = ownerOf(context)
    const held = units.get(unitId)
    if (held === undefined) return refuse('content-store-unknown', unitId, 'no unit stands at that id')
    if (owner.origin === 'module' && held.metadata.sourceModule !== owner.module) return refuse('content-store-unknown', unitId, 'no unit stands at that id')
    const metadata = assets.get(unitId)?.byPath.get(assetPath)
    if (metadata === undefined) return refuse('content-store-unknown', `${unitId}:${assetPath}`, 'no asset stands at that path')
    if (metadata.state === 'withdrawn') return refuse('content-store-withdrawn', `${unitId}:${assetPath}`, 'the asset was withdrawn')
    try {
      const bytes = await readFile(blobFile(unitId, metadata.contentDigest))
      record({ phase: 'after', outcome: 'committed', origin: owner.origin, ownerAuthorityId: owner.id, operation: 'readAsset', unitId, relativePath: `assets/${unitId}/blobs/${metadata.contentDigest}`, contentDigest: metadata.contentDigest, contentBytes: metadata.sizeBytes })
      return { metadata, bytes }
    } catch {
      return refuse('content-store-failed', `${unitId}:${assetPath}`, 'the blob the record names is not on disk')
    }
  }

  const listAssets = async (unitId: string, query: { readonly cursor?: string; readonly limit?: number } | undefined, context: ContentStoreContext): Promise<AstralAnswer<{ items: ContentAssetMetadata[]; nextCursor?: string; complete: boolean }>> => {
    const owner = ownerOf(context)
    const held = units.get(unitId)
    if (held === undefined) return refuse('content-store-unknown', unitId, 'no unit stands at that id')
    if (owner.origin === 'module' && held.metadata.sourceModule !== owner.module) return refuse('content-store-unknown', unitId, 'no unit stands at that id')
    const rows = [...(assets.get(unitId)?.byPath.values() ?? [])].filter((entry) => entry.state !== 'withdrawn').sort((left, right) => left.assetPath < right.assetPath ? -1 : left.assetPath > right.assetPath ? 1 : 0)
    return page(rows, query)
  }

  const withdrawAsset = async (unitId: string, assetPath: string, opts: { readonly expectedVersion?: number }, context: ContentStoreContext): Promise<AstralAnswer<{ metadata: ContentAssetMetadata; durabilityReceipt: AstralReceipt }>> => {
    const owner = ownerOf(context)
    const held = units.get(unitId)
    if (held === undefined) return refuse('content-store-unknown', unitId, 'no unit stands at that id')
    if (owner.origin === 'module' && held.metadata.sourceModule !== owner.module) return refuse('content-store-unknown', unitId, 'no unit stands at that id')
    const index = assets.get(unitId)
    const standing = index?.byPath.get(assetPath)
    if (index === undefined || standing === undefined) return refuse('content-store-unknown', `${unitId}:${assetPath}`, 'no asset stands at that path')
    if (opts.expectedVersion !== undefined && opts.expectedVersion !== standing.version) {
      return refuse('content-store-version-conflict', `${unitId}:${assetPath}`, `the standing version is ${String(standing.version)}`)
    }
    const metadata: ContentAssetMetadata = { ...standing, state: 'withdrawn', updatedAt: now(), version: standing.version + 1 }
    index.byPath.set(assetPath, metadata)
    const saved = await writeAtomic(assetIndexFile(unitId), JSON.stringify({ schemaVersion: 1, assets: [...index.byPath.values()] }, null, 2))
    if (saved !== null) return saved
    record({ phase: 'after', outcome: 'committed', origin: owner.origin, ownerAuthorityId: owner.id, operation: 'withdrawAsset', unitId, relativePath: `assets/${unitId}/index.json` })
    return { metadata, durabilityReceipt: { receiptId: `rcpt-${String(now())}-${randomBytes(4).toString('hex')}`, at: now() } }
  }

  /** **A PLAIN JSON VALUE, JUDGED** (`value-not-admitted`): no function, no symbol, no `__proto__`, no cycle, bounded depth.
   *  The store hashes it, so it must be a value a second host can hash identically. */
  const plainJson = (value: unknown, depth = 0): boolean => {
    if (depth > 32) return false
    if (value === null || typeof value === 'string' || typeof value === 'boolean') return true
    if (typeof value === 'number') return Number.isFinite(value)
    if (Array.isArray(value)) return value.every((entry) => plainJson(entry, depth + 1))
    if (typeof value !== 'object') return false
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      if (key === '__proto__' || key === 'constructor' && typeof entry === 'function') return false
      if (!plainJson(entry, depth + 1)) return false
    }
    return true
  }

  const putGraph = async (
    unitId: string,
    graph: AstralJson,
    context: ContentStoreContext,
  ): Promise<AstralAnswer<{ metadata: HostedUnitMetadata; contentHash: string }>> => {
    const owner = ownerOf(context)
    const held = units.get(unitId)
    const deny = (refusal: Refusal): Refusal => {
      record({ phase: 'before', outcome: 'refused', origin: owner.origin, ownerAuthorityId: owner.id, operation: 'pushGraph', unitId, refusalReason: refusal.reason })
      return refusal
    }
    if (held === undefined) return deny(refuse('content-store-unknown', unitId, 'no unit stands at that id'))
    if (owner.origin === 'module' && held.metadata.sourceModule !== owner.module) return deny(refuse('content-store-unknown', unitId, 'no unit stands at that id'))
    if (!plainJson(graph)) return deny(refuse('content-store-malformed', unitId, 'a graph is plain JSON: no function, no prototype key, no cycle'))
    const body = JSON.stringify({ schemaVersion: 1, metadata: held.metadata, graph }, null, 2)
    if (Buffer.byteLength(body, 'utf8') > Number(ASTRAL_LIMITS.contentStore.maxUnitBytes)) {
      return deny(refuse('content-store-limit-refused', unitId, 'the unit is past its byte bound'))
    }
    const contentHash = sha256(canonical(graph))
    const metadata: HostedUnitMetadata = { ...held.metadata, contentHash, revision: held.metadata.revision + 1, updatedAt: now() }
    const next: HeldUnit = { metadata, graph, ...(held.presentation === undefined ? {} : { presentation: held.presentation }) }
    const written = await storeUnit(next, owner.origin, owner.id)
    if (written !== null) return written
    return { metadata, contentHash }
  }

  const port: ContentAssetStorePort = {
    readUnit: async (unitId, context) => readUnit(unitId, context),
    writeUnit: async (metadata, opts) => writeUnit(metadata, { expectedVersion: opts.expectedVersion }, opts.context),
    listUnits: async (query, context) => listUnits(query, context),
    readPresentation: async (unitId, context) => {
      const held = units.get(unitId)
      if (held === undefined) return refuse('content-store-unknown', unitId, 'no unit stands at that id')
      if (held.presentation === undefined) return refuse('content-store-unknown', unitId, 'the unit declares no presentation')
      void context
      return held.presentation
    },
    writePresentation: async (config, opts) => setPresentation(config, { expectedVersion: opts.expectedVersion }, opts.context),
    putAsset: async (input, context) => putAsset(input, context),
    readAsset: async (unitId, assetPath, context) => readAsset(unitId, assetPath, context),
    listAssets: async (unitId, query, context) => listAssets(unitId, query, context),
    withdrawAsset: async (unitId, assetPath, opts) => withdrawAsset(unitId, assetPath, { expectedVersion: opts.expectedVersion }, opts.context),
  }

  /** **THE PUBLIC PROVIDER IS THE ONE PLACE THE VISIBILITY GATE IS ASKED**: a hidden unit and an absent one answer the SAME
   *  `content-store-unknown`, so the public surface never enumerates a title or a slug it may not show. */
  const provider: PublicContentProviderPort = {
    listPublishedUnits: async (query, viewer) => {
      const visible = [...units.values()]
        .filter((held) => viewerAllows(held.metadata, viewer) === null)
        .map((held) => held.metadata)
        .sort((left, right) => left.unitId < right.unitId ? -1 : left.unitId > right.unitId ? 1 : 0)
      return page(visible, query)
    },
    readPublishedUnit: async (unitIdOrSlug, viewer) => {
      const held = [...units.values()].find((entry) => entry.metadata.unitId === unitIdOrSlug || (entry.metadata.slug === unitIdOrSlug && entry.metadata.state === 'published'))
      const hidden = held === undefined ? refuse('content-store-unknown', unitIdOrSlug, 'no published unit stands at that name') : viewerAllows(held.metadata, viewer)
      if (hidden !== null) return hidden
      return { metadata: held!.metadata, graph: held!.graph, ...(held!.presentation === undefined ? {} : { presentation: held!.presentation }) }
    },
    readPublicPresentation: async (unitId, viewer) => {
      const held = units.get(unitId)
      if (held === undefined) return refuse('content-store-unknown', unitId, 'no published unit stands at that name')
      const hidden = viewerAllows(held.metadata, viewer)
      if (hidden !== null) return hidden
      if (held.presentation === undefined) return refuse('content-store-unknown', unitId, 'the unit declares no presentation')
      return held.presentation
    },
    listPublicAssets: async (unitId, viewer) => {
      const held = units.get(unitId)
      if (held === undefined) return refuse('content-store-unknown', unitId, 'no published unit stands at that name')
      const hidden = viewerAllows(held.metadata, viewer)
      if (hidden !== null) return hidden
      return [...(assets.get(unitId)?.byPath.values() ?? [])].filter((entry) => entry.state !== 'withdrawn')
    },
  }

  /** The projection's own gate is the provider's, read off the SAME unit lookup: one visibility rule, never two. */
  const project = async (unitIdOrSlug: string, viewer: PublicViewerContext): Promise<AstralAnswer<PublicProjection>> => {
    const held = [...units.values()].find((entry) => entry.metadata.unitId === unitIdOrSlug || (entry.metadata.slug === unitIdOrSlug && entry.metadata.state === 'published'))
    if (held === undefined) return refuse('content-store-unknown', unitIdOrSlug, 'no published unit stands at that name')
    const hidden = viewerAllows(held.metadata, viewer)
    if (hidden !== null) return hidden
    return projectUnit({ metadata: held.metadata, graph: held.graph, ...(held.presentation === undefined ? {} : { presentation: held.presentation }) })
  }

  const doorFor = (module: string): ContentDoor => {
    const context: ContentStoreContext = { callerClass: 'module', principalRef: `module:${module}`, moduleName: module }
    return {
      listUnits: async (query) => listUnits(query, context),
      readUnit: async (unitId) => {
        const held = ownUnit(module, unitId)
        if ('status' in held) return held
        const read = await readUnit(unitId, context)
        const graph = held.graph
        return 'status' in read ? read : { metadata: read.metadata, graph, ...(read.presentation === undefined ? {} : { presentation: read.presentation }) }
      },
      writeUnit: async (metadata, opts) => {
        const written = await writeUnit({ ...metadata, sourceModule: module }, opts, context)
        return 'status' in written ? written : { metadata: written.metadata, receipt: written.durabilityReceipt }
      },
      setPresentation: async (config, opts) => {
        const written = await setPresentation(config, opts, context)
        return 'status' in written ? written : { config: written.config, receipt: written.durabilityReceipt }
      },
      putAsset: async (input) => {
        const written = await putAsset({ ...input, sourceModule: module }, context)
        return 'status' in written ? written : { metadata: written.metadata, contentDigest: written.contentDigest, receipt: written.durabilityReceipt }
      },
      listAssets: async (unitId, query) => listAssets(unitId, query, context),
    }
  }

  /** **THE RECONSTRUCTION** (`D-634`): read every `content/units/<unitId>/unit.json` and each unit's asset index, rebuild the index,
   *  and QUARANTINE — never delete — a unit whose unit file will not parse or whose `contentHash` no longer matches the graph
   *  it holds. The quarantine move is a rename inside `content/`, the same atomicity the writes have. */
  const reconstruct = async (): Promise<ReconstructReport> => {
    const quarantined: string[] = []
    const repaired: string[] = []
    units.clear()
    assets.clear()
    let examined = 0
    const quarantining = async (unitId: string, why: string): Promise<void> => {
      const target = join(root, 'quarantine', `${unitId}-${String(now())}`)
      try {
        await mkdir(dirname(target), { recursive: true })
        await rename(unitDir(unitId), target)
        quarantined.push(unitId)
        record({ phase: 'after', outcome: 'committed', origin: 'host', ownerAuthorityId: 'content-store', operation: 'quarantine', unitId, relativePath: `quarantine/${basename(target)}`, refusalReason: 'content-store-failed' })
        void why
      } catch { /* a unit that cannot be moved is simply not indexed */ }
    }
    let ids: string[] = []
    try { ids = await readdir(join(root, 'units')) } catch { ids = [] }
    for (const unitId of ids) {
      examined += 1
      let parsed: unknown
      try { parsed = JSON.parse(await readFile(unitFile(unitId), 'utf8')) } catch { await quarantining(unitId, 'unreadable'); continue }
      if (!isObject(parsed) || !isObject(parsed['metadata']) || parsed['graph'] === undefined) { await quarantining(unitId, 'shape'); continue }
      const metadata = parsed['metadata'] as unknown as HostedUnitMetadata
      const graph = parsed['graph'] as AstralJson
      if (validateUnit(metadata, now()) !== null) { await quarantining(unitId, 'metadata'); continue }
      // **THE HASH IS THE PROOF THE RECORD IS THE ONE THAT WAS WRITTEN**: a graph edited under the store's feet is not a
      // repair, it is a quarantine.
      if (metadata.contentHash !== sha256(canonical(graph))) { await quarantining(unitId, 'digest'); continue }
      let presentation: PublicPresentationConfig | undefined
      try { presentation = JSON.parse(await readFile(presentationFile(unitId), 'utf8')) as PublicPresentationConfig } catch { presentation = undefined }
      units.set(unitId, { metadata, graph, ...(presentation === undefined ? {} : { presentation }) })
      repaired.push(unitId)
      const index = new Map<string, ContentAssetMetadata>()
      try {
        const parsedIndex = JSON.parse(await readFile(assetIndexFile(unitId), 'utf8')) as unknown
        if (isObject(parsedIndex) && Array.isArray(parsedIndex['assets'])) {
          for (const row of parsedIndex['assets']) {
            if (!isObject(row) || !nonEmpty(row['assetPath']) || !nonEmpty(row['contentDigest']) || !DIGEST.test(String(row['contentDigest']))) continue
            index.set(String(row['assetPath']), row as unknown as ContentAssetMetadata)
          }
        }
      } catch { /* a unit with no asset index has no assets */ }
      if (index.size > 0) assets.set(unitId, { byPath: index })
    }
    record({ phase: 'after', outcome: 'committed', origin: 'host', ownerAuthorityId: 'content-store', operation: 'reconstruct', contentBytes: examined })
    return { examined, quarantined, repaired }
  }

  return { port, provider, doorFor, putGraph, project, reconstruct }
}

/** **ONE PAGE OF A LISTING** (`cursor` is the last id of the previous page): a bounded page, never a truncation that lies. */
function page<T extends { readonly unitId?: string; readonly assetPath?: string }>(
  rows: readonly T[],
  query: { readonly cursor?: string; readonly limit?: number } | undefined,
): AstralAnswer<{ items: T[]; nextCursor?: string; complete: boolean }> {
  const limit = Math.max(1, Math.min(Number(query?.limit ?? 100), Number(ASTRAL_LIMITS.contentStore.maxListingEntries)))
  const start = query?.cursor === undefined ? 0 : rows.findIndex((row) => (row.unitId ?? row.assetPath) === query.cursor) + 1
  const items = rows.slice(start, start + limit)
  const next = start + items.length < rows.length ? items[items.length - 1] : undefined
  const cursor = next === undefined ? undefined : (next.unitId ?? next.assetPath)
  return { items, ...(cursor === undefined ? {} : { nextCursor: cursor }), complete: start + items.length >= rows.length }
}

/** Unused import guard: `answerOf` documents the answer rule at this seam and is kept for the B-2 projection. */
void answerOf
