// src/modules/workspace/index.ts — **THE FOUNDATION'S PANE/ZONE MANAGEMENT** (`D-474`): the gutter pane, the inspector, the
// `gutter-zone` and the resizable target. These are FOUNDATION TOOLING, not sample content: the foundation build excludes
// the `demo` module by design, and this module ships alongside `menus` so the pane/zone management is present in the
// downstream prebuild. The host composes every pane's chrome (grip, drops, collapse, strip); this module declares the
// panes and the zone, authors their content, and states no chrome of its own.
import type { ModuleManifest } from '../../shared/types.js'

/** **THE GUTTER CARD — THE ZONE'S ONE PLACE IN THE STAGE** (`D-392`, D2b-2): the card lays its panes side by side, so the
 *  extent a person drags is `pane-a`'s width. The card is a STAGE child (not one of the demo's pages), so it stands beside
 *  whatever page the stage shows. */
const contribution = {
  parent: 'stage',
  nodes: [
{
          "type": "section",
          "css": {
            "id": "gutter-card",
            "classes": [
              "card"
            ]
          },
          "children": [
            {
              "type": "h2",
              "content": "Gutter (drag to resize)"
            },
            {
              "type": "div",
              "css": {
                "id": "gutter-zone",
                "classes": [
                  "gutter-zone"
                ],
                "style": {
                  "display": "flex",
                  "align-items": "stretch"
                }
              },
              "props": {
                "id": "gutter-zone",
                "zone": "gutter-zone"
              },
              "component": {
                "reference": "zone-format",
                "value": [
                  "pane-in-stage"
                ]
              }
            },
            {
              "type": "div",
              "css": {
                "id": "gutter-status",
                "classes": [
                  "gutter-status"
                ]
              },
              "props": {
                "id": "gutter-status"
              }
            }
          ]
        }
  ],
}

/** **THE GUTTER PANE'S CONTENT — TWO PIECES, THE CHROME THE HOST'S** (`D-392`, D2b-2; `D-386`'s shape): a title and the body
 *  content (the resizable target). The head row, grip and drops, collapse control and resize strip are
 *  `composePaneTemplates`'; the pane's place is `#gutter-zone`, a ZONE this module declares — a position INSIDE the stage, whose
 *  form is the stage's own class (`pane-in-stage`), so the card's box and the sheet's stage rules keep applying. */
const gutterTitle = (): Record<string, unknown> => ({
  type: 'div',
  css: { id: 'gutter-head' },
  props: { id: 'gutter-head' },
  content: 'Gutter',
})

const gutterBody = (): Record<string, unknown> => ({
  type: 'div',
  css: { id: 'gutter-body' },
  props: { id: 'gutter-body' },
  children: [
    {
      type: 'div',
      css: { id: 'gutter-target', classes: ['gutter-target'], style: { width: '100px', 'min-height': '28px' } },
      props: { id: 'gutter-target' },
      content: 'resizable pane',
    },
  ],
})

const gutterTitleContribution = { parent: 'title-slot-pane-a', nodes: [gutterTitle()] }
const gutterBodyContribution = { parent: 'body-slot-pane-a', nodes: [gutterBody()] }


/** **THE INSPECTOR'S CONTENT — TWO PIECES, THE CHROME THE HOST'S** (`D-399`, D1b; `D-386`'s shape): a title (`inspector-head`,
 *  the pane's name) and its body content (`inspector-body`, the `'No selection'` placeholder `D-259` chose). **THE FOREST IS
 *  THE HOST TEMPLATE'S NOW**: the container, head row, grip and four drops, collapse control and resize strip are
 *  `composePaneTemplates`' — the module declares the pane, names its two content ids, and states nothing about the chrome.
 *  **THE PLACEHOLDER IS IN THE CONTENT AND NOT THE TITLE**: `'No selection'` is what an inspector says when nothing is selected,
 *  and it cannot be mistaken for the pane's name. */
const inspectorTitle = (): Record<string, unknown> => ({
  type: 'div',
  css: { id: 'inspector-head' },
  props: { id: 'inspector-head' },
  content: 'Inspector',
})

const inspectorBody = (): Record<string, unknown> => ({
  type: 'div',
  css: { id: 'inspector-body' },
  props: { id: 'inspector-body' },
  content: 'No selection',
})

const inspectorTitleContribution = { parent: 'title-slot-pane-inspector', nodes: [inspectorTitle()] }
const inspectorBodyContribution = { parent: 'body-slot-pane-inspector', nodes: [inspectorBody()] }

const client = `function (ctx) {
  ctx.graph(${JSON.stringify(contribution)});
  ctx.graph(${JSON.stringify(inspectorTitleContribution)});
  ctx.graph(${JSON.stringify(inspectorBodyContribution)});
  ctx.graph(${JSON.stringify(gutterTitleContribution)});
  ctx.graph(${JSON.stringify(gutterBodyContribution)});
}`

// THE WIRE SHAPE CARRIES `client` AND `ModuleManifest` DOES NOT SPELL IT (measured at `S-26`): the intersection states the
// member where it is used.
type ModuleSourceManifest = ModuleManifest & { readonly client: string }

const manifest: ModuleSourceManifest = {
  name: 'workspace',
  version: '1.0.0',
  capabilities: {
    panes: [
      { paneId: 'pane-a', zone: 'gutter-zone', head: 'gutter-head', body: 'gutter-body' },
      { paneId: 'pane-inspector', zone: 'top', head: 'inspector-head', body: 'inspector-body' },
    ],
    zones: [{ zoneId: 'gutter-zone', size: 100, axis: 'horizontal' }],
  },
  client,
}

export default manifest
