# `FR-1` — the wasm package must expose the host's bindings step through its entry

- **To:** `@auspicion/provident-storeroom-js-wasm` (owner) · **Version read:** 2.0.1 (lock 2.0.1)
- **From:** the `modularity` unit, `Provident-Electron` · **Filed:** 2026-11-29 · **Status:** ANSWERED at `2.1.0` (`D-342`) — `initSync(input)` is the entry's bindings step, and the raw `InitOutput` is refused by name; the request below is the record of what was asked
- **Authority in this tree:** `D-340` (the package surface is the only door), `FR-1` in `strata/records/modularity-unit.md`; converted from the measured anomaly `AN-44`.

**ANSWER (2026-11-29, `2.1.0`).** The package's entry now exports **`initSync(input)`** beside `storeCreate`: the host calls it with the bytes / a compiled `WebAssembly.Module` / a `{ module }` carrier and it answers the glue module's namespace; `storeCreate` refuses the raw `InitOutput` by name (`isRawInitOutput`). **NO CONSUMER NAMES THE GLUE FILE.** This tree adopted `^2.1.0` for both `provident-storeroom` and the wasm sibling, restored `src/shared/store-realm.ts`, `RS-1`…`RS-4` and `P-1`…`P-4` through the surface, cleared the map's two `planned` flags, and filed `S-13b`/`M-29` (`D-342`, `CH-71`).

## 1. The need

The realm seam's second construction is `createRealmStore(bindings, options)`, which is a thin wrapper over the
package's own surface:

```ts
storeCreate(bindings, cfg)
```

The two positions are not two configurations:

| Position | What it is | Who supplies it | What it decides |
|---|---|---|---|
| `bindings` | the initialized wasm module's **glue namespace** — `read`, `readLiteral`, `readTiered`, `write`, `_delete`, `rollback`, `listen`, `unlisten`, `register`, the constraint members, … | the **host**, which instantiates the `.wasm` | the store's **behaviour** — every verb dispatches into these exports |
| `cfg` | `journalLength`, `listeners`, `constraints`, `saveCall`, `initialImage` | the seam's options | the store's **construction** |

`src/entry/instance.mjs` is the shared body on both arms. Its `withAddon()` answers the module's dispatch table; on
the Node arm the package resolves the native addon itself, and on the wasm arm it must answer the table built from the
**bindings the host handed in**. Without the bindings there is no store: construction answers the declared
absent-artefact form.

The wasm entry deliberately has no `node:` import and no `fetch`, so it can run in a browser, an Electron renderer
and a Node process. **The host is the one that knows how to load the bytes, and the package's design says the host
instantiates and hands the module in.** What the surface does not do is hand the host the **bindings**.

## 2. The surface as published

`package.json`:

```json
"exports": { ".": { "types": "./index.d.ts", "import": "./index.mjs" } }
```

`index.mjs` exports exactly one name:

```js
export function storeCreate(bindings, cfg) { … }
```

`index.d.ts` declares `storeCreate(bindings: unknown, cfg: StoreConfig): StoreInstance` and nothing that produces a
`bindings` value. The glue module (`storeroom_js_binding.js`) and the `.wasm` are in `files`, but `files` is the
tarball allowlist, not an import boundary: `exports` lists only `.`. `initSync` lives in the glue module and is not a
package export.

So a host has the module and no surface function that turns it into bindings. The only working routes are filesystem
paths into `node_modules/.../storeroom_js_binding.js` — a **deep import** that bypasses the package's declared door.

## 3. Symptom (measured on 2.0.1)

Two paths were driven, one lawful in intent and one admitted by the package:

```js
// the only import that reaches the glue today — a filesystem path, not the package name
const glue = await import(pathToFileURL('node_modules/@auspicion/provident-storeroom-js-wasm/storeroom_js_binding.js').href)
const out = glue.initSync({ module: readFileSync('.../storeroom_js_binding_bg.wasm') })

const { storeCreate } = await import('@auspicion/provident-storeroom-js-wasm')

const good = storeCreate(glue, { journalLength: 4096, listeners: [], constraints: [] })
good.write(['p'], 'mem', { a: 1 })   // → { op, watched, triggered }
good.read(['p'])                    // → { a: 1 }

const bad = storeCreate(out, { journalLength: 4096, listeners: [], constraints: [] })
bad.read(['p'])                     // → [0, 1033, 1]
bad.write(['p'], 'mem', { a: 1 })   // → TypeError: Cannot read properties of
                                    //   undefined (reading 'length')
                                    //   at instance.mjs's `answer.watched`
```

The package-name route to the glue fails as the map says it must:

```js
import { initSync } from '@auspicion/provident-storeroom-js-wasm/storeroom_js_binding.js'
// ERR_PACKAGE_PATH_NOT_EXPORTED
```

The `InitOutput` path is the trap: `isBindings` admits it because it carries a callable own `storeCreate`, but its
`read`/`write` are the raw wasm exports returning `[valueRef, errorRef, errorFlag]`. `read` hands the triple back as
a value; `write` throws because the shared body's record reader expects `answer.watched`.

## 4. Suspected cause

- The wasm arm's declared first position is the **glue module's namespace**, whose named exports are the wrappers
  that take the value off the externref table (`takeFromExternrefTable0(ret[0])`, throw on `ret[2]`).
- The package's `exports` map publishes only the entry, and the entry exports only `storeCreate`; the glue module is
  internal packaging, not a surface.
- `isBindings` tests only for a callable own `storeCreate`, so the raw `InitOutput` — which also carries one — passes
  and the dispatch table wraps the raw exports instead of the wrappers.
- The design's instruction *“the host instantiates and hands it in”* is therefore unimplementable through the
  published surface. The trap is the symptom of the missing handoff.

## 5. Requested surface

One of two shapes, either acceptable; **the exact API is the package's**:

1. **A bindings step on the entry** — e.g.

   ```js
   export function initSync(input): Bindings   // returns the glue namespace, ready for storeCreate
   ```

   so a host does `import { initSync, storeCreate } from '@auspicion/provident-storeroom-js-wasm'`, calls `initSync`
   with the bytes / `WebAssembly.Module`, and passes the result to `storeCreate`.

2. **A `storeCreate` that takes the module** — `storeCreate(input, cfg)` accepting the `WebAssembly.Module` or bytes
   and performing the initialization internally, so the host still supplies the instantiated module but never names
   the glue file.

The **requirement** is not the spelling; it is that the host reaches the bindings through the package name, with no
deep import. `isBindings` should also refuse the `InitOutput` by name (an object with `memory`/`__wbindgen_*` and no
`initSync`) so the trap cannot recur; that is the second half of this request.

## 6. Acceptance

A consumer can:

1. `import { storeCreate } from '@auspicion/provident-storeroom-js-wasm'` and obtain the bindings from the same
   package name (no `node_modules/.../storeroom_js_binding.js`, no relative path);
2. call `storeCreate(bindings, { journalLength, listeners, constraints })` and construct one store;
3. read/write the declared values and records — `read` a value, `write` a record — with no triple in sight;
4. pass `initSync`'s raw output and be refused BY NAME at construction, never at the first verb.

## 7. What this tree has done, and what it will do on receipt

- **Done (`D-340`, `CH-68`):** the realm seam and its two batteries are withdrawn; `src/shared/store-realm.ts` and
  `tests/e2e/module-parity/` are re-marked `planned` in `strata/modules.json`; `S-13b`/`M-29` are BLOCKED; no code
  deep-imports a package file; the package is installed and pinned (`^2.0.1`, lock 2.0.1).
- **On receipt:** re-add `src/shared/store-realm.ts` against the published bindings, re-file the seam's `RS-1`…`RS-4`
  battery and the two-host parity `P-1`…`P-4`, and mark `S-13b`/`M-29` filed. The seam's design is already in
  `docs/L2/central-data/realm.md` and `docs/L3/central-data/realm.md`; only the handoff is missing.

## 8. D-5's four fields, in one table

| Field | Content |
|---|---|
| **Symptom** | the surface publishes no bindings step; a host must deep-import the glue file, or pass `initSync`'s raw `InitOutput` and get triples (`read` → `[0, 1033, 1]`, `write` → `answer.watched` TypeError) |
| **Reproduction** | §3's two calls on 2.0.1, and the `ERR_PACKAGE_PATH_NOT_EXPORTED` on the package-name subpath |
| **Suspected root cause** | the arm's first position is the glue namespace, but `exports` names only the entry and `index.mjs` exports only `storeCreate`; `isBindings` admits the `InitOutput` because it also carries a callable own `storeCreate` |
| **Proposed fix shape** | a package-surface bindings step on `index.mjs` (or a `storeCreate` accepting the module/bytes), plus an `isBindings` refusal of the raw `InitOutput`; no consumer changes beyond calling the surface |
