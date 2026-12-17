// tests/unit/auth/grammar.test.ts — **THE AUTH GRAMMAR'S PURE READERS** (`D-567`, `D-568`). Authored after the
// `D-30` sweep, so it carries no marker and gates (`D-40`). The subject is `src/shared/auth.ts`; no store, no DOM,
// no main-process import.
import { describe, expect, it } from 'vitest'

import {
  addressKey,
  authAllows,
  effectiveCapabilities,
  moduleRoleId,
  parseModuleRole,
  roleGateAllows,
} from '../../../src/shared/auth.js'
import type { ModuleCapabilities } from '../../../src/shared/types.js'

describe('auth grammar — the pure readers', () => {
  it('AR-1 — `guest` is the public arm and is added for every caller; a user/admin gate is not', () => {
    expect(roleGateAllows(undefined, []), 'an absent gate is public').toBe(true)
    expect(roleGateAllows(['guest'], []), 'the raw reader does not invent the public marker').toBe(false)
    expect(authAllows({ auth: { default: ['guest'] } }, 'tools', 'read', []), 'the reader adds `guest`').toBe(true)
    expect(authAllows({ auth: { default: ['user'] } }, 'tools', 'read', []), 'a guest does not pass a user gate').toBe(false)
    expect(authAllows({ auth: { default: ['user'] } }, 'tools', 'read', ['user']), 'an authenticated session does').toBe(true)
    expect(authAllows({ auth: { default: ['admin'] } }, 'tools', 'read', ['user']), 'a user does not pass an admin gate').toBe(false)
    expect(authAllows({ auth: { default: ['admin'] } }, 'tools', 'read', ['admin']), 'the admin does').toBe(true)
    expect(authAllows({}, 'tools', 'read', []), 'no auth block is the public 0.1.x stance').toBe(true)
  })

  it('AR-2 — a module role is namespaced `module:<module>.<role>` and a bare/foreign spelling is not one', () => {
    const role = moduleRoleId('google-connect', 'GoogleAccount')
    expect(role).toBe('module:google-connect.GoogleAccount')
    expect(parseModuleRole(role)).toEqual({ module: 'google-connect', role: 'GoogleAccount' })
    expect(parseModuleRole('admin'), 'a built-in is not a module role').toBeNull()
    expect(parseModuleRole('module:bad'), 'a module role states both halves').toBeNull()
    const capabilities = { auth: { default: [role] } }
    expect(authAllows(capabilities, 'panes', 'pane-notes', [role]), 'the holder passes').toBe(true)
    expect(authAllows(capabilities, 'panes', 'pane-notes', ['user']), 'an ordinary user does not').toBe(false)
  })

  it('AR-3 — the effective view applies the default, lets a specific gate win, and removes gated entries', () => {
    const capabilities: ModuleCapabilities = {
      tools: ['read', 'export', 'module:notes.admin'],
      publicTools: [{ tool: 'read', name: 'notes.read' }],
      panes: [
        { paneId: 'pane-public', head: 'head-public', body: 'body-public' },
        { paneId: 'pane-user', head: 'head-user', body: 'body-user' },
      ],
      settings: [
        { id: 'general', label: 'General' },
        { id: 'advanced', label: 'Advanced' },
      ],
      keys: [{ key: 'Ctrl+E', tool: 'export' }],
      templates: [{ label: 'Notes', target: 'notes', key: 'notes', stage: 'stage-notes' }],
      placeholders: ['p', 'q'],
      families: [{ root: 'notes' }, { root: 'private' }],
      addresses: [['notes'], ['private']],
      listeners: [{ address: ['notes'] }, { address: ['private'] }],
      storage: [{ name: 'notes' }, { name: 'private' }],
      services: [
        { name: 'api', endpoint: 'https://example.com' },
        { name: 'private', endpoint: 'https://example.com' },
      ],
      dialogues: [
        { name: 'open', kind: 'file' },
        { name: 'private', kind: 'file' },
      ],
      styles: [
        { id: 'base', text: 'a { color: red }' },
        { id: 'private', text: 'a { color: blue }' },
      ],
      groups: [
        { id: 'g', label: 'G' },
        { id: 'secret', label: 'S' },
      ],
      auth: {
        default: ['guest'],
        gates: {
          tools: { export: ['admin'] },
          publicTools: { 'notes.read': ['guest'] },
          panes: { 'pane-user': ['user'] },
          settings: { advanced: ['admin'] },
          keys: { 'Ctrl+E': ['admin'] },
          templates: { notes: ['user'] },
          placeholders: { q: ['admin'] },
          families: { private: ['user'] },
          addresses: { private: ['user'] },
          listeners: { private: ['user'] },
          storage: { private: ['user'] },
          services: { private: ['admin'] },
          dialogues: { private: ['user'] },
          styles: { private: ['admin'] },
          groups: { secret: ['user'] },
        },
      },
    }

    const guest = effectiveCapabilities(capabilities, [])
    expect(guest.tools, 'a guest keeps the default-public tools and loses the admin one').toEqual(['read', 'module:notes.admin'])
    expect(guest.publicTools?.map((row) => row.name), 'a specific guest gate stays public').toEqual(['notes.read'])
    expect(guest.panes?.map((pane) => pane.paneId), 'a user pane is removed for a guest').toEqual(['pane-public'])
    expect(guest.settings?.map((setting) => setting.id), 'an admin setting is removed').toEqual(['general'])
    expect(guest.keys, 'an admin chord is removed').toEqual([])
    expect(guest.templates, 'a user template is removed').toEqual([])
    expect(guest.placeholders, 'an admin placeholder is removed').toEqual(['p'])
    expect(guest.families?.map((family) => family.root), 'a user family is removed').toEqual(['notes'])
    expect(guest.addresses, 'a user address is removed').toEqual([['notes']])
    expect(guest.listeners, 'a user listener is removed').toEqual([{ address: ['notes'] }])
    expect(guest.storage?.map((root) => root.name), 'a user storage root is removed').toEqual(['notes'])
    expect(guest.services?.map((service) => service.name), 'an admin service is removed').toEqual(['api'])
    expect(guest.dialogues?.map((dialogue) => dialogue.name), 'a user dialogue is removed').toEqual(['open'])
    expect(guest.styles?.map((style) => style.id), 'an admin style is removed').toEqual(['base'])
    expect(guest.groups?.map((group) => group.id), 'a user group is removed').toEqual(['g'])

    const user = effectiveCapabilities(capabilities, ['user'])
    expect(user.tools, 'the admin tool still needs admin').toEqual(['read', 'module:notes.admin'])
    expect(user.panes?.map((pane) => pane.paneId), 'the user pane appears').toEqual(['pane-public', 'pane-user'])
    expect(user.settings?.map((setting) => setting.id), 'the admin setting still needs admin').toEqual(['general'])
    expect(user.families?.map((family) => family.root), 'the user family appears').toEqual(['notes', 'private'])
    expect(user.addresses, 'the user address appears').toEqual([['notes'], ['private']])
    expect(user.listeners, 'the user listener appears').toEqual([{ address: ['notes'] }, { address: ['private'] }])
    expect(user.storage?.map((root) => root.name), 'the user root appears').toEqual(['notes', 'private'])
    expect(user.services?.map((service) => service.name), 'the admin service still needs admin').toEqual(['api'])
    expect(user.dialogues?.map((dialogue) => dialogue.name), 'the user dialogue appears').toEqual(['open', 'private'])
    expect(user.styles?.map((style) => style.id), 'the admin style still needs admin').toEqual(['base'])
    expect(user.groups?.map((group) => group.id), 'the user group appears').toEqual(['g', 'secret'])
    expect(user.templates?.map((template) => template.key), 'the user template appears').toEqual(['notes'])

    const admin = effectiveCapabilities(capabilities, ['admin'])
    expect(admin.tools, 'the admin keeps every tool').toEqual(['read', 'export', 'module:notes.admin'])
    expect(admin.settings?.map((setting) => setting.id), 'and every setting').toEqual(['general', 'advanced'])
    expect(admin.placeholders, 'and every placeholder').toEqual(['p', 'q'])
    expect(admin.services?.map((service) => service.name), 'and every service').toEqual(['api', 'private'])
    expect(admin.styles?.map((style) => style.id), 'and every style').toEqual(['base', 'private'])

    // **NO MUTATION**: the declaration is the stored authority; the view is a new object.
    expect(capabilities.tools).toEqual(['read', 'export', 'module:notes.admin'])
    expect(capabilities.panes?.map((pane) => pane.paneId)).toEqual(['pane-public', 'pane-user'])
    expect(capabilities.families?.map((family) => family.root)).toEqual(['notes', 'private'])
    expect(effectiveCapabilities({ tools: ['read'] }, []), 'a manifest with no auth block is unchanged by value').toEqual({ tools: ['read'] })
  })

  it('AR-4 — a tile subtree is filtered by tile id; a gated pane tile is removed, a container with no children remains', () => {
    const capabilities: ModuleCapabilities = {
      tiles: [
        {
          id: 'window',
          kind: 'layout',
          axis: 'vertical',
          children: [
            { id: 'public', kind: 'stage' },
            { id: 'admin', kind: 'pane' },
            { id: 'nested', kind: 'layout', axis: 'horizontal', children: [{ id: 'nested-admin', kind: 'pane' }] },
          ],
        },
      ],
      auth: { gates: { tiles: { admin: ['admin'], 'nested-admin': ['admin'] } } },
    }
    const guest = effectiveCapabilities(capabilities, [])
    expect(guest.tiles?.[0]?.children?.map((tile) => tile.id), 'the gated tiles are gone, the public one stands').toEqual(['public', 'nested'])
    expect(guest.tiles?.[0]?.children?.[1]?.children, 'the nested container survives with no children').toEqual([])
    const admin = effectiveCapabilities(capabilities, ['admin'])
    expect(admin.tiles?.[0]?.children?.map((tile) => tile.id), 'the admin sees them all').toEqual(['public', 'admin', 'nested'])
    expect(admin.tiles?.[0]?.children?.[2]?.children?.map((tile) => tile.id)).toEqual(['nested-admin'])
    expect(effectiveCapabilities({ ...capabilities, auth: { gates: { tiles: { window: ['admin'] } } } }, []).tiles, 'a gated root is removed whole').toEqual([])
  })

  it('AR-5 — the address key is the segments joined with `/` (numbers keep their spelling)', () => {
    expect(addressKey(['notes'])).toBe('notes')
    expect(addressKey(['notes', 0, 'body'])).toBe('notes/0/body')
  })
})
