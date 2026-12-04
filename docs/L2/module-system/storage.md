# L2 — `module-system` (storage): one declared durable root, and the host owns every byte of the path

- **Layer:** L2 · **Module:** `module-system` · **Unit:** `modularity` · **Branch:** `main` · **Rev:** 2 — **THE CLIENT ROUTE LANDS** (`D-426`): `ClientHalfCtx.storage(name)` answers the same handle over the broker, each verb a `provident.storage` request the main side executes against the module's own live table; a module with no table answers `storage-unavailable`, and the jail, the bounds and the grant do not move. **Rev 1 — the capability lands** (`C-18`, `D-403`): the downstream's `D-2` BLOCKER (*"a module cannot persist a file"*) answered with the `C-17` pattern — declaration as allow-list, host owns the substrate, inverse at deactivate
- **Ceiling:** 150 lines (class max); replaced, never appended (D-1, D-2) · **Citations:** a site and never an offset (D-41)
- **Write scope:** `docs/L2/module-system/` and `tests/integration/module-system/` (brief §3); `src/**` is read-only at this layer and neither package is ever modified (D-3, D-5)
- **Status:** LANDED — the capability, the admission, the table, the wiring, the client route and the battery are on the tree; a per-root quota is refused by ruling (`D-424`).

## 1. The intent, and the one rule it fixes

**A MODULE THAT CANNOT PERSIST A FILE IS A MODULE THAT FORGETS ON EVERY RELAUNCH** (`D-2`, the downstream's BLOCKER): the realm store is the host's image and not a per-module durable root, and the main half's `store` refuses every verb `reentrant-call` — so there was no sanctioned place to keep a document, a cache or a setting of the module's own.

- **The module never composes a path.** `ctx.storage(name)` names a DECLARED root; a verb's path is RELATIVE to it. **There is no absolute-path position**, exactly as `C-17` has no URL position: the directory a module can reach at run time is the one the operator reviewed in the manifest.
- **The host places, jails and bounds.** It owns the root (`<userData>/modules/<module>/<name>`), the segment grammar, the depth, the body bound and the listing bound; the module owns its files and its names for them.
- **Every use has an inverse.** The table is per activation; `withdraw` closes it, and a handle the module still holds answers `storage-withdrawn`. **The files persist** — durability is the capability — so the inverse ends the ACCESS and never the data.

## 2. The declaration — `capabilities.storage[]`

| Member | Type | What admission does with it |
|---|---|---|
| `name` | `string` | lowercase, no `.` or `:` (the module's own namespace); **a duplicate is one refusal naming it** (`D-129`) |

- **THE ONE ADMISSION REFUSAL IS A VALUE NAMING ITS SUBJECT** (`D-105`): `storage-malformed` for no name, a bad name or a duplicate. There is no endpoint to refuse and no method to subtract — the declaration states a NAME and the host states everything else.
- **THE TABLE IS REBUILT FROM THE MANIFEST AT ACTIVATION**, not from the call: a declaration admission would refuse is skipped there too, so a hand-written profile cannot smuggle a root past the install gate and the name simply does not resolve.

## 3. The door — `MainHalfCtx.storage(name)`

- **THE SEVENTH MAIN KEY** (`D-403`): `storage(name: string): StorageHandle` with four verbs, each answering a VALUE — never a throw, never an `undefined`:

| Verb | Answer |
|---|---|
| `read(path)` | `{status:'answered', text}` — and **`text: null` for an absent file**, an absence and not an error |
| `write(path, text)` | `{status:'answered', bytes}` — the UTF-8 length it landed |
| `list(path?)` | `{status:'answered', names}` — the host's order; `[]` for an absent directory |
| `remove(path)` | `{status:'answered', removed}` — **`false` for one that was not there** |

- **A NAME THE MANIFEST DOES NOT CARRY answers `storage-unknown` at the call, on every verb**, before any path or fs call.
- **THE CLIENT HALF REACHES THE SAME TABLE** (`D-426`): `ClientHalfCtx.storage(name)` answers a `StorageHandle` whose four verbs are `provident.storage` requests carrying the caller, the root NAME, the verb and its args; the main side resolves the caller's OWN live table from the executor and runs the verb, answering on `replyTo`. **A MODULE WITH NO LIVE TABLE ANSWERS `storage-unavailable`**, a bad request `storage-malformed`, and the jail, the bounds and the grant are the table's, not the route's.
- **A HOST THAT PLACED NO ROOT answers `storage-unavailable`**, and still resolves the declared names: an absence, never an inert member (`D-129`). That is what keeps a node fixture lawful without pretending it has a disk — the pure arm is `src/shared/storage-door.ts`'s, so the activation graph carries no filesystem.

## 4. The jail and the bounds

- **A PATH IS `''` (the root, listing only) or one to eight segments**, each `[A-Za-z0-9][A-Za-z0-9._-]*`, 64 characters at most. **A LEADING DOT IS REFUSED**, which makes `.` and `..` unspellable and the jail a pattern rather than a list of refused strings. An absolute path, a backslash and a NUL are refused by the same reading — `storage-path-refused`, the subject naming the root and the path.
- **THE JAIL IS THEN RESOLVED, NOT ONLY MATCHED**: the deepest existing ancestor is `realpath`-ed and must lie under the root's own real path, segment-boundary-safe. **A SYMLINK IS THEREFORE NOT AN ESCAPE** — one whose target is outside the root is refused, and a write re-reads containment after the `mkdir` that created its parent.
- **THE BOUNDS ARE THE HOST'S CONSTANTS, STATED ONCE** (`storage.ts`): a `1 MiB` file body (`storage-body-refused`, counted in UTF-8 bytes), a `10 000`-entry listing (`storage-limit-refused`). **NO PER-ROOT QUOTA MEMBER**: a figure in a declaration would be a second authority beside these with no reader (`D-129`, `D-174`).

## 5. The inverse

**ONE CLOSED FLAG PER ACTIVATION, AND `withdraw` SETS IT** (`S-23` at this door): the table is built before the entry runs, `close()` is idempotent, and after it every verb — on every handle the module kept — answers `storage-withdrawn`. **NOTHING IS DELETED**: a module's files outlive its activation, which is the whole point of a durable root.

## 6. What this does not buy, said plainly

- **Not a sandbox.** A module's source is trusted-equivalent to `code` (`module`+`code` gate the install), and an undeclared fs call remains possible from a main half. The manifest review is the control, exactly as `C-17` says for the network.
- **The client door is the same door** (`D-426`): `ClientHalfCtx.storage(name)` names the module's own declared root, and its four verbs are `provident.storage` requests the main side executes against the SAME live table the main half holds. No second table, no second grant and no renderer filesystem.
- **Text only, one byte bound.** A binary body is not a member of this slice; the alternative (an encoding argument) would be a second grammar for the same door.
- **No per-root quota and no eviction** — **RULED** (`D-424`): the bounds are per call, and a module that writes many small files is bounded by the operator's disk policy. A per-root figure would be a second authority beside the door's constants (`D-174`); a host-wide setting is the shape to take if one is ever wanted.

## 7. The battery — `tests/integration/module-system/storage.test.ts`

- **`ST-1`** a declared root round-trips write/read/list/remove against a REAL temporary directory, and the file lands under `modules/<module>/<name>`; an absent file answers `null` and an absent removal `false`.
- **`ST-2`** an undeclared name refuses on every verb; a host with no root resolves the name and refuses the verbs `storage-unavailable`.
- **`ST-3`** every escape spelling (`..`, absolute, `//`, `./`, backslash, NUL, over-long, too deep) is `storage-path-refused`, `jail` reads each as no path, and a symlink planted inside the root is refused by its REAL path while a lawful path still works.
- **`ST-4`** the body bound is exact: one byte past it refuses, the bound itself is admitted.
- **`ST-5`** after `close` every verb is `storage-withdrawn` and the file still stands.
- **`ST-6`** admission refuses no name, a bad name and a duplicate, each by name.
- **`ST-7`** the ctx door is the seventh main key: activation builds the table, the entry's handle round-trips, and `withdraw` closes it.

## 8. Assumptions, each with the alternative it rejected

- **`ASM-MS-ST1` — one directory per declared name, placed by the host.** Rejected: a module-supplied path or a single shared root (each would let one review row reach another module's files).
- **`ASM-MS-ST2` — the declaration is a NAME and no figure.** Rejected: a quota or an absolute path member, both second authorities beside the host's constants.
- **`ASM-MS-ST3` — a relative, dot-free, pattern-checked path, then a realpath containment read.** Rejected: string-prefix matching alone (symlink escape) and a refused-substring list (`.`/`..` spelled around).
- **`ASM-MS-ST4` — the inverse closes the ACCESS and keeps the data.** Rejected: deleting a module's files at deactivate, which would make the capability a scratch space and lose exactly what it exists to keep.

```boundary-declared
{"unit":"modularity","layer":"L2","module":"module-system","writes":[{"path":"docs/L2/module-system/storage.md","d":"D-429","why":"the client door is landed; the stale no-client-door bullet corrected"}]}
```
