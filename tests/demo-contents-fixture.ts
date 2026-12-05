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
import workspaceModule from '../src/modules/workspace/index.js'
import { demoEnvelope } from '../src/shared/demo-envelope.js'

interface Node {
  readonly css?: { readonly id?: string }
  readonly props?: Readonly<Record<string, unknown>>
  readonly children?: readonly Node[]
}

/** **EVERY `ctx.graph(...)` PAYLOAD, READ BY BALANCED BRACES** (`D-392`: the module records THREE — the stage contents, the
 *  gutter pane's title and its body content — and an `indexOf(');')` slice spans them). The scanner honours string escapes, so
 *  it reads the JSON the client carries and nothing about its shape. */
const graphPayloads = (client: string): readonly { readonly parent: string; readonly nodes: readonly Record<string, unknown>[] }[] => {
  const out: { readonly parent: string; readonly nodes: readonly Record<string, unknown>[] }[] = []
  let at = client.indexOf('ctx.graph(')
  while (at >= 0) {
    const open = client.indexOf('{', at)
    let depth = 0
    let inString = false
    let escaped = false
    let end = -1
    for (let i = open; i < client.length; i += 1) {
      const ch = client[i] as string
      if (inString) {
        if (escaped) escaped = false
        else if (ch === '\\') escaped = true
        else if (ch === '"') inString = false
        continue
      }
      if (ch === '"') { inString = true; continue }
      if (ch === '{') depth += 1
      else if (ch === '}') { depth -= 1; if (depth === 0) { end = i + 1; break } }
    }
    if (end < 0 || open < 0) break
    out.push(JSON.parse(client.slice(open, end)) as { readonly parent: string; readonly nodes: readonly Record<string, unknown>[] })
    at = client.indexOf('ctx.graph(', end)
  }
  return out
}

/** **THE SAMPLE'S CONTRIBUTIONS** — every payload its client registers (the two terminal pages under the stage). */
export const demoContributions = graphPayloads(demoModule.client)
/** **THE WORKSPACE'S CONTRIBUTIONS** (`D-474`) — the pane/zone management's gutter card under the stage and the pane
 *  title/body content under the host's slots. Pane/zone management is FOUNDATION tooling; this fixture merges it beside
 *  the sample so a node row reads the page a boot renders (`demo` and `workspace` both installed). */
export const workspaceContributions = graphPayloads(workspaceModule.client)
/** The FIRST contribution — the stage contents — kept for the rows that read the pages (`M-27`). */
export const demoContribution = demoContributions[0] as { readonly parent: string; readonly nodes: readonly Record<string, unknown>[] }

const idOf = (node: Node): string | null => {
  const id = node.css?.id ?? (node.props?.['id'] as string | undefined)
  return typeof id === 'string' ? id : null
}

/** **THE ENVELOPE THE APP RENDERS**: `demoEnvelope()` with the module's forests appended under EACH payload's parent,
 *  exactly as `Runtime.contribute` merges them (`D-392`: the stage contents and the pane's two slots). A fresh envelope on
 *  every call (`demoEnvelope()`'s own rule), so a mutating row cannot move another's tree. */
export function demoEnvelopeWithContents() {
  const envelope = demoEnvelope()
  for (const payload of [...demoContributions, ...workspaceContributions]) {
    const root = envelope.template?.root as unknown as Node | undefined
    if (root === undefined) return envelope
    const visit = (node: Node): boolean => {
      if (idOf(node) === payload.parent) {
        const holder = node as unknown as { children?: unknown[] }
        holder.children = [...(Array.isArray(holder.children) ? holder.children : []), ...structuredClone(payload.nodes)]
        return true
      }
      for (const child of node.children ?? []) if (visit(child)) return true
      return false
    }
    visit(root)
  }
  return envelope
}
