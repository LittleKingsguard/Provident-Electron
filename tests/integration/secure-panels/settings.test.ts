// tests/integration/secure-panels/settings.test.ts — **THE SETTINGS SECTION'S DOOR** (`C-21`, `D-408`): a module declares a
// section of the settings surface, the host frames it and pins one region inside it, and the module fills that region with its
// own authored nodes through the SAME contribution path the placeholders use. UNMARKED and GATING (`D-40`).
import { describe, expect, it } from 'vitest'

import { admitSettings } from '../../../src/main/modules/admission.js'
import { installShim, mountEl } from '../../../src/shared/dom-shim.js'
import { SecurePanels } from '../../../src/renderer/secure-panels.js'
import { settingsDeclarationsOf, settingsRegionIdOf, settingsSectionIdOf, settingsStatusIdOf } from '../../../src/shared/settings-door.js'
import type { LoadedModule } from '../../../src/main/modules/loader.js'

const capabilitiesOf = (settings: unknown): LoadedModule['manifest']['capabilities'] => ({ settings } as never)
const moduleOf = (name: string, settings: unknown): LoadedModule => ({
  manifest: { name, version: '1.0.0', capabilities: capabilitiesOf(settings), entry: 'function (ctx) { void ctx }' },
  origin: 'source',
  text: 'function (ctx) { void ctx }',
})

type AnyNode = { content?: unknown; props?: { id?: string }; children?: readonly AnyNode[] }
const supervisorOf = (panels: SecurePanels): { allNodes(): AnyNode[] } => (panels as unknown as { supervisor: { allNodes(): AnyNode[] } }).supervisor
const idsOf = (panels: SecurePanels): string[] => supervisorOf(panels).allNodes().map((node) => node.props?.id).filter((id): id is string => typeof id === 'string' && id !== '')
const nodeById = (panels: SecurePanels, id: string): AnyNode | undefined => supervisorOf(panels).allNodes().find((node) => node.props?.id === id)

const section = (module: string, id: string, label: string) => ({ module, setting: { id, label } })

describe('secure-panels · the declared settings section (`C-21`, `D-408`)', () => {
  it('SE-1 · THE HOST FRAMES A DECLARED SECTION — a heading the module authored and ONE pinned region its own nodes fill', () => {
    installShim()
    const panels = new SecurePanels(mountEl() as never, { settings: [section('prefs-module', 'prefs', 'Preferences')] })
    const ids = idsOf(panels)
    expect(ids, 'the section frame and its region are authored by the host').toEqual(expect.arrayContaining([settingsSectionIdOf('prefs-module', 'prefs'), settingsRegionIdOf('prefs-module', 'prefs')]))
    const heading = supervisorOf(panels).allNodes().find((node) => typeof node.content === 'string' && node.content === 'Preferences')
    expect(heading, 'and the heading is the label the module declared, painted as its own node').toBeDefined()
    // **THE FILL IS THE PLACEHOLDER PATH** (`S-21` §2): a contribution under the declared region seats, and its nodes are the
    // module's own — the control and its handler are authored by the module, not by this pane.
    const filled = panels.fillPlaceholders([{ parent: settingsRegionIdOf('prefs-module', 'prefs'), nodes: [{ type: 'button', props: { id: 'prefs-control' }, content: 'Apply' }] }])
    expect(filled.seated, 'the declared region is pinned at the pane').toEqual([settingsRegionIdOf('prefs-module', 'prefs')])
    expect(idsOf(panels), 'and the module’s control stands in it').toContain('prefs-control')
  })

  it('SE-2 · A FILL UNDER A REGION THE CENSUS DID NOT DECLARE IS SKIPPED BY NAME — the pinned set is the foundation’s four plus the declarations', () => {
    installShim()
    const panels = new SecurePanels(mountEl() as never, { settings: [section('prefs-module', 'prefs', 'Preferences')] })
    const answer = panels.fillPlaceholders([{ parent: 'settings-other-module-prefs', nodes: [{ type: 'div', props: { id: 'stray' }, content: 'x' }] }])
    expect(answer.seated, 'no seat for a region nobody declared').toEqual([])
    expect(answer.skipped, 'and the parent is named, never silently dropped').toEqual(['settings-other-module-prefs'])
    expect(idsOf(panels), 'nothing of the fill reached the document').not.toContain('stray')
  })

  it('SE-3 · THE DERIVATION IS THE LOADED SET’S AND ADMISSION REFUSES ITS FOUR FAULTS BY NAME', () => {
    const shape = {
      modules: [
        { name: 'one', capabilities: capabilitiesOf([{ id: 'a', label: 'A' }]) },
        { name: 'two', capabilities: capabilitiesOf([{ id: 'b', label: 'B' }, { id: 'Bad.Section', label: 'C' }, { id: 'c', label: ' ' }]) },
      ],
      loaded: ['one', 'two'],
    }
    expect(settingsDeclarationsOf(shape), 'the loaded rows answer their sections; a bad id and an empty label are skipped').toEqual([
      { module: 'one', setting: { id: 'a', label: 'A' } },
      { module: 'two', setting: { id: 'b', label: 'B' } },
    ])
    expect(settingsDeclarationsOf({ modules: shape.modules, loaded: ['two'] }), 'an unloaded row answers nothing (`AN-33`)').toEqual([
      { module: 'two', setting: { id: 'b', label: 'B' } },
    ])
    const reason = (settings: unknown): string => {
      const answer = admitSettings(moduleOf('set-adm', settings))
      return answer.ok ? '(admitted)' : `${answer.reason}:${answer.subject}`
    }
    expect(reason([{ id: 'a', label: 'A' }]), 'a sound section is admitted').toBe('(admitted)')
    expect(reason([{}]), 'an id is required').toBe('settings-malformed:(no id)')
    expect(reason([{ id: 'Bad.Section', label: 'A' }]), 'the name is the module’s own namespace').toBe('settings-malformed:Bad.Section')
    expect(reason([{ id: 'a', label: 'A' }, { id: 'a', label: 'B' }]), 'a duplicate is ONE refusal naming it').toBe('settings-malformed:a:duplicate')
    expect(reason([{ id: 'a', label: '   ' }]), 'a section a person cannot name is refused').toBe('settings-malformed:a:label')
  })

  it('SE-5 · D-505: a contributed bodyless named handler runs the CONTRIBUTING module action, and a refusal is shown on the section line', async () => {
    installShim()
    const calls: unknown[] = []
    const panels = new SecurePanels(mountEl() as never, {
      settings: [section('prefs-module', 'prefs', 'Preferences')],
      actions: () => [
        { module: 'other-module', name: 'prefs-apply', fn: () => { calls.push('other'); return { status: 'refused', message: 'wrong module' } } },
        { module: 'prefs-module', name: 'prefs-apply', fn: (_ctx, ...args) => { calls.push(args); return { status: 'refused', message: 'not today' } } },
      ],
    })
    const region = settingsRegionIdOf('prefs-module', 'prefs')
    expect(panels.fillPlaceholders([{ parent: region, nodes: [{ type: 'button', props: { id: 'prefs-apply' }, handlers: [{ name: 'prefs-apply', event: 'click' }] }] }]).seated).toEqual([region])
    await panels.dispatch('prefs-apply')
    expect(calls, 'only the contributing section module’s action ran — never another module’s same-name entry').toEqual([[]])
    expect(nodeById(panels, settingsStatusIdOf('prefs-module', 'prefs'))?.content, 'the refusal is shown, not swallowed').toBe('not today')
  })

  it('SE-8 · D-506: a RUNTIME settings fill (the client half’s `ctx.graph` path) re-runs the action install; a foreign module is refused', async () => {
    installShim()
    const calls: unknown[] = []
    let refuse = true
    const panels = new SecurePanels(mountEl() as never, {
      settings: [section('prefs-module', 'prefs', 'Preferences')],
      actions: () => [
        { module: 'prefs-module', name: 'prefs-apply', fn: (_ctx, ...args) => { calls.push(args); return refuse ? { status: 'refused', message: 'late no' } : { status: 'ok' } } },
      ],
    })
    const region = settingsRegionIdOf('prefs-module', 'prefs')
    const fill = { parent: region, nodes: [{ type: 'button', props: { id: 'prefs-apply' }, handlers: [{ name: 'prefs-apply', event: 'click' }] }] }
    expect(panels.acceptContribution('other-module', fill), 'a foreign module cannot fill this section').toBe(false)
    expect(idsOf(panels), 'and nothing of its fill reached the section').not.toContain('prefs-apply')
    expect(panels.acceptContribution('prefs-module', fill), 'the section owner’s late fill seats').toBe(true)
    await panels.dispatch('prefs-apply')
    expect(calls, 'and the action install ran after the late fill').toEqual([[]])
    expect(nodeById(panels, settingsStatusIdOf('prefs-module', 'prefs'))?.content, 'the late action’s refusal shows').toBe('late no')
    refuse = false
    await panels.dispatch('prefs-apply')
    expect(nodeById(panels, settingsStatusIdOf('prefs-module', 'prefs'))?.content, 'and a later success clears it').toBe('')
  })

  it('SE-6 · D-505: an async module action is awaited, and a throw is shown on the status line', async () => {
    installShim()
    const panels = new SecurePanels(mountEl() as never, {
      settings: [section('prefs-module', 'prefs', 'Preferences')],
      actions: () => [{ module: 'prefs-module', name: 'prefs-apply', fn: async () => { await Promise.resolve(); throw new Error('async boom') } }],
    })
    const region = settingsRegionIdOf('prefs-module', 'prefs')
    panels.fillPlaceholders([{ parent: region, nodes: [{ type: 'button', props: { id: 'prefs-apply' }, handlers: [{ name: 'prefs-apply', event: 'click' }] }] }])
    await panels.dispatch('prefs-apply')
    expect(nodeById(panels, settingsStatusIdOf('prefs-module', 'prefs'))?.content, 'the throw’s message reaches the section line').toBe('async boom')
  })

  it('SE-9 · D-507: a BODYED contributed handler is the module’s own — the host action is not installed and the body shadows it', async () => {
    installShim()
    const calls: unknown[] = []
    const panels = new SecurePanels(mountEl() as never, {
      settings: [section('prefs-module', 'prefs', 'Preferences')],
      actions: () => [{ module: 'prefs-module', name: 'prefs-apply', fn: () => { calls.push('action'); return { status: 'ok' } } }],
    })
    const region = settingsRegionIdOf('prefs-module', 'prefs')
    panels.fillPlaceholders([{
      parent: region,
      nodes: [{
        type: 'button',
        props: { id: 'prefs-apply' },
        handlers: [{ name: 'prefs-apply', event: 'click', body: 'function (ctx) { void ctx; }' }],
      }],
    }])
    await panels.dispatch('prefs-apply')
    expect(calls, 'the authored body stands; the host does not replace it with the module action').toEqual([])
    expect(nodeById(panels, settingsStatusIdOf('prefs-module', 'prefs'))?.content, 'and no host line is written by an action that never ran').toBe('')
  })

  it('SE-7 · D-505: the host security controls keep their own bodies — a module action never replaces them', async () => {
    installShim()
    const moduleAction = (): string => 'module body'
    const panels = new SecurePanels(mountEl() as never, {
      settings: [section('prefs-module', 'prefs', 'Preferences')],
      actions: () => [{ module: 'prefs-module', name: 'token-gen', fn: moduleAction }],
    })
    panels.fillPlaceholders([{ parent: settingsRegionIdOf('prefs-module', 'prefs'), nodes: [{ type: 'button', props: { id: 'prefs-apply' }, handlers: [{ name: 'token-gen', event: 'click' }] }] }])
    const host = supervisorOf(panels).allNodes().find((node) => node.props?.id === 'token-gen') as { handlers?: readonly { body?: unknown }[] } | undefined
    expect(host, 'the host control stands').toBeDefined()
    expect(typeof host?.handlers?.[0]?.body, 'and its body is still a compiled host function').toBe('function')
    expect(host?.handlers?.[0]?.body, 'never the module action a section might publish under the same name').not.toBe(moduleAction)
  })

  it('SE-4 · THE SECOND INSTANT — a section declared after construction is framed, a removed one takes its region, and an unchanged set costs no rebuild', () => {
    installShim()
    const panels = new SecurePanels(mountEl() as never)
    const boot = supervisorOf(panels)
    expect(idsOf(panels), 'the control: no section at the boot').not.toContain(settingsRegionIdOf('late-module', 'late'))
    const added = panels.recomposeSettings([section('late-module', 'late', 'Late settings')])
    expect(added.added, 'the recomposition names the region it added').toEqual([settingsRegionIdOf('late-module', 'late')])
    expect(idsOf(panels), 'and the document carries it').toContain(settingsSectionIdOf('late-module', 'late'))
    expect(supervisorOf(panels), 'a moved set DOES rebuild the document').not.toBe(boot)
    const steady = supervisorOf(panels)
    expect(panels.recomposeSettings([section('late-module', 'late', 'Late settings')]), 'the same set reports no change').toEqual({ added: [], removed: [] })
    expect(supervisorOf(panels), 'and costs NO rebuild: the supervisor is the same object').toBe(steady)
    const removed = panels.recomposeSettings([])
    expect(removed.removed, 'the removal names the region it took back').toEqual([settingsRegionIdOf('late-module', 'late')])
    expect(idsOf(panels), 'and no authored region outlives its declaration').not.toContain(settingsSectionIdOf('late-module', 'late'))
  })
})
