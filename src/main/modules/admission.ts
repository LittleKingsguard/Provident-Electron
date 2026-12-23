// src/main/modules/admission.ts — `L2` §5's refusals as VALUES, each carrying its SUBJECT, and the
// two-direction comparison `capabilities` is held to (`C-12`, `D-105`, `ASM-MS-3`).
//
// THREE DOORS AND ONE COMPARISON: `admitSource` reads the delivered TEXT for a host-API token, so a
// module cannot reach `window`, IPC or a bridge route to escape the passthrough (`C-1`, findings 19);
// `admitDeclaration` refuses a declared tool that squats the foundation's own namespace; and `compare`
// reads `capabilities` against what the entry ACTUALLY registered, in BOTH directions — a declaration
// with no registration is `declaration-overstated`, a registration with no declaration is
// `declaration-undeclared`, and a listener declaration with NO `main` half is the passthrough arm:
// lawful, and still ONE registered store entry (`D-307`).
import type { HostInvocationContext, ListenerDeclaration, Refusal, RefusalName } from '../../shared/module-contract.js'
import { FOUNDATION_FAMILY_ROOTS } from '../../shared/view-shape.js'
import { APP_NAMESPACE_NAME, publicToolName } from '../../shared/app-namespace.js'
import { STYLE_ID, styleRefusal } from '../../shared/style-door.js'
import { SETTINGS_ID } from '../../shared/settings-door.js'
import { DIALOGUE_KINDS, DIALOGUE_NAME } from '../../shared/dialogue-door.js'
import type { ModuleCapabilities } from '../../shared/types.js'
import { SERVICE_METHODS } from '../../shared/types.js'
import { handleOwner, toolEvent } from '../../shared/module-broker.js'
import { listenerHandle } from './handles.js'
import type { LoadedModule } from './loader.js'
import { appAnimationRefusal, appUserModelIdRefusal } from '../../shared/app-branding.js'
import { captureProblem } from '../../shared/service-capture.js'
import { CAPABILITY_MODE, capabilityRequestProblem, moduleNameConforms } from '../../shared/capability.js'

export type Admission = { readonly ok: true } | { readonly ok: false; readonly reason: RefusalName; readonly subject: string }

/** What the entry did at activation, for `compare`. */
export interface Registrations {
  /** The FULL `module:<name>.<tool>` names; `compare` strips the prefix to judge BARE names. */
  readonly tools: ReadonlySet<string>
  /** THE DECLARATION'S HANDLE (`listenerHandle`, client-keyed when it names one) -> its compiled main half, or null
   *  where it declared none — never the ADDRESS, which two declarations can share (`AN-23`). */
  readonly mains: ReadonlyMap<string, ((address: readonly string[]) => unknown) | null>
  readonly handlers: ReadonlyMap<string, (args: unknown, invocation?: HostInvocationContext) => unknown | Promise<unknown>>
  /** The one refusal a registration door itself raised, held until the comparison has had its say. */
  readonly refusal: Refusal | null
}

/** THE FOUNDATION'S OWN NAMESPACE (`L1` §2's `mcp-surface` row): every foundation tool is composed
 *  under this prefix, so the closed `module:` namespace is refused a squatting declaration by NAME.
 *  The set beside it carries any further foundation name a host publishes (`admitDeclaration`'s own
 *  position) — the executor mints none of its own. */
export const FOUNDATION_TOOL_PREFIX = 'provident.'
export const FOUNDATION: ReadonlySet<string> = new Set<string>()

/** **THE HOST-API TOKENS A MODULE'S SOURCE MAY NOT NAME** (`L2` §5's `host-api-token`; narrowed by `D-15`, `D-351`):
 *  the BRIDGE spellings and the IPC/WebContents names — **never the bare word `window`**, which is legitimate text (a
 *  hint reading *"Content-window template"* was refused by the old list) and a DOM global a client half may lawfully
 *  use. Longest first, so the SUBJECT is the token actually found and never its prefix. **AND THE SCAN IS NOT A
 *  BOUNDARY**: `globalThis['provident']`, a computed member or a dynamic `import()` evade any textual list, which is
 *  why the guide says the gate is not a sandbox — this list only refuses the obvious spellings, by name. */
const HOST_API_TOKENS: readonly string[] = ['window.provident', 'globalThis.provident', 'window["provident"]', "window['provident']", 'ipcRenderer', 'contextBridge', 'ipcMain', 'webContents']

const MODULE_TOOL_PREFIX = /^module:[^.]*\./

/** A `module:<name>.<tool>` spelling to its BARE tool name, so a manifest's `tools` and the entry's
 *  `tool()` calls are ONE vocabulary (`C-3`, `L2` §4/§11). */
export function bareToolName(name: string): string {
  return MODULE_TOOL_PREFIX.test(name) ? name.replace(MODULE_TOOL_PREFIX, '') : name
}

/** The foundation's own closed namespace: an `ALL_TOOLS` entry, or any `provident.`-prefixed name. */
export function isFoundationTool(name: string, foundationTools: ReadonlySet<string> = FOUNDATION): boolean {
  const bare = bareToolName(name)
  return foundationTools.has(bare) || bare.startsWith(FOUNDATION_TOOL_PREFIX)
}

/** `capabilities.listeners[]` is `ipc-contract`'s member on `ModuleCapabilities` (`L2` §4, `OWED-6`);
 *  the DECLARATION SET is this contract's either way, so the member is read structurally here. */
export function declaredListeners(capabilities: ModuleCapabilities): readonly ListenerDeclaration[] {
  return capabilities.listeners ?? []
}

/** The declared tool names, BARE. */
export function declaredTools(capabilities: ModuleCapabilities): readonly string[] {
  return (capabilities.tools ?? []).map(bareToolName)
}

/** **THE APP BRANDING'S ADMISSION** (`D-497`): the name is a short single-line string, the icon is a raster data URL
 *  (PNG/JPEG/WebP — nativeImage's own formats; no path and no remote URL), and the loading configuration's three timings
 *  are finite, non-negative and bounded. A malformed member is refused BY NAME; absent members are lawful. */
export function admitApp(module: LoadedModule): Admission {
  const app = module.manifest.capabilities?.app
  if (app === undefined) return { ok: true }
  if (app === null || typeof app !== 'object' || Array.isArray(app)) return { ok: false, reason: 'app-malformed', subject: '(not an object)' }
  const held = app as { readonly name?: unknown; readonly appUserModelId?: unknown; readonly icon?: unknown; readonly loading?: unknown }
  if (held.name !== undefined) {
    if (typeof held.name !== 'string' || held.name.trim() === '' || held.name.length > 64 || /[\u0000-\u001f]/.test(held.name)) {
      return { ok: false, reason: 'app-malformed', subject: 'name' }
    }
  }
  if (held.appUserModelId !== undefined && appUserModelIdRefusal(held.appUserModelId) !== null) {
    return { ok: false, reason: 'app-malformed', subject: 'appUserModelId' }
  }
  if (held.icon !== undefined) {
    if (typeof held.icon !== 'string' || !/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(held.icon) || held.icon.length > 512_000) {
      return { ok: false, reason: 'app-malformed', subject: 'icon' }
    }
  }
  if (held.loading !== undefined) {
    const loading = held.loading
    if (loading === null || typeof loading !== 'object' || Array.isArray(loading)) return { ok: false, reason: 'app-malformed', subject: 'loading' }
    const l = loading as { readonly label?: unknown; readonly delayMs?: unknown; readonly minVisibleMs?: unknown; readonly fadeMs?: unknown; readonly animation?: unknown }
    if (l.label !== undefined && (typeof l.label !== 'string' || l.label.length > 80 || /[\u0000-\u001f]/.test(l.label))) {
      return { ok: false, reason: 'app-malformed', subject: 'loading.label' }
    }
    if (l.animation !== undefined && appAnimationRefusal(l.animation) !== null) {
      return { ok: false, reason: 'app-malformed', subject: 'loading.animation' }
    }
    for (const [key, max] of [['delayMs', 5_000], ['minVisibleMs', 30_000], ['fadeMs', 5_000]] as const) {
      const value = l[key]
      if (value === undefined) continue
      if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > max) {
        return { ok: false, reason: 'app-malformed', subject: `loading.${key}` }
      }
    }
  }
  return { ok: true }
}

/** `host-api-token`: the delivered source names a token that would leave the passthrough. */
/** **THE TILE TREE'S ONE JUDGE** (`D-510`): ids are the module's own namespace and unique across the tree; a kind is one
 *  of the five; an axis is required exactly when a tile has children; sizes are finite non-negative numbers; nesting is
 *  bounded. A `chrome` tile is a LEAF lane (`D-517`), so it may not carry children. The layout engine's own defaults never
 *  make a malformed declaration lawful. */
const TILE_ID = /^[A-Za-z][A-Za-z0-9_-]*$/
const TILE_KINDS = new Set(['pane', 'zone', 'stage', 'layout', 'chrome'])
const TILE_AXES = new Set(['horizontal', 'vertical'])
const TILE_MAX_DEPTH = 16
const TILE_MAX_NODES = 512

export function admitTiles(module: LoadedModule): Admission {
  const tiles = module.manifest.capabilities?.tiles
  if (tiles === undefined) return { ok: true }
  if (!Array.isArray(tiles) || tiles.length === 0) return { ok: false, reason: 'tiles-malformed', subject: 'tiles' }
  const ids = new Set<string>()
  let nodes = 0
  const walk = (value: unknown, depth: number): Admission => {
    if (depth > TILE_MAX_DEPTH) return { ok: false, reason: 'tiles-malformed', subject: `depth>${String(TILE_MAX_DEPTH)}` }
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
      return { ok: false, reason: 'tiles-malformed', subject: '(non-object)' }
    }
    const tile = value as {
      readonly id?: unknown
      readonly kind?: unknown
      readonly axis?: unknown
      readonly size?: unknown
      readonly minSize?: unknown
      readonly reserved?: unknown
      readonly overlay?: unknown
      readonly children?: unknown
    }
    const id = typeof tile.id === 'string' ? tile.id : ''
    if (id === '' || id.length > 128 || !TILE_ID.test(id)) return { ok: false, reason: 'tiles-malformed', subject: id === '' ? '(no id)' : id }
    if (ids.has(id)) return { ok: false, reason: 'tiles-malformed', subject: `${id}:duplicate` }
    ids.add(id)
    if (typeof tile.kind !== 'string' || !TILE_KINDS.has(tile.kind)) return { ok: false, reason: 'tiles-malformed', subject: `${id}:kind` }
    if (tile.axis !== undefined && (typeof tile.axis !== 'string' || !TILE_AXES.has(tile.axis))) {
      return { ok: false, reason: 'tiles-malformed', subject: `${id}:axis` }
    }
    for (const key of ['size', 'minSize', 'reserved'] as const) {
      const valueOf = tile[key]
      if (valueOf === undefined) continue
      if (typeof valueOf !== 'number' || !Number.isFinite(valueOf) || valueOf < 0) {
        return { ok: false, reason: 'tiles-malformed', subject: `${id}:${key}` }
      }
    }
    if (tile.overlay !== undefined && typeof tile.overlay !== 'boolean') {
      return { ok: false, reason: 'tiles-malformed', subject: `${id}:overlay` }
    }
    if (tile.children !== undefined && !Array.isArray(tile.children)) {
      return { ok: false, reason: 'tiles-malformed', subject: `${id}:children` }
    }
    const children = Array.isArray(tile.children) ? tile.children : []
    if (tile.kind === 'chrome' && children.length > 0) {
      return { ok: false, reason: 'tiles-malformed', subject: `${id}:chrome-children` }
    }
    if (children.length > 0) {
      if (tile.axis === undefined) return { ok: false, reason: 'tiles-malformed', subject: `${id}:axis` }
      for (const child of children) {
        const answer = walk(child, depth + 1)
        if (!answer.ok) return answer
      }
    }
    nodes += 1
    if (nodes > TILE_MAX_NODES) return { ok: false, reason: 'tiles-malformed', subject: `nodes>${String(TILE_MAX_NODES)}` }
    return { ok: true }
  }
  for (const root of tiles) {
    const answer = walk(root, 0)
    if (!answer.ok) return answer
  }
  return { ok: true }
}

export function admitSource(module: LoadedModule): Admission {
  for (const token of HOST_API_TOKENS) {
    if (module.text.includes(token)) return { ok: false, reason: 'host-api-token', subject: token }
  }
  return { ok: true }
}

/** `foundation-tool`: a DECLARATION names a tool the foundation owns. */
export function admitDeclaration(module: LoadedModule, foundationTools: ReadonlySet<string>): Admission {
  for (const tool of declaredTools(module.manifest.capabilities ?? {})) {
    if (isFoundationTool(tool, foundationTools)) return { ok: false, reason: 'foundation-tool', subject: tool }
  }
  return { ok: true }
}

/** **`UR-03a`'s PUBLIC ALIAS RULES** (`D-447`): the app namespace is boot/operator owned; a mapping names one of the
 *  module's OWN declared tools and one lowercase leaf; `provident.*` is never claimable; and no public name is declared
 *  twice. A mapping with no namespace is refused `app-namespace-unset`, and the internal tool still stands. Each answer
 *  is a VALUE naming its subject, never a throw. */
export function admitPublicTools(module: LoadedModule, appNamespace: string | null | undefined): Admission {
  const rows = module.manifest.capabilities?.publicTools ?? []
  if (rows.length === 0) return { ok: true }
  const declared = new Set(declaredTools(module.manifest.capabilities ?? {}))
  const seen = new Set<string>()
  for (const row of rows) {
    const tool = typeof row?.tool === 'string' ? row.tool : ''
    const name = typeof row?.name === 'string' ? row.name : ''
    const subject = name !== '' ? name : tool
    if (appNamespace === null || appNamespace === undefined || appNamespace === '') {
      return { ok: false, reason: 'app-namespace-unset', subject }
    }
    if (name.startsWith('provident.') || name.startsWith('provident:')) {
      return { ok: false, reason: 'foundation-tool', subject: name }
    }
    if (tool.startsWith('module:') && !tool.startsWith(`module:${module.manifest.name}.`)) {
      return { ok: false, reason: 'public-tool-malformed', subject: `${subject}:tool` }
    }
    const bare = bareToolName(tool)
    if (bare === '' || !declared.has(bare)) {
      return { ok: false, reason: 'public-tool-malformed', subject: `${subject}:tool` }
    }
    const prefix = `${appNamespace}.`
    if (name.includes('.') && !name.startsWith(prefix)) {
      return { ok: false, reason: 'public-tool-malformed', subject: name }
    }
    const leaf = name.startsWith(prefix) ? name.slice(prefix.length) : name
    if (!APP_NAMESPACE_NAME.test(leaf)) {
      return { ok: false, reason: 'public-tool-malformed', subject: name }
    }
    const full = publicToolName(appNamespace, leaf)
    if (isFoundationTool(full)) {
      return { ok: false, reason: 'foundation-tool', subject: full }
    }
    if (seen.has(full)) {
      return { ok: false, reason: 'public-tool-claimed', subject: full }
    }
    seen.add(full)
  }
  return { ok: true }
}

/** **`C-17`'s THREE ADMISSION RULES** (`D-350`): every declared service names itself in the module's own namespace, names
 *  an `http:`/`https:` endpoint with a host, and subtracts its methods from the closed set. **A DUPLICATE NAME IS ONE
 *  REFUSAL AND NOT TWO** (`D-129` applied here): the second sighting is the refusal's subject, so a manifest cannot carry
 *  the same service twice and reach one endpoint under two review rows. Each answer is a VALUE naming its subject. */
export function admitServices(module: LoadedModule): Admission {
  const seen = new Set<string>()
  for (const service of module.manifest.capabilities?.services ?? []) {
    const name = typeof service?.name === 'string' ? service.name : ''
    if (name === '') return { ok: false, reason: 'service-malformed', subject: '(no name)' }
    if (!/^[a-z][a-z0-9-]*$/.test(name) || seen.has(name)) return { ok: false, reason: 'service-malformed', subject: name }
    seen.add(name)
    // **A LIFECYCLE IS ADMITTED AS DATA, FIELD BY FIELD** (`D-599`, FR-25): a malformed member is one named refusal, and an
    // endpoint carrying `${PORT}` is lawful only with an allocated port (its substituted form is validated below).
    const lifecycleProblem = serviceLifecycleProblem(service)
    if (lifecycleProblem !== null) return { ok: false, reason: 'service-lifecycle-malformed', subject: `${name}:${lifecycleProblem}` }
    // **THE CAPTURE IS ADMITTED BY FIELD AND NEEDS A LOCAL HALF** (`D-605`, FR-27): a remote service has no stdout of its own.
    if (service.capture !== undefined) {
      const captureFault = captureProblem(service.capture)
      if (captureFault !== null) return { ok: false, reason: 'service-lifecycle-malformed', subject: `${name}:${captureFault}` }
      if (service.lifecycle === undefined) return { ok: false, reason: 'service-lifecycle-malformed', subject: `${name}:capture.lifecycle` }
    }
    // **THE HOST-CAPABILITY MODE** (FR-FOUNDATION-01, D-26): the locked token is the only mode; it is mutually exclusive
    // with `capture` (and, at the effective config, the operator's vault `auth`); a capability request without the mode is
    // dead data; a capability-mode module's name must conform (`^[a-z][a-z0-9-]{0,63}$`), and the request is the closed
    // `{audience, scope, keyIdRef}` — never the operator's allowlist or digest.
    if (service.auth !== undefined) {
      if (service.auth !== CAPABILITY_MODE) return { ok: false, reason: 'service-lifecycle-malformed', subject: `${name}:auth` }
      if (service.capture !== undefined) return { ok: false, reason: 'service-lifecycle-malformed', subject: `${name}:auth` }
      if (!moduleNameConforms(module.manifest.name)) return { ok: false, reason: 'service-lifecycle-malformed', subject: `module-name:${module.manifest.name}` }
      const capabilityFault = capabilityRequestProblem(service.capability)
      if (capabilityFault !== null) return { ok: false, reason: 'service-lifecycle-malformed', subject: `${name}:${capabilityFault}` }
    } else if (service.capability !== undefined) {
      return { ok: false, reason: 'service-lifecycle-malformed', subject: `${name}:capability.mode` }
    }
    const endpointText = String(service.endpoint)
    const templated = endpointText.includes(PORT_TOKEN)
    let endpoint: URL
    try {
      endpoint = new URL(templated ? endpointText.replaceAll(PORT_TOKEN, '1') : endpointText)
    } catch {
      return { ok: false, reason: 'service-malformed', subject: `${name}:endpoint` }
    }
    if (templated && service.lifecycle?.port?.from !== 'allocated') {
      return { ok: false, reason: 'service-lifecycle-malformed', subject: `${name}:endpoint-port` }
    }
    if ((endpoint.protocol !== 'http:' && endpoint.protocol !== 'https:') || endpoint.host === '') {
      return { ok: false, reason: 'service-endpoint-refused', subject: `${name}:${endpoint.protocol}` }
    }
    for (const method of service.methods ?? []) {
      if (!SERVICE_METHODS.has(method)) return { ok: false, reason: 'service-malformed', subject: `${name}:${String(method)}` }
    }
  }
  return { ok: true }
}

/** **THE PORT TOKEN, SPELLED ONCE** (`D-599`): the endpoint/args substitution the lifecycle's allocated port uses. */
export const PORT_TOKEN = '${PORT}'

/** The lifecycle's own field checks, returning the first offending field by name or `null`. Total over hostile values. */
function serviceLifecycleProblem(service: { readonly lifecycle?: unknown }): string | null {
  const lifecycle = service.lifecycle
  if (lifecycle === undefined) return null
  if (lifecycle === null || typeof lifecycle !== 'object' || Array.isArray(lifecycle)) return 'lifecycle'
  const held = lifecycle as Record<string, unknown>
  if (typeof held['command'] !== 'string' || held['command'] === '') return 'command'
  if (!/^([/~]|[A-Za-z]:[\\/])/u.test(held['command'])) return 'command'
  if (held['args'] !== undefined && (!Array.isArray(held['args']) || !held['args'].every((arg) => typeof arg === 'string'))) return 'args'
  if (held['cwd'] !== undefined && held['cwd'] !== 'app' && held['cwd'] !== 'userData' && held['cwd'] !== 'module') return 'cwd'
  if (held['env'] !== undefined) {
    if (held['env'] === null || typeof held['env'] !== 'object' || Array.isArray(held['env'])) return 'env'
    for (const [key, value] of Object.entries(held['env'] as Record<string, unknown>)) {
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/u.test(key) || typeof value !== 'string') return 'env'
    }
  }
  if (held['stop'] !== undefined && held['stop'] !== 'sigterm' && held['stop'] !== 'sigkill') return 'stop'
  const restart = held['restart']
  if (restart !== undefined) {
    if (restart === null || typeof restart !== 'object' || Array.isArray(restart)) return 'restart'
    const r = restart as Record<string, unknown>
    if (typeof r['max'] !== 'number' || !Number.isInteger(r['max']) || r['max'] < 0 || r['max'] > 100) return 'restart.max'
    if (typeof r['backoffMs'] !== 'number' || !Number.isFinite(r['backoffMs']) || r['backoffMs'] < 0 || r['backoffMs'] > 60_000) return 'restart.backoffMs'
  }
  const port = held['port']
  if (port !== undefined) {
    if (port === null || typeof port !== 'object' || Array.isArray(port) || (port as Record<string, unknown>)['from'] !== 'allocated') return 'port'
  }
  const ready = held['ready']
  if (ready !== undefined) {
    if (ready === null || typeof ready !== 'object' || Array.isArray(ready)) return 'ready'
    const r = ready as Record<string, unknown>
    if (r['probe'] !== 'http' && r['probe'] !== 'stdout') return 'ready.probe'
    if (typeof r['timeoutMs'] !== 'number' || !Number.isFinite(r['timeoutMs']) || r['timeoutMs'] <= 0 || r['timeoutMs'] > 600_000) return 'ready.timeoutMs'
    if (r['probe'] === 'http' && r['path'] !== undefined && typeof r['path'] !== 'string') return 'ready.path'
    if (r['probe'] === 'stdout' && (typeof r['expect'] !== 'string' || r['expect'] === '')) return 'ready.expect'
    if (r['prefix'] !== undefined && typeof r['prefix'] !== 'string') return 'ready.prefix'
  }
  return null
}

/** **`C-23`'s ADMISSION RULES** (`D-413`): every declared dialogue names itself in the module's own namespace, states one of
 *  the two kinds, and is not declared twice. **THE MODULE NAMES A DIALOGUE AND NEVER A PATH**, so there is no path, no glob
 *  and no default directory to judge — the dialog's shape is the host's. Each answer is a VALUE naming its subject. */
export function admitDialogues(module: LoadedModule): Admission {
  const seen = new Set<string>()
  for (const dialogue of module.manifest.capabilities?.dialogues ?? []) {
    const name = typeof dialogue?.name === 'string' ? dialogue.name : ''
    if (name === '') return { ok: false, reason: 'dialogue-malformed', subject: '(no name)' }
    if (!DIALOGUE_NAME.test(name)) return { ok: false, reason: 'dialogue-malformed', subject: name }
    if (seen.has(name)) return { ok: false, reason: 'dialogue-malformed', subject: `${name}:duplicate` }
    if (!DIALOGUE_KINDS.includes(dialogue.kind)) return { ok: false, reason: 'dialogue-malformed', subject: `${name}:kind` }
    seen.add(name)
  }
  return { ok: true }
}

/** **`C-21`'s ADMISSION RULES** (`D-408`): every declared settings section names itself in the module's own namespace, is not
 *  declared twice, and carries a NON-EMPTY heading — a section a person cannot name is a section the pane would paint blank.
 *  The refusals are `settings-malformed`, each naming its subject; the region's one id is `settingsRegionIdOf`'s and never a
 *  second spelling here. */
export function admitSettings(module: LoadedModule): Admission {
  const seen = new Set<string>()
  for (const setting of module.manifest.capabilities?.settings ?? []) {
    const id = typeof setting?.id === 'string' ? setting.id : ''
    if (id === '') return { ok: false, reason: 'settings-malformed', subject: '(no id)' }
    if (!SETTINGS_ID.test(id)) return { ok: false, reason: 'settings-malformed', subject: id }
    if (seen.has(id)) return { ok: false, reason: 'settings-malformed', subject: `${id}:duplicate` }
    const label = typeof setting?.label === 'string' ? setting.label.trim() : ''
    if (label === '') return { ok: false, reason: 'settings-malformed', subject: `${id}:label` }
    seen.add(id)
  }
  return { ok: true }
}

/** **`C-20`'s ADMISSION RULES** (`D-406`): every declared sheet names itself in the module's own namespace, is not declared
 *  twice, and its text is non-empty, bounded, and carries no `@import` and no `url(` — the two positions a sheet could fetch
 *  from. **A SHEET IS PRESENTATION, NOT AN EGRESS DOOR** (`C-17`'s rule): the refusals name the declaration and the fault,
 *  and the scan is the door's own (`styleRefusal`), never a second list here. */
export function admitStyles(module: LoadedModule): Admission {
  const seen = new Set<string>()
  for (const style of module.manifest.capabilities?.styles ?? []) {
    const id = typeof style?.id === 'string' ? style.id : ''
    if (id === '') return { ok: false, reason: 'style-malformed', subject: '(no id)' }
    if (!STYLE_ID.test(id)) return { ok: false, reason: 'style-malformed', subject: id }
    if (seen.has(id)) return { ok: false, reason: 'style-malformed', subject: `${id}:duplicate` }
    seen.add(id)
    const text: unknown = style.text
    const fault = typeof text === 'string' ? styleRefusal(text) : 'text'
    if (fault !== null) return { ok: false, reason: 'style-malformed', subject: `${id}:${fault}` }
  }
  return { ok: true }
}

/** **`C-19`'s FOUR ADMISSION RULES** (`D-405`): every declared family states a root in the module's own namespace, does
 *  not name a foundation family, is not declared twice, and its initial record — when stated — is a RECORD. **ONE AUTHOR PER
 *  ADDRESS** (`C-5`): the cross-module half of that rule is the install gate's (`index.ts`), because admission sees one
 *  manifest and a collision is a fact about a SET. Each answer is a VALUE naming its subject. */
export function admitFamilies(module: LoadedModule): Admission {
  const seen = new Set<string>()
  for (const family of module.manifest.capabilities?.families ?? []) {
    const root = typeof family?.root === 'string' ? family.root : ''
    if (root === '') return { ok: false, reason: 'family-malformed', subject: '(no root)' }
    if (!/^[a-z][a-z0-9-]*$/.test(root)) return { ok: false, reason: 'family-malformed', subject: root }
    if (FOUNDATION_FAMILY_ROOTS.includes(root)) return { ok: false, reason: 'family-malformed', subject: `${root}:foundation` }
    if (seen.has(root)) return { ok: false, reason: 'family-malformed', subject: `${root}:duplicate` }
    seen.add(root)
    const record: unknown = family.record
    if (record !== undefined && (typeof record !== 'object' || record === null || Array.isArray(record))) {
      return { ok: false, reason: 'family-malformed', subject: `${root}:record` }
    }
    // **`durable` IS A BOOLEAN OR ABSENT, AND NEVER A TRUTHY SPELLING** (`D-423`): a string `'true'` would read as a request the
    // host cannot honour, so it is refused by name at the declaration.
    if (family.durable !== undefined && typeof family.durable !== 'boolean') {
      return { ok: false, reason: 'family-malformed', subject: `${root}:durable` }
    }
    // **THE AUTHORITY IS THE TWO-ARM CLOSED SET** (`D-469`): `module` (the default) or `module+agent`; a third spelling
    // would be a policy the host cannot honour, so it is refused at the declaration and never guessed at a write.
    if (family.authority !== undefined && family.authority !== 'module' && family.authority !== 'module+agent') {
      return { ok: false, reason: 'family-malformed', subject: `${root}:authority` }
    }
  }
  return { ok: true }
}

/** **`C-18`'s ONE ADMISSION RULE** (`D-403`): every declared storage root names itself in the module's own namespace, and
 *  **A DUPLICATE NAME IS ONE REFUSAL AND NOT TWO** (`D-129` applied here): the second sighting is the refusal's subject, so
 *  a manifest cannot carry the same root twice and write one directory under two review rows. The host places the
 *  directory; no path, endpoint or quota is the declaration's to state. */
export function admitStorage(module: LoadedModule): Admission {
  const seen = new Set<string>()
  for (const storage of module.manifest.capabilities?.storage ?? []) {
    const name = typeof storage?.name === 'string' ? storage.name : ''
    if (name === '') return { ok: false, reason: 'storage-malformed', subject: '(no name)' }
    if (!/^[a-z][a-z0-9-]*$/.test(name) || seen.has(name)) return { ok: false, reason: 'storage-malformed', subject: name }
    seen.add(name)
  }
  return { ok: true }
}

/** **THE PAGE-CALLABLE TOOLS ARE A SUBSET OF THE DECLARED ONES** (Stage 0, `D-367`): a request that names a tool the
 *  module does not declare is `request-undeclared`; a duplicate name is ONE refusal, not two (`D-129`). The route the
 *  call will take is the tool's own published name, so a request mints no second identity. */
export function admitRequests(module: LoadedModule): Admission {
  const capabilities = module.manifest.capabilities ?? {}
  const declared = new Set(declaredTools(capabilities))
  const seen = new Set<string>()
  for (const request of capabilities.requests ?? []) {
    const tool = bareToolName(typeof request?.tool === 'string' ? request.tool : '')
    if (tool === '') return { ok: false, reason: 'request-malformed', subject: '(no tool)' }
    if (seen.has(tool)) return { ok: false, reason: 'request-malformed', subject: tool }
    if (!declared.has(tool)) return { ok: false, reason: 'request-undeclared', subject: tool }
    seen.add(tool)
  }
  return { ok: true }
}

/** **THE CONSTRAINT ROWS, ADMITTED BY IDENTITY** (Stage 0, `D-366`): each id is unique; each reference is a fully spelled
 *  handle (`module:<owner>#<key>`) or call name (`module:<owner>.<tool>`); an OWN reference must name a declaration this
 *  manifest carries, and a FOREIGN one must name a module the declarer `requires` — **the foreign handle's existence is
 *  not judged here**, because that module may not be installed yet, so the edge is inert until both stand. The global
 *  cycle is the executor's check, where every admitted module's rows are together (`findConstraintCycle`). */
/** **THE DECLARED STORE ADDRESSES MUST BE ADDRESSES** (`D-468`): a non-empty array of string/number segments. The
 *  declaration is the module's OWN authority to write and constrain there; a malformed entry is refused by name so a
 *  module never half-declares a namespace. */
export function admitAddresses(module: LoadedModule): Admission {
  const addresses = module.manifest.capabilities?.addresses ?? []
  if (!Array.isArray(addresses)) return { ok: false, reason: 'addresses-malformed', subject: '(not a list)' }
  for (const address of addresses) {
    if (!Array.isArray(address) || address.length === 0) {
      return { ok: false, reason: 'addresses-malformed', subject: JSON.stringify(address ?? null) }
    }
    for (const segment of address) {
      const lawful = (typeof segment === 'string' && segment !== '') || (typeof segment === 'number' && Number.isFinite(segment))
      if (!lawful) return { ok: false, reason: 'addresses-malformed', subject: JSON.stringify(address) }
    }
  }
  return { ok: true }
}

export function admitConstraints(module: LoadedModule): Admission {
  const capabilities = module.manifest.capabilities ?? {}
  const name = module.manifest.name
  const required = new Set((module.manifest.requires?.modules ?? []).map((dependency) => dependency.name))
  const own = new Set<string>([
    ...[...declaredListeners(capabilities)].map((declaration) => listenerHandle(name, declaration)),
    ...declaredTools(capabilities).map((tool) => toolEvent(name, tool)),
  ])
  const seen = new Set<string>()
  for (const row of capabilities.constraints ?? []) {
    const id = typeof row?.id === 'string' ? row.id : ''
    if (id === '') return { ok: false, reason: 'constraint-malformed', subject: '(no id)' }
    if (seen.has(id)) return { ok: false, reason: 'constraint-duplicate', subject: id }
    seen.add(id)
    const references = [row.target, row.after, row.transform].filter((ref): ref is string => typeof ref === 'string' && ref !== '')
    for (const ref of references) {
      const owner = handleOwner(ref)
      if (owner === null) return { ok: false, reason: 'constraint-malformed', subject: `${id}:${ref}` }
      if (owner === name) {
        if (!own.has(ref)) return { ok: false, reason: 'constraint-unknown', subject: `${id}:${ref}` }
      } else if (!required.has(owner)) {
        return { ok: false, reason: 'constraint-unrequired', subject: `${id}:${ref}` }
      }
    }
  }

  // **TWO TRANSFORMERS ON ONE TARGET NEED AN ORDER** (`D-366`'s `constraint-ambiguous`, closed at `D-376`): if neither
  // transformer reaches the other through this manifest's `after` edges, the target has two data steps with no lawful
  // order — refused by name, not silently ordered by the declaration.
  const transformsFor = new Map<string, { readonly id: string; readonly transform: string }[]>()
  for (const row of capabilities.constraints ?? []) {
    if (row.transform === undefined) continue
    const held = transformsFor.get(row.target)
    if (held === undefined) transformsFor.set(row.target, [{ id: row.id, transform: row.transform }])
    else held.push({ id: row.id, transform: row.transform })
  }
  const afterEdges = new Map<string, Set<string>>()
  for (const row of capabilities.constraints ?? []) {
    if (row.after === undefined) continue
    const held = afterEdges.get(row.after)
    if (held === undefined) afterEdges.set(row.after, new Set([row.target]))
    else held.add(row.target)
  }
  const ordered = (from: string, to: string): boolean => {
    const seen = new Set<string>([from])
    const queue = [from]
    while (queue.length > 0) {
      const at = queue.shift() as string
      if (at === to) return true
      for (const next of afterEdges.get(at) ?? []) {
        if (seen.has(next)) continue
        seen.add(next)
        queue.push(next)
      }
    }
    return false
  }
  for (const [target, rows] of transformsFor) {
    for (let i = 0; i < rows.length; i += 1) {
      for (let j = i + 1; j < rows.length; j += 1) {
        const left = rows[i] as { readonly id: string; readonly transform: string }
        const right = rows[j] as { readonly id: string; readonly transform: string }
        if (left.transform === right.transform || (!ordered(left.transform, right.transform) && !ordered(right.transform, left.transform))) {
          return { ok: false, reason: 'constraint-ambiguous', subject: `${target}:${left.id}:${right.id}` }
        }
      }
    }
  }
  return { ok: true }
}

/** `C-12` in BOTH directions, on BARE names, with the refused thing as the SUBJECT. */
export function compare(capabilities: ModuleCapabilities, registered: Registrations, module: string): Refusal | null {
  const declared = declaredTools(capabilities ?? {})
  const declaredSet = new Set(declared)
  const registeredSet = new Set([...registered.tools].map(bareToolName))

  for (const tool of declared) {
    if (!registeredSet.has(tool)) return refusal('declaration-overstated', tool)
  }
  for (const tool of registeredSet) {
    if (!declaredSet.has(tool)) return refusal('declaration-undeclared', tool)
  }

  const declaredMains = new Set(
    declaredListeners(capabilities ?? {})
      .filter((declaration) => typeof declaration.main === 'string' && declaration.main !== '')
      .map((declaration) => listenerHandle(module, declaration)),
  )
  for (const key of declaredMains) {
    if (!registered.mains.get(key)) return refusal('declaration-overstated', key)
  }
  for (const [key, main] of registered.mains) {
    // A NULL IS THE PASSTHROUGH ARM AND NEVER AN UNDECLARED MAIN (`D-320`, `AN-23`): every declaration registers a key,
    // and the one that declares no `main` half registers `null` — lawful by `activation.ts`'s own docblock. Reading the
    // MAP's keys alone counted that null as a registration the manifest never made, which only stayed invisible while the
    // map was keyed by ADDRESS (the passthrough's address was also four declared mains' address).
    if (main === null) continue
    if (!declaredMains.has(key)) return refusal('declaration-undeclared', key)
  }
  return null
}

function refusal(reason: RefusalName, subject: string): Refusal {
  return { status: 'refused', reason, subject, message: `${reason}: ${subject}` }
}
