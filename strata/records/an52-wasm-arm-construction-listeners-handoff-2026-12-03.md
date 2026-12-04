# `AN-52` — the wasm arm's `cfg.listeners` are adopted but never fire: construction-time delivery on the browser arm

- **To:** `@auspicion/provident-storeroom-js-wasm` (owner: the wasm arm) · **Version read:** 2.2.0 (lock 2.2.0)
- **From:** the `modularity` unit, `Provident-Electron` · **Filed:** 2026-12-03 · **Status:** **ANSWERED at `2.2.1`** (`D-428`; the owner took shape (a): construction adoption now delivers exactly as the Node arm's does). Measured on the real arm: a construction entry at `['zones']` answers `sunk [['zones']]`, where 2.2.0 answered nothing. **The host integrates it**: both pins move `^2.2.1`, the realm deliveries are adopted in `cfg.listeners`, and the post-construction `listen`+`register` workaround (the §7 paragraph below) RETIRES.
- **Authority in this tree:** `AN-52` (`strata/records/modularity-cleanup.md` §3), `D-359` (the realm view record and its workaround), `D-342`/`FR-1` (the arm's bindings step), and `src/renderer/realm-view.ts` (the host's `listen` + `register` route)

## 1. The need, in one sentence

**A host that constructs a realm store with `cfg.listeners` must receive the deliveries those entries name, exactly as the Node arm's `createProfileStore` does** — otherwise the construction's own creation repairs land in a store whose subscribers never hear them, and the host must register every entry a second time by hand.

## 2. The surface, as published

`StoreConfig` (`index.d.ts`) declares three construction keys this tree uses:

| Key | Declared meaning | Node arm (`provident-storeroom` 2.2.0) | Wasm arm (`@auspicion/provident-storeroom-js-wasm` 2.2.0) |
|---|---|---|---|
| `listeners` | `{ address, handle, listener }[]`, adopted at construction | **fires** — a leaf write at a watched address delivers to the adopted entry | **adopted and inert** — the entry is registered, and no delivery follows |
| `constraints` | `{ address, id, constraint }[]`, registered at construction | fires | fires (measured; the creation repairs run) |
| `saveCall` | the image's outbound route | n/a | fires (the image is written) |

`constraints` and `saveCall` working while `listeners` does not is the asymmetry that makes this a defect rather than a design choice: the construction path can run a repair through the store's own write route (so the store is live at that instant), but the adopted listeners are never armed.

## 3. Symptom (measured on 2.2.0)

With the arm's own `storeCreate(bindings, cfg)`:

```
cfg.listeners = [{ address: ['zones'], handle: 'h', listener: (address) => { sunk.push(address) } }]
store.write(['zones','top','size'], 'mem', 40)
// measured: sunk === []           — the adopted listener never fired
store.listen('h2', [['zones']]); store.register('h2', listener)
store.write(['zones','top','size'], 'mem', 41)
// measured: sunk === [['zones','top','size']]  — the post-construction pair fires the identical entry
```

The Node arm, handed the same `listeners` entry at construction, delivers the first write.

## 4. Reproduction in this tree

`src/renderer/realm-view.ts` builds `createRealmViewPlan()`, whose `delivery.entries` are the realm view's own listener declarations; `renderer.ts` passes them as `constraints`/`listeners` to `createRealmStore`. With only `cfg.listeners`, a zone/theme/drag write never repaints the realm view record. The plan therefore **registers the entries after the store stands**:

```ts
for (const entry of delivery.entries) {
  store.listen(entry.handle, [entry.address])
  store.register(entry.handle, entry.listener as never)
}
```

That works — and it is the workaround, not the contract.

## 5. Suspected cause

The wasm glue's construction path places the entries in its listener registry (so `constraints()`/`listen` see them) but never arms the delivery — either it skips the arming step entirely, or it arms before the address table and the store's watchers stand, so the arm's later initialisation replaces the armed state. The Node arm performs the same registration and then arms after its initialisation; the wasm arm's order (or its absence of the arm) is the difference.

## 6. Proposed fix shapes, in the order this tree would take them

- **(a) Make `cfg.listeners` deliver on the wasm arm exactly as the Node arm's does.** The construction's entries are armed after the address table stands, and a leaf write at a watched address delivers. This is the parity `M-29` already asserts for the other fourteen members.
- **(b) Declare the construction adoption ABSENT and document `listen` + `register` as the only route.** Then `StoreConfig.listeners` on this arm is documented as *"accepted for parity and not armed"* (or removed from the arm's cfg), and this tree's post-construction pair becomes the declared route rather than a workaround. **A declaration is a valid answer**: the corpus's precedent is `C-16`'s `filePath?: never` — an absent member declared absent is honest, and a member that silently does nothing is not.

**Either answer closes `AN-52`.** Shape (a) is the parity the two arms are otherwise built on; shape (b) is the smaller change and matches how `filePath` is already handled.

## 7. What this tree does meanwhile, and why nothing is blocked

- The workaround is **named at its site and in `D-359`**: `realm-view.ts` registers the delivery's entries post-construction; the realm view, the realm tab record and the module panes' second instant all work through it.
- **No package is modified** (`D-5`): the tree pins `^2.2.0` and waits.
- **No row in this tree depends on the inert path**: a test that constructed a store with `cfg.listeners` and asserted delivery would be a row this unit cannot green, so none is written — the measurement above is the evidence, taken by hand.

## 8. What is asked

One of §6's two shapes, in either arm's next MINOR:

- **(a)** `cfg.listeners` on the wasm arm delivers as the Node arm's does; or
- **(b)** the arm declares construction adoption absent, and its `StoreConfig.listeners` documentation says so.

Until then, `AN-52` stands upstream-owned; the row is `strata/records/modularity-cleanup.md` §3, the workaround is `D-359`, and the handoff is this page.
