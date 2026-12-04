# L2 — `module-system` (styles): one declared sheet, and the host composes its node

- **Layer:** L2 · **Module:** `module-system` · **Unit:** `modularity` · **Branch:** `main` · **Rev:** 2 — **THE TOKEN SET IS PUBLISHED** (`D-425`): four custom properties the sheet consumes — `--provident-surface`, `--provident-card`, `--provident-line`, `--provident-ink` — declared on `:root` and redefined by the dark arm, with the page's ground/ink and the card's fill/edge painted through them; a module's declared sheet themes an imported theme by setting the same four. **Rev 1 — the capability lands** (`C-20`, `D-406`): the downstream's `D-4` stylesheet half (*"no CSS/stylesheet/… contribution"*) answered on the `C-17` pattern — declaration as allow-list, host owns the substrate, inverse at deactivate
- **Ceiling:** 150 lines (class max); replaced, never appended (D-1, D-2) · **Citations:** a site and never an offset (D-41)
- **Write scope:** `docs/L2/module-system/` and `tests/integration/module-system/` (brief §3); `src/**` is read-only at this layer and neither package is ever modified (D-3, D-5)
- **Status:** LANDED — the declaration, the admission, the host-composed node, the two instants, the published token set (`D-425`) and the battery are on the tree; no client-side route exists, because the sheet is the census's and an imported theme is a declared sheet, not a new door.

## 1. The intent, and the one rule it fixes

**A MODULE COULD STYLE ONLY THROUGH NODE PROPERTIES** (`D-4`): `css.style` is authored data on a node, the page sheet is the foundation's one file, and there was no way for a module to say *"these are my shapes' rules"* once. So a module that rendered its own widgets had to inline every declaration on every node it contributed, which is a rule set written once per instance and reachable by nothing.

- **The module states CSS TEXT; the host composes the node.** `capabilities.styles[] = [{id, text}]` is the allow-list; the host mints one `<style>` node per entry, with an id the module cannot address directly, contributes it under the app root and withdraws it with the activation.
- **The sheet is provident data.** A style is a node like every other one — `provident.dispatch`, `get_rendered_html` and the withdrawal path already reach it — so the UI-authority rule is satisfied by construction and no document-head side channel is opened.
- **No external resource is reachable from the text.** `@import` and `url(` are refused at admission: a sheet that could fetch would be an egress door the manifest never declared (`C-17`'s rule, at this door).

## 2. The declaration — `capabilities.styles[]`

| Member | Type | What admission does with it |
|---|---|---|
| `id` | `string` | lowercase, no `.` or `:` (the module's own namespace); **a duplicate is one refusal naming it** (`D-129`) |
| `text` | `string` | non-empty, at most `256 KiB`; **no `@import`, no `url(`** — a sheet is presentation, not a fetch |

- **THE ADMISSION REFUSALS ARE VALUES NAMING THEIR SUBJECT** (`D-105`): `style-malformed` for no id, a bad id, a duplicate (`id:duplicate`), an empty text (`id:text`), a text past the bound (`id:size`), an import (`id:import`) and a resource reference (`id:url`).
- **THE READER AND THE JUDGE ARE ONE**: `styleDeclarationsOf(shape)` skips exactly what `admitStyles` refuses, and both call `styleRefusal`, so a declaration cannot be lawful at the boot and dropped at the mint.

## 3. The node — composed by the host

- **ONE NODE PER DECLARATION**, id `style-<module>-<id>`, `props: {id, module}` (the module attribute is the audit trail a sheet cannot write for itself), and `content` the declaration's text. **NO PLACEMENT, NO STYLE OF ITS OWN, NO HANDLER**: a node that authored a box or a placement would be a second layout authority.
- **THE CONTRIBUTION POINT IS THE APP ROOT** (`APP_ROOT_ID`). A style element's rules apply document-wide wherever it stands, so the root is the stable parent that does not move when the stage's contents change.
- **THE RUNTIME IS THE INSTRUMENT, NOT A REMEMBERED SET**: a composition re-loads the authored page and a contributed node can leave with it (`D-396`'s measured defect), so the host asks `elementForNodeId` on every turn and contributes only what is absent.
- **THE INVERSE IS THE EXISTING WITHDRAWAL**: `runtime.withdraw([id])` takes the node back; no second removal route is minted for a sheet.

## 4. What this does not buy, said plainly

- **A TOKEN SET IS PUBLISHED, AND THE DECLARATION IS STILL A SHEET** (`D-425`): the foundation's sheet declares four custom properties on `:root` — `--provident-surface` (the page ground), `--provident-card` (a card's fill), `--provident-line` (a card's edge and the sheet's dividers) and `--provident-ink` (the page's text) — and the dark arm redefines the SAME four on `body:has([theme="dark"])`; the page's ground/ink and the card's fill/edge paint through them. **A MODULE'S IMPORTED THEME IS A DECLARED SHEET THAT SETS THE FOUR**, in both arms:
  ```css
  :root { --provident-surface: #101418; --provident-card: #171d24; --provident-line: #2a3440; --provident-ink: #e6ebf2 }
  body:has([theme="dark"]) { --provident-surface: #0b0f14; --provident-card: #11171d; --provident-line: #233040; --provident-ink: #eef3f8 }
  ```
  **NO TOKEN MEMBER IS MINTED**: the declaration stays `{id, text}` — the vocabulary is the sheet's, and a module sets it like any other custom property. The rest of this sheet's literals stay its own paints; a module sheet may override any rule, and the four are the CONTRACT.
- **Not a sandboxed sheet ...**
- **Not a sandboxed sheet.** The CSS is trusted-equivalent to `code` (`module`+`code` gate the install); the admission scan refuses the two fetch positions, not a selector that reaches the foundation's nodes. A module that wants to restyle a foundation control can — the manifest review is the control, exactly as the other doors say.
- **No client-side route.** The sheet is contributed by the renderer from the census rows; no IPC member and no ctx key moves.

## 5. The battery — `tests/integration/module-system/styles.test.ts`

- **`STY-1`** a declared sheet is a node the host composes: contributed under the app root, resolved by the host's id, carrying the module's text, and a target like every other node.
- **`STY-2`** the derivation is the LOADED set's, in row order, skipping a malformed id; total on an absent shape.
- **`STY-3`** admission's seven refusals by name, and a sound declaration admitted.
- **`STY-4`** the inverse: `runtime.withdraw` takes the node and its target id with it.

## 6. Assumptions, each with the alternative it rejected

- **`ASM-MS-S1` — the sheet is a `<style>` node in the provider graph.** Rejected: appending to `document.head` outside the graph, which no MCP endpoint sees and no withdrawal path owns (`D-305`'s authority read to its end).
- **`ASM-MS-S2` — the text is bounded and cannot fetch.** Rejected: allowing `@import`/`url(` with a manifest allow-list of origins, which would be a second egress door beside `C-17`.
- **`ASM-MS-S3` — the node's id is host-minted and the module's own id is a suffix.** Rejected: the module spelling the node id, which would let it address or replace another module's sheet.

```boundary-declared
{"unit":"modularity","layer":"L2","module":"module-system","writes":[{"path":"docs/L2/module-system/styles.md","d":"D-429","why":"the token set is published; the client-side route is an absence"}]}
```
