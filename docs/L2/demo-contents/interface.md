# L2 — `demo-contents`: the demo contents' module — the placeholder, the two pages, the four cards, and the pane that travels

- **Layer:** L2 · **Module:** `demo-contents` · **Unit:** `modularity` (`U7`'s `S-27`) · **Branch:** `main` · **Rev:** 1 — **NEW**: the module is new and this page is its interface (`docs/L3/demo-contents/design.md` rev 2 is the design; `D-328` the attach point, `D-327` the re-load's re-bind).
- **Inputs:** `docs/L1/modularity.md` §3 `S-27`, §4 `C-5`/`C-6`/`C-9`, §6 `M-27`; `docs/L3/demo-contents/design.md` rev 2; `strata/decisions.md` `D-328`; `src/modules/demo/index.ts` by site; `docs/L2/module-system/interface.md` rev 4.
- **Write scope:** `docs/L2/demo-contents/` (brief §3); `src/modules/demo/` is this module's and is read-only at this layer (`D-3`) · **Status:** LANDED (`CH-51`) — the module, the placeholder, the pane's move and `M-27` stand on a clean tree.

## 1. The surface

- **A MODULE IS A MANIFEST AND TWO HALVES** (`C-2`, `L2` §2): `src/modules/demo/index.ts` default-exports `{name: 'demo', version: '1.0.0', capabilities: {panes: [...]}, client}`. **NO `entry` AND NO TOOLS**: the demo contents run no main-side code and publish no tool; they are authored nodes and the client's one `ctx.graph(...)`.
- **THE ATTACH POINT** (`D-328`, the user's decision): the foundation authors **one** style-less `demo-contents` placeholder in the stage — `css.id`/`props.id`, no `style`, no `content`, no handler — and this module contributes the two terminal pages under it. **THE STAGE KEEPS NO ID** (`D-177`/`D-185`), the merge stays on ids (`C-6`), and the wrapper changes no flow because the stage is a block with `overflow`.
- **ONE PANE DECLARATION** (`S-17`): `{paneId: 'pane-a', head: 'gutter-head', body: 'gutter-body'}` and **NO `zone`** — `C-9`'s absence rule is the stage. **THE STAGE PANE TRAVELS WITH THE GUTTER CARD** (`AN-40`): `gutter-pane` is inside it, so the declaration moved from the foundation's `DECLARED_PANE_IDS` to this manifest in the landing's one edit (`ASM-MM-1`).
- **THE CONTRIBUTION** (`C-6`): the two pages, whole — `tabs-landing-page` (the `h1` and the counter, gutter, echo and theme cards) and `tabs-error-page` — **32 authored objects, 27 ids, 2 `page` roles and 10 handler names**, with `props.pane: 'pane-a'` on the pane's container (the census's operand). The counter's, echo's and theme's bodies are the module's function strings; the `pane-move`/`pane-collapse`/`gutter-drag` pairs are the declared no-ops the wiring installs over.

## 2. What it does not own

- **THE STAGE, THE SHEET AND THE RECORD**: the stage's box and `stageStyle`, the `.stage` and `.card` rules, the two terminal ids and the `page` role are the foundation's; the stage paint still writes each page's `display` by id, and the record's pane family still holds `pane-a` (minted at the second instant from this declaration).
- **THE ACTS**: the tabs drive (`driveTabsLandingPage`/`drivePageDisplay`), the counter's targets, the echo, the appearance application (`theme-setting`/`theme-dark`/`theme-light` are ADDRESSES the renderer holds — `D-332`), the gutter affordance (`gutter-horizontal`), the move drag (`gutter-grab`) and the read-out (`gutter-status`). `D-327` re-binds them per element after the composition's re-load.
- **THE ROUTE**: the two page-open pairs (`tabs-landing-page-open`, `tabs-error-page-open`) are names the tabs wiring installs over.

## 3. The battery

- **`tests/integration/demo-contents/conversion.test.ts` — `M-27`, UNMARKED and GATING** (`D-40`). Four arms: the stage pane's five ids resolve from the module; the census is equal by name in both directions (27 ids, the ten handler names, and the six `props.pane` carriers); the bodies moved and the acts did not; and one author per address (a second `pane-a` declaration is `declaration-duplicate`).
- **THE LIVE SURFACE**: `AL-1`/`AL-2`/`AL-10` (the rendered pages, the counter, the strip) and the `npm run panes`/`ui` legs. **THE PERSISTENCE READER IS `theme-control`'s**, whose `POST_CENSUS` is the composed authored surface (`76`, its owner's literal).

## 4. Assumptions and debts

- **`ASM-DC-1` — the attach point is the authored placeholder** (kept); **`ASM-DC-2` — the pane travels with the gutter card** (kept); **`ASM-DC-3` — the container gains `props.pane`** (kept, the one authored addition); **`ASM-DC-4` — the bodies are the module's strings, the live acts the wiring's** (kept).
- **THE HARNESS RULE THIS MODULE TAUGHT IS `PR-12`**: a route battery needs the COMPOSED pane domain on both the store's constraints and the record, set after the creation.
- **`AN-41` is closed** (the census's inverse withdraws a disabled module's contribution); **`AN-42` is deferred** (no census flag for an inactive module until a roster row reads it).

```boundary-declared
{"unit":"modularity","layer":"L2","module":"demo-contents","writes":[{"path":"docs/L2/demo-contents/interface.md","d":"D-328","why":"NEW — the demo contents' interface: the manifest, the demo-contents placeholder, the pane that travels, the 32-object contribution, what the foundation keeps, M-27's arms and PR-12"}]}
```
