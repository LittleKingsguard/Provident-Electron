// tests/integration/module-system/dialogue.test.ts — **THE DECLARED DIALOGUE DOOR** (`C-23`, `D-413`): a module names the
// file/directory I/O it may ask the operator for; the host shows the picker, holds the grant and reads what was picked.
// UNMARKED and GATING (`D-40`).
//
// WHAT IS DRIVEN: the REAL `dialogueTable` and `admitDialogues`, and REAL temporary files. The PICKER is a fake (the host's
// `open` is an argument by design, `D-413`), so the row measures the door's policy and its reads, never Electron's dialog.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterAll, describe, expect, it } from 'vitest'

import { admitDialogues } from '../../../src/main/modules/admission.js'
import { dialogueTable } from '../../../src/main/modules/dialogue.js'
import { unavailableDialogueTable, DIALOGUE_TEXT_LIMIT } from '../../../src/shared/dialogue-door.js'
import type { LoadedModule } from '../../../src/main/modules/loader.js'

const scratch: string[] = []
afterAll(() => {
  for (const dir of scratch) rmSync(dir, { recursive: true, force: true })
})
const dirOf = (): string => {
  const dir = mkdtempSync(join(tmpdir(), 'provident-dialogue-'))
  scratch.push(dir)
  return dir
}
const capabilitiesOf = (dialogues: unknown): LoadedModule['manifest']['capabilities'] => ({ dialogues } as never)
const moduleOf = (dialogues: unknown): LoadedModule => ({
  manifest: { name: 'dlg', version: '1.0.0', capabilities: capabilitiesOf(dialogues), entry: 'function (ctx) { void ctx }' },
  origin: 'source',
  text: 'function (ctx) { void ctx }',
})
const reasonOf = (answer: unknown): string => {
  const held = answer as { status?: unknown; reason?: unknown; subject?: unknown }
  return `${String(held.status)}:${String(held.reason)}:${String(held.subject)}`
}
const one = (name = 'import', kind: 'file' | 'directory' = 'file') => [{ name, kind }]

describe('module-system · the declared dialogue door (`C-23`, `D-413`)', () => {
  it('DL-1 · THE OPERATOR’S PICK IS THE GRANT — `open` answers the host’s paths, `read` reads only those, and a second pick replaces the grant', async () => {
    const dir = dirOf()
    const first = join(dir, 'first.txt')
    const second = join(dir, 'second.txt')
    writeFileSync(first, 'one', 'utf8')
    writeFileSync(second, 'two', 'utf8')
    let picks: string[] = [first]
    const table = dialogueTable(capabilitiesOf(one()), { open: async () => picks })
    const handle = table.handle('import')
    expect(table.names, 'the table resolves the manifest and nothing else').toEqual(['import'])
    expect(await handle.open(), 'the pick is the answer').toEqual({ status: 'answered', paths: [first] })
    expect(await handle.read(first), 'and the picked file is readable').toEqual({ status: 'answered', text: 'one' })
    picks = [second]
    expect(await handle.open(), 'a second pick answers its own paths').toEqual({ status: 'answered', paths: [second] })
    expect(reasonOf(await handle.read(first)), 'and REPLACES the grant: the first file is no longer the operator’s pick').toBe(`refused:dialogue-path-refused:import:${first}`)
    expect(await handle.read(second), 'while the new pick reads').toEqual({ status: 'answered', text: 'two' })
    expect(reasonOf(await handle.read(join(dir, 'first.txt'))), 'and a path nobody picked is refused before any fs call').toContain('dialogue-path-refused')
  })

  it('DL-2 · NO PICK, NO GRANT — a read before any `open` is refused, and an undeclared name is `dialogue-unknown` on both verbs', async () => {
    const table = dialogueTable(capabilitiesOf(one()), { open: async () => [] })
    expect(reasonOf(await table.handle('import').read('/etc/hostname')), 'a handle that never opened has no grant').toContain('dialogue-path-refused')
    expect(reasonOf(await table.handle('other').open()), 'an undeclared name refuses at the call').toBe('refused:dialogue-unknown:other')
    expect(reasonOf(await table.handle('other').read('/x')), 'on both verbs').toBe('refused:dialogue-unknown:other')
  })

  it('DL-3 · THE READ IS BOUNDED, AND A PICKED DIRECTORY’S GRANT IS RELATIVE — the pick grants the root, not an absolute path', async () => {
    const dir = dirOf()
    const big = join(dir, 'big.txt')
    writeFileSync(big, 'x'.repeat(DIALOGUE_TEXT_LIMIT + 1), 'utf8')
    const picked = join(dir, 'folder')
    const table = dialogueTable(capabilitiesOf([{ name: 'import', kind: 'file' }, { name: 'pick-dir', kind: 'directory' }]), { open: async (kind) => (kind === 'directory' ? [picked] : [big]) })
    const files = table.handle('import')
    await files.open()
    expect(reasonOf(await files.read(big)), 'a file past the bound is refused by name').toBe(`refused:dialogue-body-refused:import:${big}`)
    const folders = table.handle('pick-dir')
    expect(await folders.open(), 'a directory pick answers its path').toEqual({ status: 'answered', paths: [picked] })
    expect(reasonOf(await folders.read(picked)), 'a directory grant reads RELATIVE paths: an absolute one is not in the grammar').toBe(`refused:dialogue-path-refused:pick-dir:${picked}`)
  })

  it('DL-4 · THE INVERSE ENDS THE GRANT — after `close` both verbs are `dialogue-withdrawn`, and the picked file is untouched', async () => {
    const dir = dirOf()
    const file = join(dir, 'kept.txt')
    writeFileSync(file, 'kept', 'utf8')
    const table = dialogueTable(capabilitiesOf(one()), { open: async () => [file] })
    const handle = table.handle('import')
    await handle.open()
    table.close()
    expect(reasonOf(await handle.open()), 'a closed table shows no picker').toBe('refused:dialogue-withdrawn:import')
    expect(reasonOf(await handle.read(file)), 'and reads nothing, granted or not').toBe('refused:dialogue-withdrawn:import')
    expect(await import('node:fs/promises').then((fs) => fs.readFile(file, 'utf8')), 'the operator’s file is untouched: the inverse ends the ACCESS').toBe('kept')
  })

  it('DL-5 · ADMISSION NAMES ITS FOUR FAULTS, AND A HOST WITHOUT A PICKER IS A NAMED ABSENCE', async () => {
    const reason = (dialogues: unknown): string => {
      const answer = admitDialogues(moduleOf(dialogues))
      return answer.ok ? '(admitted)' : `${answer.reason}:${answer.subject}`
    }
    expect(reason(one()), 'a sound declaration is admitted').toBe('(admitted)')
    expect(reason([{}]), 'a name is required').toBe('dialogue-malformed:(no name)')
    expect(reason([{ name: 'Bad.Name', kind: 'file' }]), 'the name is the module’s own namespace').toBe('dialogue-malformed:Bad.Name')
    expect(reason([...one(), ...one()]), 'a duplicate name is ONE refusal naming it').toBe('dialogue-malformed:import:duplicate')
    expect(reason([{ name: 'import', kind: 'folder' }]), 'the kind is one of the two').toBe('dialogue-malformed:import:kind')
    // **THE ABSENT TABLE** (`D-129`): a fixture realm with no picker still resolves the names and refuses every verb.
    const homeless = unavailableDialogueTable(capabilitiesOf(one()))
    expect(homeless.names, 'the name still resolves').toEqual(['import'])
    expect(reasonOf(await homeless.handle('import').open()), 'and the verb names the host, never the module').toBe(`refused:dialogue-unavailable:open`)
  })
  it('DL-6 · A `save` DIALOGUE WRITES THE OPERATOR’S CHOSEN PATH — and the other kinds refuse the verb, the body is bounded, and the inverse closes it', async () => {
    const dir = dirOf()
    const first = join(dir, 'export.txt')
    const second = join(dir, 'export-two.txt')
    let picks: string[] = [first]
    const table = dialogueTable(capabilitiesOf([{ name: 'export', kind: 'save' }, { name: 'import', kind: 'file' }]), { open: async () => picks })
    const save = table.handle('export')
    expect(await save.open(), 'the save dialog answers the ONE chosen path').toEqual({ status: 'answered', paths: [first] })
    expect(await save.write(first, 'exported'), 'and the write lands the text at that path').toEqual({ status: 'answered', bytes: 8 })
    expect(await import('node:fs/promises').then((fs) => fs.readFile(first, 'utf8')), 'the operator’s file carries it').toBe('exported')
    // **THE KIND CARRIES ITS VERBS** (`D-420`): a save dialogue does not read, and a file dialogue does not write.
    expect(reasonOf(await save.read(first)), 'a save dialogue does not read').toBe(`refused:dialogue-kind-refused:export:read`)
    expect(reasonOf(await table.handle('import').write(first, 'x')), 'a file dialogue does not write').toBe(`refused:dialogue-kind-refused:import:write`)
    // **A PATH NOBODY PICKED IS REFUSED BEFORE ANY fs CALL**, and a second save pick replaces the grant.
    expect(reasonOf(await save.write(second, 'x')), 'a path outside the most recent pick is refused').toBe(`refused:dialogue-path-refused:export:${second}`)
    picks = [second]
    await save.open()
    expect(reasonOf(await save.write(first, 'x')), 'and the replacement grant refuses the first path').toBe(`refused:dialogue-path-refused:export:${first}`)
    expect(await save.write(second, 'two'), 'while the new pick writes').toEqual({ status: 'answered', bytes: 3 })
    // THE BODY IS BOUNDED IN BYTES, the read's bound one verb over.
    expect(reasonOf(await save.write(second, 'x'.repeat(DIALOGUE_TEXT_LIMIT + 1))), 'the write is bounded').toBe(`refused:dialogue-body-refused:export:${second}`)
    table.close()
    expect(reasonOf(await save.write(second, 'late')), 'and the inverse closes the write with the activation').toBe('refused:dialogue-withdrawn:export')
  })

  it('DL-7 · A `directory` GRANT IS A ROOT — relative read, write and list under the operator’s pick, and every escape refused', async () => {
    const dir = dirOf()
    writeFileSync(join(dir, 'note.txt'), 'picked', 'utf8')
    const table = dialogueTable(capabilitiesOf([{ name: 'workspace', kind: 'directory' }]), { open: async () => [dir] })
    const root = table.handle('workspace')
    expect(await root.open(), 'the pick answers the root').toEqual({ status: 'answered', paths: [dir] })
    expect(await root.read('note.txt'), 'a relative read resolves under the root').toEqual({ status: 'answered', text: 'picked' })
    expect(await root.read('absent.txt'), 'and an absent file is an ANSWER of null').toEqual({ status: 'answered', text: null })
    expect(await root.write('nested/deep.txt', 'made'), 'a relative write creates its parent inside the root').toEqual({ status: 'answered', bytes: 4 })
    expect(await import('node:fs/promises').then((fs) => fs.readFile(join(dir, 'nested', 'deep.txt'), 'utf8')), 'and lands where the relative path names').toBe('made')
    const listed = await root.list('')
    if (!('status' in listed) || listed.status !== 'answered') throw new Error('list refused')
    expect([...listed.names].sort(), 'the root lists its own entries').toEqual(['nested', 'note.txt'])
    // **EVERY ESCAPE IS THE JAIL'S** (`C-18`'s grammar, shared): the operator's pick is never a weaker boundary.
    for (const escape of ['../outside.txt', '/etc/passwd', 'a/../b', 'a//b', 'x'.repeat(65)]) {
      expect(reasonOf(await root.read(escape)), `the path ${JSON.stringify(escape)} is refused`).toContain('dialogue-path-refused')
      expect(reasonOf(await root.write(escape, 'x')), `and a write at ${JSON.stringify(escape)} too`).toContain('dialogue-path-refused')
    }
    expect(reasonOf(await root.list('../')), 'and a listing outside the root is refused').toContain('dialogue-path-refused')
    // **A FILE/SAVE DIALOGUE HAS NO ROOT TO LIST**, and a directory dialogue is the only lister.
    const files = dialogueTable(capabilitiesOf([{ name: 'import', kind: 'file' }]), { open: async () => [join(dir, 'note.txt')] })
    expect(reasonOf(await files.handle('import').list()), 'a file dialogue does not list').toBe('refused:dialogue-kind-refused:import:list')
  })

})
