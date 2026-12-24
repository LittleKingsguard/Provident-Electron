// tests/integration/content-store/ingestion.test.ts — **THE `pushGraph` INGESTION** (FR-PROVIDENT-ELECTRON-01, Stage C-2;
// `D-637`). The provider's four revision answers and the route's arms, driven over a real store and a real credential file.
// UNMARKED and GATING (`D-40`).
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { createContentStore } from '../../../src/main/content-store/index.js'
import { createIngestionProvider } from '../../../src/main/modules/ingestion.js'
import { createIngestionRoute, INGESTION_PREFIX } from '../../../src/main/modules/ingestion-route.js'
import { createScopedCredentialStore } from '../../../src/main/auth/scoped-credentials.js'
import type { ContentStore } from '../../../src/main/content-store/index.js'
import type { ModuleIngestionProviderPort } from '../../../src/shared/astral-contracts.js'
import type { Refusal } from '../../../src/shared/refusal.js'

let root = ''
let content: ContentStore
let provider: ModuleIngestionProviderPort
let token = ''

const OPERATOR = { kind: 'operator-origin', principalRef: 'operator' } as const
const refusalOf = (answer: unknown): Refusal => {
  const held = answer as Refusal
  if (held?.status !== 'refused') throw new Error(`expected a refusal, got ${JSON.stringify(answer)}`)
  return held
}
const encoder = new TextEncoder()

const unit = (over: Record<string, unknown> = {}) => ({
  schemaVersion: 1 as const, unitId: 'u-1', slug: 'hello', title: 'Hello', state: 'published' as const,
  revision: 1, contentHash: '', sourceTool: 'astral-suite', updatedAt: 0, version: 1, ...over,
})

beforeEach(async () => {
  root = mkdtempSync(join(tmpdir(), 'provident-ingest-'))
  content = createContentStore({ root: join(root, 'content') })
  await content.reconstruct()
  provider = createIngestionProvider({ content })
  const credentials = createScopedCredentialStore({ userData: root })
  const issued = credentials.provision({ schemaVersion: 1, toolId: 'astral-suite', scopes: ['astral:push'], createdBy: 'operator' }, OPERATOR)
  if (!issued.ok) throw new Error('unreachable')
  token = issued.value.tokenSecret
  // THE UNIT THE SUITE PUBLISHES, at revision 2 (the metadata write is 1, the graph write 2).
  const door = content.doorFor('ac-mod')
  const wrote = door.writeUnit(unit() as never)
  if (('status' in (await wrote)) === true) throw new Error('unreachable')
  const graphed = await content.putGraph('u-1', { nodes: [{ type: 'p', content: 'one' }] }, { subsystem: 'test' })
  if ('status' in graphed) throw new Error('unreachable')
})

afterEach(() => {
  rmSync(root, { recursive: true, force: true })
})

describe('ingestion · `pushGraph`, its four answers and the route (`D-637`)', () => {
  it('IG-1 · THE REVISION SEMANTICS — the next revision with new bytes is `applied`, the same bytes are `noop`, a lower one is `stale` and one ahead is `conflict`', async () => {
    const applied = await provider.ingest({ schemaVersion: 1, moduleName: 'ac-mod', operation: 'pushGraph', credentialRef: { schemaVersion: 1, credentialId: 'c', toolId: 'astral-suite', scopes: ['astral:push'] }, body: { unitId: 'u-1', revision: 2, graph: { nodes: [{ type: 'p', content: 'two' }] } } as never })
    expect(applied).toMatchObject({ state: 'applied', revision: 3 })

    const noop = await provider.ingest({ schemaVersion: 1, moduleName: 'ac-mod', operation: 'pushGraph', credentialRef: { schemaVersion: 1, credentialId: 'c', toolId: 'astral-suite', scopes: ['astral:push'] }, body: { unitId: 'u-1', revision: 3, graph: { nodes: [{ type: 'p', content: 'two' }] } } as never })
    expect(noop).toMatchObject({ state: 'noop', revision: 3 })

    const stale = await provider.ingest({ schemaVersion: 1, moduleName: 'ac-mod', operation: 'pushGraph', credentialRef: { schemaVersion: 1, credentialId: 'c', toolId: 'astral-suite', scopes: ['astral:push'] }, body: { unitId: 'u-1', revision: 2, graph: { nodes: [] } } as never })
    expect(stale).toMatchObject({ state: 'stale', revision: 3 })

    const conflict = await provider.ingest({ schemaVersion: 1, moduleName: 'ac-mod', operation: 'pushGraph', credentialRef: { schemaVersion: 1, credentialId: 'c', toolId: 'astral-suite', scopes: ['astral:push'] }, body: { unitId: 'u-1', revision: 9, graph: { nodes: [] } } as never })
    expect(conflict).toMatchObject({ state: 'conflict', revision: 3 })

    const read = await content.port.readUnit('u-1', { subsystem: 'test' })
    if ('status' in read) throw new Error('unreachable')
    expect(read.metadata.revision, 'the applied write is the only one that moved the unit').toBe(3)
  })

  it('IG-2 · THE CREDENTIAL’S TOOL OWNS THE UNIT IT PUSHES — another tool’s unit is the door’s non-enumerating `content-store-unknown`', async () => {
    const answer = await provider.ingest({ schemaVersion: 1, moduleName: 'ac-mod', operation: 'pushGraph', credentialRef: { schemaVersion: 1, credentialId: 'c', toolId: 'other-tool', scopes: ['astral:push'] }, body: { unitId: 'u-1', revision: 2, graph: { nodes: [] } } as never })
    expect(refusalOf(answer).reason).toBe('content-store-unknown')
    const unscoped = await provider.ingest({ schemaVersion: 1, moduleName: 'ac-mod', operation: 'pushGraph', credentialRef: { schemaVersion: 1, credentialId: 'c', toolId: 'astral-suite', scopes: [] }, body: { unitId: 'u-1', revision: 2, graph: { nodes: [] } } as never })
    expect(refusalOf(unscoped).reason).toBe('scope-insufficient')
    const wrongOp = await provider.ingest({ schemaVersion: 1, moduleName: 'ac-mod', operation: 'pushOther' as never, credentialRef: { schemaVersion: 1, credentialId: 'c', toolId: 'astral-suite', scopes: ['astral:push'] }, body: {} as never })
    expect(refusalOf(wrongOp).reason).toBe('channel-method-unknown')
  })

  it('IG-3 · THE ROUTE’S ARMS — not our path is `null`, a wrong method is 405, an unknown operation 404, an oversize body 413, a non-JSON body 400, and no credential 401', async () => {
    const credentials = createScopedCredentialStore({ userData: root })
    const route = createIngestionRoute({ credentials, provider })
    expect(await route({ method: 'POST', pathname: '/mcp', bytes: encoder.encode('{}'), requestId: 'r' }), 'another path is not this route').toBeNull()

    const path = `${INGESTION_PREFIX}ac-mod/pushGraph`
    expect((await route({ method: 'GET', pathname: path, bytes: encoder.encode('{}'), requestId: 'r' }))?.status).toBe(405)
    expect((await route({ method: 'POST', pathname: `${INGESTION_PREFIX}ac-mod/other`, bytes: encoder.encode('{}'), requestId: 'r' }))?.status).toBe(404)
    expect((await route({ method: 'POST', pathname: path, bytes: new Uint8Array(1024 * 1024 + 1), requestId: 'r' }))?.status).toBe(413)
    expect((await route({ method: 'POST', pathname: path, bytes: encoder.encode('not json'), requestId: 'r' }))?.status).toBe(400)
    expect((await route({ method: 'POST', pathname: path, bytes: encoder.encode('{}'), requestId: 'r' }))?.status, 'no header is no authority').toBe(401)
    expect((await route({ method: 'POST', pathname: path, authorizationHeader: `Bearer ${'A'.repeat(43)}`, bytes: encoder.encode('{}'), requestId: 'r' }))?.status, 'an unknown token is 401, not a 403 oracle').toBe(401)
  })

  it('IG-4 · THE ROUTE DISPATCHES THE VERIFIED CALLER — a good credential and a good body answer 200 with the provider’s state, and another tool’s name is 403', async () => {
    const credentials = createScopedCredentialStore({ userData: root })
    const route = createIngestionRoute({ credentials, provider })
    const path = `${INGESTION_PREFIX}ac-mod/pushGraph`
    const body = encoder.encode(JSON.stringify({ unitId: 'u-1', revision: 2, graph: { nodes: [{ type: 'p', content: 'via route' }] } }))
    const ok = await route({ method: 'POST', pathname: path, authorizationHeader: `Bearer ${token}`, bytes: body, requestId: 'r-1' })
    expect(ok?.status).toBe(200)
    expect(ok?.body).toMatchObject({ state: 'applied', revision: 3 })

    const spoof = encoder.encode(JSON.stringify({ toolId: 'someone-else', unitId: 'u-1', revision: 3, graph: { nodes: [] } }))
    expect((await route({ method: 'POST', pathname: path, authorizationHeader: `Bearer ${token}`, bytes: spoof, requestId: 'r-2' }))?.status, 'a credential cannot push in another tool’s name').toBe(403)
  })
})
