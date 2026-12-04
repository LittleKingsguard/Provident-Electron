// src/shared/app-namespace.ts — **THE APP'S PUBLIC TOOL NAMESPACE** (`UR-03a`, `D-447`).
//
// The internal name is the module's (`module:<name>.<tool>`, `C-3`); the public name is the APP's
// (`<namespace>.<leaf>`). The namespace is boot/operator owned — one claim per process — and a module
// declares only a mapping from its OWN declared tool to a leaf. `provident.*` is never claimable, and
// the public alias is a second spelling of the SAME handler, never a second registration path.
import type { ModuleCapabilities, ModuleManifest } from './types.js'

/** The flag and env var the boot reads (`UR-03a`). */
export const APP_NAMESPACE_FLAG = '--app-namespace='
export const APP_NAMESPACE_ENV = 'PROVIDENT_APP_NAMESPACE'

/** A namespace is one lowercase segment; a leaf is the same shape. Neither carries a dot or a colon. */
export const APP_NAMESPACE_NAME = /^[a-z][a-z0-9_-]*$/

export type AppNamespaceAnswer =
  | { readonly ok: true; readonly namespace: string | null }
  | { readonly ok: false; readonly reason: 'app-namespace-malformed' | 'app-namespace-claimed'; readonly subject: string }

/** The boot's ONE value: the flag wins over the environment, and an absent/empty value is no namespace. */
export function appNamespaceFrom(argv: readonly string[], env: string | undefined): string | null {
  const flag = argv.find((entry) => entry.startsWith(APP_NAMESPACE_FLAG))
  const held = flag === undefined ? env : flag.slice(APP_NAMESPACE_FLAG.length)
  const value = typeof held === 'string' ? held.trim() : ''
  return value === '' ? null : value
}

/** **ONE CLAIM PER PROCESS**: the first namespace wins, a second different claim is refused by name and leaves
 *  the first untouched. The same value is idempotent, so a re-read of the boot config is not a second owner. */
export interface AppNamespaceClaim {
  claim(value: string | null): AppNamespaceAnswer
}

export function createAppNamespaceClaim(): AppNamespaceClaim {
  let owner: string | null = null
  return {
    claim(value: string | null): AppNamespaceAnswer {
      if (value === null || value === '') return { ok: true, namespace: owner }
      if (!APP_NAMESPACE_NAME.test(value) || value === 'provident') {
        return { ok: false, reason: 'app-namespace-malformed', subject: value }
      }
      if (owner !== null && owner !== value) return { ok: false, reason: 'app-namespace-claimed', subject: value }
      owner = value
      return { ok: true, namespace: owner }
    },
  }
}

/** The public spelling of one leaf under the app's namespace. */
export function publicToolName(namespace: string, leaf: string): string {
  return `${namespace}.${leaf}`
}

/** **THE DECLARED MAPPINGS, FULLY SPELLED**: `{tool: 'query', name: 'query'}` becomes
 *  `{tool: 'module:<name>.query', name: '<namespace>.query'}`. The host has already admitted the declaration;
 *  this is the projection both the executor and the transport read, never a second validator. */
export function publicToolsOf(
  manifest: Pick<ModuleManifest, 'name' | 'capabilities'>,
  namespace: string | null,
): readonly { readonly tool: string; readonly name: string }[] {
  if (namespace === null || namespace === '') return []
  const capabilities: ModuleCapabilities = manifest.capabilities ?? {}
  const rows = capabilities.publicTools ?? []
  const out: { readonly tool: string; readonly name: string }[] = []
  for (const row of rows) {
    if (row === null || typeof row !== 'object') continue
    const tool = typeof row.tool === 'string' ? row.tool : ''
    const leaf = typeof row.name === 'string' ? row.name : ''
    if (tool === '' || leaf === '') continue
    const bare = tool.startsWith('module:') ? tool.replace(/^module:[^.]*\./, '') : tool
    const short = leaf.startsWith(`${namespace}.`) ? leaf.slice(namespace.length + 1) : leaf
    if (bare === '' || short === '') continue
    out.push({ tool: `module:${manifest.name}.${bare}`, name: publicToolName(namespace, short) })
  }
  return out
}
