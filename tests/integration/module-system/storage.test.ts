// tests/integration/module-system/storage.test.ts — **THE DECLARED STORAGE DOOR** (`C-18`, `D-403`): a module's manifest
// names the durable roots it may write, and the host — not the module — places the directory, jails every path to it, bounds
// the body and closes the handles when the module is deactivated. UNMARKED and GATING (`D-40`).
//
// WHAT IS DRIVEN: the REAL `storageTable`, the REAL `admitStorage`, and one REAL `activate`/`withdraw` over a stub host,
// against a REAL temporary directory (`node:fs`, `os.tmpdir`). No live boot, no Electron, no network.
//
// THE DESIGN INTENT, IN THE DOWNSTREAM'S WORDS (`D-2`, the review's BLOCKER): *"A module cannot persist a file."* These
// rows are that sentence's mechanics: the declaration is the allow-list, the host owns the path, and every use has an
// inverse.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { activate, withdraw } from '../../../src/main/modules/activation.js'
import { admitStorage } from '../../../src/main/modules/admission.js'
import { storageTable, STORAGE_FILE_LIMIT, jail } from '../../../src/main/modules/storage.js'
import { unavailableStorageTable } from '../../../src/shared/storage-door.js'
import type { LoadedModule } from '../../../src/main/modules/loader.js'
import type { ModuleHost, Refusal } from '../../../src/shared/module-contract.js'

let root = ''
let outside = ''

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'provident-storage-'))
  outside = mkdtempSync(join(tmpdir(), 'provident-outside-'))
})

afterEach(() => {
  rmSync(root, { recursive: true, force: true })
  rmSync(outside, { recursive: true, force: true })
  delete (globalThis as { __storageDoor?: unknown }).__storageDoor
})

const capabilitiesOf = (storage: unknown): LoadedModule['manifest']['capabilities'] => ({ storage } as never)
const tableOf = (storage: unknown, module = 'st-mod') => storageTable(capabilitiesOf(storage), { root, module })
const one = (name = 'data') => [{ name }]
const refusalOf = (answer: unknown): Refusal => {
  const held = answer as Refusal
  if (held.status !== 'refused') throw new Error(`expected a refusal, got ${JSON.stringify(answer)}`)
  return held
}

describe('module-system · the declared storage door (`C-18`, `D-403`)', () => {
  it('ST-1 · A DECLARED ROOT ROUND-TRIPS THROUGH THE HOST — write, read, list and remove, and the file lands under `modules/<module>/<name>`', async () => {
    const table = tableOf(one())
    expect(table.names, 'the table resolves the manifest and nothing else').toEqual(['data'])
    const door = table.handle('data')
    const written = await door.write('notes/today.txt', 'hello')
    expect(written, 'a write answers the bytes it landed').toEqual({ status: 'answered', bytes: 5 })
    expect(readFileSync(join(root, 'modules', 'st-mod', 'data', 'notes', 'today.txt'), 'utf8'), 'the host placed the directory it declared: the module named a NAME, never a path').toBe('hello')
    expect(await door.read('notes/today.txt'), 'and the read is the same file').toEqual({ status: 'answered', text: 'hello' })
    expect(await door.read('notes/absent.txt'), 'AN ABSENT FILE IS AN ANSWER, not an error').toEqual({ status: 'answered', text: null })
    expect(await door.list('notes'), 'the listing names the entries the host wrote').toEqual({ status: 'answered', names: ['today.txt'] })
    expect(await door.list(), 'and the root lists its own first level').toEqual({ status: 'answered', names: ['notes'] })
    expect(await door.remove('notes/today.txt'), 'a removal that found its target says so').toEqual({ status: 'answered', removed: true })
    expect(await door.remove('notes/today.txt'), 'and one that did not is an ANSWER of false, not a refusal').toEqual({ status: 'answered', removed: false })
  })

  it('ST-2 · THE DECLARATION IS THE ALLOW-LIST — an undeclared name is `storage-unknown`, and a host with no root is `storage-unavailable`', async () => {
    const table = tableOf(one())
    const stranger = table.handle('other')
    for (const answer of [
      await stranger.read('x'),
      await stranger.write('x', 'x'),
      await stranger.list(),
      await stranger.remove('x'),
    ]) {
      expect(refusalOf(answer).reason, 'a name the manifest does not carry refuses at the call, on every verb').toBe('storage-unknown')
    }
    // **THE HOST'S ABSENCE IS A VALUE** (`D-129`): a realm with no storage host still resolves the NAME — the grammar is the
    // manifest's — and refuses every verb, so no member is present-but-inert.
    const homeless = unavailableStorageTable(capabilitiesOf(one()))
    expect(homeless.names, 'the name still resolves').toEqual(['data'])
    expect(refusalOf(await homeless.handle('data').write('x', 'x')).reason, 'and the verb names the host, not the module').toBe('storage-unavailable')
  })

  it('ST-3 · THE JAIL IS THE HOST’S — every spelling that could leave the root is `storage-path-refused` before any fs call', async () => {
    const door = tableOf(one()).handle('data')
    const escapes = [
      '../outside.txt',
      '/etc/passwd',
      'a//b',
      'a/./b',
      'a/../b',
      'a\\b',
      'a\0b',
      'x'.repeat(65),
      'a/b/c/d/e/f/g/h/i',
    ]
    for (const path of escapes) {
      expect(refusalOf(await door.write(path, 'x')).reason, `the path ${JSON.stringify(path)} must not reach the disk`).toBe('storage-path-refused')
      expect(jail(path), `and the jail itself reads ${JSON.stringify(path)} as no path at all`).toBeNull()
    }
    // **A SYMLINK PLANTED INSIDE THE ROOT IS REFUSED BY ITS REAL PATH**: the jail is resolved, never pattern-matched on the
    // string alone.
    const dataDir = join(root, 'modules', 'st-mod', 'data')
    mkdirSync(dataDir, { recursive: true })
    writeFileSync(join(outside, 'secret.txt'), 'secret', 'utf8')
    symlinkSync(join(outside, 'secret.txt'), join(dataDir, 'link.txt'))
    const throughLink = refusalOf(await door.read('link.txt'))
    expect(throughLink.reason, 'a link whose target is outside the root is not a path this door reads').toBe('storage-path-refused')
    // AND A LAWFUL PATH STILL WORKS IN THE SAME TABLE, so the arm above is the link and not a broken jail.
    expect(await door.write('safe.txt', 'ok'), 'the same handle writes a lawful path').toEqual({ status: 'answered', bytes: 2 })
  })

  it('ST-4 · THE BODY IS BOUNDED IN BYTES — a text past the door’s limit is `storage-body-refused`, counted in UTF-8', async () => {
    const door = tableOf(one()).handle('data')
    const big = 'a'.repeat(STORAGE_FILE_LIMIT + 1)
    const refused = refusalOf(await door.write('big.txt', big))
    expect(refused.reason, 'one byte past the bound is a refusal by name').toBe('storage-body-refused')
    expect(refused.subject, 'and the refusal names the root and the path').toBe('data:big.txt')
    expect(await door.write('exact.txt', 'a'.repeat(STORAGE_FILE_LIMIT)), 'the bound itself is admitted, so the check is not off by one').toEqual({ status: 'answered', bytes: STORAGE_FILE_LIMIT })
  })

  it('ST-5 · THE INVERSE ENDS THE ACCESS AND NOT THE DATA — after `close` every verb is `storage-withdrawn`, and the file stands', async () => {
    const table = tableOf(one())
    const door = table.handle('data')
    await door.write('keep.txt', 'durable')
    table.close()
    for (const answer of [await door.read('keep.txt'), await door.write('later.txt', 'x'), await door.list(), await door.remove('keep.txt')]) {
      expect(refusalOf(answer).reason, 'a withdrawn table refuses every verb').toBe('storage-withdrawn')
    }
    expect(readFileSync(join(root, 'modules', 'st-mod', 'data', 'keep.txt'), 'utf8'), 'and durability is the capability: the file is untouched by the inverse').toBe('durable')
  })

  it('ST-8 · A WRITE IS TEMP + RENAME AND A REFUSAL IS A RESOLVED VALUE (FR-22): the live file is replaced whole, no temp survives, and a refused body leaves the old file standing', async () => {
    const door = tableOf(one()).handle('data')
    expect(await door.write('corpus.json', '{"v":1}')).toEqual({ status: 'answered', bytes: 7 })
    expect(await door.write('corpus.json', '{"v":2}')).toEqual({ status: 'answered', bytes: 7 })
    expect(await door.read('corpus.json'), 'the replacement is the whole new body').toEqual({ status: 'answered', text: '{"v":2}' })
    const listing = await door.list()
    expect(listing.status).toBe('answered')
    expect((listing.status === 'answered' ? listing.names : []).filter((name) => name.endsWith('.tmp')), 'no temp file outlives the write').toEqual([])
    const refused = await door.write('corpus.json', 'x'.repeat(STORAGE_FILE_LIMIT + 1))
    expect(refused, 'a refusal is a VALUE the caller must check, never a reject').toMatchObject({ status: 'refused', reason: 'storage-body-refused' })
    expect(await door.read('corpus.json'), 'and the refused write never touched the live file').toEqual({ status: 'answered', text: '{"v":2}' })
  })


  it('ST-6 · ADMISSION REFUSES A MALFORMED OR DUPLICATE NAME BY NAME — and a sound declaration is admitted', () => {
    const module = (storage: unknown): LoadedModule => ({
      manifest: { name: 'st-adm', version: '1.0.0', capabilities: capabilitiesOf(storage) },
      origin: 'source',
      text: 'function (ctx) { void ctx }',
    })
    const reason = (storage: unknown): string => {
      const answer = admitStorage(module(storage))
      return answer.ok ? '(admitted)' : `${answer.reason}:${answer.subject}`
    }
    expect(reason(one()), 'a sound declaration is admitted').toBe('(admitted)')
    expect(reason([{}]), 'a name is required').toBe('storage-malformed:(no name)')
    expect(reason(one('Bad.Name')), 'the name is the module’s own namespace: lowercase, no dot').toBe('storage-malformed:Bad.Name')
    expect(reason([...one('data'), ...one('data')]), 'a duplicate name is ONE refusal naming it').toBe('storage-malformed:data')
  })

  it('ST-7 · THE ctx DOOR IS THE SEVENTH MAIN KEY — activation builds the table and `withdraw` runs its inverse', async () => {
    const host: ModuleHost = {
      store: {} as never,
      appVersion: () => '0.0.0',
      sendRegistration: () => undefined,
      log: () => undefined,
      storageFor: (manifest) => storageTable(manifest.capabilities, { root, module: manifest.name }),
    }
    const entry = 'function (ctx) { globalThis.__storageDoor = ctx.storage("data") }'
    const module: LoadedModule = {
      manifest: { name: 'st-door', version: '1.0.0', capabilities: capabilitiesOf(one()), entry },
      origin: 'source',
      text: entry,
    }
    const made = activate(module, host)
    expect(made.ok, 'a module declaring a storage root activates').toBe(true)
    if (!made.ok) throw new Error('unreachable')
    const door = (globalThis as { __storageDoor?: { write: (path: string, text: string) => Promise<unknown>; read: (path: string) => Promise<unknown> } }).__storageDoor
    expect(door, 'the ctx hands the declared root’s handle').toBeDefined()
    expect(await door!.write('door.txt', 'through the door'), 'and the handle the entry holds is the working one').toEqual({ status: 'answered', bytes: 16 })
    expect(await door!.read('door.txt'), 'the round trip is the module’s').toEqual({ status: 'answered', text: 'through the door' })
    expect(withdraw(made.record, host.store), 'the withdrawal runs no store verb and no failure').toEqual([])
    expect(refusalOf(await door!.read('door.txt')).reason, 'and the table it came from is closed by that withdrawal').toBe('storage-withdrawn')
  })
})
