// tests/integration/module-system/bridge.test.ts — **THE HOST BRIDGE'S PORT** (FR-PROVIDENT-ELECTRON-01, Stage F; `D-640`).
// The state machine, the two kinds, the static address, the phase-1 cache's absence and the vault-only config. UNMARKED and
// GATING (`D-40`).
import { describe, expect, it } from 'vitest'

import { ASTRAL_LIMITS } from '../../../src/shared/astral-contracts.js'
import { createHostBridge } from '../../../src/main/modules/bridge.js'
import type { BridgeTarget } from '../../../src/shared/astral-contracts.js'
import type { Refusal } from '../../../src/shared/refusal.js'

const OPERATOR = { kind: 'operator-origin' } as const
const refusalOf = (answer: unknown): Refusal => {
  const held = answer as Refusal
  if (held?.status !== 'refused') throw new Error(`expected a refusal, got ${JSON.stringify(answer)}`)
  return held
}
const answered = <T>(answer: T | Refusal): T => {
  if ((answer as Refusal)?.status === 'refused') throw new Error(`expected an answer, got ${JSON.stringify(answer)}`)
  return answer as T
}
const target = (over: Record<string, unknown> = {}): BridgeTarget => ({ targetId: 'firmament', kind: 'provident-app', label: 'Firmament', ...over }) as BridgeTarget

describe('bridge · the port and its state machine (`D-640`)', () => {
  it('BR-1 · CONNECT, READ AND DISCONNECT — the status is readable by id and by target, and the states are the wire’s own', async () => {
    const bridge = createHostBridge({ connect: async () => true, disconnect: async () => undefined })
    const connected = answered(await bridge.port.connect(target()))
    expect(connected).toMatchObject({ state: 'connected', encryptedSession: true })
    const byId = answered(await bridge.port.getStatus(connected.bridgeId))
    expect(byId.state).toBe('connected')
    const byTarget = answered(await bridge.port.getStatus(undefined, target()))
    expect(byTarget.bridgeId).toBe(connected.bridgeId)
    expect(answered(await bridge.port.disconnect(connected.bridgeId)).state).toBe('disconnected')
  })

  it('BR-2 · THE TRANSITION TABLE AND THE TARGET GRAMMAR — a refused kind, a malformed id and a failed connect are each a named answer', async () => {
    const bridge = createHostBridge({ connect: async () => false })
    expect(refusalOf(await bridge.port.connect(target({ kind: 'carrier-pigeon' }))).reason).toBe('bridge-target-invalid')
    expect(refusalOf(await bridge.port.connect(target({ targetId: 'Bad Id' }))).reason).toBe('bridge-target-invalid')
    const failed = answered(await bridge.port.connect(target()))
    expect(failed.state, 'a transport that refuses lands `failed`, never a fabricated connected').toBe('failed')
  })

  it('BR-3 · AN UNKNOWN ID AND A STATE A TRANSPORT CANNOT REACH — `bridge-id-unknown` for a stranger, and no transition invents a state', async () => {
    const bridge = createHostBridge({ connect: async () => true })
    expect(refusalOf(await bridge.port.disconnect('bridge-nobody')).reason).toBe('bridge-id-unknown')
    expect(refusalOf(await bridge.port.getStatus('bridge-nobody')).reason).toBe('bridge-id-unknown')
    answered(await bridge.port.connect(target()))
    expect(refusalOf(await bridge.port.getPhase1CacheStatus('bridge-firmament')).reason, 'phase 1 keeps no cache').toBe('bridge-cache-unsupported')
  })

  it('BR-4 · THE STATIC ADDRESS IS A LOCAL WEB APP’S — `provisioned` follows the connection, and a provident-app refuses', async () => {
    const bridge = createHostBridge({ connect: async () => true })
    const web = answered(await bridge.port.connect(target({ targetId: 'web', kind: 'local-web-app' })))
    const address = answered(await bridge.port.getStaticAddress(web.bridgeId))
    expect(address.staticAddress).toContain('/bridge/web')
    expect(address.provisioned).toBe(true)
    const app = answered(await bridge.port.connect(target()))
    expect(refusalOf(await bridge.port.getStaticAddress(app.bridgeId)).reason).toBe('bridge-static-address-unavailable')
  })

  it('BR-5 · THE CONFIG IS THE OPERATOR’S AND HOLDS VAULT REFERENCES ONLY — a module authority refuses, an inline key refuses, and the encrypted-session bit rides the record', async () => {
    const bridge = createHostBridge({ connect: async () => true })
    const config = answered(bridge.configure({ target: target(), remoteEndpoint: 'wss://firmament.example/bridge', clientCertSecretRef: 'vault:bridge/cert', encryptedSessionDisabled: true }, OPERATOR))
    expect(config.version).toBe(1)
    expect(config.encryptedSessionDisabled).toBe(true)
    answered(bridge.configure({ target: target(), remoteEndpoint: 'wss://firmament.example/bridge', clientCertSecretRef: 'vault:bridge/cert' }, OPERATOR))
    expect(bridge.configOf('bridge-firmament')?.version, 'a second write moves the version').toBe(2)

    expect(refusalOf(bridge.configure({ target: target(), remoteEndpoint: 'wss://x.example', clientCertSecretRef: 'vault:x' }, { kind: 'module' })).reason).toBe('admin-forbidden')
    expect(refusalOf(bridge.configure({ target: target(), remoteEndpoint: 'wss://x.example', clientCertSecretRef: '-----BEGIN PRIVATE KEY-----' }, OPERATOR)).reason).toBe('secret-ref-invalid')
    expect(refusalOf(bridge.configure({ target: target(), remoteEndpoint: 'http://plain.example', clientCertSecretRef: 'vault:x' }, OPERATOR)).reason).toBe('config-invalid')
  })

  it('BR-7 · THE RECONNECT DECISION — the delay doubles to the canonical ceiling, and a spent attempt count answers `bridge-connect-failed`', async () => {
    const bridge = createHostBridge({ connect: async () => false })
    answered(await bridge.port.connect(target()))
    const first = answered(await bridge.reconnect('bridge-firmament'))
    expect(first.nextDelayMs).toBe(Number(ASTRAL_LIMITS.bridge.reconnectBackoffMinMs))
    expect(first.status.state).toBe('reconnecting')
    let spent = 1
    let last = first.nextDelayMs
    for (let attempt = 1; attempt < Number(ASTRAL_LIMITS.bridge.reconnectMaxAttempts); attempt += 1) {
      const next = answered(await bridge.reconnect('bridge-firmament'))
      expect(next.nextDelayMs, 'the ceiling is the canonical maximum').toBeLessThanOrEqual(Number(ASTRAL_LIMITS.bridge.reconnectBackoffMaxMs))
      expect(next.nextDelayMs, 'and the delay never shrinks').toBeGreaterThanOrEqual(last)
      last = next.nextDelayMs
      spent += 1
    }
    expect(spent).toBe(Number(ASTRAL_LIMITS.bridge.reconnectMaxAttempts))
    expect(refusalOf(await bridge.reconnect('bridge-firmament')).reason).toBe('bridge-connect-failed')
  })

  it('BR-6 · A CONNECTED BRIDGE CARRIES THE CONFIG’S SESSION BIT — the wire says whether the session is encrypted, and the phase-1 absence is never a state', async () => {
    const bridge = createHostBridge({ connect: async () => true })
    answered(bridge.configure({ target: target(), remoteEndpoint: 'wss://firmament.example/bridge', clientCertSecretRef: 'vault:bridge/cert', encryptedSessionDisabled: true }, OPERATOR))
    const connected = answered(await bridge.port.connect(target()))
    expect(connected.encryptedSession, 'the operator disabled encryption, and the wire says so').toBe(false)
    expect(connected.state).not.toBe('offline-caching')
  })
})
