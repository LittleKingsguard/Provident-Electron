// tests/e2e/module-parity/host.ts — ONE ARM OF `M-29`'S TWO-HOST PARITY, BOOTED AS ITS OWN NODE PROCESS
// (`docs/L1/modularity.md` §6 `M-29`; §4 `C-13`/`C-16`; `docs/L3/module-channel/design.md` §11; `D-342`).
//
// THE ROW'S GRAIN. Each process constructs EXACTLY ONE store — the Node addon's `createProfileStore` under `main`,
// the WebAssembly arm's `createRealmStore` under `realm` — installs the SAME module source through the REAL executor,
// binds the SAME two-half listener through the REAL channel facade, drives the SAME write, and prints the SAME three
// readings. **THE REALM ARM'S BINDINGS COME FROM THE PACKAGE SURFACE**: `initSync` from
// `@auspicion/provident-storeroom-js-wasm`, with the `.wasm` bytes as the host's input (`FR-1` / 2.1.0; `D-340`); no
// file under `node_modules` is imported, and the glue module is named nowhere. The test that spawns this file asserts
// the two arms' readings are equal and that each process constructed one store; a second construction in one process
// throws HERE, so the boundary is a reading and not a promise (`C-13`).
//
// **THE STORE THE MAIN ARM WRITES IS `mem`-ONLY EVEN WHEN IT CARRIES A PROFILE FILE**: the file is the arm's scratch
// profile, created exclusively at construction and removed with its directory before this process exits; the parity
// write is at the `mem` tier in both arms, so durability is not a second variable. The realm arm has no `filePath` by
// domain, so its scratch directory exists for the row's own bookkeeping and no store byte touches it.
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { createModuleExecutor } from '../../../src/main/modules/index.js'
import { createStoreFacade } from '../../../src/main/module-channel/facade.js'
import { createChannelWriter } from '../../../src/main/module-channel/writer.js'
import { createProfileStore } from '../../../src/main/storeroom.js'
import type { ChannelMessage } from '../../../src/shared/module-channels.js'
import type { ModuleExecutor, StoreSurface } from '../../../src/shared/module-contract.js'
import { createRealmStore } from '../../../src/shared/store-realm.js'

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..')
const arm = process.argv[2] === 'realm' ? 'realm' : 'main'

/** **THE SAME MODULE SOURCE BOTH ARMS INSTALL.** One declaration per reading, each main half the row names: a plain
 *  return, a `Promise` that resolves, and a `Promise` that rejects. The entry's functions and the manifest's strings
 *  are the same halves in the two spellings `activation.ts` already declares. */
const SOURCE = JSON.stringify({
  name: 'parity-module',
  version: '1.0.0',
  capabilities: {
    tools: ['probe'],
    listeners: [
      { address: ['parity'], main: 'function () { return { ok: 1 } }', client: 'sync' },
      { address: ['parity'], main: 'function () { return Promise.resolve({ ok: 2 }) }', client: 'async' },
      { address: ['parity'], main: 'function () { return Promise.reject(new Error("parity-reject")) }', client: 'reject' },
    ],
  },
  entry: [
    'function (ctx) {',
    '  ctx.declare({ kind: "listener", address: ["parity"], main: function () { return { ok: 1 } }, client: "sync" })',
    '  ctx.declare({ kind: "listener", address: ["parity"], main: function () { return Promise.resolve({ ok: 2 }) }, client: "async" })',
    '  ctx.declare({ kind: "listener", address: ["parity"], main: function () { return Promise.reject(new Error("parity-reject")) }, client: "reject" })',
    '  ctx.tool("probe", function () { return "ok" })',
    '}',
  ].join('\n'),
})

/** **THE BOUNDARY, AS A READING**: a second construction in one process is this row's own red, thrown at the act. */
let constructed = 0
function oneStore(build: () => StoreSurface): StoreSurface {
  constructed += 1
  if (constructed > 1) throw new Error('M-29: a second store in one process is two authorities over one host (C-13)')
  return build()
}

const scratch = mkdtempSync(join(tmpdir(), `module-parity-${arm}-`))
let store: StoreSurface
try {
  if (arm === 'realm') {
    // THE PACKAGE SURFACE IS THE ONLY DOOR (`D-340`): `initSync` is the published bindings step, and the `.wasm` bytes
    // are the host's input. The glue module and its raw `InitOutput` are never named here; the package refuses the
    // latter by name inside `storeCreate` (`FR-1` / 2.1.0).
    const { initSync } = (await import('@auspicion/provident-storeroom-js-wasm')) as {
      initSync(input: unknown): unknown
    }
    const bindings = initSync({
      module: readFileSync(join(repoRoot, 'node_modules', '@auspicion', 'provident-storeroom-js-wasm', 'storeroom_js_binding_bg.wasm')),
    })
    store = oneStore(() => createRealmStore(bindings, { journalLength: 4096 }))
  } else {
    store = oneStore(() => createProfileStore({ journalLength: 4096, filePath: join(scratch, 'provident-profile.json') }))
  }

  const pushed: ChannelMessage[] = []
  let executor: ModuleExecutor
  const writer = createChannelWriter({
    store,
    transport: {
      push: (message: ChannelMessage) => { pushed.push(message) },
      onRequest: () => undefined,
    },
    bindings: () => executor.activations(),
  })
  const facade = createStoreFacade(store, writer, new Map())
  executor = createModuleExecutor({
    store: facade,
    appVersion: () => '1.0.0',
    sendRegistration: () => undefined,
    log: () => undefined,
  })

  const verdict = executor.install({ kind: 'source', source: SOURCE })
  const answer: unknown = facade.write(['parity'], 'mem', 1)
  const settled = answer !== null && typeof (answer as { then?: unknown }).then === 'function'
    ? await (answer as Promise<unknown>)
    : answer
  const message = pushed[pushed.length - 1]
  const entries = message !== undefined && message.kind === 'write-turn' ? message.entries : []
  const entryOf = (suffix: string): unknown => entries.find((entry) => entry.listener.endsWith(suffix)) ?? null
  const readMap = (name: 'returnedValues' | 'bodyFailures'): unknown => {
    const held = (settled as Record<string, unknown> | null)?.[name]
    if (held instanceof Map) return Object.fromEntries(held)
    return held ?? null
  }

  process.stdout.write(`${JSON.stringify({
    arm,
    constructed,
    installed: Array.isArray(verdict) ? verdict[0]?.status ?? null : null,
    members: Object.getOwnPropertyNames(store),
    turn: message !== undefined && message.kind === 'write-turn' ? message.turn : null,
    entrySync: entryOf('#sync'),
    entryAsync: entryOf('#async'),
    entryReject: entryOf('#reject'),
    returned: readMap('returnedValues'),
    failures: readMap('bodyFailures'),
    scratch,
  })}\n`)
} finally {
  rmSync(scratch, { recursive: true, force: true })
  if (existsSync(scratch)) throw new Error(`M-29: the scratch profile survived its host (${scratch})`)
}
