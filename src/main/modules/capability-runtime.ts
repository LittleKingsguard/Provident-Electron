// src/main/modules/capability-runtime.ts — **THE SERVICE-LEVEL CAPABILITY RUNTIME** (FR-FOUNDATION-01, `0.5.0`; the canonical's
// `hostCapability.serviceRuntime` as applied by D-27). A capability service is **service-scoped**: one process, one control
// connection and one key ring per service, with per-module clients reference-counted against it. The per-module supervisor
// no longer spawns a bridge of its own — it acquires a client of this runtime, and the LAST release tears the process,
// connection and ring down.
//
// WHAT THE RUNTIME OWNS. The child (or, for an external service, the control socket), the fd3/fd4 control channel, the
// in-memory capability ring, the operator-provisioned control key read, the per-request signature and the three headers
// (`Authorization`, `X-Provident-Module`, `X-Provident-Correlation`). **A REQUEST WITHOUT A LIVE INVOCATION HANDLE IS
// REFUSED BY THE HOST** (`service-invocation-required`) before a key is touched: a listener, a delivery or a client-half
// call with no window-session handle cannot reach a capability-mode service.
//
// THE POLICY IS THE SERVICE'S. Every client's effective request `{audience,scope,keyIdRef}` and digest must agree with the
// runtime's first client; a second module declaring a different endpoint/lifecycle/policy for the same service is refused
// rather than silently sharing (or opening a second) bridge.
import { spawn as nodeSpawn, type ChildProcess } from 'node:child_process'
import { createHash, verify } from 'node:crypto'
import { accessSync, constants, readFileSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { createServer } from 'node:net'
import { resolve } from 'node:path'

import { CAPABILITY_MAX_SKEW_MS, CAPABILITY_MAX_TTL_MS } from '../../shared/capability.js'
import type { Refusal, ServiceAnswer, ServiceRequest, ServiceRequestOptions, ServiceState, ServiceStateView } from '../../shared/module-contract.js'
import { SERVICE_METHODS, type CapabilityControlKey, type CapabilityControlRecord, type CapabilityPolicySnapshot } from '../../shared/types.js'
import { resolveInvocation } from './invocation.js'
import { createControlChannel, connectControlEndpoint, type ControlChannel, type ControlTransport } from './capability-control.js'
import { createCapabilityRing, signControlCapability, type CapabilityRing } from './capability-signer.js'
import type { EffectiveService } from './service-config.js'

const PORT_TOKEN = '${PORT}'
const STOP_GRACE_MS = 5_000
const READY_POLL_MS = 100
const LOG_LINES = 80
const LOG_LINE_CHARS = 2_000
const STDOUT_LINE_MAX = 65_536
const REQUEST_TIMEOUT_MS = 10_000
const BODY_LIMIT = 1024 * 1024
const RESERVED_ENV = ['PATH', 'HOME', 'TMPDIR', 'LANG', 'LC_ALL', 'TZ', 'SYSTEMROOT', 'WINDIR', 'COMSPEC'] as const
const REVOCATION_RETENTION_MS = CAPABILITY_MAX_TTL_MS + CAPABILITY_MAX_SKEW_MS

export interface CapabilityRuntimeRoots {
  readonly app: string
  readonly userData: string
}

/** One module's client registration: the supervisor's identity, its event sink and its log sink. */
export interface CapabilityRuntimeClient {
  readonly module: string
  readonly effective: EffectiveService
  readonly emit: (name: string, data?: unknown) => boolean
  readonly log: (line: string, detail?: unknown) => void
}

export interface CapabilityRuntimeOptions {
  readonly roots: CapabilityRuntimeRoots
  /** **THE OPERATOR-PROVISIONED CONTROL KEY** — the private half of one `controlPublicKeys[]` record, sealed in the vault. */
  readonly readControlKey?: (kid: string) => Promise<string | null>
  /** Test seams; absent are the real ones. */
  readonly spawnImpl?: typeof nodeSpawn
  readonly fetchImpl?: typeof fetch
  readonly stopGraceMs?: number
  readonly now?: () => number
  /** The control handshake's bound (tests shorten it). */
  readonly controlTimeoutMs?: number
}

export interface CapabilityRuntimeStatus {
  readonly state: ServiceState
  readonly endpoint?: string
  readonly pid?: number
  readonly exitCode?: number
  readonly reason?: string
  readonly logs: readonly string[]
  /** The live ring's ids, lives and PUBLIC halves; never a private key. */
  readonly keys: readonly { readonly kid: string; readonly notBefore: number; readonly notAfter?: number; readonly publicKey: string }[]
  readonly policyDigest: string
}

export interface CapabilityRuntimeHandle {
  state(): ServiceStateView
  logs(): readonly string[]
  status(): CapabilityRuntimeStatus
  request(request: ServiceRequest, options?: ServiceRequestOptions): Promise<ServiceAnswer>
  /** A policy update over the live channel; the operator's re-approval of the service's one snapshot. */
  updatePolicy(effective: EffectiveService): Promise<{ readonly ok: boolean; readonly reason?: string }>
  /** One ring rotation: provision a new kid, overlap the old one, retire it when every token it signed has expired. */
  rotate(): Promise<{ readonly ok: boolean; readonly reason?: string }>
  /** Immediate revocation of a principal/session/module/`jti`; retained through the maximum capability validity. */
  revoke(subject: { readonly kind: 'principal' | 'session' | 'module' | 'jti'; readonly value: string }, reason?: string): Promise<boolean>
  /** The client's release; the last one stops the process, the control connection and the ring. */
  release(): Promise<void>
}

export type AcquireAnswer =
  | { readonly handle: CapabilityRuntimeHandle; readonly started: Promise<void> }
  | { readonly refusal: string; readonly message: string }

/** The three request headers' names, stated once (`D-26`). The correlation is audit-only and never identity authority. */
export const CAPABILITY_MODULE_HEADER = 'x-provident-module'
export const CAPABILITY_CORRELATION_HEADER = 'x-provident-correlation'

/** The external bridge's hello signature input: one closed sentence over the service and the connection nonce. */
export const bridgeHelloInput = (service: string, connNonce: string): string => `provident-control-hello.${service}.${connNonce}`

interface ClientHeld {
  readonly emit: (name: string, data?: unknown) => boolean
  readonly log: (line: string, detail?: unknown) => void
  readonly effective: EffectiveService
  refs: number
}

interface RuntimeRecord {
  readonly service: string
  readonly options: CapabilityRuntimeOptions
  readonly spawnImpl: typeof nodeSpawn
  readonly fetchImpl: typeof fetch
  readonly now: () => number
  readonly stopGraceMs: number
  readonly effective: EffectiveService
  policy: CapabilityPolicySnapshot
  readonly control: CapabilityControlRecord
  readonly clients: Map<string, ClientHeld>
  readonly ring: CapabilityRing
  readonly logs: string[]
  readonly revocations: { readonly kind: 'principal' | 'session' | 'module' | 'jti'; readonly value: string; readonly at: string; readonly retainUntil: string; readonly reason?: string }[]
  state: ServiceState
  endpoint: string
  reason?: string
  probe?: string
  child: ChildProcess | null
  channel: ControlChannel | null
  exitCode?: number
  stopping: boolean
  readyOnce: boolean
  attempts: number
  startPromise: Promise<void> | null
  controlKid: string | null
  controlPrivateKey: string | null
  readonly controller: AbortController
}

const RUNTIMES = new Map<string, RuntimeRecord>()

const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error))
const expandHome = (path: string): string => (path === '~' ? homedir() : path.startsWith('~/') ? resolve(homedir(), path.slice(2)) : path)
const refuse = (reason: Refusal['reason'], subject: string, message: string): Refusal => ({ status: 'refused', reason, subject, message })
const policyOf = (effective: EffectiveService): CapabilityPolicySnapshot | undefined => effective.capability?.policy

const compatible = (held: EffectiveService, next: EffectiveService): boolean => {
  const a = policyOf(held)
  const b = policyOf(next)
  if (a === undefined || b === undefined) return false
  if (a.audience !== b.audience || a.scope !== b.scope || a.keyIdRef !== b.keyIdRef || a.policyDigest !== b.policyDigest) return false
  if (held.endpoint !== next.endpoint || held.mode !== next.mode) return false
  const one = held.lifecycle
  const two = next.lifecycle
  if (one === undefined || two === undefined) return one === two
  if (one.command !== two.command) return false
  return (one.args ?? []).join('\u0000') === (two.args ?? []).join('\u0000')
}

const pushLog = (runtime: RuntimeRecord, line: string): void => {
  const text = line.length > LOG_LINE_CHARS ? `${line.slice(0, LOG_LINE_CHARS)}…` : line
  runtime.logs.push(text)
  while (runtime.logs.length > LOG_LINES) runtime.logs.shift()
}

const emitAll = (runtime: RuntimeRecord, name: string, data: Record<string, unknown>): void => {
  for (const client of runtime.clients.values()) {
    try {
      client.emit(name, { service: runtime.service, ...data })
    } catch {
      // the module's listener is contained by the channel; a delivery that throws is not the runtime's failure
    }
  }
}

const logAll = (runtime: RuntimeRecord, line: string, detail?: unknown): void => {
  for (const client of runtime.clients.values()) {
    try {
      client.log(line, detail)
    } catch {
      // a log sink cannot fail the runtime
    }
  }
}

const fail = (runtime: RuntimeRecord, reason: string): void => {
  runtime.state = 'refused'
  runtime.reason = reason
  logAll(runtime, 'service-refused', { service: runtime.service, reason })
  emitAll(runtime, 'service-refused', { reason })
}

const becomeReady = (runtime: RuntimeRecord): void => {
  // **A CONTROL LOSS DURING THE READINESS WAIT IS FINAL** (`D-26`: the channel is the service's authentication path): a
  // readiness probe that lands after the close cannot turn a refused runtime ready.
  if (runtime.state === 'refused' || runtime.controller.signal.aborted) return
  runtime.state = 'ready'
  runtime.reason = undefined
  runtime.readyOnce = true
  runtime.attempts = 0
  emitAll(runtime, 'service-ready', { endpoint: runtime.endpoint })
}

/** The control record's active key, in the operator's order: a key is usable when its `notBefore` has passed and its
 *  `notAfter` has not. */
const activeControlKey = (keys: readonly CapabilityControlKey[], now: number): CapabilityControlKey | undefined =>
  // **THE NEWEST ACTIVE KEY IS THE SIGNER** (D-27): provisioning a fresh control key then reloading the runtime moves the
  // signer to it while the older key can remain in the bridge's set for its overlap.
  keys.filter((key) => {
    const before = Date.parse(key.notBefore)
    const after = key.notAfter === undefined ? Number.POSITIVE_INFINITY : Date.parse(key.notAfter)
    return Number.isFinite(before) && before <= now && now < after
  }).at(-1)

const allocatePort = (): Promise<number> => new Promise((resolvePort, rejectPort) => {
  const probe = createServer()
  probe.once('error', rejectPort)
  probe.listen(0, '127.0.0.1', () => {
    const address = probe.address()
    const held = typeof address === 'object' && address !== null ? address.port : 0
    probe.close(() => (held > 0 ? resolvePort(held) : rejectPort(new Error('no port allocated'))))
  })
})

function createRuntime(effective: EffectiveService, options: CapabilityRuntimeOptions): RuntimeRecord {
  const capability = effective.capability
  if (capability?.policy === undefined || capability.control === undefined) {
    throw new Error('a capability runtime requires the approved policy and control record')
  }
  return {
    service: effective.name,
    options,
    spawnImpl: options.spawnImpl ?? nodeSpawn,
    fetchImpl: options.fetchImpl ?? fetch,
    now: options.now ?? ((): number => Date.now()),
    stopGraceMs: options.stopGraceMs ?? STOP_GRACE_MS,
    effective,
    policy: capability.policy,
    control: capability.control,
    clients: new Map(),
    ring: createCapabilityRing({ keyIdRef: capability.policy.keyIdRef, ...(options.now === undefined ? {} : { now: options.now }) }),
    logs: [],
    revocations: [],
    state: 'starting',
    endpoint: effective.endpoint,
    child: null,
    channel: null,
    stopping: false,
    readyOnce: false,
    attempts: 0,
    startPromise: null,
    controlKid: null,
    controlPrivateKey: null,
    controller: new AbortController(),
  }
}

/** **THE CONTROL KEY'S PRIVATE HALF** — the operator's vault record, one kid at a time. */
async function loadControlKey(runtime: RuntimeRecord): Promise<boolean> {
  if (runtime.options.readControlKey === undefined) return false
  const now = runtime.now()
  for (const key of [...(runtime.control.controlPublicKeys ?? [])].reverse()) {
    if (activeControlKey([key], now) === undefined) continue
    let privateKey: string | null = null
    try {
      privateKey = await runtime.options.readControlKey(key.kid)
    } catch {
      privateKey = null
    }
    if (privateKey === null || privateKey === '') continue
    runtime.controlKid = key.kid
    runtime.controlPrivateKey = privateKey
    logAll(runtime, 'service-control-key', { service: runtime.service, kid: key.kid, op: 'load' })
    return true
  }
  return false
}

/** **THE FULL KEY/REVOCATION SNAPSHOT** after `controlAuth`: the policy, every live ring key's public half, and the retained
 *  revocations. Each frame is acked before the next is sent, so a bridge never sees a seq gap by construction. */
async function sendSnapshot(runtime: RuntimeRecord): Promise<boolean> {
  const channel = runtime.channel
  if (channel === null) return false
  const policy = runtime.policy
  const update = await channel.send({
    op: 'policyUpdate',
    policyDigest: policy.policyDigest,
    audience: policy.audience,
    scope: policy.scope,
    allowedModules: [...policy.allowedModules],
    keyIdRef: policy.keyIdRef,
  }).catch(() => null)
  if (update === null || !update.applied) return false
  for (const key of runtime.ring.snapshot(runtime.now())) {
    const answer = await channel.send({
      op: 'provisionKey',
      kid: key.kid,
      alg: 'Ed25519',
      publicKey: key.publicKey,
      notBefore: new Date(key.notBefore).toISOString(),
      ...(key.notAfter === undefined ? {} : { notAfter: new Date(key.notAfter).toISOString() }),
    }).catch(() => null)
    if (answer === null || !answer.applied) return false
  }
  for (const held of runtime.revocations) {
    const answer = await channel.send({
      op: 'revoke',
      subject: { kind: held.kind, value: held.value },
      at: held.at,
      retainUntil: held.retainUntil,
      ...(held.reason === undefined ? {} : { reason: held.reason }),
    }).catch(() => null)
    if (answer === null || !answer.applied) return false
  }
  return true
}

function controlSigner(runtime: RuntimeRecord): (connNonce: string) => ReturnType<typeof signControlCapability> {
  return (connNonce: string) => {
    if (runtime.controlKid === null || runtime.controlPrivateKey === null) {
      return { ok: false, reason: 'key', message: 'no control key is loaded' }
    }
    return signControlCapability({
      kid: runtime.controlKid,
      privateKeyPem: runtime.controlPrivateKey,
      connNonce,
      now: runtime.now(),
    })
  }
}

async function attachControl(runtime: RuntimeRecord, transport: ControlTransport): Promise<boolean> {
  const external = runtime.effective.mode !== 'local'
  const channel = createControlChannel({
    service: runtime.service,
    transport,
    signControl: controlSigner(runtime),
    ...(external
      ? {
          // **THE EXTERNAL ARM IS MUTUALLY AUTHENTICATED**: the bridge must present the operator-provisioned identity, or a
          // local impostor on the listener would receive the key/revocation snapshot.
          verifyBridge: (hello: { readonly bridgeKid?: string; readonly bridgeSignature?: string; readonly connNonce?: string }): boolean => {
            if (hello.bridgeKid === undefined || hello.bridgeSignature === undefined || hello.connNonce === undefined) return false
            const key = (runtime.control.bridgePublicKeys ?? []).find((row) => row.kid === hello.bridgeKid)
            if (key === undefined || activeControlKey([key], runtime.now()) === undefined) return false
            try {
              return verify(
                null,
                Buffer.from(bridgeHelloInput(runtime.service, hello.connNonce), 'utf8'),
                key.publicKey,
                Buffer.from(hello.bridgeSignature, 'base64url'),
              )
            } catch {
              return false
            }
          },
        }
      : {}),
    ...(runtime.options.controlTimeoutMs === undefined ? {} : { timeoutMs: runtime.options.controlTimeoutMs }),
  })
  runtime.channel = channel
  channel.onClose((reason) => {
    if (runtime.stopping) return
    if (runtime.state !== 'ready' && runtime.state !== 'starting') return
    runtime.state = 'refused'
    runtime.reason = reason
    logAll(runtime, 'service-control-lost', { service: runtime.service, reason })
    emitAll(runtime, 'service-refused', { reason })
  })
  try {
    await channel.start()
    logAll(runtime, 'service-control-auth', { service: runtime.service, kid: runtime.controlKid })
  } catch {
    return false
  }
  const snapshot = await sendSnapshot(runtime)
  if (snapshot) logAll(runtime, 'service-control-snapshot', { service: runtime.service, keys: runtime.ring.snapshot(runtime.now()).length })
  return snapshot
}

const pipeRead = (read: { on: (event: string, handler: (chunk: Buffer) => void) => void }): { onLine: (handler: (line: string) => void) => void } => ({
  onLine: (handler: (line: string) => void): void => {
    let buffer = ''
    read.on('data', (chunk: Buffer) => {
      buffer += String(chunk)
      let at = buffer.indexOf('\n')
      while (at >= 0) {
        const held = buffer.slice(0, at).replace(/\r$/u, '')
        buffer = buffer.slice(at + 1)
        if (held !== '') handler(held)
        at = buffer.indexOf('\n')
      }
    })
  },
})

/** **THE LOCALLY SPAWNED ARM**: checks, port, spawn with the fd3/fd4 control pair, logs, readiness, restart. */
async function startLocal(runtime: RuntimeRecord): Promise<boolean> {
  const effective = runtime.effective
  const lifecycle = effective.lifecycle
  if (lifecycle === undefined) {
    fail(runtime, 'service-start-failed')
    return false
  }
  for (const check of effective.checks) {
    const path = expandHome(check.path)
    try {
      if (check.kind === 'path') {
        if (check.mustExist === false) continue
        statSync(path)
      } else if (check.kind === 'executable') {
        accessSync(path, constants.X_OK)
      } else {
        const digest = createHash('sha256').update(readFileSync(path)).digest('hex')
        if (digest !== check.value) {
          fail(runtime, `service-check-failed:${check.kind}:${check.path}:digest`)
          return false
        }
      }
    } catch {
      fail(runtime, `service-check-failed:${check.kind}:${check.path}`)
      return false
    }
  }
  let port: number | null = null
  if (lifecycle.port?.from === 'allocated') {
    try {
      port = await allocatePort()
    } catch {
      fail(runtime, 'service-port-unavailable')
      return false
    }
  }
  const substitute = (text: string): string => (port === null ? text : text.replaceAll(PORT_TOKEN, String(port)))
  try {
    const parsed = new URL(substitute(effective.endpoint))
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error('protocol')
    runtime.endpoint = parsed.origin
  } catch {
    fail(runtime, 'service-start-failed')
    return false
  }
  const env: NodeJS.ProcessEnv = {}
  for (const key of RESERVED_ENV) {
    const value = process.env[key]
    if (value !== undefined) env[key] = value
  }
  for (const [key, value] of Object.entries(lifecycle.env ?? {})) {
    if ((RESERVED_ENV as readonly string[]).includes(key)) continue
    env[key] = value
  }
  if (port !== null) env['PORT'] = String(port)
  const cwd = lifecycle.cwd === 'userData'
    ? runtime.options.roots.userData
    : lifecycle.cwd === 'module'
      ? resolve(runtime.options.roots.userData, 'modules', runtime.effective.module)
      : runtime.options.roots.app
  const args = (lifecycle.args ?? []).map(substitute)
  let child: ChildProcess
  try {
    child = runtime.spawnImpl(expandHome(lifecycle.command), args, {
      cwd,
      env,
      shell: false,
      detached: process.platform !== 'win32',
      // **THE TWO CONTROL DESCRIPTORS** (`D-26`): 0 ignored, 1/2 logs, 3 host→bridge, 4 bridge→host.
      stdio: ['ignore', 'pipe', 'pipe', 'pipe', 'pipe'],
    })
  } catch (error) {
    fail(runtime, 'service-start-failed')
    logAll(runtime, 'service-start-failed', { message: messageOf(error) })
    return false
  }
  runtime.child = child
  runtime.state = 'starting'
  runtime.exitCode = undefined
  runtime.stopping = false
  const ready = lifecycle.ready
  let readySeen = false
  let readyNotify: (() => void) | null = null
  let stdoutBuffer = ''
  let overlong = false
  child.stdout?.on('data', (chunk: Buffer | string) => {
    let text = String(chunk)
    if (overlong) {
      const at = text.indexOf('\n')
      if (at < 0) return
      text = text.slice(at + 1)
      overlong = false
      pushLog(runtime, '[stdout line dropped: over the 64 KiB bound]')
    }
    stdoutBuffer += text
    let newline = stdoutBuffer.indexOf('\n')
    while (newline >= 0) {
      const raw = stdoutBuffer.slice(0, newline)
      stdoutBuffer = stdoutBuffer.slice(newline + 1)
      if (raw.length > STDOUT_LINE_MAX) pushLog(runtime, '[stdout line dropped: over the 64 KiB bound]')
      else {
        const line = raw.replace(/\r$/u, '')
        if (line !== '') {
          pushLog(runtime, line)
          if (ready?.probe === 'stdout' && line.includes(ready.expect ?? '')) {
            readySeen = true
            readyNotify?.()
          }
        }
      }
      newline = stdoutBuffer.indexOf('\n')
    }
    if (stdoutBuffer.length > STDOUT_LINE_MAX) {
      stdoutBuffer = ''
      overlong = true
    }
  })
  child.stderr?.on('data', (chunk: Buffer | string) => {
    const text = String(chunk)
    pushLog(runtime, text.length > 400 ? `${text.slice(0, 400)}…` : text)
  })
  child.once('error', (error: Error) => {
    if (runtime.stopping) return
    runtime.exitCode = undefined
    fail(runtime, 'service-start-failed')
    logAll(runtime, 'service-start-failed', { message: error.message })
  })
  child.once('exit', (code: number | null, signal: string | null) => {
    if (runtime.child === child) runtime.child = null
    runtime.channel?.close('control-pipe-closed')
    runtime.channel = null
    if (runtime.stopping) return
    runtime.exitCode = code ?? undefined
    runtime.state = 'exited'
    runtime.reason = code === null ? `signal:${String(signal)}` : `exit:${String(code)}`
    logAll(runtime, 'service-exited', { service: runtime.service, code, signal })
    emitAll(runtime, 'service-exited', { code: code === null ? undefined : code, signal: signal ?? undefined })
    const restart = lifecycle.restart
    if (restart !== undefined && restart.max > 0 && runtime.readyOnce && runtime.attempts < restart.max && !runtime.controller.signal.aborted) {
      runtime.attempts += 1
      runtime.readyOnce = false
      // **RESTART = NEW PIPES + NEW NONCE + NEW AUTH + FULL SNAPSHOT** (`D-26`): `startLocal` spawns afresh and
      // `attachControl` runs the handshake and snapshot again; no descriptor or nonce survives this exit.
      setTimeout(() => {
        if (!runtime.stopping && !runtime.controller.signal.aborted) void startLocal(runtime)
      }, Math.max(0, restart.backoffMs))
    }
  })
  const write = child.stdio[3] as unknown as { write: (text: string) => boolean; destroy: () => void; writable?: boolean } | null
  const read = child.stdio[4] as unknown as { on: (event: string, handler: (chunk: Buffer) => void) => void; destroy: () => void } | null
  if (write === null || read === null) {
    fail(runtime, 'capability-control-unavailable')
    return false
  }
  const reader = pipeRead(read)
  const channelTransport: ControlTransport = {
    send: (line: string): void => {
      if (write.writable !== false) write.write(line)
    },
    onLine: (handler: (line: string) => void): void => reader.onLine(handler),
    onClose: (handler: (reason: string) => void): void => {
      read.on('end', () => handler('control-pipe-closed'))
      read.on('close', () => handler('control-pipe-closed'))
    },
    close: (): void => {
      try { write.destroy() } catch { /* closed */ }
      try { read.destroy() } catch { /* closed */ }
    },
  }
  if (!(await attachControl(runtime, channelTransport))) {
    fail(runtime, 'capability-control-unavailable')
    await stopLocal(runtime)
    return false
  }
  if (ready !== undefined) {
    const ok = await new Promise<boolean>((resolveReady) => {
      const timer = setTimeout(() => resolveReady(false), ready.timeoutMs)
      if (ready.probe === 'http') {
        void probeHttp(runtime, ready.path ?? '/', ready.timeoutMs).then((answer) => {
          clearTimeout(timer)
          resolveReady(answer)
        })
        return
      }
      if (readySeen) {
        clearTimeout(timer)
        resolveReady(true)
        return
      }
      readyNotify = (): void => {
        readyNotify = null
        clearTimeout(timer)
        resolveReady(true)
      }
    })
    if (!ok) {
      fail(runtime, 'service-not-ready')
      await stopLocal(runtime)
      return false
    }
  }
  becomeReady(runtime)
  return true
}

/** **THE EXTERNAL ARM**: no process; the operator-configured control endpoint is a mutually authenticated loopback socket. */
async function startExternal(runtime: RuntimeRecord): Promise<boolean> {
  const endpoint = runtime.control.controlEndpoint
  if (endpoint === undefined) {
    fail(runtime, 'capability-control-unavailable')
    return false
  }
  try {
    runtime.endpoint = new URL(runtime.effective.endpoint).origin
  } catch {
    fail(runtime, 'service-start-failed')
    return false
  }
  let transport: ControlTransport
  try {
    transport = await connectControlEndpoint(endpoint, runtime.options.controlTimeoutMs ?? 10_000)
  } catch {
    fail(runtime, 'service-unreachable')
    return false
  }
  if (!(await attachControl(runtime, transport))) {
    fail(runtime, 'capability-control-unavailable')
    transport.close()
    return false
  }
  const ready = runtime.effective.lifecycle?.ready
  if (ready !== undefined && ready.probe === 'http') {
    const ok = await probeHttp(runtime, ready.path ?? '/', ready.timeoutMs)
    if (!ok) {
      runtime.state = 'unreachable'
      runtime.reason = 'service-unreachable'
      runtime.probe = ready.path ?? '/'
      runtime.channel?.close('service-unreachable')
      return false
    }
  }
  becomeReady(runtime)
  return true
}

async function probeHttp(runtime: RuntimeRecord, path: string, timeoutMs: number): Promise<boolean> {
  const deadline = runtime.now() + timeoutMs
  while (runtime.now() < deadline) {
    try {
      const response = await runtime.fetchImpl(new URL(path, runtime.endpoint), { signal: AbortSignal.timeout(Math.min(1_000, timeoutMs)) })
      if (response.ok) return true
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, READY_POLL_MS))
  }
  return false
}

async function stopLocal(runtime: RuntimeRecord): Promise<void> {
  const child = runtime.child
  if (child === null) return
  runtime.stopping = true
  const stopped = new Promise<void>((resolveStopped) => {
    const timer = setTimeout(() => {
      try {
        if (process.platform !== 'win32' && child.pid !== undefined) process.kill(-child.pid, 'SIGKILL')
        else child.kill('SIGKILL')
      } catch {
        // already gone
      }
      resolveStopped()
    }, runtime.stopGraceMs)
    child.once('exit', () => {
      clearTimeout(timer)
      resolveStopped()
    })
  })
  try {
    if (process.platform !== 'win32' && child.pid !== undefined) {
      process.kill(-child.pid, (runtime.effective.lifecycle?.stop ?? 'sigterm') === 'sigkill' ? 'SIGKILL' : 'SIGTERM')
    } else {
      child.kill((runtime.effective.lifecycle?.stop ?? 'sigterm') === 'sigkill' ? 'SIGKILL' : 'SIGTERM')
    }
  } catch {
    // already gone
  }
  await stopped
  runtime.stopping = false
  runtime.child = null
}

async function stopRuntime(runtime: RuntimeRecord): Promise<void> {
  runtime.controller.abort()
  runtime.channel?.close('control-closed')
  runtime.channel = null
  await stopLocal(runtime)
  runtime.state = 'stopped'
  RUNTIMES.delete(runtime.service)
}

async function startRuntime(runtime: RuntimeRecord): Promise<void> {
  const loaded = await loadControlKey(runtime)
  if (!loaded) {
    fail(runtime, 'capability-control-unavailable')
    logAll(runtime, 'service-capability-unavailable', { service: runtime.service, reason: 'control-key' })
    return
  }
  const ok = runtime.effective.mode === 'local' ? await startLocal(runtime) : await startExternal(runtime)
  if (!ok && runtime.state !== 'refused' && runtime.state !== 'exited' && runtime.state !== 'unreachable') fail(runtime, 'capability-control-unavailable')
}

/** **ACQUIRE ONE CLIENT** — the first call creates the service runtime; every later call joins it by name and is
 *  reference-counted. A different endpoint/lifecycle/policy for the same service is refused, never a silent second bridge. */
export function acquireCapabilityRuntime(options: CapabilityRuntimeOptions, client: CapabilityRuntimeClient): AcquireAnswer {
  const existing = RUNTIMES.get(client.effective.name)
  if (existing !== undefined) {
    if (existing.effective.mode !== client.effective.mode || !compatible(existing.effective, client.effective)) {
      return {
        refusal: 'capability-service-conflict',
        message: `the '${client.effective.name}' service is already running with another module's endpoint/lifecycle/policy`,
      }
    }
  }
  let runtime = existing
  if (runtime === undefined) {
    if (client.effective.capability?.policy === undefined || client.effective.capability.control === undefined) {
      return { refusal: 'capability-control-unavailable', message: `the '${client.effective.name}' service has no approved policy/control record` }
    }
    runtime = createRuntime(client.effective, options)
    RUNTIMES.set(client.effective.name, runtime)
  }
  const held = runtime.clients.get(client.module)
  if (held === undefined) runtime.clients.set(client.module, { emit: client.emit, log: client.log, effective: client.effective, refs: 1 })
  else held.refs += 1
  const service = runtime
  if (service.startPromise === null) service.startPromise = startRuntime(service)
  const handle: CapabilityRuntimeHandle = {
    state: (): ServiceStateView => ({
      status: service.state,
      ...(service.state === 'ready' ? { endpoint: service.endpoint } : {}),
      ...(service.exitCode === undefined ? {} : { code: service.exitCode }),
      ...(service.reason === undefined ? {} : { reason: service.reason }),
      ...(service.probe === undefined ? {} : { probe: service.probe }),
    }),
    logs: (): readonly string[] => [...service.logs],
    status: (): CapabilityRuntimeStatus => ({
      state: service.state,
      ...(service.state === 'ready' ? { endpoint: service.endpoint } : {}),
      ...(service.child?.pid === undefined ? {} : { pid: service.child.pid }),
      ...(service.exitCode === undefined ? {} : { exitCode: service.exitCode }),
      ...(service.reason === undefined ? {} : { reason: service.reason }),
      logs: [...service.logs],
      keys: service.ring.snapshot(service.now()).map((key) => ({
        kid: key.kid,
        notBefore: key.notBefore,
        ...(key.notAfter === undefined ? {} : { notAfter: key.notAfter }),
        publicKey: key.publicKey,
      })),
      policyDigest: service.policy.policyDigest,
    }),
    request: (request: ServiceRequest, options?: ServiceRequestOptions): Promise<ServiceAnswer> =>
      requestOf(service, client.module, client.effective, request, options),
    updatePolicy: async (effective: EffectiveService): Promise<{ readonly ok: boolean; readonly reason?: string }> => {
      const policy = policyOf(effective)
      if (policy === undefined) return { ok: false, reason: 'policy-missing' }
      const channel = service.channel
      if (channel === null) return { ok: false, reason: 'capability-control-unavailable' }
      const ack = await channel.send({
        op: 'policyUpdate',
        policyDigest: policy.policyDigest,
        audience: policy.audience,
        scope: policy.scope,
        allowedModules: [...policy.allowedModules],
        keyIdRef: policy.keyIdRef,
      }).catch(() => null)
      if (ack === null || !ack.applied) return { ok: false, reason: ack?.error ?? 'policy-update-refused' }
      service.policy = policy
      return { ok: true }
    },
    rotate: (): Promise<{ readonly ok: boolean; readonly reason?: string }> => rotateRuntime(service),
    revoke: (subject, reason?: string): Promise<boolean> => revokeRuntime(service, subject, reason),
    release: async (): Promise<void> => {
      const heldClient = service.clients.get(client.module)
      if (heldClient === undefined) return
      heldClient.refs -= 1
      if (heldClient.refs > 0) return
      service.clients.delete(client.module)
      // **IMMEDIATE MODULE REVOCATION** (D-22): a module that leaves has its live tokens revoked on the control channel
      // before the last client can close it.
      if (service.channel !== null && service.state === 'ready') {
        await revokeRuntime(service, { kind: 'module', value: client.module }, 'module-released').catch(() => false)
      }
      if (service.clients.size === 0) await stopRuntime(service)
    },
  }
  return { handle, started: service.startPromise }
}

/** One signed service request. */
async function requestOf(runtime: RuntimeRecord, module: string, effective: EffectiveService, request: ServiceRequest, options?: ServiceRequestOptions): Promise<ServiceAnswer> {
  if (runtime.state !== 'ready') {
    switch (runtime.state) {
      case 'starting': return refuse('service-not-ready', runtime.service, `'${runtime.service}' is starting`)
      case 'exited': return refuse('service-exited', runtime.service, `'${runtime.service}' exited (${runtime.reason ?? 'no code'})`)
      case 'refused': return refuse('service-start-failed', runtime.service, `'${runtime.service}' did not start: ${runtime.reason ?? 'refused'}`)
      case 'unreachable': return refuse('service-unreachable', runtime.service, `'${runtime.service}' is unreachable`)
      case 'approval-required': return refuse('service-approval-required', runtime.service, `'${runtime.service}' needs the operator's approval`)
      case 'stopped': return refuse('service-disabled', runtime.service, `'${runtime.service}' is not enabled by the operator`)
    }
  }
  // **THE NO-HANDLE REFUSAL** (D-21/D-26): the host never signs without a live invocation of THIS module.
  const invocation = resolveInvocation(options?.invocation, module)
  if (invocation === null) {
    return refuse('service-invocation-required', runtime.service, `'${runtime.service}' needs an active invocation handle of '${module}'`)
  }
  if (!SERVICE_METHODS.has(request.method) || !effective.methods.has(request.method)) {
    return refuse('service-method-refused', `${runtime.service}:${String(request.method)}`, `'${runtime.service}' does not declare that method`)
  }
  if (typeof request.path !== 'string' || request.path === '' || request.path.startsWith('//') || /^[a-z][a-z0-9+.-]*:/i.test(request.path)) {
    return refuse('service-path-refused', runtime.service, 'a path is RELATIVE to the declared endpoint and names no host')
  }
  let url: URL
  try {
    const prefix = effective.pathPrefix ?? ''
    const joined = prefix === '' ? request.path : `${prefix}${request.path.startsWith('/') ? '' : '/'}${request.path}`
    url = new URL(joined, runtime.endpoint)
  } catch {
    return refuse('service-path-refused', runtime.service, 'the path does not join the effective endpoint')
  }
  if (url.origin !== new URL(runtime.endpoint).origin) {
    return refuse('service-path-refused', runtime.service, 'the path would leave the effective endpoint’s origin')
  }
  const issued = runtime.ring.issue({
    module,
    invocation,
    audience: runtime.policy.audience,
    scope: runtime.policy.scope,
    now: runtime.now(),
  })
  if (!issued.ok) return refuse('service-auth-unavailable', runtime.service, `'${runtime.service}' could not be signed: ${issued.message}`)
  const headers: Record<string, string> = {
    ...(effective.headers ?? {}),
    authorization: `Bearer ${issued.token}`,
    [CAPABILITY_MODULE_HEADER]: module,
    [CAPABILITY_CORRELATION_HEADER]: invocation.correlationId,
  }
  if (request.body !== undefined) headers['content-type'] = 'text/plain'
  const signal = AbortSignal.any([runtime.controller.signal, AbortSignal.timeout(REQUEST_TIMEOUT_MS)])
  try {
    const response = await runtime.fetchImpl(url, {
      method: request.method,
      signal,
      redirect: 'manual',
      headers,
      ...(request.body === undefined ? {} : { body: request.body }),
    })
    if (response.status >= 300 && response.status < 400) {
      return refuse('service-unreachable', runtime.service, `'${runtime.service}' answered a redirect (${response.status}); the host follows none`)
    }
    const text = await response.text()
    if (text.length > BODY_LIMIT) return refuse('service-body-refused', runtime.service, `'${runtime.service}' answered more than ${BODY_LIMIT} characters`)
    // **A 401 IS THE SERVICE'S ANSWER** (`D-26`): the host does not translate it; the consumer maps it to `Unauthenticated`.
    return { status: 'answered', code: response.status, body: text }
  } catch (error) {
    if (runtime.controller.signal.aborted || runtime.state !== 'ready') {
      return refuse('service-aborted', runtime.service, `'${runtime.service}' was aborted`)
    }
    const named = error instanceof Error ? error.name : ''
    if (named === 'TimeoutError' || named === 'AbortError') return refuse('service-timeout', runtime.service, `'${runtime.service}' did not answer within ${REQUEST_TIMEOUT_MS} ms`)
    return refuse('service-unreachable', runtime.service, `'${runtime.service}' could not be reached: ${messageOf(error)}`)
  }
}

async function rotateRuntime(runtime: RuntimeRecord): Promise<{ readonly ok: boolean; readonly reason?: string }> {
  const channel = runtime.channel
  if (channel === null) return { ok: false, reason: 'capability-control-unavailable' }
  const older = runtime.ring.snapshot(runtime.now())
  const fresh = runtime.ring.provision(runtime.now())
  logAll(runtime, 'service-control-key', { service: runtime.service, kid: fresh.kid, op: 'provision' })
  const provisioned = await channel.send({
    op: 'provisionKey',
    kid: fresh.kid,
    alg: 'Ed25519',
    publicKey: fresh.publicKey,
    notBefore: new Date(fresh.notBefore).toISOString(),
  }).catch(() => null)
  if (provisioned === null || !provisioned.applied) return { ok: false, reason: provisioned?.error ?? 'provision-refused' }
  const overlapUntil = runtime.now() + REVOCATION_RETENTION_MS
  for (const key of older) {
    runtime.ring.overlap(key.kid, overlapUntil)
    logAll(runtime, 'service-control-key', { service: runtime.service, kid: key.kid, op: 'overlap' })
    const overlapped = await channel.send({ op: 'overlapKey', kid: key.kid, overlapUntil: new Date(overlapUntil).toISOString() }).catch(() => null)
    if (overlapped === null || !overlapped.applied) return { ok: false, reason: overlapped?.error ?? 'overlap-refused' }
  }
  // The old kid is retired only after every token it signed has expired (`MAX_CAPABILITY_TTL_MS` + skew).
  const timer = setTimeout(() => {
    for (const key of older) {
      runtime.ring.retire(key.kid)
      void runtime.channel?.send({ op: 'retireKey', kid: key.kid }).catch(() => undefined)
    }
  }, REVOCATION_RETENTION_MS)
  timer.unref?.()
  return { ok: true }
}

async function revokeRuntime(
  runtime: RuntimeRecord,
  subject: { readonly kind: 'principal' | 'session' | 'module' | 'jti'; readonly value: string },
  reason?: string,
): Promise<boolean> {
  const at = new Date(runtime.now()).toISOString()
  const retainUntil = new Date(runtime.now() + REVOCATION_RETENTION_MS).toISOString()
  const held = { kind: subject.kind, value: subject.value, at, retainUntil, ...(reason === undefined ? {} : { reason }) }
  runtime.revocations.push(held)
  logAll(runtime, 'service-control-revoke', { service: runtime.service, kind: held.kind })
  const channel = runtime.channel
  if (channel === null) return false
  const ack = await channel.send({
    op: 'revoke',
    subject: { kind: held.kind, value: held.value },
    at,
    retainUntil,
    ...(reason === undefined ? {} : { reason }),
  }).catch(() => null)
  return ack?.applied === true
}

/** **THE PANEL'S RING ROTATION** (`D-132`): the service's runtime is looked up by its service name and a fresh kid is
 *  provisioned/overlapped on its live control channel. A service with no live runtime answers `runtime-unavailable`; no
 *  process is started and no control key is touched. */
export async function rotateCapabilityKey(service: string): Promise<{ readonly ok: boolean; readonly reason?: string }> {
  const runtime = RUNTIMES.get(service)
  if (runtime === undefined) return { ok: false, reason: 'runtime-unavailable' }
  return rotateRuntime(runtime)
}

/** **ONE SUBJECT'S REVOCATION ACROSS EVERY LIVE SERVICE** (D-22/D-26): a window session that ends (logout or a new sign-in)
 *  is revoked on every service's control channel before its tokens can expire. Returns the number of live runtimes that
 *  acked the frame; zero services is zero, not an error. */
export async function revokeCapabilitySubject(
  subject: { readonly kind: 'principal' | 'session' | 'module' | 'jti'; readonly value: string },
  reason?: string,
): Promise<number> {
  let acked = 0
  for (const runtime of [...RUNTIMES.values()]) {
    if (await revokeRuntime(runtime, subject, reason).catch(() => false)) acked += 1
  }
  return acked
}

/** Every live service runtime's status (the operator's read fans out over the registry, one row per service). */
export function capabilityRuntimeStatus(): readonly {
  readonly service: string
  readonly state: ServiceState
  readonly endpoint?: string
  readonly pid?: number
  readonly reason?: string
  readonly clients: readonly string[]
  readonly keys: readonly { readonly kid: string; readonly notBefore: number; readonly notAfter?: number; readonly publicKey: string }[]
  readonly logs: readonly string[]
}[] {
  return [...RUNTIMES.values()].map((runtime) => ({
    service: runtime.service,
    state: runtime.state,
    ...(runtime.state === 'ready' ? { endpoint: runtime.endpoint } : {}),
    ...(runtime.child?.pid === undefined ? {} : { pid: runtime.child.pid }),
    ...(runtime.reason === undefined ? {} : { reason: runtime.reason }),
    clients: [...runtime.clients.keys()],
    keys: runtime.ring.snapshot(runtime.now()).map((key) => ({
      kid: key.kid,
      notBefore: key.notBefore,
      ...(key.notAfter === undefined ? {} : { notAfter: key.notAfter }),
      publicKey: key.publicKey,
    })),
    logs: [...runtime.logs],
  }))
}

/** A type-only reference kept for this module's readers: the effective service carries the policy/control the runtime read. */
export type { EffectiveService }
