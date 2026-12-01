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
import type { ListenerDeclaration, Refusal, RefusalName } from '../../shared/module-contract.js'
import type { ModuleCapabilities } from '../../shared/types.js'
import { SERVICE_METHODS } from '../../shared/types.js'
import { listenerHandle } from './handles.js'
import type { LoadedModule } from './loader.js'

export type Admission = { readonly ok: true } | { readonly ok: false; readonly reason: RefusalName; readonly subject: string }

/** What the entry did at activation, for `compare`. */
export interface Registrations {
  /** The FULL `module:<name>.<tool>` names; `compare` strips the prefix to judge BARE names. */
  readonly tools: ReadonlySet<string>
  /** THE DECLARATION'S HANDLE (`listenerHandle`, client-keyed when it names one) -> its compiled main half, or null
   *  where it declared none — never the ADDRESS, which two declarations can share (`AN-23`). */
  readonly mains: ReadonlyMap<string, ((address: readonly string[]) => unknown) | null>
  readonly handlers: ReadonlyMap<string, (args: unknown) => unknown>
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

/** `host-api-token`: the delivered source names a token that would leave the passthrough. */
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
    let endpoint: URL
    try {
      endpoint = new URL(String(service.endpoint))
    } catch {
      return { ok: false, reason: 'service-malformed', subject: `${name}:endpoint` }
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
