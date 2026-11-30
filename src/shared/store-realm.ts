// src/shared/store-realm.ts — THE REALM SEAM: `central-data`'s SECOND CONSTRUCTION, over the WebAssembly arm
// (`L1` §4 `C-13`/`C-16`, §3 `S-13b`, §6 `M-29`; `D-342`; `FR-1` answered at `2.1.0`).
//
// WHAT THIS FILE IS, IN ONE SENTENCE: the ONE place a realm-hosted store is constructed, so the same module source,
// the same two-half listener and the same `{turn, entries}` message run against it exactly as against the Node addon.
//
// **THE PACKAGE SURFACE IS THE ONLY DOOR** (`D-340`). The wasm package's entry now carries the host's bindings step:
//
//     import { initSync, storeCreate } from '@auspicion/provident-storeroom-js-wasm'
//     const bindings = initSync({ module: bytesOrCompiledModule })   // the glue namespace
//     const store = storeCreate(bindings, cfg)
//
// `initSync` is the package's own export (`D-206` / `FR-1` / `2.1.0`); the host calls it with the bytes or a compiled
// `WebAssembly.Module`, and the answer is the glue module's namespace — the first position `storeCreate` takes.
// **NOTHING HERE NAMES `storeroom_js_binding.js`**, and nothing here reaches `node_modules` for a function: the
// package's `initSync` is the surface, and the package's `storeCreate` refuses the glue's raw `InitOutput` by name
// (`isRawInitOutput`), so this seam adds NO second class test. A wrong first position is the package's refusal and
// not a workaround's.
//
// **THE HOST INSTANTIATES; THIS FILE CONSTRUCTS.** The wasm arm's entry has no `node:` import and no `fetch`, so the
// host is the one that knows how to load the bytes (Node `fs`, browser `fetch`, Electron bundle); `initSync` performs
// the instantiation the host asked for, and `storeCreate` constructs the store. The seam's options are the cfg's
// domain and never the module's.
//
// **`filePath` IS ABSENT BY DOMAIN** (`C-16` item (ii)): the arm's declaration spells the member `filePath?: never`,
// a construction supplying one is refused `FilePathUnreachable`, and the `file` tier then means *durable with no
// path*. This seam's options have no such key, so a host cannot spell one by accident; durability is `saveCall` /
// `initialImage` and nothing else (`C-16` items (ii)–(iii)).
//
// **ONE STORE PER HOST AND NEVER TWO IN ONE PROCESS** (`C-13`): this factory constructs on every call, so the
// boundary is the CALLER's — the app's boot constructs one, and the parity battery constructs one per process.
// **NOTHING HERE ADDS A STORE**: no module opens, owns or constructs one; the channel is the writer and a module sees
// the surface (`C-16`).
//
// The returned value is typed as `StoreSurface` — `C-16`'s fifteen-member, host-agnostic interface — so a consumer
// written against it never names the arm. The package's own `StoreInstance` satisfies it member for member; the
// assertion below is the seam's declaration of that fact and not a second shape.
import { storeCreate, type StoreConfig } from '@auspicion/provident-storeroom-js-wasm'

import type { StoreSurface } from './module-contract.js'

/** The journal length a realm store opens with when its host does not decide — `storeroom.ts`'s number, one arm over. */
export const DEFAULT_REALM_JOURNAL_LENGTH = 4096

/** What the seam hands the arm the host built: the cfg's own declared keys, minus `filePath`, which is absent by domain
 *  (`C-16` item (ii)). Every member is optional because the store's defaults are the empty sets and `mem`'s register. */
export interface RealmStoreOptions {
  readonly journalLength?: number
  readonly listeners?: StoreConfig['listeners']
  readonly constraints?: StoreConfig['constraints']
  /** The WHOLE of durability on this arm: one position, the store's own image text, and the store's verdict (`C-16`). */
  readonly saveCall?: StoreConfig['saveCall']
  /** The only seed, and `''` is refused; absence alone means *no seed* (`C-16` item (ii)). */
  readonly initialImage?: string
}

/**
 * **CONSTRUCT THE ONE REALM-HOSTED STORE** (`S-13b`): `bindings` is the value the package's own `initSync` answered —
 * the glue namespace, not the raw wasm exports. The package's `storeCreate` is the class test: it installs the
 * bindings first and refuses the raw `InitOutput` by name, so a first position that is not the bindings never reaches
 * a store (`D-340`, `FR-1`). The cfg is built with the arm's own three required keys and only the two durability keys
 * `C-16` declares; an option the caller did not supply is LEFT OUT rather than handed as `undefined`, because
 * supplied-and-absent are not the same call at this package's boundary.
 */
export function createRealmStore(bindings: unknown, options: RealmStoreOptions = {}): StoreSurface {
  let config: StoreConfig = {
    journalLength: options.journalLength ?? DEFAULT_REALM_JOURNAL_LENGTH,
    listeners: options.listeners ?? [],
    constraints: options.constraints ?? [],
  }
  // SUPPLIED IS NOT ABSENT (`C-16`): `saveCall` and `initialImage` join the cfg only where the caller named them.
  if (options.saveCall !== undefined) config = { ...config, saveCall: options.saveCall }
  if (options.initialImage !== undefined) config = { ...config, initialImage: options.initialImage }
  // **THE SURFACE'S ANSWER IS NORMALIZED TO OWN DATA MEMBERS** (`AN-47`): `initSync` answers the glue module's
  // namespace, whose members are own DATA properties in Node's native ESM but own ACCESSOR properties under a bundler
  // (esbuild's `__export` helper). The package's `isBindings` requires own data members, so a bundled host's namespace
  // is refused as "a Proxy" even though it is the package's own `initSync` answer. Copying the answer's own enumerable
  // members into a plain object is the same bindings with data properties; it reaches no package internal and adds no
  // class test. **THE PACKAGE FIX IS `AN-47`** (return a plain data object from `initSync`, or accept the accessor form).
  const plain =
    bindings !== null && typeof bindings === 'object'
      ? Object.fromEntries(Object.entries(bindings as Record<string, unknown>))
      : bindings
  return storeCreate(plain, config) as unknown as StoreSurface
}
