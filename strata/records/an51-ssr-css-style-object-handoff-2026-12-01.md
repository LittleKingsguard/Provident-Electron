# `AN-51` — a managed `css.style` write takes an object and writes an EMPTY attribute, while an authored object serialises

- **To:** `provident-ssr` (owner) · **Version read:** 0.6.1 (lock 0.6.1)
- **From:** the `modularity` unit, `Provident-Electron` · **Filed:** 2026-12-01 · **Status:** **ANSWERED at `0.6.2`** (`D-353`; the package's `docs/specs/an51-css-style-object-review.md`) — **shape `(d)`: ONE total normaliser at the css STATE boundary**, not at a route, an adapter or a refusal; the report's own diagnosis and all three of its candidates were **corrected** by the owner's gate review (see the answer below)
- **Authority in this tree:** `D-203` (this host's own measurement, taken in a real Electron DOM against the app's `Runtime`), `AN-51` (`strata/records/modularity-cleanup.md`), the downstream replica's `D-19` (`/home/rarasey/Projects/Provident-Demo/DEFECTS.md`), `D-5` (a package finding is recorded, never patched)

## ANSWER (2026-12-01, `0.6.2`) — `(d)`: normalise at the css STATE boundary, and NONE of this report's three shapes

**THE CHOICE.** The owner's gate review confirmed the defect by measurement and **reshaped the fix**: the normaliser lives at
the css **state** boundary — `Node.compileLocal`'s css merge, the sole writer of `pass1` — through one total helper in a new
leaf (`src/core/style.ts`), so **every** writer is covered (the constructor seed, `addLayer`, `applySlice`, `layer-apply`,
the registration seams). Five emit-side payload fallbacks are normalised through the same helper, and the legacy bridge's
**two pre-serialisers are deleted**. `node.css.style` (hence `CompiledState.css.style`) is now always CSS text or absent; a
string is returned unchanged; an unrepresentable value (null, an array, a function, a nested object, a throwing getter)
lands `''` with **one named `css-style-value-invalid` warn**, never a throw. **The slice LAYER may still hold the raw
object** — a declared layer/state split, not an oversight.

**THIS REPORT WAS WRONG IN THREE PLACES, AND THE OWNER'S REVIEW NAMES EACH.** (i) **The scope.** It framed the disagreement
as "the managed route vs the document route"; the class is **every** writer meeting the state merge, and the document
route's `cssValue` was one early pre-serialiser (deleted), not the model to copy. (ii) **The candidates.** `(a)` serialise
in `applySlice` fixes one route; `(b)` serialise in the adapter **violates the adapter contract** (`docs/specs/adapters.md`:
the adapter is a pure consumer and JSON-bakes a raw object as a CONTRACT VIOLATION); `(c)` refusing the object fails the
acceptance bar this report itself set — the object must land. (iii) **The diagnosis.** "The adapter turns an object into
JSON in `cssText`" is the observable; the cause is that nothing normalised the state before the adapter read it.

**THE ACCEPTANCE, MET.** The bar carried in §6 was right: an object write through the managed route and the same object
authored in a document produce the same attribute and the same computed style; a string is byte-identical on both; SSR
carries the declarations; an invalid value is a value naming its subject, never a silent `applied`. The owner's red set
(`tests/unit/css-style-boundary.test.ts`, `R1`…`R17`, 25 cases) pins it, and **this tree re-measured it at `0.6.2`**:
`tests/integration/producing-runtime/css-style-boundary.test.ts` drives the real `Runtime` over the shim — an object write
answers `applied`, `nodeState`'s `css.style` is `'display: none; height: 40px;'`, and `renderedHtml()` carries the
declarations; a string is byte-identical.

**WHAT CHANGED HERE.** The pin moves to `^0.6.2` (a literal move the caret already admitted) with its carriers. **The
host's `D-203` workaround is unchanged** — every paint still writes CSS text, which is lawful under every answer — and
the guide now says either spelling lands; the legacy reverse export can still carry the slice layer's raw object (the
declared split), so nothing here reads a reversed document as graph text (`D-317`).

**THE ROW IS CLOSED.** `AN-51` → **ANSWERED at `0.6.2`**.

## 1. The need

A node's `css.style` must mean ONE thing. **The two routes that can write it disagree**: the DOCUMENT route serialises an object into CSS text, and the MANAGED MUTATION route (`state-slice`/`layer-apply`) lands the object raw — where the DOM adapter turns it into JSON text inside `cssText`, which the CSSOM refuses **whole**. The write answers `applied`; the attribute ends up empty; the computed style does not move.

## 2. The surface as published at 0.6.1

| Site | What it does |
|---|---|
| `dist/core/legacy-handlers.js:92-97` (`cssValue`) | **the DOCUMENT route**: a `css.style` object is `serializeStyle`d into CSS text before it becomes a layer mutation |
| `dist/core/legacy-handlers.js:111-115` (`mutationFrom`) | applies that serialiser to every `css.<key>` of a node payload — authored objects therefore work |
| `dist/core/node.js:1600-1604` (`applySlice`, the `css.` branch) | **the MANAGED route**: `addLayer(makeLayer(id, src, { css: { [key]: m.value } }))` — **the value is landed RAW**; no serialiser is applied |
| `dist/core/adapters.js:232-233` (`css:style`) | `elem.style.cssText = bakeValue(val)` |
| `dist/core/render-helpers.js:57-61` (`bakeValue`) | an object becomes `JSON.stringify(v)` — so an un-serialised object reaches `cssText` as `{"display":"block"}`, which is invalid CSS and is ignored |

## 3. Symptom (measured by this host; independently observed by the replica)

`D-203`'s table, taken in a real Electron DOM against the app's own `Runtime` and a trivial envelope — one node, two `state-slice` writes to `css.style`, the computed style read afterwards:

| write | answer | `style` attribute after | computed `display` | computed `height` |
|---|---|---|---|---|
| **object** `{ display:'none', height:'40px' }` | `applied` | **`""` — EMPTY** | `block` | `18px` |
| CSS text `'display:block;height:40px'` | `applied` | `display: block; height: 40px;` | `block` | `40px` |

The downstream replica hit the same thing from the other side (`D-19`): its authored objects worked and its runtime-applied object rendered nothing, so it passes a **string** (`'display: block'`) as a workaround. **So every managed style write in both codebases is a string today, and the object spelling silently reports success while doing nothing.**

## 4. Reproduction

1. Boot a runtime whose envelope authors one node with `css: { style: { display: 'block' } }` — the authored object **lands** (the document route serialises it).
2. `runtime.applyCommand({ kind: 'state-slice', node, mutation: [{ targetProp: 'css.style', mode: 'replace', value: { display: 'none' } }] })` → answers `applied`; the element's `style` attribute is **empty** and the computed `display` stays `block`.
3. The same call with `value: 'display: none'` → the attribute lands and the computed style moves.

## 5. Suspected cause

One datum, two writers. The document route normalises `css.style` through `cssValue`/`serializeStyle`; the managed route's `css.<key>` branch lands whatever it was handed, and the adapter then stringifies an object into `cssText`. The adapter's `bakeValue` is right for attributes in general (a `data-*` object as JSON is lawful); it is wrong for `style`, whose position admits CSS text only. The managed route is the only one that can hand it an object because it is the only one with no serialiser.

## 6. The fix, two candidate shapes

**`(a)` Serialise in `applySlice`** (and the `layer-apply` path, if it shares the branch): pass a `css.style` value through the same `cssValue`/`serializeStyle` the document route uses, so both routes agree **before** the layer. Cost: the serialiser must be reachable from `node.js` (it lives in `legacy-handlers.js` today) — one shared helper, or a move.

**`(b)` Serialise in the adapter** (`adapters.js`'s `css:style` arm): if the value is a plain object, `serializeStyle` it before `cssText`. Cost: the adapter gains a CSS-specific rule; benefit: **one site, both routes**, and a document-side regression cannot reintroduce the asymmetry; the layer keeps the value it was given (a reader of the layer still sees an object — the layer's truth and the DOM's rendering would differ, which is the argument against `(b)`).

**`(c)` Refuse the object by name** at the managed boundary (`css-style-object-refused`, subject the node id): the smallest change, no serialiser move, and the failure becomes visible instead of silent. Cost: a caller must write text; the asymmetry with the document route remains, but it is declared.

**This unit's preference is `(a)`**: one datum, one normaliser, and the layer holds the text the DOM will use. **The acceptance, whichever is taken:** an object write through the managed route and the same object authored in a document produce the **same attribute and the same computed style**; a string is byte-identical on both routes; `get_rendered_html`/`ssrHtml` carry the declarations; and an invalid value, if refused, is a **value naming its subject**, never a silent `applied`.

## 7. What this tree has done, and what it will do on receipt

**Done.** `D-203`: every managed `css.style` write in this app is **CSS TEXT** (`src/renderer/renderer.ts`'s `drivePageDisplay` and the paints), and the workaround is recorded at the site with the measurement. The module guide tells authors the same. **No host change is owed on any answer** — the text spelling is lawful under all three shapes.

**On receipt.** If `(a)` or `(b)` lands, the object spelling becomes safe and the guide's string-only sentence is re-grained to "either, and the same"; if `(c)` lands, the guide names the refusal. Nothing else moves: no store, no channel, no capability.

**What this tree will NOT do.** It will not patch or deep-import the package (`D-5`, `D-340`), and it will not add a second style mechanism of its own.

## 8. `D-5`'s four fields, in one table

| Field | This request |
|---|---|
| **Symptom** | a managed `css.style` write with an OBJECT answers `applied` and leaves the `style` attribute empty (the computed style does not move), while the same object authored in a document serialises and lands |
| **Reproduction** | §4: the two `state-slice` writes of `D-203`'s table; the object write's attribute is `""`, the text write's is `display: block; height: 40px` |
| **Suspected cause** | the document route serialises `css.style` via `cssValue`; the managed route lands the value raw and the adapter's `bakeValue` stringifies an object into `cssText`, which the CSSOM ignores whole |
| **Proposed fix shape** | §6: `(a)` serialise in `applySlice` (preferred — one datum, one normaliser), `(b)` serialise in the adapter's `css:style` arm (one site, both routes), or `(c)` refuse the object by name at the managed boundary |
