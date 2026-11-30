// tests/integration/store-tabs-record/tab-template.test.ts — `M-19`, the row `S-19` files: the tab-template point
// (`docs/L3/store-tabs-record/tab-template.md` §3, §5). UNMARKED and GATING (`D-40`).
//
// WHY INTEGRATION (`D-324`): a template is a census row, a parse and an admission — three in-process facts. A boot cannot
// carry a module's `capabilities.templates` where a boot-constructed census would read it.
//
// **WHAT THIS ROW MEASURES, AND ITS HONEST LIMIT.** It measures the parse (four members kept by shape, a half refused by
// name), the admission's four address rules, the owner's instantiation, and — as the record's own row — that the SIX
// declarations and the ONE root do not move. **It does not measure the app's call site**: the additive pass that would
// write `order` after the census is not wired in `main.ts` at this landing (the design's §7 names the store's post-boot
// `addConstraint` as the missing half for a template's own constraint), and no arm here claims otherwise.
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, describe, expect, it } from 'vitest'

import { handleModuleTool } from '../../../src/main/mcp-server'
import { admitTabTemplates, standTabTemplates, TABS_RECORD_ADDRESS, templateKeysInOrder, tabsConstraintDeclarations, tabsDeclaredRoots } from '../../../src/main/tabs-record/index.js'
import { createProfileStore } from '../../../src/main/storeroom'
import { createModuleRegistry } from '../../module-registry-fixture.js'

const dirs: string[] = []
const storeFor = () => {
  const dir = mkdtempSync(join(tmpdir(), 'provident-tab-template-'))
  dirs.push(dir)
  return createModuleRegistry(dir)
}
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true })
})

const sourceWith = (templates: unknown): string => JSON.stringify({
  name: 'template-module',
  version: '1.0.0',
  capabilities: { templates },
})

/** One sound template: a key, an own-address pair, a crossing subscription and a stage name. */
const sound = {
  key: 'fixture-tab',
  label: 'Fixture tab',
  target: 'fixture-content',
  constraint: { address: ['tabs', 'fixture-tab', 'label'], id: 'fixture-label', constraint: { kind: 'string' } },
  listener: { address: ['tabs'], main: 'on-tabs' },
  stage: 'fixture-stage',
}

describe('store-tabs-record · the tab-template point (`S-19`, `C-5`)', () => {
  it('M-19(i) · THE FOUR MEMBERS CROSS BY SHAPE, A HALF IS REFUSED BY NAME, AND THE RECORD\'S SIX AND ONE ROOT DO NOT MOVE', () => {
    const store = storeFor()
    handleModuleTool(store, 'module.install', {
      name: 'template-module',
      version: '1.0.0',
      source: sourceWith([sound, { key: 'no-stage' }]),
    })
    const templates = store.get('template-module')?.capabilities?.templates ?? []
    expect(templates, 'the sound template stands whole and the stageless one is DROPPED, not half-admitted').toHaveLength(1)
    expect(templates[0], 'its four members are carried: key, the pair, the listener, the stage NAME').toMatchObject({
      key: 'fixture-tab',
      stage: 'fixture-stage',
      constraint: { address: ['tabs', 'fixture-tab', 'label'], id: 'fixture-label' },
      listener: { address: ['tabs'], main: 'on-tabs' },
    })
    // AND THE RECORD ITS OWN ANSWERS ARE UNMOVED — the row that makes the rest worth reading.
    const declarations = tabsConstraintDeclarations(() => null)
    expect(declarations.map((entry) => entry.id), 'the six, in their landed order, at the record\'s one address').toEqual([
      'tabs-must-stand',
      'order-names-its-tabs',
      'exactly-one-active',
      'tab-has-title',
      'tab-has-content',
      'tab-has-lastActiveAt',
    ])
    expect(declarations.every((entry) => entry.address === TABS_RECORD_ADDRESS || entry.address.join('/') === TABS_RECORD_ADDRESS.join('/')), 'all six at the record address').toBe(true)
    expect(tabsDeclaredRoots(), 'and ONE root, so the `data.*` surface\'s tier answer is unmoved').toEqual([{ address: TABS_RECORD_ADDRESS, tier: 'file' }])
    // A MODULE WITH NO TEMPLATE HAS NO MEMBER — never an empty array (`C-9`'s two readings kept distinct).
    handleModuleTool(store, 'module.install', { name: 'no-templates', version: '1.0.0', source: JSON.stringify({ name: 'no-templates', version: '1.0.0', capabilities: { tools: ['t'] } }) })
    expect(store.get('no-templates')?.capabilities?.templates, 'absent stays absent').toBeUndefined()
  })

  it('M-19(ii) · THE OWNER INSTANTIATES AND NEVER THE MODULE — a seat key is refused by name, an off-key pair is refused, and the append is the owner\'s', () => {
    const owned = admitTabTemplates([{ ...sound, key: 'order' }])
    expect(owned.admitted, 'a template keying the record\'s own seat is not admitted').toEqual([])
    expect(owned.refused, 'and the refusal names the key and the rule').toEqual([{ status: 'refused', reason: 'template-key-owned', subject: 'order' }])

    const offKey = admitTabTemplates([{ ...sound, constraint: { address: [...TABS_RECORD_ADDRESS], id: 'record-pair', constraint: {} } }])
    expect(offKey.refused, 'a pair at the record\'s own address would be a second author on its leaf').toEqual([{ status: 'refused', reason: 'template-constraint-not-own', subject: 'fixture-tab' }])

    // THE INSTANTIATION ITSELF: the admitted key appended, an already-ordered key keeping its seat (never re-ordered).
    expect(templateKeysInOrder(['landing'], ['fixture-tab', 'second-tab']), 'admission order, appended').toEqual(['landing', 'fixture-tab', 'second-tab'])
    expect(templateKeysInOrder(['landing', 'fixture-tab'], ['fixture-tab']), 'a key already named is not moved and not repeated').toEqual(['landing', 'fixture-tab'])
  })

  it('M-19(iii) · A SUBSCRIBER IS NOT AN OWNER — a listener at the crossing stands and anywhere else is refused by name', () => {
    const atCrossing = admitTabTemplates([{ ...sound, listener: { address: ['tabs'] } }])
    expect(atCrossing.refused, 'the crossing\'s own address is the one a template may subscribe at').toEqual([])
    expect(atCrossing.admitted, 'and it is admitted').toHaveLength(1)
    const elsewhere = admitTabTemplates([{ ...sound, listener: { address: ['tabs', 'fixture-tab'] } }])
    expect(elsewhere.refused, 'an address under the record would be an ownership, which `C-5` refuses').toEqual([{ status: 'refused', reason: 'template-listener-not-crossing', subject: 'fixture-tab' }])
  })

  it('M-19(iv) · THE STAGE IS A NAME — resolved against the realm\'s published actions, and a name nobody publishes is refused', () => {
    const published = admitTabTemplates([sound], { published: ['fixture-stage', 'other-stage'] })
    expect(published.refused, 'a stage the action table publishes resolves').toEqual([])
    expect(published.admitted[0]?.stage, 'and the admitted declaration carries the NAME, never a body').toBe('fixture-stage')
    const unknown = admitTabTemplates([sound], { published: ['other-stage'] })
    expect(unknown.admitted).toEqual([])
    expect(unknown.refused, 'a stage nobody publishes is refused by name at composition').toEqual([{ status: 'refused', reason: 'template-stage-unresolved', subject: 'fixture-tab' }])
  })

  it('M-19(v) · THE OWNER SEATS THE ROW, AND `order` FOLLOWS THE RECORD\'S OWN REPAIR — the `AN-35` shape (a) landed', () => {
    const dir = mkdtempSync(join(tmpdir(), 'provident-tab-owner-'))
    dirs.push(dir)
    const store = createProfileStore({
      filePath: join(dir, 'provident-profile.json'),
      constraints: tabsConstraintDeclarations(() => null).map((entry) => ({ address: entry.address, id: entry.id, constraint: entry.constraint })) as never,
      listeners: [],
    })
    const before = store.read(TABS_RECORD_ADDRESS, 'file') as unknown as { order?: string[] }
    // **THE CONSTRAINT'S BODY IS A FUNCTION IN-PROCESS AND CANNOT CROSS THE WIRE** (`AN-36`): a manifest is JSON, so the
    // parse can carry only a shape. This arm therefore hands the owner a template it built HERE, with a real `Constraint`.
    const ownerTemplate = { ...sound, constraint: { address: ['tabs', 'fixture-tab', 'label'] as (string | number)[], id: 'fixture-label', constraint: () => true } }
    const answer = standTabTemplates(store as never, [ownerTemplate])
    expect(answer.refused, 'a sound template is admitted by the owner').toEqual([])
    expect(answer.seated, 'and its key is SEATED as a row, not appended to `order` alone').toEqual(['fixture-tab'])
    const after = store.read(TABS_RECORD_ADDRESS, 'file') as unknown as Record<string, unknown>
    expect(after['fixture-tab'], 'the row carries the DECLARATION\'s own text and the owner\'s clock reading').toMatchObject({
      id: 'fixture-tab',
      label: 'Fixture tab',
      target: 'fixture-content',
      active: false,
    })
    expect(typeof (after['fixture-tab'] as { lastActiveAt?: unknown }).lastActiveAt, 'and a timestamp no declarer authored').toBe('string')
    expect(after['order'], '`order` names it — the seat the record\'s own constraint judges').toContain('fixture-tab')
    expect(answer.constraintRefusals, `the registration's own sentence, surfaced rather than swallowed: ${JSON.stringify(answer.constraintRefusals)}`).toEqual([])
    expect(answer.registered, 'and the template\'s own constraint was registered post-boot').toBe(1)
    const again = standTabTemplates(store as never, [ownerTemplate])
    expect(again.seated, 'a second pass over the same template seats nothing').toEqual([])
    expect(again.registered, 'and registers nothing twice').toBe(1)
    expect((store.read(TABS_RECORD_ADDRESS, 'file') as unknown as { order?: string[] }).order, 'the order is unmoved by the second pass').toEqual([...(before.order ?? []), 'fixture-tab'])
  })

  it('M-19(vi) · THE BODY CROSSES AS A FUNCTION-STRING AND THE OWNER COMPILES IT — a data body is refused by name, and the key still stands', () => {
    const dir = mkdtempSync(join(tmpdir(), 'provident-tab-body-'))
    dirs.push(dir)
    const store = createProfileStore({
      filePath: join(dir, 'provident-profile.json'),
      constraints: tabsConstraintDeclarations(() => null).map((entry) => ({ address: entry.address, id: entry.id, constraint: entry.constraint })) as never,
      listeners: [],
    })
    // **THE WIRE'S OWN SPELLING** (`AN-36`, `S-19`'s grammar rev, `D-345`): a manifest is JSON and carries no closure, so
    // the body arrives as source text and the owner compiles it at admission through the main realm's ONE compiler.
    const wire = (key: string, body: unknown) => ({
      key,
      label: key,
      target: `${key}-content`,
      constraint: { address: ['tabs', key, 'label'] as (string | number)[], id: `${key}-label`, constraint: body },
      stage: 'fixture-stage',
    })
    const answer = standTabTemplates(store as never, [wire('compiled-tab', '() => true')])
    expect(answer.refused, 'a compiled body admits the template whole').toEqual([])
    expect(answer.registered, 'and the store took the compiled function as its Constraint').toBe(1)
    expect(answer.constraintRefusals, 'with no registration refused').toEqual([])
    // A DATA BODY IS NOT A CONSTRAINT AND CAN NEVER COMPILE — refused by name, contained, and the key stands.
    const data = standTabTemplates(store as never, [wire('data-tab', { kind: 'string' })])
    expect(data.registered, 'a data body registers nothing').toBe(0)
    expect(data.constraintRefusals, 'and the refusal names the rule and its subject').toHaveLength(1)
    expect(data.constraintRefusals[0]?.subject).toBe('data-tab')
    expect(data.constraintRefusals[0]?.reason, 'the rule is named in the sentence').toContain('template-constraint-unresolved')
    expect(data.seated, 'the tab itself still stands — a key is not lost to a bad body').toEqual(['data-tab'])
    // A STRING THAT COMPILES TO A NON-FUNCTION, AND ONE THAT WILL NOT COMPILE AT ALL, ARE THE SAME REFUSAL — and neither
    // throws out of the owner's pass (`D-105`).
    const nonFunction = standTabTemplates(store as never, [wire('literal-tab', '42')])
    expect(nonFunction.registered).toBe(0)
    expect(nonFunction.constraintRefusals[0]?.reason).toContain('template-constraint-unresolved')
    const unparseable = standTabTemplates(store as never, [wire('broken-tab', '() =>')])
    expect(unparseable.registered).toBe(0)
    expect(unparseable.constraintRefusals[0]?.reason).toContain('template-constraint-unresolved')
  })
})
