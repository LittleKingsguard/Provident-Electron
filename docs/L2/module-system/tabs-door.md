# L2 — `module-system` (tabs): the client half's tab door, and a policy the caller cannot widen

- **Layer:** L2 · **Module:** `module-system` · **Unit:** `modularity` · **Branch:** `main` · **Rev:** 1 — **`C-22` LANDS** (`D-409`): the downstream's `D-6` last half (*"`ctx.tabs` does not exist"*) answered as a door with a stated policy
- **Ceiling:** 150 lines (class max); replaced, never appended (D-1, D-2) · **Citations:** a site and never an offset (D-41)
- **Write scope:** `docs/L2/module-system/` and `tests/integration/module-system/` (brief §3); `src/**` is read-only at this layer and neither package is ever modified (D-3, D-5)
- **Status:** LANDED — the member, the policy, the realm's record behind it and the battery are on the tree; **reorder and close-foreign are REFUSED by ruling; `focus(key)` ACTIVATES the module's own tab** (`UR-02`/`D-441`), `open` stays the background act.

## 1. The intent, and the one rule it fixes

**A MODULE COULD DECLARE A TAB TEMPLATE AND COULD NOT OPEN ITS TAB** (`D-6`): the template seats a key, the stage paints the page, but the only way to create a tab was the operator's `+` or the agent's tab act. A module that wanted to open a tab for a document it had just produced had no door.

- **The door is the realm's own record**, not a copy: the client half runs in the renderer, the tab record lives there, and `ctx.tabs` calls its three verbs.
- **The policy is the door's and never the caller's**: a module reads the whole record, but composes only what it declared — **open** a tab for a template under its own key, **close** a tab whose key it declared. A foreign key is `tabs-foreign`; a key no loaded module declares is `tabs-unknown`; a realm with no record is `tabs-unavailable`.
- **No reorder member, and `open` is the background act**: `order` is the record's owner's (`ASM-TT-1`); **`focus(key)` is the door's own activation** (`D-441`), find-or-open and `active: true`, with the record's `exactly-one-active` repair doing the deactivation.

## 2. The surface — `ctx.tabs`

| Member | Answer |
|---|---|
| `list()` | `{status:'answered', order, landing, rows}` — the record's own reading, member for member |
| `open(key)` | `{status:'committed'\|'refused', id, reason?, message?, repaired?}` or a `Refusal` |
| `close(key)` | the same act answer, over the record's `remove` |

- **THE OWNERSHIP CHECK IS LIVE**: the door asks the census's LOADED rows at every call, so a key cannot be opened by a module that did not declare it even if the shape changed after the door was built.
- **A KEY NOBODY DECLARES IS `tabs-unknown`** on both acts, so an attempted open of an undeclared key is a named refusal and never a row.
- **THE ABSENT DOOR IS A VALUE** (`D-129`): a fixture realm with no record still carries the member and refuses every verb `tabs-unavailable`.

## 3. What this does not buy, said plainly

- **No reorder, no close of a foreign tab** (`D-430`), and **one activation member** (`D-441`): the record's `order` is the operator's, ownership is the door's policy, and `focus(key)` activates the caller's own tab; there is no `show`/`active` pair.
- **No wire route.** The client half and the record are in the same realm, so the door is an in-process call — the bridge's `tabs` routes stay the app's (`D-361`), not a module's.
- **No module-declared tab row.** The row's `label` and `target` are the module's own template declaration; a module cannot open a tab for content it did not declare.

## 4. The battery — `tests/integration/module-system/tabs-door.test.ts`

- **`TB-1`** `list` answers the record's own reading (order, landing, rows).
- **`TB-2`** `open` composes the module's own template; the row stands and the order carries it; the tab is not activated.
- **`TB-3`** a foreign key is `tabs-foreign`, an undeclared one `tabs-unknown`, on both acts.
- **`TB-4`** `close` removes the module's own tab; the record's repairs own the order and the activeness that follow.
- **`TB-5`** the ctx carries the member and, with no record, refuses `tabs-unavailable`.

## 5. Assumptions, each with the alternative it rejected

- **`ASM-MS-T1` — the door reads and composes the realm's record directly.** Rejected: a wire route through the bridge, which would make the app's own tab routes a module surface.
- **`ASM-MS-T2` — open/close are the module's own keys only; the order is the record's.** Rejected: a `reorder` member, which would put a module on the record's sequence seat (`ASM-TT-1`).
- **`ASM-MS-T3` — `open` is not activated, and `focus` is the one activation act.** Rejected: open-and-focus in one act, which would compose the tab act's policy into `open`; the separate `focus` names the act it is.

```boundary-declared
{"unit":"modularity","layer":"L2","module":"module-system","writes":[{"path":"docs/L2/module-system/tabs-door.md","d":"D-441","why":"rev 2: focus activates the own tab; open stays background"}]}
```
