// tests/integration/module-system/styles.test.ts — **THE DECLARED STYLE DOOR** (`C-20`, `D-406`): a module states CSS text, and
// the host composes one `<style>` node per entry, contributes it under the app root and withdraws it with the activation.
// UNMARKED and GATING (`D-40`).
//
// WHAT IS DRIVEN: the REAL `styleDeclarationsOf`/`styleNodeOf`, the REAL `admitStyles`, and a REAL `Runtime` booted over the
// demo envelope under the layout-less shim. No live boot, no Electron.
import { readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

import { admitStyles } from '../../../src/main/modules/admission.js'
import { installShim, mountEl } from '../../../src/shared/dom-shim.js'
import { demoEnvelope, APP_ROOT_ID } from '../../../src/shared/demo-envelope.js'
import { Runtime } from '../../../src/renderer/runtime.js'
import { STYLE_TEXT_LIMIT, styleDeclarationsOf, styleNodeIdOf, styleNodeOf } from '../../../src/shared/style-door.js'
import type { LoadedModule } from '../../../src/main/modules/loader.js'

const capabilitiesOf = (styles: unknown): LoadedModule['manifest']['capabilities'] => ({ styles } as never)
const moduleOf = (name: string, styles: unknown): LoadedModule => ({
  manifest: { name, version: '1.0.0', capabilities: capabilitiesOf(styles), entry: 'function (ctx) { void ctx }' },
  origin: 'source',
  text: 'function (ctx) { void ctx }',
})

const boot = (): Runtime => {
  installShim()
  const runtime = new Runtime({ mount: mountEl() as never, envelope: demoEnvelope() })
  runtime.bootstrap()
  return runtime
}

describe('module-system · the declared style door (`C-20`, `D-406`)', () => {
  it('STY-1 · A DECLARED SHEET IS A NODE THE HOST COMPOSES — contributed under the app root, carrying the module’s text and the host’s id', () => {
    const runtime = boot()
    const module = 'sheet-module'
    const style = { id: 'card', text: '.card { outline: 1px solid red; }' }
    const node = styleNodeOf(module, style)
    expect(node, 'the node is host-composed and carries no box of its own').toEqual({
      type: 'style',
      css: { id: 'style-sheet-module-card' },
      props: { id: 'style-sheet-module-card', module: 'sheet-module' },
      content: '.card { outline: 1px solid red; }',
    })
    const answer = runtime.contribute([{ parent: APP_ROOT_ID, nodes: [node] }])
    expect(answer.added, 'the contribution lands under the app root').toEqual(['style-sheet-module-card'])
    const element = runtime.elementForNodeId(styleNodeIdOf(module, style.id)) as unknown as { outerHTML?: string } | null
    expect(element, 'and the runtime resolves it by the id the host minted').not.toBeNull()
    expect(String(element?.outerHTML ?? ''), 'the authored text is the element’s own content').toContain('.card { outline: 1px solid red; }')
    expect(runtime.listTargets().nodes.some((held) => held.cssId === 'style-sheet-module-card' || held.propsId === 'style-sheet-module-card'), 'and the sheet is a target like every other node').toBe(true)
  })

  it('STY-2 · THE DERIVATION IS THE LOADED SET’S — in row order, skipping what admission would refuse, and total', () => {
    const shape = {
      modules: [
        { name: 'one', capabilities: capabilitiesOf([{ id: 'a', text: '.a{}' }]) },
        { name: 'two', capabilities: capabilitiesOf([{ id: 'b', text: '.b{}' }, { id: 'Bad.Sheet', text: '.c{}' }]) },
      ],
      loaded: ['one', 'two'],
    }
    expect(styleDeclarationsOf(shape), 'the loaded rows answer their sheets, and a malformed id is skipped by the same reader admission refuses it with').toEqual([
      { module: 'one', style: { id: 'a', text: '.a{}' } },
      { module: 'two', style: { id: 'b', text: '.b{}' } },
    ])
    expect(styleDeclarationsOf({ modules: shape.modules, loaded: ['two'] }), 'an unloaded row answers nothing (`AN-33`)').toEqual([
      { module: 'two', style: { id: 'b', text: '.b{}' } },
    ])
    expect(styleDeclarationsOf({}), 'an absent shape is the empty list').toEqual([])
  })

  it('STY-3 · ADMISSION REFUSES A BAD NAME, A DUPLICATE, AN EMPTY OR OVERSIZE TEXT, AND THE TWO FETCH POSITIONS — by name', () => {
    const reason = (styles: unknown): string => {
      const answer = admitStyles(moduleOf('sheet-adm', styles))
      return answer.ok ? '(admitted)' : `${answer.reason}:${answer.subject}`
    }
    expect(reason([{ id: 'a', text: '.a{}' }]), 'a sound sheet is admitted').toBe('(admitted)')
    expect(reason([{}]), 'an id is required').toBe('style-malformed:(no id)')
    expect(reason([{ id: 'Bad.Sheet', text: '.a{}' }]), 'the name is the module’s own namespace').toBe('style-malformed:Bad.Sheet')
    expect(reason([{ id: 'a', text: '.a{}' }, { id: 'a', text: '.b{}' }]), 'a duplicate is ONE refusal naming it').toBe('style-malformed:a:duplicate')
    expect(reason([{ id: 'a', text: '   ' }]), 'an empty text is not a sheet').toBe('style-malformed:a:text')
    expect(reason([{ id: 'a', text: 'x'.repeat(STYLE_TEXT_LIMIT + 1) }]), 'the text is bounded').toBe('style-malformed:a:size')
    expect(reason([{ id: 'a', text: '@import url("https://example.test/x.css");' }]), 'a sheet cannot fetch a second sheet').toBe('style-malformed:a:import')
    expect(reason([{ id: 'a', text: '.a { background: url( https://example.test/x.png ) }' }]), 'and it cannot fetch an image, a font or anything else').toBe('style-malformed:a:url')
  })

  it('STY-4 · THE INVERSE WITHDRAWS THE NODE — and the runtime, not a remembered set, is what says whether it stands', () => {
    const runtime = boot()
    const node = styleNodeOf('sheet-module', { id: 'card', text: '.card{}' })
    runtime.contribute([{ parent: APP_ROOT_ID, nodes: [node] }])
    expect(runtime.elementForNodeId('style-sheet-module-card'), 'the node stands before the inverse').not.toBeNull()
    runtime.withdraw(['style-sheet-module-card'])
    // **AN ABSENT NODE IS AN ANSWER AND NOT A THROW** at this seam (`elementForNodeId` resolves or answers `null`): the row
    // reads whichever the runtime gives and requires "not there".
    let after: unknown = undefined
    try {
      after = runtime.elementForNodeId('style-sheet-module-card')
    } catch {
      after = null
    }
    expect(after ?? null, 'and the withdrawal path already exists: no second route is minted for a sheet').toBeNull()
    expect(runtime.listTargets().nodes.some((held) => held.cssId === 'style-sheet-module-card'), 'the id leaves the target list with the node').toBe(false)
  })
  it('STY-5 · THE PUBLISHED TOKEN SET — four custom properties on `:root`, redefined by the dark arm, and the ground and the card paint through them (`D-425`)', () => {
    const sheet = readFileSync(new URL('../../../src/renderer/index.html', import.meta.url), 'utf8')
    const tokens = ['--provident-surface', '--provident-card', '--provident-line', '--provident-ink']
    const root = /:root \{([\s\S]*?)\}/.exec(sheet)?.[1] ?? ''
    for (const token of tokens) {
      expect(root.includes(`${token}:`), `STY-5 — the token set declares \`${token}\` on :root, so a module's sheet can set it`).toBe(true)
    }
    // **THE DARK ARM REDEFINES THE SAME FOUR** — the arm is the operator's, and a theme supplies both.
    const dark = /body:has\(\[theme="dark"\]\) \{([\s\S]*?)\}/.exec(sheet)?.[1] ?? ''
    for (const token of tokens) {
      expect(dark.includes(`${token}:`), `STY-5 — the dark arm redefines \`${token}\``).toBe(true)
    }
    // **AND THE SURFACES PAINT THROUGH THEM, NOT THROUGH LITERALS**: the page's ground/ink and the card's fill/edge.
    expect(sheet, 'the body paints through the surface and ink tokens').toMatch(/body \{[^}]*background: var\(--provident-surface\);[^}]*color: var\(--provident-ink\);/)
    expect(sheet, 'and the card through its fill and edge').toMatch(/\.card \{[^}]*background: var\(--provident-card\);[^}]*border: 1px solid var\(--provident-line\);/)
    // **THE FALSIFIER**: the same reader over a sheet with one token removed refuses it by name.
    const broken = sheet.replace('--provident-line: #d8dde3;', '')
    const brokenRoot = /:root \{([\s\S]*?)\}/.exec(broken)?.[1] ?? ''
    expect(tokens.filter((token) => !brokenRoot.includes(`${token}:`)), 'a sheet missing a token reds by that token').toEqual(['--provident-line'])
  })

})
