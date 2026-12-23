// src/main/modules/capability-control.ts — **THE AUTHENTICATED CONTROL CHANNEL** (FR-FOUNDATION-01, `0.5.0`; the canonical's
// `controlChannel`). The host opens one control connection per service: a spawned bridge's OS-private fd3/fd4 pipe pair
// (control frames only; stdout/stderr stay log pipes), or — for an external service — a mutually authenticated loopback
// socket. The first frame is the bridge's `controlHello {connNonce}`; the host answers `controlAuth` with a signed control
// capability bound to that nonce; every later frame is host→bridge with a monotonic `seq`, and the bridge acks each one.
//
// **THE HOST NEVER SENDS KEY OR REVOCATION STATE BEFORE `controlAuth` IS ACKED.** A frame over the size bound is refused
// before the JSON parse, a gap or an out-of-order ack forces a resync (fresh connection, fresh nonce, full snapshot), and a
// duplicate ack is idempotent. The control capability's private key is the operator-provisioned control key; the capability
// ring's private keys never ride this channel (only their public halves do).
import { connect as netConnect, type Socket } from 'node:net'
import { connect as tlsConnect } from 'node:tls'
import { TextDecoder } from 'node:util'

import { CONTROL_MAX_MESSAGE_BYTES } from '../../shared/capability.js'
import type { ControlSigning } from './capability-signer.js'

/** One host→bridge operation (the canonical's `BridgeControlMessage` arm, without the `seq` the channel adds). */
export type ControlOperation =
  | { readonly op: 'controlAuth'; readonly capability: string }
  | { readonly op: 'provisionKey'; readonly kid: string; readonly alg: 'Ed25519'; readonly publicKey: string; readonly notBefore: string; readonly notAfter?: string }
  | { readonly op: 'overlapKey'; readonly kid: string; readonly overlapUntil: string }
  | { readonly op: 'retireKey'; readonly kid: string }
  | { readonly op: 'revoke'; readonly subject: { readonly kind: 'principal' | 'session' | 'module' | 'jti'; readonly value: string }; readonly at: string; readonly retainUntil: string; readonly reason?: string }
  | { readonly op: 'policyUpdate'; readonly policyDigest: string; readonly audience: string; readonly scope: string; readonly allowedModules: readonly string[]; readonly keyIdRef: string }

export interface ControlAck {
  readonly seq: number
  readonly applied: boolean
  readonly error?: string
}

export interface BridgeHello {
  readonly op: 'controlHello'
  readonly connNonce: string
  /** The external bridge's identity: the operator-provisioned key id and its signature over the connection nonce. */
  readonly bridgeKid?: string
  readonly bridgeSignature?: string
}

/** A bidirectional line transport: the local arm is the fd3/fd4 pair, the external one is a loopback socket. */
export interface ControlTransport {
  send(line: string): void
  onLine(handler: (line: string) => void): void
  onClose(handler: (reason: string) => void): void
  close(): void
}

export interface ControlChannelOptions {
  readonly service: string
  readonly transport: ControlTransport
  /** Sign the control capability for the bridge's `connNonce`; the operator-provisioned control key is the signer's. */
  readonly signControl: (connNonce: string) => ControlSigning
  /** **THE EXTERNAL ARM'S SECOND HALF**: verify the bridge's hello identity. Absent trusts the OS-private spawned pipes. */
  readonly verifyBridge?: (hello: BridgeHello) => boolean
  readonly timeoutMs?: number
}

export interface ControlChannel {
  /** Wait for `controlHello`, send `controlAuth`, and resolve after its ack. Any failure rejects and closes. */
  start(): Promise<void>
  /** Send one operation with the next `seq` and wait for its ack. */
  send(operation: ControlOperation): Promise<ControlAck>
  /** The last `seq` the host has sent (0 before the auth frame). */
  seq(): number
  close(reason?: string): void
  /** A close (transport, protocol or resync) is reported once; the supervisor refuses the service on it. */
  onClose(handler: (reason: string) => void): void
}

const DEFAULT_TIMEOUT_MS = 10_000
const NONCE = /^[0-9a-f]{32}$/u

interface Pending {
  readonly resolve: (ack: ControlAck) => void
  readonly reject: (error: Error) => void
  readonly timer: ReturnType<typeof setTimeout>
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

export function createControlChannel(options: ControlChannelOptions): ControlChannel {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS
  const pending = new Map<number, Pending>()
  const closeHandlers = new Set<(reason: string) => void>()
  let nextSeq = 1
  let lastAcked = 0
  let started = false
  let closed: string | null = null
  let startResolve: (() => void) | null = null
  let startReject: ((error: Error) => void) | null = null
  let startTimer: ReturnType<typeof setTimeout> | null = null
  let buffer = ''
  let overlong = false
  let helloSeen = false

  const report = (reason: string): void => {
    if (closed !== null) return
    closed = reason
    if (startTimer !== null) clearTimeout(startTimer)
    startReject?.(new Error(reason))
    startResolve = null
    startReject = null
    for (const held of pending.values()) {
      clearTimeout(held.timer)
      held.reject(new Error(reason))
    }
    pending.clear()
    try {
      options.transport.close()
    } catch {
      // the descriptor is already gone; the state, not the close, is the authority
    }
    for (const handler of closeHandlers) {
      try {
        handler(reason)
      } catch {
        // a close listener cannot fail the close
      }
    }
  }

  const acceptAck = (frame: Record<string, unknown>): void => {
    const seq = frame['seq']
    const applied = frame['applied']
    if (typeof seq !== 'number' || !Number.isInteger(seq) || seq < 1) return report('control-malformed')
    if (typeof applied !== 'boolean') return report('control-malformed')
    const error = typeof frame['error'] === 'string' && frame['error'] !== '' ? frame['error'] : undefined
    const ack: ControlAck = { seq, applied, ...(error === undefined ? {} : { error }) }
    const held = pending.get(seq)
    if (held !== undefined) {
      pending.delete(seq)
      clearTimeout(held.timer)
      lastAcked = Math.max(lastAcked, seq)
      held.resolve(ack)
      return
    }
    // **DUPLICATE ACKS ARE IDEMPOTENT; A GAP IS A RESYNC** (the canonical's ordering rule): an ack at or below the last one
    // is the bridge repeating itself, while an ack for a frame the host never sent means the stream lost one.
    if (seq <= lastAcked) return
    report('control-resync-required')
  }

  const acceptHello = (frame: Record<string, unknown>): void => {
    if (helloSeen) return report('control-hello-duplicate')
    const nonce = frame['connNonce']
    if (typeof nonce !== 'string' || !NONCE.test(nonce)) return report('control-hello-malformed')
    const hello: BridgeHello = {
      op: 'controlHello',
      connNonce: nonce,
      ...(typeof frame['bridgeKid'] === 'string' ? { bridgeKid: frame['bridgeKid'] } : {}),
      ...(typeof frame['bridgeSignature'] === 'string' ? { bridgeSignature: frame['bridgeSignature'] } : {}),
    }
    if (options.verifyBridge !== undefined && !options.verifyBridge(hello)) return report('control-bridge-unauthenticated')
    helloSeen = true
    const signed = options.signControl(nonce)
    if (!signed.ok) return report(`control-auth-unavailable:${signed.reason}`)
    const seq = nextSeq
    nextSeq += 1
    const timer = setTimeout(() => report('control-auth-timeout'), timeoutMs)
    pending.set(seq, {
      resolve: (ack) => {
        // **A REFUSED `controlAuth` CLOSES THE CONNECTION WITH ZERO STATE CHANGE** (the canonical's order): the bridge's
        // `applied:false` is a named refusal, never a channel that stays open for the snapshot.
        if (!ack.applied) {
          report(`control-auth-refused:${ack.error ?? 'refused'}`)
          return
        }
        lastAcked = Math.max(lastAcked, ack.seq)
        started = true
        if (startTimer !== null) clearTimeout(startTimer)
        startResolve?.()
        startResolve = null
        startReject = null
      },
      reject: () => undefined,
      timer,
    })
    options.transport.send(`${JSON.stringify({ seq, op: 'controlAuth', capability: signed.token })}\n`)
  }

  const onLine = (line: string): void => {
    if (closed !== null) return
    if (overlong) {
      // the rest of an over-bound line is discarded until its newline, and the connection is already refused
      return
    }
    if (Buffer.byteLength(line, 'utf8') > CONTROL_MAX_MESSAGE_BYTES) return report('control-oversize')
    let parsed: unknown
    try {
      parsed = JSON.parse(line)
    } catch {
      return report('control-malformed')
    }
    if (!isObject(parsed)) return report('control-malformed')
    const op = parsed['op']
    if (op === 'controlHello') return acceptHello(parsed)
    if (parsed['seq'] !== undefined && op === undefined) return acceptAck(parsed)
    // An ack is `{seq, applied}`; every other inbound frame is not the host's to receive.
    if (typeof parsed['seq'] === 'number' && parsed['applied'] !== undefined) return acceptAck(parsed)
    return report('control-malformed')
  }

  options.transport.onLine((line) => {
    if (closed !== null) return
    buffer += `${line}\n`
    let newline = buffer.indexOf('\n')
    while (newline >= 0) {
      const raw = buffer.slice(0, newline)
      buffer = buffer.slice(newline + 1)
      if (raw !== '') {
        if (Buffer.byteLength(raw, 'utf8') > CONTROL_MAX_MESSAGE_BYTES) {
          overlong = true
          report('control-oversize')
          return
        }
        onLine(raw)
      }
      newline = buffer.indexOf('\n')
    }
    if (buffer.length > CONTROL_MAX_MESSAGE_BYTES * 2) {
      buffer = ''
      report('control-oversize')
    }
  })
  options.transport.onClose((reason) => report(reason))

  const channel: ControlChannel = {
    start: (): Promise<void> => new Promise((resolve, reject) => {
      if (closed !== null) {
        reject(new Error(closed))
        return
      }
      if (started) {
        resolve()
        return
      }
      startResolve = resolve
      startReject = reject
      startTimer = setTimeout(() => report('control-hello-timeout'), timeoutMs)
    }),
    send: (operation: ControlOperation): Promise<ControlAck> => new Promise((resolve, reject) => {
      if (closed !== null) {
        reject(new Error(closed))
        return
      }
      if (!started) {
        reject(new Error('control-unauthenticated'))
        return
      }
      const seq = nextSeq
      nextSeq += 1
      const timer = setTimeout(() => {
        pending.delete(seq)
        report('control-ack-timeout')
      }, timeoutMs)
      pending.set(seq, { resolve, reject, timer })
      options.transport.send(`${JSON.stringify({ seq, ...operation })}\n`)
    }),
    seq: (): number => nextSeq - 1,
    close: (reason?: string): void => report(reason ?? 'control-closed'),
    onClose: (handler: (reason: string) => void): void => {
      closeHandlers.add(handler)
    },
  }
  return channel
}

/** **THE EXTERNAL ARM'S TRANSPORT**: a loopback socket whose frames are the same JSON lines. The URL is operator-owned
 *  (`capabilityPolicies._control[service].controlEndpoint`); the http/https scheme picks `net`/`tls`. */
export function connectControlEndpoint(endpoint: string, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<ControlTransport> {
  return new Promise((resolve, reject) => {
    let url: URL
    try {
      url = new URL(endpoint)
    } catch {
      reject(new Error('control-endpoint-malformed'))
      return
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      reject(new Error('control-endpoint-scheme'))
      return
    }
    const port = url.port === '' ? (url.protocol === 'https:' ? 443 : 80) : Number(url.port)
    const socket: Socket = url.protocol === 'https:'
      ? tlsConnect({ host: url.hostname, port, servername: url.hostname })
      : netConnect({ host: url.hostname, port })
    let settled = false
    const timer = setTimeout(() => {
      if (settled) return
      settled = true
      socket.destroy()
      reject(new Error('control-endpoint-timeout'))
    }, timeoutMs)
    const listeners = new Set<(line: string) => void>()
    const enders = new Set<() => void>()
    const decoder = new TextDecoder()
    let buffer = ''
    const ready = (): void => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolve({
        send: (line: string): void => {
          if (!socket.destroyed) socket.write(line)
        },
        onLine: (handler: (line: string) => void): void => {
          listeners.add(handler)
        },
        onClose: (handler: (reason: string) => void): void => {
          enders.add(() => handler('control-socket-closed'))
        },
        close: (): void => {
          socket.destroy()
        },
      })
    }
    // A TLS socket is ready at `secureConnect`; the plain arm at `connect`. Neither ever resolves twice.
    if (url.protocol === 'https:') socket.once('secureConnect', ready)
    else socket.once('connect', ready)
    socket.on('data', (chunk: Buffer) => {
      buffer += decoder.decode(chunk)
      let at = buffer.indexOf('\n')
      while (at >= 0) {
        const line = buffer.slice(0, at).replace(/\r$/u, '')
        buffer = buffer.slice(at + 1)
        if (line !== '') for (const handler of listeners) handler(line)
        at = buffer.indexOf('\n')
      }
    })
    socket.on('error', (error: Error) => {
      if (!settled) {
        settled = true
        clearTimeout(timer)
        reject(error)
      }
    })
    socket.on('close', () => {
      for (const handler of enders) handler()
    })
  })
}
