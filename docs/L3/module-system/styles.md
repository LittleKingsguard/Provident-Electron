# L3 — `module-system` (styles): the pure reader, the host's node, and the runtime as the instrument

- **Layer:** L3 · **Module:** `module-system` · **Unit:** `modularity` · **Branch:** `main` · **Rev:** 2 — **THE TOKEN SET** (`D-425`): four custom properties on `:root`, redefined by the dark arm, with the ground and the card painting through them; `STY-5` reads the sheet and its falsifier. **Rev 1 — the structure `C-20` orders** (`D-406`; the design is `docs/L2/module-system/styles.md` rev 1)
- **Inputs:** `docs/L1/modularity-rows.md` §4 `C-20`, `docs/L2/module-system/styles.md` §1–§6, `src/shared/types.ts`'s `ModuleStyleDeclaration`, and `src/shared/demo-envelope.ts`'s `APP_ROOT_ID`
- **Write scope:** `docs/L3/module-system/` (brief §3); `src/**` read-only at this layer (D-3) · **Status:** LANDED — the pure door, the admission, the renderer's composition at three instants and the battery are on the tree.

## 1. The shape, in four names and two constants

- **`src/shared/style-door.ts`** — the pure half, read by the renderer and by admission:
  - `STYLE_ID` and `STYLE_TEXT_LIMIT` — the name's pattern and the text's bound (a quarter mebibyte).
  - `styleRefusal(text)` — the ONE scan: empty, `size`, `import`, `url`, in that order, case-insensitive and whitespace-tolerant; `null` means a lawful text. **BOTH the reader and the judge call it**, so a declaration cannot be lawful at one and dropped at the other.
  - `styleDeclarationsOf(shape)` — the census's LOADED rows (`AN-33`) and their declarations, in row order; a malformed id or a refused text is skipped here exactly as admission refuses it.
  - `styleNodeIdOf(module, id)` / `styleNodeOf(module, style)` — the node's one id (`style-<module>-<id>`) and its one shape.
- **`APP_ROOT_ID`** — the contribution point, imported from the envelope (a style element's rules apply document-wide wherever it stands; the root does not move with the stage's contents).

## 2. The node, and why it is a node

```
{ type: 'style', css: { id: 'style-<module>-<id>' }, props: { id, module }, content: <the text> }
```

**A DOCUMENT-HEAD SIDE CHANNEL WOULD BE INVISIBLE TO EVERY INSTRUMENT THIS CORPUS HAS** (`D-305`'s authority read to its end): `provident.dispatch`, `get_rendered_html` and the target list all read the provider graph, and a `<style>` appended to `head` outside it would be a node no endpoint sees and no withdrawal path owns. As a contributed node it is one of the family, addressed by the runtime's own id, and the existing `withdraw(ids)` is its inverse.

## 3. The wiring

- **`src/shared/types.ts`** — `ModuleStyleDeclaration {id, text}` and `capabilities.styles`.
- **`src/main/modules/admission.ts`** — `admitStyles`: the seven `style-malformed` subjects, the scan delegated to `styleRefusal`.
- **`src/main/modules/index.ts`** — `admitStyles` joins the install gate's per-manifest checks.
- **`src/renderer/renderer.ts`** — `styleDeclarations` is a `let` seeded from the boot census; `standStyles(declarations)` asks the runtime whether each node stands (`elementForNodeId`), contributes the absent ones under `APP_ROOT_ID`, and withdraws the ones the set no longer names. **THE BOOT, THE FRAME PATH AND THE CENSUS RECONCILE ALL CALL IT** — the `D-389`/`D-404`/`D-405` rule at this door — and the presence read is why a re-loaded page cannot leave the host believing a node it dropped still stands (`D-396`'s measured defect, one family over).

## 4. What the battery drives, and what it does not

`STY-1`–`STY-4` (`tests/integration/module-system/styles.test.ts`) boot a REAL `Runtime` over the demo envelope under the layout-less shim and drive the real composition and withdrawal. **NOT DRIVEN HERE**: the renderer's own `standStyles` closure (its three instants are read off the source and the derivation, exactly as `M-18(ix)` reads the pane set), and a rendered-surface measure of the rules applying to a real element — that is the `ui`/`panes` legs' grain, and this slice adds no new surface to measure.

## 5. Assumptions, each with the alternative it rejected

- **`ASM-MS-S4` — presence is asked of the runtime on every turn.** Rejected: a remembered set of contributed ids, which the `D-396` defect measured stale after a re-load.
- **`ASM-MS-S5` — the node is contributed under the app root.** Rejected: the stage (its contents change with the tab) and `document.head` (outside the graph).
- **`ASM-MS-S6` — a refused text is refused, never trimmed.** Rejected: truncating a sheet at the bound, which would apply half a rule set and call it the module's.

```boundary-declared
{"unit":"modularity","layer":"L3","module":"module-system","writes":[{"path":"docs/L3/module-system/styles.md","d":"D-425","why":"rev 2: the token set and STY-5"}]}
```
