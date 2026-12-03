// src/shared/style-door.ts — **THE STYLE DECLARATION'S ONE READER AND ITS NODE SHAPE** (`C-20`, `D-406`). A module states CSS
// TEXT; the host composes one `<style>` node per entry, gives it an id the module cannot spell, contributes it under the app
// root and withdraws it with the activation. **THE SHEET IS PROVIDENT DATA, NOT A DOCUMENT-HEAD SIDE EFFECT**: a style is a
// node like every other one, so `provident.dispatch`/`get_rendered_html` see it and the withdrawal path already exists.
//
// This file is PURE (no DOM, no node builtin): the renderer contributes the node, admission reads the same declaration, and the
// reader and the judge cannot be two spellings.
import type { ModuleCapabilities, ModuleStyleDeclaration } from './types.js'

/** The declaration's name — the module's own namespace, like every other door's (`C-17`'s rule). */
export const STYLE_ID = /^[a-z][a-z0-9-]*$/

/** **THE TEXT'S BOUND, STATED ONCE**: a quarter of a mebibyte of CSS. A sheet past it is refused by name, never truncated. */
export const STYLE_TEXT_LIMIT = 256 * 1024

/** **NO EXTERNAL RESOURCE IS REACHABLE FROM A SHEET** (`C-17`'s rule at this door): `@import` fetches a second sheet and
 *  `url(` fetches an image, a font or anything else the declaration never named. Both are refused at admission — a sheet is
 *  a presentation of the module's own nodes, not an egress position — and the scan is case-insensitive and whitespace-agnostic
 *  between the name and its bracket where CSS allows it. */
export function styleRefusal(text: string): string | null {
  if (typeof text !== 'string' || text.trim() === '') return 'text'
  if (text.length > STYLE_TEXT_LIMIT) return 'size'
  const flattened = text.toLowerCase().replace(/\s+/g, ' ')
  if (flattened.includes('@import')) return 'import'
  if (/(^|[^a-z-])url\s*\(/.test(flattened)) return 'url'
  return null
}

export function declaredStyles(capabilities: ModuleCapabilities | undefined): readonly ModuleStyleDeclaration[] {
  return capabilities?.styles ?? []
}

/** The shape both instants read: the census's rows and the LOADED filter (`AN-33`). */
export interface StyleShape {
  readonly modules?: readonly {
    readonly name: string
    readonly capabilities?: ModuleCapabilities
  }[]
  readonly loaded?: readonly string[]
}

/** **THE DECLARATIONS ONE MODULE SHAPE CARRIES**, in row order — the ONE derivation the boot, the frame path and the census
 *  reconcile read (the `D-389`/`D-404`/`D-405` rule at this door). Pure and total: an absent shape, an unloaded row or a
 *  malformed declaration answers nothing. */
export function styleDeclarationsOf(shape: StyleShape): readonly { readonly module: string; readonly style: ModuleStyleDeclaration }[] {
  const loaded = new Set(shape.loaded ?? [])
  const out: { readonly module: string; readonly style: ModuleStyleDeclaration }[] = []
  for (const row of shape.modules ?? []) {
    if (!loaded.has(row.name)) continue
    for (const style of declaredStyles(row.capabilities)) {
      const id = typeof style?.id === 'string' ? style.id : ''
      if (!STYLE_ID.test(id) || styleRefusal(style.text) !== null) continue
      out.push({ module: row.name, style })
    }
  }
  return out
}

/** **THE NODE'S ONE ID**: the module and the declaration's name, so no module can address another's sheet and a second
 *  declaration cannot replace the first (`D-129`). */
export function styleNodeIdOf(module: string, id: string): string {
  return `style-${module}-${id}`
}

/** **THE NODE THE HOST COMPOSES**: a `style` element carrying the declaration's text, its own id and the module that
 *  declared it (the audit attribute a sheet cannot write for itself). **NO PLACEMENT, NO STYLE AND NO HANDLER** — the host's
 *  contribution point is the app root, and a node that authored its own box would be a second layout authority. */
export function styleNodeOf(module: string, style: ModuleStyleDeclaration): Readonly<Record<string, unknown>> {
  const id = styleNodeIdOf(module, style.id)
  return {
    type: 'style',
    css: { id },
    props: { id, module },
    content: style.text,
  }
}
