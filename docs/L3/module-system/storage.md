# L3 — `module-system` (storage): the table, the jail, and the two reads that keep a path inside its root

- **Layer:** L3 · **Module:** `module-system` · **Unit:** `modularity` · **Branch:** `main` · **Rev:** 2 — **THE CLIENT ROUTE** (`D-426`): `src/renderer/module-channel-client.ts`'s `eventStorage` dispatches one `provident.storage` event per verb on a per-request `replyTo`, and `src/main/module-channel/index.ts` executes it against `storageFor(module)` — the executor's live table read by name. **The table, its gate and its guard do not move.** **Rev 1 — the structure `C-18` orders** (`D-403`; the design is `docs/L2/module-system/storage.md` rev 1)
- **Inputs:** `docs/L1/modularity-rows.md` §4 `C-18`, `docs/L2/module-system/storage.md` §1–§8, `src/shared/module-contract.ts`'s `StorageHandle`, and `src/main/modules/services.ts` (the door this one is the sibling of)
- **Write scope:** `docs/L3/module-system/` (brief §3); `src/**` read-only at this layer (D-3) · **Status:** LANDED — the table, the admission, the activation wiring and the battery are on the tree.

## 1. The shape, in five names

- **`declaredStorage(capabilities)`** — the manifest's `capabilities.storage` read structurally and in order: the ONE reader both the table and admission use, so a name cannot be judged one way and placed another.
- **`storageTable(capabilities, {root, module})`** — built by the HOST (`ModuleHost.storageFor`), one per activation. A `Map`
  from the declared NAME to the absolute base `<root>/modules/<module>/<name>`; `names` is its key list; `close()` sets the
  closed flag. **THE ABSENT ARM IS `src/shared/storage-door.ts`'s** (`unavailableStorageTable`): a realm with no storage host
  keeps the names and places nothing, and every verb answers `storage-unavailable` (`D-129`'s absence, not an inert member).
- **`jail(path)`** — the GRAMMAR read, pure and exported: `''` is the root (a listing argument only), otherwise one to
  `STORAGE_DEPTH_LIMIT` segments of `[A-Za-z0-9][A-Za-z0-9._-]*` and at most `STORAGE_SEGMENT_LIMIT` characters. A leading
  dot is refused by the pattern, which is why `.` and `..` need no second rule. `null` is "not a path this door reads".
- **`contained(rootReal, target)`** — the RESOLUTION read: walk from the target to its deepest existing ancestor, `realpath`
  it, and require equality with the root's real path or a `root + sep` prefix. **Segment-boundary-safe** (`/a/bc` is not under
  `/a/b`), and it is what makes a symlink whose target lies outside the root a refusal rather than an escape.
- **`handle(name)`** — the `StorageHandle`: the gate, the guard, and four verbs. **The gate runs before the disk** — an
  undeclared name is `storage-unknown` and a closed table `storage-withdrawn`, neither reaching a path or an fs call.

## 2. The two reads, in order, per verb

1. **GATE** (`known`, `closed`) → a `Refusal` or nothing.
2. **GUARD** — `jail(path)` → a `Refusal` (`storage-path-refused`); the root is created and `realpath`-ed on first use (cached);
   `join(rootReal, ...segments)`; `contained(rootReal, abs)` → a `Refusal` when the resolution leaves the root.
3. **THE VERB** — `readFile` (ENOENT → `text: null`), `writeFile` (after `mkdir` of the parent and a **second** containment
   read, so a link planted between the reads is not followed), `readdir` (ENOENT → `[]`, and the listing bound), `lstat` then
   `rm` (ENOENT → `removed: false`). **ANY OTHER FS ERROR IS `storage-failed`**, its subject a digest of the path — the host's
   absolute path never reaches a module's refusal.

## 3. The wiring, and where each piece stands

- **`src/main/modules/storage.ts`** — the table, the jail and the bounds (`STORAGE_FILE_LIMIT`, `STORAGE_SEGMENT_LIMIT`,
  `STORAGE_DEPTH_LIMIT`, `STORAGE_LIST_LIMIT`). **IT IS IMPORTED BY `main.ts` ALONE**: `src/shared/storage-door.ts` holds the
  declaration reader (`storageNames`) and the absent arm, because **THE ACTIVATION GRAPH REACHES THE RENDERER'S BUNDLE**
  (measured: `src/renderer/realm-tabs.ts` imports a value from `src/main/tabs-record/index.ts`, which imports `compileSource`
  from `activate`) and a `node:fs` import there breaks the browser build — the demo's and the app's, both measured failing
  before the split.
- **`activate`** ASKS THE HOST (`host.storageFor?.(manifest)`) BESIDE the service table, before the entry runs — so
  `ctx.storage(name)` resolves from the module's own body — falls back to the pure absent arm, and hands it as the ctx's
  `storage` member. The `ActiveRecord` carries it.
- **`withdraw`** runs `services.abort()` and then `record.storage.close()`: the two door inverses are adjacent, and neither is
  the store teardown's (`S-23`).
- **`admitStorage`** is one of the install gate's checks (`src/main/modules/index.ts`'s list beside `admitServices`): a bad or
  duplicate name refuses the whole manifest `storage-malformed`, so a rejected module places no directory.
- **`main.ts`** gives the host its factory: `storageFor: (manifest) => storageTable(manifest.capabilities, { root:
  app.getPath('userData'), module: manifest.name })`. **IT IS OPTIONAL ON `ModuleHost`**, so a node fixture activates without a
  disk.

## 4. The file layout, and the one figure it derives from

```
<userData>/modules/<module>/<declared name>/<...jailed segments...>
```

**THE MODULE SEGMENT IS THE MANIFEST'S OWN NAME**, which the grammar already constrains (no `.`, no `:`), and the declared
name is checked against the same pattern here and at admission. **NO OTHER FIGURE IS DERIVED**: the body bound, the depth and
the listing bound are constants of the door, and a declaration that wanted a different one would be a second authority.

## 5. The battery — `tests/integration/module-system/storage.test.ts`, seven rows

`ST-1` the round trip and the layout; `ST-2` the allow-list and the rootless host; `ST-3` the jail, the symlink and a lawful
path in the same table; `ST-4` the byte bound, exact on both sides; `ST-5` the inverse (access ends, data stands); `ST-6`
admission's three refusals by name; `ST-7` the ctx door and `withdraw`. **UNMARKED AND GATING** (`D-40`), and **every row
drives the REAL table against a REAL temporary directory** — no mock of the fs.

## 6. What no row here can see

- **The app's own userData path**: `main.ts` hands it and no module row boots Electron; the layout row above is the door's,
  not the app's (brief §6, `D-27`).
- **A module writing through a REAL boot**: `ST-7` drives `activate`/`withdraw` over a stub host, which is the activation's
  grain and not a boot's.
- **The client half**: it has no storage member, so no realm route exists to see.

## 7. Assumptions, each with the alternative it rejected

- **`ASM-MS-ST5` — `realpath` containment on the deepest existing ancestor, twice on a write.** Rejected: a single string
  prefix test (a symlink escape), and refusing only the literal `..`/`.` (spellings the pattern must catch anyway).
- **`ASM-MS-ST6` — the failure subject is a digest, never the absolute path.** Rejected: naming the host path in a refusal a module can read, which would leak the host's layout into the module surface.
- **`ASM-MS-ST7` — the HOST builds the table and the activation only asks for it.** Rejected: `activation.ts` importing the
  node door (it broke the browser bundle), and a lazy build at the first call (a declaration the manifest never carried could
  reach the disk if the name matched a directory).

```boundary-declared
{"unit":"modularity","layer":"L3","module":"module-system","writes":[{"path":"docs/L3/module-system/storage.md","d":"D-426","why":"rev 2: the client route, eventStorage and storageFor"}]}
```
