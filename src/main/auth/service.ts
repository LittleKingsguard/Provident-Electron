// src/main/auth/service.ts — **THE SESSION SERVICE** (`D-567`/A2): main-only authentication, main-owned role resolution and
// the one change signal the renderer and the channel re-drive from. The renderer never authenticates and never holds a
// token; it receives an `AuthStatus` snapshot (identity, roles, revision) and nothing else (`D-569`).
//
// MODES. `open` is the unconfigured app: the local owner holds every role, so 0.1.x behaviour is preserved (`D-568`). The
// first configured admin (or the first account) moves it to `enforced`; a guest is then `[guest]` until a local/OS login.
// A module that declares `auth.setup: 'required'` is withheld while the app is still open — the per-module setup ask.
import { randomBytes } from 'node:crypto'

import {
  BUILTIN_ROLES,
  moduleRoleId,
  type AgentAuthority,
  type AgentTokenAnswer,
  type AuthAgentScope,
  type AuthAgentTokenIssued,
  type AuthAgentTokenView,
  type AuthAnswer,
  type AuthIdentity,
  type AuthProviderSecretState,
  type AuthProviderSummary,
  type AuthRefusal,
  type AuthSessionView,
  type AuthStatus,
  type RoleId,
} from '../../shared/auth.js'
import type { ModuleCapabilities } from '../../shared/types.js'
import { TOOL_GROUP_IDS } from '../../shared/types.js'
import { readAppAuthConfig, type AppAuthConfig } from './config.js'
import {
  appendAuthAudit,
  envAgentTokenId,
  hashAgentToken,
  mintAgentToken,
  readAgentTokens,
  verifyAgentToken,
  writeAgentTokens,
  type AuthAuditRow,
  type StoredAgentToken,
} from './agents.js'
import { PASSWORD_PARAMS, hashPassword, readUsers, verifyPassword, writeUsers, type StoredUser } from './users.js'
import { createOidcClient, moduleProviderId, OidcRefusal, providerConfigOf, type OidcClient, type OidcProviderConfig } from './oidc.js'
import type { Vault, VaultArm } from './vault.js'

export interface AuthModuleRow {
  readonly name: string
  readonly capabilities?: ModuleCapabilities
}

export interface AuthServiceOptions {
  readonly appRoot: string
  readonly userDataDir: string
  readonly osUser: string
  readonly modules: () => readonly AuthModuleRow[]
  readonly log?: (line: string, detail?: unknown) => void
  readonly now?: () => Date
  /** The system-browser opener; absent is the node fixture's no-browser arm (the provider flow answers a refusal). */
  readonly openUrl?: (url: string) => void | Promise<void>
  /** The provider flow's bound; absent is five minutes, the human login's own budget. */
  readonly providerTimeoutMs?: number
  /** The confidential store; absent keeps refresh tokens in memory only (a node fixture). */
  readonly vault?: Vault
  /** **THE PROCESS ENVIRONMENT, INJECTED** (`FR-24 P2`): `PROVIDENT_AGENT_TOKEN` + `PROVIDENT_AGENT_ROLES` (and the optional
   *  `PROVIDENT_AGENT_LABEL`/`PROVIDENT_AGENT_GROUPS`) seed an unattended credential at boot. Tests pass their own table so
   *  a seed never depends on the host's variables. */
  readonly env?: Readonly<Record<string, string | undefined>>
}

export interface AuthService {
  status(): AuthStatus
  roles(): readonly RoleId[]
  loginLocal(username: string, password: string): AuthAnswer
  loginOs(): AuthAnswer
  loginProvider(providerId: string): Promise<AuthAnswer>
  setProviderSecret(providerId: string, secret: string): Promise<AuthAnswer>
  providerSecrets(): Promise<readonly AuthProviderSecretState[]>
  issueAgentToken(label?: string, scope?: AuthAgentScope): AgentTokenAnswer
  agentTokens(): readonly AuthAgentTokenView[]
  revokeAgentToken(id: string): boolean
  agentRoles(token: string): readonly RoleId[] | null
  /** **THE RECOGNIZED TOKEN'S FULL AUTHORITY** (FR-24 `P1`): roles plus the tool-group scope it was issued with. */
  agentAuthority(token: string): AgentAuthority | null
  vaultArm(): Promise<VaultArm>
  setVaultPassphrase(next: Vault): Promise<boolean>
  setupLocal(username: string, password: string): AuthAnswer
  logout(): AuthStatus
  /** **THE LIVE SESSION ID** (FR-FOUNDATION-01): minted at sign-in and cleared at sign-out; the capability caller's
   *  `sessionId` is this value, never a renderer claim. */
  sessionId(): string | undefined
  /** **WHEN THE OPERATOR LAST PROVED ITSELF** (FR-PROVIDENT-ELECTRON-01, `D-644`): set at every session establishment —
   *  local, OS, provider and the OIDC restore — and cleared at sign-out. The admin dispatch's freshness gate reads THIS
   *  instant and never a renderer-supplied one. */
  reauthAt(): number | undefined
  refresh(): AuthStatus
  /** Re-establish an OIDC session from a sealed refresh token (A4); no stored token is a no-op. */
  restore(): Promise<AuthStatus>
  subscribe(handler: (status: AuthStatus) => void): () => void
}

const USERNAME = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$/u
const MIN_PASSWORD = 8

const refusal = (reason: AuthRefusal['reason'], subject: string, message: string): AuthRefusal => ({
  status: 'refused',
  reason,
  subject,
  message,
})

const knownRole = (role: string): boolean =>
  (BUILTIN_ROLES as readonly string[]).includes(role) || /^module:[^.:]+\.[A-Za-z][A-Za-z0-9_-]*$/u.test(role)

export function createAuthService(options: AuthServiceOptions): AuthService {
  const log = options.log ?? ((): void => {})
  const now = options.now ?? ((): Date => new Date())
  const reading = readAppAuthConfig(options.appRoot)
  for (const item of reading.refusals) log('auth-config-refused', item)
  const config: AppAuthConfig = reading.config
  const ownerIdentity: AuthIdentity = { provider: 'os', subject: options.osUser, displayName: options.osUser }
  const accountReading = readUsers(options.userDataDir)
  if (accountReading.refusal !== undefined) log('auth-users-refused', accountReading.refusal)
  let users: StoredUser[] = [...accountReading.users]
  let mode: 'open' | 'enforced' = config.admin !== undefined || users.length > 0 ? 'enforced' : 'open'
  let identity: AuthIdentity | undefined = mode === 'open' ? ownerIdentity : undefined
  let admin = mode === 'open'
  let extraRoles: readonly RoleId[] = []
  let sessionProviderId: string | null = null
  let vault: Vault | undefined = options.vault
  let revision = 0
  // **THE LIVE SESSION ID** (FR-FOUNDATION-01): minted at sign-in, replaced on every new session, cleared at sign-out. It is
  // never a credential; a capability token carries only the current one.
  const mintSessionId = (): string => randomBytes(16).toString('hex')
  let sessionId: string | undefined = mode === 'open' ? mintSessionId() : undefined
  const oidc: OidcClient = createOidcClient({
    ...(options.openUrl === undefined ? {} : { openUrl: options.openUrl }),
    ...(options.providerTimeoutMs === undefined ? {} : { timeoutMs: options.providerTimeoutMs }),
  })
  const handlers = new Set<(status: AuthStatus) => void>()
  // **THE CREDENTIALS ARE READ FROM DISK, NOT A PROCESS MAP** (FR-24 `P2`). A record holds a hash and metadata only; the
  // plaintext is returned at issue. A malformed file is named and treated as empty, never fatal.
  const agentReading = readAgentTokens(options.userDataDir)
  if (agentReading.refusal !== undefined) log('auth-agents-refused', agentReading.refusal)
  let agentTokens: StoredAgentToken[] = [...agentReading.tokens]
  const env = options.env ?? process.env
  let last = ''
  let lastStatus: AuthStatus | null = null

  const modules = (): readonly AuthModuleRow[] => {
    try {
      return options.modules()
    } catch (error) {
      log('auth-modules-threw', error instanceof Error ? error.message : String(error))
      return []
    }
  }

  const moduleRoles = (): readonly RoleId[] => declaredModuleRoles(modules())

  const setupRequired = (): boolean => {
    const seededLocal = config.admin?.provider === 'local' ? config.admin.subject : null
    const seededMissing = seededLocal !== null && userOf(seededLocal) === undefined
    return seededMissing || (mode === 'open' && modules().some((row) => row.capabilities?.auth?.setup === 'required'))
  }

  const userOf = (subject: string): StoredUser | undefined => users.find((user) => user.username === subject)

  const isSeededAdmin = (provider: 'local' | 'os' | 'oidc', subject: string): boolean =>
    config.admin?.provider === provider && config.admin.subject === subject

  const userRoles = (user: StoredUser | undefined, isAdmin: boolean, extra: readonly RoleId[] = []): readonly RoleId[] => {
    const roles = new Set<RoleId>(['guest', 'user'])
    if (isAdmin) roles.add('admin')
    for (const role of user?.roles ?? []) if (knownRole(role)) roles.add(role)
    for (const role of extra) if (knownRole(role)) roles.add(role)
    return [...roles]
  }

  const openRoles = (): readonly RoleId[] => ['guest', 'user', 'admin', ...moduleRoles()]

  const sessionView = (): AuthSessionView => {
    if (mode === 'open') {
      return { authenticated: true, identity: ownerIdentity, roles: openRoles(), revision, ...(sessionId === undefined ? {} : { sessionId }) }
    }
    if (identity === undefined) return { authenticated: false, roles: ['guest'], revision }
    return {
      authenticated: true,
      identity,
      ...(sessionId === undefined ? {} : { sessionId }),
      roles: userRoles(
        userOf(identity.subject),
        admin || isSeededAdmin(identity.provider, identity.subject),
        extraRoles,
      ),
      revision,
    }
  }

  /** **THE OIDC/OAUTH2 CONFIGS** (`D-576`): a module declares them; `app.auth.json` may add or override one by id. The
   *  declaration is the allow-list, so a provider id the app never declared is not a route. */
  const providerConfigs = (): ReadonlyMap<string, OidcProviderConfig> => {
    const rows = new Map<string, OidcProviderConfig>()
    for (const module of modules()) {
      for (const declaration of module.capabilities?.auth?.providers ?? []) {
        const config = providerConfigOf(module.name, declaration)
        if (config !== null) rows.set(config.id, config)
      }
    }
    for (const declaration of config.providers ?? []) {
      if (declaration.mode !== 'oidc' && declaration.mode !== 'oauth2') continue
      rows.set(declaration.id, {
        id: declaration.id,
        ...(declaration.label === undefined ? {} : { label: declaration.label }),
        mode: declaration.mode,
        issuer: declaration.issuer,
        clientId: declaration.clientId,
        ...(declaration.scopes === undefined ? {} : { scopes: declaration.scopes }),
        ...(declaration.userinfoEndpoint === undefined ? {} : { userinfoEndpoint: declaration.userinfoEndpoint }),
        ...(declaration.subjectClaim === undefined ? {} : { subjectClaim: declaration.subjectClaim }),
        ...(declaration.redirectPort === undefined ? {} : { redirectPort: declaration.redirectPort }),
      })
    }
    return rows
  }

  const providers = (): readonly AuthProviderSummary[] => {
    const rows: AuthProviderSummary[] = [{ id: 'local', label: 'Local account', mode: 'local', localKind: 'password' }]
    if (config.local?.os === true || config.admin?.provider === 'os') {
      rows.push({ id: 'os', label: 'Operating system', mode: 'local', localKind: 'os' })
    }
    for (const provider of providerConfigs().values()) {
      rows.push({ id: provider.id, ...(provider.label === undefined ? {} : { label: provider.label }), mode: provider.mode })
    }
    return rows
  }

  /** The roles a successful provider flow grants: the declaring module's own ids, composed into its namespace. */
  const grantsFor = (providerId: string): readonly RoleId[] => {
    for (const module of modules()) {
      for (const declaration of module.capabilities?.auth?.providers ?? []) {
        if (moduleProviderId(module.name, declaration.id) !== providerId) continue
        return (declaration.grants ?? []).map((grant) => moduleRoleId(module.name, grant))
      }
    }
    return []
  }

  const status = (): AuthStatus => ({ mode, setupRequired: setupRequired(), session: sessionView(), providers: providers() })

  /** The live session id, read by the capability caller threading (never by the renderer's gates). */
  const currentSessionId = (): string | undefined => sessionId

  // ═══ AGENT CREDENTIALS: HASH-AT-REST, SCOPE, EXPIRY AND THE AUDIT TRAIL (FR-24 P2/P1/P3) ═══
  /** One audit row, appended and never allowed to break the act it records. */
  const audit = (row: Omit<AuthAuditRow, 'at'>): void => {
    if (!appendAuthAudit(options.userDataDir, { at: now().toISOString(), ...row })) {
      log('auth-audit-refused', row.act)
    }
  }
  /** The acting session as an audit row names it; the renderer never supplies it. */
  const actor = (): AuthAuditRow['by'] => identity === undefined
    ? { kind: 'session', roles: sessionView().roles }
    : {
      kind: 'session',
      provider: identity.provider,
      subject: identity.subject,
      roles: sessionView().roles,
    }
  const persistAgents = (): { readonly ok: true } | { readonly ok: false; readonly reason: string } => {
    const wrote = writeAgentTokens(options.userDataDir, agentTokens)
    if (!wrote.ok) log('auth-agents-refused', wrote.reason)
    return wrote
  }
  const expired = (record: StoredAgentToken): boolean =>
    record.expiresAt !== undefined && Date.parse(record.expiresAt) <= now().getTime()
  const commaList = (value: unknown): string[] =>
    typeof value === 'string' ? value.split(',').map((part) => part.trim()).filter((part) => part !== '') : []
  const declared = (roles: readonly string[]): roles is readonly RoleId[] =>
    roles.every((role) => knownRole(role))
  const scoped = (groups: readonly string[]): boolean => groups.every((group) => TOOL_GROUP_IDS.includes(group))

  /** **PRUNE THE EXPIRED AND RE-SEED THE ENV CREDENTIAL** — both at the boot that reads the file, before the first status is
   *  emitted. The env is the source of truth for `origin:'env'` rows: a changed token replaces the old one, an unset one
   *  removes it, and an invalid declaration removes it rather than leaving a stale authority behind. */
  const seedAgents = (): void => {
    const before = JSON.stringify(agentTokens)
    // 1. The expired leave whole, whichever origin minted them.
    const live = agentTokens.filter((record) => !expired(record))
    if (live.length !== agentTokens.length) {
      agentTokens = live
      audit({ act: 'agent.prune', by: { kind: 'env' }, outcome: 'ok', reason: 'expired' })
    }
    // 2. The env token is re-declared on every boot (there is no secret on disk for it — only its hash).
    const token = env['PROVIDENT_AGENT_TOKEN'] ?? ''
    const withoutEnv = agentTokens.filter((record) => record.origin !== 'env')
    if (token === '') {
      if (withoutEnv.length !== agentTokens.length) {
        agentTokens = withoutEnv
        audit({ act: 'agent.prune', by: { kind: 'env' }, outcome: 'ok', reason: 'PROVIDENT_AGENT_TOKEN is unset' })
      }
    } else {
      const roles = commaList(env['PROVIDENT_AGENT_ROLES'])
      const groupsRaw = env['PROVIDENT_AGENT_GROUPS']
      const groups = groupsRaw === undefined ? undefined : commaList(groupsRaw)
      const refusalReason = roles.length === 0
        ? 'PROVIDENT_AGENT_ROLES is required and names no role'
        : !declared(roles)
          ? 'PROVIDENT_AGENT_ROLES names a malformed role'
          : groups !== undefined && !scoped(groups)
            ? 'PROVIDENT_AGENT_GROUPS names an unknown group'
            : null
      if (refusalReason !== null) {
        agentTokens = withoutEnv
        log('auth-agent-seed-refused', refusalReason)
        audit({ act: 'agent.seed', by: { kind: 'env' }, outcome: 'refused', reason: refusalReason })
      } else {
        const id = envAgentTokenId(token)
        const existing = agentTokens.find((record) => record.id === id)
        const label = env['PROVIDENT_AGENT_LABEL']
        const record: StoredAgentToken = {
          id,
          hash: hashAgentToken(id, token),
          roles: [...roles],
          ...(groups === undefined ? {} : { groups }),
          ...(label === undefined || label.trim() === '' ? {} : { label: label.trim().slice(0, 80) }),
          createdAt: existing?.createdAt ?? now().toISOString(),
          origin: 'env',
        }
        const kept = agentTokens.filter((held) => held.origin !== 'env' || held.id === id)
        const at = kept.findIndex((held) => held.id === id)
        agentTokens = at >= 0 ? kept.map((held, index) => (index === at ? record : held)) : [...kept, record]
        if (JSON.stringify(existing) !== JSON.stringify(record)) {
          audit({
            act: 'agent.seed',
            by: { kind: 'env' },
            id,
            ...(record.label === undefined ? {} : { label: record.label }),
            roles: record.roles,
            ...(record.groups === undefined ? {} : { groups: record.groups }),
            outcome: 'ok',
          })
        }
      }
    }
    // 3. One write only when something moved; a refused write is the log's value and the in-memory state still serves.
    if (JSON.stringify(agentTokens) !== before) {
      const wrote = persistAgents()
      if (!wrote.ok) log('auth-agent-seed-refused', wrote.reason)
    }
  }

  const emit = (force = false): AuthStatus => {
    const next = status()
    const signature = JSON.stringify({
      mode: next.mode,
      setupRequired: next.setupRequired,
      authenticated: next.session.authenticated,
      identity: next.session.identity ?? null,
      roles: next.session.roles,
      revision: next.session.revision,
    })
    if (force || signature !== last) {
      last = signature
      lastStatus = next
      for (const handler of handlers) {
        try {
          handler(next)
        } catch (error) {
          log('auth-listener-threw', error instanceof Error ? error.message : String(error))
        }
      }
    }
    return next
  }

  /** **THE RE-AUTHENTICATION INSTANT** (`D-644`): one write, at the one place a session is established or replaced. */
  let lastReauthAt: number | undefined
  const setSession = (next: AuthIdentity | undefined, isAdmin: boolean, extra: readonly RoleId[] = [], providerId: string | null = null): void => {
    identity = next
    lastReauthAt = next === undefined ? undefined : Date.now()
    admin = isAdmin
    extraRoles = [...extra]
    sessionProviderId = providerId
    sessionId = next === undefined ? undefined : mintSessionId()
    revision += 1
  }

  const loginLocal = (username: string, password: string): AuthAnswer => {
    if (typeof username !== 'string' || typeof password !== 'string') {
      return refusal('auth-invalid-credentials', String(username), 'a local login states a username and a password')
    }
    const user = userOf(username)
    if (user === undefined || user.os === true || !verifyPassword(password, user)) {
      return refusal('auth-invalid-credentials', username, 'the username or password did not match')
    }
    mode = 'enforced'
    setSession({ provider: 'local', subject: user.username, displayName: user.displayName ?? user.username }, user.admin)
    return { status: 'answered', auth: emit(true) }
  }

  const loginOs = (): AuthAnswer => {
    if (config.local?.os !== true && config.admin?.provider !== 'os') {
      return refusal('auth-os-refused', options.osUser, 'the app has not enabled the operating-system arm')
    }
    let user = userOf(options.osUser)
    if (user === undefined) {
      const created: StoredUser = {
        username: options.osUser,
        displayName: options.osUser,
        salt: '',
        hash: '',
        params: PASSWORD_PARAMS,
        os: true,
        roles: ['user'],
        admin: isSeededAdmin('os', options.osUser),
        createdAt: now().toISOString(),
      }
      const wrote = writeUsers(options.userDataDir, [...users, created])
      if (!wrote.ok) return refusal('auth-not-configured', options.osUser, wrote.reason)
      users = [...users, created]
      user = created
    }
    mode = 'enforced'
    setSession({ provider: 'os', subject: user.username, displayName: user.displayName ?? user.username }, user.admin)
    return { status: 'answered', auth: emit(true) }
  }

  const loginProvider = async (providerId: string): Promise<AuthAnswer> => {
    const provider = providerConfigs().get(providerId)
    if (provider === undefined) return refusal('auth-provider-unknown', providerId, 'the app has no such provider')
    try {
      // **THE CLIENT SECRET IS THE VAULT'S, NOT THE MANIFEST'S** (A4b): a provider that still insists on one finds it here.
      const sealed = vault === undefined ? null : await vault.open(`provider:${providerId}:secret`)
      const withSecret = sealed === null ? provider : { ...provider, clientSecret: sealed }
      const identity = await oidc.begin(withSecret)
      mode = 'enforced'
      setSession(
        { provider: 'oidc', subject: identity.subject, ...(identity.displayName === undefined ? {} : { displayName: identity.displayName }) },
        isSeededAdmin('oidc', identity.subject),
        grantsFor(providerId),
        providerId,
      )
      // **THE REFRESH TOKEN IS THE ONLY TOKEN SEALED** (A4): an unavailable vault leaves the session in memory only.
      if (vault !== undefined && identity.refreshToken !== undefined) {
        await vault.seal(`refresh:${providerId}`, JSON.stringify({
          subject: identity.subject,
          ...(identity.displayName === undefined ? {} : { displayName: identity.displayName }),
          refreshToken: identity.refreshToken,
        }))
      }
      return { status: 'answered', auth: emit(true) }
    } catch (error) {
      if (error instanceof OidcRefusal) {
        log('auth-provider-refused', { provider: providerId, reason: error.reason, message: error.message })
        return refusal(error.reason, providerId, error.message)
      }
      log('auth-provider-threw', error instanceof Error ? error.message : String(error))
      return refusal('auth-provider-failed', providerId, error instanceof Error ? error.message : String(error))
    }
  }

  const setProviderSecret = async (providerId: string, secret: string): Promise<AuthAnswer> => {
    const act = secret === '' ? 'provider.secret.clear' : 'provider.secret.set'
    const denied = (reason: string, message: string): AuthAnswer => {
      audit({ act, by: actor(), providerId, outcome: 'refused', reason })
      return refusal('auth-forbidden', providerId, message)
    }
    if (!sessionView().roles.includes('admin')) {
      return denied('auth-forbidden', 'only an admin may set a provider secret')
    }
    const provider = providerConfigs().get(providerId)
    if (provider === undefined) {
      audit({ act, by: actor(), providerId, outcome: 'refused', reason: 'auth-provider-unknown' })
      return refusal('auth-provider-unknown', providerId, 'the app has no such provider')
    }
    if (vault === undefined) {
      audit({ act, by: actor(), providerId, outcome: 'refused', reason: 'auth-not-configured' })
      return refusal('auth-not-configured', providerId, 'no vault is available on this host')
    }
    if (typeof secret !== 'string' || secret.length > 4_096) {
      audit({ act, by: actor(), providerId, outcome: 'refused', reason: 'auth-provider-refused' })
      return refusal('auth-provider-refused', providerId, 'the secret is malformed or too long')
    }
    const key = `provider:${providerId}:secret`
    const wrote = secret === '' ? await vault.remove(key) : await vault.seal(key, secret)
    if (!wrote && secret !== '') {
      audit({ act, by: actor(), providerId, outcome: 'refused', reason: 'auth-not-configured' })
      return refusal('auth-not-configured', providerId, 'the vault refused the write')
    }
    audit({ act, by: actor(), providerId, outcome: 'ok' })
    return { status: 'answered', auth: emit(false) }
  }

  const providerSecrets = async (): Promise<readonly AuthProviderSecretState[]> => {
    if (vault === undefined) {
      return [...providerConfigs().values()].map((provider) => ({ id: provider.id, ...(provider.label === undefined ? {} : { label: provider.label }), sealed: false }))
    }
    let keys: readonly string[] = []
    try {
      keys = await vault.keys()
    } catch {
      keys = []
    }
    return [...providerConfigs().values()].map((provider) => ({
      id: provider.id,
      ...(provider.label === undefined ? {} : { label: provider.label }),
      sealed: keys.includes(`provider:${provider.id}:secret`),
    }))
  }

  /** **THE SCOPE THE ISSUER ASKED FOR, VALIDATED** (`P1`): every group is a registered tool group, every lifetime a whole
   *  number of days in `1..3650`. An invalid ask is a named refusal, never a silently narrowed credential. */
  const issueScope = (scope: AuthAgentScope | undefined): { readonly groups?: readonly string[]; readonly expiresAt?: string } | AuthRefusal => {
    if (scope === undefined) return {}
    let groups: string[] | undefined
    if (scope.groups !== undefined) {
      if (!Array.isArray(scope.groups)) {
        return refusal('auth-scope-refused', 'agent-token', 'the token scope\'s groups must be an array of tool-group ids')
      }
      groups = [...new Set(scope.groups)]
      if (!scoped(groups)) {
        return refusal('auth-scope-refused', 'agent-token', `the token scope names a group outside ${TOOL_GROUP_IDS.join(', ')}`)
      }
    }
    let expiresAt: string | undefined
    if (scope.expiresInDays !== undefined) {
      if (typeof scope.expiresInDays !== 'number' || !Number.isInteger(scope.expiresInDays) || scope.expiresInDays < 1 || scope.expiresInDays > 3_650) {
        return refusal('auth-scope-refused', 'agent-token', 'the token lifetime must be a whole number of days in 1..3650')
      }
      expiresAt = new Date(now().getTime() + scope.expiresInDays * 86_400_000).toISOString()
    }
    return { ...(groups === undefined ? {} : { groups }), ...(expiresAt === undefined ? {} : { expiresAt }) }
  }

  const issueAgentToken = (label?: string, scope?: AuthAgentScope): AgentTokenAnswer => {
    const roles = sessionView().roles
    if (!roles.includes('admin')) {
      audit({ act: 'agent.issue', by: actor(), outcome: 'refused', reason: 'auth-forbidden' })
      return refusal('auth-forbidden', 'agent-token', 'only an admin may issue an agent token')
    }
    const scopeAnswer = issueScope(scope)
    if ('status' in scopeAnswer) {
      audit({ act: 'agent.issue', by: actor(), outcome: 'refused', reason: scopeAnswer.reason })
      return scopeAnswer
    }
    const minted = mintAgentToken()
    const createdAt = now().toISOString()
    const record: StoredAgentToken = {
      id: minted.id,
      hash: hashAgentToken(minted.id, minted.token),
      ...(typeof label === 'string' && label.trim() !== '' ? { label: label.trim().slice(0, 80) } : {}),
      roles: [...roles],
      ...(scopeAnswer.groups === undefined ? {} : { groups: scopeAnswer.groups }),
      ...(identity === undefined ? {} : { subject: identity.subject }),
      createdAt,
      ...(scopeAnswer.expiresAt === undefined ? {} : { expiresAt: scopeAnswer.expiresAt }),
      origin: 'issued',
    }
    const previous = agentTokens
    agentTokens = [...agentTokens, record]
    const wrote = persistAgents()
    if (!wrote.ok) {
      agentTokens = previous
      audit({ act: 'agent.issue', by: actor(), outcome: 'refused', reason: 'auth-not-configured' })
      return refusal('auth-not-configured', 'agent-token', wrote.reason)
    }
    audit({
      act: 'agent.issue',
      by: actor(),
      id: record.id,
      ...(record.label === undefined ? {} : { label: record.label }),
      roles: record.roles,
      ...(record.groups === undefined ? {} : { groups: record.groups }),
      outcome: 'ok',
    })
    const { hash: _hash, ...view } = record
    const issued: AuthAgentTokenIssued = { ...view, token: minted.token }
    return { status: 'answered', issued }
  }

  const agentTokenViews = (): readonly AuthAgentTokenView[] => {
    if (!sessionView().roles.includes('admin')) return []
    return agentTokens.map(({ hash: _hash, ...view }) => view)
  }

  const revokeAgentToken = (id: string): boolean => {
    if (!sessionView().roles.includes('admin')) {
      audit({ act: 'agent.revoke', by: actor(), id, outcome: 'refused', reason: 'auth-forbidden' })
      return false
    }
    const held = agentTokens.find((record) => record.id === id)
    if (held === undefined) {
      audit({ act: 'agent.revoke', by: actor(), id, outcome: 'refused', reason: 'agent-token-unknown' })
      return false
    }
    const previous = agentTokens
    agentTokens = agentTokens.filter((record) => record.id !== id)
    const wrote = persistAgents()
    if (!wrote.ok) {
      agentTokens = previous
      audit({ act: 'agent.revoke', by: actor(), id, outcome: 'refused', reason: 'auth-not-configured' })
      return false
    }
    audit({
      act: 'agent.revoke',
      by: actor(),
      id,
      ...(held.label === undefined ? {} : { label: held.label }),
      outcome: 'ok',
    })
    return true
  }

  /** **THE PER-USER TOKEN'S VERIFICATION** (A5b): the presented secret is hashed with the record's id and compared
   *  timing-safely against the file's digest; the plaintext is never held. An expired record answers nothing. */
  const agentAuthority = (token: string): AgentAuthority | null => {
    if (typeof token !== 'string' || token === '') return null
    for (const record of agentTokens) {
      if (expired(record)) continue
      if (!verifyAgentToken(record, token)) continue
      return { roles: record.roles, ...(record.groups === undefined ? {} : { groups: record.groups }), id: record.id }
    }
    return null
  }

  const agentRoles = (token: string): readonly RoleId[] | null => agentAuthority(token)?.roles ?? null

  const vaultArm = async (): Promise<VaultArm> => (vault === undefined ? 'unavailable' : vault.arm())

  const setVaultPassphrase = async (next: Vault): Promise<boolean> => {
    if (!sessionView().roles.includes('admin')) return false
    const previous = vault
    if (previous !== undefined) {
      let keys: readonly string[] = []
      try {
        keys = await previous.keys()
      } catch {
        return false
      }
      for (const key of keys) {
        const value = await previous.open(key)
        if (value === null) continue
        if (!(await next.seal(key, value))) return false
      }
    }
    vault = next
    emit(false)
    return true
  }

  const setupLocal = (username: string, password: string): AuthAnswer => {
    const seededLocal = config.admin?.provider === 'local' ? config.admin.subject : null
    const seededMissing = seededLocal !== null && userOf(seededLocal) === undefined
    if (!seededMissing && (mode !== 'open' || users.length > 0)) {
      return refusal('auth-user-exists', username, 'first-run setup is only for an app with no account')
    }
    const requested = typeof username === 'string' ? username.trim() : ''
    const name = seededLocal ?? requested
    if (seededLocal !== null && requested !== '' && requested !== seededLocal) {
      return refusal('auth-user-exists', requested, `the seeded admin is '${seededLocal}'`)
    }
    if (!USERNAME.test(name)) return refusal('auth-password-refused', name, 'the username is malformed')
    if (typeof password !== 'string' || password.length < MIN_PASSWORD) {
      return refusal('auth-password-refused', name, `the password must be at least ${String(MIN_PASSWORD)} characters`)
    }
    const hashed = hashPassword(password)
    const created: StoredUser = {
      username: name,
      displayName: name,
      salt: hashed.salt,
      hash: hashed.hash,
      params: hashed.params,
      roles: ['user'],
      admin: true,
      createdAt: now().toISOString(),
    }
    const nextUsers = seededMissing ? [...users, created] : [created]
    const wrote = writeUsers(options.userDataDir, nextUsers)
    if (!wrote.ok) return refusal('auth-not-configured', name, wrote.reason)
    users = nextUsers
    mode = 'enforced'
    setSession({ provider: 'local', subject: name, displayName: name }, true)
    return { status: 'answered', auth: emit(true) }
  }

  const logout = (): AuthStatus => {
    if (mode === 'open') return status()
    const provider = sessionProviderId
    setSession(undefined, false)
    if (vault !== undefined && provider !== null) void vault.remove(`refresh:${provider}`)
    return emit(true)
  }

  const refresh = (): AuthStatus => {
    // **THE LAST EMITTED SNAPSHOT IS THE BASELINE**, not a fresh `sessionView()`: the caller may already have mutated the
    // module set it hands `modules()`, and a baseline read after that mutation would miss the revision bump it is due.
    const beforeRoles = (lastStatus ?? status()).session.roles.join('|')
    const account = readUsers(options.userDataDir)
    if (account.refusal !== undefined) log('auth-users-refused', account.refusal)
    users = [...account.users]
    const nextMode: 'open' | 'enforced' = config.admin !== undefined || users.length > 0 ? 'enforced' : 'open'
    if (nextMode !== mode) {
      mode = nextMode
      if (mode === 'open') {
        identity = ownerIdentity
        admin = true
        sessionId ??= mintSessionId()
      } else if (identity?.provider === 'os' && identity.subject === options.osUser && config.admin?.provider !== 'os') {
        // The open-mode owner is not a login; enforced mode starts as guest unless the seed names the OS user.
        identity = undefined
        admin = false
        sessionId = undefined
      }
      revision += 1
    }
    if (mode === 'enforced' && identity !== undefined && userOf(identity.subject) === undefined) {
      identity = undefined
      admin = false
      sessionId = undefined
      revision += 1
    }
    if (sessionView().roles.join('|') !== beforeRoles) revision += 1
    return emit(false)
  }

  const restore = async (): Promise<AuthStatus> => {
    if (vault === undefined || mode !== 'enforced' || identity !== undefined) return status()
    let keys: readonly string[] = []
    try {
      keys = await vault.keys()
    } catch {
      return status()
    }
    for (const key of keys) {
      if (!key.startsWith('refresh:')) continue
      const providerId = key.slice('refresh:'.length)
      const provider = providerConfigs().get(providerId)
      if (provider === undefined) continue
      const sealed = await vault.open(key)
      if (sealed === null) continue
      let stored: { subject?: unknown; displayName?: unknown; refreshToken?: unknown }
      try {
        stored = JSON.parse(sealed) as typeof stored
      } catch {
        continue
      }
      if (typeof stored.subject !== 'string' || typeof stored.refreshToken !== 'string') continue
      try {
        await oidc.refresh(provider, stored.refreshToken)
        setSession(
          {
            provider: 'oidc',
            subject: stored.subject,
            ...(typeof stored.displayName === 'string' ? { displayName: stored.displayName } : {}),
          },
          isSeededAdmin('oidc', stored.subject),
          grantsFor(providerId),
          providerId,
        )
        return emit(true)
      } catch {
        await vault.remove(key)
      }
    }
    return status()
  }

  const subscribe = (handler: (status: AuthStatus) => void): (() => void) => {
    handlers.add(handler)
    return () => {
      handlers.delete(handler)
    }
  }

  // **THE CREDENTIAL TABLE IS SETTLED BEFORE ANY SNAPSHOT IS PUBLISHED** (`FR-24 P2`): expiry is pruned and the env seed is
  // re-declared (or pruned) on every boot, so the first status already reflects the credential set the connection will meet.
  seedAgents()
  // The boot snapshot is emitted once so a subscriber that stands after construction still gets the current state.
  last = ''
  emit(false)

  return {
    status,
    roles: () => sessionView().roles,
    loginLocal,
    loginOs,
    loginProvider,
    setProviderSecret,
    providerSecrets,
    issueAgentToken,
    agentTokens: agentTokenViews,
    revokeAgentToken,
    agentRoles,
    agentAuthority,
    vaultArm,
    setVaultPassphrase,
    setupLocal,
    logout,
    sessionId: currentSessionId,
    reauthAt: () => lastReauthAt,
    refresh,
    restore,
    subscribe,
  }
}

/** The role ids a module declares, in the order it declares them; the open-mode owner holds all of them. */
export function declaredModuleRoles(rows: readonly AuthModuleRow[]): readonly RoleId[] {
  const roles: RoleId[] = []
  for (const row of rows) {
    for (const role of row.capabilities?.auth?.roles ?? []) {
      const id = moduleRoleId(row.name, role.id)
      if (!roles.includes(id)) roles.push(id)
    }
  }
  return roles
}
