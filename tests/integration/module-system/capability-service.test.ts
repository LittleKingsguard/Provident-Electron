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

import { admitServices } from '../../../src/main/modules/admission.js'
import { activeInvocations, mintInvocation, resolveInvocation, settleInvocation } from '../../../src/main/modules/invocation.js'
import { capabilityPolicyDigest, effectiveService, type ServiceConfig } from '../../../src/main/modules/service-config.js'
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
    const caller = { principalId: 'principal-1', roles: ['admin'], kind: 'human' as const, transport: 'window' as const, sessionId: 'session-1', correlationId: 'corr-1' }
    const context = mintInvocation(caller, 'm')
    expect(typeof context.invocation, 'the handle is an opaque symbol').toBe('symbol')
    expect(activeInvocations()).toBe(1)
    expect(resolveInvocation(context.invocation, 'm'), 'the same module resolves the live invocation').toEqual(context)
    expect(resolveInvocation(context.invocation, 'other'), 'another module cannot use it').toBeNull()
    settleInvocation(context.invocation)
    expect(resolveInvocation(context.invocation, 'm'), 'a settled handle is foreign to every module').toBeNull()
    expect(activeInvocations()).toBe(0)
  })
})
