// tests/integration/secure-panels/settings.test.ts — **THE SETTINGS SECTION'S DOOR** (`C-21`, `D-408`): a module declares a
// section of the settings surface, the host frames it and pins one region inside it, and the module fills that region with its
// own authored nodes through the SAME contribution path the placeholders use. UNMARKED and GATING (`D-40`).
import { describe, expect, it } from 'vitest'

import { admitSettings } from '../../../src/main/modules/admission.js'
import { installShim, mountEl } from '../../../src/shared/dom-shim.js'
import { SecurePanels } from '../../../src/renderer/secure-panels.js'
import { settingsDeclarationsOf, settingsRegionIdOf, settingsSectionIdOf } from '../../../src/shared/settings-door.js'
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
