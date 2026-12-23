// src/shared/auth.ts — **THE AUTH GRAMMAR AND ITS PURE READERS** (`D-567`, `D-569`, `D-571`). DATA ONLY: no
// store, no main-process import, no `node:` builtin, and no behaviour that paints. The manifest declares roles,
// providers and gates; this file answers whether a session satisfies a gate and what a manifest looks like once the
// gates a session cannot pass are removed. The admission that judges a manifest is `src/main/auth/admission.ts`.
//
// **THE PUBLIC ARM IS `guest`** (`D-568`): every session carries it, so a gate naming `guest` is a public gate and a
// gate naming `user`/`admin` is not. A module role is namespaced `module:<module>.<role>`; the tool namespace's rule.
import type { ModuleCapabilities } from './types.js'
import type { TileDeclaration } from './tiles.js'

/** The three built-ins. `guest` is the public arm, `user` is an authenticated session, `admin` is the seeded identity. */
export const BUILTIN_ROLES = ['guest', 'user', 'admin'] as const
export type BuiltinRole = (typeof BUILTIN_ROLES)[number]
/** **THE PUBLIC MARKER**: carried by every session, authenticated or not (`D-568`). */
export const PUBLIC_ROLE: BuiltinRole = 'guest'

/** A role reference: a built-in, or `module:<module>.<role>`. */
export type RoleId = string
/** A gate is an ANY-OF list; an absent or empty gate is public (admission refuses an empty one by name). */
export type RoleGate = readonly RoleId[]

/** **ONE ROLE A MODULE DECLARES** (`D-567`): the id is the module's own namespace; the label is the module's text. */
export interface ModuleRoleDeclaration {
  readonly id: string
  readonly label?: string
}

export type AuthProviderMode = 'oidc' | 'oauth2' | 'local'
/** The two purely-local arms (`D-568`): the OS account, or an app-local password account. */
export type LocalProviderKind = 'os' | 'password'

/** **ONE PROVIDER A MODULE NAMES** (`D-567`): the module never carries a secret; the operator supplies one. */
export interface AuthProviderDeclaration {
  readonly id: string
  readonly label?: string
  readonly mode: AuthProviderMode
  /** The issuer/authority base; required for `oidc`/`oauth2` and an `https:` URL (loopback `http:` is the test arm). */
  readonly issuer?: string
  readonly clientId?: string
  readonly scopes?: readonly string[]
  readonly userinfoEndpoint?: string
  readonly subjectClaim?: string
  /** A fixed loopback port when the provider's registration requires one; absent asks the OS for an ephemeral port. */
  readonly redirectPort?: number
  /** `local` only: which arm the provider is (`D-568`). */
  readonly localKind?: LocalProviderKind
  /** **THE MODULE ROLES A SUCCESSFUL FLOW GRANTS** (`D-576`): bare ids in the declaring module's own namespace, e.g.
   *  `GoogleAccount`; the channel composes `module:<module>.<id>`. Admission refuses an id the module did not declare. */
  readonly grants?: readonly string[]
}

/** **THE GATEABLE SURFACES** (`D-567`): the ids are the manifest's own declarations; `events` gates a module event name. */
export type AuthSurfaceKind =
  | 'tools'
  | 'publicTools'
  | 'panes'
  | 'zones'
  | 'groups'
  | 'settings'
  | 'keys'
  | 'templates'
  | 'placeholders'
  | 'tiles'
  | 'families'
  | 'addresses'
  | 'listeners'
  | 'storage'
  | 'services'
  | 'dialogues'
  | 'styles'
  | 'events'

/** The closed set, as a VALUE, so admission and the readers cannot spell it twice (`D-129`). */
export const AUTH_SURFACE_KINDS: readonly AuthSurfaceKind[] = [
  'tools',
  'publicTools',
  'panes',
  'zones',
  'groups',
  'settings',
  'keys',
  'templates',
  'placeholders',
  'tiles',
  'families',
  'addresses',
  'listeners',
  'storage',
  'services',
  'dialogues',
  'styles',
  'events',
]

/** **THE ONE OPTIONAL BLOCK** (`D-567`): the module's roles, providers, default gate, per-surface override and setup ask. */
export interface ModuleAuthDeclaration {
  readonly roles?: readonly ModuleRoleDeclaration[]
  readonly providers?: readonly AuthProviderDeclaration[]
  /** The module-wide gate; a per-surface gate overrides it. Absent is public. */
  readonly default?: RoleGate
  /** **`required` WITHHOLDS THE MODULE UNTIL FIRST-RUN SETUP** (`D-568`); absent is `optional`. */
  readonly setup?: 'optional' | 'required'
  readonly gates?: Partial<Record<AuthSurfaceKind, Readonly<Record<string, RoleGate>>>>
}

/** A role reference's module half, or `null` when the spelling is not `module:<module>.<role>`. */
export function parseModuleRole(role: string): { readonly module: string; readonly role: string } | null {
  const match = /^module:([^.:]+)\.([A-Za-z][A-Za-z0-9_-]*)$/u.exec(role)
  return match === null ? null : { module: match[1] as string, role: match[2] as string }
}

/** The one spelling of a module role. */
export function moduleRoleId(module: string, role: string): string {
  return `module:${module}.${role}`
}

/** The built-ins, as a predicate. */
export function isBuiltinRole(role: string): role is BuiltinRole {
  return (BUILTIN_ROLES as readonly string[]).includes(role)
}

/** **THE ADDRESS KEY** the `addresses`/`listeners` gates are keyed by: the segments joined with `/`. */
export function addressKey(address: readonly (string | number)[]): string {
  return address.map((segment) => String(segment)).join('/')
}

/** **ANY-OF**, with `guest` already in the set the caller hands. An absent/empty gate is public (`D-568`). */
export function roleGateAllows(gate: RoleGate | undefined, roles: Iterable<string>): boolean {
  if (gate === undefined || gate.length === 0) return true
  const held = roles instanceof Set ? roles : new Set(roles)
  for (const role of gate) if (held.has(role)) return true
  return false
}

/** The effective gate for one surface entry: its own gate, else the module default, else public. */
export function authGateFor(
  capabilities: { readonly auth?: ModuleAuthDeclaration },
  surface: AuthSurfaceKind,
  key: string,
): RoleGate | undefined {
  return capabilities.auth?.gates?.[surface]?.[key] ?? capabilities.auth?.default
}

/** Whether a session satisfies one surface entry. `guest` is added here, so a caller cannot forget the public arm. */
export function authAllows(
  capabilities: { readonly auth?: ModuleAuthDeclaration },
  surface: AuthSurfaceKind,
  key: string,
  roles: Iterable<string>,
): boolean {
  const held = new Set(roles)
  held.add(PUBLIC_ROLE)
  return roleGateAllows(authGateFor(capabilities, surface, key), held)
}

const bareTool = (name: string): string => (name.startsWith('module:') ? name.slice(name.indexOf('.') + 1) : name)

/**
 * **THE EFFECTIVE VIEW** (`D-567`): the same manifest with every entry a session cannot pass removed. The default gate
 * applies where no per-surface gate names the entry; a specific gate wins. Nothing here mutates its input, and a
 * capability with no `auth` block is returned unchanged. Tile subtrees are filtered by tile id; a container whose
 * children all disappear is kept (the layout's slot remains), while a gated pane tile itself is removed.
 */
export function effectiveCapabilities(capabilities: ModuleCapabilities, roles: Iterable<string>): ModuleCapabilities {
  const held = new Set(roles)
  held.add(PUBLIC_ROLE)
  const allows = (surface: AuthSurfaceKind, key: string): boolean =>
    roleGateAllows(authGateFor(capabilities, surface, key), held)

  const filterTiles = (tiles: readonly TileDeclaration[] | undefined): readonly TileDeclaration[] | undefined =>
    tiles === undefined
      ? undefined
      : tiles
          .filter((tile) => allows('tiles', tile.id))
          .map((tile) => (tile.children === undefined ? tile : { ...tile, children: filterTiles(tile.children) ?? [] }))

  return {
    ...capabilities,
    ...(capabilities.tools === undefined
      ? {}
      : { tools: capabilities.tools.filter((name) => allows('tools', bareTool(name))) }),
    ...(capabilities.publicTools === undefined
      ? {}
      : { publicTools: capabilities.publicTools.filter((row) => allows('publicTools', row.name ?? row.tool)) }),
    ...(capabilities.panes === undefined
      ? {}
      : { panes: capabilities.panes.filter((pane) => allows('panes', pane.paneId)) }),
    ...(capabilities.zones === undefined
      ? {}
      : { zones: capabilities.zones.filter((zone) => allows('zones', zone.zoneId)) }),
    ...(capabilities.groups === undefined
      ? {}
      : { groups: capabilities.groups.filter((group) => allows('groups', group.id)) }),
    ...(capabilities.settings === undefined
      ? {}
      : { settings: capabilities.settings.filter((setting) => allows('settings', setting.id)) }),
    ...(capabilities.keys === undefined
      ? {}
      : { keys: capabilities.keys.filter((key) => allows('keys', key.key)) }),
    ...(capabilities.templates === undefined
      ? {}
      : { templates: capabilities.templates.filter((template) => allows('templates', template.key)) }),
    ...(capabilities.placeholders === undefined
      ? {}
      : { placeholders: capabilities.placeholders.filter((id) => allows('placeholders', id)) }),
    ...(capabilities.tiles === undefined ? {} : { tiles: filterTiles(capabilities.tiles) }),
    ...(capabilities.families === undefined
      ? {}
      : { families: capabilities.families.filter((family) => allows('families', family.root)) }),
    ...(capabilities.addresses === undefined
      ? {}
      : { addresses: capabilities.addresses.filter((address) => allows('addresses', addressKey(address))) }),
    ...(capabilities.listeners === undefined
      ? {}
      : { listeners: capabilities.listeners.filter((listener) => allows('listeners', addressKey(listener.address))) }),
    ...(capabilities.storage === undefined
      ? {}
      : { storage: capabilities.storage.filter((root) => allows('storage', root.name)) }),
    ...(capabilities.services === undefined
      ? {}
      : { services: capabilities.services.filter((service) => allows('services', service.name)) }),
    ...(capabilities.dialogues === undefined
      ? {}
      : { dialogues: capabilities.dialogues.filter((dialogue) => allows('dialogues', dialogue.name)) }),
    ...(capabilities.styles === undefined
      ? {}
      : { styles: capabilities.styles.filter((style) => allows('styles', style.id)) }),
  }
}

/** **ONE SESSION'S IDENTITY** (`D-569`): main-resolved, never a renderer claim. A2's providers are local/os; A3 adds oidc. */
export interface AuthIdentity {
  readonly provider: 'local' | 'os' | 'oidc'
  readonly subject: string
  readonly displayName?: string
}

/** **THE SNAPSHOT THE RENDERER MAY HOLD** (`D-569`): identity (or absent), the effective role set and the revision a
 *  cached decision is stamped with. **NO TOKEN, NO PASSWORD HASH, NO SECRET** ever rides this shape. */
export interface AuthSessionView {
  readonly authenticated: boolean
  readonly identity?: AuthIdentity
  readonly roles: readonly RoleId[]
  readonly revision: number
  /** **THE LIVE SESSION ID** (FR-FOUNDATION-01, D-26): minted at a successful sign-in (and at boot in open mode), cleared at
   *  sign-out, and signed into a capability token when a window-origin call reaches a capability-mode service. It is NOT a
   *  credential and NOT the principal id. */
  readonly sessionId?: string
}

/** One provider row the sign-in surface may paint; the secret is the operator's and never appears here. */
export interface AuthProviderSummary {
  readonly id: string
  readonly label?: string
  readonly mode: AuthProviderMode
  readonly localKind?: LocalProviderKind
}

/** **THE AUTH SERVICE'S STATUS** (`D-572`/A2): the mode, whether a module asked for first-run setup, the session and the
 *  providers. `setupRequired` is the per-module ask (`D-568`), never a global guest-until-setup. */
export interface AuthStatus {
  readonly mode: 'open' | 'enforced'
  readonly setupRequired: boolean
  readonly session: AuthSessionView
  readonly providers: readonly AuthProviderSummary[]
}

/** The local sign-in's closed refusal set; the service answers these as values, never as throws (`D-105`). */
export type AuthRefusalReason =
  | 'auth-invalid-credentials'
  | 'auth-user-exists'
  | 'auth-password-refused'
  | 'auth-os-refused'
  | 'auth-not-configured'
  | 'auth-setup-required'
  | 'auth-provider-unknown'
  | 'auth-provider-failed'
  | 'auth-provider-timeout'
  | 'auth-provider-refused'
  | 'auth-scope-refused'
  | 'auth-forbidden'

export interface AuthRefusal {
  readonly status: 'refused'
  readonly reason: AuthRefusalReason
  readonly subject: string
  readonly message: string
}

/** One provider's sealed-secret state; the secret itself never crosses. */
export interface AuthProviderSecretState {
  readonly id: string
  readonly label?: string
  readonly sealed: boolean
}

/** One per-user agent token, as the admin surface lists it (no token value). `groups` is the token's tool-group scope:
 *  absent means the app's enabled set (0.2.0's behaviour), `[]` means no group at all. `origin:'env'` marks a credential
 *  re-seeded from `PROVIDENT_AGENT_TOKEN` on each boot; an issued token outlives restarts by its hash. */
export interface AuthAgentTokenView {
  readonly id: string
  readonly label?: string
  readonly roles: readonly RoleId[]
  readonly groups?: readonly string[]
  readonly subject?: string
  readonly createdAt: string
  readonly expiresAt?: string
  readonly origin?: 'issued' | 'env'
}

/** The issue request's optional scope (`P1`): a tool-group subset and a bounded lifetime. Both are the operator's ask and
 *  are validated by the service; an absent scope is the historical all-groups, no-expiry credential. */
export interface AuthAgentScope {
  readonly groups?: readonly string[]
  /** A positive whole number of days; the service refuses anything else (`auth-scope-refused`). */
  readonly expiresInDays?: number
}

/** The issue answer is the only time the token value crosses, and only to the admin. */
export type AuthAgentTokenIssued = AuthAgentTokenView & { readonly token: string }

export type AgentTokenAnswer = { readonly status: 'answered'; readonly issued: AuthAgentTokenIssued } | AuthRefusal

/** **A RECOGNIZED AGENT CREDENTIAL'S AUTHORITY** (FR-24 `P1`): the roles it captured and the tool-group scope it was
 *  issued with. `groups` absent is the app's enabled set; an array is a subset (an empty array admits no group). */
export interface AgentAuthority {
  readonly roles: readonly RoleId[]
  readonly groups?: readonly string[]
  /** The agent token's own record id — the opaque foundation-stable principal a capability token signs as `sub`. */
  readonly id?: string
}

/** One auth act's answer: the post-act status or a named refusal. */
export type AuthAnswer = { readonly status: 'answered'; readonly auth: AuthStatus } | AuthRefusal
