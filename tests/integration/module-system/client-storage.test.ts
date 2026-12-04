// tests/integration/module-system/client-storage.test.ts — **THE CLIENT HALF'S STORAGE DOOR** (`C-18`, `D-426`): a module's
// client half reaches its own DECLARED roots through the broker, and the main side executes the request against the SAME
// per-activation table the module's main half holds. UNMARKED and GATING (`D-40`).
//
// WHAT IS DRIVEN: the REAL `storageTable` over a REAL temporary directory, the REAL `createModuleChannel` and
// `createModuleChannelClient` over a connected transport pair, and the REAL wire. No live boot, no Electron, no network.
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterAll, describe, expect, it } from 'vitest'

import { createModuleChannel } from '../../../src/main/module-channel/index.js'
import { storageTable } from '../../../src/main/modules/storage.js'
import { createModuleChannelClient } from '../../../src/renderer/module-channel-client.js'
import { createProfileStore } from '../../../src/main/storeroom.js'
import type { Refusal, StoreSurface } from '../../../src/shared/module-contract.js'
import type { ChannelTransport } from '../../../src/shared/module-channels.js'
import { BROKER_EVENTS, type BrokerEvent } from '../../../src/shared/module-broker.js'

const scratch: string[] = []
afterAll(() => { for (const dir of scratch.splice(0)) { try { rmSync(dir, { recursive: true, force: true }) } catch { /* best effort */ } } })

const scratchDir = (prefix: string): string => {
  const dir = mkdtempSync(join(tmpdir(), prefix))
  scratch.push(dir)
  return dir
}
const storeOf = (): StoreSurface =>
  createProfileStore({ filePath: join(scratchDir('client-storage-store-'), 'profile.json') }) as unknown as StoreSurface
const tableOf = (module = 'st-mod', names = ['data']) =>
  storageTable({ storage: names.map((name) => ({ name })) } as never, { root: scratchDir('client-storage-'), module })

interface Wire {
  readonly main: ChannelTransport
  readonly realm: ChannelTransport
}
function wire(): Wire {
  let realmHandler: ((event: BrokerEvent) => void) | null = null
  let mainHandler: ((event: BrokerEvent) => void) | null = null
  const main: ChannelTransport = {
    send: (event) => { realmHandler?.(event) },
    onEvent: (handler) => { mainHandler = handler; return () => { mainHandler = null } },
  }
  const realm: ChannelTransport = {
    send: (event) => { mainHandler?.(event) },
    onEvent: (handler) => { realmHandler = handler; return () => { realmHandler = null } },
  }
  return { main, realm }
}

/** One channel/client pair, with the module's live table handed to the main side. */
function pair(storageFor: (module: string) => ReturnType<typeof tableOf> | undefined) {
  const wirePair = wire()
  const channel = createModuleChannel({ store: storeOf(), transport: wirePair.main, storageFor })
  const client = createModuleChannelClient({
    transport: wirePair.realm,
    evaluate: () => undefined,
    fire: () => undefined,
  })
  client.start()
  return { channel, client }
}

const refusalOf = (answer: unknown): Refusal => {
  const held = answer as Refusal
  if (held.status !== 'refused') throw new Error(`expected a refusal, got ${JSON.stringify(answer)}`)
  return held
}

describe('module-system · the client storage door (`C-18`, `D-426`)', () => {
  it('CS-1 · A DECLARED ROOT ROUND-TRIPS FROM THE CLIENT HALF — the four verbs ride one wire and land in the host\'s own directory', async () => {
    const table = tableOf()
    const { client } = pair((module) => (module === 'st-mod' ? table : undefined))
    const door = client.storageFor('st-mod')('data')
    expect(await door.write('notes/today.txt', 'hello'), 'a write answers the bytes the host landed').toEqual({ status: 'answered', bytes: 5 })
    expect(await door.read('notes/today.txt'), 'and the read is the same file the main half would read').toEqual({ status: 'answered', text: 'hello' })
    expect(await door.list('notes'), 'the listing is the table\'s own').toEqual({ status: 'answered', names: ['today.txt'] })
    expect(await door.remove('notes/today.txt'), 'and the removal is its own answer').toEqual({ status: 'answered', removed: true })
    expect(await door.read('notes/today.txt'), 'the file is gone, and absence is an answer').toEqual({ status: 'answered', text: null })
  })

  it('CS-2 · THE REQUEST NAMES ITS ROOT, AND AN UNDECLARED NAME IS `storage-unknown` BEFORE ANY PATH OR FS CALL', async () => {
    const table = tableOf()
    const { client } = pair((module) => (module === 'st-mod' ? table : undefined))
    const undeclared = client.storageFor('st-mod')('secrets')
    expect(refusalOf(await undeclared.read('x.txt'))).toMatchObject({ status: 'refused', reason: 'storage-unknown' })
    // **A MODULE WITH NO LIVE TABLE ANSWERS `storage-unavailable`**, never an inert handle: the route resolves the table by the
    // caller's own name, and a name the executor does not hold has none.
    const absent = client.storageFor('st-mod')('data')
    const { client: other } = pair(() => undefined)
    expect(refusalOf(await other.storageFor('st-mod')('data').read('x.txt'))).toMatchObject({ status: 'refused', reason: 'storage-unavailable' })
    // The table still stands for the first pair, so the absence was the fixture's and not the door's.
    expect(await absent.read('x.txt'), 'the declared root still answers an absence of file').toEqual({ status: 'answered', text: null })
  })

  it('CS-3 · EVERY USE HAS AN INVERSE — a closed table answers `storage-withdrawn` through the wire, and the files stay', async () => {
    // **A KNOWN ROOT**, so the row can read the file the host placed after the door closed.
    const root = scratchDir('client-storage-')
    const table = storageTable({ storage: [{ name: 'data' }] } as never, { root, module: 'st-mod' })
    const { client } = pair((module) => (module === 'st-mod' ? table : undefined))
    const door = client.storageFor('st-mod')('data')
    expect(await door.write('kept.txt', 'durable')).toEqual({ status: 'answered', bytes: 7 })
    table.close()
    expect(refusalOf(await door.read('kept.txt')), 'the handle a client still holds answers the withdrawal by name').toMatchObject({
      status: 'refused', reason: 'storage-withdrawn',
    })
    expect(readFileSync(join(root, 'modules', 'st-mod', 'data', 'kept.txt'), 'utf8'),
      'THE INVERSE ENDS THE ACCESS AND NEVER THE DATA: durability is the capability').toBe('durable')
  })

  it('CS-4 · THE MAIN SIDE CHECKS THE REQUEST\'S SHAPE — a bad verb is `storage-malformed`, answered as a value', () => {
    const out: BrokerEvent[] = []
    let incoming: ((event: BrokerEvent) => void) | null = null as ((event: BrokerEvent) => void) | null
    const transport: ChannelTransport = {
      send: (event) => { out.push(event) },
      onEvent: (handler) => { incoming = handler; return () => { incoming = null } },
    }
    const table = tableOf()
    createModuleChannel({ store: storeOf(), transport, storageFor: (module) => (module === 'st-mod' ? table : undefined) })
    const reply = 'raw-storage:reply'
    incoming?.({ name: BROKER_EVENTS.storage, span: 'raw-storage', from: 'realm', replyTo: reply, data: { module: 'st-mod', root: 'data', verb: 'chmod', args: ['x'] } })
    const answer = out.find((event) => event.name === reply)?.data as { readonly answer?: Refusal } | undefined
    expect(refusalOf(answer?.answer), 'an unknown verb never reaches a handle').toMatchObject({ status: 'refused', reason: 'storage-malformed' })
    // **AND A MISSING CALLER IS THE SAME REFUSAL**, because the route resolves the table BY NAME and never guesses one.
    incoming?.({ name: BROKER_EVENTS.storage, span: 'raw-storage-2', from: 'realm', replyTo: 'raw-storage-2:reply', data: { root: 'data', verb: 'read', args: ['x'] } })
    const second = out.find((event) => event.name === 'raw-storage-2:reply')?.data as { readonly answer?: Refusal } | undefined
    expect(refusalOf(second?.answer)).toMatchObject({ status: 'refused', reason: 'storage-unavailable' })
  })
})
