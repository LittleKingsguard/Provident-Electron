// src/modules/menus/index.ts — **THE MENUS PANE AS A MODULE** (`S-26`'s acceptance conversion; `D-326`'s home).
//
// WHAT THIS IS. The menus pane — its container, its head row, its grip and four drops, its collapse control, its body,
// the resize strip, the four menus and their nineteen items, the overlay's opener and the receipt carrier — is AUTHORED
// HERE and nowhere else. `src/shared/demo-envelope.ts` no longer carries it, and `src/shared/view-shape.ts` no longer
// declares `pane-menus` among the foundation's panes: one author per address (`C-5`). The foundation keeps the
// composition point (the `top` zone), the sheet's classes and the acts that ADDRESS node ids by name — the menus route,
// the receipt write, the resize gesture's address book, the move drag's grip census. Those are addresses, not content.
//
// **THE TWO HALVES, AND WHY THE FOREST IS DATA HERE AND A STRING IN THE ARTIFACT.** A module's manifest carries its client
// half as a FUNCTION STRING (`src/main/modules/loader.ts` JSON-parses the source). Authoring the forest as a TypeScript
// object and serialising it into that string once, at build time, keeps this file type-checked and the wire shape plain
// JSON — one authoring, one contract (`D-326`).
//
// **THE `window` TOKEN IS REFUSED ANYWHERE IN A MODULE'S TEXT** (`src/main/modules/admission.ts`: the bare token, for the
// host-API firewall). Nothing here spells it — the menu named `Window`, the role `togglefullscreen` and the label
// `Toggle Full Screen` are all lawful; a comment inside the CLIENT string must not use the word either, which is why the
// client carries no prose.
//
// **THE CONTAINER CARRIES `props.pane`** (`S-18`'s operand, `ASM-PD-2`): the census finds a module pane's container by that
// member and never by the node id, and the head/body ids the declaration names are resolved against this forest.
import { MENUS_SLOT } from '../../shared/types.js'
import type { ModuleManifest } from '../../shared/types.js'

/** One authored handler body that writes nothing: the node is `list_targets`-visible and `provident.dispatch`-reachable,
 *  and the live body is installed over the same `(name, event)` pair by the foundation's turn (`D-129`, `D-177`). */
const NOOP_BODY = `function (ctx) {
  void ctx;
}`

/** The overlay's opener body: read the authored state carrier, write the word the click asks for. It names the carrier
 *  and the two verb tokens, and reaches no route (`D-113`). */
const OVERLAY_STATE_ID = 'overlay-state'
const OVERLAY_BODY = `function (ctx) {
  const all = ctx.tree.allNodes();
  const node = all.find(function (n) { return n && n.props && n.props.id === '${OVERLAY_STATE_ID}'; });
  if (!node) return;
  let held = '';
  try {
    const states = ctx.tree.getState(node.id);
    const first = states && states.length ? states[0] : null;
    held = first && first.content != null ? String(first.content) : '';
  } catch (ignored) { return; }
  try { ctx.clientAPI.apply(node.id, [{ targetProp: 'content', mode: 'replace', value: held === 'open' ? 'close' : 'open' }]); } catch (e) { void e; }
}`

/** The pane's record id, spelled as the record's key and the census's operand. */
const PANE_ID = 'pane-menus'
const PANE_NAME = 'Menus'

/** One menu item: the label is authored text, the role is the Electron template's own word, and only the eleven the
 *  route admits carry the shared `menu-item` handler (the seven refused ones are refused by `main`, not by a mark). */
const itemNode = (label: string, role: string, handled: boolean): Record<string, unknown> => ({
  type: 'div',
  css: { classes: ['menu-item'] },
  props: { role },
  content: label,
  ...(handled ? { handlers: [{ name: 'menu-item', event: 'click', body: NOOP_BODY }] } : {}),
})

const menuNode = (id: string, name: string, children: readonly Record<string, unknown>[]): Record<string, unknown> => ({
  type: 'div',
  css: { classes: ['menus-menu'] },
  // **THE SLOT ID IS THE DEPENDENCY GATE'S OPERAND** (`UR-04`'s replacement, `D-449`): a module that requires `menus`
  // contributes its own items under one of `MENUS_SLOT_IDS`; the id is authored here and nowhere else.
  props: { id, tabindex: '0' },
  content: name,
  children,
})

/** The overlay's opener — the view menu's eighth item, a `.menu-item` with NO `props.role` (the settings surface is this app's
 *  own act, not a menu role) and its own authored `overlay-open` body beside the wiring's class-censused `menu-item` one. */
const overlayOpenNode = (): Record<string, unknown> => ({
  type: 'div',
  css: { id: 'overlay-open', classes: ['menu-item', 'overlay-open'] },
  props: { id: 'overlay-open' },
  content: 'Security & settings…',
  handlers: [{ name: 'overlay-open', event: 'click', body: OVERLAY_BODY }],
})

/** **THE PANE'S CONTENT — TWO PIECES, AND THE CHROME IS THE HOST'S** (`D-386`, FR-07 B3b): the pane's TITLE, a node under
 *  `title-slot-pane-menus`, and its BODY content, the four menus and the receipt under `body-slot-pane-menus`. The container,
 *  the head row, the grip and its drops, the collapse control and the resize strip are `composePaneTemplates`' — the module
 *  declares `head`/`body` as CONTENT ids and states nothing about the chrome (`D-379`). **THE SPLIT IS TWO CONTRIBUTIONS AND
 *  NOT ONE**, because the two pieces stand under two different host nodes and `ctx.graph` is the only placement act.
 */
const titleNode = (): Record<string, unknown> => ({
  type: 'div',
  css: { id: 'menus-head' },
  props: { id: 'menus-head' },
  content: PANE_NAME,
})

const bodyNode = (): Record<string, unknown> => ({
  type: 'div',
  css: { id: 'menus-body' },
  props: { id: 'menus-body' },
  children: [
    menuNode(MENUS_SLOT.file, 'File', [itemNode('Quit', 'quit', false)]),
    menuNode(MENUS_SLOT.edit, 'Edit', [
      itemNode('Undo', 'undo', true),
      itemNode('Redo', 'redo', true),
      itemNode('Cut', 'cut', true),
      itemNode('Copy', 'copy', true),
      itemNode('Paste', 'paste', true),
      itemNode('Delete', 'delete', true),
      itemNode('Select All', 'selectall', true),
    ]),
    menuNode(MENUS_SLOT.view, 'View', [
      itemNode('Reload', 'reload', false),
      itemNode('Force Reload', 'forcereload', false),
      itemNode('Toggle Developer Tools', 'toggledevtools', false),
      itemNode('Actual Size', 'resetzoom', true),
      itemNode('Zoom In', 'zoomin', true),
      itemNode('Zoom Out', 'zoomout', true),
      itemNode('Toggle Full Screen', 'togglefullscreen', true),
      overlayOpenNode(),
    ]),
    menuNode(MENUS_SLOT.window, 'Window', [
      itemNode('Minimize', 'minimize', false),
      itemNode('Zoom', 'zoom', false),
      itemNode('Close', 'close', false),
    ]),
    {
      type: 'div',
      css: { id: 'menus-receipt' },
      props: { id: 'menus-receipt' },
    },
  ],
})

/** **THE MODULE'S TWO CONTRIBUTIONS** — the title and the body content, each under the host template's slot (`D-386`). */
const titleContribution = { parent: 'title-slot-pane-menus', nodes: [titleNode()] }
const bodyContribution = { parent: 'body-slot-pane-menus', nodes: [bodyNode()] }

/** A module's client half is a function STRING: it is evaluated in the channel's ctx and `ctx.graph` records the
 *  contribution, which the composition merges before the next compile (`S-15`, `S-20`). */
const client = `function (ctx) {
  ctx.graph(${JSON.stringify(titleContribution)});
  ctx.graph(${JSON.stringify(bodyContribution)});
}`

// **THE WIRE SHAPE CARRIES `client` AND `ModuleManifest` DOES NOT SPELL IT** (measured: `src/main/modules/activation.ts`
// reads `manifest.client`; `src/shared/types.ts`'s `ModuleManifest` names only `entry`). The intersection states the member
// where it is used rather than widening a shared contract this step does not own — the same reading `activation.ts` takes.
type ModuleSourceManifest = ModuleManifest & { readonly client: string }

const manifest: ModuleSourceManifest = {
  name: 'menus',
  version: '1.1.0',
  capabilities: {
    // ONE declaration, and the record id moves with the pane: the foundation stops declaring it in the same edit, so the
    // registry admits this one (`C-4`, `ASM-MM-1`). `zone` is the geometry source a CREATION with no stored record reads;
    // the pane stands in the foundation's `top` zone and its stored record already states the same member.
    panes: [{ paneId: PANE_ID, zone: 'top', head: 'menus-head', body: 'menus-body' }],
  },
  client,
}

export default manifest
