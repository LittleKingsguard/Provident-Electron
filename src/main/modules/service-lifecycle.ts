// src/main/modules/service-lifecycle.ts — **THE SERVICE SUPERVISOR** (`D-599`, FR-25): the host starts what the manifest
// declares, waits for it, supervises it and stops it, and the module's `ctx.service` is the same door it always was.
//
// THE SHAPE. A declaration with no lifecycle and no operator entry is the 0.3.x resolution (endpoint + methods, ready, no
// spawn). A lifecycle is started only when the operator enabled it AND approved the effective-config digest
// (`provident-services.json`); a mismatch is `approval-required` — the module activates, the service stays stopped, and the
// expected digest is logged. The override can replace the lifecycle, add checks, or REDIRECT the service to a remote
// endpoint (no spawn). The request path keeps the door's existing bounds: relative paths, no redirects, the origin check
// against the EFFECTIVE endpoint, the body/timeout bounds, and the host-injected auth from the vault.
import { spawn as nodeSpawn, type ChildProcess } from 'node:child_process'
import { createHash } from 'node:crypto'
import { accessSync, constants, readFileSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { createServer } from 'node:net'
import { isAbsolute, resolve } from 'node:path'

import type {
  Refusal,
  ServiceAnswer,
  ServiceHandle,
  ServiceRequest,
  ServiceState,
  ServiceStateView,
} from '../../shared/module-contract.js'
import type { ServiceTable } from './services.js'
import { SERVICE_METHODS } from '../../shared/types.js'
import type { ModuleCapabilities, ModuleServiceCapture, ModuleServiceDeclaration, ModuleServiceLifecycle, ServiceStatusRecord } from '../../shared/types.js'
import { controlKeyState, effectiveService, type EffectiveService, type ServiceConfig, type ServiceEntry } from './service-config.js'
import { acquireCapabilityRuntime, type CapabilityRuntimeHandle } from './capability-runtime.js'

/** The port token the lifecycle substitutes (`D-599`). */
const PORT_TOKEN = '${PORT}'
const STOP_GRACE_MS = 5_000
const STABLE_RESET_MS = 30_000
const READY_POLL_MS = 100
const LOG_LINES = 80
const LOG_LINE_CHARS = 2_000
/** **THE STDOUT LINE'S BOUND** (`D-605`): a credential is a short framed value, so a line past 64 KiB is not read at all —
 *  neither by the capture nor by the readiness watcher — and the rest of it is discarded until its newline. */
const STDOUT_LINE_MAX = 65_536

/** **THE HOST'S ENV BASE** (`D-596`'s security ask): the child inherits only these keys from the app; a manifest cannot
 *  override them; the declared env merges over the rest. `PORT` is added for an allocated port. */
const RESERVED_ENV = ['PATH', 'HOME', 'TMPDIR', 'LANG', 'LC_ALL', 'TZ', 'SYSTEMROOT', 'WINDIR', 'COMSPEC'] as const

export interface ServiceRoots {
  readonly app: string
  readonly userData: string
}

export type ServiceStatusRow = ServiceStatusRecord

/** Every live supervisor's rows, for the operator's status read (no token, no secret, bounded logs). */
export function serviceStatus(): readonly ServiceStatusRecord[] {
  return [...LIVE].flatMap((supervisor) => supervisor.status())
}

export interface ServiceSupervisorOptions {
  readonly module: string
  readonly capabilities: ModuleCapabilities | undefined
  readonly config: ServiceConfig | undefined
  readonly roots: ServiceRoots
  /** The module's own event bus (`host.events.emit`), so `service-ready` reaches only the declaring module. */
  readonly emit: (name: string, data?: unknown) => boolean
  readonly log: (line: string, detail?: unknown) => void
  /** The vault read for an override's `auth.secretRef`. Absent answers `service-auth-unavailable`. */
  readonly readSecret?: (key: string) => Promise<string | null>
  /** Test seams: the process factory and the HTTP fetch; absent are the real ones. */
  readonly spawnImpl?: typeof nodeSpawn
  readonly fetchImpl?: typeof fetch
  readonly stopGraceMs?: number
  /** **THE OPERATOR-PROVISIONED CONTROL KEY'S PRIVATE HALF** (FR-FOUNDATION-01): the service-level runtime signs its
   *  `controlAuth` with it; absent answers `capability-control-unavailable` and no bridge is spawned. */
  readonly readControlKey?: (kid: string) => Promise<string | null>
}

export interface ServiceSupervisor extends ServiceTable {
  state(name: string): ServiceStateView
  startAll(): Promise<void>
  stopAll(): Promise<void>
  /** Re-read the operator policy: stop, rebuild and start the newly approved set (the module stays active). */
  reload(config: ServiceConfig): Promise<void>
  status(): readonly ServiceStatusRow[]
}

interface ServiceRecord {
  readonly effective: EffectiveService
  state: ServiceState
  endpoint: string
  token?: string
  child: ChildProcess | null
  exitCode?: number
  reason?: string
  probe?: string
  readonly logs: string[]
  attempts: number
  stopping: boolean
  startedAt: number
  readonly controller: AbortController
  readyWaiter: (() => void) | null
  readyRejecter: ((error: Error) => void) | null
  readyLine: ((line: string) => void) | null
  /** **THE CAPTURE'S PERMANENT OBSERVER** (`D-605`): armed for the child's life, independent of readiness. */
  captureLine: ((line: string) => void) | null
  stdoutBuffer: string
  /** A line over the bound was dropped and the rest of it is being discarded (`D-605`). */
  stdoutOverlong: boolean
  /** **THE SERVICE-LEVEL RUNTIME'S CLIENT** (FR-FOUNDATION-01, D-27): present only for an approved capability service;
   *  the process/control/ring belong to the runtime and this record is one reference-counted client of it. */
  runtime?: CapabilityRuntimeHandle
}

/** Every live supervisor, so the app's quit hook can stop every child (the activation's withdraw covers the rest). */
const LIVE = new Set<ServiceSupervisor>()

/** Stop every live supervisor, bounded and parallel. Called by main's quit hook. */
export async function stopAllServices(): Promise<void> {
  const all = [...LIVE]
  await Promise.all(all.map((supervisor) => supervisor.stopAll()))
}

/** **THE POLICY RE-READ** (`D-601`): every live supervisor rebuilds from the newly written policy; the modules stay active and
 *  a newly approved service starts, a disabled one stops. */
export async function refreshServicePolicy(config: ServiceConfig): Promise<void> {
  await Promise.all([...LIVE].map((supervisor) => supervisor.reload(config)))
}

const refuse = (reason: Refusal['reason'], subject: string, message: string): Refusal => ({
  status: 'refused',
  reason,
  subject,
  message,
})

const expandHome = (path: string): string => (path === '~' ? homedir() : path.startsWith('~/') ? resolve(homedir(), path.slice(2)) : path)

const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error))

export function createServiceSupervisor(options: ServiceSupervisorOptions): ServiceSupervisor {
  let policy: ServiceConfig = options.config ?? { services: {} }
  const declarations = options.capabilities?.services ?? []
  const records = new Map<string, ServiceRecord>()
  const spawnImpl = options.spawnImpl ?? nodeSpawn
  const fetchImpl = options.fetchImpl ?? fetch
  const stopGraceMs = options.stopGraceMs ?? STOP_GRACE_MS
  const controller = new AbortController()

  /** **THE RECORD SET FROM THE CURRENT POLICY** (`D-601`): the one build, used at construction and by `reload`. */
  const buildRecords = (): void => {
    const entries: Readonly<Record<string, ServiceEntry>> = policy.services[options.module] ?? {}
    records.clear()
    for (const declaration of declarations) {
      const entry = entries[declaration.name]
      const answer = effectiveService(options.module, declaration, entry, policy.capabilityPolicies)
      if (answer.effective === undefined) {
        options.log('service-config-refused', { module: options.module, service: declaration.name, reason: answer.refusal })
        continue
      }
      const effective = answer.effective
      const record: ServiceRecord = {
        effective,
        state: effective.legacy ? 'ready'
          : !effective.enabled ? 'stopped'
            : effective.approval === 'approval-required' || (effective.capability !== undefined && !effective.capability.approved) ? 'approval-required'
              : 'starting',
        endpoint: effective.endpoint,
        child: null,
        logs: [],
        attempts: 0,
        stopping: false,
        startedAt: 0,
        controller: new AbortController(),
        readyWaiter: null,
        readyRejecter: null,
        readyLine: null,
        captureLine: null,
        stdoutBuffer: '',
        stdoutOverlong: false,
      }
      if (effective.approval === 'approval-required') {
        options.log('service-approval-required', {
          module: options.module,
          service: declaration.name,
          digest: effective.digest,
          message: 'the effective service config is not approved; add "approved": "<digest>" to provident-services.json',
        })
      }
      // **THE CAPABILITY POLICY'S OWN APPROVAL** (FR-FOUNDATION-01): the service-level operator snapshot gates the start;
      // a miss is named with its reason (`policy-missing`, `policy-digest`, `module-not-allowed`, …) and never starts.
      if (effective.capability !== undefined && !effective.capability.approved) {
        options.log('service-capability-approval-required', {
          module: options.module,
          service: declaration.name,
          reason: effective.capability.reason ?? 'policy',
          message: 'the service-level capability policy is not approved for this module/service',
        })
      }
      records.set(declaration.name, record)
    }
  }
  buildRecords()

  /** **THE OPERATOR ROW AS THE MODULE'S OWN EVENT** (`FR-26`'s state arm, `D-626`): every `service-*` transition is followed
   *  by `service-status` carrying the SAME bounded row the operator reads (state, endpoint, pid/exit, digest, approval and
   *  the token-redacted log ring). It is the declaring module's own bus, not the isolated operator panel; a captured token is
   *  never in it. A late-bound supervisor avoids the declaration's TDZ. */
  let supervisorRef: ServiceSupervisor | null = null
  const emitStatus = (record: ServiceRecord): void => {
    const row = supervisorRef?.status().find((held) => held.service === record.effective.name)
    if (row === undefined) return
    try {
      options.emit('service-status', row)
    } catch {
      // a status delivery that throws is contained like every other module event
    }
  }
  const emit = (record: ServiceRecord, name: 'service-ready' | 'service-exited' | 'service-stopped' | 'service-refused', data: Record<string, unknown>): void => {
    try {
      options.emit(name, { service: record.effective.name, ...data })
    } catch {
      // the module's own listener is contained by the channel; a delivery that throws is not the supervisor's failure
    }
    emitStatus(record)
  }

  const pushLog = (record: ServiceRecord, line: string): void => {
    // **THE READY TOKEN IS NEVER LOGGED** (`D-599`): once captured, every line carrying it is scrubbed; the token itself is
    // never in the ring, the status or an event.
    const redacted = record.token === undefined ? line : line.split(record.token).join('[redacted]')
    const text = redacted.length > LOG_LINE_CHARS ? `${redacted.slice(0, LOG_LINE_CHARS)}…` : redacted
    record.logs.push(text)
    while (record.logs.length > LOG_LINES) record.logs.shift()
  }

  /** **THE SINGLE STDOUT LINE PARSER, CAPTURE FIRST** (`D-605`): the credential is captured BEFORE the line is logged, so the
   *  ring's first copy is already redacted; the readiness watcher then reads the same line. A line over the bound is
   *  dropped whole — a credential is never a partial read — and the rest of that line is discarded until its newline. */
  const onStdout = (record: ServiceRecord, chunk: Buffer | string): void => {
    let text = String(chunk)
    if (record.stdoutOverlong) {
      const at = text.indexOf('\n')
      if (at < 0) return
      text = text.slice(at + 1)
      record.stdoutOverlong = false
      pushLog(record, '[stdout line dropped: over the 64 KiB bound]')
    }
    record.stdoutBuffer += text
    let newline = record.stdoutBuffer.indexOf('\n')
    while (newline >= 0) {
      const raw = record.stdoutBuffer.slice(0, newline)
      record.stdoutBuffer = record.stdoutBuffer.slice(newline + 1)
      if (raw.length > STDOUT_LINE_MAX) {
        pushLog(record, '[stdout line dropped: over the 64 KiB bound]')
      } else {
        const line = raw.replace(/\r$/u, '')
        if (line !== '') {
          record.captureLine?.(line)
          pushLog(record, line)
          record.readyLine?.(line)
        }
      }
      newline = record.stdoutBuffer.indexOf('\n')
    }
    if (record.stdoutBuffer.length > STDOUT_LINE_MAX) {
      record.stdoutBuffer = ''
      record.stdoutOverlong = true
    }
  }

  /** The command's cwd, from the closed set. `module` is the module's own data directory under `userData`. */
  const cwdOf = (record: ServiceRecord): string => {
    const cwd = record.effective.lifecycle?.cwd ?? 'app'
    if (cwd === 'app') return options.roots.app
    if (cwd === 'userData') return options.roots.userData
    return resolve(options.roots.userData, 'modules', options.module)
  }

  /** The reserved base plus the declared env; a declared reserved key is ignored, never applied. `PORT` is added last. */
  const envOf = (record: ServiceRecord, port: number | null): NodeJS.ProcessEnv => {
    const env: NodeJS.ProcessEnv = {}
    for (const key of RESERVED_ENV) {
      const value = process.env[key]
      if (value !== undefined) env[key] = value
    }
    for (const [key, value] of Object.entries(record.effective.lifecycle?.env ?? {})) {
      if ((RESERVED_ENV as readonly string[]).includes(key)) continue
      env[key] = value
    }
    if (port !== null) env['PORT'] = String(port)
    return env
  }

  const substitute = (text: string, port: number): string => text.replaceAll(PORT_TOKEN, String(port))

  const allocatePort = (): Promise<number> => new Promise((resolvePort, rejectPort) => {
    const probe = createServer()
    probe.once('error', rejectPort)
    probe.listen(0, '127.0.0.1', () => {
      const address = probe.address()
      const held = typeof address === 'object' && address !== null ? address.port : 0
      probe.close(() => (held > 0 ? resolvePort(held) : rejectPort(new Error('no port allocated'))))
    })
  })

  const runChecks = async (record: ServiceRecord): Promise<string | null> => {
    for (const check of record.effective.checks) {
      const path = expandHome(check.path)
      try {
        if (check.kind === 'path') {
          if (check.mustExist === false) continue
          statSync(path)
        } else if (check.kind === 'executable') {
          accessSync(path, constants.X_OK)
        } else {
          const digest = createHash('sha256').update(readFileSync(path)).digest('hex')
          if (digest !== check.value) return `${check.kind}:${check.path}:digest`
        }
      } catch {
        return `${check.kind}:${check.path}`
      }
    }
    return null
  }

  const fail = (record: ServiceRecord, reason: string): void => {
    record.state = 'refused'
    record.reason = reason
    options.log('service-refused', { module: options.module, service: record.effective.name, reason })
    emit(record, 'service-refused', { reason })
    record.readyRejecter?.(new Error(reason))
  }

  const becomeReady = (record: ServiceRecord): void => {
    record.state = 'ready'
    record.reason = undefined
    emit(record, 'service-ready', { endpoint: record.endpoint })
    record.readyWaiter?.()
  }

  /** **THE REMOTE ARM**: no process. An optional probe decides `ready` vs `unreachable`; no probe is ready at once. */
  const startRemote = async (record: ServiceRecord): Promise<void> => {
    const ready = record.effective.lifecycle?.ready
    if (ready === undefined) {
      becomeReady(record)
      return
    }
    const ok = await probeHttp(record, ready.path ?? '/', ready.timeoutMs)
    if (ok) becomeReady(record)
    else {
      record.state = 'unreachable'
      record.probe = ready.path ?? '/'
      emit(record, 'service-refused', { reason: 'service-unreachable', probe: record.probe })
    }
  }

  const probeHttp = async (record: ServiceRecord, path: string, timeoutMs: number): Promise<boolean> => {
    const deadline = Date.now() + timeoutMs
    while (Date.now() < deadline) {
      try {
        const response = await fetchImpl(new URL(path, record.endpoint), { signal: AbortSignal.timeout(Math.min(1_000, timeoutMs)) })
        if (response.ok) return true
      } catch {
        // not up yet
      }
      await new Promise((r) => setTimeout(r, READY_POLL_MS))
    }
    return false
  }

  /** **THE CREDENTIAL'S PERMANENT OBSERVER** (`D-605`, FR-27): it runs for the child's whole life, independent of the
   *  readiness probe, matches the optional `expect` and the `prefix`, takes the rest of the line (trimmed), bounds it by
   *  `maxChars`, and scrubs every occurrence already in the ring. The value is never logged, emitted or read by a status. */
  const captureWatcher = (record: ServiceRecord, capture: ModuleServiceCapture): ((line: string) => void) => {
    const expect = capture.expect ?? ''
    const maxChars = capture.maxChars ?? 4096
    return (line: string): void => {
      if (!line.includes(expect)) return
      const at = line.indexOf(capture.prefix)
      if (at < 0) return
      const value = line.slice(at + capture.prefix.length).trim()
      if (value === '' || value.length > maxChars) return
      record.token = value
      for (let i = 0; i < record.logs.length; i += 1) record.logs[i] = record.logs[i].split(value).join('[redacted]')
    }
  }

  /** **THE LOCAL ARM**: checks, port, spawn, readiness. A failed start stops the child and refuses by name. */
  const startLocal = async (record: ServiceRecord): Promise<void> => {
    const lifecycle = record.effective.lifecycle
    if (lifecycle === undefined) {
      fail(record, 'service-start-failed')
      return
    }
    const checkFailure = await runChecks(record)
    if (checkFailure !== null) {
      fail(record, `service-check-failed:${checkFailure}`)
      return
    }
    let port: number | null = null
    if (lifecycle.port?.from === 'allocated') {
      try {
        port = await allocatePort()
      } catch {
        record.state = 'refused'
        record.reason = 'service-port-unavailable'
        options.log('service-port-unavailable', { module: options.module, service: record.effective.name })
        emit(record, 'service-refused', { reason: 'service-port-unavailable' })
        return
      }
    }
    const endpoint = port === null ? record.effective.endpoint : substitute(record.effective.endpoint, port)
    try {
      const parsed = new URL(endpoint)
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error('protocol')
      record.endpoint = parsed.origin
    } catch {
      record.state = 'refused'
      record.reason = 'service-start-failed'
      emit(record, 'service-refused', { reason: 'service-start-failed' })
      return
    }
    const command = expandHome(lifecycle.command)
    const args = (lifecycle.args ?? []).map((arg) => (port === null ? arg : substitute(arg, port)))
    record.startedAt = Date.now()
    // **EVERY START RE-CAPTURES** (`D-605`): a previous child's credential never survives a restart, and the observer is
    // armed before the spawn so the child's first line is seen.
    record.token = undefined
    const capture = record.effective.capture
    record.captureLine = capture === undefined ? null : captureWatcher(record, capture)
    let child: ChildProcess
    try {
      child = spawnImpl(command, args, {
        cwd: cwdOf(record),
        env: envOf(record, port),
        shell: false,
        detached: process.platform !== 'win32',
        stdio: ['ignore', 'pipe', 'pipe'],
      })
    } catch (error) {
      record.state = 'refused'
      record.reason = 'service-start-failed'
      options.log('service-start-failed', { module: options.module, service: record.effective.name, message: messageOf(error) })
      emit(record, 'service-refused', { reason: 'service-start-failed' })
      return
    }
    record.child = child
    record.state = 'starting'
    child.stdout?.on('data', (chunk: Buffer | string) => onStdout(record, chunk))
    child.stderr?.on('data', (chunk: Buffer | string) => {
      const text = String(chunk)
      pushLog(record, text.length > 400 ? `${text.slice(0, 400)}…` : text)
    })
    child.once('error', (error: Error) => {
      record.exitCode = undefined
      record.state = 'refused'
      record.reason = 'service-start-failed'
      options.log('service-start-failed', { module: options.module, service: record.effective.name, message: error.message })
      emit(record, 'service-refused', { reason: 'service-start-failed' })
    })
    child.once('exit', (code: number | null, signal: string | null) => {
      record.child = null
      if (record.stopping) return
      record.exitCode = code ?? undefined
      record.state = 'exited'
      record.reason = code === null ? `signal:${String(signal)}` : `exit:${String(code)}`
      options.log('service-exited', { module: options.module, service: record.effective.name, code, signal })
      emit(record, 'service-exited', { code: code === null ? undefined : code, signal: signal ?? undefined })
      const restart = record.effective.lifecycle?.restart
      if (restart !== undefined && restart.max > 0 && record.attempts < restart.max && record.effective.mode === 'local') {
        record.attempts += 1
        setTimeout(() => { if (!record.stopping && !controller.signal.aborted) void startLocal(record) }, Math.max(0, restart.backoffMs))
      }
    })
    const ready = lifecycle.ready
    if (ready === undefined) {
      becomeReady(record)
      return
    }
    const readyPromise = new Promise<boolean>((resolveReady) => {
      record.readyWaiter = () => resolveReady(true)
      record.readyRejecter = () => resolveReady(false)
      if (ready.probe === 'stdout') {
        const expect = ready.expect ?? ''
        const prefix = ready.prefix
        const watch = (line: string): void => {
          if (!line.includes(expect)) return
          if (prefix !== undefined) {
            const at = line.indexOf(prefix)
            // **THE CAPTURE OWNS THE TOKEN WHEN IT IS DECLARED** (`D-605`): a readiness prefix is a readiness marker, not a
            // second credential. Without a `capture` the 0.4.0 coupling stands (the prefix frames the token).
            if (at >= 0 && record.effective.capture === undefined) {
              record.token = line.slice(at + prefix.length).trim()
              // Scrub the already-buffered copy: the token was captured after the line was logged.
              const token = record.token
              if (token !== '') {
                for (let i = 0; i < record.logs.length; i += 1) record.logs[i] = record.logs[i].split(token).join('[redacted]')
              }
            }
          }
          record.readyLine = null
          record.readyWaiter?.()
        }
        record.readyLine = watch
        // Re-scan the lines already buffered (a fast child may print before this watcher is armed).
        for (const line of [...record.logs]) watch(line)
      } else {
        void probeHttp(record, ready.path ?? '/', ready.timeoutMs).then((ok) => { if (ok) record.readyWaiter?.() })
      }
    })
    const timer = setTimeout(() => record.readyRejecter?.(new Error('ready-timeout')), ready.timeoutMs)
    void readyPromise.then(() => clearTimeout(timer), () => clearTimeout(timer))
    const ok = await readyPromise
    if (ok) {
      becomeReady(record)
      setTimeout(() => { record.attempts = 0 }, STABLE_RESET_MS)
      return
    }
    if (String(record.state) === 'refused' || String(record.state) === 'exited') return
    record.probe = ready.probe === 'http' ? (ready.path ?? '/') : (ready.expect ?? '')
    // **A BOUNDED PORT RETRY** (`D-599`, FR-25): a child that cannot bind an allocated port may stay alive and never answer
    // the probe. When the lifecycle declares a restart budget, stop it and try a fresh port inside that budget; the last
    // attempt is the named refusal.
    const restart = lifecycle.restart
    if (port !== null && restart !== undefined && record.attempts < restart.max) {
      record.attempts += 1
      await stopRecord(record, true)
      record.state = 'starting'
      setTimeout(() => { if (!record.stopping && !controller.signal.aborted) void startLocal(record) }, Math.max(0, restart.backoffMs))
      return
    }
    fail(record, 'service-not-ready')
    await stopRecord(record, true)
    record.state = 'refused'
  }

  const kill = (record: ServiceRecord, signal: NodeJS.Signals): void => {
    const child = record.child
    if (child === null || child.pid === undefined) return
    try {
      if (process.platform !== 'win32') process.kill(-child.pid, signal)
      else child.kill(signal)
    } catch {
      try { child.kill(signal) } catch { /* already gone */ }
    }
  }

  /** **A STOPPED CHILD'S CREDENTIAL DIES WITH IT** (`D-605`): no token, no observer and no buffered line outlives the process. */
  const clearCapture = (record: ServiceRecord): void => {
    record.token = undefined
    record.captureLine = null
    record.stdoutBuffer = ''
    record.stdoutOverlong = false
  }

  const stopRecord = async (record: ServiceRecord, quiet = false): Promise<void> => {
    // **THE CLIENT'S RELEASE COMES FIRST** (`D-27`): the last release is what stops the service-level process, control
    // connection and key ring; a release while other modules still hold the runtime leaves them untouched.
    if (record.runtime !== undefined) {
      const held = record.runtime
      record.runtime = undefined
      const wasRunning = record.state === 'ready' || record.state === 'starting'
      record.state = 'stopped'
      record.reason = undefined
      await held.release()
      if (!quiet && wasRunning) emit(record, 'service-stopped', {})
      return
    }
    const child = record.child
    if (child === null) {
      clearCapture(record)
      if (!quiet && record.state !== 'stopped' && record.state !== 'refused') {
        record.state = 'stopped'
        emit(record, 'service-stopped', {})
      }
      return
    }
    record.stopping = true
    record.state = 'stopped'
    const stopped = new Promise<void>((resolveStopped) => {
      const timer = setTimeout(() => {
        kill(record, 'SIGKILL')
        resolveStopped()
      }, stopGraceMs)
      child.once('exit', () => {
        clearTimeout(timer)
        resolveStopped()
      })
    })
    kill(record, (record.effective.lifecycle?.stop ?? 'sigterm') === 'sigkill' ? 'SIGKILL' : 'SIGTERM')
    await stopped
    record.stopping = false
    record.child = null
    clearCapture(record)
    if (!quiet) emit(record, 'service-stopped', {})
  }

  const supervisor: ServiceSupervisor = {
    names: [...records.keys()],
    handle: (name: string): ServiceHandle => ({
      state: () => supervisor.state(name),
      request: async (request: ServiceRequest, requestOptions?: import('../../shared/module-contract.js').ServiceRequestOptions): Promise<ServiceAnswer> => {
        const record = records.get(name)
        if (record === undefined) return refuse('service-unknown', name, `'${name}' is not a service this module declares`)
        if (controller.signal.aborted) return refuse('service-aborted', name, `'${name}' was aborted: the module was withdrawn`)
        if (record.controller.signal.aborted) return refuse('service-aborted', name, `'${name}' was aborted`)
        // **THE CAPABILITY DOOR SIGNS** (FR-FOUNDATION-01): the runtime resolves the invocation handle, mints the per-call
        // capability and sends the three headers; the supervisor's own path never sees a capability service.
        if (record.runtime !== undefined) return record.runtime.request(request, requestOptions)
        switch (record.state) {
          case 'stopped': return refuse('service-disabled', name, `'${name}' is not enabled by the operator`)
          case 'approval-required': return refuse('service-approval-required', name, `'${name}' needs the operator's approval of digest ${record.effective.digest}`)
          case 'starting': return refuse('service-not-ready', name, `'${name}' is starting; the probe is ${record.probe ?? 'not answered yet'}`)
          case 'exited': return refuse('service-exited', name, `'${name}' exited (${record.reason ?? 'no code'})`)
          case 'refused': return refuse('service-start-failed', name, `'${name}' did not start: ${record.reason ?? 'refused'}`)
          case 'unreachable': return refuse('service-unreachable', name, `'${name}' is unreachable`)
          case 'ready': break
        }
        const effective = record.effective
        if (!SERVICE_METHODS.has(request.method) || !effective.methods.has(request.method)) {
          return refuse('service-method-refused', `${name}:${String(request.method)}`, `'${name}' does not declare that method`)
        }
        if (typeof request.path !== 'string' || request.path === '' || request.path.startsWith('//') || /^[a-z][a-z0-9+.-]*:/i.test(request.path)) {
          return refuse('service-path-refused', name, 'a path is RELATIVE to the declared endpoint and names no host')
        }
        let url: URL
        try {
          const prefix = effective.pathPrefix ?? ''
          const joined = prefix === '' ? request.path : `${prefix}${request.path.startsWith('/') ? '' : '/'}${request.path}`
          url = new URL(joined, record.endpoint)
        } catch {
          return refuse('service-path-refused', name, 'the path does not join the effective endpoint')
        }
        if (url.origin !== new URL(record.endpoint).origin) {
          return refuse('service-path-refused', name, 'the path would leave the effective endpoint’s origin')
        }
        const headers: Record<string, string> = { ...(effective.headers ?? {}) }
        if (request.body !== undefined) headers['content-type'] = 'text/plain'
        if (effective.auth !== undefined) {
          let secret: string | null = null
          try {
            secret = options.readSecret === undefined ? null : await options.readSecret(effective.auth.secretRef)
          } catch {
            secret = null
          }
          if (secret === null) return refuse('service-auth-unavailable', name, `'${name}' has no credential for '${effective.auth.secretRef}'`)
          headers[effective.auth.header] = effective.auth.scheme === undefined ? secret : `${effective.auth.scheme} ${secret}`
        } else if (effective.capture !== undefined) {
          // **THE CAPTURE'S ONE USE** (`D-605`): the value the observer read from stdout, in the header the declaration named,
          // with the declared scheme. A capture that has not arrived is a NAMED refusal, never an unauthenticated request.
          const token = record.token
          if (token === undefined || token === '') {
            return refuse('service-auth-unavailable', name, `'${name}' has not printed its capture credential yet`)
          }
          headers[effective.capture.header] = effective.capture.scheme === undefined ? token : `${effective.capture.scheme} ${token}`
        }
        const signal = AbortSignal.any([controller.signal, record.controller.signal, AbortSignal.timeout(10_000)])
        try {
          const response = await fetchImpl(url, {
            method: request.method,
            signal,
            redirect: 'manual',
            headers,
            ...(request.body === undefined ? {} : { body: request.body }),
          })
          if (response.status >= 300 && response.status < 400) {
            return refuse('service-unreachable', name, `'${name}' answered a redirect (${response.status}); the host follows none`)
          }
          const text = await response.text()
          if (text.length > 1024 * 1024) return refuse('service-body-refused', name, `'${name}' answered more than 1048576 characters`)
          return { status: 'answered', code: response.status, body: text }
        } catch (error) {
          if (controller.signal.aborted || record.controller.signal.aborted) return refuse('service-aborted', name, `'${name}' was aborted`)
          const named = error instanceof Error ? error.name : ''
          if (named === 'TimeoutError' || named === 'AbortError') return refuse('service-timeout', name, `'${name}' did not answer within 10000 ms`)
          return refuse('service-unreachable', name, `'${name}' could not be reached: ${messageOf(error)}`)
        }
      },
    }),
    state: (name: string): ServiceStateView => {
      const record = records.get(name)
      if (record === undefined) return { status: 'stopped', reason: 'service-unknown' }
      // **A CAPABILITY SERVICE'S STATE IS THE SERVICE RUNTIME'S** (D-27): every module client reads the same process/control
      // state, so one module cannot report a healthy bridge another module's release stopped.
      if (record.runtime !== undefined) return record.runtime.state()
      return {
        status: record.state,
        ...(record.state === 'ready' ? { endpoint: record.endpoint } : {}),
        ...(record.exitCode === undefined ? {} : { code: record.exitCode }),
        ...(record.reason === undefined ? {} : { reason: record.reason }),
        ...(record.probe === undefined ? {} : { probe: record.probe }),
      }
    },
    start: async (): Promise<void> => { await supervisor.startAll() },
    stop: async (): Promise<void> => { await supervisor.stopAll() },
    startAll: async (): Promise<void> => {
      await Promise.all([...records.values()].map(async (record) => {
        if (record.effective.legacy) return
        if (!record.effective.enabled) return
        if (record.effective.approval !== 'approved') return
        // **THE CAPABILITY MODE'S STARTER IS THE SERVICE-LEVEL RUNTIME** (FR-FOUNDATION-01, D-27): one process, one control
        // connection and one key ring per service; this module's record is a reference-counted client. A missing policy
        // approval never reaches this arm; a runtime that cannot authenticate its control key refuses by name.
        if (record.effective.capability !== undefined) {
          if (!record.effective.capability.approved) return
          const answer = acquireCapabilityRuntime(
            {
              roots: options.roots,
              ...(options.readControlKey === undefined ? {} : { readControlKey: options.readControlKey }),
              ...(options.spawnImpl === undefined ? {} : { spawnImpl: options.spawnImpl }),
              ...(options.fetchImpl === undefined ? {} : { fetchImpl: options.fetchImpl }),
              ...(options.stopGraceMs === undefined ? {} : { stopGraceMs: options.stopGraceMs }),
            },
            {
              module: options.module,
              effective: record.effective,
              emit: options.emit,
              log: options.log,
            },
          )
          if ('refusal' in answer) {
            record.state = 'refused'
            record.reason = answer.refusal
            options.log('service-capability-refused', { module: options.module, service: record.effective.name, reason: answer.refusal, message: answer.message })
            emit(record, 'service-refused', { reason: answer.refusal })
            return
          }
          record.runtime = answer.handle
          await answer.started
          const view = answer.handle.state()
          record.state = view.status
          record.reason = view.reason
          // **A RUNTIME THAT NEVER BECAME READY IS RELEASED** so a later operator provisioning (or a policy reload) can
          // acquire a fresh runtime instead of joining a dead one. A ready runtime stays until the last client releases.
          if (view.status === 'refused' || view.status === 'exited' || view.status === 'unreachable') {
            // The runtime's bounded log ring is the operator's evidence; copy it before the client releases the service.
            record.logs.push(...answer.handle.logs())
            while (record.logs.length > LOG_LINES) record.logs.shift()
            record.runtime = undefined
            await answer.handle.release()
          }
          return
        }
        if (record.effective.mode === 'remote') await startRemote(record)
        else await startLocal(record)
      }))
      // **THE INITIAL ROW** (`FR-26`): a module that just listened sees the full status for every declared record, including one
      // that stands `approval-required`/`stopped`, without waiting for a transition.
      for (const record of records.values()) emitStatus(record)
    },
    stopAll: async (): Promise<void> => {
      controller.abort()
      await Promise.all([...records.values()].map((record) => stopRecord(record)))
    },
    /** **THE POLICY RE-READ** (`D-601`): a RUNNING child is stopped and its module told (`service-stopped`); a record that
     *  never ran is replaced silently, so a disable of an already-stopped service emits nothing. */
    reload: async (next: ServiceConfig): Promise<void> => {
      await Promise.all([...records.values()].map((record) => stopRecord(record, record.child === null)))
      policy = next
      buildRecords()
      await supervisor.startAll()
    },
    abort: (): void => {
      controller.abort()
      for (const record of records.values()) {
        record.controller.abort()
        void stopRecord(record)
      }
      LIVE.delete(supervisor)
    },
    status: (): readonly ServiceStatusRow[] => [...records.values()].map((record) => {
      // **THE CAPABILITY ROW IS THE RUNTIME'S** (`D-27`): the operator reads one row per module client (the module's view)
      // but the state, endpoint, pid, exit code and logs are the shared service runtime's, never a per-module copy.
      const held = record.runtime?.status()
      return {
      module: options.module,
      service: record.effective.name,
      state: held?.state ?? record.state,
      mode: record.effective.mode,
      ...((held?.state ?? record.state) === 'ready' ? { endpoint: held?.endpoint ?? record.endpoint } : {}),
      ...(held?.pid === undefined ? (record.child?.pid === undefined ? {} : { pid: record.child.pid }) : { pid: held.pid }),
      ...(held?.exitCode === undefined ? (record.exitCode === undefined ? {} : { exitCode: record.exitCode }) : { exitCode: held.exitCode }),
      ...(held?.reason === undefined ? (record.reason === undefined ? {} : { reason: record.reason }) : { reason: held.reason }),
      ...(record.probe === undefined ? {} : { probe: record.probe }),
      digest: record.effective.digest,
      approval: record.effective.approval,
      enabled: record.effective.enabled,
      ...(record.effective.legacy
        ? {}
        : (() => {
          const entry = policy.services[options.module]?.[record.effective.name]
          return {
            ...(entry?.approved === undefined ? {} : { approved: entry.approved }),
            ...(entry?.snapshot === undefined ? {} : { approvedSnapshot: entry.snapshot }),
          }
        })()),
      ...(record.effective.lifecycle?.command === undefined ? {} : { command: record.effective.lifecycle.command }),
      ...(record.effective.checks.length === 0 ? {} : { checks: record.effective.checks.map((check) => `${check.kind}:${check.path}`) }),
      // **THE CAPABILITY SECTION THE PANEL READS** (`D-26`): the policy's fields, the host digest, the module's membership
      // and the live ring's key ids; a private key never enters a status row.
      ...(record.effective.capability === undefined ? {} : {
        capability: {
          audience: record.effective.capability.policy?.audience ?? '',
          scope: record.effective.capability.policy?.scope ?? '',
          keyIdRef: record.effective.capability.policy?.keyIdRef ?? '',
          allowedModules: [...(record.effective.capability.policy?.allowedModules ?? [])],
          ...(record.effective.capability.policy?.policyDigest === undefined ? {} : { policyDigest: record.effective.capability.policy.policyDigest }),
          approved: record.effective.capability.approved,
          ...(record.effective.capability.reason === undefined ? {} : { reason: record.effective.capability.reason }),
          controlKeys: controlKeyState(policy, record.effective.name),
          ...(held === undefined ? {} : {
            keys: held.keys.map((key) => {
              const now = Date.now()
              return {
                kid: key.kid,
                notBefore: new Date(key.notBefore).toISOString(),
                ...(key.notAfter === undefined ? {} : { notAfter: new Date(key.notAfter).toISOString() }),
                state: now < key.notBefore ? 'pending' as const : now < (key.notAfter ?? Number.POSITIVE_INFINITY) ? 'active' as const : 'ended' as const,
              }
            }),
          }),
        },
      }),
      logs: held?.logs === undefined ? [...record.logs] : [...held.logs],
      } as ServiceStatusRow
    }),
  }
  supervisorRef = supervisor
  LIVE.add(supervisor)
  return supervisor
}
