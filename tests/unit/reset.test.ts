// tests/unit/reset.test.ts — **FR-20 P2: THE FRESH-PROFILE RESET'S CONTAINMENT GUARD** (`D-539`).
//
// The consumer's reset `rm -rf`s the path it is handed. The guard mirrors the census path check: a STRICT descendant of the
// app root, never the root, never outside; a symlink target is refused rather than followed. Red-first: each refusal is a
// named error, and the lawful child is actually removed.
import { existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

// @ts-expect-error — a plain .mjs tool, outside the TS graph; the row exercises it as a consumer would.
import { containmentProblem, resetProfile } from '../../scripts/reset.mjs'

const temps: string[] = []
const temp = (): string => {
  const dir = mkdtempSync(join(tmpdir(), 'provident-reset-'))
  temps.push(dir)
  return dir
}
afterEach(() => {
  for (const dir of temps.splice(0)) rmSync(dir, { recursive: true, force: true })
})

describe('reset — the containment guard (FR-20 P2)', () => {
  it('RL-1 — the root itself, a parent and an outside path are refused; a strict child is admitted', () => {
    const root = temp()
    expect(containmentProblem(root, root)).toMatch(/root itself/)
    expect(containmentProblem(root, join(root, '..', 'elsewhere'))).toMatch(/outside/)
    expect(containmentProblem(root, '/tmp')).toMatch(/outside/)
    expect(containmentProblem(root, join(root, 'profile'))).toBeNull()
  })

  it('RL-2 — the lawful child is removed, a dry run removes nothing, and a symlink target is refused', () => {
    const root = temp()
    const profile = join(root, 'profile')
    mkdirSync(profile)
    const link = join(root, 'link')
    symlinkSync(profile, link)
    expect(() => resetProfile({ root, target: link })).toThrow(/symbolic link/)
    expect(existsSync(link), 'the refused link is left in place').toBe(true)
    expect(resetProfile({ root, target: profile, dryRun: true }).removed).toBe(false)
    expect(existsSync(profile), 'the dry run must not remove the directory').toBe(true)
    expect(resetProfile({ root, target: profile }).removed).toBe(true)
    expect(existsSync(profile)).toBe(false)
    expect(existsSync(root), 'the root itself is never removed').toBe(true)
  })

  it('RL-3 — an absent target is a no-op removal, and an empty target is refused', () => {
    const root = temp()
    expect(resetProfile({ root, target: join(root, 'never-existed') }).removed).toBe(true)
    expect(() => resetProfile({ root, target: '' })).toThrow(/target is required/)
  })

  it('RL-4 — the NAMED outside-root suppression admits a temp profile, prints its reading, and still floors the catastrophic set', () => {
    const parent = temp()
    const root = join(parent, 'app')
    mkdirSync(root)
    const outside = mkdtempSync(join(tmpdir(), 'provident-outside-'))
    expect(() => resetProfile({ root, target: outside }), 'outside is refused by default').toThrow(/outside/)

    const reading = resetProfile({ root, target: outside, allowOutsideRoot: true })
    expect(reading.outsideRoot).toBe(true)
    expect(reading.removed).toBe(true)
    expect(existsSync(outside)).toBe(false)

    expect(() => resetProfile({ root, target: '/', allowOutsideRoot: true })).toThrow(/filesystem root/)
    expect(() => resetProfile({ root, target: tmpdir(), allowOutsideRoot: true })).toThrow(/one-segment/)
    expect(() => resetProfile({ root, target: homedir(), allowOutsideRoot: true })).toThrow(/home directory/)
    expect(() => resetProfile({ root, target: parent, allowOutsideRoot: true })).toThrow(/contains the app root/)
    expect(() => resetProfile({ root, target: root, allowOutsideRoot: true })).toThrow(/app root itself/)
  })
})
