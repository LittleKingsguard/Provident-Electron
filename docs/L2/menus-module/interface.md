# L2 — `menus-module`: the menus pane's module — one manifest, one declaration, one contribution, and the acts that address it

- **Layer:** L2 · **Module:** `menus-module` · **Unit:** `modularity` (`U7`'s `S-26`) · **Branch:** `main` · **Rev:** 2 — **CONTENT, NOT CHROME** (`D-386`): the module contributes a TITLE and its BODY CONTENT; the container, head row, grip, drops, collapse and strip are the HOST's (`composePaneTemplates`), so its authored surface is four ids. **REV 1** — **NEW**: the module is new and this page is its interface (`docs/L3/menus-module/design.md` rev 3 is the design; `D-326` the home, `D-327` the landing's two ordering facts).
- **Inputs:** `docs/L1/modularity.md` §3 `S-26`, §4 `C-5`/`C-6`/`C-9`, §6 `M-26`; `docs/L3/menus-module/design.md` rev 3; `src/modules/menus/index.ts` by site; `docs/L2/module-system/interface.md` rev 4 (the loader, the manifest, the host's sink and facts).
- **Write scope:** `docs/L2/menus-module/` (brief §3); `src/modules/menus/` is this module's and is read-only at this layer (`D-3`) · **Status:** LANDED (`CH-50`) — the module, its declaration, its contribution and `M-26` stand on a clean tree.

## 1. The surface

- **A MODULE IS A MANIFEST AND TWO HALVES** (`C-2`, `L2` §2): `src/modules/menus/index.ts` default-exports `{name, version, capabilities, client}`. **NO `entry` AND NO TOOLS**: the module runs no main-side code and publishes no `module:<name>.<tool>`; its whole act is the client half's one `ctx.graph(...)` and the authored nodes it contributes.
- **THE NAME IS `menus`, THE VERSION `1.0.0`, AND THE MANIFEST'S `client` IS A FUNCTION STRING**: the build (`scripts/build-modules.mjs`, `D-326`) serialises the default export to `dist/modules/menus.json`, the boot seeds one census row per artifact (idempotent by name), and the channel evaluates the string in the router's ctx.
- **ONE PANE DECLARATION** (`S-17`'s grammar): `{paneId: 'pane-menus', zone: 'top', head: 'menus-head', body: 'menus-body'}`. **THE RECORD ID MOVED FROM THE FOUNDATION'S `DECLARED_PANE_IDS` TO THIS DECLARATION** in the landing's one edit (`C-4`, `ASM-MM-1`); the record key and the sheet's `#pane-menus` did not move.
- **THE CONTRIBUTION** (`C-6`, the content-only shape `D-386`): **TWO payloads under the host's two slots** — the TITLE (`menus-head`, `content: 'Menus'`) under `title-slot-pane-menus`, and the BODY CONTENT (`menus-body`: four menus, nineteen `.menu-item` nodes and the receipt carrier) under `body-slot-pane-menus`. **THE CHROME IS NOT HERE**: the container, head row, grip and four drops, collapse control and resize strip are `composePaneTemplates`' (`D-379`/`D-382`), composed under the `top` zone; the declaration's `head`/`body` name CONTENT ids, and the census's five answers are the host's derived ids (`D-385` keeps the container at `pane-menus`).
- **THE ROUTE'S AUTHORSHIP** (`C-10`): the eleven admitted items author the `menu-item`/`click` NAME and a no-op body; `renderer-wiring` installs the live body over the same pair and `main` refuses the seven. **THE MODULE MOVES AUTHORSHIP, NOT ADMISSION**: `main`'s admitted set and its seven refusal sentences are unmoved (`D-196`).

## 2. What it does not own

- **THE ZONE AND THE SHEET**: the `top` zone's node, the `.pane-head`/`.pane-body` boxes and the page sheet are the foundation's; the module's nodes take them by position and class.
- **THE ACTS THAT ADDRESS THE PANE BY NAME**: `main`'s seed, the renderer's composed census (whose answers are the HOST's derived ids since `D-386`), the menus turn (`startMenusItems`), the receipt write (`menus-receipt`), the resize gesture's derived address (`resize-pane-menus`, appended by `paneGestureAddresses`), and the relocation census (the composed grip `move-pane-menus` and its `<grip>-<zone>` drops).
- **THE RECORD'S CREATION AND ITS FIGURES**: `standMissingFamilies` mints `pane-menus` at the family's default from the declaration; the paint writes its width from `['panes','pane-menus','width']` (`D-186`/`D-189`).

## 3. The battery

- **`tests/integration/menus-module/conversion.test.ts` — `M-26`, UNMARKED and GATING** (`D-40`). Four arms: the five ids resolve from the module (the container by `props.pane`, head/body by declaration, collapse/grip by class); the census is equal by name in both directions (12 ids, 18 roles, the handled eleven, 28 labels); the bodies moved and the acts did not; and one author per address (a second declaration is `declaration-duplicate`). **ITS REFUSAL-SENTENCE ARM IS `AN-37`**: `menuRoleAnswer` is a `main()` closure, and `AL-6`/`AL-7` are its instrument.
- **THE LIVE SURFACE**: `AL-1`/`AL-2`/`AL-6`/`AL-7`/`AL-10` and the `npm run panes`/`ui` legs — the rendered menus, the route's answers, the counter's absence and the strip's presence.

## 4. Assumptions and debts

- **`ASM-MM-1` — the record id moves in one edit** (kept); **`ASM-MM-2` — the module contributes its CONTENT and the foundation keeps the zone** (`D-386`: the chrome is the host's, so the module's contribution is two content pieces, not a forest); **`ASM-MM-4` — the surface is invisible**: kept in ids, classes and labels; **the `top` zone's child order moves because the merge appends — `AN-39`, closed by the user's ruling (*accept user reorder*)**.
- **`ASM-MM-3` — the route is by NAME through the installed body** (kept); `AN-37` names its sentence's reach.
- **`AN-38` is WITHDRAWN** (the resize is foundation code; the address book is the foundation's) and **`AN-40` closed with `S-27`**.

```boundary-declared
{"unit":"modularity","layer":"L2","module":"menus-module","writes":[{"path":"docs/L2/menus-module/interface.md","d":"D-386","why":"rev 2 - the module's surface is content: two payloads, four authored ids, the host's chrome and the derived census answers"},{"path":"src/modules/menus/index.ts","d":"D-386","why":"the module is content-only: a title and its body content"},{"path":"tests/integration/menus-module/conversion.test.ts","d":"D-386","why":"M-26(i)/(ii) re-grained to the derived answers and the four-id authored set"}]}
```
