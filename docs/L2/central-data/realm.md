# L2 — `central-data` (realm): the second construction — the bindings, the cfg, and the one store a realm host owns

- **Layer:** L2 · **Module:** `central-data` · **Unit:** `modularity` (`S-13b`; the owning unit is `central-data-management`) · **Branch:** `main` · **Rev:** 5 — **`2.1.1` CLOSES `AN-47`** (`D-344`): `initSync` returns a plain data object and the seam's copy is removed. Rev 4 was **THE RENDERER IS THE HOST** (`D-343`): the Electron renderer constructs this store and the module client half's `ctx.store` is it; the main process keeps the profile store. Rev 3 was **LANDED AT `2.1.0`**: the bindings step the seam takes is not a package-surface export, so the seam has no lawful host and its implementation is withdrawn; this page is the design the feature request must enable. Rev 1 was **NEW: THE REALM ARM'S CONSTRUCTION, SPLIT BY OWNER** (`AN-15`'s grain, `D-338`): `interface.md` fixes the Node arm's five tools and their answers, and this page fixes the ONE factory by which a realm host stands the SAME store. It is a sibling page and not an appendix, because the arm's binding class, its cfg domain and its boundary are the seam's own.
- **Inputs:** `docs/L1/modularity.md` §1, §3 `S-13b`, §4 `C-13`/`C-16`, §6 `M-29`; `docs/L1/modularity-rows.md` §4 `C-16`; `docs/L2/module-system/interface.md` §11 and `src/shared/module-contract.ts` (`StoreSurface`); `docs/L2/module-channel/interface.md` §5; `@auspicion/provident-storeroom-js-wasm` 2.0.1's `index.d.ts`/`index.mjs`; `D-338`.
- **Write scope:** `docs/L2/central-data/` (brief §3); `src/shared/store-realm.ts` is this page's SUBJECT and is read-only at this layer (`D-3`) · **Status:** LANDED (`CH-71`, `D-344`): `2.1.1`'s entry publishes `initSync(input)` beside `storeCreate`, and it answers a **plain data object** of the glue namespace's exports — the seam's first position — while the package refuses the raw `InitOutput` by name. The seam and its batteries stand on the package surface and no file under `node_modules` is imported.

## 0. Scope

This page fixes **the realm arm's construction and nothing else**: one factory, its two positions, the class its first position admits, and the cfg keys its second position may carry. The store's FIFTEEN MEMBERS are `C-16`'s and `src/shared/module-contract.ts`'s (`interface.md` §2, §5), the channel that writes through them is `module-channel`'s, and the parity row that reads both hosts is `M-29`'s (§6). **NO MODULE CONSTRUCTS A STORE** and **NO SECOND STORE IS ADDED**: the realm host's store is the app's ONE store for that host, exactly as `createProfileStore`'s is for the Electron host (`C-13`'s one-store-per-app boundary).

## 1. The factory — `createRealmStore(bindings, options)`

- **TWO POSITIONS AND THE MODULE FIRST** (`C-16` item (i)): the arm's factory is `storeCreate(bindings, cfg)`, and the package instantiates nothing, loads no addon and reaches no filesystem. **THE HOST'S TWO ACTS ARE NAMED**: it imports the glue module and calls `initSync` with the `.wasm` bytes (or a compiled `WebAssembly.Module`), and it hands **the glue module** in as the first position. The seam then calls the package's `storeCreate(bindings, cfg)` once.
- **THE SEAM MINTS NO STORE OF ITS OWN**: it is the ONE construction site for the arm, so a second site is a review's red and not a reviewer's memory. Its result is typed `StoreSurface` — the fifteen-member interface `module-contract.ts` declares — so a consumer never names the arm.
- **THE CONSTRUCTION IS THE HOST'S ACT AND NO MODULE'S** (`C-16` item (i)): a module is handed the surface and never a factory; the factory's first position is the host's own instantiated module, and a first position that is not the glue namespace is refused at §2's class test.

- **THE ELECTRON RENDERER IS THE HOST** (`D-343`, the user's ruling): `src/renderer/renderer.ts` constructs the store at boot — the `.wasm` is inlined as base64 by the build (`--loader:.wasm=base64`), `initSync` answers the bindings, and `createRealmStore` constructs the store. **THE MODULE CLIENT HALF'S `ctx.store` IS THIS STORE**; the main process keeps the profile store, so the app has one store per host and the profile is never opened here (`filePath` absent).

## 2. The first position — the glue module's NAMESPACE, never `initSync`'s `InitOutput`

- **THE CLASS TEST IS MEASURED AND NOT ASSUMED** (`D-338`, `AN-44`): the object `initSync` RETURNS is the raw `InitOutput`; its `read`/`write` are the bare wasm exports, and they answer the unwrapped `[value, error, flag]` triples. The glue module's own `read`/`write` are the wrappers that take the value off the externref table. **BOTH OBJECTS CARRY A CALLABLE OWN `storeCreate`**, so the package's own `isBindings` admits both — the `InitOutput` constructs a store that reads and writes triples.
- **SO THE SEAM REFUSES THE `InitOutput` BY NAME**: its first check is an own data `initSync` function, which the `InitOutput` does not carry, and a refusal is a `TypeError` naming what the host must hand instead. **THE REFUSAL IS BEFORE ANY STORE EXISTS**, so the misbinding is a construction error and never a wrong answer at the write turn (`M-29` would otherwise have to discover it).
- **THE UPSTREAM HALF IS `AN-44`** (owner `@auspicion/provident-storeroom-js-wasm`): the arm's `isBindings` should refuse the `InitOutput`, or its declaration should name the namespace as the bindings and the `InitOutput` as not; this tree records the symptom and the proposed shape and patches nothing (`D-5`).

## 3. The second position — three required keys, two durability keys, and `filePath` ABSENT BY DOMAIN

- **THE THREE REQUIRED KEYS ARE THE ARM'S OWN** (`C-16` item (ii)): `journalLength` (a positive integer), `listeners` (an array, the empty one included) and `constraints` (an array). The seam defaults `journalLength` to `4096` — `storeroom.ts`'s number, one arm over — and the two collections to the empty set.
- **`filePath` IS NOT AN OPTION AND CANNOT BE SPELLED THROUGH THE SEAM**: the arm's declaration spells it `filePath?: never`, a construction supplying one is refused `FilePathUnreachable`, and the `file` tier then means *durable with no path*. The seam's options object has no such key, and a stray key is dropped before the cfg is built; `tests/integration/central-data/realm-seam.test.ts` `RS-2` asserts that no file appears at the caller's path.
- **DURABILITY IS `saveCall` AND `initialImage`, AND NOTHING ELSE**: `saveCall` is handed the store's own image text at a commit and answers the store's verdict; `initialImage` is the only seed, and `''` is refused. **SUPPLIED IS NOT ABSENT**: each joins the cfg only where the caller named it, because the two are not the same call at this package's boundary.

## 4. One store per host — the boundary the seam does not enforce for you

- **THE SEAM CONSTRUCTS ON EVERY CALL, SO THE CALLER OWNS THE BOUNDARY** (`C-13`, `D-338`): the app's boot constructs one, and the parity battery constructs one per PROCESS. **TWO STORES IN ONE PROCESS WOULD BE TWO AUTHORITIES OVER ONE PROFILE**, and the parity host makes that a thrown refusal at the second call rather than a promise.
- **THE ARM ITSELF ADDS NOTHING TO THE WIRE**: no ctx member, no sixth envelope arm, no second member on `S-12`'s wire and no `endpoints` figure moved. Under one realm there is no crossing at all; under two the message is the same DATA it is under one (`C-13`).

## 5. What this page does not own, said rather than implied

- **The surface** is `C-16`'s and `module-contract.ts`'s — fifteen members and nothing else; a member one host answers and the other refuses is `M-29`'s red by name, not a per-host contract.
- **The write turn** is `module-channel`'s (`S-11`, `D-311`): the channel is the writer, the receipt is the channel's, and the seam only constructs what it writes through.
- **The package's pin and its coupling** are `bundle-boot-seam`'s (`OWED-11`): the wasm sibling's pin tracks the `provident-storeroom` pin, and this tree adopted `2.2.0` with `D-349` (`2.2.0` answers `AN-49`: eleven typed receipt members, the runtime unmoved); the figure is the review's and never this page's.

## 6. The battery

- `tests/integration/central-data/realm-seam.test.ts` (`RS-1`…`RS-4`, unmarked and gating) reads the fifteen members against the Node census, a read/write round trip, the `filePath` absence, `saveCall`/`initialImage` durability, and the package's class refusal.
- `tests/e2e/module-parity/parity.test.ts` (`M-29`, `P-1`…`P-4`) boots the two hosts as two Node processes, one store each, and compares the same module source's three readings; the row's design is `docs/L3/module-channel/design.md` §11. Both batteries reach the bindings through the package's `initSync` and never name the glue file.
- **WHAT NEITHER MEASURES**: a browser realm's fetch/stream instantiation (the host's own act above `initSync`), the renderer bundle's inclusion of the glue, and the package's own wasm build — all upstream or `bundle-boot-seam`'s, and named so no green here reads as a claim about them.

## 7. Assumptions, each with the rejected alternative

| Assumption | Rejected alternative |
|---|---|
| The host instantiates the module and the seam constructs the store | the seam importing the `.wasm` bytes itself — rejected: `src/shared/` reaches no filesystem, and a browser realm has no `fs` |
| The glue module is the bindings class | the `InitOutput` is the bindings — rejected: its verbs answer triples (`AN-44`) |
| `filePath` is absent by domain | a `filePath` option the seam passes through — rejected: the arm's declaration refuses it and `C-16` makes it absent |
| The boundary is one store per host, enforced by the caller | the seam caching a singleton — rejected: a module or test could then smuggle a second authority |

```boundary-declared
{"unit":"modularity","layer":"L2","module":"central-data","writes":[{"path":"docs/L2/central-data/realm.md","d":"D-349","why":"the coupled pin statement moves to 2.2.0, the release that answers AN-49"}]}
```
