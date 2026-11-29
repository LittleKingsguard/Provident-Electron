// src/modules/demo/index.ts — **THE DEMO CONTENTS AS A MODULE** (`S-27`'s acceptance conversion; `D-328`'s attach point).
//
// WHAT THIS IS. The record's two terminal pages — `tabs-landing-page` (the `h1` and the four cards) and `tabs-error-page` —
// are AUTHORED HERE and nowhere else. The stage keeps no id (`D-177`/`D-185`); the foundation authors ONE style-less
// `demo-contents` placeholder in it and this module contributes the pages under that id (`D-328`).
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
  "parent": "demo-contents",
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
                "id": "gutter-pane",
                "classes": [
                  "gutter-pane"
                ],
                "style": {
                  "display": "flex",
                  "align-items": "stretch"
                }
              },
              "props": {
                "id": "gutter-pane",
                "resizable": "true",
                "pane": "pane-a"
              },
              "component": {
                "reference": "zone-format",
                "target": "css.classes"
              },
              "children": [
                {
                  "type": "div",
                  "css": {
                    "id": "gutter-head",
                    "classes": [
                      "pane-head"
                    ]
                  },
                  "props": {
                    "id": "gutter-head"
                  },
                  "children": [
                    {
                      "type": "div",
                      "css": {
                        "id": "gutter-grab",
                        "classes": [
                          "pane-grab"
                        ],
                        "style": {
                          "cursor": "grab",
                          "width": "14px",
                          "height": "14px"
                        }
                      },
                      "props": {
                        "id": "gutter-grab",
                        "tabindex": "0",
                        "name": "Stage"
                      },
                      "content": "\u283f",
                      "children": [
                        {
                          "type": "div",
                          "css": {
                            "id": "gutter-grab-top",
                            "classes": [
                              "pane-drop"
                            ],
                            "style": {
                              "position": "fixed",
                              "cursor": "pointer",
                              "opacity": "0"
                            }
                          },
                          "props": {
                            "id": "gutter-grab-top",
                            "pane": "pane-a",
                            "zone": "top"
                          },
                          "content": "top",
                          "handlers": [
                            {
                              "name": "pane-move",
                              "event": "click",
                              "body": "function (ctx) {\n  void ctx;\n}"
                            }
                          ]
                        },
                        {
                          "type": "div",
                          "css": {
                            "id": "gutter-grab-bottom",
                            "classes": [
                              "pane-drop"
                            ],
                            "style": {
                              "position": "fixed",
                              "cursor": "pointer",
                              "opacity": "0"
                            }
                          },
                          "props": {
                            "id": "gutter-grab-bottom",
                            "pane": "pane-a",
                            "zone": "bottom"
                          },
                          "content": "bottom",
                          "handlers": [
                            {
                              "name": "pane-move",
                              "event": "click",
                              "body": "function (ctx) {\n  void ctx;\n}"
                            }
                          ]
                        },
                        {
                          "type": "div",
                          "css": {
                            "id": "gutter-grab-left",
                            "classes": [
                              "pane-drop"
                            ],
                            "style": {
                              "position": "fixed",
                              "cursor": "pointer",
                              "opacity": "0"
                            }
                          },
                          "props": {
                            "id": "gutter-grab-left",
                            "pane": "pane-a",
                            "zone": "left"
                          },
                          "content": "left",
                          "handlers": [
                            {
                              "name": "pane-move",
                              "event": "click",
                              "body": "function (ctx) {\n  void ctx;\n}"
                            }
                          ]
                        },
                        {
                          "type": "div",
                          "css": {
                            "id": "gutter-grab-right",
                            "classes": [
                              "pane-drop"
                            ],
                            "style": {
                              "position": "fixed",
                              "cursor": "pointer",
                              "opacity": "0"
                            }
                          },
                          "props": {
                            "id": "gutter-grab-right",
                            "pane": "pane-a",
                            "zone": "right"
                          },
                          "content": "right",
                          "handlers": [
                            {
                              "name": "pane-move",
                              "event": "click",
                              "body": "function (ctx) {\n  void ctx;\n}"
                            }
                          ]
                        }
                      ]
                    },
                    {
                      "type": "div",
                      "css": {
                        "id": "gutter-collapse",
                        "classes": [
                          "pane-collapse"
                        ]
                      },
                      "props": {
                        "id": "gutter-collapse",
                        "tabindex": "0",
                        "pane": "pane-a"
                      },
                      "handlers": [
                        {
                          "name": "pane-collapse",
                          "event": "click",
                          "body": "function (ctx) {\n  void ctx;\n}"
                        }
                      ]
                    }
                  ]
                },
                {
                  "type": "div",
                  "css": {
                    "id": "gutter-body",
                    "classes": [
                      "pane-body"
                    ]
                  },
                  "props": {
                    "id": "gutter-body"
                  },
                  "children": [
                    {
                      "type": "div",
                      "css": {
                        "id": "gutter-horizontal",
                        "classes": [
                          "gutter-handle"
                        ],
                        "style": {
                          "cursor": "row-resize",
                          "height": "14px",
                          "align-self": "flex-start",
                          "margin-left": "auto"
                        }
                      },
                      "props": {
                        "id": "gutter-horizontal",
                        "axis": "gutter-horizontal"
                      },
                      "content": "",
                      "handlers": [
                        {
                          "name": "gutter-drag",
                          "event": "pointerdown",
                          "body": "function (ctx) {\n  void ctx;\n}"
                        }
                      ]
                    },
                    {
                      "type": "div",
                      "css": {
                        "id": "gutter-target",
                        "classes": [
                          "gutter-target"
                        ],
                        "style": {
                          "width": "100px",
                          "min-height": "28px"
                        }
                      },
                      "props": {
                        "id": "gutter-target"
                      },
                      "content": "resizable pane"
                    }
                  ]
                }
              ]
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

const client = `function (ctx) {
  ctx.graph(${JSON.stringify(contribution)});
}`

// **THE WIRE SHAPE CARRIES `client` AND `ModuleManifest` DOES NOT SPELL IT** (measured at `S-26`: `activation.ts` reads
// `manifest.client`; `src/shared/types.ts` names only `entry`). The intersection states the member where it is used.
type ModuleSourceManifest = ModuleManifest & { readonly client: string }

const manifest: ModuleSourceManifest = {
  name: 'demo',
  version: '1.0.0',
  capabilities: {
    panes: [{ paneId: 'pane-a', head: 'gutter-head', body: 'gutter-body' }],
  },
  client,
}

export default manifest
