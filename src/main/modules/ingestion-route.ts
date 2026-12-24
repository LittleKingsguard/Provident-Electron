// src/main/modules/ingestion-route.ts — **THE NON-PUBLIC INGESTION ROUTE** (FR-PROVIDENT-ELECTRON-01, Stage C-2; `D-637`).
//
// WHAT IT IS. `POST /channel/ingest/<module>/pushGraph` on THIS HOST'S OWN MCP LISTENER (loopback, app/operator authority).
// It is not a public route (`D-632`: there is no public origin here), it is not the MCP surface, and it carries one operation.
// The route's whole job is: parse the path, bound the body, VERIFY A SCOPED CREDENTIAL, dispatch to the ingestion provider and
// answer a canonical status. The provider owns the revision semantics; the credential store owns the identity.
//
// WHY IT IS A FUNCTION AND NOT A METHOD ON THE SERVER. The server's `handleHttp` is a 3 000-line dispatch with a token gate,
// an exclusion arm and a per-POST MCP transport; the ingestion route shares none of that. Keeping it here means a battery can
// drive the route's EVERY arm — the path, the method, the size, the parse, the credential, the timeout, the mapping — without
// booting a listener, and the server's change is one guarded call.
import { ASTRAL_LIMITS } from '../../shared/astral-contracts.js'
import type { ModuleIngestionProviderPort } from '../../shared/astral-contracts.js'
import type { Refusal, RefusalName } from '../../shared/refusal.js'
import type { ScopedCredentialStore } from '../auth/scoped-credentials.js'

const refuse = (reason: RefusalName, subject: string, message: string): Refusal => ({ status: 'refused', reason, subject, message })

/** **THE ROUTE CLASS, AS A READING**: `/channel/ingest/<module>/<operation>`, exactly two segments, and the closed operation. */
export const INGESTION_PREFIX = '/channel/ingest/'
const MODULE_NAME = /^[a-z][a-z0-9-]{0,63}$/u

export interface IngestionRouteDeps {
  readonly credentials: ScopedCredentialStore
  readonly provider: ModuleIngestionProviderPort
  readonly now?: () => number
}

export interface IngestionRouteInput {
  readonly method: string
  readonly pathname: string
  readonly authorizationHeader?: string
  readonly bytes: Uint8Array
  readonly requestId: string
}

export interface IngestionRouteAnswer {
  readonly status: number
  readonly body: Readonly<Record<string, unknown>>
}

/** **THE STATUS EACH REFUSAL ANSWERS** — one table, so the route cannot invent a second reading of a name. */
const STATUS_OF: Readonly<Partial<Record<RefusalName, number>>> = {
  'auth-required': 401,
  'unknown-credential': 401,
  'invalid-credentials': 401,
  'scope-insufficient': 403,
  'origin-spoof-forbidden': 403,
  'admin-forbidden': 403,
  'panel-unreachable': 403,
  'content-store-unknown': 404,
  'channel-method-unknown': 404,
  'content-store-version-conflict': 409,
  'channel-payload-oversize': 413,
  'content-store-body-refused': 413,
  'content-store-limit-refused': 413,
  'channel-timeout': 504,
  'channel-busy': 429,
  'channel-rate-limited': 429,
}
const statusOf = (refusal: Refusal): number => STATUS_OF[refusal.reason] ?? 400

const answerOf = (refusal: Refusal): IngestionRouteAnswer => ({ status: statusOf(refusal), body: refusal as unknown as Record<string, unknown> })

export function createIngestionRoute(deps: IngestionRouteDeps): (input: IngestionRouteInput) => Promise<IngestionRouteAnswer | null> {
  const now = deps.now ?? (() => Date.now())
  const maxRequest = Number(ASTRAL_LIMITS.ingest.maxRequestBytes)
  const timeoutMs = Number(ASTRAL_LIMITS.ingest.timeoutMs)
  const maxConcurrent = Number(ASTRAL_LIMITS.ingest.maxConcurrentRequests)
  let inFlight = 0

  return async (input) => {
    if (!input.pathname.startsWith(INGESTION_PREFIX)) return null
    const rest = input.pathname.slice(INGESTION_PREFIX.length).split('/')
    const moduleName = rest[0] ?? ''
    const operation = rest[1] ?? ''
    if (rest.length !== 2 || !MODULE_NAME.test(moduleName)) {
      return answerOf(refuse('channel-payload-invalid', moduleName.slice(0, 64), 'the route class is `/channel/ingest/<module>/<operation>`'))
    }
    if (input.method !== 'POST') {
      return { status: 405, body: { status: 'refused', reason: 'channel-method-forbidden', subject: input.method } }
    }
    if (operation !== 'pushGraph') {
      return answerOf(refuse('channel-method-unknown', operation.slice(0, 64), 'the closed operation set is `pushGraph`'))
    }
    if (input.bytes.byteLength > maxRequest) {
      return answerOf(refuse('channel-payload-oversize', moduleName, `the body is ${String(input.bytes.byteLength)} bytes; the bound is ${String(maxRequest)}`))
    }
    let body: unknown
    try {
      body = JSON.parse(new TextDecoder().decode(input.bytes))
    } catch {
      return answerOf(refuse('channel-payload-invalid', moduleName, 'the body is not JSON'))
    }
    const verified = deps.credentials.verify({
      transport: 'http-bearer',
      ...(input.authorizationHeader === undefined ? {} : { authorizationHeader: input.authorizationHeader }),
      requiredScopes: ['astral:push'],
      now: now(),
    })
    if (!verified.ok) return answerOf(verified.refusal)
    // **THE CREDENTIAL'S TOOL MUST SPEAK FOR THE MODULE IT NAMES**: a credential minted for one tool cannot push in another
    // module's name — the provider would refuse the unit anyway, and refusing it HERE keeps the two answers one.
    const decision = verified.decision
    const requested = body !== null && typeof body === 'object' ? (body as Record<string, unknown>)['toolId'] : undefined
    if (requested !== undefined && requested !== decision.toolId) {
      return answerOf(refuse('origin-spoof-forbidden', String(requested).slice(0, 64), `the credential belongs to '${decision.toolId}'`))
    }
    if (inFlight >= maxConcurrent) return answerOf(refuse('channel-busy', moduleName, `ingestion holds ${String(inFlight)} requests; the bound is ${String(maxConcurrent)}`))
    inFlight += 1
    try {
      const dispatched = deps.provider.ingest({
        schemaVersion: 1,
        moduleName,
        operation: 'pushGraph',
        credentialRef: { schemaVersion: 1, credentialId: decision.credentialId, toolId: decision.toolId, scopes: [...decision.scopes] },
        body: body as never,
        requestId: input.requestId,
      })
      const timed = await Promise.race([
        dispatched,
        new Promise<Refusal>((resolve) => setTimeout(() => resolve(refuse('channel-timeout', moduleName, `the dispatch passed ${String(timeoutMs)} ms`)), timeoutMs)),
      ])
      if ('status' in timed) return answerOf(timed)
      return { status: 200, body: { ...timed } }
    } finally {
      inFlight -= 1
    }
  }
}
