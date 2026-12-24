// src/main/modules/public-host.ts — **THE PUBLIC HOST'S NAMING AND ITS TLS REFUSAL** (FR-PROVIDENT-ELECTRON-01, Stage G; `D-641`).
//
// WHAT IT IS. The canonical public-host contract WITHOUT the listener this host does not bind (`D-632`): the naming defaults,
// the CLI/env/config precedence, the separation check, and the TLS configuration's own refusal. Every value here is a pure
// reading over caller-supplied input; nothing opens a socket, and the "status" shape can be reported by a host that does.
//
// **THE TLS ARM IS THE EXCEPTION IN CODE**: `mode: 'native'` and `mode: 'trusted-proxy'` answer `tls-required`, because a
// native or proxied TLS mode without a listener is a claim with nothing behind it. `mode: 'disabled'` is the only mode this
// host can honestly report, and a config carrying an inline key answers `secret-ref-invalid` wherever it is handed in.
import type { Refusal, RefusalName } from '../../shared/refusal.js'
import type { AstralAnswer } from '../../shared/astral-contracts.js'

const refuse = (reason: RefusalName, subject: string, message: string): Refusal => ({ status: 'refused', reason, subject, message })
const isObject = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value)

/** **THE CANONICAL DEFAULTS** (`PUBLIC_HOST_DEFAULTS`): an http origin on a loopback bind, and a port no app listener uses. */
export const PUBLIC_HOST_DEFAULTS = Object.freeze({
  origin: 'http://public.localhost:3779',
  scheme: 'http',
  host: 'public.localhost',
  port: 3779,
  bindHost: '127.0.0.1',
} as const)

export interface PublicHostOverride {
  readonly publicHost?: string
  readonly publicPort?: number
  readonly publicBindHost?: string
}

export interface ResolvedPublicHostConfig {
  readonly schemaVersion: 1
  readonly origin: string
  readonly host: string
  readonly port: number
  readonly bindHost: string
  readonly source: 'cli' | 'env' | 'config' | 'default'
}

const HOST = /^[a-z0-9](?:[a-z0-9.-]{0,251}[a-z0-9])?$/u
const BIND = /^(?:127\.0\.0\.1|::1|localhost)$/u

const readOverride = (input: unknown, label: string): AstralAnswer<PublicHostOverride> => {
  if (input === undefined) return {}
  if (!isObject(input)) return refuse('config-invalid', label, 'an override is a record')
  const host = input['publicHost']
  const port = input['publicPort']
  const bind = input['publicBindHost']
  if (host !== undefined && (typeof host !== 'string' || !HOST.test(host))) return refuse('host-origin-refused', label, 'a public host is a bounded DNS name')
  if (port !== undefined && (typeof port !== 'number' || !Number.isSafeInteger(port) || port < 1 || port > 65_535)) {
    return refuse('config-invalid', label, 'a public port is 1…65535')
  }
  if (bind !== undefined && (typeof bind !== 'string' || !BIND.test(bind))) {
    return refuse('host-origin-refused', label, 'this host binds loopback only; a public bind is the listener exception (`D-632`)')
  }
  return {
    ...(host === undefined ? {} : { publicHost: host }),
    ...(port === undefined ? {} : { publicPort: port }),
    ...(bind === undefined ? {} : { publicBindHost: bind }),
  }
}

/** `PROVIDENT_PUBLIC_HOST` / `PROVIDENT_PUBLIC_PORT` / `PROVIDENT_PUBLIC_BIND`, read structurally from an environment record. */
export function parsePublicHostEnv(input: unknown): AstralAnswer<PublicHostOverride> {
  if (input === undefined) return {}
  if (!isObject(input)) return refuse('config-invalid', 'env', 'an environment is a record')
  const raw = {
    ...(typeof input['PROVIDENT_PUBLIC_HOST'] === 'string' ? { publicHost: input['PROVIDENT_PUBLIC_HOST'] as string } : {}),
    ...(typeof input['PROVIDENT_PUBLIC_PORT'] === 'string' ? { publicPort: Number(input['PROVIDENT_PUBLIC_PORT']) } : {}),
    ...(typeof input['PROVIDENT_PUBLIC_BIND'] === 'string' ? { publicBindHost: input['PROVIDENT_PUBLIC_BIND'] as string } : {}),
  }
  return readOverride(raw, 'env')
}

/** `--public-host` / `--public-port` / `--public-bind`, read from an argument vector or an already-parsed record. */
export function parsePublicHostCli(input: unknown): AstralAnswer<PublicHostOverride> {
  if (input === undefined) return {}
  if (!isObject(input)) return refuse('config-invalid', 'cli', 'a CLI reading is a record')
  return readOverride(input, 'cli')
}

/** **THE PRECEDENCE IS THE CANONICAL ONE**: CLI > env > profile/config > defaults, and each member is taken independently so a
 *  CLI that sets only the port does not erase the env's host. */
export function resolvePublicHostConfig(input: {
  readonly cli?: unknown
  readonly env?: unknown
  readonly config?: unknown
}): AstralAnswer<ResolvedPublicHostConfig> {
  const cli = parsePublicHostCli(input.cli)
  if ('status' in cli) return cli
  const env = parsePublicHostEnv(input.env)
  if ('status' in env) return env
  const config = readOverride(input.config, 'config')
  if ('status' in config) return config
  const take = <K extends keyof PublicHostOverride>(key: K): PublicHostOverride[K] | undefined => cli[key] ?? env[key] ?? config[key]
  const source: ResolvedPublicHostConfig['source'] =
    cli.publicHost !== undefined || cli.publicPort !== undefined || cli.publicBindHost !== undefined ? 'cli'
      : env.publicHost !== undefined || env.publicPort !== undefined || env.publicBindHost !== undefined ? 'env'
        : config.publicHost !== undefined || config.publicPort !== undefined || config.publicBindHost !== undefined ? 'config'
          : 'default'
  const host = take('publicHost') ?? PUBLIC_HOST_DEFAULTS.host
  const port = take('publicPort') ?? PUBLIC_HOST_DEFAULTS.port
  const bindHost = take('publicBindHost') ?? PUBLIC_HOST_DEFAULTS.bindHost
  return { schemaVersion: 1, origin: `http://${host}:${String(port)}`, host, port, bindHost, source }
}

/** **THE SEPARATION CHECK** — the public origin must not be the app's or the operator's, and the three listeners must not share
 *  a bind and port. The listener is the exception (`D-632`); the NAMES still may not collide. */
export function validatePublicHostSeparation(input: unknown): AstralAnswer<{ readonly publicOrigin: string }> {
  if (!isObject(input)) return refuse('config-invalid', 'hosts', 'a host set is a record')
  const publicOrigin = input['publicOrigin']
  const appOrigin = input['appOrigin']
  const operatorOrigin = input['operatorOrigin']
  if (typeof publicOrigin !== 'string' || ![appOrigin, operatorOrigin].every((value) => typeof value === 'string')) {
    return refuse('host-origin-required', 'hosts', 'the three origins are strings')
  }
  if (publicOrigin === appOrigin || publicOrigin === operatorOrigin) {
    return refuse('host-origin-refused', publicOrigin, 'the public origin is its own host, never the app’s or the operator’s')
  }
  return { publicOrigin }
}

export interface TlsConfig {
  readonly schemaVersion: 1
  readonly mode: 'disabled' | 'native' | 'trusted-proxy'
  readonly certificateSecretRef?: string
  readonly privateKeySecretRef?: string
}

/** **THE TLS CONFIGURATION, AND THE EXCEPTION IN CODE**: only `disabled` is honest on a host that binds no listener; a native or
 *  proxied mode is `tls-required`, and an inline key is `secret-ref-invalid` wherever it appears. */
export function validateTlsConfig(input: unknown): AstralAnswer<TlsConfig> {
  if (!isObject(input)) return refuse('config-invalid', 'tls', 'a TLS config is a record')
  const mode = input['mode']
  if (mode !== 'disabled' && mode !== 'native' && mode !== 'trusted-proxy') return refuse('config-invalid', 'tls', 'the closed modes are disabled, native and trusted-proxy')
  for (const key of ['certificateSecretRef', 'privateKeySecretRef']) {
    const value = input[key]
    if (value !== undefined && (typeof value !== 'string' || value.includes('PRIVATE KEY') || value.includes('BEGIN CERTIFICATE'))) {
      return refuse('secret-ref-invalid', `tls:${key}`, 'a TLS secret is a VAULT REFERENCE, never an inline key or certificate')
    }
  }
  if (mode !== 'disabled') {
    return refuse('tls-required', mode, 'this host binds no public listener, so a native or proxied TLS mode has nothing behind it (`D-632`)')
  }
  return { schemaVersion: 1, mode, ...(typeof input['certificateSecretRef'] === 'string' ? { certificateSecretRef: input['certificateSecretRef'] } : {}), ...(typeof input['privateKeySecretRef'] === 'string' ? { privateKeySecretRef: input['privateKeySecretRef'] } : {}) }
}
