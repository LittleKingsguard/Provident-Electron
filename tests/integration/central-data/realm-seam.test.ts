// tests/integration/central-data/realm-seam.test.ts — THE SEAM'S OWN BATTERY for `C-13`/`C-16`'s second construction
// (`docs/L2/central-data/realm.md` §2, `docs/L3/central-data/realm.md` §2; `S-13b`; `D-342`; `FR-1` answered at 2.1.0).
//
// ONE PROCESS, ONE ARM, ONE STORE PER ROW. The wasm module is initialized ONCE at this file's evaluation through the
// PACKAGE SURFACE — `initSync` from `@auspicion/provident-storeroom-js-wasm`, with the `.wasm` bytes as the host's
// input — and each row then constructs the one store it reads. **THE GLUE FILE IS NOT NAMED ANYWHERE**: `D-340` makes
// the package's entry the only door, and `initSync` is the bindings step the package now publishes (`FR-1`).
//
// AUTHORED AFTER the `D-30` sweep, so this file carries NO `strata:marked` marker and GATES (`D-40`).
//
// **WHAT IT MEASURES, AND WHAT IT DOES NOT.** It measures the seam: the fifteen members, a read/write round trip, the
// `filePath` member's ABSENCE BY DOMAIN, durability through `saveCall`/`initialImage`, and the class refusal the
// PACKAGE performs (the seam adds none). It does NOT measure the two-host PARITY; that is `M-29`'s own battery
// (`tests/e2e/module-parity/`) and takes a process per arm.
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { afterAll, describe, expect, it } from 'vitest'

import { initSync } from '@auspicion/provident-storeroom-js-wasm'

import { STOREROOM_DECLARED_SURFACE } from '../../../src/main/storeroom.js'
import type { StoreSurface } from '../../../src/shared/module-contract.js'
import { createRealmStore } from '../../../src/shared/store-realm.js'

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..')
const wasm = join(repoRoot, 'node_modules', '@auspicion', 'provident-storeroom-js-wasm', 'storeroom_js_binding_bg.wasm')
const scratch: string[] = []

/** **THE HOST'S ACT, THROUGH THE PACKAGE NAME** (`FR-1`): the bytes are the host's input, and `initSync` is the
 *  surface function that instantiates them and answers the glue namespace `storeCreate` takes. The raw `InitOutput`
 *  is not the bindings and the package refuses it by name; this file never has to name the glue file to say so. */
const bindings = initSync({ module: readFileSync(wasm) })

afterAll(() => {
  for (const dir of scratch) rmSync(dir, { recursive: true, force: true })
})

const freshDir = (): string => {
  const dir = mkdtempSync(join(tmpdir(), 'realm-seam-'))
  scratch.push(dir)
  return dir
}

describe('central-data — the realm seam, one construction over the WebAssembly arm (`C-13`, `C-16`; `D-342`)', () => {
  it('RS-1 — the constructed store is `C-16`\'s fifteen members, the same list the Node census pins', () => {
    const store = createRealmStore(bindings, { journalLength: 4096 })
    expect(Object.getOwnPropertyNames(store), 'the arm answers the ONE surface, member for member').toEqual([
      ...STOREROOM_DECLARED_SURFACE.members,
    ])
    expect(store.write(['seam'], 'mem', { ok: 1 }), 'a write answers the store\'s record').toBeTruthy()
    expect(store.read(['seam']), 'and a read answers the VALUE, not an encoded triple').toEqual({ ok: 1 })
    expect(store.readTiered(['seam']), 'the third read verb is present and answers the tier tree').toBeTruthy()
    store.write(['seam', 'leaf'], 'mem', 7)
    expect(store.readLiteral(['seam', 'leaf']), 'the literal read narrows to a leaf').toBe(7)
  })

  it('RS-2 — `filePath` is ABSENT BY DOMAIN: an option the arm cannot carry is not forwarded, and no file appears', () => {
    const dir = freshDir()
    const path = join(dir, 'profile.json')
    const store = createRealmStore(bindings, {
      journalLength: 4096,
      // A `saveCall` is the durability arm, so the `file` tier is the store's root tier and the write is lawful; the
      // point is that the `filePath` key below is NOT the arm's and reaches no construction.
      saveCall: () => ({ success: true, message: [] }),
      filePath: path,
    } as unknown as Parameters<typeof createRealmStore>[1])
    // The seam's options have no `filePath`; the extra key is DROPPED before the arm's cfg is built. So a `file`-tier
    // write lands in the register (the arm's *durable with no path*), and no file exists at the caller's path.
    expect(store.write(['seam'], 'file', { ok: 2 })).toBeTruthy()
    expect(store.read(['seam'])).toEqual({ ok: 2 })
    expect(existsSync(path), 'the arm reached no filesystem and created no file').toBe(false)
  })

  it('RS-3 — durability is `saveCall`/`initialImage`: the image text is the WHOLE carrier, and it seeds the next store', () => {
    let image: string | null = null
    const first: StoreSurface = createRealmStore(bindings, {
      journalLength: 4096,
      saveCall: (text) => {
        image = text
        return { success: true, message: [] }
      },
    })
    first.write(['seam'], 'file', { ok: 3 })
    expect(typeof image, 'the saver was handed the store\'s own image text').toBe('string')
    expect(image as unknown as string).toContain('"seam"')
    const second = createRealmStore(bindings, { journalLength: 4096, initialImage: image as unknown as string })
    expect(second.read(['seam']), 'the seed reconstructs the store without a file').toEqual({ ok: 3 })
  })

  it('RS-4 — the class test is the PACKAGE\'S: a first position that is not the bindings is refused there, not by a seam copy', () => {
    // **NO SECOND CLASS TEST IN THIS TREE** (`D-340`): the package's `storeCreate` installs the bindings and refuses
    // the wrong first position itself (2.1.0's `isRawInitOutput` branch, `FR-1`). The seam delegates by doing nothing
    // before the call; the refusal is the package's, and this row only proves it reaches the caller.
    expect(() => createRealmStore({})).toThrow(/bindings/i)
    expect(() => createRealmStore(null)).toThrow(/bindings/i)
  })
})
