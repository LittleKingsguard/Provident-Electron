# L3 — `central-data` (realm): the seam, the bindings class, and the two arm differences that do not move the contract

- **Layer:** L3 · **Module:** `central-data` · **Unit:** `modularity` (`S-13b`; the owning unit is `central-data-management`) · **Branch:** `main` · **Rev:** 7 — **`2.2.0` ANSWERS `AN-49` AND THE COUPLED PIN MOVES** (`D-349`): eleven typed receipt members across the three pass-running records, **the runtime unmoved** (all non-enumerable own accessors; `S-1.1`/`S-1.2` read the same fifteen), so the seam, its construction and the parity do not move. Rev 6 was **`2.1.2` ANSWERS `AN-1` AND THE COUPLED PIN MOVES** (`D-348`): the all-synchronous delivered set now installs `returnedValues` through the Node arm's own synchronous installer, so a main half's direct return reaches the receipt; the seam, the surface and the parity do not move. Rev 5 was **`2.1.1` CLOSES `AN-47`** (`D-344`): `initSync` returns a plain data object and the seam's copy is removed. Rev 4 was **THE RENDERER IS THE HOST** (`D-343`): the store is constructed in `src/renderer/renderer.ts`, and the module client half's `ctx.store` is it. Rev 3 was **LANDED AT `2.1.0`** (`D-342`, `FR-1` answered): the package surface has no bindings step, so the seam's file and batteries are withdrawn and the map paths are `planned` again. Rev 1 was **NEW**: the realm construction's design, beside `design.md` (the Node arm's structure and operations). The interface is `docs/L2/central-data/realm.md`; `signatures.md` keeps the Node arm's signatures and this page declares no second surface.
- **Inputs:** `docs/L2/central-data/realm.md` §1–§7; `docs/L2/central-data/interface.md` §2/§5 (the fifteen members and the five routes); `docs/L1/modularity.md` §1/§4 `C-13`/`C-16`/§6 `M-29`; `@auspicion/provident-storeroom-js-wasm` 2.0.1's `index.mjs` (`storeCreate`), `src/entry/addon-slot.mjs` (`installAddon`, `dispatchTable`) and `src/entry/instance.mjs` (the shared body); `D-338`, `AN-44`.
- **Write scope:** `docs/L3/central-data/` (brief §3); `src/**` read-only at this layer (`D-3`) · **Status:** LANDED (`CH-71`, `D-342`): the package's entry exports `initSync(input)`, which answers the glue namespace, and `storeCreate` refuses the raw `InitOutput` by name; the seam and its batteries stand on the surface.

## 1. The file, and what lives in it

| File | What it holds | Cite |
|---|---|---|
| `src/shared/store-realm.ts` | `createRealmStore`, `RealmStoreOptions`, `DEFAULT_REALM_JOURNAL_LENGTH` — **the seam takes the package's `initSync` answer and adds no class test** | L2 `realm.md` §1–§4; `C-16`; `D-342` |
| `src/renderer/renderer.ts` | the renderer's host construction: the inlined `.wasm` → `initSync` → `createRealmStore`; the module client half's `ctx.store` is the store | `D-343`; `AN-47` |
| `tests/integration/central-data/realm-seam.test.ts` | `RS-1`…`RS-4`: the fifteen members, the round trip, `filePath`'s absence, durability, and the package's class refusal | L2 `realm.md` §6 |
| `tests/e2e/module-parity/` | `M-29`'s two boots and the three-reading comparison — `initSync` is the host's bindings step, and the `.wasm` bytes are its input | `docs/L3/module-channel/design.md` §11 |

- **NO `node:` SPECIFIER, NO `electron` AND NO FILESYSTEM REACH IN THE SEAM**: the host instantiates the `.wasm` module and hands the glue module in; the seam imports only the arm's package and the contract's `StoreSurface` type. **`src/shared/` IS THE ONE PLACE BOTH HOSTS CAN REACH**, which is why the factory is there and not under `src/main/`.
- **NO SECOND SURFACE AND NO SECOND CFG TYPE**: `RealmStoreOptions` takes `StoreConfig`'s own members by indexed type, so a package rename reaches the seam and not a re-spelling. `filePath` is not a member of the options, so the arm's `never` is a compile-time fact and the stray-key drop is a runtime one.

- **`2.1.1` ANSWERS `AN-47`** (`D-344`): `initSync` returns a **plain data object** of the glue namespace's exports, so a bundled host passes it back unchanged; the seam no longer copies it and adds no class test. **THE RENDERER'S SECOND STORE** (`D-343`) is the app's; the main process keeps the profile store.

## 2. The construction — pseudocode

```
createRealmStore(bindings, options):
  if not (bindings is an object with an OWN DATA `initSync` function):
      throw TypeError("the bindings are the glue module's NAMESPACE, not the `InitOutput` …")
  cfg = { journalLength: options.journalLength ?? 4096,
          listeners: options.listeners ?? [],
          constraints: options.constraints ?? [] }
  if options.saveCall is supplied:      cfg = { ...cfg, saveCall: options.saveCall }
  if options.initialImage is supplied: cfg = { ...cfg, initialImage: options.initialImage }
  return storeCreate(bindings, cfg) as StoreSurface
```

- **THE ORDER IS THE CLAUSE**: the bindings class is decided BEFORE any cfg key is read, so a wrong first position is the class refusal and never a construction that half-reads the caller's options. The package then installs the bindings through its one setter and runs the shared body; the seam decides nothing the package decides (`index.mjs`'s `storeCreate`).
- **THE RETURN IS THE PACKAGE'S OWN INSTANCE**, cast once to `StoreSurface`. The cast is the seam's declaration that the arm satisfies `C-16`'s interface member for member; it is not a second shape and it adds no member.

## 3. The measured trap — the namespace and the `InitOutput` are not the same bindings

- **THE TRAP THE `2.1.0` SURFACE CLOSES** (`AN-44` → `FR-1`; `D-342`): `initSync` answers the `InitOutput`; `storeCreate(initOutput, cfg)` **constructs** — the package's `isBindings` sees the `InitOutput`'s own callable `storeCreate` — and the resulting store's `read(['p'])` answers `[0, 1033, 1]`, an unwrapped triple, while `write` reaches `instance.mjs`'s `answer.watched` and throws `TypeError`. The same call with the glue MODULE answers `{a: 1}` and a full write record.
- **THE ROOT CAUSE IN THE ARM'S OWN SHAPE**: the package's `dispatchTable` wraps the module's free entries directly (`handleFirstEntry` prepends the store index and returns whatever the entry returned); on the wasm arm the generated glue module's named exports are the wrappers that take the externref-table value, while the `InitOutput`'s members are the raw `(a,b,c) => [number,number,number]` functions. The table is indifferent to which object it wrapped, so the class test is the only place the two can be told apart.
- **THE FIX LANDED AT `2.1.0`**: `initSync` is the entry's published bindings step, and `storeCreate` refuses the raw `InitOutput` by name (`isRawInitOutput`). The seam adds no second class test; the package's refusal is the class test (`D-342`).

## 4. Two arm differences the contract does not move

- **THE RECEIPT'S TWO MAPS ARE A `Map` ON ONE ARM AND A PLAIN OBJECT ON THE OTHER** (`returnedValues`, `bodyFailures`; measured): the Node addon's are non-enumerable getters over a `Map`, the wasm facade's are non-enumerable own properties over a plain object keyed by the handle. **THE CHANNEL'S `readMap` READS BOTH**, and `M-29` asserts the composed entries are equal; the difference is an arm's carrier and not a contract member, because `C-16`'s surface is the fifteen verbs and the receipt is the channel's datum.
- **THE `structuredClone` CLASS INSTRUMENT IS THE ARM'S PROBE, NOT A CONTRACT MEMBER**: the wasm entry installs a clone-based `isProxyOf` (`D-156`), so a value a `Proxy` cannot clone is refused before any trap runs. The seam neither reads nor re-implements it; the arm's declaration and the package's own battery own it.
- **THE ARM'S VERSION-MISMATCH ARM IS UNREACHABLE BY CONSTRUCTION**: there is no `package.json` on the injected arm to compare, so the load path has no version to read. `C-11`'s accessor stays the APPLICATION-version authority and is not widened (`OWED-11`).

## 5. The boundary

- **ONE STORE PER HOST**: the seam constructs on every call, so the app's boot and each parity process construct exactly once. `tests/e2e/module-parity/host.ts` throws on a second call in one process, and `P-1` reads `constructed === 1` for both arms. **TWO PROCESSES, NOT TWO STORES IN ONE**, is what makes the parity a reading about hosts rather than about two objects in a test.
- **THE PARITY HOST IS A NODE-PROCESS BOOT**: it builds no `BrowserWindow`, holds no app profile, and takes the host-wide live-boot lock only so its spawn does not contend with a live app battery (`D-94`). The main arm's scratch profile is created exclusively at construction and removed with its directory; the realm arm's directory is bookkeeping and no store byte touches it.

## 6. The battery, and what it does not measure

- `RS-1`…`RS-4` (integration, gating) and `P-1`…`P-4` (`tests/e2e/module-parity/`, gating) are the two halves. **THE FIRST READS THE SEAM; THE SECOND READS THE PARITY** — a green on the seam says nothing about the second host's write turn, and a green on the parity does not re-derive the cfg's domain. Both reach the bindings through `initSync` and never name the glue file.
- **NOT MEASURED, EACH WITH ITS OWNER**: a browser realm's fetch/stream instantiation (the host's own act above `initSync`, and `bundle-boot-seam`'s when the renderer build names it); the renderer bundle's inclusion of the glue module; the package's own wasm build and its declaration; and the app's live boot on the realm arm, which no Electron leg takes (`C-13`'s deployment choice, not a co-residency).

```boundary-declared
{"unit":"modularity","layer":"L3","module":"central-data","writes":[{"path":"docs/L3/central-data/realm.md","d":"D-349","why":"rev 7 - 2.2.0 answers AN-49; the coupled pin moves and the seam is unchanged"},{"path":"package.json","d":"D-349","why":"provident-storeroom and the wasm sibling move to ^2.2.0 (the coupling rule)","by":"L4"},{"path":"package-lock.json","d":"D-349","why":"the lock resolves 2.2.0 on both arms","by":"L4"},{"path":"tests/storeroom-surface.test.ts","d":"D-349","why":"S-1.3's pin literal moves to ^2.2.0 with AN-49's answer as its reason; the runtime census is the compliance check","by":"L4"},{"path":"demo/pane-drag-demo/demo.mjs","d":"D-349","why":"the build product is regenerated after package.json moved (D-118)","by":"L4"}]}
```
