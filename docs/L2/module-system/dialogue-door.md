# L2 — `module-system` (dialogues): a declared picker, and the operator's pick is the grant

- **Layer:** L2 · **Module:** `module-system` · **Unit:** `modularity` · **Branch:** `main` · **Rev:** 3 — **THE DIRECTORY HALF LANDS** (`D-421`): a `directory` grant is a ROOT — `read`/`write`/`list` over relative paths, jailed by `src/main/path-jail.ts` (the storage door's one grammar and containment); and the agent's read of a module family is measured as already open, so the narrowed deferral is the WRITE policy. **THE WRITE HALF LANDS** (`D-420`): a `save` dialogue shows the operator's save dialog and its handle WRITES the chosen path, so the ruling's *file/directory I/O* is read whole; a verb the kind does not carry is `dialogue-kind-refused`. **Rev 1 — `C-23` LANDS** (`D-413`'s ruling, `D-418`'s unit): the downstream's `D-9` answered for file/directory I/O
- **Ceiling:** 150 lines (class max); replaced, never appended (D-1, D-2) · **Citations:** a site and never an offset (D-41)
- **Write scope:** `docs/L2/module-system/` and `tests/integration/module-system/` (brief §3); `src/**` is read-only at this layer and neither package is ever modified (D-3, D-5)
- **Status:** LANDED — the declaration, the admission, the host seam, the grant and the battery are on the tree; a native menu and any other host act are out of scope.

## 1. The intent, and the one rule it fixes

**A MODULE COULD NOT EXPRESS *FILE → IMPORT…*** (`D-9`): the app owns its menus and dialogs, a module renders none, and there was no way for a module to ask the operator for a file. The capability answers exactly that, and nothing wider.

- **The module names a DECLARED dialogue; the host shows the picker.** `capabilities.dialogues[] = [{name, kind}]` is the allow-list; the host opens its own dialog (`file` or `directory`) and answers the operator's chosen paths. **An empty list is a CANCEL and not an error.**
- **The operator's pick is the grant.** A `file` handle may `read(path)` only a path its **most recent** `open()` returned — so the module's reach is the person's choice, and a second pick replaces the grant.
- **Every use has an inverse.** The grant and the handle die with the activation (`dialogue-withdrawn`); no capability survives it.

## 2. The declaration — `capabilities.dialogues[]`

| Member | Type | What admission does with it |
|---|---|---|
| `name` | `string` | lowercase, no `.` or `:` (the module's own namespace); **a duplicate is one refusal naming it** |
| `kind` | `'file' \| 'save' \| 'directory'` | one of the three; anything else is `kind` |

- **THE FOUR ADMISSION REFUSALS** (`dialogue-malformed`): no name, a bad name, a duplicate (`name:duplicate`) and a kind outside the two (`name:kind`). **THERE IS NO PATH, NO GLOB AND NO DEFAULT DIRECTORY TO JUDGE**: the module names a dialogue, the picker's shape is the host's.

## 3. The door — `MainHalfCtx.dialogue(name)`

| Member | Answer |
|---|---|
| `open()` | `{status:'answered', paths}` — the operator's pick, `[]` for a cancel |
| `read(path)` | `{status:'answered', text}` — a `file` dialogue's verb, bounded, UTF-8 — or a `Refusal` by name |
| `write(path, text)` | `{status:'answered', bytes}` — a `save` dialogue's verb (`D-420`), bounded, UTF-8 — or a `Refusal` by name |

- **THE NAME IS JUDGED BEFORE THE PICKER**: `dialogue-unknown` for an undeclared name, `dialogue-withdrawn` after the inverse, and a path outside the most recent pick is `dialogue-path-refused` **before any fs call**.
- **EACH KIND CARRIES ITS VERBS** (`D-420`): `file` reads, `save` writes, `directory` picks a path whose contents this door does not open. A verb the kind does not carry is `dialogue-kind-refused`.
- **THE READ AND THE WRITE ARE BOUNDED** (`1 MiB`, `dialogue-body-refused`) and a failure is a value, never a throw.
- **A HOST WITH NO PICKER** answers `dialogue-unavailable` and still resolves the names (the `D-129` absence, as every door says).

## 4. What this does not buy, said plainly

- **No menu.** A module cannot add a native menu entry or a menu item; `D-9`'s own wording named *File → Import…*, and the picker is the act that makes it expressible. A menu contribution would be a second capability.
- **No path position and no directory listing.** The grant is the picked files; a directory pick grants the directory's path, not its contents.
- **No client-side door.** The picker is the main half's (a dialog is the window's); no IPC member and no ctx key moves on the client.

## 5. The battery — `tests/integration/module-system/dialogue.test.ts`

- **`DL-1`** the pick is the grant: open answers the host's paths, read reads them, a second pick replaces the grant and the first file is refused.
- **`DL-2`** no pick, no grant; an undeclared name refuses both verbs.
- **`DL-3`** the byte bound; a picked directory is not a file.
- **`DL-4`** the inverse: both verbs `dialogue-withdrawn`, and the operator's file is untouched.
- **`DL-5`** admission's four refusals and the hostless arm.

## 6. Assumptions, each with the alternative it rejected

- **`ASM-MS-D1` — the picker is injected (`DialogueHost.open`), and `main.ts` is the only Electron site.** Rejected: importing `dialog` in the table, which a battery could not drive and which would tie the door to one host.
- **`ASM-MS-D2` — the grant is the most recent pick, held per dialogue.** Rejected: a session-wide grant (a pick from an hour ago is not consent now) and a per-path token (a second spelling of the same fact).
- **`ASM-MS-D3` — no menu contribution in this slice.** Rejected: widening `D-9`'s ruling into a menu surface without a second ruling.

```boundary-declared
{"unit":"modularity","layer":"L2","module":"module-system","writes":[{"path":"docs/L2/module-system/dialogue-door.md","d":"D-421","why":"rev 3: the directory root and the shared jail"}]}
```
