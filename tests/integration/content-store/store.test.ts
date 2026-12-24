// tests/integration/content-store/store.test.ts — **THE CONTENT STORE BEHIND THE ELEVENTH DOOR** (FR-PROVIDENT-ELECTRON-01;
// `D-634`). The rows drive the REAL store over a REAL temporary directory: the jail, the bounds, the digest and the one-blob
// rule, the visibility gate, the journal and the reconstruction. UNMARKED and GATING (`D-40`).
//
// WHAT IS NOT HERE: no projection (B-2), no scoped credential, no session, no bundle, no bridge. A row that needed one would
// be another stage's.
import { createHash } from 'node:crypto'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { activate } from '../../../src/main/modules/activation.js'
import { createContentStore } from '../../../src/main/content-store/index.js'
import type { ContentStore } from '../../../src/main/content-store/index.js'
import type { ContentAssetWriteRequest, HostedUnitMetadata, PublicViewerContext } from '../../../src/shared/astral-contracts.js'
import type { LoadedModule } from '../../../src/main/modules/loader.js'
import type { ModuleHost, Refusal } from '../../../src/shared/module-contract.js'

let root = ''
let contentRoot = ''

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'provident-content-'))
  contentRoot = join(root, 'content')
})

afterEach(() => {
  rmSync(root, { recursive: true, force: true })
})

const refusalOf = (answer: unknown): Refusal => {
  const held = answer as Refusal
  if (held?.status !== 'refused') throw new Error(`expected a refusal, got ${JSON.stringify(answer)}`)
  return held
}
const answered = <T>(answer: T | Refusal): T => {
  const held = answer as Refusal
  if (held?.status === 'refused') throw new Error(`expected an answer, got ${JSON.stringify(answer)}`)
  return answer as T
}
const sha256 = (value: string | Uint8Array): string => createHash('sha256').update(value).digest('hex')

const HOST_CONTEXT = { subsystem: 'battery' } as const
const guest = (): PublicViewerContext => ({ schemaVersion: 1, publicHost: 'public.localhost', requestId: 'req-1', authority: 'guest' })
const viewer = (): PublicViewerContext => ({
  schemaVersion: 1, publicHost: 'public.localhost', requestId: 'req-2', authority: 'authenticated-viewer',
  viewer: { principalRef: 'oidc:someone', issuer: 'https://issuer.example', subject: 'sub-1', roles: [], scopes: [], expiresAt: Date.now() + 60_000 },
})

const unit = (over: Partial<HostedUnitMetadata> & { readonly unitId: string; readonly slug: string }): HostedUnitMetadata => ({
  schemaVersion: 1,
  title: over.slug,
  state: 'draft',
  revision: 1,
  contentHash: '',
  sourceTool: 'test-tool',
  updatedAt: 0,
  version: 1,
  ...over,
})

const assetOf = (unitId: string, assetPath: string, bytes: Uint8Array | string): ContentAssetWriteRequest => ({
  schemaVersion: 1,
  unitId,
  unitSlug: 'hello',
  assetPath,
  contentType: 'text/plain',
  bytes: typeof bytes === 'string' ? new TextEncoder().encode(bytes) : bytes,
})

const storeOf = (options: { readonly journalMaxEntries?: number } = {}): ContentStore => createContentStore({ root: contentRoot, ...options })

describe('content-store · the binary store, the door and the gate (`D-634`)', () => {
  it('CS-1 · A UNIT ROUND-TRIPS THROUGH THE DOOR — metadata, graph, presentation and assets land under `content/`, and the public provider answers the unit', async () => {
    const store = storeOf()
    await store.reconstruct()
    const door = store.doorFor('ac-mod')

    const wrote = answered(await door.writeUnit(unit({ unitId: 'u-1', slug: 'hello' })))
    expect(wrote.metadata.version, 'the store owns the version: a first write is 1').toBe(1)
    expect(wrote.metadata.contentHash, 'the standing graph is empty, so its digest is the empty object‘s').toBe(sha256('{}'))
    expect(wrote.metadata.sourceModule, 'the DOOR stamps the module, so a unit can never claim another').toBe('ac-mod')

    const graphed = answered(await store.putGraph('u-1', { nodes: [{ id: 'title', text: 'Hello' }] }, HOST_CONTEXT))
    expect(graphed.contentHash).toBe(sha256('{"nodes":[{"id":"title","text":"Hello"}]}'))
    expect(graphed.metadata.revision, 'a graph write is a revision').toBe(2)

    const present = answered(await door.setPresentation({ schemaVersion: 1, unitId: 'u-1', mode: 'graph', version: 1, updatedAt: 0, themeTokens: { accent: 'token-accent' } }))
    expect(present.config.version, 'the presentation is versioned on its own').toBe(1)

    const read = answered(await door.readUnit('u-1'))
    expect(read.graph, 'the graph comes back as it went in').toEqual({ nodes: [{ id: 'title', text: 'Hello' }] })
    expect(read.presentation?.mode).toBe('graph')
    expect(answered(await door.listUnits()).items.map((item) => item.unitId), 'the door lists its own unit').toEqual(['u-1'])

    const put = answered(await door.putAsset(assetOf('u-1', 'media/note.txt', 'hello bytes')))
    expect(put.contentDigest, 'the digest names the bytes').toBe(sha256('hello bytes'))
    expect(existsSync(join(contentRoot, 'assets', 'u-1', 'blobs', put.contentDigest)), 'the blob is content-addressed under the unit').toBe(true)
    expect(answered(await door.listAssets('u-1')).items.map((item) => item.assetPath)).toEqual(['media/note.txt'])
    expect(existsSync(join(contentRoot, 'units', 'u-1', 'unit.json')), 'the unit file is where the layout says').toBe(true)
    expect(existsSync(join(contentRoot, 'presentation', 'u-1.json')), 'and the presentation beside its own root').toBe(true)

    // THE PUBLIC ANSWER IS THE GATE'S, and a DRAFT is not published whatever else it carries.
    expect(refusalOf(await store.provider.readPublishedUnit('u-1', guest())).reason, 'a draft is not a public unit').toBe('content-store-unknown')
    answered(await door.writeUnit({ ...read.metadata, state: 'published', version: 2 }))
    const publicRead = answered(await store.provider.readPublishedUnit('hello', guest()))
    expect(publicRead.metadata.slug, 'the provider reads by SLUG as well as by id').toBe('hello')
    expect(answered(await store.provider.listPublicAssets('u-1', guest())).map((item) => item.assetPath)).toEqual(['media/note.txt'])
  })

  it('CS-2 · THE JAIL REFUSES EVERY PATH THAT LEAVES THE UNIT — `..`, an absolute path, a backslash, a NUL, a long segment, a deep path and the empty path', async () => {
    const store = storeOf()
    await store.reconstruct()
    const door = store.doorFor('ac-mod')
    answered(await door.writeUnit(unit({ unitId: 'u-1', slug: 'hello' })))
    const bad = ['../escape', '/etc/passwd', 'a\\b', 'a\0b', `${'x'.repeat(300)}`, Array.from({ length: 17 }, (_, index) => `s${String(index)}`).join('/'), '']
    for (const assetPath of bad) {
      const refusal = refusalOf(await door.putAsset(assetOf('u-1', assetPath, 'x')))
      expect(refusal.reason, `'${assetPath.slice(0, 24)}' must be refused by the jail`).toBe('content-store-path-refused')
      expect(refusal.subject.length).toBeGreaterThan(0)
    }
    expect(answered(await door.listAssets('u-1')).items, 'nothing was written by a refused path').toEqual([])
  })

  it('CS-3 · THE BOUNDS AND THE VERSION CAS — an oversize body, a bad content type, oversize metadata, a stale expectedVersion and a wrong next version are each refused BY NAME', async () => {
    const store = storeOf()
    await store.reconstruct()
    const door = store.doorFor('ac-mod')
    answered(await door.writeUnit(unit({ unitId: 'u-1', slug: 'hello' })))

    expect(refusalOf(await door.putAsset(assetOf('u-1', 'media/big.bin', new Uint8Array(4 * 1024 * 1024 + 1)))).reason).toBe('content-store-body-refused')
    const badType = { ...assetOf('u-1', 'media/note.txt', 'x'), contentType: 'not-a-type' }
    expect(refusalOf(await door.putAsset(badType)).reason).toBe('content-store-type-refused')

    const fatTitle = 't'.repeat(1024 * 1024 + 8)
    expect(refusalOf(await door.writeUnit({ ...unit({ unitId: 'u-1', slug: 'hello' }), title: fatTitle, version: 2 })).reason).toBe('content-store-limit-refused')

    expect(refusalOf(await door.writeUnit({ ...unit({ unitId: 'u-1', slug: 'hello' }), version: 2 }, { expectedVersion: 7 })).reason).toBe('content-store-version-conflict')
    expect(refusalOf(await door.writeUnit({ ...unit({ unitId: 'u-1', slug: 'hello' }), version: 9 })).reason).toBe('content-store-version-conflict')
    expect(refusalOf(await door.writeUnit(unit({ unitId: 'u-2', slug: 'hello' }))).reason, 'the slug is unique across the store').toBe('public-slug-refused')
    expect(refusalOf(await door.writeUnit(unit({ unitId: 'u-3', slug: 'Bad Slug' }))).reason).toBe('public-slug-refused')
  })

  it('CS-4 · THE VISIBILITY GATE — a guest sees published `public` units only, an authenticated viewer also sees `authenticated`, a draft is never public, and a claimed viewer without its ref is `auth-required`', async () => {
    const store = storeOf()
    await store.reconstruct()
    const door = store.doorFor('ac-mod')
    answered(await door.writeUnit(unit({ unitId: 'u-public', slug: 'public-one', state: 'published' })))
    answered(await door.writeUnit(unit({ unitId: 'u-auth', slug: 'auth-one', state: 'published', visibility: 'authenticated' })))
    answered(await door.writeUnit(unit({ unitId: 'u-draft', slug: 'draft-one' })))

    expect(answered(await store.provider.listPublishedUnits(undefined, guest())).items.map((item) => item.unitId), 'a guest sees the public one and nothing else').toEqual(['u-public'])
    expect(answered(await store.provider.listPublishedUnits(undefined, viewer())).items.map((item) => item.unitId), 'the viewer sees both published arms').toEqual(['u-auth', 'u-public'])
    expect(refusalOf(await store.provider.readPublishedUnit('u-auth', guest())).reason, 'a hidden unit answers the SAME not-found as an absent one: no enumeration').toBe('content-store-unknown')
    expect(refusalOf(await store.provider.readPublishedUnit('u-draft', viewer())).reason, 'a draft is never public, viewer or not').toBe('content-store-unknown')
    const claimed: PublicViewerContext = { schemaVersion: 1, publicHost: 'public.localhost', requestId: 'req-3', authority: 'authenticated-viewer' }
    expect(refusalOf(await store.provider.readPublishedUnit('u-auth', claimed)).reason, 'a claimed viewer without its ref fails CLOSED').toBe('auth-required')
  })

  it('CS-5 · ONE BLOB PER DIGEST, AND A REPLACEMENT TAKES ITS OWN — two assets with the same bytes share one file, and an orphaned blob leaves with the record', async () => {
    const store = storeOf()
    await store.reconstruct()
    const door = store.doorFor('ac-mod')
    answered(await door.writeUnit(unit({ unitId: 'u-1', slug: 'hello' })))
    const first = answered(await door.putAsset(assetOf('u-1', 'a/one.txt', 'same bytes')))
    const second = answered(await door.putAsset(assetOf('u-1', 'a/two.txt', 'same bytes')))
    expect(second.contentDigest).toBe(first.contentDigest)
    expect(readdirSync(join(contentRoot, 'assets', 'u-1', 'blobs')), 'the bytes are stored ONCE').toEqual([first.contentDigest])

    const replaced = answered(await door.putAsset(assetOf('u-1', 'a/one.txt', 'different bytes')))
    expect(replaced.contentDigest).not.toBe(first.contentDigest)
    expect(readdirSync(join(contentRoot, 'assets', 'u-1', 'blobs')).sort(), 'the shared blob stays (a/two.txt still names it), the orphan left').toEqual([first.contentDigest, replaced.contentDigest].sort())

    const withdrawn = answered(await store.port.withdrawAsset('u-1', 'a/two.txt', { context: HOST_CONTEXT }))
    expect(withdrawn.metadata.state).toBe('withdrawn')
    expect(answered(await door.listAssets('u-1')).items.map((item) => item.assetPath), 'a withdrawn asset is not listed').toEqual(['a/one.txt'])
    expect(refusalOf(await store.port.readAsset('u-1', 'a/two.txt', HOST_CONTEXT)).reason, 'and its record answers WITHDRAWN, not a fabricated absence').toBe('content-store-withdrawn')
  })

  it('CS-6 · THE RECONSTRUCTION QUARANTINES A UNIT WHOSE HASH NO LONGER MATCHES — the directory is MOVED, the unit reads unknown, and the journal says so', async () => {
    const store = storeOf()
    await store.reconstruct()
    const door = store.doorFor('ac-mod')
    answered(await door.writeUnit(unit({ unitId: 'u-1', slug: 'hello' })))
    answered(await store.putGraph('u-1', { nodes: [{ id: 'a', text: 'one' }] }, HOST_CONTEXT))

    // EDIT THE GRAPH UNDER THE STORE'S FEET: the metadata still carries the old digest, so the record is not the one written.
    const file = join(contentRoot, 'units', 'u-1', 'unit.json')
    const parsed = JSON.parse(readFileSync(file, 'utf8')) as { metadata: unknown; graph: unknown }
    writeFileSync(file, JSON.stringify({ metadata: parsed.metadata, graph: { nodes: [{ id: 'a', text: 'tampered' }] } }), 'utf8')

    const report = await store.reconstruct()
    expect(report.quarantined, 'the tampered unit is quarantined by name').toEqual(['u-1'])
    expect(existsSync(join(contentRoot, 'units', 'u-1')), 'and its directory LEFT the live tree').toBe(false)
    expect(readdirSync(join(contentRoot, 'quarantine')).length, 'it was MOVED, never deleted').toBe(1)
    expect(refusalOf(await door.readUnit('u-1')).reason, 'so the unit reads unknown').toBe('content-store-unknown')

    // THE REPAIR IS NOT A QUARANTINE: a second pass over the healthy tree quarantines nothing.
    answered(await door.writeUnit(unit({ unitId: 'u-2', slug: 'healthy' })))
    const second = await store.reconstruct()
    expect(second.quarantined).toEqual([])
    expect(second.repaired).toEqual(['u-2'])
  })

  it('CS-7 · THE JOURNAL IS THE CANONICAL RECORD AND THE CANONICAL RING — every mutation appends one `FileAccessEvent`, and the file never passes its bound', async () => {
    const store = storeOf({ journalMaxEntries: 3 })
    await store.reconstruct()
    const door = store.doorFor('ac-mod')
    for (let index = 0; index < 3; index += 1) {
      answered(await door.writeUnit(unit({ unitId: `u-${String(index)}`, slug: `slug-${String(index)}` })))
    }
    await new Promise((resolve) => setTimeout(resolve, 80))
    const lines = readFileSync(join(contentRoot, 'journal.jsonl'), 'utf8').trim().split('\n')
    expect(lines.length, 'the ring keeps three of the four rows (the reconstruct row and three writes)').toBeLessThanOrEqual(3)
    const row = JSON.parse(lines[lines.length - 1]) as Record<string, unknown>
    for (const key of ['schemaVersion', 'eventId', 'phase', 'outcome', 'origin', 'ownerAuthorityId', 'source', 'operation', 'root', 'at']) {
      expect(row[key], `the event carries '${key}'`).toBeDefined()
    }
    expect(row['source']).toBe('content-store')
    expect(row['root']).toBe('content')
    expect(JSON.stringify(row), 'no host path is ever in a record').not.toContain(root)
  })

  it('CS-8 · THE HOST’S DOOR REACHES THE STORE THROUGH `ctx.content` — the entry writes its own unit, and a SECOND module’s door cannot see it', async () => {
    const store = storeOf()
    await store.reconstruct()
    const host: ModuleHost = {
      store: {} as never,
      appVersion: () => '0.0.0',
      sendRegistration: () => undefined,
      log: () => undefined,
      contentFor: (name) => store.doorFor(name),
    }
    const entry = `function (ctx) {
      globalThis.__contentWrite = ctx.content.writeUnit({ schemaVersion: 1, unitId: 'u-act', slug: 'act', title: 'Act', state: 'draft', revision: 1, contentHash: '', sourceTool: 'act-tool', updatedAt: 0, version: 1 })
    }`
    const module: LoadedModule = { manifest: { name: 'ac-act', version: '1.0.0', capabilities: {}, entry }, origin: 'source', text: entry }
    expect(activate(module, host).ok).toBe(true)
    const answer = await (globalThis as { __contentWrite?: Promise<unknown> }).__contentWrite
    expect((answered(answer) as { metadata: HostedUnitMetadata }).metadata.sourceModule, 'the door the entry holds IS the host’s, bound to its name').toBe('ac-act')
    expect(answered(await store.doorFor('ac-act').listUnits()).items.map((item) => item.unitId)).toEqual(['u-act'])
    expect(refusalOf(await store.doorFor('other-mod').readUnit('u-act')).reason, 'another module never learns the unit exists').toBe('content-store-unknown')
    expect(answered(await store.doorFor('other-mod').listUnits()).items).toEqual([])
  })

  it('CS-9 · THE PUBLIC PROJECTION ASKS THE SAME GATE THE PROVIDER DOES — a published unit projects, a draft and an `authenticated` unit refuse a guest, and the fragment carries no shell', async () => {
    const store = storeOf()
    await store.reconstruct()
    const door = store.doorFor('ac-mod')
    answered(await door.writeUnit(unit({ unitId: 'u-1', slug: 'hello' })))
    answered(await store.putGraph('u-1', { nodes: [{ type: 'h1', content: 'Hello' }] }, HOST_CONTEXT))
    expect(refusalOf(await store.project('u-1', guest())).reason, 'a draft is not projected').toBe('content-store-unknown')
    answered(await door.writeUnit({ ...unit({ unitId: 'u-1', slug: 'hello' }), state: 'published', version: 2 }))
    const projected = answered(await store.project('hello', guest()))
    expect(projected.html).toBe('<div class="provident-public"><h1>Hello</h1></div>')
    expect(projected.csp).toContain("default-src 'none'")
    answered(await door.writeUnit(unit({ unitId: 'u-2', slug: 'auth-one', state: 'published', visibility: 'authenticated' })))
    answered(await store.putGraph('u-2', { nodes: [{ type: 'p', content: 'members' }] }, HOST_CONTEXT))
    expect(refusalOf(await store.project('auth-one', guest())).reason, 'the gate is the provider’s, not a second rule').toBe('content-store-unknown')
    expect(answered(await store.project('auth-one', viewer())).html).toContain('members')
  })
})
