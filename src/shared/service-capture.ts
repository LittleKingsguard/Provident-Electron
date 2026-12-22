// src/shared/service-capture.ts — **THE STDOUT CREDENTIAL'S ONE GRAMMAR** (`D-605`, FR-27). The admission (main) and the
// effective-config merge (`src/main/modules/service-config.ts`) both ask this function, and it lives in `src/shared` because
// the RENDERER also bundles `src/main/tabs-record` → `activation` → `admission`: a validator that imported `node:` builtins
// through `service-config` would fail the browser build, so the grammar is a pure module with no imports beside its type.

import type { ModuleServiceCapture } from './types.js'

/** A header name or scheme is an RFC token, never a sentence. */
const CAPTURE_TOKEN = /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/u
/** The framing text's bound: a prefix is a short marker, not a line of its own. */
const CAPTURE_TEXT_MAX = 200
/** The captured value's default bound when the declaration omits `maxChars`. */
export const CAPTURE_DEFAULT_MAX_CHARS = 4096
/** The captured value's hard bound; a larger `maxChars` is refused rather than honoured. */
export const CAPTURE_MAX_CHARS_LIMIT = 65_536

/** **THE CAPTURE'S ONE JUDGE**: `null` admits, a string names the fault (and its field). */
export function captureProblem(value: unknown): string | null {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return 'capture'
  const capture = value as Record<string, unknown>
  if (capture['from'] !== 'stdout') return 'capture.from'
  if (typeof capture['prefix'] !== 'string' || capture['prefix'].trim() === '' || capture['prefix'].length > CAPTURE_TEXT_MAX || /[\u0000-\u001f]/u.test(capture['prefix'])) return 'capture.prefix'
  if (capture['expect'] !== undefined && (typeof capture['expect'] !== 'string' || capture['expect'].length > CAPTURE_TEXT_MAX || /[\u0000-\u001f]/u.test(capture['expect']))) return 'capture.expect'
  if (typeof capture['header'] !== 'string' || capture['header'].length > 64 || !CAPTURE_TOKEN.test(capture['header'])) return 'capture.header'
  if (capture['scheme'] !== undefined && (typeof capture['scheme'] !== 'string' || capture['scheme'].length > 32 || !CAPTURE_TOKEN.test(capture['scheme']))) return 'capture.scheme'
  if (capture['maxChars'] !== undefined && (typeof capture['maxChars'] !== 'number' || !Number.isInteger(capture['maxChars']) || capture['maxChars'] < 16 || capture['maxChars'] > CAPTURE_MAX_CHARS_LIMIT)) return 'capture.maxChars'
  return null
}

/** The capture as the effective config carries it — the declared grammar, never the value. */
export function validCapture(value: unknown): ModuleServiceCapture | undefined {
  if (value === undefined || captureProblem(value) !== null) return undefined
  const capture = value as Record<string, unknown>
  return {
    from: 'stdout',
    prefix: capture['prefix'] as string,
    ...(capture['expect'] === undefined ? {} : { expect: capture['expect'] as string }),
    header: capture['header'] as string,
    ...(capture['scheme'] === undefined ? {} : { scheme: capture['scheme'] as string }),
    ...(capture['maxChars'] === undefined ? {} : { maxChars: capture['maxChars'] as number }),
  }
}
