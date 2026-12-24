// tests/integration/module-system/service-lifecycle.test.ts — **THE SERVICE SUPERVISOR** (`D-599`, FR-25). Authored after the
// `D-30` sweep: unmarked and gating. The supervisor is real; the child and the network are the only doubles (a fake spawn
// returns a PassThrough child; fetch records the URL/headers). No real process is started.
import { EventEmitter } from 'node:events'
import { PassThrough } from 'node:stream'
import type { ChildProcess } from 'node:child_process'

import { describe, expect, it, vi } from 'vitest'

import { effectiveService, readServiceConfig, servicePolicyAction, writeServiceConfig, type ServiceConfig } from '../../../src/main/modules/service-config.js'
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServiceSupervisor, refreshServicePolicy, stopAllServices } from '../../../src/main/modules/service-lifecycle.js'
import { activate, withdraw } from '../../../src/main/modules/activation.js'
import { admitServices } from '../../../src/main/modules/admission.js'
import type { ModuleCapabilities, ModuleServiceDeclaration } from '../../../src/shared/types.js'
import type { LoadedModule } from '../../../src/main/modules/loader.js'

const roots = { app: '/app', userData: '/data' }

/** A fake child: PassThrough pipes, a pid, and a kill that reports the exit the supervisor waits for. */
const fakeChild = () => {
  const child = new EventEmitter() as EventEmitter & {
    stdout: PassThrough
    stderr: PassThrough
    pid: number
    kill: (signal?: NodeJS.Signals) => boolean
  }
  child.stdout = new PassThrough()
  child.stderr = new PassThrough()
  child.pid = 4242
  child.kill = (signal?: NodeJS.Signals) => {
    child.emit('exit', 0, signal ?? 'SIGTERM')
    return true
  }
  return child
}

const caps = (services: readonly ModuleServiceDeclaration[]): ModuleCapabilities => ({ services })
const approvalOf = (module: string, declaration: ModuleServiceDeclaration, entry: { enabled?: boolean; override?: Record<string, unknown> } = {}) => {
  const { effective } = effectiveService(module, declaration, entry as never)
  return effective?.digest ?? ''
}
const configOf = (module: string, service: string, entry: Record<string, unknown>): ServiceConfig => ({
  services: { [module]: { [service]: entry as never } },
})

const localDeclaration = (): ModuleServiceDeclaration => ({
  name: 'db',
  endpoint: 'http://127.0.0.1:${PORT}',
  lifecycle: {
    command: '/bin/true',
    port: { from: 'allocated' },
    ready: { probe: 'stdout', expect: 'READY', prefix: 'READY ', timeoutMs: 500 },
  },
})

const supervisorFor = (
  declaration: ModuleServiceDeclaration,
  config: ServiceConfig | undefined,
  options: { spawnImpl?: unknown; fetchImpl?: unknown; readSecret?: (key: string) => Promise<string | null>; stdoutLine?: string } = {},
) => {
  const spawned: Array<{ command: string; args: readonly string[]; env: NodeJS.ProcessEnv; cwd: string }> = []
  const events: Array<{ name: string; data: unknown }> = []
  const child = fakeChild()
  const spawnImpl = options.spawnImpl ?? vi.fn((command: string, args: readonly string[], opts: { env: NodeJS.ProcessEnv; cwd: string }) => {
    spawned.push({ command, args, env: opts.env, cwd: opts.cwd })
    queueMicrotask(() => child.stdout.write(`${options.stdoutLine ?? 'READY tok-secret'}\n`))
    return child
  })
  const fetchImpl = options.fetchImpl ?? vi.fn(async () => ({ ok: true, status: 200, text: async () => 'ok' }))
  const supervisor = createServiceSupervisor({
    module: 'm',
    capabilities: caps([declaration]),
    config,
    roots,
    emit: (name, data) => { events.push({ name, data }); return true },
    log: () => undefined,
    ...(options.readSecret === undefined ? {} : { readSecret: options.readSecret }),
    spawnImpl: spawnImpl as never,
    fetchImpl: fetchImpl as never,
    stopGraceMs: 20,
  })
  return { supervisor, child, spawned, events, fetchImpl }
}

describe('module-system · the service supervisor (D-599, FR-25)', () => {
  it('SL-1 — a declaration with no lifecycle and no entry is the 0.3.x resolution: ready, callable, no spawn', async () => {
    const declaration: ModuleServiceDeclaration = { name: 'legacy', endpoint: 'http://127.0.0.1:9' }
    const fetchImpl = vi.fn(async () => ({ ok: true, status: 200, text: async () => 'ok' }))
    const { supervisor, spawned } = supervisorFor(declaration, undefined, { fetchImpl })
    await supervisor.startAll()
    expect(supervisor.state('legacy').status).toBe('ready')
    expect(spawned, 'no child').toEqual([])
    const answer = await supervisor.handle('legacy').request({ method: 'GET', path: '/x' })
    expect(answer).toMatchObject({ status: 'answered', code: 200 })
    expect(String((fetchImpl.mock.calls[0] as unknown[])[0])).toBe('http://127.0.0.1:9/x')
  })

  it('SL-2 — a lifecycle with no operator entry is DISABLED: no spawn and a named refusal', async () => {
    const { supervisor, spawned } = supervisorFor(localDeclaration(), undefined)
    await supervisor.startAll()
    expect(supervisor.state('db').status).toBe('stopped')
    expect(spawned).toEqual([])
    expect(await supervisor.handle('db').request({ method: 'GET', path: '/x' })).toMatchObject({ status: 'refused', reason: 'service-disabled' })
  })

  it('SL-3 — enabled but not approved is `approval-required`, no spawn, and the refusal names the digest', async () => {
    const declaration = localDeclaration()
    const digest = approvalOf('m', declaration)
    const { supervisor, spawned } = supervisorFor(declaration, configOf('m', 'db', { enabled: true, approved: '0'.repeat(64) }))
    await supervisor.startAll()
    expect(supervisor.state('db').status).toBe('approval-required')
    expect(spawned).toEqual([])
    const answer = await supervisor.handle('db').request({ method: 'GET', path: '/x' })
    expect(answer).toMatchObject({ status: 'refused', reason: 'service-approval-required' })
    expect(answer.status === 'refused' ? answer.message : '').toContain(digest)
  })

  it('SL-4 — an approved local lifecycle spawns, captures the stdout token, emits service-ready, redacts the token and injects no auth without an override', async () => {
    const declaration = localDeclaration()
    const digest = approvalOf('m', declaration)
    const { supervisor, spawned, events } = supervisorFor(declaration, configOf('m', 'db', { enabled: true, approved: digest }), {
      fetchImpl: vi.fn(async () => ({ ok: true, status: 200, text: async () => 'ok' })),
    })
    await supervisor.startAll()
    expect(spawned).toHaveLength(1)
    expect(spawned[0].env['PORT']).toBeDefined()
    expect(supervisor.state('db').status).toBe('ready')
    expect(events.map((event) => event.name)).toContain('service-ready')
    const statusEvent = events.find((event) => event.name === 'service-status')
    expect(statusEvent?.data, 'FR-26: the module gets the operator row, including pid/digest/logs').toMatchObject({ module: 'm', service: 'db', state: 'ready', pid: 4242, digest })
    expect(JSON.stringify(statusEvent?.data), 'and never the captured token').not.toContain('tok-secret')
    expect(supervisor.status()[0].logs.join('\n'), 'the ready token never reaches the log ring').not.toContain('tok-secret')
    const answer = await supervisor.handle('db').request({ method: 'GET', path: '/x' })
    expect(answer).toMatchObject({ status: 'answered' })
    await supervisor.stopAll()
    expect(events.map((event) => event.name)).toContain('service-stopped')
  })

  it('SL-5 — a failed operator check refuses the start by name and never spawns', async () => {
    const declaration = localDeclaration()
    const entry = { enabled: true, checks: [{ kind: 'path', path: '/definitely/not/here' }] }
    const digest = approvalOf('m', declaration, entry)
    const { supervisor, spawned } = supervisorFor(declaration, configOf('m', 'db', {
      ...entry,
      approved: digest,
    }))
    await supervisor.startAll()
    expect(spawned).toEqual([])
    expect(supervisor.state('db')).toMatchObject({ status: 'refused', reason: 'service-check-failed:path:/definitely/not/here' })
  })

  it('SL-6 — a remote redirect: no spawn, the override endpoint/prefix/headers/auth, and the method narrowing', async () => {
    const declaration: ModuleServiceDeclaration = { name: 'db', endpoint: 'http://127.0.0.1:9' }
    const override = {
      mode: 'remote',
      endpoint: 'https://onprem.example:8443',
      pathPrefix: '/db',
      headers: { 'x-tenant': 'astro' },
      auth: { header: 'authorization', scheme: 'Bearer', secretRef: 'service:db' },
      methods: ['GET'],
    }
    const digest = approvalOf('m', declaration, { enabled: true, override })
    const fetchImpl = vi.fn(async () => ({ ok: true, status: 200, text: async () => 'ok' }))
    const { supervisor, spawned } = supervisorFor(declaration, configOf('m', 'db', { enabled: true, approved: digest, override }), {
      fetchImpl,
      readSecret: async () => 'sekret',
    })
    await supervisor.startAll()
    expect(spawned, 'a remote service starts no process').toEqual([])
    expect(supervisor.state('db').status).toBe('ready')
    expect(await supervisor.handle('db').request({ method: 'GET', path: '/rows' })).toMatchObject({ status: 'answered' })
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [URL, { headers: Record<string, string> }]
    expect(String(url)).toBe('https://onprem.example:8443/db/rows')
    expect(init.headers['authorization']).toBe('Bearer sekret')
    expect(init.headers['x-tenant']).toBe('astro')
    expect(await supervisor.handle('db').request({ method: 'POST', path: '/rows' }), 'the override narrowed the methods').toMatchObject({ status: 'refused', reason: 'service-method-refused' })
  })

  it('SL-7 — stop on abort kills the child inside the bound and emits service-stopped', async () => {
    const declaration = localDeclaration()
    const digest = approvalOf('m', declaration)
    const { supervisor, child, events } = supervisorFor(declaration, configOf('m', 'db', { enabled: true, approved: digest }))
    await supervisor.startAll()
    const kill = vi.spyOn(child, 'kill')
    supervisor.abort()
    expect(kill).toHaveBeenCalled()
    await new Promise((r) => setTimeout(r, 30))
    expect(supervisor.state('db').status).toBe('stopped')
    expect(events.map((event) => event.name)).toContain('service-stopped')
  })

  it('SL-10 — a malformed policy file is named and empty; a valid entry reads its enable/approval', () => {
    const dir = mkdtempSync(join(tmpdir(), 'provident-services-'))
    try {
      writeFileSync(join(dir, 'provident-services.json'), '{ nope')
      const bad = readServiceConfig(dir)
      expect(bad.refusal).toBe('service-config-malformed:unparsable')
      expect(bad.config.services).toEqual({})
      writeFileSync(join(dir, 'provident-services.json'), JSON.stringify({ services: { m: { db: { enabled: true, approved: 'a'.repeat(64) } } } }))
      expect(readServiceConfig(dir).config.services.m.db).toEqual({ enabled: true, approved: 'a'.repeat(64) })
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('SL-11 — the digest is over the EFFECTIVE config: an override that pins the command makes a manifest command change digest-neutral', () => {
    const a: ModuleServiceDeclaration = { name: 'db', endpoint: 'http://127.0.0.1:9', lifecycle: { command: '/bin/a' } }
    const b: ModuleServiceDeclaration = { name: 'db', endpoint: 'http://127.0.0.1:9', lifecycle: { command: '/bin/b' } }
    const entry = { enabled: true, override: { command: '/opt/it/db' } }
    expect(effectiveService('m', a, entry as never).effective?.digest, 'the pinned command shields the manifest change').toBe(effectiveService('m', b, entry as never).effective?.digest)
    const unpinned = { enabled: true }
    expect(effectiveService('m', a, unpinned as never).effective?.digest).not.toBe(effectiveService('m', b, unpinned as never).effective?.digest)
  })

  it('SL-13 — the operator act: approve writes the effective digest and a display snapshot; enable/disable flip only the flag; the file is 0600 and reads back', () => {
    const dir = mkdtempSync(join(tmpdir(), 'provident-services-'))
    try {
      const declaration = localDeclaration()
      const effective = effectiveService('m', declaration, {}).effective
      expect(effective).toBeDefined()
      const approved = servicePolicyAction({ services: {} }, 'm', declaration, 'approve')
      expect(approved.config.services.m.db).toMatchObject({ enabled: true, approved: effective?.digest })
      expect((approved.config.services.m.db as { snapshot?: { command?: string } }).snapshot?.command).toBe('/bin/true')
      const wrote = writeServiceConfig(dir, approved.config)
      expect(wrote.ok).toBe(true)
      const path = join(dir, 'provident-services.json')
      expect(statSync(path).mode & 0o777, 'the policy file is private').toBe(0o600)
      expect(readServiceConfig(dir).config.services.m.db).toMatchObject({ enabled: true, approved: effective?.digest })
      expect(readFileSync(path, 'utf8')).not.toContain('tok-secret')
      const disabled = servicePolicyAction(approved.config, 'm', declaration, 'disable')
      expect(disabled.config.services.m.db).toMatchObject({ enabled: false })
      expect(servicePolicyAction(disabled.config, 'm', declaration, 'enable').config.services.m.db).toMatchObject({ enabled: true })
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('SL-14 — the policy re-read: a disabled service starts after an approval reload, without reactivating the module', async () => {
    const declaration = localDeclaration()
    const digest = approvalOf('m', declaration)
    const { supervisor, spawned } = supervisorFor(declaration, configOf('m', 'db', { enabled: false }))
    expect(supervisor.state('db').status).toBe('stopped')
    await supervisor.reload(configOf('m', 'db', { enabled: true, approved: digest }))
    expect(spawned).toHaveLength(1)
    expect(supervisor.state('db').status).toBe('ready')
    await supervisor.stopAll()
  })

  it('SL-15 — the app quit stop: stopAllServices stops every live supervisor’s child inside its bound', async () => {
    const declaration = localDeclaration()
    const digest = approvalOf('m', declaration)
    const { supervisor, child } = supervisorFor(declaration, configOf('m', 'db', { enabled: true, approved: digest }))
    await supervisor.startAll()
    expect(supervisor.state('db').status).toBe('ready')
    const kill = vi.spyOn(child, 'kill')
    await stopAllServices()
    expect(kill).toHaveBeenCalled()
    expect(supervisor.state('db').status).toBe('stopped')
  })

  it('SL-12 — an unexpected exit emits service-exited and restarts within the declared bound', async () => {
    const declaration: ModuleServiceDeclaration = {
      name: 'db',
      endpoint: 'http://127.0.0.1:${PORT}',
      lifecycle: {
        command: '/bin/true',
        port: { from: 'allocated' },
        ready: { probe: 'stdout', expect: 'READY', timeoutMs: 500 },
        restart: { max: 1, backoffMs: 0 },
      },
    }
    const digest = approvalOf('m', declaration)
    const { supervisor, child, events, spawned } = supervisorFor(declaration, configOf('m', 'db', { enabled: true, approved: digest }))
    await supervisor.startAll()
    expect(spawned).toHaveLength(1)
    child.emit('exit', 1, null)
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(spawned.length, 'the restart respawns once').toBe(2)
    expect(events.map((event) => event.name)).toContain('service-exited')
    await supervisor.stopAll()
  })

  it('SL-9 — activation builds the supervisor, queues the start AFTER the entry, delivers service-ready to the module and withdraw stops the child', async () => {
    const declaration = localDeclaration()
    const entry = { enabled: true, approved: approvalOf('m', declaration) }
    const logs: string[] = []
    const handlers = new Map<string, Array<(event: { data?: unknown }) => void>>()
    const events = {
      emit: (module: string, name: string, data?: unknown): boolean => {
        for (const handler of handlers.get(`${module}:${name}`) ?? []) handler({ data })
        return true
      },
      on: (module: string, name: string, fn: (event: { data?: unknown }) => void): (() => void) => {
        const held = handlers.get(`${module}:${name}`) ?? []
        held.push(fn)
        handlers.set(`${module}:${name}`, held)
        return () => { handlers.set(`${module}:${name}`, held.filter((heldFn) => heldFn !== fn)) }
      },
    }
    const child = fakeChild()
    const spawn = vi.fn(() => { queueMicrotask(() => child.stdout.write('READY tok\n')); return child })
    const loaded = {
      manifest: {
        name: 'm',
        version: '1.0.0',
        entry: 'function (ctx) { ctx.events.on("service-ready", function (event) { ctx.log("service-ready", event.data.service) }) }',
        capabilities: { services: [declaration] },
      },
      origin: 'source',
      text: '{}',
    } as unknown as LoadedModule
    const host = {
      store: {} as never,
      appVersion: () => '1.0.0',
      sendRegistration: () => undefined,
      log: (line: string) => logs.push(line),
      events,
      serviceFor: () => createServiceSupervisor({
        module: 'm',
        capabilities: caps([declaration]),
        config: configOf('m', 'db', { ...entry }),
        roots,
        emit: (name, data) => events.emit('m', name, data),
        log: (line) => logs.push(line),
        spawnImpl: spawn as never,
        fetchImpl: vi.fn(async () => ({ ok: true, status: 200, text: async () => 'ok' })) as never,
      }),
    }
    const outcome = activate(loaded, host as never)
    expect(outcome.ok).toBe(true)
    if (!outcome.ok) return
    expect(logs, 'the entry installed its listener before the queued start ran').not.toContain('service-ready')
    await new Promise((resolve) => setTimeout(resolve, 30))
    expect(spawn).toHaveBeenCalledTimes(1)
    expect(logs.some((line) => line.includes('service-ready')), 'the module heard its own service-ready').toBe(true)
    const kill = vi.spyOn(child, 'kill')
    withdraw(outcome.record, host.store)
    expect(kill).toHaveBeenCalled()
  })

  it('SL-8 — admission: a valid lifecycle passes, and a malformed member is `service-lifecycle-malformed` by field', () => {
    const module = (lifecycle: unknown): LoadedModule => ({
      manifest: {
        name: 'm',
        version: '1.0.0',
        capabilities: { services: [{ name: 'db', endpoint: 'http://127.0.0.1:1', lifecycle }] },
      },
      origin: 'source',
      text: 'function (ctx) { void ctx }',
    } as unknown as LoadedModule)
    expect(admitServices(module({ command: '/bin/true' }))).toEqual({ ok: true })
    expect(admitServices(module({ command: 'relative' }))).toMatchObject({ ok: false, reason: 'service-lifecycle-malformed', subject: 'db:command' })
    expect(admitServices(module({ command: '/bin/true', cwd: 'elsewhere' }))).toMatchObject({ ok: false, reason: 'service-lifecycle-malformed', subject: 'db:cwd' })
    expect(admitServices(module({ command: '/bin/true', ready: { probe: 'stdout', timeoutMs: 10 } }))).toMatchObject({ ok: false, reason: 'service-lifecycle-malformed', subject: 'db:ready.expect' })
    // **THE CAPTURE IS ADMITTED BY FIELD TOO** (`D-605`): a valid member passes, each fault names its own field, and a capture
    // without a local lifecycle is refused rather than carried as dead config.
    const service = (extra: Record<string, unknown>): LoadedModule => ({
      manifest: {
        name: 'm',
        version: '1.0.0',
        capabilities: { services: [{ name: 'db', endpoint: 'http://127.0.0.1:1', lifecycle: { command: '/bin/true' }, ...extra }] },
      },
      origin: 'source',
      text: 'function (ctx) { void ctx }',
    } as unknown as LoadedModule)
    expect(admitServices(service({ capture: { from: 'stdout', prefix: 'token: ', header: 'Authorization', scheme: 'Bearer' } }))).toEqual({ ok: true })
    expect(admitServices(service({ capture: { from: 'stderr', prefix: 'token: ', header: 'Authorization' } }))).toMatchObject({ ok: false, reason: 'service-lifecycle-malformed', subject: 'db:capture.from' })
    expect(admitServices(service({ capture: { from: 'stdout', prefix: 'token: ', header: 'Bad Header' } }))).toMatchObject({ ok: false, reason: 'service-lifecycle-malformed', subject: 'db:capture.header' })
    expect(admitServices(service({ capture: { from: 'stdout', prefix: 'token: ', header: 'Authorization', maxChars: 5 } }))).toMatchObject({ ok: false, reason: 'service-lifecycle-malformed', subject: 'db:capture.maxChars' })
    expect(admitServices({
      manifest: { name: 'm', version: '1.0.0', capabilities: { services: [{ name: 'db', endpoint: 'http://127.0.0.1:1', capture: { from: 'stdout', prefix: 'token: ', header: 'Authorization' } }] } },
      origin: 'source',
      text: 'function (ctx) { void ctx }',
    } as unknown as LoadedModule)).toMatchObject({ ok: false, reason: 'service-lifecycle-malformed', subject: 'db:capture.lifecycle' })
  })

  // ═══ THE STDOUT CREDENTIAL (`D-605`, FR-27 §1) ═══════════════════════════════════════════════════════════════════════════
  /** THE CAPTURE + AN HTTP READY GATE: readiness is `/engine/status`, the credential arrives on stdout before the bind. */
  const capturedDeclaration = (restart = false): ModuleServiceDeclaration => ({
    name: 'db',
    endpoint: 'http://127.0.0.1:${PORT}',
    lifecycle: {
      command: '/bin/true',
      port: { from: 'allocated' },
      ready: { probe: 'http', path: '/engine/status', timeoutMs: 500 },
      ...(restart ? { restart: { max: 1, backoffMs: 0 } } : {}),
    },
    capture: { from: 'stdout', prefix: 'token: ', header: 'Authorization', scheme: 'Bearer' },
  })
  const sentHeaders = (fetchImpl: unknown): Record<string, string> => {
    const calls = (fetchImpl as { readonly mock: { readonly calls: unknown[][] } }).mock.calls
    return ((calls.at(-1) as unknown[])[1] as { headers: Record<string, string> }).headers
  }

  it('SL-16 — the capture is independent of an HTTP readiness gate, and the door sends the header it names', async () => {
    const declaration = capturedDeclaration()
    const digest = approvalOf('m', declaration)
    const { supervisor, fetchImpl } = supervisorFor(declaration, configOf('m', 'db', { enabled: true, approved: digest }), { stdoutLine: 'token: tok-secret' })
    await supervisor.startAll()
    expect(supervisor.state('db').status, 'the HTTP gate is the readiness authority').toBe('ready')
    const answer = await supervisor.handle('db').request({ method: 'POST', path: '/x' })
    expect(answer.status).toBe('answered')
    expect(sentHeaders(fetchImpl)['Authorization'], 'the captured value is on the wire').toBe('Bearer tok-secret')
    expect(JSON.stringify(supervisor.status()[0]), 'the token appears in no status row').not.toContain('tok-secret')
    expect(supervisor.status()[0]?.logs.some((line) => line.includes('[redacted]')), 'the line is redacted in the ring').toBe(true)
    await supervisor.stopAll()
  })

  it('SL-17 — an operator vault auth WINS over the capture; the capture still redacts', async () => {
    const declaration = capturedDeclaration()
    const entry = { enabled: true, override: { auth: { header: 'X-Api-Key', secretRef: 'gnosis' } } }
    const digest = approvalOf('m', declaration, entry)
    const { supervisor, fetchImpl } = supervisorFor(declaration, configOf('m', 'db', { ...entry, approved: digest }), {
      stdoutLine: 'token: tok-secret',
      readSecret: async () => 'vault-secret',
    })
    await supervisor.startAll()
    await supervisor.handle('db').request({ method: 'GET', path: '/x' })
    const headers = sentHeaders(fetchImpl)
    expect(headers['X-Api-Key'], 'the vault credential is the one sent').toBe('vault-secret')
    expect(headers['Authorization'], 'the capture is not sent when the operator names a vault secret').toBeUndefined()
    expect(JSON.stringify(supervisor.status()[0])).not.toContain('tok-secret')
    await supervisor.stopAll()
  })

  it('SL-18 — a declared capture that never arrives refuses `service-auth-unavailable`; no capture and no auth sends nothing', async () => {
    const declaration = capturedDeclaration()
    const digest = approvalOf('m', declaration)
    const { supervisor } = supervisorFor(declaration, configOf('m', 'db', { enabled: true, approved: digest }), { stdoutLine: 'booting' })
    await supervisor.startAll()
    expect(await supervisor.handle('db').request({ method: 'GET', path: '/x' })).toMatchObject({ status: 'refused', reason: 'service-auth-unavailable' })
    await supervisor.stopAll()
    // THE 0.4.0 ARM IS PINNED: no auth, no capture, nothing sent.
    const plain: ModuleServiceDeclaration = {
      name: 'db',
      endpoint: 'http://127.0.0.1:${PORT}',
      lifecycle: { command: '/bin/true', port: { from: 'allocated' }, ready: { probe: 'http', path: '/engine/status', timeoutMs: 500 } },
    }
    const plainDigest = approvalOf('m', plain)
    const other = supervisorFor(plain, configOf('m', 'db', { enabled: true, approved: plainDigest }))
    await other.supervisor.startAll()
    expect((await other.supervisor.handle('db').request({ method: 'GET', path: '/x' })).status).toBe('answered')
    expect(sentHeaders(other.fetchImpl)['Authorization']).toBeUndefined()
    await other.supervisor.stopAll()
  })

  it('SL-19 — a restart re-captures: the door sends the NEW token and never the old', async () => {
    const declaration = capturedDeclaration(true)
    const digest = approvalOf('m', declaration)
    const children: Array<ReturnType<typeof fakeChild>> = []
    let issued = 0
    const spawnImpl = vi.fn(() => {
      const child = fakeChild()
      children.push(child)
      issued += 1
      queueMicrotask(() => child.stdout.write(`token: tok-${String(issued)}\n`))
      return child
    })
    const { supervisor, fetchImpl } = supervisorFor(declaration, configOf('m', 'db', { enabled: true, approved: digest }), { spawnImpl })
    await supervisor.startAll()
    expect(children).toHaveLength(1)
    await supervisor.handle('db').request({ method: 'GET', path: '/a' })
    expect(sentHeaders(fetchImpl)['Authorization']).toBe('Bearer tok-1')
    children[0]?.emit('exit', 1, null)
    for (let poll = 0; poll < 200 && children.length < 2; poll += 1) await new Promise((resolve) => setTimeout(resolve, 10))
    expect(children.length, 'the restart respawns once').toBe(2)
    for (let poll = 0; poll < 200 && supervisor.state('db').status !== 'ready'; poll += 1) await new Promise((resolve) => setTimeout(resolve, 10))
    await supervisor.handle('db').request({ method: 'GET', path: '/b' })
    expect(sentHeaders(fetchImpl)['Authorization'], 'the previous child’s token never survives the restart').toBe('Bearer tok-2')
    await supervisor.stopAll()
  })
})
