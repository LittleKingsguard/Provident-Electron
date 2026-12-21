// src/main/modules/services.ts — **THE DECLARED SERVICE DOOR** (`C-17`, `D-350`): a module's manifest names the external
// services it may reach, and the host — not the module — resolves the endpoint, joins the path, bounds the answer and
// aborts what a deactivate leaves in flight.
//
// THE DESIGN INTENT, IN THE USER'S OWN WORDS (`D-350`): *"a production app can be configured to connect/service entirely
// by a module change, without needing to make any direct change to the foundation app except for installing the
// appropriate module."* So the CAPABILITY lands once, here; every later connection is a manifest.
//
// **THE DECLARATION IS THE ALLOW-LIST.** A `ctx.service(name)` resolves against the manifest; a name it does not carry is
// `service-unknown`; a request names a RELATIVE path (never a URL); the host joins it to the declared endpoint and refuses
// anything whose origin moves. **NO REDIRECT IS FOLLOWED** (`redirect:'manual'`), a 3xx is `service-unreachable`, the
// answer body is bounded, and the whole call is under one timeout. **EVERY USE HAS AN INVERSE** (`S-23`'s rule applied to
// this door): the table owns one `AbortController` per activation, and a withdrawal aborts it — an in-flight request
// answers `service-aborted` instead of outliving its module.
import type { Refusal, ServiceAnswer, ServiceHandle, ServiceRequest, ServiceTable } from '../../shared/module-contract.js'
import type { ServiceStatusRecord } from '../../shared/types.js'
import { SERVICE_METHODS } from '../../shared/types.js'
import type { ModuleCapabilities, ModuleServiceDeclaration } from '../../shared/types.js'

export { SERVICE_METHODS }

/** The host's bounds, stated once: a request that runs longer, or an answer larger than this, is a REFUSAL by name. */
export const SERVICE_TIMEOUT_MS = 10_000
export const SERVICE_BODY_LIMIT = 1024 * 1024

/** The table's shape is the CONTRACT's (`module-contract.ts`), re-exported here because this door's readers name it at this
 *  site; the lifecycle hooks are the supervisor's (`D-599`). */
export type { ServiceTable } from '../../shared/module-contract.js'

export function declaredServices(capabilities: ModuleCapabilities | undefined): readonly ModuleServiceDeclaration[] {
  return capabilities?.services ?? []
}

const refuse = (reason: Refusal['reason'], subject: string, message: string): Refusal => ({
  status: 'refused',
  reason,
  subject,
  message,
})

/** **THE TABLE IS BUILT FROM THE MANIFEST, NOT FROM THE CALL** (`C-17`): a declaration that admission would refuse is
 *  skipped here too, so a hand-written profile cannot smuggle an endpoint past the install gate — the name simply does not
 *  resolve, and the call answers `service-unknown`. */
export function serviceTable(capabilities: ModuleCapabilities | undefined): ServiceTable {
  const resolved = new Map<string, { readonly endpoint: URL; readonly methods: ReadonlySet<string> }>()
  for (const service of declaredServices(capabilities)) {
    const name = typeof service?.name === 'string' ? service.name : ''
    if (name === '' || resolved.has(name)) continue
    let endpoint: URL
    try {
      endpoint = new URL(String(service.endpoint))
    } catch {
      continue
    }
    if ((endpoint.protocol !== 'http:' && endpoint.protocol !== 'https:') || endpoint.host === '') continue
    const methods = new Set<string>(service.methods === undefined ? SERVICE_METHODS : service.methods)
    for (const method of methods) if (!SERVICE_METHODS.has(method)) methods.delete(method)
    resolved.set(name, { endpoint, methods })
  }
  const controller = new AbortController()
  return {
    names: [...resolved.keys()],
    abort: () => {
      if (!controller.signal.aborted) controller.abort()
    },
    handle: (name: string): ServiceHandle => ({
      // The 0.3.x table has no lifecycle: its service is the declared endpoint, ready by definition.
      state: () => {
        const current = resolved.get(name)
        return current === undefined ? { status: 'stopped' } : { status: 'ready', endpoint: current.endpoint.origin }
      },
      request: async (request: ServiceRequest): Promise<ServiceAnswer> => {
        const held = resolved.get(name)
        if (held === undefined) return refuse('service-unknown', name, `'${name}' is not a service this module declares`)
        if (controller.signal.aborted) return refuse('service-aborted', name, `'${name}' was aborted: the module was withdrawn`)
        if (!SERVICE_METHODS.has(request.method)) {
          return refuse('service-malformed', `${name}:${String(request.method)}`, 'the method is outside the closed set')
        }
        if (!held.methods.has(request.method)) {
          return refuse('service-method-refused', `${name}:${request.method}`, `'${name}' does not declare that method`)
        }
        if (typeof request.path !== 'string' || request.path === '' || request.path.startsWith('//') || /^[a-z][a-z0-9+.-]*:/i.test(request.path)) {
          return refuse('service-path-refused', name, 'a path is RELATIVE to the declared endpoint and names no host')
        }
        let url: URL
        try {
          url = new URL(request.path, held.endpoint)
        } catch {
          return refuse('service-path-refused', name, 'the path does not join the declared endpoint')
        }
        if (url.origin !== held.endpoint.origin) {
          return refuse('service-path-refused', name, 'the path would leave the declared endpoint’s origin')
        }
        const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(SERVICE_TIMEOUT_MS)])
        try {
          const response = await fetch(url, {
            method: request.method,
            signal,
            redirect: 'manual',
            ...(request.body === undefined ? {} : { body: request.body, headers: { 'content-type': 'text/plain' } }),
          })
          if (response.status >= 300 && response.status < 400) {
            return refuse('service-unreachable', name, `'${name}' answered a redirect (${response.status}); the host follows none`)
          }
          const text = await response.text()
          if (text.length > SERVICE_BODY_LIMIT) {
            return refuse('service-body-refused', name, `'${name}' answered more than ${SERVICE_BODY_LIMIT} characters`)
          }
          return { status: 'answered', code: response.status, body: text }
        } catch (error) {
          if (controller.signal.aborted) return refuse('service-aborted', name, `'${name}' was aborted: the module was withdrawn`)
          const named = error instanceof Error ? error.name : ''
          if (named === 'TimeoutError' || named === 'AbortError') {
            return refuse('service-timeout', name, `'${name}' did not answer within ${SERVICE_TIMEOUT_MS} ms`)
          }
          return refuse('service-unreachable', name, `'${name}' could not be reached: ${error instanceof Error ? error.message : String(error)}`)
        }
      },
    }),
  }
}
