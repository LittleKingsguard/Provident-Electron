// src/main/modules/service-config.ts — **THE OPERATOR'S SERVICE POLICY** (`D-596`/`D-597`/`D-598`, FR-25): the enable, the
// approval digest, the override (command/args/env/ready/…), the checks and the remote redirect. It is an operator-owned
// 0600 JSON file under `userData`, read once at boot; a module can never write it, and no secret value lives in it (an
// `auth.secretRef` names a VAULT key).
//
// **THE EFFECTIVE CONFIG IS THE MANIFEST MERGED WITH THE OVERRIDE**, field by field. The digest is over the EFFECTIVE config
// (plus the checks and the redirect); the operator's `approved` is the consent. A mismatch is `approval-required` — the
// module activates, its service stays stopped, and the expected digest is logged for the operator. A service with no
// lifecycle and no entry is the 0.3.x resolution: a declared endpoint, ready, no spawn and no approval.
import { createHash, randomBytes } from 'node:crypto'
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

import type { CapabilityControlKey, CapabilityControlRecord, CapabilityPolicies, CapabilityPolicyRequest, CapabilityPolicySnapshot, ModuleServiceCapture, ModuleServiceDeclaration, ModuleServiceLifecycle, ServiceCwd, ServiceMethod } from '../../shared/types.js'
import { SERVICE_METHODS } from '../../shared/types.js'
import { captureProblem, validCapture } from '../../shared/service-capture.js'
import { CAPABILITY_MODE, capabilityPolicyCanonicalJson, capabilityRequestOf, capabilityRequestProblem, capabilitySnapshotProblem } from '../../shared/capability.js'

export type ServiceCheck =
  | { readonly kind: 'path'; readonly path: string; readonly mustExist?: boolean }
  | { readonly kind: 'executable'; readonly path: string }
  | { readonly kind: 'sha256'; readonly path: string; readonly value: string }

/** **THE OVERRIDE** (`D-596`/`D-597`): field-wise over the manifest's lifecycle, plus the redirect (`mode`/`endpoint`/
 *  `pathPrefix`/`headers`/`auth`/`methods`) and the operator's additive `checks`. */
export interface ServiceOverride {
  readonly mode?: 'local' | 'remote'
  readonly endpoint?: string
  readonly pathPrefix?: string
  readonly headers?: Readonly<Record<string, string>>
  readonly auth?: { readonly header: string; readonly scheme?: string; readonly secretRef: string }
  readonly methods?: readonly ServiceMethod[]
  readonly command?: string
  readonly args?: readonly string[]
  readonly cwd?: ServiceCwd
  readonly env?: Readonly<Record<string, string>>
  readonly ready?: ModuleServiceLifecycle['ready']
  readonly stop?: ModuleServiceLifecycle['stop']
  readonly restart?: ModuleServiceLifecycle['restart']
  readonly port?: ModuleServiceLifecycle['port']
  readonly checks?: readonly ServiceCheck[]
  /** **THE CAPTURE, FIELD-WISE** (`D-605`): an operator may correct the framing/header without a module update. */
  readonly capture?: ModuleServiceCapture
}

export interface ServiceEntry {
  readonly enabled?: boolean
  readonly approved?: string
  readonly override?: ServiceOverride
  readonly checks?: readonly ServiceCheck[]
  /** **A DISPLAY-ONLY SNAPSHOT OF THE EFFECTIVE CONFIG AT APPROVAL** (`D-601`): the settings surface shows the previous and
   *  current command/checks; it is never read for a decision and never carries a secret value. */
  readonly snapshot?: unknown
}

export interface ServiceConfig {
  readonly services: Readonly<Record<string, Readonly<Record<string, ServiceEntry>>>>
  /** **THE SERVICE-LEVEL CAPABILITY POLICIES** (FR-FOUNDATION-01): one operator-approved policy snapshot per service, plus the
   *  control-key records. Absent is no capability mode; a snapshot is the service's single approval. */
  readonly capabilityPolicies?: CapabilityPolicies
}

export interface ServiceConfigReading {
  readonly config: ServiceConfig
  readonly refusal?: string
}

const FILE = 'provident-services.json'
const EMPTY: ServiceConfig = { services: {} }

/** The config file is read once, at boot. Absent is the safe default (no lifecycle starts); a malformed file is NAMED and
 *  treated as empty, never fatal. A module never writes this file. */
export function readServiceConfig(userDataDir: string): ServiceConfigReading {
  let text: string
  try {
    text = readFileSync(join(userDataDir, FILE), 'utf8')
  } catch {
    return { config: EMPTY }
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return { config: EMPTY, refusal: 'service-config-malformed:unparsable' }
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { config: EMPTY, refusal: 'service-config-malformed:not-an-object' }
  }
  const services = (parsed as { services?: unknown }).services
  if (services === null || typeof services !== 'object' || Array.isArray(services)) {
    return { config: EMPTY, refusal: 'service-config-malformed:services' }
  }
  const rows: Record<string, Record<string, ServiceEntry>> = {}
  for (const [module, entries] of Object.entries(services as Record<string, unknown>)) {
    if (entries === null || typeof entries !== 'object' || Array.isArray(entries)) continue
    const held: Record<string, ServiceEntry> = {}
    for (const [service, entry] of Object.entries(entries as Record<string, unknown>)) {
      if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) continue
      const row = entry as Record<string, unknown>
      const enabled = row['enabled'] === true
      const approved = typeof row['approved'] === 'string' && /^[0-9a-f]{64}$/u.test(row['approved']) ? row['approved'] : undefined
      const override = validOverride(row['override']) ? (row['override'] as ServiceOverride) : undefined
      const checks = validChecks(row['checks'])
      const snapshot = row['snapshot'] === undefined ? undefined : row['snapshot']
      held[service] = { enabled, ...(approved === undefined ? {} : { approved }), ...(override === undefined ? {} : { override }), ...(checks === undefined ? {} : { checks }), ...(snapshot === undefined ? {} : { snapshot }) }
    }
    rows[module] = held
  }
  // **THE CAPABILITY POLICIES ARE A SERVICE-LEVEL ADDITIVE KEY** (FR-FOUNDATION-01): one snapshot per service and the
  // control records. The effective config validates each snapshot when it is used (a malformed snapshot is that service's
  // `approval-required`, never a silent approval); a wholly malformed member is named and the rest of the file still reads.
  const rawCapabilities = (parsed as { capabilityPolicies?: unknown }).capabilityPolicies
  let capabilityPolicies: CapabilityPolicies | undefined
  let capabilityRefusal: string | undefined
  if (rawCapabilities !== undefined) {
    if (rawCapabilities === null || typeof rawCapabilities !== 'object' || Array.isArray(rawCapabilities)) {
      capabilityRefusal = 'service-config-malformed:capabilityPolicies'
    } else {
      const held = rawCapabilities as { services?: unknown; _control?: unknown }
      const services: Record<string, CapabilityPolicySnapshot> = {}
      if (held.services !== undefined) {
        if (held.services === null || typeof held.services !== 'object' || Array.isArray(held.services)) capabilityRefusal = 'service-config-malformed:capabilityPolicies.services'
        else for (const [service, snapshot] of Object.entries(held.services as Record<string, unknown>)) services[service] = snapshot as CapabilityPolicySnapshot
      }
      const control: Record<string, CapabilityControlRecord> = {}
      if (held._control !== undefined) {
        if (held._control === null || typeof held._control !== 'object' || Array.isArray(held._control)) capabilityRefusal = 'service-config-malformed:capabilityPolicies._control'
        else for (const [service, record] of Object.entries(held._control as Record<string, unknown>)) control[service] = record as CapabilityControlRecord
      }
      capabilityPolicies = { services, _control: control }
    }
  }
  return {
    config: { services: rows, ...(capabilityPolicies === undefined ? {} : { capabilityPolicies }) },
    ...(capabilityRefusal === undefined ? {} : { refusal: capabilityRefusal }),
  }
}

/** **THE POLICY'S DIGEST** — the canonical JSON, SHA-256 hex (the consumer's bridge recomputes the same bytes). */
export function capabilityPolicyDigest(policy: { readonly audience: string; readonly scope: string; readonly allowedModules: readonly string[]; readonly keyIdRef: string }): string {
  return createHash('sha256').update(capabilityPolicyCanonicalJson(policy), 'utf8').digest('hex')
}

export type Approval = 'approved' | 'disabled' | 'approval-required'

/** **THE CAPABILITY GATE'S ANSWER** (FR-FOUNDATION-01): the service-level operator policy's approval, the policy that
 *  stands, the control record, and whether the service is external (no local lifecycle). A withheld approval leaves the
 *  module active and the service stopped in `approval-required`, with the named reason. */
export interface EffectiveCapability {
  readonly approved: boolean
  readonly reason?: string
  readonly policy?: CapabilityPolicySnapshot
  readonly control?: CapabilityControlRecord
  readonly external: boolean
}

/** **ONE SERVICE'S EFFECTIVE CONFIG** — what the supervisor starts and the digest covers. `legacy` is the 0.3.x resolution
 *  (no lifecycle, no entry): ready, callable, no spawn. */
export interface EffectiveService {
  readonly name: string
  readonly module: string
  readonly mode: 'local' | 'remote'
  readonly legacy: boolean
  readonly enabled: boolean
  readonly approval: Approval
  readonly endpoint: string
  readonly lifecycle?: ModuleServiceLifecycle
  readonly pathPrefix?: string
  readonly headers?: Readonly<Record<string, string>>
  readonly auth?: { readonly header: string; readonly scheme?: string; readonly secretRef: string }
  /** **THE CAPTURE CONFIG** (`D-605`): present whenever the declaration (or override) declares one, even when the operator's
   *  `auth` is the source the door sends — the observer still runs so the log ring is scrubbed. The VALUE is never here. */
  readonly capture?: ModuleServiceCapture
  /** **THE HOST-CAPABILITY GATE** (FR-FOUNDATION-01): present only for an `auth:'host-capability'` service; the supervisor
   *  starts it only when `approved`, signs each request from the invocation context, and drives the control channel. */
  readonly capability?: EffectiveCapability
  readonly methods: ReadonlySet<ServiceMethod>
  readonly checks: readonly ServiceCheck[]
  readonly digest: string
}

export function effectiveService(
  module: string,
  declaration: ModuleServiceDeclaration,
  entry: ServiceEntry | undefined,
  capabilityPolicies?: CapabilityPolicies,
): { readonly effective?: EffectiveService; readonly refusal?: string } {
  const override = entry?.override
  // **A CAPABILITY SERVICE IS NEVER THE 0.3.x LEGACY RESOLUTION** (FR-FOUNDATION-01): the legacy arm approves by absence, and
  // a capability declaration that took it would reach its endpoint without a policy, a runtime or a signed request.
  const capabilityMode = declaration.auth === CAPABILITY_MODE
  const legacy = entry === undefined && declaration.lifecycle === undefined && !capabilityMode
  if (override !== undefined && !validOverride(override)) return { refusal: `${declaration.name}:override` }
  const mode = override?.mode ?? (declaration.lifecycle !== undefined ? 'local' : 'remote')
  const lifecycle = mode === 'local'
    ? mergeLifecycle(declaration.lifecycle, override)
    : undefined
  if (mode === 'local' && lifecycle === undefined) return { refusal: `${declaration.name}:lifecycle` }
  // **THE CAPTURE BELONGS TO THE LOCAL HALF** (`D-605`): a remote service has no child to print a credential, so a capture on
  // one is a named refusal rather than dead config. On a local service it is merged field-wise with the operator's.
  if (mode !== 'local' && (declaration.capture !== undefined || override?.capture !== undefined)) {
    return { refusal: `${declaration.name}:capture.mode` }
  }
  const capture = mode === 'local' ? mergeCapture(declaration.capture, override?.capture) : undefined
  const endpoint = override?.endpoint ?? declaration.endpoint
  const methods = new Set<ServiceMethod>((declaration.methods ?? [...SERVICE_METHODS]) as ServiceMethod[])
  if (override?.methods !== undefined) {
    for (const method of [...methods]) if (!override.methods.includes(method)) methods.delete(method)
  }
  const checks = [...(entry?.checks ?? []), ...(override?.checks ?? [])]
  const overrideAuth = override?.auth
  // **THE HOST-CAPABILITY GATE** (FR-FOUNDATION-01, `D-26`): the mode is the manifest's and is MUTUALLY EXCLUSIVE with the
  // operator's vault `auth`/override `capture`; the service-level snapshot is the one policy, the module must be in its
  // allowlist, the request's fields must equal it and its host-computed digest must agree; a service the host does not spawn
  // (external) additionally needs the control endpoint and the bridge's public key. Every miss is `approval-required` with a
  // named reason — the module stays active and the service stopped, never a start with a missing approval.
  let capability: EffectiveCapability | undefined
  if (capabilityMode) {
    if (overrideAuth !== undefined || override?.capture !== undefined) return { refusal: `${declaration.name}:auth` }
    const external = mode !== 'local'
    const request = declaration.capability
    const requestProblem = capabilityRequestProblem(request)
    const snapshot = capabilityPolicies?.services?.[declaration.name]
    const control = capabilityPolicies?._control?.[declaration.name]
    let reason: string | undefined
    if (requestProblem !== null) reason = 'policy-request'
    else if (snapshot === undefined) reason = 'policy-missing'
    else {
      const snapshotProblem = capabilitySnapshotProblem(snapshot)
      if (snapshotProblem !== null) reason = 'policy-malformed'
      else if (snapshot.policyDigest !== capabilityPolicyDigest(snapshot)) reason = 'policy-digest'
      else if (!snapshot.allowedModules.includes(module)) reason = 'module-not-allowed'
      else {
        const asked = capabilityRequestOf(request as CapabilityPolicyRequest)
        if (asked.audience !== snapshot.audience || asked.scope !== snapshot.scope || asked.keyIdRef !== snapshot.keyIdRef) reason = 'policy-mismatch'
        else if ((control?.controlPublicKeys ?? []).length === 0) reason = 'control-key'
        else if (external && (control?.controlEndpoint === undefined || (control.bridgePublicKeys ?? []).length === 0)) reason = 'control-endpoint'
      }
    }
    capability = {
      approved: reason === undefined,
      ...(reason === undefined ? {} : { reason }),
      ...(snapshot === undefined || capabilitySnapshotProblem(snapshot) !== null ? {} : { policy: snapshot }),
      ...(control === undefined ? {} : { control }),
      external,
    }
  }
  const digest = digestOf({
    module,
    service: declaration.name,
    mode,
    endpoint,
    ...(override?.pathPrefix === undefined ? {} : { pathPrefix: override.pathPrefix }),
    ...(override?.headers === undefined ? {} : { headers: sortedMap(override.headers) }),
    // **THE DIGEST COVERS THE CREDENTIAL SOURCE IN FORCE** (`D-605`): the operator's vault `auth` when it stands, else the
    // declared capture. Never both, and never a value.
    ...(overrideAuth === undefined
      ? (capture === undefined ? {} : { capture: { from: capture.from, prefix: capture.prefix, ...(capture.expect === undefined ? {} : { expect: capture.expect }), header: capture.header, ...(capture.scheme === undefined ? {} : { scheme: capture.scheme }), ...(capture.maxChars === undefined ? {} : { maxChars: capture.maxChars }) } })
      : { auth: { header: overrideAuth.header, ...(overrideAuth.scheme === undefined ? {} : { scheme: overrideAuth.scheme }), secretRef: overrideAuth.secretRef } }),
    methods: [...methods].sort(),
    ...(lifecycle === undefined ? {} : { lifecycle: normalizeLifecycle(lifecycle) }),
    checks: normalizeChecks(checks),
  })
  const enabled = legacy || entry?.enabled === true
  const approval: Approval = legacy
    ? 'approved'
    : !enabled
      ? 'disabled'
      : entry?.approved === digest ? 'approved' : 'approval-required'
  const pathPrefix = override?.pathPrefix
  const headers = override?.headers
  const auth = override?.auth
  return {
    effective: {
      name: declaration.name,
      module,
      mode,
      legacy,
      enabled,
      approval,
      endpoint,
      ...(lifecycle === undefined ? {} : { lifecycle }),
      ...(pathPrefix === undefined ? {} : { pathPrefix }),
      ...(headers === undefined ? {} : { headers: { ...headers } }),
      ...(auth === undefined ? {} : { auth: { ...auth } }),
      ...(capture === undefined ? {} : { capture: { ...capture } }),
      ...(capability === undefined ? {} : { capability }),
      methods,
      checks,
      digest,
    },
  }
}

/** **THE EXPECTED DIGEST, FOR THE OPERATOR** — logged when a service is enabled but not approved, and readable in the status. */
export function expectedDigest(module: string, declaration: ModuleServiceDeclaration, entry: ServiceEntry | undefined): string | null {
  const answer = effectiveService(module, declaration, entry)
  return answer.effective === undefined ? null : answer.effective.digest
}

function mergeLifecycle(base: ModuleServiceLifecycle | undefined, override: ServiceOverride | undefined): ModuleServiceLifecycle | undefined {
  if (base === undefined && override?.command === undefined) return undefined
  const command = override?.command ?? base?.command
  if (command === undefined) return undefined
  const args = override?.args ?? base?.args
  const cwd = override?.cwd ?? base?.cwd
  const env = override?.env ?? base?.env
  const ready = override?.ready ?? base?.ready
  const stop = override?.stop ?? base?.stop
  const restart = override?.restart ?? base?.restart
  const port = override?.port ?? base?.port
  return {
    command,
    ...(args === undefined ? {} : { args: [...args] }),
    ...(cwd === undefined ? {} : { cwd }),
    ...(env === undefined ? {} : { env: { ...env } }),
    ...(ready === undefined ? {} : { ready }),
    ...(stop === undefined ? {} : { stop }),
    ...(restart === undefined ? {} : { restart }),
    ...(port === undefined ? {} : { port }),
  }
}

const digestOf = (value: unknown): string => createHash('sha256').update(canonical(value)).digest('hex')

/** Stable JSON: object keys sorted recursively, arrays kept in order. Two equivalent configs cannot digest differently. */
function canonical(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`
  const held = value as Record<string, unknown>
  return `{${Object.keys(held).sort().map((key) => `${JSON.stringify(key)}:${canonical(held[key])}`).join(',')}}`
}

const sortedMap = (value: Readonly<Record<string, string>>): Record<string, string> =>
  Object.fromEntries(Object.keys(value).sort().map((key) => [key, value[key]]))

function normalizeLifecycle(lifecycle: ModuleServiceLifecycle): unknown {
  return {
    command: lifecycle.command,
    ...(lifecycle.args === undefined ? {} : { args: [...lifecycle.args] }),
    ...(lifecycle.cwd === undefined ? {} : { cwd: lifecycle.cwd }),
    ...(lifecycle.env === undefined ? {} : { env: sortedMap(lifecycle.env) }),
    ...(lifecycle.ready === undefined ? {} : { ready: { ...lifecycle.ready } }),
    ...(lifecycle.stop === undefined ? {} : { stop: lifecycle.stop }),
    ...(lifecycle.restart === undefined ? {} : { restart: { ...lifecycle.restart } }),
    ...(lifecycle.port === undefined ? {} : { port: { ...lifecycle.port } }),
  }
}

const normalizeChecks = (checks: readonly ServiceCheck[]): unknown[] => checks.map((check) => ({ ...check }))

/** Field-wise merge: the operator's member corrects the module's, and a field it omits stands. */
function mergeCapture(declared: ModuleServiceCapture | undefined, override: ModuleServiceCapture | undefined): ModuleServiceCapture | undefined {
  if (declared === undefined) return override === undefined ? undefined : validCapture(override)
  if (override === undefined) return validCapture(declared)
  return validCapture({ ...declared, ...override })
}

function validOverride(value: unknown): boolean {
  if (value === undefined) return true
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false
  const held = value as Record<string, unknown>
  if (held['mode'] !== undefined && held['mode'] !== 'local' && held['mode'] !== 'remote') return false
  if (held['endpoint'] !== undefined && typeof held['endpoint'] !== 'string') return false
  if (held['pathPrefix'] !== undefined && (typeof held['pathPrefix'] !== 'string' || (!held['pathPrefix'].startsWith('/')) || held['pathPrefix'].includes('..'))) return false
  if (held['headers'] !== undefined) {
    if (held['headers'] === null || typeof held['headers'] !== 'object' || Array.isArray(held['headers'])) return false
    for (const [key, item] of Object.entries(held['headers'] as Record<string, unknown>)) {
      if (!/^[A-Za-z0-9-]+$/u.test(key) || typeof item !== 'string') return false
    }
  }
  if (held['auth'] !== undefined) {
    const auth = held['auth']
    if (auth === null || typeof auth !== 'object' || Array.isArray(auth)) return false
    const a = auth as Record<string, unknown>
    if (typeof a['header'] !== 'string' || a['header'] === '') return false
    if (a['scheme'] !== undefined && typeof a['scheme'] !== 'string') return false
    if (typeof a['secretRef'] !== 'string' || a['secretRef'] === '') return false
  }
  if (held['methods'] !== undefined) {
    if (!Array.isArray(held['methods']) || !held['methods'].every((method) => SERVICE_METHODS.has(method))) return false
  }
  if (held['command'] !== undefined && (typeof held['command'] !== 'string' || !/^([/~]|[A-Za-z]:[\\\\/])/u.test(held['command']))) return false
  if (held['args'] !== undefined && (!Array.isArray(held['args']) || !held['args'].every((arg) => typeof arg === 'string'))) return false
  if (held['cwd'] !== undefined && held['cwd'] !== 'app' && held['cwd'] !== 'userData' && held['cwd'] !== 'module') return false
  if (held['env'] !== undefined) {
    if (held['env'] === null || typeof held['env'] !== 'object' || Array.isArray(held['env'])) return false
    for (const [key, item] of Object.entries(held['env'] as Record<string, unknown>)) {
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/u.test(key) || typeof item !== 'string') return false
    }
  }
  if (held['checks'] !== undefined && !validChecks(held['checks'])) return false
  if (held['capture'] !== undefined && captureProblem(held['capture']) !== null) return false
  if (held['stop'] !== undefined && held['stop'] !== 'sigterm' && held['stop'] !== 'sigkill') return false
  const restart = held['restart']
  if (restart !== undefined) {
    if (restart === null || typeof restart !== 'object' || Array.isArray(restart)) return false
    const r = restart as Record<string, unknown>
    if (typeof r['max'] !== 'number' || !Number.isInteger(r['max']) || r['max'] < 0 || r['max'] > 100) return false
    if (typeof r['backoffMs'] !== 'number' || !Number.isFinite(r['backoffMs']) || r['backoffMs'] < 0 || r['backoffMs'] > 60_000) return false
  }
  const port = held['port']
  if (port !== undefined) {
    if (port === null || typeof port !== 'object' || Array.isArray(port) || (port as Record<string, unknown>)['from'] !== 'allocated') return false
  }
  const ready = held['ready']
  if (ready !== undefined) {
    if (ready === null || typeof ready !== 'object' || Array.isArray(ready)) return false
    const r = ready as Record<string, unknown>
    if (r['probe'] !== 'http' && r['probe'] !== 'stdout') return false
    if (typeof r['timeoutMs'] !== 'number' || !Number.isFinite(r['timeoutMs']) || r['timeoutMs'] <= 0 || r['timeoutMs'] > 600_000) return false
    if (r['probe'] === 'http' && r['path'] !== undefined && typeof r['path'] !== 'string') return false
    if (r['probe'] === 'stdout' && (typeof r['expect'] !== 'string' || r['expect'] === '')) return false
    if (r['prefix'] !== undefined && typeof r['prefix'] !== 'string') return false
  }
  return true
}

function validChecks(value: unknown): readonly ServiceCheck[] | undefined {
  if (value === undefined) return undefined
  if (!Array.isArray(value)) return undefined
  const out: ServiceCheck[] = []
  for (const item of value) {
    if (item === null || typeof item !== 'object' || Array.isArray(item)) return undefined
    const check = item as Record<string, unknown>
    const path = typeof check['path'] === 'string' && check['path'] !== '' ? check['path'] : null
    if (path === null) return undefined
    if (check['kind'] === 'path') out.push({ kind: 'path', path, ...(check['mustExist'] === false ? { mustExist: false } : {}) })
    else if (check['kind'] === 'executable') out.push({ kind: 'executable', path })
    else if (check['kind'] === 'sha256' && typeof check['value'] === 'string' && /^[0-9a-f]{64}$/u.test(check['value'])) out.push({ kind: 'sha256', path, value: check['value'] })
    else return undefined
  }
  return out
}


/** **THE POLICY WRITE** (`D-601`): atomic and private, the same 0700/0600 + temp+rename shape the other operator files use. The
 *  module never writes it; the main process does, only behind the admin gate. */
export function writeServiceConfig(userDataDir: string, config: ServiceConfig): { readonly ok: true } | { readonly ok: false; readonly reason: string } {
  const path = join(userDataDir, FILE)
  try {
    mkdirSync(dirname(path), { recursive: true, mode: 0o700 })
    const temp = `${path}.${String(process.pid)}.${randomBytes(4).toString('hex')}.tmp`
    // **THE CAPABILITY POLICIES RIDE THE SAME FILE** (FR-FOUNDATION-01): the operator's service-level snapshots and the
    // control-key records are written atomically beside the per-module service entries; the module never writes either.
    const document = {
      version: 1,
      services: config.services,
      ...(config.capabilityPolicies === undefined ? {} : { capabilityPolicies: config.capabilityPolicies }),
    }
    writeFileSync(temp, `${JSON.stringify(document, null, 2)}\n`, { encoding: 'utf8', mode: 0o600 })
    renameSync(temp, path)
    return { ok: true }
  } catch (error) {
    return { ok: false, reason: error instanceof Error ? error.message : String(error) }
  }
}

export type ServicePolicyAction = 'enable' | 'disable' | 'approve'

/** **ONE OPERATOR ACT** (`D-601`): enable, disable, or approve the CURRENT effective config (which writes its digest and a
 *  display snapshot). It answers the config to write and the effective service it acted on; the caller writes and reloads. */
export function servicePolicyAction(
  config: ServiceConfig,
  module: string,
  declaration: ModuleServiceDeclaration,
  action: ServicePolicyAction,
): { readonly config: ServiceConfig; readonly effective?: EffectiveService; readonly refusal?: string } {
  const current = config.services[module]?.[declaration.name]
  const entry: ServiceEntry = current ?? {}
  if (action === 'enable' || action === 'disable') {
    const next: ServiceEntry = { ...entry, enabled: action === 'enable' }
    return {
      // **THE CAPABILITY POLICIES ARE NOT DROPPED BY A LIFECYCLE ACT** (FR-FOUNDATION-01): the config is one file, so the
      // service entry's write carries the additive key forward unchanged.
      config: { ...config, services: { ...config.services, [module]: { ...(config.services[module] ?? {}), [declaration.name]: next } } },
    }
  }
  const answer = effectiveService(module, declaration, entry)
  if (answer.effective === undefined) return { config, refusal: answer.refusal ?? 'service-config-malformed' }
  const effective = answer.effective
  const next: ServiceEntry = {
    ...entry,
    enabled: true,
    approved: effective.digest,
    snapshot: snapshotOf(effective),
  }
  return {
    config: { ...config, services: { ...config.services, [module]: { ...(config.services[module] ?? {}), [declaration.name]: next } } },
    effective,
  }
}

/** The display snapshot: the effective command/checks and the redirect, never an auth secret value. */
function snapshotOf(effective: EffectiveService): unknown {
  return {
    mode: effective.mode,
    endpoint: effective.endpoint,
    ...(effective.pathPrefix === undefined ? {} : { pathPrefix: effective.pathPrefix }),
    ...(effective.lifecycle === undefined ? {} : {
      command: effective.lifecycle.command,
      ...(effective.lifecycle.args === undefined ? {} : { args: [...effective.lifecycle.args] }),
      ...(effective.lifecycle.cwd === undefined ? {} : { cwd: effective.lifecycle.cwd }),
      ...(effective.lifecycle.ready === undefined ? {} : { ready: { ...effective.lifecycle.ready } }),
      ...(effective.lifecycle.stop === undefined ? {} : { stop: effective.lifecycle.stop }),
      ...(effective.lifecycle.restart === undefined ? {} : { restart: { ...effective.lifecycle.restart } }),
    }),
    ...(effective.auth === undefined ? {} : { auth: { header: effective.auth.header, ...(effective.auth.scheme === undefined ? {} : { scheme: effective.auth.scheme }), secretRef: effective.auth.secretRef } }),
    ...(effective.capture === undefined ? {} : { capture: { ...effective.capture } }),
    methods: [...effective.methods].sort(),
    checks: effective.checks.map((check) => ({ ...check })),
  }
}


/** **THE CAPABILITY POLICY'S ONE OPERATOR ACT** (FR-FOUNDATION-01, D-26): the panel's fields become the service's single
 *  snapshot — the host recomputes the digest, the allowlist is sorted-unique, and the provenance is the admin principal.
 *  The caller writes the file and reloads; this function touches no disk and holds no secret. */
export interface CapabilityPolicyDraft {
  readonly audience: string
  readonly scope: string
  readonly keyIdRef: string
  readonly allowedModules: readonly string[]
  readonly approvedBy: string
  readonly approvedAt: string
}

export function capabilityPolicyAction(
  config: ServiceConfig,
  service: string,
  draft: CapabilityPolicyDraft,
): { readonly config?: ServiceConfig; readonly snapshot?: CapabilityPolicySnapshot; readonly refusal?: string } {
  const allowedModules = [...new Set(draft.allowedModules)].sort()
  const snapshot: CapabilityPolicySnapshot = {
    audience: draft.audience,
    scope: draft.scope,
    keyIdRef: draft.keyIdRef,
    allowedModules,
    policyDigest: capabilityPolicyDigest({ audience: draft.audience, scope: draft.scope, allowedModules, keyIdRef: draft.keyIdRef }),
    approvedAt: draft.approvedAt,
    approvedBy: draft.approvedBy,
  }
  const problem = capabilitySnapshotProblem(snapshot)
  if (problem !== null) return { refusal: problem }
  const held = config.capabilityPolicies ?? {}
  return {
    config: {
      ...config,
      capabilityPolicies: {
        ...held,
        services: { ...(held.services ?? {}), [service]: snapshot },
        _control: { ...(held._control ?? {}) },
      },
    },
    snapshot,
  }
}

/** **ONE CONTROL KEY'S PUBLIC RECORD** (the panel's provisioning arm appends it; the private half is sealed in the vault
 *  under `control:<kid>` and never enters this file). */
export function withControlKey(config: ServiceConfig, service: string, key: CapabilityControlKey): ServiceConfig {
  const held = config.capabilityPolicies ?? {}
  const control = held._control?.[service] ?? { controlPublicKeys: [] }
  const keys = (control.controlPublicKeys ?? []).filter((row) => row.kid !== key.kid)
  return {
    ...config,
    capabilityPolicies: {
      ...held,
      services: { ...(held.services ?? {}) },
      _control: {
        ...(held._control ?? {}),
        [service]: { ...control, controlPublicKeys: [...keys, key] },
      },
    },
  }
}

/** The control key's display state (the panel's key id/state row): kid, life and provenance, never the PEM. */
export function controlKeyState(config: ServiceConfig, service: string): readonly { readonly kid: string; readonly state: 'active' | 'pending' | 'ended'; readonly notBefore: string; readonly notAfter?: string; readonly approvedBy: string }[] {
  const now = Date.now()
  return (config.capabilityPolicies?._control?.[service]?.controlPublicKeys ?? []).map((key) => {
    const before = Date.parse(key.notBefore)
    const after = key.notAfter === undefined ? Number.POSITIVE_INFINITY : Date.parse(key.notAfter)
    return {
      kid: key.kid,
      state: now < before ? 'pending' : now < after ? 'active' : 'ended',
      notBefore: key.notBefore,
      ...(key.notAfter === undefined ? {} : { notAfter: key.notAfter }),
      approvedBy: key.approvedBy,
    }
  })
}
