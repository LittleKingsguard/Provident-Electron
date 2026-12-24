// src/main/modules/ingestion.ts — **THE `pushGraph` INGESTION PROVIDER** (FR-PROVIDENT-ELECTRON-01, Stage C-2; `D-637`).
//
// WHAT IT IS. The module system's half of the ONE non-public ingestion operation: a suite tool that holds an `astral:push`
// credential pushes the authored graph of a unit it already published, and this provider writes it through the content
// store's `putGraph` seam with the canonical revision semantics.
//
// THE FOUR ANSWERS, AND WHAT EACH ONE MEANS (`ModuleIngestionResult.state`):
//   · `applied`  — the revision was the next one and the graph changed; the store now holds it.
//   · `noop`     — the revision was the next one and the bytes are the same; nothing was written.
//   · `stale`    — the revision is BEHIND the unit's; the caller's graph is older and is not written.
//   · `conflict` — the revision is AHEAD by more than one; the caller skipped a turn and must re-read.
//
// **THE CREDENTIAL'S TOOL IS THE UNIT'S AUTHOR**: a `pushGraph` may only touch a unit whose `sourceTool` is the credential's
// `toolId`. Anything else is `content-store-unknown` — the same non-enumerating answer the door gives a foreign unit, so an
// ingestion credential cannot probe for other tools' units.
import { createHash } from 'node:crypto'

import type { AstralAnswer, AstralJson, ModuleIngestionProviderPort, ModuleIngestionRequest, ModuleIngestionResult } from '../../shared/astral-contracts.js'
import type { Refusal, RefusalName } from '../../shared/refusal.js'
import type { ContentStore } from '../content-store/index.js'

const refuse = (reason: RefusalName, subject: string, message: string): Refusal => ({ status: 'refused', reason, subject, message })
const isObject = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value)

export interface IngestionProviderDeps {
  readonly content: ContentStore
  readonly now?: () => number
}

/** **THE BODY THE OPERATION CARRIES**: the unit it addresses, the revision the caller believes it holds, and the graph. */
export interface PushGraphBody {
  readonly unitId: string
  readonly revision: number
  readonly graph: AstralJson
}

const canonical = (value: AstralJson): string => {
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map((entry) => canonical(entry)).join(',')}]`
  return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${canonical((value as Record<string, AstralJson>)[key])}`).join(',')}}`
}
const digestOf = (value: AstralJson): string => createHash('sha256').update(canonical(value)).digest('hex')

export function createIngestionProvider(deps: IngestionProviderDeps): ModuleIngestionProviderPort {
  void deps.now

  return {
    async ingest(request: ModuleIngestionRequest): Promise<AstralAnswer<ModuleIngestionResult>> {
      {
        if (!isObject(request) || request.schemaVersion !== 1) return refuse('channel-payload-invalid', 'ingest', 'an ingestion request is schemaVersion 1')
        if (request.operation !== 'pushGraph') return refuse('channel-method-unknown', String(request.operation ?? '(none)'), 'the closed operation set is `pushGraph`')
        if (typeof request.moduleName !== 'string' || !/^[a-z][a-z0-9-]{0,63}$/u.test(request.moduleName)) {
          return refuse('channel-payload-invalid', String(request.moduleName ?? '(none)').slice(0, 64), 'a module name is lowercase and hyphen-separated')
        }
        const credential = request.credentialRef
        if (!isObject(credential) || typeof credential.credentialId !== 'string' || typeof credential.toolId !== 'string') {
          return refuse('auth-required', request.moduleName, 'an ingestion request names its credential')
        }
        if (!Array.isArray(credential.scopes) || !credential.scopes.includes('astral:push')) {
          return refuse('scope-insufficient', 'astral:push', 'the credential does not carry the ingestion scope')
        }
        const body = request.body
        if (!isObject(body) || typeof body['unitId'] !== 'string' || typeof body['revision'] !== 'number' || body['graph'] === undefined) {
          return refuse('channel-payload-invalid', request.moduleName, 'a pushGraph body is { unitId, revision, graph }')
        }
        const unitId = String(body['unitId'])
        const revision = body['revision'] as number
        if (!Number.isSafeInteger(revision) || revision < 1) return refuse('channel-payload-invalid', unitId, 'a revision is a positive integer')

        const unit = deps.content.port.readUnit(unitId, { subsystem: 'ingestion' })
        const held = await unit
        if ('status' in held) return held
        // **THE CREDENTIAL'S TOOL OWNS THE UNIT IT PUSHES** — no other tool's unit is reachable, and the answer is the door's
        // non-enumerating one.
        if (held.metadata.sourceTool !== credential.toolId) return refuse('content-store-unknown', unitId, 'no unit stands at that id')

        const current = held.metadata.revision
        if (revision < current) return { state: 'stale', revision: current, contentHash: held.metadata.contentHash }
        if (revision > current) return { state: 'conflict', revision: current, contentHash: held.metadata.contentHash }
        if (digestOf(body['graph'] as AstralJson) === held.metadata.contentHash) {
          return { state: 'noop', revision: current, contentHash: held.metadata.contentHash }
        }
        // **THE REVISION IS THE NEXT ONE AND THE GRAPH MOVED** (`putGraph` bumps the unit's revision by one): the write is the
        // host's, so the context names the subsystem and never a module.
        const written = await deps.content.putGraph(unitId, body['graph'] as AstralJson, { subsystem: 'ingestion' })
        if ('status' in written) return written
        return { state: 'applied', revision: written.metadata.revision, contentHash: written.contentHash }
      }
    },
  }
}
