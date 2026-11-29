// src/shared/store-realm.ts — THE REALM SEAM: `central-data`'s SECOND CONSTRUCTION, over the WebAssembly arm
// (`L1` §4 `C-13`/`C-16`, §3 `S-13b`, §6 `M-29`; `D-338`).
//
// WHAT THIS FILE IS, IN ONE SENTENCE: the ONE place a realm-hosted store is constructed, so the same module source,
// the same two-half listener and the same `{turn, entries}` message run against it exactly as against the Node addon.
//
// **THE HOST INSTANTIATES; THIS FILE CONSTRUCTS.** The wasm arm's factory is `storeCreate(bindings, cfg)` — two
// positions, the module FIRST — so the package instantiates nothing, loads no addon and reaches no filesystem
// (`C-16` item (i)). The HOST calls the glue module's `initSync` with the `.wasm` bytes and hands THE GLUE MODULE'S
// NAMESPACE in as `bindings`. **IT IS THE NAMESPACE AND NOT THE `InitOutput`** (`D-338`; `AN-44`): the object
// `initSync` RETURNS carries the RAW wasm exports, whose `read`/`write` answer the unwrapped `[value, error, flag]`
// triples; the glue module's own `read`/`write` are the wrappers that take the value off the externref table, and the
// package's `isBindings` admits BOTH (each carries a callable own `storeCreate`). So this seam refuses the `InitOutput`
// by name rather than constructing a store whose verbs answer triples — the reading `M-29` would otherwise have to
// discover at the write turn.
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

/** **THE GLUE MODULE'S NAMESPACE, AND THE ONE MEMBER THIS SEAM READS TO TELL IT FROM THE `InitOutput`** — the glue's
 *  own initializer. The `InitOutput` has no `initSync`; it is the raw exports and is not the bindings (`AN-44`). */
function isGlueNamespace(value: unknown): value is { readonly initSync: (...passed: readonly unknown[]) => unknown } {
  if (value === null || typeof value !== 'object') return false
  const descriptor = Object.getOwnPropertyDescriptor(value, 'initSync')
  return descriptor !== undefined && Object.hasOwn(descriptor, 'value') && typeof descriptor.value === 'function'
}

/**
 * **CONSTRUCT THE ONE REALM-HOSTED STORE** (`S-13b`): `bindings` is the glue module's namespace, after the host has
 * called its `initSync` with the `.wasm` bytes. The cfg is built with the arm's own three required keys and only the
 * two durability keys `C-16` declares; an option the caller did not supply is LEFT OUT rather than handed as
 * `undefined`, because supplied-and-absent are not the same call at this package's boundary.
 *
 * A first position that is not the glue namespace is refused with a `TypeError` naming what was handed and what the
 * host must hand instead — the arm's own class, at the seam, before any store exists.
 */
export function createRealmStore(bindings: unknown, options: RealmStoreOptions = {}): StoreSurface {
  if (!isGlueNamespace(bindings)) {
    throw new TypeError(
      'createRealmStore: the bindings are the glue module\'s NAMESPACE (the module object, whose own read/write wrap ' +
        'the wasm exports), not the `InitOutput` that `initSync` returns (whose verbs answer raw triples); call ' +
        '`initSync({ module: bytes })` and hand the glue MODULE in (D-338, AN-44)',
    )
  }
  let config: StoreConfig = {
    journalLength: options.journalLength ?? DEFAULT_REALM_JOURNAL_LENGTH,
    listeners: options.listeners ?? [],
    constraints: options.constraints ?? [],
  }
  // SUPPLIED IS NOT ABSENT (`C-16`): `saveCall` and `initialImage` join the cfg only where the caller named them.
  if (options.saveCall !== undefined) config = { ...config, saveCall: options.saveCall }
  if (options.initialImage !== undefined) config = { ...config, initialImage: options.initialImage }
  return storeCreate(bindings, config) as unknown as StoreSurface
}
