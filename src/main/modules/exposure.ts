// src/main/modules/exposure.ts — **TOOL EXPOSURE AND ITS NON-ENUMERATION** (FR-PROVIDENT-ELECTRON-01, Stage G; `D-641`).
//
// WHAT IT IS. The canonical `ToolExposureMetadata` and the three readings a surface needs: the DEFAULTS a tool gets when nobody
// says otherwise, the FILTER that a `tools/list` answer is made of, and the DIRECT-CALL resolver that a name outside the
// exposed set answers — `tool-unknown`, the same answer an absent name gets, because a list that hides a tool must not be
// undone by an error message that confirms it.
//
// THE DEFAULTS ARE THE CANONICAL ONES: `mcpExposed: true`, `guiOnly: false`, `adminOnly: false`. A declaration that contradicts
// itself — exposed AND UI-only — refuses `tool-exposure-conflict`; it is never silently narrowed, because a silent narrowing is
// a rule nobody can find.
import type { AstralAnswer, ToolExposureMetadata } from '../../shared/astral-contracts.js'
import type { Refusal, RefusalName } from '../../shared/refusal.js'

const refuse = (reason: RefusalName, subject: string, message: string): Refusal => ({ status: 'refused', reason, subject, message })
const isObject = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value)
const TOOL = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,191}$/u

/** **THE DEFAULTS** (canonical `resolveToolExposureDefaults`): a tool is exposed, not UI-only and not admin-only unless a
 *  declaration says so. */
export function resolveToolExposureDefaults(toolName: string, moduleName?: string): AstralAnswer<ToolExposureMetadata> {
  if (typeof toolName !== 'string' || !TOOL.test(toolName)) return refuse('tool-metadata-malformed', String(toolName ?? '(none)').slice(0, 96), 'a tool name is bounded')
  return {
    schemaVersion: 1,
    toolName,
    mcpExposed: true,
    guiOnly: false,
    adminOnly: false,
    ...(moduleName === undefined ? {} : { moduleName }),
  }
}

/** **ONE DECLARATION, JUDGED** — the three booleans are required, the optional members are bounded strings, and a
 *  contradiction is a refusal rather than a narrowed answer. */
export function validateToolExposureMetadata(input: unknown): AstralAnswer<ToolExposureMetadata> {
  if (!isObject(input)) return refuse('tool-metadata-malformed', 'metadata', 'exposure metadata is a record')
  const toolName = input['toolName']
  if (typeof toolName !== 'string' || !TOOL.test(toolName)) return refuse('tool-metadata-malformed', String(toolName ?? '(none)').slice(0, 96), 'a tool name is bounded')
  for (const key of ['mcpExposed', 'guiOnly', 'adminOnly']) {
    if (typeof input[key] !== 'boolean') return refuse('tool-metadata-malformed', toolName, `'${key}' is a boolean`)
  }
  if (input['mcpExposed'] === true && input['guiOnly'] === true) {
    return refuse('tool-exposure-conflict', toolName, 'a tool cannot be exposed to MCP and be UI-only at once')
  }
  for (const key of ['moduleName', 'group', 'scope', 'description', 'inputSchemaRef', 'invocationSource']) {
    const value = input[key]
    if (value !== undefined && (typeof value !== 'string' || value.length > 512)) return refuse('tool-metadata-malformed', toolName, `'${key}' is a bounded string`)
  }
  return input as unknown as ToolExposureMetadata
}

/** **THE `tools/list` ANSWER'S FILTER** — exposed tools only, in declaration order, and a refusal is never a partial list. */
export function filterMcpExposedTools(tools: readonly ToolExposureMetadata[]): AstralAnswer<readonly ToolExposureMetadata[]> {
  if (!Array.isArray(tools)) return refuse('tool-metadata-malformed', 'list', 'a tool list is an array')
  for (const tool of tools) {
    const judged = validateToolExposureMetadata(tool)
    if ('status' in judged) return judged
  }
  return tools.filter((tool) => tool.mcpExposed)
}

/** **THE DIRECT CALL** — a name that is not exposed answers `tool-unknown`, exactly as an absent name does, so no caller can
 *  enumerate a hidden tool by asking for it. */
export function resolveMcpDirectCall(tools: readonly ToolExposureMetadata[], toolName: string): AstralAnswer<ToolExposureMetadata> {
  const exposed = filterMcpExposedTools(tools)
  if ('status' in exposed) return exposed
  const held = exposed.find((tool) => tool.toolName === toolName)
  if (held === undefined) return refuse('tool-unknown', String(toolName).slice(0, 192), 'no exposed tool stands at that name')
  return held
}

/** **THE REGISTRY A HOST KEEPS**: one record per tool, a second declaration of the same name refusing `tool-exposure-conflict`
 *  rather than overwriting the first. */
export interface ExposureRegistry {
  declare(input: unknown): AstralAnswer<ToolExposureMetadata>
  withdraw(toolName: string): boolean
  all(): readonly ToolExposureMetadata[]
  exposed(): readonly ToolExposureMetadata[]
}

export function createExposureRegistry(): ExposureRegistry {
  const tools = new Map<string, ToolExposureMetadata>()
  return {
    declare(input) {
      const judged = validateToolExposureMetadata(input)
      if ('status' in judged) return judged
      if (tools.has(judged.toolName)) return refuse('tool-exposure-conflict', judged.toolName, 'a second declaration of one tool name')
      tools.set(judged.toolName, judged)
      return judged
    },
    withdraw(toolName) {
      return tools.delete(toolName)
    },
    all() {
      return [...tools.values()]
    },
    exposed() {
      return [...tools.values()].filter((tool) => tool.mcpExposed)
    },
  }
}
