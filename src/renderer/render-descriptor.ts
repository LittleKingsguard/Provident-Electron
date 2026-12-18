// src/renderer/render-descriptor.ts — **WHICH TEMPLATE A RENDERED SPACE BELONGS TO** (FR-23 §1, `D-585`). The render pipeline
// names an applied space (`pane:<paneId>`, `stage`, or `stage:<pageId>`), its owner and its target node; this pure function
// turns those into the module-targeted descriptor's `template`. It lives apart from `renderer.ts` so the declared-page arm is
// a testable subject rather than a branch inside a composition.
//
// **THE DEFECT IT FIXES**: a module authoring a DECLARED stage page with its id produced the space `stage:<pageId>`, and the
// sink only asked the runtime-row table — a declared page has no runtime row, so no `stage-rendered` descriptor was emitted
// (the downstream's D-63). A declared page's id is resolved from `heldStages` in BOTH stage spellings now, and only the
// template's own owner may receive it.
import type { RenderNodeDescriptor } from '../shared/module-contract.js'

export interface StageOwnership {
  /** The runtime row a `stage:<id>` space names, or null when the id is a declared page. */
  readonly runtimeRow: (pageId: string) => { readonly id: string; readonly module: string } | null
  /** The composed table: template key -> page node id. */
  readonly heldStages: ReadonlyMap<string, string>
  readonly templateOwner: (key: string) => { readonly owner: string } | null
}

export type DescriptorKind = RenderNodeDescriptor['kind']

/** The descriptor's `(kind, template)` for an applied space, or null when the space belongs to no owned template. `targetId`
 *  is the node the apply wrote (a pane body or a stage page), so a declared stage page is recognised by its page id in either
 *  `stage` (no argument) or `stage:<pageId>` (the page named). */
export function descriptorFor(
  space: string,
  owner: string,
  targetId: string,
  lookup: StageOwnership,
): { readonly kind: DescriptorKind; readonly template: string } | null {
  if (space.startsWith('pane:')) return { kind: 'pane', template: space.slice('pane:'.length) }
  if (space === 'stage' || space.startsWith('stage:')) {
    if (space.startsWith('stage:')) {
      const runtime = lookup.runtimeRow(targetId)
      if (runtime !== null && runtime.module === owner) return { kind: 'stage', template: runtime.id }
    }
    const entry = [...lookup.heldStages.entries()].find(([, page]) => page === targetId)
    if (entry === undefined) return null
    const holder = lookup.templateOwner(entry[0])
    return holder !== null && holder.owner === owner ? { kind: 'stage', template: entry[0] } : null
  }
  return null
}
