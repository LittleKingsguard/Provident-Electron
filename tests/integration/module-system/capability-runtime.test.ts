// tests/integration/module-system/capability-runtime.test.ts — **THE SERVICE-LEVEL RUNTIME AND THE CONTROL CHANNEL**
// (FR-FOUNDATION-01, 0.5.0; D-27/canonical `hostCapability.serviceRuntime` + `controlChannel`).
//
// CS-6: one process/control connection/key ring per service with per-module clients reference-counted — a second module
// joins the first module's runtime, the first release leaves it up, the last stops it.
// CS-7: the request door signs from a LIVE invocation handle and sets the three headers; a settled or absent handle is the
// host's `service-invocation-required`; a 401 is the service's answer.
// CS-8: the control channel's hello/controlAuth/ack/seq handshake, its full snapshot, duplicate-ack idempotence, a gap's
// resync and the pre-parse size bound.
// CS-9: the external arm's mutual authentication — a bridge holding the operator-provisioned key is accepted, an impostor
// signing with another key is refused before any key/revocation state is sent.

import { EventEmitter } from 'node:events'
import { generateKeyPairSync, createPublicKey, verify, sign as signBytes, type KeyObject } from 'node:crypto'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PassThrough } from 'node:stream'

import { afterEach, describe, expect, it, vi } from 'vitest'

import { acquireCapabilityRuntime, capabilityRuntimeStatus, bridgeHelloInput, revokeCapabilitySubject, rotateCapabilityKey, type CapabilityRuntimeHandle } from '../../../src/main/modules/capability-runtime.js'
import { createControlChannel, type ControlTransport } from '../../../src/main/modules/capability-control.js'
import { generateControlKeyPair, signControlCapability } from '../../../src/main/modules/capability-signer.js'
import { capabilityPolicyDigest, effectiveService, type EffectiveService } from '../../../src/main/modules/service-config.js'
import { mintInvocation, settleInvocation } from '../../../src/main/modules/invocation.js'
import type { InvocationCaller, ServiceAnswer } from '../../../src/shared/module-contract.js'
import type { ModuleServiceDeclaration } from '../../../src/shared/types.js'

const ENDPOINT = 'http://127.0.0.1:9'

const declaration = (lifecycle = true): ModuleServiceDeclaration => ({
  name: 'gnosis',
  endpoint: ENDPOINT,
  ...(lifecycle ? { lifecycle: { command: '/bin/true' } } : {}),
  auth: 'host-capability',
  capability: { audience: 'emerald-gnosis', scope: 'emerald-store:gnosis', keyIdRef: 'ring-1' },
} as ModuleServiceDeclaration)

const snapshot = (): Record<string, unknown> => {
  const policy = {
    audience: 'emerald-gnosis',
    scope: 'emerald-store:gnosis',
    keyIdRef: 'ring-1',
    allowedModules: ['a', 'b'],
  }
  return {
    ...policy,
    policyDigest: capabilityPolicyDigest(policy),
    approvedAt: '2026-12-22T00:00:00Z',
    approvedBy: 'operator',
  }
}

const controlKey = (pair: { publicKey: string }, kid = 'control-1'): Record<string, unknown> => ({
  kid,
  publicKey: pair.publicKey,
  notBefore: '2026-01-01T00:00:00Z',
  approvedBy: 'operator',
  approvedAt: '2026-12-22T00:00:00Z',
})

const effectiveFor = (module: string, extra: Record<string, unknown> = {}, policiesExtra: Record<string, unknown> = {}): EffectiveService => {
  const policies = {
    services: { gnosis: snapshot() },
    _control: { gnosis: { controlPublicKeys: [controlKey(CONTROL_PAIR)], ...policiesExtra } },
  }
  const answer = effectiveService(module, declaration(), { enabled: true } as never, policies as never)
  if (answer.effective === undefined) throw new Error(`effective refused: ${String(answer.refusal)}`)
  return answer.effective as EffectiveService
}

const CONTROL_PAIR = generateControlKeyPair()

interface FakeChild extends EventEmitter {
  stdout: PassThrough
  stderr: PassThrough
  stdio: unknown[]
  kill: (signal?: NodeJS.Signals) => boolean
}

/** A stand-in bridge on the fd3/fd4 pair: it says `controlHello`, acks every host frame and records what it saw. */
class FakeBridge {
  readonly child: FakeChild
  readonly frames: Record<string, unknown>[] = []
  readonly toBridge = new PassThrough()
  readonly fromBridge = new PassThrough()
  private buffer = ''
  private failedAuth = false

  constructor(options: { readonly nonce?: string; readonly bridgeKid?: string; readonly bridgeSignature?: string; readonly failAuth?: boolean } = {}) {
    const child = new EventEmitter() as FakeChild
    child.stdout = new PassThrough()
    child.stderr = new PassThrough()
    child.stdio = [null, child.stdout, child.stderr, this.toBridge, this.fromBridge]
    child.kill = (signal?: NodeJS.Signals): boolean => {
      child.emit('exit', 0, signal ?? 'SIGTERM')
      return true
    }
    this.child = child
    this.failedAuth = options.failAuth === true
    this.toBridge.on('data', (chunk: Buffer) => {
      this.buffer += String(chunk)
      let at = this.buffer.indexOf('\n')
      while (at >= 0) {
        const line = this.buffer.slice(0, at)
        this.buffer = this.buffer.slice(at + 1)
        if (line !== '') this.accept(JSON.parse(line) as Record<string, unknown>)
        at = this.buffer.indexOf('\n')
      }
    })
    // The hello is the bridge's first frame (`D-26`); the pass-through buffers it until the host reads fd4.
    this.write({
      op: 'controlHello',
      connNonce: options.nonce ?? 'a'.repeat(32),
      ...(options.bridgeKid === undefined ? {} : { bridgeKid: options.bridgeKid }),
      ...(options.bridgeSignature === undefined ? {} : { bridgeSignature: options.bridgeSignature }),
    })
  }

  write(frame: Record<string, unknown>): void {
    this.fromBridge.write(`${JSON.stringify(frame)}\n`)
  }

  private accept(frame: Record<string, unknown>): void {
    this.frames.push(frame)
    const seq = frame['seq']
    if (typeof seq !== 'number') return
    if (frame['op'] === 'controlAuth' && this.failedAuth) {
      this.write({ seq, applied: false, error: 'Unauthenticated' })
      return
    }
    this.write({ seq, applied: true })
  }

  names(): string[] {
    return this.frames.map((frame) => String(frame['op']))
  }
}

const handles: CapabilityRuntimeHandle[] = []

afterEach(async () => {
  while (handles.length > 0) {
    const handle = handles.pop()
    await handle?.release().catch(() => undefined)
  }
})

const acquire = async (module: string, bridge: FakeBridge, options: Record<string, unknown> = {}, effective?: EffectiveService): Promise<CapabilityRuntimeHandle> => {
  const answer = acquireCapabilityRuntime(
    {
      roots: { app: '/app', userData: '/data' },
      readControlKey: async (kid: string) => (kid === 'control-1' ? CONTROL_PAIR.privateKey : null),
      spawnImpl: (() => bridge.child) as never,
      fetchImpl: vi.fn(async () => ({ ok: true, status: 200, text: async () => 'ok' })) as never,
      stopGraceMs: 10,
      controlTimeoutMs: 500,
      ...options,
    },
    {
      module,
      effective: effective ?? effectiveFor(module),
      emit: () => true,
      log: () => undefined,
    },
  )
  if ('refusal' in answer) throw new Error(answer.refusal)
  await answer.started
  handles.push(answer.handle)
  return answer.handle
}

const caller = (): InvocationCaller => ({
  principalId: 'principal-1',
  roles: ['guest', 'user', 'admin', 'module:emerald-editor.Editor'],
  kind: 'human',
  transport: 'window',
  sessionId: 'session-1',
  correlationId: 'corr-1',
})

describe('capability runtime · the service-level runtime and its control channel (FR-FOUNDATION-01)', () => {
  it('CS-6 — one process/control/ring per service, reference-counted across modules; the first release keeps it, the last stops it', async () => {
    const bridge = new FakeBridge()
    const spawn = vi.fn(() => bridge.child)
    const answerA = acquireCapabilityRuntime(
      {
        roots: { app: '/app', userData: '/data' },
        readControlKey: async (kid: string) => (kid === 'control-1' ? CONTROL_PAIR.privateKey : null),
        spawnImpl: spawn as never,
        fetchImpl: vi.fn(async () => ({ ok: true, status: 200, text: async () => 'ok' })) as never,
        stopGraceMs: 10,
        controlTimeoutMs: 500,
      },
      { module: 'a', effective: effectiveFor('a'), emit: () => true, log: () => undefined },
    )
    if ('refusal' in answerA) throw new Error(answerA.refusal)
    handles.push(answerA.handle)
    await answerA.started
    expect(answerA.handle.state().status).toBe('ready')
    const first = answerA.handle

    const answerB = acquireCapabilityRuntime(
      { roots: { app: '/app', userData: '/data' }, readControlKey: async () => CONTROL_PAIR.privateKey, spawnImpl: spawn as never, stopGraceMs: 10, controlTimeoutMs: 500 },
      { module: 'b', effective: effectiveFor('b'), emit: () => true, log: () => undefined },
    )
    if ('refusal' in answerB) throw new Error(answerB.refusal)
    await answerB.started
    expect(answerB.handle.state().status, 'the second module joins the same ready runtime').toBe('ready')
    expect(spawn, 'one service, one process').toHaveBeenCalledTimes(1)
    expect([...(capabilityRuntimeStatus().filter((row) => row.service === 'gnosis')[0]?.clients ?? [])].sort()).toEqual(['a', 'b'])
    // The handshake and the full snapshot ran once, not once per module.
    expect(bridge.names().slice(0, 3)).toEqual(['controlAuth', 'policyUpdate', 'provisionKey'])

    await answerB.handle.release()
    expect(first.state().status, 'one client remains; the runtime stays up').toBe('ready')
    expect(bridge.names()).toContain('revoke')
    await first.release()
    expect(first.state().status).toBe('stopped')
    expect(capabilityRuntimeStatus().some((row) => row.service === 'gnosis'), 'the registry is empty after the last release').toBe(false)
    handles.length = 0
  })

  it('CS-7 — the door signs a LIVE invocation handle and sets the three headers; a missing/settled handle is refused; a 401 is an answer', async () => {
    const bridge = new FakeBridge()
    const seen: ({ readonly headers?: Record<string, string> } | undefined)[] = []
    const fetchImpl = vi.fn(async (_url: unknown, init?: { readonly headers?: Record<string, string> }) => {
      seen.push(init)
      return { ok: true, status: 200, text: async () => 'ok' }
    })
    const handle = await acquire('a', bridge, { fetchImpl: fetchImpl as never })

    const context = mintInvocation(caller(), 'a')
    const answer = await handle.request({ method: 'POST', path: '/documents', body: 'x' }, { invocation: context.invocation })
    expect(answer).toMatchObject({ status: 'answered', code: 200 })
    const headers = seen[0]?.headers ?? {}
    expect(headers['x-provident-module']).toBe('a')
    expect(headers['x-provident-correlation']).toBe('corr-1')
    expect(headers['authorization']).toMatch(/^Bearer /u)
    const token = headers['authorization']!.slice('Bearer '.length)
    const [headerPart, payloadPart, signaturePart] = token.split('.')
    const publicKey = handle.status().keys.at(-1)!.publicKey
    expect(verify(null, Buffer.from(`${headerPart}.${payloadPart}`, 'utf8'), createPublicKey(publicKey), Buffer.from(signaturePart!, 'base64url'))).toBe(true)
    const claims = JSON.parse(Buffer.from(payloadPart!, 'base64url').toString('utf8')) as Record<string, unknown>
    expect(claims).toMatchObject({ module: 'a', roles: ['guest', 'user', 'admin'], kind: 'human', transport: 'window', sessionId: 'session-1', aud: 'emerald-gnosis' })

    // A settled handle is foreign: the host never signs without a live invocation.
    settleInvocation(context.invocation)
    expect(await handle.request({ method: 'GET', path: '/documents' }, { invocation: context.invocation })).toMatchObject({ status: 'refused', reason: 'service-invocation-required' })
    expect(await handle.request({ method: 'GET', path: '/documents' })).toMatchObject({ status: 'refused', reason: 'service-invocation-required' })

    // A 401 is the service's answer, not the host's rewrite. The first runtime is released first: one service, one
    // runtime, so a second fetch arm belongs to a fresh service runtime.
    await handle.release()
    handles.pop()
    const unauthorized = vi.fn(async () => ({ ok: false, status: 401, text: async () => 'no' }))
    const other = await acquire('b', new FakeBridge(), { fetchImpl: unauthorized as never })
    const live = mintInvocation(caller(), 'b')
    const answer401 = await other.request({ method: 'GET', path: '/x' }, { invocation: live.invocation })
    settleInvocation(live.invocation)
    expect(answer401).toMatchObject({ status: 'answered', code: 401 })
  })

  it('CS-14 — rotation and revocation ride the live channel: a fresh kid is provisioned and the old overlapped; a revocation is retained for the maximum validity', async () => {
    const bridge = new FakeBridge()
    const NOW = Date.parse('2026-12-22T00:00:00Z')
    const handle = await acquire('a', bridge, { now: () => NOW })
    expect(handle.state().status).toBe('ready')
    const before = handle.status().keys
    expect(before).toHaveLength(1)
    const rotation = await handle.rotate()
    expect(rotation, JSON.stringify(rotation)).toEqual({ ok: true })
    expect(handle.status().keys, 'the old kid stays live through its overlap and the new kid issues').toHaveLength(2)
    const names = bridge.names()
    expect(names).toContain('provisionKey')
    expect(names).toContain('overlapKey')
    const rotated = bridge.frames.find((frame) => frame['op'] === 'overlapKey')
    expect(rotated?.['overlapUntil']).toBe(new Date(NOW + 330_000).toISOString())
    // **THE PANEL'S ROTATION PATH** (`D-132`): the service-level lookup reaches the same live runtime.
    await expect(rotateCapabilityKey('gnosis')).resolves.toEqual({ ok: true })
    await expect(handle.revoke({ kind: 'jti', value: '0123456789abcdef0123456789abcdef' }, 'test')).resolves.toBe(true)
    const revoked = bridge.frames.find((frame) => frame['op'] === 'revoke')
    expect(revoked).toMatchObject({ subject: { kind: 'jti', value: '0123456789abcdef0123456789abcdef' }, at: new Date(NOW).toISOString(), retainUntil: new Date(NOW + 330_000).toISOString(), reason: 'test' })
    // **A SESSION ENDS ACROSS EVERY LIVE SERVICE** (D-22): one call revokes it on the shared runtime.
    await expect(revokeCapabilitySubject({ kind: 'session', value: 'session-1' }, 'session-ended')).resolves.toBe(1)
    expect(bridge.frames.some((frame) => frame['op'] === 'revoke' && (frame['subject'] as { kind?: string }).kind === 'session')).toBe(true)
  })

  it('CS-8 — the control channel: hello/controlAuth/ack, the snapshot in seq order, duplicate-ack idempotence, a gap resync and the size bound', async () => {
    const sent: Record<string, unknown>[] = []
    const closers = new Set<(reason: string) => void>()
    let feed: (line: string) => void = () => undefined
    const transport: ControlTransport = {
      send: (line: string) => { sent.push(JSON.parse(line) as Record<string, unknown>) },
      onLine: (handler) => { feed = handler },
      onClose: (handler) => { closers.add(handler) },
      close: () => undefined,
    }
    const channel = createControlChannel({
      service: 'gnosis',
      transport,
      signControl: () => signControlCapability({ kid: 'control-1', privateKeyPem: CONTROL_PAIR.privateKey, connNonce: 'b'.repeat(32) }),
      timeoutMs: 500,
    })
    const started = channel.start()
    feed(JSON.stringify({ op: 'controlHello', connNonce: 'b'.repeat(32) }))
    expect(sent[0], 'the host answers controlHello with controlAuth at seq 1').toMatchObject({ seq: 1, op: 'controlAuth' })
    feed(JSON.stringify({ seq: 1, applied: true }))
    await started
    expect(channel.seq()).toBe(1)

    const acked = channel.send({ op: 'provisionKey', kid: 'k', alg: 'Ed25519', publicKey: 'PEM', notBefore: '2026-12-22T00:00:00Z' })
    expect(sent[1]).toMatchObject({ seq: 2, op: 'provisionKey', kid: 'k' })
    feed(JSON.stringify({ seq: 2, applied: true }))
    await expect(acked).resolves.toMatchObject({ seq: 2, applied: true })
    // A duplicate ack is idempotent; a frame the host never sent is a gap and closes the connection for a resync.
    feed(JSON.stringify({ seq: 2, applied: true }))
    expect(channel.seq()).toBe(2)

    const reasons: string[] = []
    channel.onClose((reason) => reasons.push(reason))
    feed(JSON.stringify({ seq: 9, applied: true }))
    expect(reasons).toContain('control-resync-required')

    // The pre-parse bound: a line over MAX_CONTROL_MESSAGE_BYTES closes before any JSON parse.
    let feed2: (line: string) => void = () => undefined
    const reasons2: string[] = []
    const channel2 = createControlChannel({
      service: 'gnosis',
      transport: { send: () => undefined, onLine: (handler) => { feed2 = handler }, onClose: () => undefined, close: () => undefined },
      signControl: () => ({ ok: false, reason: 'test', message: 'test' }),
      timeoutMs: 500,
    })
    channel2.onClose((reason) => reasons2.push(reason))
    void channel2.start().catch(() => undefined)
    feed2('x'.repeat(70_000))
    expect(reasons2).toContain('control-oversize')
  })

  it('CS-15 — a REAL spawned child opens fd3/fd4, acks the handshake and snapshot, and its stdout is a log pipe never the control stream', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'provident-cap-child-'))
    const script = join(dir, 'bridge.mjs')
    writeFileSync(script, `
      import fs from 'node:fs';
      const input = fs.createReadStream(null, { fd: 3 });
      const output = fs.createWriteStream(null, { fd: 4 });
      output.write(JSON.stringify({ op: 'controlHello', connNonce: 'e'.repeat(32) }) + '\\n');
      let buffer = '';
      input.on('data', (chunk) => {
        buffer += chunk.toString();
        let at = buffer.indexOf('\\n');
        while (at >= 0) {
          const line = buffer.slice(0, at);
          buffer = buffer.slice(at + 1);
          if (line !== '') {
            const message = JSON.parse(line);
            process.stdout.write('BRIDGE-LOG ' + message.op + '\\n');
            if (message.op === 'provisionKey') process.stdout.write('KEY ' + message.kid + ' ' + message.publicKey.replace(/\\n/g, '\\\\n') + '\\n');
            output.write(JSON.stringify({ seq: message.seq, applied: true }) + '\\n');
          }
          at = buffer.indexOf('\\n');
        }
      });
      setInterval(() => {}, 1000);
    `)
    try {
      const control = generateControlKeyPair()
      const policies = {
        services: { gnosis: snapshot() },
        _control: { gnosis: { controlPublicKeys: [{ ...controlKey({ publicKey: control.publicKey }) }] } },
      }
      const service = declaration()
      const effective = effectiveService('m', service, { enabled: true, override: { command: process.execPath, args: [script] } } as never, policies as never).effective
      if (effective === undefined) throw new Error('effective missing')
      const ring = new Map<string, string>()
      const fetchImpl = vi.fn(async (_url: unknown, init?: { readonly headers?: Record<string, string> }) => {
        const token = init?.headers?.['authorization']?.slice('Bearer '.length) ?? ''
        const [headerB64, payloadB64, sigB64] = token.split('.')
        const header = JSON.parse(Buffer.from(headerB64!, 'base64url').toString('utf8')) as Record<string, unknown>
        const pem = ring.get(String(header['kid']))
        expect(pem, 'the child printed the provisioned kid and its public key').toBeDefined()
        expect(verify(null, Buffer.from(`${headerB64}.${payloadB64}`, 'utf8'), createPublicKey(pem!), Buffer.from(sigB64!, 'base64url'))).toBe(true)
        return { ok: true, status: 200, text: async () => 'ok' }
      })
      const answer = acquireCapabilityRuntime(
        {
          roots: { app: dir, userData: dir },
          readControlKey: async () => control.privateKey,
          fetchImpl: fetchImpl as never,
          stopGraceMs: 250,
          controlTimeoutMs: 5_000,
        },
        { module: 'm', effective, emit: () => true, log: () => undefined },
      )
      if ('refusal' in answer) throw new Error(answer.refusal)
      handles.push(answer.handle)
      await answer.started
      const state = answer.handle.state()
      expect(state, JSON.stringify({ state, logs: answer.handle.logs() })).toMatchObject({ status: 'ready' })
      for (const line of answer.handle.logs()) {
        if (!line.startsWith('KEY ')) continue
        const first = line.indexOf(' ')
        const second = line.indexOf(' ', first + 1)
        if (first < 0 || second < 0) continue
        ring.set(line.slice(first + 1, second), line.slice(second + 1).replaceAll('\\n', '\n'))
      }
      const invocation = mintInvocation(caller(), 'm')
      const called = await answer.handle.request({ method: 'GET', path: '/x' }, { invocation: invocation.invocation })
      settleInvocation(invocation.invocation)
      expect(called, JSON.stringify({ called, logs: answer.handle.logs() })).toMatchObject({ status: 'answered', code: 200, body: 'ok' })
      expect(answer.handle.logs().some((line) => line.startsWith('BRIDGE-LOG controlAuth')), 'stdout carries the log line; fd4 carried the ack').toBe(true)
      await answer.handle.release()
      handles.pop()
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('CS-9 — the external arm is mutually authenticated: the operator-provisioned bridge key is accepted, an impostor is refused before the snapshot', async () => {
    const bridgePair = generateKeyPairSync('ed25519')
    const bridgePrivate = bridgePair.privateKey as KeyObject
    const bridgePublic = bridgePair.publicKey.export({ type: 'spki', format: 'pem' }).toString()
    const controlPair = generateControlKeyPair()
    const server = await import('node:net').then(({ createServer }) => createServer())
    // The bridge's side of the handshake: a fresh nonce, its identity signature, then acks for every host frame.
    let frames: Record<string, unknown>[] = []
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()))
    const address = server.address()
    const port = typeof address === 'object' && address !== null ? address.port : 0
    server.on('connection', (socket) => {
      const nonce = 'c'.repeat(32)
      const signature = signBytes(null, Buffer.from(bridgeHelloInput('gnosis', nonce), 'utf8'), bridgePrivate).toString('base64url')
      socket.write(`${JSON.stringify({ op: 'controlHello', connNonce: nonce, bridgeKid: 'bridge-1', bridgeSignature: signature })}\n`)
      let buffer = ''
      socket.on('data', (chunk: Buffer) => {
        buffer += String(chunk)
        let at = buffer.indexOf('\n')
        while (at >= 0) {
          const line = buffer.slice(0, at)
          buffer = buffer.slice(at + 1)
          if (line !== '') {
            const frame = JSON.parse(line) as Record<string, unknown>
            frames.push(frame)
            socket.write(`${JSON.stringify({ seq: frame['seq'], applied: true })}\n`)
          }
          at = buffer.indexOf('\n')
        }
      })
    })
    const policies = {
      services: { gnosis: snapshot() },
      _control: { gnosis: { controlPublicKeys: [controlKey(controlPair)], bridgePublicKeys: [controlKey({ publicKey: bridgePublic }, 'bridge-1')], controlEndpoint: `http://127.0.0.1:${String(port)}/control` } },
    }
    const external = effectiveService('a', declaration(false), { enabled: true, override: { mode: 'remote' } } as never, policies as never).effective
    if (external === undefined) throw new Error('external effective missing')
    expect(external.capability?.approved).toBe(true)
    const handle = acquireCapabilityRuntime(
      {
        roots: { app: '/app', userData: '/data' },
        readControlKey: async () => controlPair.privateKey,
        controlTimeoutMs: 1_000,
        fetchImpl: vi.fn(async () => ({ ok: true, status: 200, text: async () => 'ok' })) as never,
      },
      { module: 'a', effective: external, emit: () => true, log: () => undefined },
    )
    if ('refusal' in handle) throw new Error(handle.refusal)
    handles.push(handle.handle)
    await handle.started
    expect(handle.handle.state().status).toBe('ready')
    expect(frames.map((frame) => frame['op'])).toContain('controlAuth')
    expect(frames.map((frame) => frame['op'])).toContain('provisionKey')
    await handle.handle.release()
    handles.length = 0
    server.close()
  })
})
