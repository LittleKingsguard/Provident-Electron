# The downstream's `0.2.1` verification — three FRs answered, one seam partial, three findings catalogued

**Status:** RECORDED (no code change in this pass) · **Date:** 2026-12-17 · **Source:** the downstream's P21 report
(`Astrographer/app`, commit `b2606d2`), measured against the prepared tree at `a6243415` (`CH-319`).

## The verdicts, as the consumer measured them

| FR | Ask | Held? | The reading |
|---|---|---|---|
| **24 P1** | a data scope that denies `code` | **yes** | a scoped token publishes no `provident.code.*`, drops dispatch/journal, keeps the six data tools and can call them |
| **24 P2** | unattended mint, survives restart | **yes** | `PROVIDENT_AGENT_TOKEN` mints with no renderer; an issued token authenticates after restart with its scope; a revoked one stays 401; the record is a sha256 digest at 0600, plaintext nowhere; `expiresInDays` exists |
| **24 P3** | a row per issue/revoke | **yes** | `agent.issue`/`agent.revoke` in `auth/audit.jsonl`, re-read after restart |
| **24 P4** | the DOM never holds the bearer | **yes** | panel, `outerHTML` and `#auth-admin-token-out` carry no token; the clipboard outcome is painted |
| **24 P10** | a named 401 | **yes** | `unknown bearer` / `missing bearer` |
| **22** | temp+rename, no torn live record | **yes** | the write is a rename (new inode); a reader's pre-opened fd still reads the old whole record; **15,903 concurrent reads / 0 partials** |
| **22** | refusal observable | **yes (documented)** | a >1 MiB body returns a named refusal, the live file is byte-identical, `rag_health.lastWrite.ok:false`; no consumer change needed |
| **23 §2** | dispatch: resolve / name / document | **yes (shape 3)** | the retry is the contract; **6/6 resolve** |
| **23 §3** | mount parent: descendant / sync refusal | **yes** | the status row lands inside `#settings-pane-status-group`, proven by DOM ancestry (the mount's own `accepted` answer is not evidence) |
| **23 §1** | declared-page descriptor: emit / re-resolve / name | **partially** | the descriptor is emitted for a declared page's apply (**2 events, 0 before**), but it covers the composition re-mint, **not the surface toggle's own after-turn** — see below |

## The one partial, kept rather than papered over

The declared page's `stage-rendered` descriptor now fires (2 events on one document open, read from the renderer console).
It does **not** replace the consumer's bounded **150 ms re-settle**: deleting the timer reds `W1`/`W2` with a blank
`editor-md-surface`, because the surface toggle's own after-turn is unsignalled. So **D-63 is PARTIALLY FIXED**, the timer
stays, and the downstream is right that a workaround may only be removed by a row proving it safe — this row proved the
opposite. **D-69** is genuinely fixed and its workaround was removed, with the ancestry rows as the proof.

## What the verification found that nobody asked about

- **D-88 (MED)** — `astrographer-template`'s client half is **inert**: its `function (ctx)` calls `app.call`, so every
  Template-pane button is a dead authored row. The client half's route is `ctx.call` plus a declared `requests` list; the
  consumer catalogued it rather than patching mid-verification. This is the consumer's module source (the foundation's
  `ctx.call` stands), not a 0.2.1 change.
- **D-89** — a module client's `ctx.log` lands only in the **renderer console**, so the descriptor row needed CDP
  `Runtime` to see it. A diagnosability gap for the layer hardest to observe; a candidate for a later patch, not this
  release.
- **D-90** — three readiness flakes, each green on the next run of the same tree, **one of which appeared in the
  pre-change baseline**; no foundation cause is established.

## The state, and the live asks

- Downstream `main` is **`b2606d2`**, working tree clean; release rows: typecheck · paths 19 · corpus-unit 100 · verify 862
  · auth 14 · release 41 · cascade-persist 10 · event 15 · panes 4 · display 7 · rich 195 · gnosis 133 · template 14;
  `rm -rf profile && npm run check` → **996 PASS**.
- FR-22, FR-23 and FR-24 are **answered in the prepared `0.2.1`** (tree `a6243415`; the tarball is not yet on the
  registry) with the rows named above.
- **Three live upstream asks remain**: **D-65** (the docs are still not in the tarball), and **D-80/D-81/D-86**, re-measured
  unchanged. They are not touched by this patch.
- **No code or record claim is changed by this pass**: this record supersedes the "FR-23 §1 is settled" reading with the
  measured partial; `fr22-23-021-patch.md` and `foundation-021-prepublish.md` keep their dated claims and this page is
  the later reading (`D-46`). The release stays prepared; publishing still awaits the operator's OTP.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"strata/records/downstream-021-verification.md","d":"D-586","why":"D-586: the downstream verification reading"},
{"path":"strata/decisions.md","d":"D-586","why":"D-586: this pass's ruling"}
]}
```
