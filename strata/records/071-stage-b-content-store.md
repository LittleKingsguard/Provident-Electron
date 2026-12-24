# Stage B-1 of the 0.7.0 parity union — the content store behind the eleventh door

**Status:** LANDED (implementation; B-2, the sanitized projection, remains; `0.7.0` is open) · **Date:** 2026-12-24 ·
**Source:** the operator's *"Full 0.7.0 in one unit"* on `D-632`/`D-633`.

## What landed

**`src/main/content-store/index.ts`** — one store under `<userData>/content`, the host's, built before the first activation
and handed to every main half through `ModuleHost.contentFor`. It implements the census's three ports and one host-only
seam:

| Surface | Answers |
|---|---|
| `ContentDoor` (`ctx.content`) | `listUnits`, `readUnit`, `writeUnit`, `setPresentation`, `putAsset`, `listAssets` — bound to the module, stamping `sourceModule`, reading only its own units |
| `ContentAssetStorePort` | the same verbs with a caller context, plus `readPresentation`, `readAsset`, `withdrawAsset` |
| `PublicContentProviderPort` | `listPublishedUnits`, `readPublishedUnit`, `readPublicPresentation`, `listPublicAssets` — the visibility gate's one home |
| `putGraph(unitId, graph, context)` | **not a canonical port**: the seam `pushGraph` ingestion will call at Stage C; until then the host (and a battery) reaches it directly |

**The layout** is the canonical one: `units/<unitId>/unit.json`, `presentation/<unitId>.json`,
`assets/<unitId>/index.json`, `assets/<unitId>/blobs/<sha256>`, `quarantine/`, `journal.jsonl`. Nothing is placed outside
`content/`, and `module-storage` stays text-only.

**The five guarantees**, each a refusal by name: the jail (`content-store-path-refused`; relative, dot-free,
segment/depth/byte-bounded, contained by real path), the bounds (`-body-refused`, `-limit-refused`, `-type-refused`,
`-malformed`, `public-slug-refused`, `public-presentation-refused`), the digest (sha256 of canonical JSON for a unit's
`contentHash`, sha256 of the bytes for an asset, one blob per digest), the write (temp + fsync + rename + best-effort
directory fsync), and the record (one canonical `FileAccessEvent` per mutation, appended, ringed at
`fileAccess.logMaxEntries` with `fileAccess.maxEventBytes` per row, compacted only when the ring is reached — an
append-then-compact journal, not an O(n²) rewrite).

**The reconstruction** reads the tree at boot, rebuilds the index, and **quarantines** (moves, never deletes) a unit whose
file will not parse or whose `contentHash` no longer matches its graph; the unit then reads `content-store-unknown`.

**Containment without a `DoorAuthority`** (`D-633`'s correction): a module's door lists and reads only units whose
`sourceModule` is that module, and another module's unit answers `content-store-unknown` — the surface never confirms a
draft exists. The public provider answers a hidden unit with the **same** `content-store-unknown` as an absent one.

**The census gained one bounds group**: `fileAccess` (seven canonical bounds) is in `ASTRAL_LIMITS`, and `AC-4` now reads
ten groups with the journal's own figures pinned.

## Rows

`tests/integration/content-store/store.test.ts`, new and gating, eight rows over a real temporary directory:

- **CS-1** a unit round-trips — metadata, graph, presentation and assets land where the layout says, the door stamps the
  module, the store owns version and hash, and the provider answers by slug once the unit is published;
- **CS-2** the jail refuses `..`, an absolute path, a backslash, a NUL, a 300-byte segment, a 17-segment path and the empty
  path, and nothing is written;
- **CS-3** the bounds and the version CAS — oversize body, bad content type, oversize metadata, a stale `expectedVersion`, a
  wrong next version, a duplicate slug and a malformed slug;
- **CS-4** the visibility gate — guest/public, authenticated viewer/authenticated, a draft never public, and a claimed
  viewer without its ref is `auth-required`;
- **CS-5** one blob per digest, a replacement taking its own, a shared blob surviving its sibling's withdrawal and an
  orphan leaving with the record;
- **CS-6** the reconstruction quarantines a tampered unit (moved, never deleted) and a second pass over a healthy tree
  repairs without quarantining;
- **CS-7** the journal carries the canonical members, the ring bound, and no host path;
- **CS-8** a module's entry reaches the host's store through `ctx.content`, and a second module's door sees nothing.

## Two instruments re-derived, by name

- `tests/gesture-session.test.ts` `F-9(b)` — its declared-sibling list gains `src/main/content-store/` and
  `src/main/content-store/index.ts` (the untracked-directory and tracked spellings), so a `src/main/**` path it does not
  name still fails the row.
- `tests/theme.test.ts` `X-5` — the store's presentation validator judges the canonical `themeTokens` field, so its path
  joins the exempt set for the `theme` token only; the unexempted machinery sweep still reads zero.

## What remains in Stage B

**B-2, the sanitized public projection**: `createPublicProjection`-equivalent — a unit's authored graph plus its
`PublicPresentationConfig` rendered to chrome-less HTML through the same sanitizer the app's render path uses, refusing
`public-presentation-refused`, with no four-zone shell, no tabs, no menus and no operator DOM. It is the next landing.

## Gates at this landing

- `npm run typecheck` — clean. `npm run typecheck:tests` — clean.
- `npm run build` — OK; `check-published-types` still reads 7 declaration files / 9 relative imports / 77 names.
- The demo bundle's `--check` reads CURRENT (119 inputs).
- Suite reading: taken after the commit and stated in the commit's own record line.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"src/main/content-store/index.ts","d":"D-634","why":"D-634: the store, its three ports, the graph seam, the journal and the reconstruction"},
{"path":"src/main/main.ts","d":"D-634","why":"D-634: the store built at boot, its reconstruction started, and the door handed to every main half"},
{"path":"src/shared/astral-contracts.ts","d":"D-634","why":"D-634: the canonical `fileAccess` bounds group the journal rings on"},
{"path":"tests/integration/content-store/store.test.ts","d":"D-634","why":"D-634: CS-1…CS-8, the store's gating rows"},
{"path":"tests/unit/astral-parity/contracts.test.ts","d":"D-634","why":"D-634: AC-4 reads the tenth bounds group"},
{"path":"tests/gesture-session.test.ts","d":"D-634","why":"D-634: F-9(b)'s declared-sibling list gains the store by name"},
{"path":"tests/theme.test.ts","d":"D-634","why":"D-634: X-5's exempt path for the store's themeTokens validator"},
{"path":"docs/guides/astral-parity.md","d":"D-634","why":"D-634: §3.1, the store's rules, and the stage table's B-1 row"},
{"path":"demo/pane-drag-demo/demo.mjs","d":"D-118","why":"D-118: regenerated if its shared graph moved"},
{"path":"strata/decisions.md","d":"D-634","why":"D-634: this landing's ruling"},
{"path":"strata/.strata/units/astral-parity.json","d":"D-634","why":"D-634: the unit's artifacts gain stage B-1"}
]}
```
