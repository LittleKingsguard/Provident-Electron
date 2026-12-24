// tests/unit/astral-parity/projection.test.ts — **THE SANITIZED PUBLIC PROJECTION** (FR-PROVIDENT-ELECTRON-01, B-2; `D-635`).
//
// Pure rows over a pure function: the closed tag/attribute set, the escaped text, the URL grammar, the presentation's tokens,
// the bounds and the three modes. UNMARKED and GATING (`D-40`) — the file was authored after the rework sweep and reads only
// values a caller handed it.
import { describe, expect, it } from 'vitest'

import { PUBLIC_PROJECTION_CSP, projectUnit } from '../../../src/shared/public-projection.js'
import type { AstralJson, HostedUnitMetadata, PublicPresentationConfig } from '../../../src/shared/astral-contracts.js'
import type { Refusal } from '../../../src/shared/refusal.js'

const refusalOf = (answer: unknown): Refusal => {
  const held = answer as Refusal
  if (held?.status !== 'refused') throw new Error(`expected a refusal, got ${JSON.stringify(answer)}`)
  return held
}
const htmlOf = (answer: unknown): string => {
  const held = answer as { html?: string }
  if (typeof held?.html !== 'string') throw new Error(`expected a projection, got ${JSON.stringify(answer)}`)
  return held.html
}

const metadata = (over: Partial<HostedUnitMetadata> = {}): HostedUnitMetadata => ({
  schemaVersion: 1, unitId: 'u-1', slug: 'hello', title: 'Hello', state: 'published', revision: 1,
  contentHash: '', sourceTool: 't', updatedAt: 0, version: 1, ...over,
})
const presentation = (over: Partial<PublicPresentationConfig> = {}): PublicPresentationConfig => ({
  schemaVersion: 1, unitId: 'u-1', mode: 'graph', version: 1, updatedAt: 0, ...over,
})
const graph = (...nodes: AstralJson[]): AstralJson => ({ nodes })

describe('public projection · the sanitized page (`D-635`)', () => {
  it('PJ-1 · A PUBLISHED UNIT’S GRAPH BECOMES A CHROME-LESS FRAGMENT — the nodes, the title and the CSP, with text ESCAPED', () => {
    const answer = projectUnit({
      metadata: metadata(),
      graph: graph(
        { type: 'h1', content: 'Hello & <welcome>' },
        { type: 'p', props: { class: 'lede' }, content: 'A page.', children: [{ type: 'em', content: 'quietly' }] },
        { type: 'img', props: { src: '/media/one.png', alt: 'one' } },
      ),
    })
    const html = htmlOf(answer)
    expect(html).toContain('<h1>Hello &amp; &lt;welcome&gt;</h1>')
    expect(html).toContain('<p class="lede">A page.<em>quietly</em></p>')
    expect(html, 'an image is a void element, written closed').toContain('<img src="/media/one.png" alt="one">')
    expect(html.startsWith('<div class="provident-public">'), 'the graph mode wraps the fragment and nothing else').toBe(true)
    expect(html).not.toContain('app-name')
    expect(html).not.toContain('tab-row')
    const projection = answer as { title: string; csp: string }
    expect(projection.title, 'the title is text too').toBe('Hello')
    expect(projection.csp).toBe(PUBLIC_PROJECTION_CSP)
    expect(PUBLIC_PROJECTION_CSP).toContain("default-src 'none'")
  })

  it('PJ-2 · THE TAG SET IS CLOSED AND A NODE’S STYLE IS REFUSED — `script`, `iframe` and `style` are not public tags, an unknown attribute refuses, and a `css` member is the presentation’s business', () => {
    for (const type of ['script', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'style', 'link', 'meta', 'svg']) {
      const refusal = refusalOf(projectUnit({ metadata: metadata(), graph: graph({ type, content: 'x' }) }))
      expect(refusal.reason, `<${type}> is not in the closed set`).toBe('render-content-refused')
    }
    expect(refusalOf(projectUnit({ metadata: metadata(), graph: graph({ type: 'p', props: { onclick: 'alert(1)' }, content: 'x' }) })).reason, 'an event handler refuses').toBe('render-content-refused')
    expect(refusalOf(projectUnit({ metadata: metadata(), graph: graph({ type: 'p', props: { 'data-x': '1' }, content: 'x' }) })).reason, 'an unknown attribute refuses').toBe('render-content-refused')
    expect(refusalOf(projectUnit({ metadata: metadata(), graph: graph({ type: 'p', css: { style: 'color:red' }, content: 'x' }) })).reason, 'a node style is refused: the page is styled by the presentation').toBe('render-style-refused')
  })

  it('PJ-3 · A URL IS `https:`, A SAME-ORIGIN PATH OR A FRAGMENT — `javascript:`, `data:text/html` and `http:` refuse, and an image’s `data:` is a bounded raster only', () => {
    expect(htmlOf(projectUnit({ metadata: metadata(), graph: graph({ type: 'a', props: { href: 'https://example.org/x' }, content: 'x' }) }))).toContain('href="https://example.org/x"')
    expect(htmlOf(projectUnit({ metadata: metadata(), graph: graph({ type: 'a', props: { href: '/local/page' }, content: 'x' }) }))).toContain('href="/local/page"')
    for (const href of ['javascript:alert(1)', 'data:text/html,<script>alert(1)</script>', 'http://example.org/', '//evil.example/x', 'https://example.org/" onmouseover="alert(1)']) {
      expect(refusalOf(projectUnit({ metadata: metadata(), graph: graph({ type: 'a', props: { href }, content: 'x' }) })).reason, `'${href.slice(0, 20)}' is not a link`).toBe('render-url-refused')
    }
    expect(htmlOf(projectUnit({ metadata: metadata(), graph: graph({ type: 'img', props: { src: 'data:image/png;base64,iVBORw0KGgo=' } }) }))).toContain('src="data:image/png;base64,iVBORw0KGgo="')
    expect(refusalOf(projectUnit({ metadata: metadata(), graph: graph({ type: 'img', props: { src: 'data:image/svg+xml;base64,PHN2Zz4=' } }) })).reason, 'an SVG payload is not a raster image').toBe('render-url-refused')
  })

  it('PJ-4 · THE PRESENTATION’S TOKENS BECOME CSS CUSTOM PROPERTIES — a scalar is admitted, and `url(...)`, a declaration, a comment or a bad token name refuses', () => {
    const admitted = htmlOf(projectUnit({
      metadata: metadata(),
      graph: graph({ type: 'p', content: 'x' }),
      presentation: presentation({ themeTokens: { accent: '#0a84ff', 'body-font': 'Georgia, serif', gutter: '8px' } }),
    }))
    expect(admitted, 'the tokens are one :root rule, beside the fragment').toContain(':root{--accent: #0a84ff;--body-font: Georgia, serif;--gutter: 8px}')
    for (const value of ['url(https://evil.example/x)', 'red;background:url(x)', 'red/*comment*/', 'expression(alert(1))']) {
      const tokens = { accent: value }
      expect(refusalOf(projectUnit({ metadata: metadata(), graph: graph({ type: 'p', content: 'x' }), presentation: presentation({ themeTokens: tokens }) })).reason, `'${value}' is not a CSS scalar`).toBe('render-style-refused')
    }
    expect(refusalOf(projectUnit({ metadata: metadata(), graph: graph({ type: 'p', content: 'x' }), presentation: presentation({ themeTokens: { 'Bad Name': 'red' } }) })).reason).toBe('render-style-refused')
  })

  it('PJ-5 · THE BOUNDS ARE VALUES, NOT TRUNCATES — a graph past the depth, past the node count or past the render bound refuses whole', () => {
    const deep: AstralJson = (() => {
      let node: AstralJson = { type: 'span', content: 'leaf' }
      for (let index = 0; index < 17; index += 1) node = { type: 'div', children: [node] }
      return node
    })()
    expect(refusalOf(projectUnit({ metadata: metadata(), graph: graph(deep) })).reason).toBe('public-presentation-refused')
    const wide: AstralJson[] = Array.from({ length: 2_001 }, () => ({ type: 'span', content: 'x' }))
    expect(refusalOf(projectUnit({ metadata: metadata(), graph: { nodes: wide } })).reason).toBe('public-presentation-refused')
    const big = Array.from({ length: 45 }, () => ({ type: 'p', content: 'x'.repeat(100_000) }))
    expect(refusalOf(projectUnit({ metadata: metadata(), graph: { nodes: big } })).reason, 'the fragment’s own bound').toBe('public-presentation-refused')
    expect(refusalOf(projectUnit({ metadata: metadata(), graph: { nodes: 'not a list' } })).reason, 'a graph is { nodes: [...] }').toBe('public-presentation-refused')
  })

  it('PJ-6 · THE THREE MODES AND THE PUBLICATION GATE — `graph` wraps a div, `document` an article, `list` a ul of items, and a draft is never projected', () => {
    const one = graph({ type: 'p', content: 'x' })
    expect(htmlOf(projectUnit({ metadata: metadata(), graph: one }))).toMatch(/^<div class="provident-public"><p>x<\/p><\/div>$/u)
    expect(htmlOf(projectUnit({ metadata: metadata(), graph: one, presentation: presentation({ mode: 'document' }) }))).toMatch(/^<article class="provident-public-document"><p>x<\/p><\/article>$/u)
    expect(htmlOf(projectUnit({ metadata: metadata(), graph: one, presentation: presentation({ mode: 'list' }) }))).toMatch(/^<ul class="provident-public-list"><li><p>x<\/p><\/li><\/ul>$/u)
    for (const state of ['draft', 'unpublished', 'deleted'] as const) {
      expect(refusalOf(projectUnit({ metadata: metadata({ state }), graph: one })).reason, `a ${state} unit is not public`).toBe('content-store-unknown')
    }
  })

  it('PJ-7 · NOTHING AN AUTHOR WROTE REACHES THE PAGE AS MARKUP — angle brackets, quotes and the text of a script-like string are escaped, and the projection’s own tags are the only tags', () => {
    const html = htmlOf(projectUnit({
      metadata: metadata({ title: 'A "title" & <tag>' }),
      graph: graph({ type: 'p', content: '<script>alert("x")</script> & \'quoted\' >' }),
    }))
    expect(html).toContain('&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#39;quoted&#39; &gt;')
    expect(html).not.toContain('<script>')
    expect((projectUnit({ metadata: metadata({ title: 'A "title" & <tag>' }), graph: graph({ type: 'p', content: 'x' }) }) as { title: string }).title).toBe('A &quot;title&quot; &amp; &lt;tag&gt;')
  })
})
