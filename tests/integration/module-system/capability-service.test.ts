// tests/integration/module-system/capability-service.test.ts — **THE HOST-CAPABILITY MODE'S GATE ROWS** (FR-FOUNDATION-01, 0.5.0):
// the admission (`auth:'host-capability'` with the `capability` request), the service-level operator policy snapshot and its
// digest, the module allowlist, the effective-config gate (the module active and the service stopped in `approval-required`
// on any miss), the capability-mode start's fail-closed refusal until the service runtime stands, and the invocation
// register's mint/resolve/settle.
//
// THE CAPABILITY MODE'S POLICY IS ONE PER SERVICE (D-26/D-27): the manifest asks `{audience, scope, keyIdRef}`; the operator's
// snapshot in `capabilityPolicies.services[service]` carries the approved allowlist and the host-computed digest; a module
// must be in `allowedModules`; `capture`/vault `auth` are mutually exclusive with the mode.

import { EventEmitter } from 'node:events'
import { PassThrough } from 'node:stream'

import { describe, expect, it, vi } from 'vitest'

import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { admitServices } from '../../../src/main/modules/admission.js'
import { activeInvocations, mintInvocation, resolveInvocation, settleInvocation } from '../../../src/main/modules/invocation.js'
import { capabilityPolicyAction, capabilityPolicyDigest, controlKeyState, effectiveService, readServiceConfig, withControlKey, writeServiceConfig, type ServiceConfig } from '../../../src/main/modules/service-config.js'
import { generateControlKeyPair } from '../../../src/main/modules/capability-signer.js'
import { MAX_POLICY_MODULES, capabilitySnapshotProblem } from '../../../src/shared/capability.js'
import { createServiceSupervisor } from '../../../src/main/modules/service-lifecycle.js'
import type { LoadedModule } from '../../../src/main/modules/loader.js'
import type { ModuleCapabilities, ModuleServiceDeclaration } from '../../../src/shared/types.js'

const ENDPOINT = 'http://127.0.0.1:1'

const declaration = (extra: Record<string, unknown> = {}): ModuleServiceDeclaration => ({
  name: 'gnosis',
  endpoint: ENDPOINT,
  lifecycle: { command: '/bin/true' },
  auth: 'host-capability',
  capability: { audience: 'emerald-gnosis', scope: 'emerald-store:gnosis', keyIdRef: 'ring-1' },
  ...extra,
} as ModuleServiceDeclaration)

const external = (): ModuleServiceDeclaration => ({
  name: 'gnosis',
  endpoint: ENDPOINT,
  auth: 'host-capability',
  capability: { audience: 'emerald-gnosis', scope: 'emerald-store:gnosis', keyIdRef: 'ring-1' },
} as ModuleServiceDeclaration)

const loaded = (name: string, service: Record<string, unknown>): LoadedModule => ({
  manifest: { name, version: '1.0.0', capabilities: { services: [{ name: 'gnosis', endpoint: ENDPOINT, lifecycle: { command: '/bin/true' }, ...service }] } },
  origin: 'source',
  text: 'function (ctx) { void ctx }',
} as unknown as LoadedModule)

const snapshot = (overrides: Record<string, unknown> = {}): Record<string, unknown> => {
  const base = {
    audience: 'emerald-gnosis',
    scope: 'emerald-store:gnosis',
    keyIdRef: 'ring-1',
    allowedModules: ['m'],
  }
  const policy = { ...base, ...overrides }
  return {
    ...policy,
    policyDigest: capabilityPolicyDigest({ audience: String(policy['audience']), scope: String(policy['scope']), allowedModules: policy['allowedModules'] as readonly string[], keyIdRef: String(policy['keyIdRef']) }),
    approvedAt: '2026-12-22T00:00:00Z',
    approvedBy: 'operator',
  }
}

const controlKey = (): Record<string, unknown> => ({ kid: 'control-1', publicKey: 'PEM', notBefore: '2026-12-22T00:00:00Z', approvedBy: 'operator', approvedAt: '2026-12-22T00:00:00Z' })

const configOf = (service: ModuleServiceDeclaration, policies: Record<string, unknown> | undefined): ServiceConfig => {
  const digest = effectiveService('m', service, { enabled: true }).effective?.digest
  if (digest === undefined) throw new Error('the declaration must resolve an effective config')
  return {
    services: { m: { gnosis: { enabled: true, approved: digest } } },
    ...(policies === undefined ? {} : { capabilityPolicies: policies as never }),
  }
}

const fakeChild = (): EventEmitter & { stdout: PassThrough; stderr: PassThrough; pid: number; kill: (signal?: NodeJS.Signals) => boolean } => {
  const child = new EventEmitter() as EventEmitter & { stdout: PassThrough; stderr: PassThrough; pid: number; kill: (signal?: NodeJS.Signals) => boolean }
  child.stdout = new PassThrough()
  child.stderr = new PassThrough()
  child.pid = 4242
  child.kill = (signal?: NodeJS.Signals) => { child.emit('exit', 0, signal ?? 'SIGTERM'); return true }
  return child
}

describe('module-system · the host-capability mode (FR-FOUNDATION-01, 0.5.0)', () => {
  it('CS-1 — the grammar: the mode and its request are admitted, and every arm the canonical refuses is refused by name', () => {
    expect(admitServices(loaded('m', { auth: 'host-capability', capability: { audience: 'a', scope: 's', keyIdRef: 'ring' } }))).toEqual({ ok: true })
    // The module-name grammar is capability mode's (the canonical `^[a-z][a-z0-9-]{0,63}$`).
    expect(admitServices(loaded('Bad_Name', { auth: 'host-capability', capability: { audience: 'a', scope: 's', keyIdRef: 'ring' } }))).toMatchObject({ ok: false, reason: 'service-lifecycle-malformed', subject: 'module-name:Bad_Name' })
    // The mode is mutually exclusive with `capture` (and the effective config refuses the operator's vault `auth`).
    expect(admitServices(loaded('m', { auth: 'host-capability', capture: { from: 'stdout', prefix: 'token: ', header: 'Authorization' } }))).toMatchObject({ ok: false, subject: 'gnosis:auth' })
    // The request is the closed `{audience, scope, keyIdRef}`; the allowlist and the digest are the operator's.
    expect(admitServices(loaded('m', { auth: 'host-capability', capability: { audience: 'a', scope: 's', keyIdRef: 'ring', policyDigest: 'x' } }))).toMatchObject({ ok: false, subject: 'gnosis:capability.policyDigest' })
    expect(admitServices(loaded('m', { auth: 'host-capability', capability: { audience: 'a', scope: 's', keyIdRef: 'ring', allowedModules: ['m'] } }))).toMatchObject({ ok: false, subject: 'gnosis:capability.allowedModules' })
    // A request without the mode is dead data; only the locked token is a mode.
    expect(admitServices(loaded('m', { capability: { audience: 'a', scope: 's', keyIdRef: 'ring' } }))).toMatchObject({ ok: false, subject: 'gnosis:capability.mode' })
    expect(admitServices(loaded('m', { auth: 'other', capability: { audience: 'a', scope: 's', keyIdRef: 'ring' } }))).toMatchObject({ ok: false, subject: 'gnosis:auth' })
  })

  it('CS-2 — the service-level policy snapshot gates the effective config: approved only when the digest, the allowlist and the request all agree', () => {
    const service = declaration()
    const approved = effectiveService('m', service, { enabled: true }, { services: { gnosis: snapshot() as never }, _control: { gnosis: { controlPublicKeys: [controlKey() as never] } } })
    expect(approved.effective?.capability, 'the policy, the allowlist and the digest agree').toMatchObject({ approved: true, external: false })
    expect(approved.effective?.capability?.reason).toBeUndefined()

    const missing = effectiveService('m', service, { enabled: true }, { services: {}, _control: {} } as never)
    expect(missing.effective?.capability, 'a missing snapshot is approval-required, named').toMatchObject({ approved: false, reason: 'policy-missing' })

    const wrongDigest = effectiveService('m', service, { enabled: true }, { services: { gnosis: { ...snapshot(), policyDigest: '0'.repeat(64) } as never }, _control: {} } as never)
    expect(wrongDigest.effective?.capability).toMatchObject({ approved: false, reason: 'policy-digest' })

    const notAllowed = effectiveService('other', service, { enabled: true }, { services: { gnosis: snapshot() as never }, _control: {} } as never)
    expect(notAllowed.effective?.capability).toMatchObject({ approved: false, reason: 'module-not-allowed' })

    const mismatched = effectiveService('m', service, { enabled: true }, { services: { gnosis: snapshot({ scope: 'another' }) as never }, _control: {} } as never)
    expect(mismatched.effective?.capability).toMatchObject({ approved: false, reason: 'policy-mismatch' })

    const noControl = effectiveService('m', service, { enabled: true }, { services: { gnosis: snapshot() as never }, _control: {} } as never)
    expect(noControl.effective?.capability, 'the control public key is the bridge\'s trust anchor').toMatchObject({ approved: false, reason: 'control-key' })

    // The operator's vault `auth` / override `capture` are mutually exclusive with the mode at the effective config.
    const conflict = effectiveService('m', service, { enabled: true, override: { auth: { header: 'Authorization', secretRef: 'k' } } } as never, { services: { gnosis: snapshot() as never }, _control: { gnosis: { controlPublicKeys: [controlKey() as never] } } } as never)
    expect(conflict.refusal, 'a second credential arm has no precedence').toBe('gnosis:auth')
  })

  it('CS-3 — the external capability service needs its control endpoint and the bridge identity; without them it is approval-required', () => {
    const service = external()
    const control = { gnosis: { controlPublicKeys: [controlKey() as never], bridgePublicKeys: [controlKey() as never], controlEndpoint: 'http://127.0.0.1:2/control' } }
    const approved = effectiveService('m', service, { enabled: true, override: { mode: 'remote' } } as never, { services: { gnosis: snapshot() as never }, _control: control } as never)
    expect(approved.effective?.capability, 'the external arm is approved with the endpoint and the bridge key').toMatchObject({ approved: true, external: true })

    const noEndpoint = effectiveService('m', service, { enabled: true, override: { mode: 'remote' } } as never, { services: { gnosis: snapshot() as never }, _control: { gnosis: { controlPublicKeys: [controlKey() as never], bridgePublicKeys: [controlKey() as never] } } } as never)
    expect(noEndpoint.effective?.capability).toMatchObject({ approved: false, reason: 'control-endpoint' })

    const noBridge = effectiveService('m', service, { enabled: true, override: { mode: 'remote' } } as never, { services: { gnosis: snapshot() as never }, _control: { gnosis: { controlPublicKeys: [controlKey() as never], controlEndpoint: 'http://127.0.0.1:2/control' } } } as never)
    expect(noBridge.effective?.capability).toMatchObject({ approved: false, reason: 'control-endpoint' })
  })

  it('CS-4 — the supervisor starts a capability service only with the runtime: approval missing is `approval-required`, an approved service is refused `capability-control-unavailable` until the runtime lands', async () => {
    const spawn = vi.fn(() => fakeChild())
    const logs: string[] = []
    interface SupervisorLike {
      startAll(): Promise<void>
      state(name: string): { readonly status: string; readonly reason?: string }
    }
    const start = (policies: Record<string, unknown>): SupervisorLike => {
      const service = declaration()
      return createServiceSupervisor({
        module: 'm',
        capabilities: { services: [service] } as ModuleCapabilities,
        config: configOf(service, policies),
        roots: { app: '/app', userData: '/data' },
        emit: () => true,
        log: (line) => { logs.push(line); return undefined },
        spawnImpl: spawn as never,
        fetchImpl: vi.fn(async () => ({ ok: true, status: 200, text: async () => 'ok' })) as never,
        stopGraceMs: 20,
      }) as unknown as SupervisorLike
    }
    const missing = start({ services: {}, _control: {} })
    await missing.startAll()
    expect(missing.state('gnosis').status, 'no policy approval means no start').toBe('approval-required')

    const approved = start({ services: { gnosis: snapshot() as never }, _control: { gnosis: { controlPublicKeys: [controlKey() as never] } } })
    await approved.startAll()
    expect(approved.state('gnosis')).toMatchObject({ status: 'refused', reason: 'capability-control-unavailable' })
    expect(spawn, 'no child is spawned without the capability runtime').not.toHaveBeenCalled()
    expect(logs).toContain('service-capability-unavailable')
  })

  it('CS-5 — the invocation register: a handle binds one module and one live invocation, and is gone at settle', () => {
    const caller = {
      principalId: 'principal-1',
      roles: ['admin'],
      kind: 'human' as const,
      transport: 'window' as const,
      sessionId: 'session-1',
      correlationId: 'corr-1',
      groups: ['read'],
      sessionExpiresAt: '2026-12-24T00:00:00Z',
      mutatingToolNames: ['provident.dispatch'],
      localOrigin: 'app://provident',
      boundary: 'ui' as const,
    }
    const context = mintInvocation(caller, 'm')
    expect(typeof context.invocation, 'the handle is an opaque symbol').toBe('symbol')
    expect(activeInvocations()).toBe(1)
    expect(resolveInvocation(context.invocation, 'm'), 'the same module resolves the live invocation').toEqual(context)
    expect(context, 'Runestone FR-FOUNDATION-02: the trusted context fields survive the register').toMatchObject({ groups: ['read'], sessionExpiresAt: '2026-12-24T00:00:00Z', mutatingToolNames: ['provident.dispatch'], localOrigin: 'app://provident', boundary: 'ui' })
    expect(resolveInvocation(context.invocation, 'other'), 'another module cannot use it').toBeNull()
    settleInvocation(context.invocation)
    expect(resolveInvocation(context.invocation, 'm'), 'a settled handle is foreign to every module').toBeNull()
    expect(activeInvocations()).toBe(0)
  })

  it('CS-10 — the policy allowlist boundary: 64 module names are admitted, 65 are refused by name, and the digest covers the sorted set', () => {
    const names = (count: number): string[] => Array.from({ length: count }, (_, index) => `m${String(index).padStart(2, '0')}`).sort()
    const policy64 = { audience: 'emerald-gnosis', scope: 'emerald-store:gnosis', keyIdRef: 'ring-1', allowedModules: names(MAX_POLICY_MODULES) }
    const snap64 = { ...policy64, policyDigest: capabilityPolicyDigest(policy64), approvedAt: '2026-12-22T00:00:00Z', approvedBy: 'operator' }
    expect(capabilitySnapshotProblemFor(snap64), '64 entries are the canonical bound').toBeNull()
    const service = declaration()
    const approved = effectiveService('m00', service, { enabled: true }, { services: { gnosis: snap64 as never }, _control: { gnosis: { controlPublicKeys: [controlKey() as never] } } } as never)
    expect(approved.effective?.capability).toMatchObject({ approved: true })
    const policy65 = { ...policy64, allowedModules: names(MAX_POLICY_MODULES + 1) }
    const snap65 = { ...policy65, policyDigest: capabilityPolicyDigest(policy65), approvedAt: '2026-12-22T00:00:00Z', approvedBy: 'operator' }
    expect(capabilitySnapshotProblemFor(snap65), '65 entries are refused by field').toBe('capabilityPolicy.allowedModules')
    const denied = effectiveService('m00', service, { enabled: true }, { services: { gnosis: snap65 as never }, _control: { gnosis: { controlPublicKeys: [controlKey() as never] } } } as never)
    expect(denied.effective?.capability).toMatchObject({ approved: false, reason: 'policy-malformed' })
  })

  it('CS-11 — the panel acts are one snapshot and one control key: the host digest, the sorted-unique allowlist and the file round trip', () => {
    const acted = capabilityPolicyAction({ services: {} }, 'gnosis', {
      audience: 'emerald-gnosis',
      scope: 'emerald-store:gnosis',
      keyIdRef: 'ring-1',
      allowedModules: ['m2', 'm1', 'm1'],
      approvedBy: 'operator',
      approvedAt: '2026-12-22T00:00:00Z',
    })
    expect(acted.refusal).toBeUndefined()
    expect(acted.snapshot).toMatchObject({
      allowedModules: ['m1', 'm2'],
      policyDigest: capabilityPolicyDigest({ audience: 'emerald-gnosis', scope: 'emerald-store:gnosis', allowedModules: ['m1', 'm2'], keyIdRef: 'ring-1' }),
      approvedBy: 'operator',
    })
    const keyed = withControlKey(acted.config as ServiceConfig, 'gnosis', {
      kid: 'control-1',
      publicKey: 'PEM',
      notBefore: '2020-01-01T00:00:00Z',
      approvedBy: 'operator',
      approvedAt: '2026-12-22T00:00:00Z',
    })
    expect(controlKeyState(keyed, 'gnosis')).toMatchObject([{ kid: 'control-1', state: 'active', approvedBy: 'operator' }])
    const dir = mkdtempSync(join(tmpdir(), 'capability-config-'))
    try {
      expect(writeServiceConfig(dir, keyed)).toEqual({ ok: true })
      const read = readServiceConfig(dir)
      expect(read.refusal).toBeUndefined()
      expect(read.config.capabilityPolicies?.services?.gnosis?.policyDigest).toBe(acted.snapshot?.policyDigest)
      expect(read.config.capabilityPolicies?._control?.gnosis?.controlPublicKeys).toMatchObject([{ kid: 'control-1' }])
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
  it('CS-12 — the supervisor acquires the service-level runtime for an approved capability service: the handshake lands, one child spawns, and the last release stops it', async () => {
    const controlPair = generateControlKeyPair()
    const { PassThrough } = await import('node:stream')
    const { EventEmitter } = await import('node:events')
    const toBridge = new PassThrough()
    const fromBridge = new PassThrough()
    const child = new EventEmitter() as EventEmitter & { stdout: PassThrough; stderr: PassThrough; stdio: unknown[]; kill: () => boolean }
    child.stdout = new PassThrough()
    child.stderr = new PassThrough()
    child.stdio = [null, child.stdout, child.stderr, toBridge, fromBridge]
    child.kill = () => { child.emit('exit', 0, 'SIGTERM'); return true }
    const frames: Record<string, unknown>[] = []
    let buffer = ''
    toBridge.on('data', (chunk: Buffer) => {
      buffer += String(chunk)
      let at = buffer.indexOf('\n')
      while (at >= 0) {
        const line = buffer.slice(0, at)
        buffer = buffer.slice(at + 1)
        if (line !== '') {
          const frame = JSON.parse(line) as Record<string, unknown>
          frames.push(frame)
          fromBridge.write(`${JSON.stringify({ seq: frame['seq'], applied: true })}\n`)
        }
        at = buffer.indexOf('\n')
      }
    })
    fromBridge.write(`${JSON.stringify({ op: 'controlHello', connNonce: 'd'.repeat(32) })}\n`)
    const service = declaration()
    const policies = {
      services: { gnosis: snapshot() as never },
      _control: { gnosis: { controlPublicKeys: [{ ...controlKey(), publicKey: controlPair.publicKey }] } },
    }
    const spawn = vi.fn(() => child)
    const supervisor = createServiceSupervisor({
      module: 'm',
      capabilities: { services: [service] } as ModuleCapabilities,
      config: configOf(service, policies),
      roots: { app: '/app', userData: '/data' },
      emit: () => true,
      log: () => undefined,
      spawnImpl: spawn as never,
      readControlKey: async (kid: string) => (kid === 'control-1' ? controlPair.privateKey : null),
      fetchImpl: vi.fn(async () => ({ ok: true, status: 200, text: async () => 'ok' })) as never,
      stopGraceMs: 10,
    }) as never as { startAll(): Promise<void>; stopAll(): Promise<void>; state(name: string): { readonly status: string } }
    await supervisor.startAll()
    expect(spawn, 'the runtime is the one spawner').toHaveBeenCalledTimes(1)
    expect(supervisor.state('gnosis').status).toBe('ready')
    expect(frames.map((frame) => frame['op'])).toContain('controlAuth')
    await supervisor.stopAll()
    expect(supervisor.state('gnosis').status).toBe('stopped')
  })

  it('CS-13 — a capability declaration is never the legacy resolution: with no operator entry it is disabled, not an approved endpoint', () => {
    const service = external()
    const policies = { services: { gnosis: snapshot() as never }, _control: { gnosis: { controlPublicKeys: [controlKey() as never], bridgePublicKeys: [controlKey() as never], controlEndpoint: 'http://127.0.0.1:2/control' } } }
    const answer = effectiveService('m', service, undefined, policies as never).effective
    expect(answer, 'the policy is not asked; the entry is absent').toBeDefined()
    expect(answer?.legacy, 'capability mode never takes the approval-by-absence arm').toBe(false)
    expect(answer?.enabled).toBe(false)
    expect(answer?.approval).toBe('disabled')
    expect(answer?.capability?.approved, 'the policy itself may be approved while the service is not enabled').toBe(true)
  })

})


const capabilitySnapshotProblemFor = (snapshot: unknown): string | null => capabilitySnapshotProblem(snapshot)
