// src/main/modules/bridge.ts — **THE HOST BRIDGE'S PORT** (FR-PROVIDENT-ELECTRON-01, Stage F; `D-640`).
//
// WHAT IT IS. The canonical `BridgePort`: a state machine over bridge targets, a status a caller reads, a static address for a
// local web app, and the phase-1 cache ABSENCE answered by name. Firmament stays external — this host opens no socket of its
// own here; the transport is INJECTED, which is what lets a battery drive every transition without a peer and what keeps
// TLS in the vault rather than in this file.
//
// THE WIRE SHAPES CARRY NO `schemaVersion` (canonical `BridgeTarget`/`BridgeStatus`): they are what crosses to the far side.
// The durable CONFIG record does carry one, and it names vault references only — a `clientCertSecretRef`, never a PEM and
// never a private key.
//
// THE STATES: `offline` → `connecting` → `connected` | `failed`; `connected` → `disconnecting`? The canonical wire set is
// `offline`, `connecting`, `connected`, `reconnecting`, `failed`, `disconnected`. `offline-caching` is a WIRE value the
// phase-1 host REFUSES (`bridge-cache-unsupported`) and never stores.
import { ASTRAL_LIMITS } from '../../shared/astral-contracts.js'
import type {
  AstralAnswer,
  BridgeConfigRecord,
  BridgePort,
  BridgeState,
  BridgeStatus,
  BridgeTarget,
} from '../../shared/astral-contracts.js'
import type { Refusal, RefusalName } from '../../shared/refusal.js'

const refuse = (reason: RefusalName, subject: string, message: string): Refusal => ({ status: 'refused', reason, subject, message })
const isObject = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value)

const MAX_TARGETS = Number(ASTRAL_LIMITS.bridge.maxTargets)
const BACKOFF_MIN = Number(ASTRAL_LIMITS.bridge.reconnectBackoffMinMs)
const BACKOFF_MAX = Number(ASTRAL_LIMITS.bridge.reconnectBackoffMaxMs)
const RECONNECT_MAX = Number(ASTRAL_LIMITS.bridge.reconnectMaxAttempts)
const TARGET_ID = /^[a-z0-9][a-z0-9._-]{0,127}$/u
const KINDS: ReadonlySet<string> = new Set(['provident-app', 'local-web-app'])

/** **THE CLOSED TRANSITION TABLE** (canonical `validateBridgeStateTransition`): every move this host allows, and
 *  `offline-caching` is not in it — asking for it is `bridge-cache-unsupported`. */
const TRANSITIONS: Readonly<Record<BridgeState, readonly BridgeState[]>> = {
  offline: ['connecting'],
  connecting: ['connected', 'failed'],
  connected: ['reconnecting', 'disconnected', 'failed'],
  // **A RETRY WITHIN THE RECONNECT WINDOW IS `reconnecting` AGAIN** (`D-642`): the state names the window, and the attempt
  // count is what bounds it — so `reconnecting` may re-enter itself, and a `failed` connect may begin a reconnect window.
  reconnecting: ['reconnecting', 'connected', 'failed', 'disconnected'],
  failed: ['connecting', 'reconnecting', 'disconnected'],
  disconnected: ['connecting'],
  'offline-caching': [],
}

export interface BridgeOptions {
  readonly now?: () => number
  /** **THE TRANSPORT IS INJECTED**: a battery answers without a peer, and a host that speaks mTLS answers through its vault
   *  references. Absent is a bridge that can be CONFIGURED and READ but never connected — a lawful absence, refused at the
   *  connect (`bridge-connect-failed`). */
  readonly connect?: (target: BridgeTarget, config: BridgeConfigRecord | null) => Promise<boolean>
  readonly disconnect?: (bridgeId: string) => Promise<void>
}

export interface HostBridge {
  readonly port: BridgePort
  /** **THE RECONNECT'S DECISION** (canonical backoff): the attempt's next delay, doubling to the canonical ceiling and
   *  refusing `bridge-connect-failed` once the canonical attempt count is spent. Pure: no timer, no socket — a host that owns a
   *  clock schedules the turn this answers. */
  reconnect(bridgeId: string): Promise<AstralAnswer<{ readonly status: BridgeStatus; readonly nextDelayMs: number }>>
  /** The durable config record for a target, operator-only to write, vault references only. */
  configure(record: unknown, authority: { readonly kind: string }): AstralAnswer<BridgeConfigRecord>
  configOf(bridgeId: string): BridgeConfigRecord | null
}

export function createHostBridge(options: BridgeOptions): HostBridge {
  const now = options.now ?? (() => Date.now())
  const statuses = new Map<string, BridgeStatus>()
  const configs = new Map<string, BridgeConfigRecord>()
  const attempts = new Map<string, number>()

  const idFor = (target: BridgeTarget): string => `bridge-${target.targetId}`
  const statusOf = (bridgeId: string): BridgeStatus | undefined => statuses.get(bridgeId)

  const targetOf = (input: unknown): AstralAnswer<BridgeTarget> => {
    if (!isObject(input)) return refuse('bridge-target-invalid', 'target', 'a target is a record')
    const targetId = input['targetId']
    const kind = input['kind']
    if (typeof targetId !== 'string' || !TARGET_ID.test(targetId)) return refuse('bridge-target-invalid', String(targetId ?? '(none)').slice(0, 96), 'a target id is a bounded name')
    if (typeof kind !== 'string' || !KINDS.has(kind)) return refuse('bridge-target-invalid', targetId, 'the closed kinds are provident-app and local-web-app')
    if (statuses.size >= MAX_TARGETS && !statuses.has(idFor({ targetId, kind: kind as BridgeTarget['kind'] }))) {
      return refuse('bridge-target-invalid', targetId, 'the target set is at its bound')
    }
    return { targetId, kind: kind as BridgeTarget['kind'], ...(typeof input['label'] === 'string' ? { label: input['label'].slice(0, 128) } : {}) }
  }

  const move = (status: BridgeStatus, to: BridgeState): AstralAnswer<BridgeStatus> => {
    if (to === 'offline-caching') return refuse('bridge-cache-unsupported', status.bridgeId, 'phase 1 keeps no cache')
    if (!TRANSITIONS[status.state].includes(to)) return refuse('bridge-state-refused', status.bridgeId, `'${status.state}' does not move to '${to}'`)
    const next: BridgeStatus = { ...status, state: to }
    statuses.set(status.bridgeId, next)
    return next
  }

  const port: BridgePort = {
    async getStatus(bridgeId, target) {
      const id = bridgeId ?? (target === undefined ? undefined : idFor(target))
      if (id === undefined) {
        const all = [...statuses.values()]
        if (all.length === 0) return refuse('bridge-id-unknown', '(none)', 'no bridge stands')
        return all[0]
      }
      const held = statusOf(id)
      if (held === undefined) return refuse('bridge-id-unknown', id, 'no bridge stands at that id')
      return held
    },

    async connect(target) {
      const checked = targetOf(target)
      if ('status' in checked) return checked
      const bridgeId = idFor(checked)
      const standing = statuses.get(bridgeId) ?? { bridgeId, state: 'offline' as BridgeState, target: checked, encryptedSession: true }
      const connecting = move(standing, 'connecting')
      if ('status' in connecting) return connecting
      const config = configs.get(bridgeId) ?? null
      let ok = false
      try {
        ok = options.connect === undefined ? false : await options.connect(checked, config)
      } catch {
        ok = false
      }
      const settled = move(statuses.get(bridgeId)!, ok ? 'connected' : 'failed')
      if (!('status' in settled) && ok) {
        // **THE SESSION IS ENCRYPTED UNLESS THE OPERATOR SAYS OTHERWISE** (`encryptedSessionDisabled`): the wire carries the
        // bit, and phase 1 has no cache to fall back to.
        statuses.set(bridgeId, { ...settled, encryptedSession: config?.encryptedSessionDisabled !== true })
      }
      return 'status' in settled ? settled : statuses.get(bridgeId)!
    },

    async disconnect(bridgeId) {
      const held = statusOf(bridgeId)
      if (held === undefined) return refuse('bridge-id-unknown', bridgeId, 'no bridge stands at that id')
      try {
        await options.disconnect?.(bridgeId)
      } catch { /* a transport that fails to close still leaves the state machine able to say so */ }
      const settled = move(held, 'disconnected')
      return settled
    },

    async getStaticAddress(bridgeId) {
      const held = statusOf(bridgeId)
      if (held === undefined) return refuse('bridge-id-unknown', bridgeId, 'no bridge stands at that id')
      if (held.target.kind !== 'local-web-app') return refuse('bridge-static-address-unavailable', bridgeId, 'only a local web app has a static address')
      const address = `http://127.0.0.1:0/bridge/${held.target.targetId}`
      return { bridgeId, staticAddress: address, provisioned: held.state === 'connected' }
    },

    async getPhase1CacheStatus(bridgeId) {
      void bridgeId
      return refuse('bridge-cache-unsupported', 'bridge', 'phase 1 keeps no cache')
    },
  }

  return {
    port,

    async reconnect(bridgeId) {
      const held = statusOf(bridgeId)
      if (held === undefined) return refuse('bridge-id-unknown', bridgeId, 'no bridge stands at that id')
      const spent = attempts.get(bridgeId) ?? 0
      if (spent >= RECONNECT_MAX) return refuse('bridge-connect-failed', bridgeId, `the canonical attempt count (${String(RECONNECT_MAX)}) is spent`)
      const reconnecting = move(held, 'reconnecting')
      if ('status' in reconnecting) return reconnecting
      attempts.set(bridgeId, spent + 1)
      const nextDelayMs = Math.min(BACKOFF_MIN * 2 ** spent, BACKOFF_MAX)
      return { status: reconnecting, nextDelayMs }
    },

    configure(record, authority) {
      if (authority?.kind !== 'operator-origin' && authority?.kind !== 'stdio-admin') {
        return refuse('admin-forbidden', String(authority?.kind ?? '(no authority)'), 'a bridge config is written by the operator origin or the stdio admin')
      }
      if (!isObject(record)) return refuse('config-invalid', 'bridge', 'a bridge config is a record')
      const target = targetOf(record['target'])
      if ('status' in target) return target
      const remote = record['remoteEndpoint']
      if (typeof remote !== 'string' || !/^(?:https|wss):\/\//u.test(remote)) return refuse('config-invalid', target.targetId, 'a remote endpoint is https: or wss:')
      const certRef = record['clientCertSecretRef']
      if (typeof certRef !== 'string' || certRef === '') return refuse('secret-ref-invalid', target.targetId, 'a client certificate is a VAULT REFERENCE')
      if (certRef.includes('PRIVATE KEY')) return refuse('secret-ref-invalid', target.targetId, 'an inline key is not a reference')
      const bridgeId = idFor(target)
      const standing = configs.get(bridgeId)
      const config: BridgeConfigRecord = {
        schemaVersion: 1,
        bridgeId,
        target,
        remoteEndpoint: remote,
        clientCertSecretRef: certRef,
        enabled: record['enabled'] !== false,
        version: (standing?.version ?? 0) + 1,
        ...(typeof record['caCertificateSecretRef'] === 'string' ? { caCertificateSecretRef: record['caCertificateSecretRef'] } : {}),
        ...(typeof record['label'] === 'string' ? { label: record['label'].slice(0, 128) } : {}),
        updatedAt: now(),
        updatedBy: 'operator',
        ...(record['encryptedSessionDisabled'] === true ? { encryptedSessionDisabled: true } : {}),
      }
      configs.set(bridgeId, config)
      return config
    },

    configOf(bridgeId) {
      return configs.get(bridgeId) ?? null
    },
  }
}
