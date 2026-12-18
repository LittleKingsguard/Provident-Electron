// tests/integration/central-data/realm-host.test.ts — **STAGE 0's WIDENED `data.*` AND THE REALM STORE** (`D-355`,
// `D-354` §2a; `D-357`). AUTHORED AFTER the `D-30` sweep, so this file carries NO `strata:marked` marker and GATES
// (`D-40`, `AGENTS.md`).
//
// WHAT IS DRIVEN: the REAL `createDataRouter` over a REAL profile surface (the Node seam, a temp profile) and a REAL
// realm store (`initSync` + `createRealmStore`, the package surface) behind the REAL renderer answerer. The rows prove
// the five claims Stage 0 owns — the `host` argument routes to the two stores, a realm write/delete answers `read-only`
// without crossing, a missing renderer store answers `no-store-host`, the pair times out as a value, and the realm
// image round-trips through the profile's reserved record — plus the MCP registration's own `host` member (the SDK
// parses against the declared schema, so a member missing there would be stripped before the door).
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { initSync } from '@auspicion/provident-storeroom-js-wasm'
import { afterAll, describe, expect, it } from 'vitest'

import {
  createDataRouter,
  createDataSurface,
  createRealmDataPort,
  readRealmImage,
  saveRealmImage,
  REALM_IMAGE_ADDRESS,
  type DataRealmPort,
  type RealmDataPortTransport,
} from '../../../src/main/data'
import { ProvidentMcpServer, type McpBackend } from '../../../src/main/mcp-server.js'
import { SecurityGate } from '../../../src/main/security.js'
import { createProfileStore } from '../../../src/main/storeroom.js'
import { tabsDeclaredRoots } from '../../../src/main/tabs-record'
import { viewDeclaredRoots } from '../../../src/main/view-record'
import { createDataSurface as createCoreDataSurface } from '../../../src/main/data/surface.js'
import { createRealmDataAnswerer } from '../../../src/renderer/realm-data.js'
import { createRealmViewPlan } from '../../../src/renderer/realm-view.js'
import type { RealmDataAnswer, RealmDataReply, RealmDataRequest } from '../../../src/shared/data-channels.js'
import { DECLARED_PANE_IDS, DECLARED_ZONE_IDS } from '../../../src/shared/view-shape.js'
import type { StoreSurface } from '../../../src/shared/module-contract.js'
import { createRealmStore } from '../../../src/shared/store-realm.js'

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..')
const wasm = join(repoRoot, 'node_modules', '@auspicion', 'provident-storeroom-js-wasm', 'storeroom_js_binding_bg.wasm')
const bindings = initSync({ module: readFileSync(wasm) })
const scratch: string[] = []

afterAll(() => {
  for (const dir of scratch) rmSync(dir, { recursive: true, force: true })
})

const roots = [...tabsDeclaredRoots(), ...viewDeclaredRoots()]

function profileStore(): { dir: string; store: ReturnType<typeof createProfileStore> } {
  const dir = mkdtempSync(join(tmpdir(), 'central-data-realm-host-'))
  scratch.push(dir)
  const store = createProfileStore({ filePath: join(dir, 'provident-profile.json') })
  return { dir, store }
}

function profileSurface(store: ReturnType<typeof createProfileStore>, dir: string) {
  return createDataSurface({ profileDir: dir, store, declaredRoots: roots })
}

/** The realm store's one row: a `file`-tier pane, the shape a moved family will carry. */
function realmWithPane(): StoreSurface {
  // A `file`-tier write is the saveCall arm's (`C-16`): without a saver the root stays `mem` and a `file` child is
  // refused `ParentAnchorMonotonicityViolation`, which is the store's own rule and not this battery's.
  const store = createRealmStore(bindings, { journalLength: 4096, saveCall: () => ({ success: true, message: [] }) })
  store.write(['panes'], 'file', { 'pane-a': { id: 'pane-a', zone: 'left', width: 240 } })
  return store
}

/** A realm store carrying the zone family at its `mem` tier — Stage 1's writable root. */
function realmWithZones(): StoreSurface {
  const store = createRealmStore(bindings, { journalLength: 4096, saveCall: () => ({ success: true, message: [] }) })
  store.write(['zones'], 'mem', { top: { size: 120 } })
  return store
}

/** A port that answers from the real renderer answerer — the pair's far end, without an Electron hop. */
function answererPort(store: StoreSurface, agentRoots: readonly string[] = []): DataRealmPort {
  const answer = createRealmDataAnswerer(store, () => agentRoots)
  return {
    request: async (verb, args, declaredRoots): Promise<RealmDataAnswer> =>
      answer({ id: 1, verb, args, declaredRoots }).answer,
  }
}

const refusal = (answer: unknown): { reason?: string; message?: string } =>
  answer !== null && typeof answer === 'object' ? (answer as { reason?: string; message?: string }) : {}

describe('central-data · Stage 0 — the widened data surface reaches the renderer store (`D-355`)', () => {
  it('H-1 — the same five tools answer TWO stores: the default arm reads the profile, `host:"realm"` reads the realm', async () => {
    const profile = profileStore()
    profile.store.write(['alpha'], 'file', 'profile-row')
    const route = createDataRouter({
      profile: profileSurface(profile.store, profile.dir),
      realm: answererPort(realmWithPane()),
      realmRoots: roots,
    })
    const fromProfile = (await route.read({ path: ['alpha'] })) as { status: string; value?: unknown }
    expect(fromProfile.status, 'the omitted host is the profile').toBe('read')
    expect(fromProfile.value, 'and the row is the profile store\'s').toEqual({ _tier: 'file', value: 'profile-row' })

    const fromRealm = (await route.read({ path: ['panes', 'pane-a'], host: 'realm' })) as { status: string; value?: unknown }
    expect(fromRealm.status, 'the realm arm answers the renderer store\'s row').toBe('read')
    expect(fromRealm.value, 'the pane the realm store holds — every member a node, as the tiered read answers').toMatchObject({
      _tier: 'file',
      id: { _tier: 'file', value: 'pane-a' },
      zone: { _tier: 'file', value: 'left' },
      width: { _tier: 'file', value: 240 },
    })
  })

  it('H-2 — from Stage 1 a realm WRITE and DELETE CROSS the pair; the realm surface\'s whitelist is the refusal', async () => {
    const profile = profileStore()
    const asked: string[] = []
    const route = createDataRouter({
      profile: profileSurface(profile.store, profile.dir),
      realm: {
        request: async (verb): Promise<RealmDataAnswer> => {
          asked.push(verb)
          return verb === 'delete'
            ? { status: 'committed', path: ['panes', 'pane-a'], removed: true, tiers: ['file'], cursor: 1, repaired: false, log: [] }
            : { status: 'committed', path: ['panes', 'pane-a'], cursor: 1, repaired: false, log: [] }
        },
      },
    })
    const written = (await route.write({ path: ['panes', 'pane-a'], value: 1, host: 'realm' })) as { status: string }
    expect(written.status, 'the mutating verb reaches the port now').toBe('committed')
    const deleted = (await route.delete({ path: ['panes', 'pane-a'], host: 'realm' })) as { status: string }
    expect(deleted.status, 'and so does the delete').toBe('committed')
    expect(asked, 'both crossed; the whitelist is the far end\'s, not the router\'s').toEqual(['write', 'delete'])
  })

  it('H-2b — the realm surface owns `zones`/`theme`/`drag`: a zone write commits and a pane write answers `read-only`', () => {
    const surface = createCoreDataSurface({
      store: realmWithZones(),
      declaredRoots: roots,
      writableRoots: ['zones', 'theme', 'drag'],
    })
    expect(surface.write({ path: ['zones', 'top', 'size'], tier: 'mem', value: 140 })).toMatchObject({ status: 'committed' })
    expect(surface.write({ path: ['panes', 'pane-a'], tier: 'file', value: 1 })).toMatchObject({ status: 'refused', reason: 'read-only' })
    expect(surface.delete({ path: ['panes', 'pane-a'], tier: 'file' })).toMatchObject({ status: 'refused', reason: 'read-only' })
  })

  it('H-3 — with no renderer store the realm arm answers `no-store-host`, and an unknown host is malformed', async () => {
    const profile = profileStore()
    const route = createDataRouter({ profile: profileSurface(profile.store, profile.dir) })
    const absent = (await route.read({ path: ['panes'], host: 'realm' })) as { status: string; reason?: string }
    expect({ status: absent.status, reason: absent.reason }).toEqual({ status: 'refused', reason: 'no-store-host' })

    const wrong = (await route.read({ path: ['alpha'], host: 'elsewhere' })) as { status: string; reason?: string; message?: string }
    expect({ status: wrong.status, reason: wrong.reason }).toEqual({ status: 'refused', reason: 'malformed-arguments' })
    expect(wrong.message, 'the sentence names the member').toContain("'host'")
  })

  it('H-4 — the pair times out as a VALUE and has no host as a VALUE: both are the module\'s words, never a hang', async () => {
    const silent: RealmDataPortTransport = { canSend: () => true, send: () => {}, onReply: () => {} }
    const timed = createRealmDataPort(silent, 5)
    expect(await timed.request('read', { path: ['x'] }, [])).toMatchObject({ status: 'refused', reason: 'realm-timeout', retryable: true })

    const absent: RealmDataPortTransport = { canSend: () => false, send: () => {}, onReply: () => {} }
    const noHost = createRealmDataPort(absent, 5)
    expect(await noHost.request('read', { path: ['x'] }, [])).toMatchObject({ status: 'refused', reason: 'no-store-host' })
    expect((await noHost.request('read', { path: ['x'] }, []) as { retryable?: unknown }).retryable, 'a missing host is not a transient').toBeUndefined()
  })

  it('H-5 — the reply is correlated by id, and only the matching request settles', async () => {
    let reply: ((answer: RealmDataReply) => void) | null = null
    let sent: RealmDataRequest | null = null
    const transport: RealmDataPortTransport = {
      canSend: () => true,
      send: (request) => {
        sent = request
        // A reply for another id is ignored; the request's own id settles it, synchronously and deterministically.
        reply!({ id: request.id + 1, answer: { status: 'absent', path: [] } })
        reply!({ id: request.id, answer: { status: 'read', prefix: null, paths: [], count: 0 } })
      },
      onReply: (handler) => {
        reply = handler
      },
    }
    const answer = await createRealmDataPort(transport, 1000).request('list', {}, [])
    expect(sent, 'the request crossed').not.toBeNull()
    expect(answer).toMatchObject({ status: 'read', count: 0 })
  })

  it('H-6 — the realm surface is STORE-ONLY and read-only: no profileDir, reads answer, a write answers `read-only`', () => {
    const realm = realmWithPane()
    const surface = createCoreDataSurface({ store: realm, declaredRoots: [], readOnly: true })
    const read = surface.read({ path: ['panes', 'pane-a'] }) as { status: string; value?: unknown }
    expect(read.status, 'the store-only mode answers without a file reading').toBe('read')
    expect(read.value).toMatchObject({ _tier: 'file', id: { _tier: 'file', value: 'pane-a' } })
    expect(surface.list({}), 'the walk answers the three members beneath the pane').toMatchObject({ status: 'read', count: 3 })
    expect(surface.journal({})).toMatchObject({ status: 'read', count: 0 })
    expect(surface.write({ path: ['panes', 'pane-a'], tier: 'file', value: 1 })).toMatchObject({
      status: 'refused',
      reason: 'read-only',
    })
    expect(surface.delete({ path: ['panes', 'pane-a'], tier: 'file' })).toMatchObject({
      status: 'refused',
      reason: 'read-only',
    })
  })

  it('H-7 — the realm image round-trips through the profile\'s reserved record, with no second writer', () => {
    const profile = profileStore()
    let image: string | null = null
    const realm = createRealmStore(bindings, {
      journalLength: 4096,
      saveCall: (text) => {
        image = text
        return { success: true, message: [] }
      },
    })
    realm.write(['panes'], 'file', { 'pane-a': { id: 'pane-a', width: 240 } })
    expect(image, 'the file-tier write handed the whole image out').not.toBeNull()
    expect(readRealmImage(profile.store), 'the fresh profile holds no image').toBeNull()
    expect(saveRealmImage(profile.store, image), 'the image lands at the reserved record').toEqual({ success: true, message: [] })
    expect(readRealmImage(profile.store), 'and reads back byte for byte').toBe(image)
    expect(REALM_IMAGE_ADDRESS, 'the reserved address is spelled once').toEqual(['realm'])

    const second = createRealmStore(bindings, { journalLength: 4096, initialImage: readRealmImage(profile.store) as string })
    expect(second.read(['panes', 'pane-a']), 'the seeded store holds the row').toEqual({ id: 'pane-a', width: 240 })
    expect(saveRealmImage(profile.store, ''), 'an empty image is refused before the record').toMatchObject({ success: false })
  })

  it('H-10 — D-469: a family root is agent-writable only when its authority says `module+agent`, and an omitted host follows the root', async () => {
    const profile = profileStore()
    const store = createRealmStore(bindings, { journalLength: 4096, saveCall: () => ({ success: true, message: [] }) })
    store.write(['notes'], 'mem', { hello: 'module' })
    store.write(['private'], 'mem', { secret: 1 })
    const route = createDataRouter({
      profile: profileSurface(profile.store, profile.dir),
      // **ONLY `notes` ADMITS THE AGENT**; `private` is a realm root the agent may READ and not write.
      realm: answererPort(store, ['notes']),
      realmRoots: [...roots, { address: ['notes'], tier: 'mem' }, { address: ['private'], tier: 'mem' }],
    })
    // **AN OMITTED HOST FOLLOWS THE ROOT**: `notes` is a realm-declared root, so this write never reaches the profile.
    const written = (await route.write({ path: ['notes'], value: { hello: 'agent' }, tier: 'mem' })) as { status: string }
    expect(written.status, 'the agent write crosses to the realm and commits').toBe('committed')
    const read = (await route.read({ path: ['notes', 'hello'] })) as { status: string; value?: unknown }
    expect(read.status, 'the tiered read answers').toBe('read')
    expect(read.value, 'and the realm holds the agent\'s value').toMatchObject({ _tier: 'mem', value: 'agent' })
    // **THE AUTHORITY IS THE DECLARATION'S**: the same omitted-host route at a module-only root is READ-ONLY.
    const denied = (await route.write({ path: ['private'], value: { secret: 2 }, tier: 'mem' })) as { status: string; reason?: string }
    expect([denied.status, denied.reason], 'a module-only family refuses the agent by name').toEqual(['refused', 'read-only'])
  })

  it('H-9 — the realm construction owns `zones`/`theme`/`drag`: the creation repairs mint them and the five routes write them', () => {
    const plan = createRealmViewPlan({ paneIds: () => DECLARED_PANE_IDS, zoneIds: () => DECLARED_ZONE_IDS })
    const store = createRealmStore(bindings, {
      journalLength: 4096,
      saveCall: () => ({ success: true, message: [] }),
      constraints: plan.constraints as never,
      listeners: plan.delivery.entries as never,
    })
    const view = plan.attach(store)
    const born = view.surface.read()
    expect(born.source.panes, 'panes-must-stand minted the foundation panes in the realm').toBe('record')
    expect(born.panes.map((pane) => pane.id).sort(), 'every declared pane stands').toEqual([...DECLARED_PANE_IDS].sort())
    expect(born.source.zones, 'zones-must-stand minted the family in the realm').toBe('record')
    expect(born.zones.map((zone) => zone.id).sort(), 'every declared zone stands').toEqual([...DECLARED_ZONE_IDS].sort())
    expect(born.source.theme, 'theme-must-stand minted the appearance record').toBe('record')
    expect(born.theme.declaration.name, 'the placeholder names no attribute').toBeNull()

    expect(view.surface.commitZones('top', { size: 140 }), 'a size write lands in the realm').toMatchObject({ status: 'committed' })
    expect(view.surface.read().zones.find((zone) => zone.id === 'top')?.size).toBe(140)
    expect(view.surface.commitTheme('dark', 'theme'), 'a theme write lands in the realm').toMatchObject({ status: 'committed' })
    expect(view.surface.read().theme).toMatchObject({ token: 'dark', attribute: 'theme', declaration: { name: 'theme', value: 'dark', removal: false } })
    expect(view.surface.commitDrag('pane-a', { width: 260 }), 'a drag transient lands at temp').toMatchObject({ status: 'committed' })
    expect(view.surface.clearDrag(), 'and the gesture ends by deleting it').toMatchObject({ status: 'committed' })
  })

  it('H-9b — THE DECLARED ZONE REACHES THE MINTED RECORD: `paneZoneOf` feeds `panes-must-stand`, and an absent answer keeps the placeholder\'s constant (`D-393`, D2b-1)', () => {
    // **`D-390`'S GAP, CLOSED**: a pane's `zone` is stated by its DECLARATION and by nothing else, and before this feed the
    // mint wrote `MENUS_PANE_ZONE_ID` ('top') for every non-stage pane — so a module's pane in its own zone would have been
    // minted into the WRONG one. The plan answers the feed from the same instant its ids come from.
    const plan = createRealmViewPlan({
      paneIds: () => ['pane-a', 'pane-card', 'pane-default'],
      // **A DECLARED ZONE, AND THE FOUR ARE THE ONLY ONES THE FAMILY CAN MINT TODAY**: a MODULE zone needs a SIZE in
      // `['zones']` (`zones-must-stand` refuses a memberless one, measured — `D-393`'s §4d), so this row uses `left`, which
      // is distinguishable from the placeholder's `top` and proves the feed without that second piece.
      zoneIds: () => DECLARED_ZONE_IDS,
      paneZoneOf: (paneId: string) => (paneId === 'pane-card' ? 'left' : undefined),
    })
    const store = createRealmStore(bindings, {
      journalLength: 4096,
      saveCall: () => ({ success: true, message: [] }),
      constraints: plan.constraints as never,
      listeners: plan.delivery.entries as never,
    })
    const view = plan.attach(store)
    const born = view.surface.read()
    expect(born.source.panes).toBe('record')
    const byId = new Map(born.panes.map((pane) => [pane.id, pane]))
    expect(byId.get('pane-card')?.zone, 'the FEED\'s zone is the minted record\'s — and not the placeholder\'s constant').toBe('left')
    expect(byId.get('pane-default')?.zone, 'and an id the feed does not answer keeps the placeholder\'s constant (the pre-feed reading)').toBe('top')
    expect(byId.get('pane-a')?.zone, 'while the stage pane stays the stage — absence is its zone (`C-9`)').toBeUndefined()
    expect(byId.get('pane-a')?.bounds, 'and it keeps its own clamp').toEqual({ min: 0, max: 200 })
  })

  it('H-9c — A MODULE-DECLARED ZONE IS MINTED FROM ITS DECLARATION, and its pane stands in it (`D-395`)', () => {
    // **THE TYPED ZONE DECLARATION'S END-TO-END READING**: `zones-must-stand` refuses a memberless zone, so a module zone's
    // `size` is what lets it be minted at all — and the pane that names it is admitted because the zone id is declared.
    const plan = createRealmViewPlan({
      paneIds: () => ['pane-card'],
      zoneIds: () => [...DECLARED_ZONE_IDS, 'gutter-zone'],
      paneZoneOf: (paneId: string) => (paneId === 'pane-card' ? 'gutter-zone' : undefined),
      zoneSizeOf: (zoneId: string) => (zoneId === 'gutter-zone' ? 220 : undefined),
    })
    const store = createRealmStore(bindings, {
      journalLength: 4096,
      saveCall: () => ({ success: true, message: [] }),
      constraints: plan.constraints as never,
      listeners: plan.delivery.entries as never,
    })
    const view = plan.attach(store)
    const born = view.surface.read()
    expect(born.source.zones, 'the zone family is minted — no `ConstraintPassRefused` for a declared module zone').toBe('record')
    const zones = new Map(born.zones.map((zone) => [zone.id, zone]))
    expect(zones.get('gutter-zone')?.size, 'the module zone carries ITS declared figure').toBe(220)
    expect(zones.get('top')?.size, 'and a foundation zone keeps its table figure').toBe(140)
    expect(born.panes.find((pane) => pane.id === 'pane-card')?.zone, 'and the pane stands in the zone its declaration names').toBe('gutter-zone')
  })

  it('H-8 — the MCP schema carries `host` to the door: the real server lists the tool and the realm arm answers through it', async () => {
    const profile = profileStore()
    const route = createDataRouter({
      profile: profileSurface(profile.store, profile.dir),
      realm: answererPort(realmWithPane()),
      realmRoots: roots,
    })
    const backend: McpBackend = { invoke: async () => ({}) }
    const server = new ProvidentMcpServer({ backend, gate: new SecurityGate({ token: null, enabled: ['read', 'dispatch', 'data'] }), transport: 'stdio', dataSurface: route })
    const mcp = server.ensureServerRegistered()
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair()
    await mcp.connect(serverTransport)
    const client = new Client({ name: 'realm-host-battery', version: '0.0.0' })
    await client.connect(clientTransport)
    try {
      const names = (await client.listTools()).tools.map((tool) => tool.name)
      expect(names, 'the five data names are registered').toContain('provident.data.read')
      const result = (await client.callTool({ name: 'provident.data.read', arguments: { path: ['panes', 'pane-a'], host: 'realm' } })) as unknown
      const text = (result as { content?: Array<{ text?: string }> }).content?.[0]?.text ?? ''
      expect(JSON.parse(text), 'the host member survives the schema and reaches the router').toMatchObject({ status: 'read', kind: 'branch' })
    } finally {
      await client.close()
    }
  })
})
