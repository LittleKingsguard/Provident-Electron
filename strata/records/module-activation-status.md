# module activation status — the census row now says whether the module loaded, and why it did not

**Status:** CLOSED — `D-463` projects `{loaded, refusal?}` from the activation table onto every `module.list` row; the
stored census record is unchanged and `D-315`'s install rule stands · **Date:** 2026-12-05 · **Source:** the downstream
replica's `BUG-REPORT.md` `D-26` (LOW/MED, observability): a module whose `entry`/`client` fails to compile is still
listed by `module.list` as installed, and the refusal is only on stderr.

## The symptom

`module.list` answered a normal row for a module that never activated. The boot printed
`[provident-main] boot census: '<name>' refused — entry-malformed: …`, but the census row carried only
`{name, version, capabilities, disabled, quarantined}`. The module's tools were not published and its panes were not in
the graph; the only witness to the cause was the process's stderr, which an MCP client cannot read.

## Reproduction

1. Deploy (or seed) a module whose manifest parses but whose `entry` does not compile — the downstream's case was a
   template-literal backslash consumed by its build, so the delivered entry carried a real newline inside a string.
2. Boot. The boot census answers `{status:'rejected', reason:'entry-malformed: …'}` and logs it.
3. Call `module.list`. Before `D-463` the row stood exactly as for an active module; `tools/list` carried no
   `module:<name>.*` and no pane stood. A caller could not connect the two.

## The cause

Two stores answer two questions and neither was wrong: the `ModuleStore` is the census of INSTALLED rows and the
executor's registry is its activation table. But `module.list` projected only the census row, and the executor kept no
readable per-module answer after `install` returned its verdicts. `D-315` is why a fresh refused install writes no row —
it answers its verdict to the caller — so the missing case is a row that already stood when a later activation refused
(the boot, a re-deploy, or an update that withdrew the old activation before the new one failed).

## The fix — landed at `D-463`

- `ModuleExecutor.status(name)` answers `{loaded, refusal?: {reason, subject}}`, read at the call from the same two sets
  `activations()`/`inactive()` project plus a refusal table written at every refusal site and cleared whenever the name
  activates or is lawfully deactivated. It is a projection, not a fourth state.
- `handleModuleTool` gains an optional `statusOf` and `module.list` projects it beside each row. The stored census record
  still carries no `status`/`activated`.
- `ModulePort.status` is OPTIONAL, so a node fixture (and every existing stub without it) answers exactly the rows it
  answered before. The app's port is the executor, so the live surface always projects.
- `module.install`/`module.update` are unchanged: a fresh refused install still answers its verdict and writes no row
  (`D-315`); the refusal is now also readable if a row stands for that name.

`entry-malformed`, `entry-threw`, an admission name, a resolver name and a co-effect `inactive` are all distinguished:
a lawful deactivation or an installed-but-inactive module answers `{loaded:false}` with no refusal member.

## Acceptance rows

- `I-14` (`tests/integration/module-system/executor.test.ts`) — the executor: an active module answers `{loaded:true}`, a
  malformed entry answers `{loaded:false, refusal:{reason:'entry-malformed', …}}` and publishes nothing, and a lawful
  deactivation clears the refusal without clearing another name's.
- `I-7` (`tests/integration/mcp-surface/registration.test.ts`) — the surface: `module.list` projects the port's
  `{loaded:true}`, then the same row's refusal after the door refuses, while the STORED record carries neither `status`
  nor `activated`. `I-4` re-grains its two-store claim to read the record and the answer separately.

## Touch points

`src/shared/module-contract.ts` (`ModuleStatus`, `ModuleExecutor.status`), `src/main/modules/index.ts` (the refusal
table and the door), `src/main/mcp-server.ts` (`ModulePort.status?`, `handleModuleTool`'s `statusOf`, the `module.list`
projection and its description), the two batteries above, `docs/guides/modules.md`, `README.md`.

## Risks / compatibility

- A caller that deep-equals a `module.list` row against the five old members now sees a sixth in the live app. The
  member is additive and appears only when a port answers; `handleModuleTool` without `statusOf` is byte-identical.
- `loaded` is the ACTIVE set, so a disabled or co-effect-inactive module reads `{loaded:false}` with no refusal — the
  distinction the roster already paints. No new state was minted.
- The refusal table is per-executor and dies with it, as the activation set does; it is not persisted, so the census file
  never wears a verdict.

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[{"path":"strata/records/module-activation-status.md","d":"D-463","why":"the record of the downstream D-26 activation-status defect"}]}
```
