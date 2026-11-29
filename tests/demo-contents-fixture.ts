// tests/demo-contents-fixture.ts — **THE DEMO CONTENTS' COMPOSITION FOR THE NODE SUITE** (`S-27`, `D-328`).
//
// The demo contents are the `demo` module's authored forest now, and the app merges it through `Runtime.contribute`
// at the module's frame. A node row that boots the AUTHORED envelope alone therefore sees the foundation and not the
// pages — which is what `S-27` moved. This helper performs the SAME merge the runtime's `composeContributions` does
// (append the contribution's nodes under its `parent`'s children) so a row can read the tree a boot renders WITHOUT
// importing the composition: the forest is the module's, the parent is the foundation's placeholder, and the merge is
// stated once here.
//
// **IT IS A FIXTURE AND NOT A SECOND COMPOSITION**: no `Runtime`, no compile, no paint. A row that needs the graph uses
// the composed envelope it returns; a row whose subject is the merge itself does not use this file.
import demoModule from '../src/modules/demo/index.js'
import { demoEnvelope } from '../src/shared/demo-envelope.js'

interface Node {
  readonly css?: { readonly id?: string }
  readonly props?: Readonly<Record<string, unknown>>
  readonly children?: readonly Node[]
}

/** The contribution the module's client registers — the same parse `M-26`'s row makes. */
export const demoContribution = ((): { readonly parent: string; readonly nodes: readonly Record<string, unknown>[] } => {
  const client = demoModule.client
  const start = client.indexOf('ctx.graph(') + 'ctx.graph('.length
  const end = client.lastIndexOf(');')
  return JSON.parse(client.slice(start, end)) as { readonly parent: string; readonly nodes: readonly Record<string, unknown>[] }
})()

const idOf = (node: Node): string | null => {
  const id = node.css?.id ?? (node.props?.['id'] as string | undefined)
  return typeof id === 'string' ? id : null
}

/** **THE ENVELOPE THE APP RENDERS**: `demoEnvelope()` with the module's forest appended under `demo-contents`, exactly
 *  as `Runtime.contribute` merges it. A fresh envelope on every call (`demoEnvelope()`'s own rule), so a mutating row
 *  cannot move another's tree. */
export function demoEnvelopeWithContents() {
  const envelope = demoEnvelope()
  const root = envelope.template?.root as unknown as Node | undefined
  if (root === undefined) return envelope
  const visit = (node: Node): boolean => {
    if (idOf(node) === demoContribution.parent) {
      const holder = node as unknown as { children?: unknown[] }
      holder.children = [...(Array.isArray(holder.children) ? holder.children : []), ...structuredClone(demoContribution.nodes)]
      return true
    }
    for (const child of node.children ?? []) if (visit(child)) return true
    return false
  }
  visit(root)
  return envelope
}
