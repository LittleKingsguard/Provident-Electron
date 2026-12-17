// src/main/auth/admission.ts — **THE AUTH BLOCK'S ADMISSION** (`D-567`, `D-569`, `D-571`). One manifest is judged
// here: the built-in/own/dependency role namespace, the provider declarations, the default and per-surface gates, and
// the setup ask. Each answer is a VALUE naming its subject (`D-105`); nothing here throws, touches the store or paints.
//
// **THE DEPENDENCY CLOSURE IS THE MANIFEST SET'S, NOT A GUESS** (`D-567`): a gate may name a role declared by a module
// in the `requires` closure. A foreign role whose owner is not installed yet is ADMITTED provisionally — the edge is
// inert until both stand, exactly as `constraint-unrequired`'s foreign handle is (`D-366`).
import type { ModuleManifest, RefusalName } from '../../shared/module-contract.js'
import {
  AUTH_SURFACE_KINDS,
  addressKey,
  isBuiltinRole,
  parseModuleRole,
  type AuthSurfaceKind,
} from '../../shared/auth.js'
import type { TileDeclaration } from '../../shared/tiles.js'
import type { Admission } from '../modules/admission.js'
import type { LoadedModule } from '../modules/loader.js'

/** The set the closure reads: the admitted modules plus this delivery's manifests. Absent means only direct `requires`. */
export interface AuthAdmissionContext {
  readonly manifests?: ReadonlyMap<string, ModuleManifest>
}

const ROLE_NAME = /^[A-Za-z][A-Za-z0-9_-]*$/u
const PROVIDER_ID = /^[a-z][a-z0-9-]*$/u
const EVENT_NAME = /^[A-Za-z][A-Za-z0-9_.-]*$/u
const LOOPBACK_HOSTS: ReadonlySet<string> = new Set(['127.0.0.1', '::1', '[::1]', 'localhost'])

const failed = (reason: RefusalName, subject: string): Admission => ({ ok: false, reason, subject })
const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

interface RoleScope {
  readonly self: string
  readonly own: ReadonlySet<string>
  readonly closure: ReadonlySet<string>
  readonly manifests: ReadonlyMap<string, ModuleManifest>
}

/** The direct `requires` closure, extended through every manifest the caller can see; an absent dependency's own requires are unknowable. */
function roleClosure(module: LoadedModule, manifests: ReadonlyMap<string, ModuleManifest>): Set<string> {
  const closure = new Set<string>()
  const queue = (module.manifest.requires?.modules ?? []).map((dependency) => dependency.name)
  while (queue.length > 0) {
    const name = queue.shift() as string
    if (name === '' || name === module.manifest.name || closure.has(name)) continue
    closure.add(name)
    const manifest = manifests.get(name)
    for (const dependency of manifest?.requires?.modules ?? []) queue.push(dependency.name)
  }
  return closure
}

/** One role reference's answer: a built-in; an own declared role; a dependency's declared role; or a named refusal. */
function roleRefusal(role: unknown, scope: RoleScope): { readonly reason: RefusalName; readonly subject: string } | null {
  if (typeof role !== 'string' || role === '') {
    return { reason: 'auth-role-malformed', subject: role === '' ? '(empty)' : '(not a string)' }
  }
  if (isBuiltinRole(role)) return null
  const parsed = parseModuleRole(role)
  if (parsed === null) return { reason: 'auth-role-unknown', subject: role }
  if (parsed.module === scope.self) {
    return scope.own.has(parsed.role) ? null : { reason: 'auth-role-unknown', subject: role }
  }
  if (!scope.closure.has(parsed.module)) return { reason: 'auth-role-unrequired', subject: role }
  const owner = scope.manifests.get(parsed.module)
  // **AN ABSENT OWNER IS PROVISIONAL, NOT UNKNOWN** (`D-366`'s foreign-handle rule): the role may be declared when it lands.
  if (owner === undefined) return null
  const declared = owner.capabilities?.auth?.roles ?? []
  return declared.some((entry) => entry.id === parsed.role) ? null : { reason: 'auth-role-unknown', subject: role }
}

/** One gate (an ANY-OF list) judged against the role scope; an empty or non-list gate is malformed, never public. */
function gateRefusal(value: unknown, subject: string, scope: RoleScope): Admission | null {
  if (!Array.isArray(value) || value.length === 0) return failed('auth-gate-malformed', subject)
  for (const role of value) {
    const answer = roleRefusal(role, scope)
    if (answer !== null) return failed(answer.reason, `${subject}:${answer.subject}`)
  }
  return null
}

const bareTool = (name: string): string => (name.startsWith('module:') ? name.slice(name.indexOf('.') + 1) : name)

function tileIds(tiles: readonly TileDeclaration[], out: Set<string>): void {
  for (const tile of tiles) {
    out.add(tile.id)
    if (tile.children !== undefined) tileIds(tile.children, out)
  }
}

/** The ids each surface's gate may name, read off THIS manifest. `events` has no declaration list; it is judged by shape. */
function surfaceKeys(module: LoadedModule): ReadonlyMap<AuthSurfaceKind, ReadonlySet<string>> {
  const capabilities = module.manifest.capabilities ?? {}
  const keys = new Map<AuthSurfaceKind, ReadonlySet<string>>()
  const put = (surface: AuthSurfaceKind, values: Iterable<string>): void => {
    keys.set(surface, new Set(values))
  }
  put('tools', (capabilities.tools ?? []).map(bareTool))
  put('publicTools', (capabilities.publicTools ?? []).map((row) => (typeof row.name === 'string' ? row.name : row.tool)))
  put('panes', (capabilities.panes ?? []).map((pane) => pane.paneId))
  put('zones', (capabilities.zones ?? []).map((zone) => zone.zoneId))
  put('groups', (capabilities.groups ?? []).map((group) => group.id))
  put('settings', (capabilities.settings ?? []).map((setting) => setting.id))
  put('keys', (capabilities.keys ?? []).map((key) => key.key))
  put('templates', (capabilities.templates ?? []).map((template) => template.key))
  put('placeholders', capabilities.placeholders ?? [])
  const tiles = new Set<string>()
  tileIds(capabilities.tiles ?? [], tiles)
  put('tiles', tiles)
  put('families', (capabilities.families ?? []).map((family) => family.root))
  put('addresses', (capabilities.addresses ?? []).map((address) => addressKey(address)))
  put('listeners', (capabilities.listeners ?? []).map((listener) => addressKey(listener.address)))
  put('storage', (capabilities.storage ?? []).map((root) => root.name))
  put('services', (capabilities.services ?? []).map((service) => service.name))
  put('dialogues', (capabilities.dialogues ?? []).map((dialogue) => dialogue.name))
  put('styles', (capabilities.styles ?? []).map((style) => style.id))
  return keys
}

/** A URL the provider declaration may state: `https:`, or `http:` on the loopback (the fake-provider and local-dev arm). */
function urlRefusal(value: unknown, subject: string): Admission | null {
  if (typeof value !== 'string' || value.trim() === '') return failed('auth-provider-malformed', subject)
  let url: URL
  try {
    url = new URL(value)
  } catch {
    return failed('auth-provider-malformed', subject)
  }
  if (url.protocol === 'https:') return null
  if (url.protocol === 'http:' && LOOPBACK_HOSTS.has(url.hostname)) return null
  return failed('auth-provider-malformed', subject)
}

function providerRefusal(value: unknown, index: number, seen: Set<string>, own: ReadonlySet<string>): Admission | null {
  if (!isRecord(value)) return failed('auth-provider-malformed', `providers[${index}]`)
  const id = typeof value.id === 'string' ? value.id : ''
  if (id === '') return failed('auth-provider-malformed', `providers[${index}].id`)
  if (!PROVIDER_ID.test(id)) return failed('auth-provider-malformed', id)
  if (seen.has(id)) return failed('auth-provider-duplicate', id)
  seen.add(id)
  // **A MODULE NAMES A PROVIDER AND NEVER A SECRET** (`D-567`): the operator supplies the secret at the admin surface.
  if (value.clientSecret !== undefined || value.secret !== undefined) return failed('auth-provider-malformed', `${id}:secret`)
  if (value.label !== undefined) {
    if (typeof value.label !== 'string' || value.label.trim() === '' || value.label.length > 80 || /[\u0000-\u001f]/u.test(value.label)) {
      return failed('auth-provider-malformed', `${id}:label`)
    }
  }
  const mode = value.mode
  if (mode !== 'oidc' && mode !== 'oauth2' && mode !== 'local') return failed('auth-provider-malformed', `${id}:mode`)
  if (mode !== 'local') {
    const issuer = urlRefusal(value.issuer, `${id}:issuer`)
    if (issuer !== null) return issuer
    if (typeof value.clientId !== 'string' || value.clientId.trim() === '' || value.clientId.length > 512) {
      return failed('auth-provider-malformed', `${id}:clientId`)
    }
    if (value.scopes !== undefined) {
      if (!Array.isArray(value.scopes) || value.scopes.some((scope) => typeof scope !== 'string' || scope.trim() === '' || scope.length > 128)) {
        return failed('auth-provider-malformed', `${id}:scopes`)
      }
    }
  } else {
    if (value.localKind !== undefined && value.localKind !== 'os' && value.localKind !== 'password') {
      return failed('auth-provider-malformed', `${id}:localKind`)
    }
    if (value.issuer !== undefined || value.clientId !== undefined) return failed('auth-provider-malformed', `${id}:local`)
  }
  if (value.userinfoEndpoint !== undefined) {
    const endpoint = urlRefusal(value.userinfoEndpoint, `${id}:userinfoEndpoint`)
    if (endpoint !== null) return endpoint
  }
  if (mode === 'oauth2' && value.userinfoEndpoint === undefined) {
    return failed('auth-provider-malformed', `${id}:userinfoEndpoint`)
  }
  if (value.subjectClaim !== undefined) {
    if (typeof value.subjectClaim !== 'string' || value.subjectClaim.trim() === '' || value.subjectClaim.length > 128 || /[\u0000-\u001f]/u.test(value.subjectClaim)) {
      return failed('auth-provider-malformed', `${id}:subjectClaim`)
    }
  }
  if (value.redirectPort !== undefined) {
    if (typeof value.redirectPort !== 'number' || !Number.isInteger(value.redirectPort) || value.redirectPort < 1 || value.redirectPort > 65_535) {
      return failed('auth-provider-malformed', `${id}:redirectPort`)
    }
  }
  // **A GRANT IS A BARE ID IN THE DECLARING MODULE'S OWN ROLE NAMESPACE** (`D-576`): a provider cannot hand out a default
  // role or a role its module never declared.
  if (value.grants !== undefined) {
    if (!Array.isArray(value.grants) || value.grants.some((grant) => typeof grant !== 'string' || grant === '')) {
      return failed('auth-provider-malformed', `${id}:grants`)
    }
    for (const grant of value.grants as string[]) {
      if (!own.has(grant)) return failed('auth-role-unknown', `${id}:${grant}`)
    }
  }
  return null
}

/** **THE AUTH BLOCK'S ONE JUDGE** (`D-567`): a malformed block is a VALUE; a role the module cannot reach is named; a
 *  gate key that names no declaration is `auth-gate-unknown`; a provider that would smuggle a secret is refused. */
export function admitAuth(module: LoadedModule, context: AuthAdmissionContext = {}): Admission {
  const auth = module.manifest.capabilities?.auth
  if (auth === undefined) return { ok: true }
  if (!isRecord(auth)) return failed('auth-malformed', 'auth')

  const held = auth as Record<string, unknown>
  const manifests = context.manifests ?? new Map<string, ModuleManifest>()
  const own = new Set<string>()

  if (held.roles !== undefined) {
    if (!Array.isArray(held.roles)) return failed('auth-malformed', 'roles')
    for (const [index, entry] of held.roles.entries()) {
      if (!isRecord(entry)) return failed('auth-malformed', `roles[${index}]`)
      const id = typeof entry.id === 'string' ? entry.id : ''
      if (id === '') return failed('auth-malformed', `roles[${index}].id`)
      if (isBuiltinRole(id) || id.startsWith('module:') || id.includes('.')) return failed('auth-role-reserved', id)
      if (!ROLE_NAME.test(id)) return failed('auth-role-malformed', id)
      if (own.has(id)) return failed('auth-role-duplicate', id)
      if (entry.label !== undefined) {
        if (typeof entry.label !== 'string' || entry.label.trim() === '' || entry.label.length > 80 || /[\u0000-\u001f]/u.test(entry.label)) {
          return failed('auth-malformed', `roles.${id}.label`)
        }
      }
      own.add(id)
    }
  }

  const scope: RoleScope = {
    self: module.manifest.name,
    own,
    closure: roleClosure(module, manifests),
    manifests,
  }

  if (held.providers !== undefined) {
    if (!Array.isArray(held.providers)) return failed('auth-malformed', 'providers')
    const seen = new Set<string>()
    for (const [index, provider] of held.providers.entries()) {
      const answer = providerRefusal(provider, index, seen, own)
      if (answer !== null) return answer
    }
  }

  if (held.default !== undefined) {
    const answer = gateRefusal(held.default, 'default', scope)
    if (answer !== null) return answer
  }

  if (held.gates !== undefined) {
    if (!isRecord(held.gates)) return failed('auth-gate-malformed', 'gates')
    const keys = surfaceKeys(module)
    for (const [surface, rows] of Object.entries(held.gates)) {
      if (!(AUTH_SURFACE_KINDS as readonly string[]).includes(surface)) return failed('auth-gate-unknown', surface)
      const kind = surface as AuthSurfaceKind
      if (!isRecord(rows)) return failed('auth-gate-malformed', `gates.${surface}`)
      const declared = keys.get(kind) ?? new Set<string>()
      for (const [key, gate] of Object.entries(rows)) {
        if (kind === 'events') {
          if (key === '' || key.startsWith('provident.') || key.startsWith('module:') || !EVENT_NAME.test(key)) {
            return failed('auth-gate-unknown', `${surface}:${key}`)
          }
        } else if (!declared.has(key)) {
          return failed('auth-gate-unknown', `${surface}:${key}`)
        }
        const answer = gateRefusal(gate, `gates.${surface}.${key}`, scope)
        if (answer !== null) return answer
      }
    }
  }

  if (held.setup !== undefined && held.setup !== 'optional' && held.setup !== 'required') {
    return failed('auth-setup-malformed', String(held.setup))
  }
  return { ok: true }
}
