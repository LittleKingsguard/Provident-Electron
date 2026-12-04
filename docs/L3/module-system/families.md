# L3 — `module-system` (families): the pure door, the one repair, and the two instants that stand it

- **Layer:** L3 · **Module:** `module-system` · **Unit:** `modularity` · **Branch:** `main` · **Rev:** 2 — **THE DURABILITY MEMBER LANDS AND THE AGENT'S WRITE IS REFUSED BY RULING** (`D-422`/`D-423`): a family may declare `durable`, placed at `file` only where the register is, and skipped-and-named otherwise; `provident.data.read` answers a module family while `write`/`delete` answer `read-only`. **THE STRUCTURE `C-19` ORDERS** (`D-405`; the design is `docs/L2/module-system/families.md` rev 1)
- **Inputs:** `docs/L1/modularity-rows.md` §4 `C-19`, `docs/L2/module-system/families.md` §1–§6, `src/shared/types.ts`'s `ModuleFamilyDeclaration`, and `src/main/view-record/index.ts`'s `panesMustStand`/`writeWholeValue` (the repair shape this door re-states)
- **Write scope:** `docs/L3/module-system/` (brief §3); `src/**` read-only at this layer (D-3) · **Status:** LANDED — the pure door, the admission, the two halves of the gate, the renderer's two instants and the battery are on the tree.

## 1. The shape, in four names and one constant

- **`src/shared/family-door.ts`** — the pure half, imported by the renderer AND by admission, so the minted family and the judged one cannot be two readings:
  - `declaredFamilies(capabilities)` — the manifest's `capabilities.families`, read structurally.
  - `familyDeclarationsOf(shape)` — the census's LOADED rows (`AN-33`) and their declarations, in row order; a malformed root or a foundation root is SKIPPED here exactly as admission refuses it (the reader and the judge agree by construction), and the foundation's five roots are READ from `src/shared/view-shape.ts`'s `FOUNDATION_FAMILY_ROOTS` — the module that owns the record vocabulary, and an `X-5`-exempt path — never re-spelled at the door.
  - `familyPairOf(module, root)` — `{address: [root], id: 'family-<module>-<root>'}`, the one spelling of the pair.
  - `familyConstraintOf(family)` — the ONE host repair (below).
- **`FAMILY_TIER = 'mem'`** — the measured constant (§2 of the L2 page); a `file` family would refuse construction on a realm whose register is `mem`.

## 2. The repair, by its three arms

1. **THE ROOT** — `nodeOf(context, root)`: the address relative to the family's root. A context with no address, or one naming another root, answers `true` (not this pair's business).
2. **ABSENCE AT THE ROOT** — a value that is not a plain object is absence; the answer is `{message, repair}`. **A VALUE BENEATH THE ROOT IS NEVER ABSENCE** (`D-138` H13): a leaf write hands the body a scalar, and answering that as absence would replace the module's whole family inside a commit that still answered `committed`.
3. **THE REPAIR** — writes the DECLARED record (or `{}`) at `[root]` on `FAMILY_TIER` through the context's own `write` route, and answers the store's credited shape `{ok: true, op}` (`D-72`); a context with no `write` route answers `{ok: false, message}`. **IT NEVER REACHES FOR A STORE HANDLE**, so it acts at the construction/registration instant as well as at a landing.

**THE STORE'S REGISTRATION CHECK IS WHY THE REPAIR MUST BE CREDITED** (measured): a pair registered with `addConstraint` or `cfg.constraints` is evaluated, its repair is run and CREDITED, and then the body is asked AGAIN over its own landing; a raw write receipt is a failed repair and the registration is refused `ConstraintRefusedAtRegistration`.

## 3. The wiring

- **`src/shared/types.ts`** — `ModuleFamilyDeclaration {root, record?}` and `capabilities.families`.
- **`src/main/modules/admission.ts`** — `admitFamilies`: no root, a bad root, a foundation root, a duplicate and a non-record, each `family-malformed` naming its subject.
- **`src/main/modules/index.ts`** — the install gate adds `admitFamilies` to the per-manifest checks AND does the CROSS-MODULE pass: the standing set's roots first, then the delivery's; the second claimant is refused `family-malformed: root:taken` and leaves `incoming` before the resolver.
- **`src/renderer/renderer.ts`** — `familyDeclarations` is a `let` seeded from the boot census; `standFamilies(declarations)` installs the pairs the set names and removes the ones it no longer does, tracking them by pair id; the boot, the frame path (before `replaceModule`'s turn completes) and the census reconcile all call it. **THE PAIR IS INSTALLED ON THE REALM STORE** — the store a module's client half writes — and the agent's `data.*` surface is untouched (§4 of the L2 page).

## 4. What the battery drives, and what it does not

`FM-1`–`FM-7` (`tests/integration/module-system/families.test.ts`) drive the REAL `provident-storeroom` instance (the `C-16` surface; the realm arm is the same fifteen members, `M-29`), the REAL admission and the REAL executor `install`. No mock of the store, no live boot.

**NOT DRIVEN HERE**: the renderer's own `standFamilies` (a closure over the boot's store — its two instants are read off the source and the derivation, exactly as `M-18(ix)` reads the pane declaration set), and the agent's `data.*` view of a module root (not in this slice).

## 5. Assumptions, each with the alternative it rejected

- **`ASM-MS-F5` — the root is judged by `FAMILY_ROOT` in the reader and `admitFamilies`.** Rejected: one reader and one judge drifted apart, which is the class this corpus keeps finding.
- **`ASM-MS-F6` — the pair's id carries the module.** Rejected: a root-only id, which would let two modules replace each other's constraint at one address.
- **`ASM-MS-F7` — the repair's failure answer is `{ok: false, message}`, never a throw.** Rejected: throwing across the store's registration frame, which it converts into a refused construction with no named subject.

```boundary-declared
{"unit":"modularity","layer":"L3","module":"module-system","writes":[{"path":"docs/L3/module-system/families.md","d":"D-423","why":"rev 2: the tier choice and the skip"}]}
```
