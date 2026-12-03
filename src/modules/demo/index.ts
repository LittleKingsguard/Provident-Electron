// src/modules/demo/index.ts — **THE DEMO CONTENTS AS A MODULE** (`S-27`'s acceptance conversion; `D-328`'s attach point).
//
// WHAT THIS IS. The record's two terminal pages — `tabs-landing-page` (the `h1` and the four cards) and `tabs-error-page` —
// are AUTHORED HERE and nowhere else. The stage keeps no id (`D-177`/`D-185`); the foundation authors ONE style-less
// STAGE node in it and this module contributes the pages under that id (`D-397`; the `demo-contents` placeholder of `D-328` retired).
//
// **AND THE STAGE PANE TRAVELS WITH THE GUTTER CARD** (`AN-40`): `gutter-pane` — `pane-a`'s node — is inside that card, so
// this module also DECLARES the pane (`{paneId: 'pane-a', head: 'gutter-head', body: 'gutter-body'}`, no `zone`: `C-9`'s
// absence rule is the stage). The foundation stops declaring `pane-a` in the same edit, so one author holds the address.
//
// **THE FOREST IS DATA AND THE CLIENT IS A STRING** (`D-326`): the build serialises the default export to
// `dist/modules/demo.json`, and `src/main/modules/seed.ts` seeds the census row. `admitSource` refuses the bare token
// `window` anywhere in a module's text; the bodies below reach `ctx.tree` and `ctx.clientAPI` and never it.
import type { ModuleManifest } from '../../shared/types.js'

/** The contribution the client registers: the two pages under the foundation's placeholder, the pane's operand on its
 *  container (`props.pane`), and the bodies the wiring installs over by NAME. */
const contribution = {
  "parent": "stage",
  "nodes": [
    {
      "type": "section",
      "css": {
        "id": "tabs-landing-page",
        "classes": [
          "card",
          "tabs-page"
        ],
        "style": {
          "display": "block"
        }
      },
      "props": {
        "id": "tabs-landing-page",
        "role": "page"
      },
      "content": "Landing",
      "handlers": [
        {
          "name": "tabs-landing-page-open",
          "event": "click",
          "body": "function (ctx) {\n  void ctx;\n}"
        }
      ],
      "children": [
        {
          "type": "h1",
          "content": "Provident-Electron \u2014 MCP endpoint demo"
        },
        {
          "type": "section",
          "css": {
            "id": "counter-card",
            "classes": [
              "card"
            ]
          },
          "children": [
            {
              "type": "h2",
              "content": "Counter"
            },
            {
              "type": "div",
              "css": {
                "id": "counter",
                "classes": [
                  "counter-value"
                ]
              },
              "props": {
                "id": "counter"
              },
              "content": "0"
            },
            {
              "type": "button",
              "css": {
                "id": "inc",
                "classes": [
                  "btn"
                ]
              },
              "content": "Increment (+1)",
              "handlers": [
                {
                  "name": "inc",
                  "event": "click",
                  "body": "function (ctx) {\n  const all = ctx.tree.allNodes();\n  const node = all.find(function (n) { return n && n.props && n.props.id === 'counter'; });\n  if (!node) return;\n  const cur = Number(node.content ?? 0);\n  ctx.clientAPI.apply(node.id, [{ targetProp: 'content', mode: 'replace', value: String(cur + 1) }]);\n}"
                }
              ]
            },
            {
              "type": "button",
              "css": {
                "id": "dec",
                "classes": [
                  "btn"
                ]
              },
              "content": "Decrement (-1)",
              "handlers": [
                {
                  "name": "dec",
                  "event": "click",
                  "body": "function (ctx) {\n  const all = ctx.tree.allNodes();\n  const node = all.find(function (n) { return n && n.props && n.props.id === 'counter'; });\n  if (!node) return;\n  const cur = Number(node.content ?? 0);\n  ctx.clientAPI.apply(node.id, [{ targetProp: 'content', mode: 'replace', value: String(cur - 1) }]);\n}"
                }
              ]
            },
            {
              "type": "button",
              "css": {
                "id": "reset",
                "classes": [
                  "btn"
                ]
              },
              "content": "Reset",
              "handlers": [
                {
                  "name": "reset",
                  "event": "click",
                  "body": "function (ctx) {\n  const all = ctx.tree.allNodes();\n  const node = all.find(function (n) { return n && n.props && n.props.id === 'counter'; });\n  if (!node) return;\n  ctx.clientAPI.apply(node.id, [{ targetProp: 'content', mode: 'replace', value: '0' }]);\n}"
                }
              ]
            }
          ]
        },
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
        },
        {
          "type": "section",
          "css": {
            "id": "echo-card",
            "classes": [
              "card"
            ]
          },
          "children": [
            {
              "type": "h2",
              "content": "Echo (input -> echo-out)"
            },
            {
              "type": "input",
              "css": {
                "id": "echo-input"
              },
              "props": {
                "id": "echo-input"
              },
              "handlers": [
                {
                  "name": "echo",
                  "event": "input",
                  "body": "function (ctx, value) {\n  const all = ctx.tree.allNodes();\n  const node = all.find(function (n) { return n && n.props && n.props.id === 'echo-out'; });\n  if (!node) return;\n  const t = value == null ? '' : String(value);\n  ctx.clientAPI.apply(node.id, [{ targetProp: 'content', mode: 'replace', value: t }]);\n}"
                }
              ]
            },
            {
              "type": "div",
              "css": {
                "id": "echo-out",
                "classes": [
                  "echo-out"
                ]
              },
              "props": {
                "id": "echo-out"
              },
              "content": "(nothing yet)"
            }
          ]
        },
        {
          "type": "section",
          "css": {
            "id": "theme-card",
            "classes": [
              "card"
            ]
          },
          "children": [
            {
              "type": "h2",
              "content": "Appearance (demo)"
            },
            {
              "type": "button",
              "css": {
                "id": "theme-dark",
                "classes": [
                  "btn"
                ]
              },
              "props": {
                "value": "dark"
              },
              "content": "Dark",
              "handlers": [
                {
                  "name": "theme-set",
                  "event": "click",
                  "body": "function (ctx, value) {\n      const authoredToken = 'dark';\n      void authoredToken;\n      const all = ctx.tree.allNodes();\n      const node = all.find(function (n) { return n && n.props && n.props.id === 'theme-setting'; });\n      if (!node) return;\n      let carried = '';\n      try { carried = value == null ? '' : String(value); } catch (ignored) { return; }\n      try { ctx.clientAPI.apply(node.id, [{ targetProp: 'content', mode: 'replace', value: carried }]); } catch (e) { void e; }\n    }"
                }
              ]
            },
            {
              "type": "button",
              "css": {
                "id": "theme-light",
                "classes": [
                  "btn"
                ]
              },
              "props": {
                "value": "light"
              },
              "content": "Light",
              "handlers": [
                {
                  "name": "theme-set",
                  "event": "click",
                  "body": "function (ctx, value) {\n      const authoredToken = 'light';\n      void authoredToken;\n      const all = ctx.tree.allNodes();\n      const node = all.find(function (n) { return n && n.props && n.props.id === 'theme-setting'; });\n      if (!node) return;\n      let carried = '';\n      try { carried = value == null ? '' : String(value); } catch (ignored) { return; }\n      try { ctx.clientAPI.apply(node.id, [{ targetProp: 'content', mode: 'replace', value: carried }]); } catch (e) { void e; }\n    }"
                }
              ]
            },
            {
              "type": "div",
              "css": {
                "id": "theme-setting",
                "classes": [
                  "theme-setting"
                ]
              },
              "props": {
                "id": "theme-setting"
              },
              "content": "dark"
            }
          ]
        }
      ]
    },
    {
      "type": "section",
      "css": {
        "id": "tabs-error-page",
        "classes": [
          "card",
          "tabs-page"
        ],
        "style": {
          "display": "block"
        }
      },
      "props": {
        "id": "tabs-error-page",
        "role": "page"
      },
      "content": "Tab error",
      "handlers": [
        {
          "name": "tabs-error-page-open",
          "event": "click",
          "body": "function (ctx) {\n  void ctx;\n}"
        }
      ]
    }
  ]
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


/** **THE SECOND ZONE-RESIDENT PANE — AND THE FOUNDATION NO LONGER AUTHORS IT** (`D-398`, D1a): the inspector's whole forest moves
 *  here UNCHANGED (the same ids, classes, authored handlers and styles), because it exists to give a zone two panes and that is
 *  a DEMO need, not the base foundation's. **THE ONE DATA CHANGE THE MOVE NEEDS IS THE CENSUS OPERAND**: the container carries
 *  `props.pane`, so the census's LEGACY arm resolves it exactly as it resolved the menus at `S-26` — no template, no sheet and
 *  no forest row moves with it.
 *
 *  The shapes are the envelope's factories' outputs, spelled as data: the grip's glyph and `name`, its four zone drops with
 *  `props.pane`/`props.zone` and the declared no-op pair the wiring replaces, the collapse control's pair, and the strip's
 *  `gutter-handle` with its axis token. **THE BODY'S PLACEHOLDER IS `'No selection'`** (`D-259`'s chosen phrase, never the
 *  pane's name). */
const NOOP_BODY = 'function (ctx) {\n  void ctx;\n}'
const INSPECTOR_ID = 'pane-inspector'
const INSPECTOR_NAME = 'Inspector'
const MOVE_DESTINATIONS: readonly string[] = ['top', 'bottom', 'left', 'right']

const moveDropNode = (id: string, paneId: string, zone: string): Record<string, unknown> => ({
  type: 'div',
  css: { id, classes: ['pane-drop'], style: { position: 'fixed', cursor: 'pointer', opacity: '0' } },
  props: { id, pane: paneId, zone },
  content: zone,
  handlers: [{ name: 'pane-move', event: 'click', body: NOOP_BODY }],
})

const moveGripNode = (id: string, paneId: string, name: string): Record<string, unknown> => ({
  type: 'div',
  css: { id, classes: ['pane-grab'], style: { cursor: 'grab', width: '14px', height: '14px' } },
  props: { id, tabindex: '0', name },
  content: '⠿',
  children: MOVE_DESTINATIONS.map((zone) => moveDropNode(`${id}-${zone}`, paneId, zone)),
})

const collapseNode = (id: string, paneId: string): Record<string, unknown> => ({
  type: 'div',
  css: { id, classes: ['pane-collapse'] },
  props: { id, tabindex: '0', pane: paneId },
  handlers: [{ name: 'pane-collapse', event: 'click', body: NOOP_BODY }],
})

const inspectorPane = (): Record<string, unknown> => ({
  type: 'div',
  css: { id: INSPECTOR_ID, style: { height: '100%' } },
  props: { id: INSPECTOR_ID, pane: INSPECTOR_ID },
  component: { reference: 'zone-format', target: 'css.classes' },
  children: [
    {
      type: 'div',
      css: { id: 'inspector-head', classes: ['pane-head'] },
      props: { id: 'inspector-head' },
      children: [
        moveGripNode('inspector-grab', INSPECTOR_ID, INSPECTOR_NAME),
        collapseNode('inspector-collapse', INSPECTOR_ID),
      ],
    },
    {
      type: 'div',
      css: { id: 'inspector-body', classes: ['pane-body'] },
      props: { id: 'inspector-body' },
      content: 'No selection',
      children: [
        {
          type: 'div',
          css: { id: 'inspector-vertical', classes: ['gutter-handle'], style: { cursor: 'col-resize', width: '14px' } },
          props: { id: 'inspector-vertical', axis: 'inspector-vertical' },
          content: '',
          handlers: [{ name: 'inspector-drag', event: 'pointerdown', body: NOOP_BODY }],
        },
      ],
    },
  ],
})

/** **THE INSPECTOR'S OWN CONTRIBUTION, UNDER THE `top` ZONE** (`D-398`): the second pane stands in the zone the foundation keeps,
 *  exactly where the envelope authored it — the author moved, the position did not. */
const inspectorContribution = { parent: 'top', nodes: [inspectorPane()] }

const client = `function (ctx) {
  ctx.graph(${JSON.stringify(contribution)});
  ctx.graph(${JSON.stringify(inspectorContribution)});
  ctx.graph(${JSON.stringify(gutterTitleContribution)});
  ctx.graph(${JSON.stringify(gutterBodyContribution)});
}`

// **THE WIRE SHAPE CARRIES `client` AND `ModuleManifest` DOES NOT SPELL IT** (measured at `S-26`: `activation.ts` reads
// `manifest.client`; `src/shared/types.ts` names only `entry`). The intersection states the member where it is used.
type ModuleSourceManifest = ModuleManifest & { readonly client: string }

const manifest: ModuleSourceManifest = {
  name: 'demo',
  version: '1.0.0',
  capabilities: {
    panes: [
      // **`pane-a` STANDS IN A ZONE THE MODULE DECLARES** (`D-392`, D2b-2): the gutter card's own zone, inside the stage —
      // the structured form of a pane inside content, with the host's template as its chrome.
      { paneId: 'pane-a', zone: 'gutter-zone', head: 'gutter-head', body: 'gutter-body' },
      // **THE INSPECTOR IS THE DEMO'S TOO** (`D-398`, D1a): the second zone-resident pane, declared by its new author.
      { paneId: 'pane-inspector', zone: 'top', head: 'inspector-head', body: 'inspector-body' },
    ],
    zones: [{ zoneId: 'gutter-zone', size: 100 }],
  },
  client,
}

export default manifest
