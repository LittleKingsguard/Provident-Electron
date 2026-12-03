# L3 — `module-system` (dialogues): the pure reader, the node table, and the grant that replaces itself

- **Layer:** L3 · **Module:** `module-system` · **Unit:** `modularity` · **Branch:** `main` · **Rev:** 3 — **THE DIRECTORY HALF LANDS** (`D-421`): a `directory` grant is a ROOT — `read`/`write`/`list` over relative paths, jailed by `src/main/path-jail.ts` (the storage door's one grammar and containment); and the agent's read of a module family is measured as already open, so the narrowed deferral is the WRITE policy. **THE WRITE ARM** (`D-420`): the `save` kind and `write(path, text)`, with the kind gate before the grant and the same bound as the read. **Rev 1 — the structure `C-23` orders** (`D-418`; the design is `docs/L2/module-system/dialogue-door.md` rev 1)
- **Inputs:** `docs/L1/modularity-rows.md` §4 `C-23`, `docs/L2/module-system/dialogue-door.md` §1–§6, and `src/main/modules/services.ts`/`storage.ts` (the doors this one is a sibling of)
- **Write scope:** `docs/L3/module-system/` (brief §3); `src/**` read-only at this layer (D-3) · **Status:** LANDED — the pure arm, the node table, the host seam, the activation wiring and the battery.

## 1. The split, and why it is the storage door's split

- **`src/shared/dialogue-door.ts`** — PURE: `DIALOGUE_NAME`, `DIALOGUE_KINDS`, `DIALOGUE_TEXT_LIMIT`, `declaredDialogues`, and the ABSENT table (`unavailableDialogueTable`), which resolves the names and refuses every verb `dialogue-unavailable`. **IT IS IMPORTED BY `activation.ts`**, which reaches the renderer's bundle, so it carries no fs and no Electron.
- **`src/main/modules/dialogue.ts`** — the NODE table: the declared kinds, the per-dialogue grant (`Map<string, ReadonlySet<string>>`, REPLACED by each `open()`), the bounded `readFile`, and the closed flag. **IT TAKES THE PICKER AS AN ARGUMENT** (`DialogueHost.open(kind)`): `main.ts` wires Electron's `dialog.showOpenDialog`, a battery wires a fake, and nothing here names a host.
- **`activation.ts`** asks `host.dialogueFor?.(manifest)` and falls back to the pure arm; the `ActiveRecord` carries the table and `withdraw` closes it beside the service and storage inverses.

## 2. The order of every verb

1. **GATE** — undeclared name (`dialogue-unknown`) or closed table (`dialogue-withdrawn`).
2. **OPEN** — `host.open(kind)`, the paths stored as the grant, the answer `{status:'answered', paths}`; a host throw is `dialogue-failed`.
3. **READ** — a `file` dialogue only (`dialogue-kind-refused` otherwise); the path must be in the MOST RECENT grant (`dialogue-path-refused`, before any fs call); then `readFile` UTF-8, the byte bound (`dialogue-body-refused`), and any other error `dialogue-failed`.
4. **WRITE** (`D-420`) — a `save` dialogue only (`dialogue-kind-refused` otherwise); the text's byte bound first (`dialogue-body-refused`), the grant second (`dialogue-path-refused`, before any fs call), then `writeFile` UTF-8 and the bytes it landed.

## 3. The wiring

- **`admitDialogues`** joins the install gate: no name, a bad name, a duplicate and a kind outside the two, each `dialogue-malformed`.
- **`main.ts`** gives the host its picker: `dialog.showOpenDialog({properties: kind === 'directory' ? ['openDirectory','multiSelections'] : ['openFile','multiSelections']})`, a cancel answering `[]`. **IT IS THE ONLY ELECTRON SITE FOR THIS DOOR.**
- **`MainHalfCtx.dialogue` is the NINTH key**; `I-3` and `MS-2` re-grain to nine, named.

## 4. The battery, and what it does not drive

`DL-1`–`DL-5` (`tests/integration/module-system/dialogue.test.ts`) drive the REAL table and admission over REAL temporary files, with a fake picker — the door's policy and its reads. **NOT DRIVEN HERE**: Electron's dialog (a live boot's; the seam is what makes it injectable) and the activation's own wiring (read off the source, as the other doors' are), which `I-3`'s ninth key measures at the ctx.

## 5. Assumptions, each with the alternative it rejected

- **`ASM-MS-D4` — the grant is a `Set` per dialogue, replaced by each open.** Rejected: accumulating picks (a later cancel must not leave an earlier grant standing) and a global grant (one dialogue's pick would widen another's).
- **`ASM-MS-D5` — the absent table lives in `shared/`.** Rejected: putting it in `main/` beside the node table, which would drag the fs import into the activation graph.
- **`ASM-MS-D6` — the failure names the path.** Rejected: the storage door's digest subject, because here the path is the module's own (it answered `open`), so naming it leaks nothing the module does not hold.

```boundary-declared
{"unit":"modularity","layer":"L3","module":"module-system","writes":[{"path":"docs/L3/module-system/dialogue-door.md","d":"D-421","why":"rev 3: the directory verbs and the jail"}]}
```
