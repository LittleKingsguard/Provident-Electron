// src/shared/public-projection.ts — **THE SANITIZED PUBLIC PROJECTION** (FR-PROVIDENT-ELECTRON-01, B-2; `D-635`).
//
// WHAT IT IS. One unit's authored graph, plus its `PublicPresentationConfig`, written to a CHROME-LESS HTML fragment: the
// public page of a published unit. It is PURE — no fs, no host, no Electron, no `node:` builtin — so it can be driven by a
// battery, by the store, and (if a public surface is ever added) by a route.
//
// WHY IT OWNS ITS OWN WRITER, SAID PLAINLY. Provident-Node's design reuses "the existing shared render sanitizer". THIS HOST
// HAS NONE TO REUSE: the app's HTML is produced by `provident-ssr`'s DOM-bound adapter from a live graph, and there is no
// shared function that turns authored nodes into a public page. So this file carries the closed writer itself — a FIXED tag
// set, a FIXED per-tag attribute set, escaped text and nothing else — and the difference is named here, in the guide and in
// the record rather than papered over with an import that does not exist.
//
// THE RULES, EACH A NAMED REFUSAL (`render-content-refused`, `render-style-refused`, `render-url-refused`,
// `public-presentation-refused`):
//   · An unknown tag, an unknown attribute, a non-string `content`, or an `on*` handler refuses the node.
//   · A `css` member refuses: the public page styles itself from the PRESENTATION's tokens, never from a node.
//   · A URL is `https:`, a same-origin path (`/…`) or a fragment (`#…`); `javascript:`, `data:text/html` and every other
//     scheme refuse. An image `src` may be a bounded `data:image/…` URL and nothing else.
//   · Theme tokens are token-named (`[a-z][a-z0-9-]*`) and value-bounded, with `url(`, `expression`, `;`, `}` and comments
//     refused: the tokens become CSS custom properties and nothing else.
//   · The fragment is bounded by `public.maxRenderBytes`, the tree by a depth and a node count.
//
// **NO FOUR-ZONE SHELL, NO TABS, NO MENUS, NO OPERATOR DOM**: this file has no vocabulary for them, and the tag set below is
// the whole of what it can write.
import type { AstralAnswer, AstralJson, HostedUnitMetadata, PublicPresentationConfig } from './astral-contracts.js'
import type { Refusal, RefusalName } from './refusal.js'

/** **THE CLOSED TAG SET** — prose and structure, and not one element that loads, runs, submits or styles. */
const TAGS: ReadonlySet<string> = new Set([
  'div', 'span', 'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'section', 'article', 'header', 'footer', 'main', 'aside',
  'nav', 'ul', 'ol', 'li', 'dl', 'dt', 'dd', 'em', 'strong', 'b', 'i', 'u', 's', 'small', 'sub', 'sup', 'code', 'pre',
  'blockquote', 'q', 'cite', 'abbr', 'time', 'figure', 'figcaption', 'table', 'caption', 'thead', 'tbody', 'tfoot',
  'tr', 'th', 'td', 'a', 'img', 'br', 'hr',
])

/** **THE VOID ELEMENTS** — written without a closing tag, exactly as the shared adapter's `VOID_TAGS` says. */
const VOID: ReadonlySet<string> = new Set(['br', 'hr', 'img'])

/** **THE CLOSED ATTRIBUTE SET, PER TAG** — a global four and the four tags that need one more. */
const GLOBAL_ATTRS: readonly string[] = ['id', 'class', 'title', 'lang', 'dir']
const ATTRS: Readonly<Record<string, readonly string[]>> = {
  a: ['href', 'rel'],
  img: ['src', 'alt', 'width', 'height'],
  ol: ['start'],
  time: ['datetime'],
  th: ['colspan', 'rowspan', 'scope'],
  td: ['colspan', 'rowspan'],
}

/** **THE BOUNDS THE PROJECTION OWNS** (the render's own, beside the store's): depth, node count and the fragment's size. */
const MAX_DEPTH = 16
const MAX_NODES = 2_000
const MAX_RENDER_BYTES = 4 * 1024 * 1024
const MAX_TOKENS = 64
const MAX_TOKEN_VALUE = 64

/** The CSP a host would send with this fragment **if it had a surface to send it on** (`D-632`: this host does not). It is
 *  returned as a value so a later route, or a consumer's own host, does not have to re-invent it. */
export const PUBLIC_PROJECTION_CSP = "default-src 'none'; img-src data: https:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"

export interface PublicProjection {
  readonly html: string
  readonly title: string
  /** The CSP the caller should set beside the fragment; carried even though no listener here sends it. */
  readonly csp: string
}

const refuse = (reason: RefusalName, subject: string, message: string): Refusal => ({ status: 'refused', reason, subject, message })

/** **EVERY CHARACTER THAT COULD CLOSE A TAG OR AN ATTRIBUTE IS ESCAPED**: text is text, never markup. */
const escapeText = (text: string): string =>
  text.replace(/&/gu, '&amp;').replace(/</gu, '&lt;').replace(/>/gu, '&gt;').replace(/"/gu, '&quot;').replace(/'/gu, '&#39;')

const isObject = (value: unknown): value is Record<string, AstralJson> => value !== null && typeof value === 'object' && !Array.isArray(value)

/** **A UTF-8 LENGTH, WITHOUT A NODE BUILTIN**: this file is pure, so it uses the encoder both realms have. */
const ENCODER = new TextEncoder()
const utf8Length = (text: string): number => ENCODER.encode(text).length

/** A token name is the presentation vocabulary's own: lowercase, hyphen-separated. */
const TOKEN_NAME = /^[a-z][a-z0-9-]*$/u
/** A token VALUE is a CSS scalar — a colour, a length, a family list — and never a URL, a declaration or a comment. */
const TOKEN_VALUE = /^[#a-z0-9][a-z0-9 .,%#()+-]*$/iu
const BANNED_VALUE = /url\(|expression|@import|;|\}|\/\*/iu

/** `id`/`class` are the page's own handles: token characters only, so an attribute can never be closed early. */
const HANDLE = /^[A-Za-z0-9 _-]{1,128}$/u
/** A same-origin path, an `https:` URL or an in-page fragment. Nothing else is a link. */
const SAFE_HREF = /^(?:https:\/\/[^\s<>"']+|\/(?!\/)[^\s<>"']*|#[^\s<>"']*)$/u
/** An image is a bounded `data:` URL of a raster type, or a same-origin/HTTPS source. */
const SAFE_SRC = /^(?:data:image\/(?:png|jpeg|gif|webp);base64,[A-Za-z0-9+/=]+|https:\/\/[^\s<>"']+|\/(?!\/)[^\s<>"']*)$/u

interface Budget {
  nodes: number
  bytes: number
}

function attributeValue(name: string, value: unknown, tag: string, path: string): { readonly text: string } | Refusal {
  if (typeof value !== 'string') return refuse('render-content-refused', `${path}@${name}`, 'a public attribute value is a string')
  if (name === 'id' || name === 'class') {
    if (!HANDLE.test(value)) return refuse('render-content-refused', `${path}@${name}`, 'an id or a class is token characters only')
    return { text: `${name}="${escapeText(value)}"` }
  }
  if (name === 'href') {
    if (!SAFE_HREF.test(value)) return refuse('render-url-refused', `${path}@href`, 'a link is https:, a same-origin path or a fragment')
    return { text: `href="${escapeText(value)}"` }
  }
  if (name === 'src') {
    if (!SAFE_SRC.test(value)) return refuse('render-url-refused', `${path}@src`, 'an image is a bounded data: raster URL, https: or a same-origin path')
    return { text: `src="${escapeText(value)}"` }
  }
  if (name === 'width' || name === 'height' || name === 'colspan' || name === 'rowspan' || name === 'start') {
    if (!/^[0-9]{1,6}$/u.test(value)) return refuse('render-content-refused', `${path}@${name}`, 'a numeric attribute carries digits')
    return { text: `${name}="${value}"` }
  }
  if (name === 'datetime') {
    if (!/^[0-9T:.+\-Z]{1,40}$/u.test(value)) return refuse('render-content-refused', `${path}@datetime`, 'a time carries an ISO-shaped value')
    return { text: `datetime="${escapeText(value)}"` }
  }
  void tag
  return { text: `${name}="${escapeText(value)}"` }
}

/** **ONE NODE, AS A STRING OR A REFUSAL.** The tag decides the attribute set; `css` is refused before anything is written,
 *  because a public page's styling is the PRESENTATION's and never a node's. */
function renderNode(node: unknown, path: string, depth: number, budget: Budget): string | Refusal {
  if (depth > MAX_DEPTH) return refuse('public-presentation-refused', path, `the graph is deeper than ${String(MAX_DEPTH)} levels`)
  budget.nodes += 1
  if (budget.nodes > MAX_NODES) return refuse('public-presentation-refused', path, `the graph carries more than ${String(MAX_NODES)} nodes`)
  if (!isObject(node)) return refuse('render-content-refused', path, 'a node is an object')
  const type = node['type']
  if (typeof type !== 'string' || !TAGS.has(type)) return refuse('render-content-refused', `${path}:${String(type).slice(0, 32)}`, 'the tag is not in the public projection’s closed set')
  if (node['css'] !== undefined) return refuse('render-style-refused', path, 'a public node carries no style: the presentation’s tokens style the page')
  const props = node['props']
  const attrs: string[] = []
  if (props !== undefined) {
    if (!isObject(props)) return refuse('render-content-refused', path, 'props is an object')
    for (const [name, value] of Object.entries(props)) {
      const allowed = GLOBAL_ATTRS.includes(name) || (ATTRS[type] ?? []).includes(name)
      if (!allowed) return refuse('render-content-refused', `${path}@${name}`, `'${name}' is not a public attribute of <${type}>`)
      if (name.startsWith('on')) return refuse('render-content-refused', `${path}@${name}`, 'a public page carries no event handler')
      const rendered = attributeValue(name, value, type, path)
      if ('status' in rendered) return rendered
      attrs.push(rendered.text)
    }
  }
  const open = attrs.length === 0 ? `<${type}>` : `<${type} ${attrs.join(' ')}>`
  budget.bytes += utf8Length(open)
  if (budget.bytes > MAX_RENDER_BYTES) return refuse('public-presentation-refused', path, 'the fragment is past the render bound')
  if (VOID.has(type)) return open
  let body = ''
  const content = node['content']
  if (content !== undefined) {
    if (typeof content !== 'string' && typeof content !== 'number') return refuse('render-content-refused', `${path}#content`, 'a public node’s content is text')
    body += escapeText(String(content))
  }
  const children = node['children']
  if (children !== undefined) {
    if (!Array.isArray(children)) return refuse('render-content-refused', `${path}#children`, 'children is a list of nodes')
    for (let index = 0; index < children.length; index += 1) {
      const rendered = renderNode(children[index], `${path}/${String(index)}`, depth + 1, budget)
      if (typeof rendered !== 'string') return rendered
      body += rendered
    }
  }
  budget.bytes += utf8Length(body) + type.length + 3
  if (budget.bytes > MAX_RENDER_BYTES) return refuse('public-presentation-refused', path, 'the fragment is past the render bound')
  return `${open}${body}</${type}>`
}

/** **THE PRESENTATION'S TOKENS, AS ONE `:root` RULE** — validated one by one, bounded, and refused as a whole when any token
 *  is not a CSS scalar. */
function tokenRule(presentation: PublicPresentationConfig | undefined): { readonly css: string } | Refusal {
  const tokens = presentation?.themeTokens
  if (tokens === undefined) return { css: '' }
  const entries = Object.entries(tokens)
  if (entries.length > MAX_TOKENS) return refuse('render-style-refused', 'themeTokens', `the presentation carries more than ${String(MAX_TOKENS)} tokens`)
  const declarations: string[] = []
  for (const [name, value] of entries) {
    if (!TOKEN_NAME.test(name)) return refuse('render-style-refused', name.slice(0, 32), 'a token name is lowercase and hyphen-separated')
    if (value.length > MAX_TOKEN_VALUE) return refuse('render-style-refused', name, 'the token value is past its bound')
    if (!TOKEN_VALUE.test(value) || BANNED_VALUE.test(value)) return refuse('render-style-refused', name, 'a token value is a CSS scalar: no url(), no declaration, no comment')
    declarations.push(`--${name}: ${value}`)
  }
  return { css: declarations.length === 0 ? '' : `:root{${declarations.join(';')}}` }
}

export interface PublicProjectionInput {
  readonly metadata: HostedUnitMetadata
  readonly graph: AstralJson
  readonly presentation?: PublicPresentationConfig
}

/** **THE PROJECTION**: a published unit's graph and presentation as a chrome-less fragment, or a refusal naming the arm. */
export function projectUnit(input: PublicProjectionInput): AstralAnswer<PublicProjection> {
  const metadata = input.metadata
  if (metadata.state !== 'published') {
    return refuse('content-store-unknown', metadata.unitId, 'no published unit stands at that name')
  }
  const tokens = tokenRule(input.presentation)
  if ('status' in tokens) return tokens
  const graph = input.graph
  const nodes = Array.isArray(graph) ? graph : isObject(graph) ? graph['nodes'] : undefined
  if (!Array.isArray(nodes)) return refuse('public-presentation-refused', metadata.unitId, 'a unit graph is { nodes: [...] }')
  const mode = input.presentation?.mode ?? 'graph'
  const budget: Budget = { nodes: 0, bytes: 0 }
  const rendered: string[] = []
  for (let index = 0; index < nodes.length; index += 1) {
    const one = renderNode(nodes[index], `${metadata.slug}/${String(index)}`, 0, budget)
    if (typeof one !== 'string') return one
    rendered.push(one)
  }
  const inner = mode === 'list'
    ? `<ul class="provident-public-list">${rendered.map((entry) => `<li>${entry}</li>`).join('')}</ul>`
    : rendered.join('')
  const wrapper = mode === 'list'
    ? inner
    : mode === 'document' ? `<article class="provident-public-document">${inner}</article>` : `<div class="provident-public">${inner}</div>`
  const style = tokens.css === '' ? '' : `<style>${tokens.css}</style>`
  const html = `${style}${wrapper}`
  if (utf8Length(html) > MAX_RENDER_BYTES) {
    return refuse('public-presentation-refused', metadata.unitId, 'the fragment is past the render bound')
  }
  return { html, title: escapeText(metadata.title).slice(0, 512), csp: PUBLIC_PROJECTION_CSP }
}
