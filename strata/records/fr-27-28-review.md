# FR-27 / FR-28 — the review: two defects and one test receipt, verified against the tree

**Status:** REVIEWED (rulings recommended; no code) · **Date:** 2026-12-21 · **Source:** the operator's *"Review Astrographer
FR-27/28"*. **Answered by `D-605`**: the member is `capture`; the quit inverse is stdin + the fatal catch; the receipt is a
layout-delivery counter.

The filings are `app/foundation-requests/FR-27-service-token-and-quit.md` and `FR-28-layout-paint-receipt.md` in
`/var/home/rarasey/Projects/Astrographer` (filed from `provident-electron@0.4.0`). This page verifies each measured claim
against **this** tree (the `0.4.1` line) and states the ruling each ask deserves. It patches nothing: the record is the
foundation's answer, and the consumer's files stay where they are.

## 1. FR-27 — the claims, verified

| Filing's claim | Verified in this tree | Verdict |
|---|---|---|
| The ready token is captured but used only for redaction | `service-lifecycle.ts:407` writes `record.token`; `:188` is its only other read (`pushLog`'s scrub). The request path (`:528-537`) reads `effective.auth` only. | **CONFIRMED** |
| The door has no arm reading the captured token | `:528` `if (effective.auth !== undefined)`; no `record.token` in `handle.request`. | **CONFIRMED** |
| The capture is bound to `ready.probe === 'stdout'` | `:401-420`; the watcher is `record.readyLine` and is nulled at `:415` once readiness fires. | **CONFIRMED** |
| An HTTP-ready engine captures nothing | The same: no branch outside `probe === 'stdout'`. | **CONFIRMED** |
| The operator's `auth` (vault `secretRef`) injects | `:530-536`, `readSecret` + `header`/`scheme`; a missing secret is `service-auth-unavailable` (`:535`). | **CONFIRMED** |
| The declaration has no `auth` member today | `ModuleServiceDeclaration` (`types.ts:298-311`) carries `name`/`endpoint`/`methods`/`lifecycle`; the override carries `auth {header, scheme?, secretRef}`. | **CONFIRMED** |
| The capture and readiness cannot be one member | `ready.prefix` names the readiness line; `record.readyLine` ends at readiness. | **CONFIRMED** |
| The token never appears in an event, `state()`, `status()` or a log | `status()` builds its rows explicitly (no `token`); `state()` reads the closed state; logs are scrubbed at capture and on every later line (`:186-189`). | **CONFIRMED** |
| The stdio-close path skips `will-quit` | `main.ts:1682-1688`: `mcp.close().finally(() => app.exit(0))`; Electron runs neither `before-quit` nor `will-quit` on `app.exit`. | **CONFIRMED** |
| The `will-quit` inverse itself is right | `main.ts:1911-1916`: `preventDefault`, `stopAllServices()`, then `app.quit()`. | **CONFIRMED** |
| The child is its own process group, so the host's death orphans it | `service-lifecycle.ts:352-353`: `shell:false`, `detached: process.platform !== 'win32'`. | **CONFIRMED** |

**Two corrections to the filing's shape.**

- **The word.** The tree's admission refusal is `service-lifecycle-malformed` with subject `<name>:<field>`
  (`admission.ts:270`); `service-config-malformed` is the *file*/effective-config word (`service-config.ts:77-84`). The ask's
  `service-lifecycle-malformed:<field>` should be stated as the tree's subject shape, or a reader will implement a second
  spelling.
- **The token's lifetime.** `record.token` is set on capture and is **never cleared** — not in `startLocal`, not on exit, not
  in `stopRecord` (`:461`), and `reload` builds fresh records but a restart reuses the same one. With injection added, a
  restart would send the previous child's token until the new capture arrives. Reset at every start and on exit.
- **The watcher's lifetime.** The capture is armed as `record.readyLine`, which `:415` nulls once readiness resolves. A
  capture independent of readiness needs its own permanent line observer (`record.captureLine` or a general observer), and
  the line buffer (`stdoutBuffer`) has no bound today, so the token slice needs a cap (recommend 4 KiB) and an overlong line
  is ignored and named.

## 2. FR-27 — recommended ruling

**§1: ACCEPTED as a DEFECT against a ruling already taken**, not as a new feature. `D-596`'s ruling 2 says *"the host captures
the ready token and injects `Authorization: Bearer …` at the door (redacted from logs/state)"*, and `docs/guides/services.md`
§2 repeats it (*"The host **injects** that token as the override's `auth` header"*). The code captures and redacts; it never
injects the capture. So the filing is well-formed, narrow and correct, and the release owes the arm it described.

**The shape, recommended.** The declaration is the executor's input (FR-25's precedent), so the **declaration** member wins
over a `ctx.service().setAuth(...)` runtime surface — the latter is not covered by the approval digest and lets a module
choose at run time where the credential goes. But the name `auth` collides with the override's vault `auth`; recommend a
distinct member:

```jsonc
"services": [{
  "name": "gnosis",
  "endpoint": "http://127.0.0.1:3788",
  "lifecycle": { "command": "…", "args": ["--port","3788"],
                 "ready": { "probe": "http", "path": "/engine/status", "timeoutMs": 15000 } },
  "capture": { "from": "stdout", "prefix": "gnosis-server: transport token: ",
               "expect": "transport token:", "header": "Authorization", "scheme": "Bearer", "maxChars": 4096 }
}]
```

- **Readiness and capture are independent.** `ready` gates the state; `capture` observes stdout for the life of the child,
  including after readiness. `from:'stdout'` is the only `from` this release needs; a future `from` is a named refusal.
- **The operator's `auth` wins.** When `override.auth` stands, the door sends the vault secret and never the capture; the
  capture still runs so the log ring is scrubbed. `capture` is field-wise overridable like the other lifecycle members.
- **The digest covers the effective credential source** — `capture` when it is in force, `auth` when the override wins,
  never both and never a value. Approval then covers the prefix/header/scheme the request will use.
- **A capture that has not arrived is a named refusal**: the door answers `service-auth-unavailable` rather than forwarding a
  request that can only 401. The word exists (`service-lifecycle.ts:535`); the message distinguishes "not captured yet".
- **The token never leaves the host**: no event, no `state()`, no `status()` row, no log, no `module.list` value (the manifest
  carries the *capture config*, never the token).
- **Reset and bounds**: clear at every start, re-capture per child, cap the line/token as above.

**Rows** (the release's suite, one per arm): stdout capture puts the header on the wire; an operator `auth` wins over a
capture; a capture that never arrives answers `service-auth-unavailable` at the door; a `probe:'http'` readiness gate plus
`capture` is ready on the HTTP route and sends the captured header; a restart sends the **new** token and never the old; the
token is absent from every event, state, status row and log; a capture declared with a malformed member is
`service-lifecycle-malformed` with subject `<name>:capture.<field>`; and a declaration with neither `auth` nor `capture`
sends nothing (today's behaviour, pinned).

**§2: ACCEPTED as a DEFECT against `D-599`'s quit inverse.** The fix is one helper — `stopServicesThenExit(code)` — used by
the stdin `end`/`error` arms, and by the fatal catch at `main.ts:1878` (`app.exit(1)`), which has the same bypass. Signals
(`SIGTERM`/`SIGINT`) are a third path with no handler today; recommend best-effort handlers in the same helper's shape, while
keeping the guide's honest line that a kill the process cannot catch is the child's watch. The `will-quit` hook keeps its
one-shot guard.

**One row**: in a stdio boot, start a supervisor, close the client, and assert the child is gone before the process exits —
the foundation-level twin of the consumer's `BRIDGE-ORPHAN-1`.

## 3. FR-28 — the claims, verified

| Filing's claim | Verified in this tree | Verdict |
|---|---|---|
| The per-page display decision exists (D-81/D-592) | `renderer.ts:8529` `for (const [target, active] of pageActivesOf(tabs.rows))`; `tabs-client.ts:75`. | **CONFIRMED** |
| The paint's output is idempotent | The same page-display write is `display: block/none`; zone figures derive from unchanged records; no mutation otherwise. | **CONFIRMED** |
| No receipt on a paint | No `data-tile-layout`; the app root carries `tile-structure` **only when the tile structure changed** (`renderer.ts:5978`); `layout-measured` carries figures, not a turn (`reportMeasuredFigures`). | **CONFIRMED** |
| No turn on the read | `get_rendered_html` returns the markup/census/digest; no layout turn. | **CONFIRMED** |
| A consumer cannot choose when a paint happens | `Emulation.setDeviceMetricsOverride` fires no layout turn; the app has no page-session resize act. | **Consumer evidence; consistent with the code** |

**One correction the filing does not name: the version gate.** The layout paint at `renderer.ts:3877-3880` is
`if (!force && layout === lastDrivenLayout) return` — a delivery whose panes/zones did not move **never reaches**
`driveLayoutRegions`. So a counter placed inside the drive would not move on an interaction that changes only tabs (an open),
which is one of the two interactions the filing tried. A paint receipt can only witness turns that admit the drive. If the
consumer needs an open to be a witness, that is a **behaviour** ask (the page-display decision moving into the tabs paint),
not a receipt, and it should be filed separately.

## 4. FR-28 — recommended ruling

**ACCEPTED (P2), as option (a).** (b) adds an event surface and (c) widens a read for a fact the markup already carries;
(a) is one property on the app root, which the existing read sees, and the app root already carries the structural
instrument (`tile-structure`) written as a prop, never a new node or census row.

Pin the details:

- **Where**: `APP_ROOT_ID` (`app-surface`), the element `tile-structure` already stands on.
- **What**: `data-tile-layout="<n>"`, a decimal monotonic counter for the realm, incremented **once at the entry of the
  admitted layout drive** (`driveLayoutRegions`), before any idempotent write, so an unchanged-value paint still moves it.
  A skipped turn (the caller's gate) moves nothing — and that is the honest reading.
- **What it does not carry**: the per-page decisions. The consumer's row reads the counter moved AND the settled page
  display (their `P30-C2b`), which is exactly the D-81 claim: the drive decided the page once, and the counter proves the
  drive ran. If the decisions themselves must be observable, that is option (b) and a separate ask.
- **What it must not do**: reset on a module re-mint (the counter is the realm's); reset on a window resize; become an
  authored id; or gate on the values being different.
- **The row**: a new `app-layout` row (`AL-20`), triggering a **layout delivery** (a pane/zone write or a real resize) and
  reading `data-tile-layout` before and after; it asserts the counter moved exactly once per drive, the page decision is
  the per-page one, and a second delivery with no view change (the gate) leaves it standing.

## 5. Classification and vehicle

- **FR-27 §1 and §2** are **defects against `D-596` and `D-599`**, not new features; §1 adds one optional manifest member
  (`capture`) and a digest input, §2 routes an existing inverse through two more exit arms. No new dependency.
- **FR-28** is test observability: one property write and one e2e row, no behaviour change.
- **Vehicle**: the next patch after `0.4.1` publishes (`0.4.2`), with the additive member noted as semver-minor in the
  release record. They do not move `0.4.1`, which is prepared and awaiting the operator's OTP.

## 6. Answers the operator owes

1. **Member name**: `capture` (recommended) or the filing's `auth` on the declaration, with the override's `auth` kept as the
   vault arm? This is the one grammar choice; everything else follows.
2. **Quit coverage**: stdin `end`/`error` + the fatal `app.exit(1)` only (recommended minimum), or also best-effort
   `SIGTERM`/`SIGINT` handlers?
3. **FR-28's witness**: is a **layout delivery** (a view write or a real resize) an acceptable trigger for the consumer's
   row, with the version gate stated? Or does the consumer need a tab open to be a witness, which is a separate behaviour
   ask (the page-display decision in the tabs paint) and would be reviewed on its own?

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"strata/decisions.md","d":"D-604","why":"D-604: the review row"},
{"path":"strata/records/fr-27-28-review.md","d":"D-604","why":"D-604: this review"}
]}
```
