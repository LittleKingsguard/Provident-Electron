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
const GRIP_ID = 'menus-grab'
const PANE_NAME = 'Menus'
const ZONES: readonly string[] = ['top', 'bottom', 'left', 'right']

/** One zone drop: the overlay a press on the grip reveals and a drag resolves against. Its `pane` names the RECORD and
 *  its `zone` the destination; the box is the gesture's transient and is authored nowhere (`D-129`, `D-174`). */
const dropNode = (zone: string): Record<string, unknown> => ({
  type: 'div',
  css: {
    id: `${GRIP_ID}-${zone}`,
    classes: ['pane-drop'],
    style: { position: 'fixed', cursor: 'pointer', opacity: '0' },
  },
  props: { id: `${GRIP_ID}-${zone}`, pane: PANE_ID, zone },
  content: zone,
  handlers: [{ name: 'pane-move', event: 'click', body: NOOP_BODY }],
})

/** One menu item: the label is authored text, the role is the Electron template's own word, and only the eleven the
 *  route admits carry the shared `menu-item` handler (the seven refused ones are refused by `main`, not by a mark). */
const itemNode = (label: string, role: string, handled: boolean): Record<string, unknown> => ({
  type: 'div',
  css: { classes: ['menu-item'] },
  props: { role },
  content: label,
  ...(handled ? { handlers: [{ name: 'menu-item', event: 'click', body: NOOP_BODY }] } : {}),
})

const menuNode = (name: string, children: readonly Record<string, unknown>[]): Record<string, unknown> => ({
  type: 'div',
  css: { classes: ['menus-menu'] },
  props: { tabindex: '0' },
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

/** **THE PANE'S WHOLE FOREST** — the container (`props.pane` for the census), its head row (grip + collapse), and its body
 *  (strip, four menus, receipt). The structure, the ids, the classes, the roles and the labels are the pre-move bytes; the
 *  two deliberate differences are the census operand on the container and the fact that the pane now arrives after boot. */
const paneNode = (): Record<string, unknown> => ({
  type: 'div',
  css: { id: PANE_ID, style: { height: '100%' } },
  props: { id: PANE_ID, pane: PANE_ID },
  // THE PANE'S HALF OF THE ZONE BINDING: it CONSUMES whichever zone stands nearest above it into its own `css.classes`,
  // so its form, its grip's edge and the menus' stack follow the POSITION the engine resolved (`D-265`).
  component: { reference: 'zone-format', target: 'css.classes' },
  children: [
    {
      type: 'div',
      css: { id: 'menus-head', classes: ['pane-head'] },
      props: { id: 'menus-head' },
      children: [
        {
          type: 'div',
          css: { id: GRIP_ID, classes: ['pane-grab'], style: { cursor: 'grab', width: '14px', height: '14px' } },
          props: { id: GRIP_ID, tabindex: '0', name: PANE_NAME },
          content: '⠿',
          children: ZONES.map((zone) => dropNode(zone)),
        },
        {
          type: 'div',
          css: { id: 'menus-collapse', classes: ['pane-collapse'] },
          props: { id: 'menus-collapse', tabindex: '0', pane: PANE_ID },
          handlers: [{ name: 'pane-collapse', event: 'click', body: NOOP_BODY }],
        },
      ],
    },
    {
      type: 'div',
      css: { id: 'menus-body', classes: ['pane-body'] },
      props: { id: 'menus-body' },
      children: [
        {
          type: 'div',
          css: { id: 'menus-vertical', classes: ['gutter-handle'], style: { cursor: 'col-resize', width: '14px' } },
          props: { id: 'menus-vertical', axis: 'menus-vertical' },
          content: '',
          handlers: [{ name: 'menus-vertical-drag', event: 'pointerdown', body: NOOP_BODY }],
        },
        menuNode('File', [itemNode('Quit', 'quit', false)]),
        menuNode('Edit', [
          itemNode('Undo', 'undo', true),
          itemNode('Redo', 'redo', true),
          itemNode('Cut', 'cut', true),
          itemNode('Copy', 'copy', true),
          itemNode('Paste', 'paste', true),
          itemNode('Delete', 'delete', true),
          itemNode('Select All', 'selectall', true),
        ]),
        menuNode('View', [
          itemNode('Reload', 'reload', false),
          itemNode('Force Reload', 'forcereload', false),
          itemNode('Toggle Developer Tools', 'toggledevtools', false),
          itemNode('Actual Size', 'resetzoom', true),
          itemNode('Zoom In', 'zoomin', true),
          itemNode('Zoom Out', 'zoomout', true),
          itemNode('Toggle Full Screen', 'togglefullscreen', true),
          overlayOpenNode(),
        ]),
        menuNode('Window', [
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
    },
  ],
})

/** **THE MODULE'S ONE CONTRIBUTION** — the pane's forest under the zone node the foundation keeps (`C-6`). */
const contribution = { parent: 'top', nodes: [paneNode()] }

/** A module's client half is a function STRING: it is evaluated in the channel's ctx and `ctx.graph` records the
 *  contribution, which the composition merges before the next compile (`S-15`, `S-20`). */
const client = `function (ctx) {
  ctx.graph(${JSON.stringify(contribution)});
}`

// **THE WIRE SHAPE CARRIES `client` AND `ModuleManifest` DOES NOT SPELL IT** (measured: `src/main/modules/activation.ts`
// reads `manifest.client`; `src/shared/types.ts`'s `ModuleManifest` names only `entry`). The intersection states the member
// where it is used rather than widening a shared contract this step does not own — the same reading `activation.ts` takes.
type ModuleSourceManifest = ModuleManifest & { readonly client: string }

const manifest: ModuleSourceManifest = {
  name: 'menus',
  version: '1.0.0',
  capabilities: {
    // ONE declaration, and the record id moves with the pane: the foundation stops declaring it in the same edit, so the
    // registry admits this one (`C-4`, `ASM-MM-1`). `zone` is the geometry source a CREATION with no stored record reads;
    // the pane stands in the foundation's `top` zone and its stored record already states the same member.
    panes: [{ paneId: PANE_ID, zone: 'top', head: 'menus-head', body: 'menus-body' }],
  },
  client,
}

export default manifest
