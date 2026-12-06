// tests/unit/renderer-wiring/pane-move-census.test.ts — **THE PRESS-TIME PANE CENSUS IS ONE GRAPH READ, NOT ONE PER NODE**
// (`D-491`; the downstream's D-33, and this tree's own `#inc` click profile at 79.29 ms of `stateFrom` self time).
//
// THE SUBJECT. Every real press runs the lazy pane-affordance capture, which builds `paneMoveCensusOf(runtime)`. That turn
// formerly asked `authoredPropOf(runtime, nodeId, 'id')` for EVERY listed node, and `authoredPropOf` goes through
// `Runtime.nodeState`, which appends a WHOLE-GRAPH `census()` — itself one uncached `Node.state` walk per node. The census
// was therefore O(N) per node, i.e. O(N²) `stateFrom` walks on one click. `listTargets` already carries the authored
// `propsId`/`cssId`, so the loop reads the listing's own id and never calls `nodeState`. The same pass also took `state` and
// `isInTree` (which re-derives `state`) for every node; both now read the state ONCE.
//
// WHY THE ROWS ARE SOURCE READS. There is no layout in the node suite (`D-27`) and no exported counter for engine `state`
// reads; the instrument is the profile (`npm run profile:click`-class, CDP, real window) and the source regions below pin
// the two shapes that made the profile cheap. The behavioural counts (`listTargets`/`nodeState`) are already covered by the
// existing batteries; these rows guard the O(N²) from returning.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const read = (rel: string): string => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8')

/** The region from a top-level function's header to the next line that starts with `}` at the header's own indentation. */
const functionRegion = (source: string, header: string): string => {
  const start = source.indexOf(header)
  if (start < 0) return ''
  const end = source.indexOf('\n}', start)
  return end < 0 ? source.slice(start) : source.slice(start, end + 2)
}

describe('D-491 · the press-time pane census and the graph reads behind it', () => {
  it('PMC-1 — `paneMoveCensusOf` reads the LISTING’s ids and never calls `nodeState`/`authoredPropOf` per node', () => {
    const renderer = read('../../../src/renderer/renderer.ts')
    const region = functionRegion(renderer, 'function paneMoveCensusOf(')
    expect(region.length, 'the census function stands').toBeGreaterThan(200)
    expect(region, 'it reads the authored id off the listing').toContain('propsId')
    expect(region, 'and its css twin where the props id is absent').toContain('cssId')
    expect(region, 'it does not build a whole-graph census for every node').not.toContain('nodeState(')
    expect(region, 'nor call the props reader that goes through it').not.toContain('authoredPropOf(runtime')
  })

  it('PMC-2 — `listTargets` takes ONE state read per node — `isInTree` is derived from it, never re-read', () => {
    const runtime = read('../../../src/renderer/runtime.ts')
    const region = functionRegion(runtime, '  listTargets(): ListTargetsResult {')
    expect(region.length, 'the listing stands').toBeGreaterThan(200)
    expect(region, 'the state is read once').toContain("const state = n.destroyed ? 'destroyed' : n.state")
    expect(region, 'and the in-tree answer is derived from it').toContain('inTree: true,')
    expect(region, 'the second uncached `isInTree` read is gone').not.toContain('n.isInTree')
  })

  it('PMC-3 — `census` reads each node’s state once and derives the four closed counts from it', () => {
    const runtime = read('../../../src/renderer/runtime.ts')
    const region = functionRegion(runtime, '  private census(): Census {')
    expect(region.length, 'the census stands').toBeGreaterThan(200)
    expect(region, 'it walks the registry once').toContain('for (const n of all)')
    expect(region, 'and reads the state once per node').toContain('const state = n.state')
    expect(region, 'the four filter passes are gone').not.toContain('.filter((n) => !n.destroyed')
  })
})
