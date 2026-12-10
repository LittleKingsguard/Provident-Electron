// src/shared/settings-door.ts — **THE SETTINGS SECTION'S ONE READER AND ITS REGION ID** (`C-21`, `D-408`). A module declares a
// SECTION of the settings surface; the host authors the section's frame in the pane and pins one region inside it, and the
// module fills that region with its own authored nodes through the SAME contribution path the placeholders use (`S-21`).
//
// **NO VALUE STORE AND NO NEW CTX MEMBER**: the control and its handler are the module's own nodes, run in the pane's graph
// exactly as a placeholder contribution is, so this door adds a pinned ID and nothing else — no bridge route, no second
// settings record.
//
// This file is PURE (the pane authors the nodes; admission reads the same declaration).
import type { ModuleCapabilities, ModuleSettingsDeclaration } from './types.js'

/** The declaration's name — the module's own namespace, like every other door's (`C-17`'s rule). */
export const SETTINGS_ID = /^[a-z][a-z0-9-]*$/

export function declaredSettings(capabilities: ModuleCapabilities | undefined): readonly ModuleSettingsDeclaration[] {
  return capabilities?.settings ?? []
}

/** The shape both instants read: the census's rows and the LOADED filter (`AN-33`). */
export interface SettingsShape {
  readonly modules?: readonly {
    readonly name: string
    readonly capabilities?: ModuleCapabilities
  }[]
  readonly loaded?: readonly string[]
}

export interface SettingsSection {
  readonly module: string
  readonly setting: ModuleSettingsDeclaration
}

/** **THE DECLARATIONS ONE MODULE SHAPE CARRIES**, in row order — the ONE derivation the boot, the frame path and the census
 *  reconcile read. Pure and total; a malformed id or an empty label answers nothing (the reader and the judge agree). */
export function settingsDeclarationsOf(shape: SettingsShape): readonly SettingsSection[] {
  const loaded = new Set(shape.loaded ?? [])
  const out: SettingsSection[] = []
  for (const row of shape.modules ?? []) {
    if (!loaded.has(row.name)) continue
    for (const setting of declaredSettings(row.capabilities)) {
      const id = typeof setting?.id === 'string' ? setting.id : ''
      const label = typeof setting?.label === 'string' ? setting.label.trim() : ''
      if (!SETTINGS_ID.test(id) || label === '') continue
      out.push({ module: row.name, setting })
    }
  }
  return out
}

/** **THE REGION'S ONE ID**: `<module>` and the declaration's name, so no module can fill another's section and the pane can
 *  pin exactly the sections it authored (`D-129`). */
export function settingsRegionIdOf(module: string, id: string): string {
  return `settings-${module}-${id}`
}

/** **THE SECTION'S FRAME ID**, the heading's and the region's shared address (`settings-section-<module>-<id>`). */
export function settingsSectionIdOf(module: string, id: string): string {
  return `settings-section-${module}-${id}`
}

/** **THE HOST'S REFUSAL/STATUS LINE FOR A SECTION** (`D-505`): a host-authored node BESIDE the module's region, never inside
 *  it, so a module action's refusal (or throw) can be shown without the host writing the module's own status node and
 *  without a value store. The line is the section frame's third child. */
export function settingsStatusIdOf(module: string, id: string): string {
  return `settings-status-${module}-${id}`
}
