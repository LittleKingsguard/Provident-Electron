# `AN-2` — `serializeNode` emits no `handlers`, and `reverseTranslate` emits them as source: the persistence contract for behaviour

- **To:** `provident-ssr` (owner) · **Version read:** 0.6.0 (lock 0.6.0)
- **From:** the `modularity` unit, `Provident-Electron` · **Filed:** 2026-11-30 · **Status:** **ANSWERED at `0.6.1`** (`D-347`) — **`(a)` KEEP + DECLARE**, landed on the SHIPPED surface (`dist/core/serialize.d.ts` + `README.md`) and in `parseNodeState`'s ignore rule; the owner's decision row is `SERIALIZED-DOC-CARRIES-NO-BEHAVIOUR` and the gate record is `docs/specs/handoffs-review-12.md`. The answer also CORRECTS seven premises of this document, three of them materially — see the answer block immediately below
- **Authority in this tree:** `D-317` (the serializer round-trip was measured to drop every authored handler, and the authored-document route was adopted instead), `OWED-14` (`docs/L1/modularity.md` §7), `AN-2` (`strata/records/modularity-cleanup.md`), `H-2` (WITHDRAWN — its premise that a closure cannot ride the graph is false), `C-10` (the host's name→function table), `D-5` (a package finding is recorded, never patched)

## ANSWER (2026-11-30, `0.6.1`) — `(a)` KEEP + DECLARE, on the shipped surface

**THE CHOICE.** The owner took **`(a)` keep + declare**, widened from `docs/` to the *shipped* surface, which is the part of this request that was real: `dist/core/serialize.d.ts`'s `RenderNodeState` now carries the declaration, `README.md`'s serialized-document row repeats it, and `parseNodeState` **ignores an injected `handlers` key rather than seeding it** (a whitelist, so a hand-written document cannot introduce behaviour). The shipped sentence: *a `SerializedRenderDoc` carries structure only — no node state carries `handlers` (no body, name or source) for any handler class; a restore yields a graph whose behaviour the host re-supplies in-process by name; behaviour round-trip is a property of the LEGACY reverse direction alone.* **`(b)` was rejected** (emit is trivial, load is not: a shipped `handlers` key is ignored by the parse while `node.ts` would seed it, and reverse flattens base and non-seam layers with no provenance), and **`(c)`'s class claim was rejected** (authored handlers do not round-trip through the serialized format at all; the authored/injected split exists **only in reverse**).

**THE ANSWER CORRECTS SEVEN PREMISES OF THIS DOCUMENT** (`docs/specs/handoffs-review-12.md` §2, kept here because this document is the record; the body above stands as filed and is read through this block):

| # | As filed | Correction |
|---|---|---|
| A-1 | *"not declared where a caller can read it"* (§5, §8) | **PARTLY FALSE**: declared at repo level (`docs/specs/serialize.md` SER-H8); the **shipped** surface was the gap |
| A-2 | *"`reverseTranslate` … emits `handlers`"* (§2) | **MISATTRIBUTED**: the emission is **`nodeToLegacy`**'s (`dist/core/translate.js:1037`), which `reverseTranslate` (`:1315`) drives; `reverseTranslate` itself emits nothing |
| A-3 | *"the DOCUMENT format admits both spellings"* (§2) | **FALSE**: only the LEGACY envelope admits a string body; the serialized document has no behaviour slot |
| A-4 | *"an `originLayer` node is reverse-excluded outright"* (§2, §7) | **IMPRECISE**: it is a child-REF filter with a `preserveByReversal` override; only `runtimeMinted` is unconditional |
| A-5 | *"(c) authored handlers … DO round-trip"* (§6) | **FALSE**: authored handlers do not round-trip through the serialized format; they round-trip only through the legacy direction |
| A-6 | *"the same reading its children filter takes"* (§5) | **FALSE**: `serializeNode` has **no origin filter on the node itself**; only the child refs are filtered |
| A-7 | *"re-loads a graph that renders and dispatches nothing"* (§3) | **IMPRECISE**: it RENDERS; dispatch finds no bodies — and the `handler-body-missing` warn is translate-time only, so that route is silent |

**WHAT IT MEANS IN THIS TREE.** `D-317` **stands and is not re-weighable**: the answer is `(a)`, so the authored-document route is the answer's own recommendation rather than a workaround. The host's 30 authored handlers remain authored data in the composer; `exportSerialized` remains an export (`provident.export`), never a load path; and the sweep condition this document's §7 named is **DISCHARGED** — no reverse emission moved, and none is proposed. The one shipped behaviour change (`parseNodeState` ignoring an injected `handlers` key) touches nothing here: this host never hands a serialized document a `handlers` key, and its composition loads the AUTHORED legacy envelope.

**THE ROW IS CLOSED.** `AN-2` → **ANSWERED at `0.6.1`**; `OWED-14` → answered; the pin moves to `^0.6.1` with its carriers.

## 1. The need

A host's graph is an authored DOCUMENT: nodes, their props, and their `handlers` — each an `{name, event, body}` entry whose `name`/`event` is the dispatch key. This package admits that document in two body spellings (a live function, or source text it compiles back), and dispatches either. **Persistence is where the two directions disagree**: the serializer emits no `handlers` member at all, while the reverse direction emits `handlers` and re-materialises a live body as its SOURCE TEXT.

**What a host needs is one answer to one question:** *when a document is written and read back, what does a node's behaviour mean?* The current answer is "nothing, unless you reverse it — and then it means source text, and only for the bodies that had recoverable source."

## 2. The surface as published at 0.6.0

| Site | What it does |
|---|---|
| `dist/core/serialize.js:44-133` (`serializeNode`) | builds the node's state from `id`, `state`, `type`, `props`, `css`, `children`, `anchors`, `content?`, `bodyRuns?`, `derived?`, `hooks?`, `hooksKind?`, `isContentRoot?`, `batches?` — **and no `handlers` member**. The string `handlers` appears nowhere in `serialize.js` or `serialize.d.ts` |
| `dist/core/serialize.d.ts` (`RenderNodeState`) | the declared record carries the same members and no `handlers`, and carries no comment about the omission |
| `dist/core/translate.js:1143-1180` (`reverseTranslate`) | **emits `handlers`**: a function body becomes `h.sourceBody ?? h.body.toString()`; a body whose source matches `[native code]` is omitted; layers with `sourceName === 'handler-seam'` and ids prefixed `seed-` are excluded; a handler-clear layer is emitted as `handlers: []` |
| `dist/core/translate.js:347-353` | a legacy handler body shipped as TEXT is compiled back into a live function — so the DOCUMENT format admits both spellings |
| `dist/core/handlers.js:57-64` (`dispatchEvent`) | matches a handler on `event` or `name` and requires `typeof handler.body === 'function'` — a live body, whichever spelling it arrived in |
| `dist/core/translate.js:1281-1286` | a node whose `originLayer` is set (minted, never authored) is reverse-excluded outright |

## 3. Symptom (measured on `0.6.0`)

This host's authored envelope (`src/shared/demo-envelope.ts`) carries **30 `handlers:` entries** across the app's behaviours — zone collapse, the four zone strips' drag/resize pairs, pane move/collapse, tabs add, the overlay's close/escape, the row prototype's grips. It also installs closures at run time (`state-slice`, `C-10`'s name→function table), which exist in no document at all.

- `exportSerialized()` (`src/renderer/runtime.ts`; `serializeSlice(root, nodes, {adapter:'dom', persistence:false})`) therefore answers a document in which **every one of those 30 behaviours is absent**, and a `loadEnvelope()` of that document would re-load a graph that renders and dispatches nothing.
- `exportLegacy()` (`runtime.ts`) answers the same graph through `reverseTranslate`, where the authored bodies arrive as their **source text** (`body:"() => '…'"`), a native or bound body is **absent**, and a `state-slice`-installed closure arrives as its source — losing whatever it captured.
- Both formats are reachable as `provident.export` (`runtime.ts`'s `export(format)`), so the two answers are side by side for an agent to read.

## 4. Reproduction, as it stands

1. Boot the producing realm, then `provident.export {format:'serialized'}`: the document's nodes carry `props`, `css`, `children` and `anchors`, and no `handlers`.
2. Feed that document to `loadEnvelope()` (or `provident.validate {kind:'serialized'}`): the graph stands structurally, every authored behaviour is gone.
3. `provident.export {format:'legacy'}`: the same nodes now carry `handlers`, each body as source text; a body that was native or bound is missing from the list.

**Measured consequence, recorded at `D-317`:** this host refused route (i) (`exportLegacy()` → merge → `loadEnvelope()`) *because* of step 3's source re-materialisation and step 2's silence, and adopted the authored-document merge instead — the runtime stores its composed authored envelope and merges contributions into it (`contribute`), so no round-trip is on the composition path.

## 5. Suspected cause

`serializeNode` is a **structural slice**: it emits what a document needs to rebuild a tree, and treats behaviour as host-side — the same reading its `children` filter already takes for `originLayer`/`runtimeMinted` nodes. That is a coherent design, but it is **not declared where a caller can read it** (`serialize.d.ts` says nothing about handlers), and the reverse direction takes the opposite position without saying so either. The inconsistency is the item; the omission alone would be a documented design choice.

## 6. The decision requested

Any one of three answers closes this request. Each is a statement about what a document MEANS, and the acceptance criterion is that the answer is **declared and measured**, not that a particular one is chosen:

| Candidate | What it would say | Acceptance |
|---|---|---|
| **(a) Keep** — the serializer stays behaviour-free | a document is STRUCTURE; behaviour is installed in-process by the host that owns the code | `serialize.d.ts` states the omission on `RenderNodeState` and `serializeNode`, and the reverse direction states why it differs — one sentence each, no behaviour byte moved |
| **(b) Emit a key for host-injected layers** | the host's installed closures ride the document as a name or as source, so a round-trip preserves them | a `handlers` member on the serialized state, a declared spelling for a closure (source text, or a name resolved at load), and a case for the bodies that can never round-trip (native, bound) |
| **(c) Emit nothing for that class, DECLARED** | the omission is a rule with a named class: authored handlers are structure-adjacent and DO round-trip; host-injected ones never do | the same declaration as (a), plus the boundary stated per class, and the reverse direction made to agree with it |

**What no candidate can preserve:** a closure's captured state, a native or bound body, and an identity. A document can carry source text or a name; it cannot carry a live function's environment. This host's own grammar answers that the same way in both directions — source text compiled by the host (`D-345`, a constraint's body), or a name the host resolves (`C-10`, an action's name).

## 7. What this tree has done, and what it will do on receipt

**Done.** `D-317`: the runtime stores its composed authored envelope and merges contributions into it; the serializer round-trip is REFUSED for composition. **No reversed document is ever used as graph text**: `exportLegacy` is an export a reader inspects, and `provident.validate` runs against a throwaway graph. **The exposure is bounded and named** (`OWED-14`): the only graph text a live closure could reach is a `state-slice`-installed one on an authored node, and a `layer-apply`-minted node is reverse-excluded outright.

**On receipt.** `D-317`'s refusal becomes RE-WEIGHABLE; it does not become owed. The authored-document route is the cheaper one on this host's composition path either way, because a module's contribution arrives as authored data and no round-trip can carry a live closure. `AN-2`'s sweep condition is exactly that sentence: *"if reverse emission ever carries handlers, `D-317`'s refusal is re-weighable — but the authored-document route stays the cheaper one and no change is owed."* **No row of this tree goes red on any of the three answers**: the finding is recorded, and the host's design does not wait on it.

**What this tree will NOT do.** It will not deep-import or patch the package (`D-5`, `D-340`), and it will not treat the omission as a defect to be worked around by a second serializer of its own.

## 8. `D-5`'s four fields, in one table

| Field | This request |
|---|---|
| **Symptom** | a document round-trip drops every authored `handlers` entry (`serializeNode` emits none), while the reverse direction re-emits a live body as source text and omits native/bound bodies — so the format's two directions disagree about what a node's behaviour is |
| **Reproduction** | §4: `provident.export {format:'serialized'}` over the host's authored envelope (30 handlers) → no `handlers` member on any node; `loadEnvelope` of that document → a graph with no behaviour; `format:'legacy'` → source-text bodies and missing native/bound ones |
| **Suspected cause** | `serializeNode` is a structural slice that treats behaviour as host-side, and the omission is undeclared in `serialize.d.ts`; the reverse path takes the opposite position, also undeclared |
| **Proposed fix shape** | §6: `(a)` keep + declare, `(b)` emit a key for host-injected layers with a declared closure spelling, or `(c)` emit nothing for that class + declare — any of the three, declared and measured |
