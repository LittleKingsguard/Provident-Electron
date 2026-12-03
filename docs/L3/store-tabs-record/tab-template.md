# L3 — `store-tabs-record`: the tab-template point — four declarations, one owner, and the record's six unmoved

- **Layer:** L3 · **Module:** `store-tabs-record` · **Unit:** `modularity` (`U5`'s `S-19`) · **Branch:** `main` · **Rev:** 7 — **THE TEMPLATE SET IS LIVE** (`D-404`): `templateDeclarations` was the boot's ONE array, so a module installed after boot declared templates the stage table never saw; the renderer now re-derives it from the shape's LOADED rows at the frame and in the census reconcile (`templateDeclarationsOf`), re-seating the stage table only when the set's own key moves — the `D-389` rule one family over. **THE L2 REV THIS PAGE OWED LANDED AT REV 11** (`S-19`): `docs/L2/store-tabs-record/interface.md` states the template-born row in §1, the six that do not grow in §4, and the template point as this page's in §8 — the debt row below is closed. Rev 5 was **`AN-36` IS ANSWERED AND THE CONSTRAINT'S BODY CROSSES AS A FUNCTION-STRING** (`D-345`): a manifest is JSON and carries no closure, so the wire carries the body as SOURCE TEXT and the owner compiles it at use through the main realm's ONE compiler (`compileSource`) — the same door `entry` and a listener's `main` come through — while an in-process caller may still hand the live function. A body that is neither is refused `template-constraint-unresolved` and the key stands. **REV 4 WAS `AN-35`'S SHAPE (a) TAKEN AND THE OWNER'S PASS LANDED** (`CH-47`): `label` and `target` join the grammar — **the row's own two words**, so no second vocabulary exists — because authored text is its declarer's (`C-9`) and a title derived from a key is text nobody wrote; `lastActiveAt` stays the OWNER's clock reading, a fact and not authored text. `standTabTemplates` seats a template by writing its ROW and lets `order-names-its-tabs`' repair order it, and `main.ts` calls it after the census. **AND `AN-36` NAMES A LIMIT THE LANDING FOUND**: a constraint's BODY is a function and cannot cross a JSON manifest, so the wire carries a shape and the owner's in-process caller carries the body. Rev 3 was **THE CALL SITE'S SHAPE IS CORRECTED AND ITS LAST GAP IS NAMED** (`AN-35`): the record's own commit seats a tab by its ROW (`order-names-its-tabs`' `'seat'` repair appends the id it found a row under), so the owner's instantiation is **a ROW WRITE and not an `order` append** — and the row's three judged members (`title`, `content`, `lastActiveAt`) have **no source the grammar states**. Two shapes are named and neither is taken. Rev 2 was **LANDED IN PART, AND THE PART IS NAMED** (`CH-40`): the declaration, the parser's shape arm, the admission's four address rules and the owner's `templateKeysInOrder` stand, with `M-19`'s four arms green. **THE APP'S CALL SITE IS OWED**: the additive pass that would write `order` after the census is not wired, because a template's own constraint needs the store's post-boot `addConstraint` and that is `S-23`'s inverse territory — so §7's first debt is now the landing's remainder rather than a page's omission. Rev 1 was **NEW, AND IT IS THE SPLIT `D-1` ASKS FOR AT THE CEILING**: `design.md` stands at **147/150** and `signatures.md` at **150/150**, so `S-19`'s cells are stated HERE and neither page is appended to (`D-1`, `D-2`, `AN-15`)
- **Inputs:** `docs/L1/modularity.md` §3 `S-19`/`S-20`, §4 `C-3`/`C-5`, §6 `M-19`, findings 18; `docs/L3/store-tabs-record/design.md` §1–§5; `src/main/tabs-record/index.ts` by site (`tabsConstraintDeclarations`, `tabsDeclaredRoots`, `createTabsDelivery`); `docs/L3/module-system/pane-declaration{,-signatures}.md` rev 2 (the placed-declaration idiom)
- **Write scope:** `docs/L3/store-tabs-record/` (brief §3); `src/**` read-only at this layer (`D-3`) · **Status:** LANDED (`CH-47`; the body's wire spelling `CH-79`) — declaration, parse, admission, the owner's `standTabTemplates` and `main.ts`'s call; `M-19`'s six arms are green, **and `AN-36`'s wire limit is ANSWERED** (`D-345`): the body crosses as a function-STRING and the owner compiles it. It was LANDED IN PART (`CH-40`) — `TabTemplateDeclaration`, `ModuleCapabilities.templates`, the parser's shape arm, `admitTabTemplates` and `templateKeysInOrder` stand, and `M-19`'s four arms are green; **the record's own additive call site and a template constraint's post-boot registration are OWED** (§7)

## 1. The subject, and the one thing it must not buy

- **THE TEMPLATE POINT IS `C-5`'S BOUNDARY WRITTEN AS FOUR DECLARATIONS** (`S-19`; §4 `C-5`, findings 18): a module's tab template declares **a key**, **a constraint at its own address**, **a two-half listener at the crossing's `['tabs']`**, and **a stage builder**. The first is the module's, the second is an ownership under a key nobody else holds, the third is a **subscription** and not an ownership, and the fourth is what the active tab's page renders (`S-20`).
- **THE RECORD'S SIX DECLARATIONS AND ITS `order` SEAT DO NOT MOVE** (`S-19`'s own words): `tabsConstraintDeclarations` still answers six, all at `TABS_RECORD_ADDRESS` (`tabs-must-stand`, `order-names-its-tabs`, the active-seat judgement, and the three per-tab shape judgements), and `order` stays the record's member. **A template NEVER WRITES `order`** — `C-5` refuses a module that owns a foundation root or a leaf under one, and `['tabs', 'order']` is exactly that leaf.
- **SO THE RECORD'S OWNER INSTANTIATES, AND THE TEMPLATE ONLY DECLARES** (`ASM-TT-1`): the admitted template's key is appended to `order` by `store-tabs-record`'s own repair/creation pass — the module contributes the fact and the owner performs the write, which is the same two-instant shape `S-7`'s `standMissingFamilies()` took for the pane family (`D-322`'s rule: a consumer that must WRITE needs an additive pass, not a thunk).

## 2. Structure — the four members, and where each stands

| Member | Kind | What it is, and what it may not be |
|---|---|---|
| `key` | **the template's own noun** · required, non-empty | The tab key it instantiates. **MINTED IN THE MODULE'S OWN NAMESPACE**: a key equal to one of the record's own seats, or a key already admitted from another module, is refused BY NAME (§3). The record's `order` gains it through the owner's pass, never through a module write |
| `constraint` | **an `S-1` declaration PLACED on the key, its BODY in one of two spellings** | `{address, id, constraint}` at an address **under the template's own key** (`['tabs', <key>, …]`) and nowhere else: the id is the template's, the address is its own, and the pair is the store's own shape, adopted (`S-17`'s `PaneConstraintDeclaration`, one domain over). **THE BODY IS A LIVE FUNCTION IN-PROCESS OR A FUNCTION-STRING WHEN IT CROSSES** (`AN-36`, `D-345`): a manifest is JSON and carries no closure, so the owner compiles the string at admission with the main realm's ONE compiler, and **a data shape is never lawful** — it is refused `template-constraint-unresolved` while the key stands. **A constraint at `TABS_RECORD_ADDRESS` is the record's and would be refused** |
| `listener` | **a SUBSCRIPTION at the crossing's address** | `ModuleListenerDeclaration` at `['tabs']` — the crossing's own root. **A subscriber is not an owner** (`C-5`): it adds no registration and no inverse, and the record's fan-out hands it the delivered address and takes no answer (`C-3`) |
| `stage` | **a stage builder NAME** | The name of a contributed action (`ActionRecord.fn`, `C-10`) that builds the active tab's page. **A NAME AND NOT SOURCE TEXT**: the action table is the one host-side name→function table, and a template that carried a body would be the second door `C-10` refuses. `S-20` paints from it; this page declares it |

- **THE FOUR ARE ONE DECLARATION AND NOT FOUR**: a template is admitted whole or refused by name — a key with no stage is a tab a person can open and cannot see, and a stage with no key is a builder nothing addresses (`D-105`'s value-and-subject rule, applied to a compound).
- **WHAT IT IS NOT**: not a tab ROW (that is the record's), not a pane (§`S-17`'s grammar is the app graph's), and not a route — no MCP tool, no bridge member and no IPC channel is added (`D-18`).

## 3. The admission, and the refusals

- **THE POINT IS ADMISSION-TIME AND THE ANSWER IS A VALUE** (`D-315`, `D-105`): a source's `capabilities.templates` is parsed by shape where the module is installed (the `panesOf` idiom, `S-17`), and **the address-owning rules are judged where the record and the other templates can be asked** — the same parse/admission split `D-323` records, applied to this domain.
- **THE REFUSALS, EACH A NAME AND A SUBJECT**: `template-key-undeclared` (no `key`), `template-key-owned` (a key the record's seats or another admitted template already hold), `template-constraint-not-own` (a constraint address outside the template's own key), `template-listener-not-crossing` (a listener address that would own rather than subscribe — `C-5`'s rule), `template-stage-unresolved` (a `stage` no action table publishes). `template-constraint-unresolved` (a body that is neither a function nor a function-STRING that compiles to one — the OWNER's pass names it, and the key stands, because a tab is not lost to its constraint). **The first four stand in the parse or the admission; the fifth needs the router's actions and stands at composition; the sixth stands in the owner's pass, at use, where the compiler can be asked.**
- **A DUPLICATE KEY IS ONE REFUSAL AND NOT TWO** (`D-129`): the admission names it once; a second net in the parser would refuse one fault twice.

## 4. What does not move, said as the row that proves it

- **`tabsConstraintDeclarations` STILL RETURNS SIX, ALL AT `TABS_RECORD_ADDRESS`** — a template's constraint stands at its own key and is never gathered into that batch. The boot's one `constraints:` list therefore does not grow (`main.ts`'s batch); `M-19` reads the six by name.
- **`order` IS STILL THE RECORD'S, AND STILL JUDGED BY `order-names-its-tabs`** — the owner's instantiation appends the template's key, so the record's own constraint keeps naming every tab it holds, template-born or not.
- **`createTabsDelivery`'S HANDOFF IS UNCHANGED** (`C-3`, `D-307`): `handlers`/`notify` still hand each subscriber the delivered address, containment stays per entry, and a template's listener is one more entry on the same fan-out — no second registration path.
- **`tabsDeclaredRoots()` STILL ANSWERS ONE ROOT** at the record's tier: a template's constraint under its own key is a leaf of that root, so no second root is declared and the `data.*` surface's "which tier does this root use" answer is unmoved.

## 5. The battery — `M-19`

- **`M-19` IS RESERVED AND FILED WITH `S-19`** in `tests/integration/store-tabs-record/tab-template.test.ts` (this module's map row claims the directory), RED until this design lands (`L1` §6, `D-40`). **ITS GRAIN IS INTEGRATION** by `D-324`: a template is a census row plus an admission plus the owner's pass, all in one process; a boot cannot seed the template where a boot-constructed registry would read it.
- **ARM (i) — THE FOUR MEMBERS CROSS AND THE SIX DO NOT MOVE**: a parsed template answers its four members; `tabsConstraintDeclarations` still answers the same six ids in the same order, and `tabsDeclaredRoots()` still answers one root.
- **ARM (ii) — THE OWNER INSTANTIATES AND THE MODULE NEVER WRITES `order`**: after the owner's pass, `order` names the template's key; a template whose `constraint.address` sits at `TABS_RECORD_ADDRESS` is refused by name, and `order` is unchanged by that refusal.
- **ARM (iii) — A SUBSCRIBER IS NOT AN OWNER**: a template's listener at `['tabs']` is delivered through the ONE fan-out (`handlers`/`notify`) and adds no registration and no inverse; a listener addressed anywhere else is refused as `template-listener-not-crossing`.
- **ARM (iv) — A NAME, NOT A BODY**: a `stage` naming an action the router publishes resolves; one naming nothing is refused `template-stage-unresolved` and the template is not admitted.
- **ARM (vi) — THE BODY CROSSES AS A FUNCTION-STRING** (`AN-36`, `D-345`): a wire-shaped template whose body is source text registers ONE constraint and refuses none; a data body, a string that compiles to a non-function and a string that will not parse are the SAME named refusal, contained, and the key stands (`M-19(vi)`). **WHAT NO ROW HERE CAN SEE**: the painted stage (`S-20`'s) and the record's own live deliveries — a green here is the declaration's and the owner's, never the surface's (brief §6, `D-27`).

## 6. Assumptions, each with the alternative it rejected

- **`ASM-TT-1` — the record's owner instantiates a template's key into `order`; the module never writes it.** Rejected: the module writing `['tabs','order']` (it would own a foundation leaf, `C-5`'s own refusal); a template key outside `order` (the record's `order-names-its-tabs` would red, and a tab no order names is a tab a person cannot reach).
- **`ASM-TT-2` — the four members are ONE declaration, admitted whole.** Rejected: four independent declarations (a key without a stage is an unreachable tab, and their admission order would decide which half stands).
- **`ASM-TT-3` — the stage is an ACTION NAME and never a body.** Rejected: source text in a declaration (`C-10`'s second door); a subtree contributed directly (it would put the template's content in the app graph, which is `S-17`'s pane domain and not this one).
- **`ASM-TT-4` — a template's constraint is a leaf under its own key, and the record's six stay six.** Rejected: gathering templates into the record's batch (the boot's list would grow per module, and the record's `order`/active judgements would judge values they do not own).
- **`ASM-TT-5` — the parse/admission split is `S-17`'s, reused.** Rejected: a second admission idiom (two spellings of one rule, `D-129`).

## 7. The surface this page declares — the names, transcribed

- **THESE FOUR ARE THIS PAGE'S, AND `signatures.md` §2 CANNOT HOLD THEM**: that page is at its 150-line ceiling and `S-19`'s names are the split's (`D-1`). The transcription row reads BOTH pages (`tests/unit/store-tabs-record/signatures.test.ts` C-2, re-grained with this landing), so a fifth export still reds by name.

```ts
/** The record's own seats, spelled once: a template keying one is refused by name (`C-5`). */
export const TAB_RECORD_SEATS: readonly string[]

/** One template's refusal — a value naming its subject (`D-105`). */
export interface TabTemplateRefusal {
  readonly status: 'refused'
  readonly reason: 'template-key-owned' | 'template-constraint-not-own' | 'template-listener-not-crossing' | 'template-stage-unresolved'
  readonly subject: string
}

/** The admission: the four address rules in ONE pass, and a refused template is not admitted at all (`ASM-TT-2`). */
export function admitTabTemplates(
  templates: readonly TabTemplateDeclaration[],
  options?: {
    readonly seats?: readonly string[]
    readonly crossing?: readonly (string | number)[]
    readonly published?: readonly string[]
  },
): { readonly admitted: readonly TabTemplateDeclaration[]; readonly refused: readonly TabTemplateRefusal[] }

/** The owner's instantiation: append the admitted keys in admission order, never re-order (`ASM-TT-1`). */
export function templateKeysInOrder(order: readonly string[], keys: readonly string[]): readonly string[]

/** **THE OWNER'S ADDITIVE PASS** (`CH-47`, `AN-35`'s shape (a)): seat each admitted template by writing its ROW (the record's
 *  own repair orders it), register its constraint, and answer every refusal as a value — including a refused registration.
 *  **THE BODY IS COMPILED HERE WHEN IT CROSSED AS SOURCE TEXT** (`AN-36`, `D-345`): `compileSource` is the main realm's one
 *  compiler, and a body that will not resolve is `template-constraint-unresolved` in `constraintRefusals`, never a throw. */
export function standTabTemplates(
  store: Store,
  templates: readonly TabTemplateDeclaration[],
): {
  readonly admitted: readonly string[]
  readonly refused: readonly TabTemplateRefusal[]
  readonly seated: readonly string[]
  readonly registered: number
  readonly constraintRefusals: readonly { readonly subject: string; readonly reason: string }[]
}
```

- **THE SECOND INSTANT, AND THE KEY THAT MAKES IT FREE** (`D-404`): the stage table resolved ONE array read at boot, so a module installed after it seated nothing — its tab had no template to instantiate. `templateDeclarationsOf(shape)` is now the ONE derivation — the shape's LOADED rows and their `capabilities.templates`, `AN-33`'s rule, the frame path and the census reconcile both re-derive it, and the stage table is re-seated only when `templateSetKey` moves — a re-sent census with the same templates costs no re-seat. **THE INVERSE IS THE SAME READ**: a module the census stops loading leaves the list, and the record's owner is handed the set without it.


## 8. Debts this page does not discharge

- **`docs/L2/store-tabs-record/interface.md` rev 11 LANDED** (`D-1`'s split rule): §1 states that a row may be template-born, §4 states that the six do not grow for a template, and §8 says the template point is this page's — the debt this row carried is closed.
- **`src/shared/types.ts` is `ipc-contract`'s**: `ModuleCapabilities.templates?` and `TabTemplateDeclaration` are declared there and carried by this page.
- **`S-20`'s stage paint is `renderer-wiring`'s** and consumes `stage`; this page declares the name and paints nothing.
- **`M-19`'s file is landed** (`CH-40`); `M-20` is `S-20`'s and this page does not claim it.
- **THE RECORD'S ADDITIVE CALL SITE IS OWED, AND `AN-35` NAMES WHY IT IS NOT MECHANICAL**: a template's key is seated by **writing its ROW**, because the record's own commit runs `order-names-its-tabs`' `'seat'` repair — *"appends the id it found a row under"* (`src/main/tabs-record/index.ts:78-86`) — so an `order` append with no row is the repair's to undo, and `templateKeysInOrder` is a READING of the expectation rather than a write. **AND THE ROW'S THREE JUDGED MEMBERS HAVE NO SOURCE IN `S-17`'S OR THIS PAGE'S GRAMMAR**: `tab-has-title`, `tab-has-content` and `tab-has-lastActiveAt` judge a row the template does not describe. **Two shapes, neither taken** (`D-3`, `D-105`): **(a)** the grammar gains `title`/`content` (a fourth and fifth member — a design rev of this page and of `S-19`'s cell), or **(b)** the owner DERIVES them (a title from the key, a content from the stage's page, a `lastActiveAt` at admission) — which is a convention and must be stated as one, not implied. **`AN-35` carries the measurement and the choice; the landing waits for it.** **`S-20` DOES NOT DEPEND ON THIS HALF**: the stage paint reads the action name, not `order`.

```boundary-declared
{"unit":"modularity","layer":"L3","module":"store-tabs-record","writes":[{"path":"docs/L3/store-tabs-record/tab-template.md","d":"D-404","why":"rev 7: the template set is live - the post-boot instant, the derivation and templateSetKey"}]}
```
