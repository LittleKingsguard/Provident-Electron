// src/main/auth/view.ts — **THE SESSION'S MANIFEST VIEW** (`D-567`/A2): one projection the census bridge, the agent's
// `module.list` and the tests read. The stored manifest is untouched; a gated entry is removed and a module that asked for
// first-run setup is withheld while `setupRequired` stands.
import { effectiveCapabilities, type AuthStatus } from '../../shared/auth.js'
import type { ModuleCapabilities } from '../../shared/types.js'

export function visibleCapabilities(capabilities: ModuleCapabilities | undefined, status: AuthStatus): ModuleCapabilities | undefined {
  if (capabilities === undefined) return undefined
  if (status.setupRequired && capabilities.auth?.setup === 'required') {
    return capabilities.auth === undefined ? {} : { auth: capabilities.auth }
  }
  return effectiveCapabilities(capabilities, status.session.roles)
}
