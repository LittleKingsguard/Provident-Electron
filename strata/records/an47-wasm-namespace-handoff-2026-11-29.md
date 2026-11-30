# `AN-47` — `initSync`'s answer is a module namespace, and a bundled host's `storeCreate` refuses it

- **To:** `@auspicion/provident-storeroom-js-wasm` (owner) · **Version read:** 2.1.0 (lock 2.1.0)
- **From:** the `modularity` unit, `Provident-Electron` · **Filed:** 2026-11-29 · **Status:** OPEN — upstream defect, not a missing surface
- **Authority in this tree:** `D-343` (the renderer's second store), `AN-47` in `strata/records/modularity-cleanup.md`; `FR-1`'s handoff (`strata/records/fr1-wasm-bindings-handoff-2026-11-29.md`) is answered and this is its first follow-up.

## 1. The need

`FR-1` added `initSync(input)` to the arm's entry. It answers **the glue module's namespace**, which is the first position
`storeCreate(bindings, cfg)` takes. The package's `isBindings` then reads that answer:

```js
// addon-slot.mjs
function isBindings(module) {
  return module !== null && typeof module === 'object'
    && typeof ownMember(module, 'storeCreate') === 'function'
    && typeof ownMember(module, 'initSync') === 'function'
}
function ownMember(value, name) {
  const descriptor = Object.getOwnPropertyDescriptor(value, name)
  return descriptor !== undefined && Object.hasOwn(descriptor, 'value') ? descriptor.value : undefined
}
```

`ownMember` is deliberately **own data only** (`D-35`): an accessor on `Object.prototype` cannot answer a member. The
native ESM namespace's exports are own **data** properties, so the Node host passes. **Under a bundler they are not.**

## 2. Symptom (measured in the Electron renderer's esbuild bundle)

The renderer's second store (`D-343`) calls the package surface:

```js
const realmModule = await import('.../storeroom_js_binding_bg.wasm')
const bindings = initSync({ module: Uint8Array.from(atob(realmModule.default), …) })
const store = storeCreate(bindings, { journalLength: 4096 })
```

The renderer console answers:

```
Uncaught (in promise) TypeError: storeCreate: the injected bindings are a Proxy,
and the first position is the WebAssembly module's own namespace object
```

The object is the package's own `initSync` answer. In the bundle it is esbuild's `storeroom_js_binding_exports`, whose
`storeCreate`/`initSync` members are **own accessor properties** created by esbuild's `__export` helper. `ownMember`
returns `undefined` for each, `isBindings` is false, and `storeCreate` refuses. The raw `InitOutput`'s class instrument
(`structuredClone` probe) also refuses a module namespace; the message names a Proxy because the class spelling is the
arm's.

**The Node parity passes** (`M-29`): the native namespace has data properties. The failure is specific to the bundled
host, which is the host the second store runs in.

## 3. Reproduction

1. Bundle a consumer that imports `initSync` from the package's entry with esbuild (`--platform=browser`), with the
   `.wasm` supplied as bytes.
2. Call `initSync({ module: bytes })`, then `storeCreate(bindings, { journalLength, listeners: [], constraints: [] })`.
3. The construction refuses as above. The same calls in native Node succeed.

A minimal Node proof of the class test is:

```js
const accessor = Object.create(null, {
  storeCreate: { get: () => () => ({}), enumerable: true },
  initSync: { get: () => () => ({}), enumerable: true },
})
storeCreate(accessor, cfg) // refused
```

## 4. Suspected cause

`initSync` returns `GLUE` — the module namespace — and the answer's members are data properties only in the native
loader. esbuild's `__export` defines **getters**; the package's `ownMember` requires an own data descriptor. The two
facts are individually correct; together they make the package refuse its own surface's answer in a bundled host.

## 5. Proposed fix

**Preferred:** `initSync` returns a **plain data object** whose own members are the glue namespace's functions, e.g.

```js
export function initSync(input) {
  GLUE.initSync(input)
  return Object.fromEntries(Object.entries(GLUE))
}
```

The object is the same bindings, with own data members; the package's class test accepts it; the Node host is unchanged.
**Alternative:** `isBindings` accepts an accessor's own value (read the getter). That weakens `D-35`'s no-accessor rule,
which exists for security, so the plain data object is the smaller change.

**Not a fix:** a host-side copy. This tree does one (`createRealmStore` copies the answer with
`Object.fromEntries(Object.entries(bindings))`) because the renderer must run now; it is an adaptation, not the package's
answer, and every bundled consumer would have to repeat it.

## 6. Acceptance

A consumer can, from a **bundled** host:

1. `import { initSync, storeCreate } from '@auspicion/provident-storeroom-js-wasm'`;
2. `const bindings = initSync({ module: bytes })` and pass it to `storeCreate` **without a host-side copy**;
3. construct one store, read a value, write a record — the fifteen members, the declared returns;
4. pass the raw `InitOutput` and be refused **by name**, at construction.

## 7. What this tree has done, and what it will do on receipt

- **Done (`D-343`, `CH-73`):** the renderer's second store calls the surface and **normalizes** the answer to own data
  members in `src/shared/store-realm.ts`; the module client half's `ctx.store` is the store; the package is pinned at
  `2.1.0`; no deep import stands.
- **On receipt:** remove the normalization from `createRealmStore`; the renderer and the parity then call the surface
  and pass its answer unchanged. No other consumer changes.

## 8. D-5's four fields, in one table

| Field | Content |
|---|---|
| **Symptom** | a bundled host's `initSync` answer has accessor members, and `storeCreate` refuses it as *"a Proxy"*; the native Node host passes |
| **Reproduction** | §2's renderer call; §3's accessor-object proof; the esbuild bundle |
| **Suspected cause** | `initSync` returns the module namespace; esbuild's `__export` gives getters; `ownMember` requires own data members |
| **Proposed fix** | `initSync` returns a plain data object of the namespace's own members (preferred), or `isBindings` accepts accessor values |
