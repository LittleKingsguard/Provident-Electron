# `0.3.0` — the operator boundary: the guest tier and the guides in the tarball

**Status:** PREPARED (tree at `0.3.0`; publish awaits the operator's OTP) · **Date:** 2026-12-18 · **Source:** the operator's
*"Proceed on 0.3.0"*, from `D-588`'s review.

## D-86 — the guest tier

`0.2.x` made `guest` a **profile** state: a profile that configured the shared token refused every credential-less request,
so an app could not serve an unauthenticated local reader beside a bearer agent. `0.3.0` adds the record's third gate state:

- **`allowGuest: boolean`** in the security record — imported once from `provident-security.json`, carried by the operator
  settings row, written by `security.set`, read by the security client, exposed on the gate snapshot.
- **`authorized(headers, token, allowGuest)`**: a credential-LESS request on a token-configured, `allowGuest:true` profile is
  admitted; a **presented but unknown** credential is still refused (the `P10` arm is not undone); the shared token is still
  the operator.
- **The connection roles** are decided once in `handleHttp`: an admitted request that presented the shared token is the
  operator; an absence is `guest` (the three read tools, no dispatch/data/resources). An agent token keeps its roles/scope.
- **The seed path works**: `IMP-10` seeds `provident-security.json` with `allowGuest:true` and reads it back; a cold profile
  answers `false`; the file is never written (import-once unchanged).

Tests: `SG-1` (the pure gate's three answers), the D-86 live HTTP row (no credential → guest tools, typo → 401), `IMP-10`
(the import).

## D-65 — the operator guides ship

`package.json.files` now carries **`docs/guides`**; the release check requires `modules.md`, `auth.md` and `forking.md`, and
its forbidden set narrows from `docs/` to **`docs/L1/`–`docs/L3/`** (the design scopes stay source-only). The tarball grows
from 21 to **24 files**; the README now says the guides are in `node_modules/provident-electron/docs/guides/` and the design
scopes are at the release tag. The `check-published-types` closure is unchanged.

## Deferred, and why

`D-588`'s 0.3.0 list also named **D-81** (the landing settle) and the **FR-23 §1 after-turn**. Neither is in this release,
deliberately:

- **D-81** changes tab/stage timing after the modules load. The review's own rule — a workaround may only be removed by a row
  proving it safe — applies to the foundation too, and no row here yet measures **which turn owns the settle** (the boot
  record read, the creation repair, or the tab re-show). A guessed re-order is a new race.
- **FR-23 §1** needs the same measurement: the descriptor covers the composition re-mint, and the missing signal is the
  **surface toggle's after-turn**. The unit must name that turn before emitting from it; the acceptance is the consumer's
  W1/W2 with the 150 ms timer deleted.

Both stay open as their own follow-up unit, with the review's plan (`D-588`) unchanged.

## Gates and artifact

Measured on the finished tree: see `foundation-030-prepublish.md`.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"src/main/security.ts","d":"D-591","why":"D-591: `allowGuest` in the config, `authorized` and the gate (D-86)"},
{"path":"src/main/mcp-server.ts","d":"D-591","why":"D-591: the connection roles for the guest tier and the snapshot"},
{"path":"src/main/main.ts","d":"D-591","why":"D-591: the boot gate's `allowGuest` and the IPC patch member"},
{"path":"src/main/operator-settings/index.ts","d":"D-591","why":"D-591: the record's import/read/write of `allowGuest`"},
{"path":"src/main/settings-surface/index.ts","d":"D-591","why":"D-591: the settings read/write and the gate patch"},
{"path":"src/main/preload.ts","d":"D-591","why":"D-591: the bridge `set` patch carries `allowGuest` (lockstep)"},
{"path":"src/shared/types.ts","d":"D-591","why":"D-591: `SecuritySettings.allowGuest`"},
{"path":"src/renderer/security-client.ts","d":"D-591","why":"D-591: the client reads the tier"},
{"path":"src/renderer/secure-panels.ts","d":"D-591","why":"D-591: the pane's shape carries the tier"},
{"path":"docs/guides/auth.md","d":"D-591","why":"D-591: the guest-tier paragraph (D-86)"},
{"path":"scripts/release-foundation.mjs","d":"D-591","why":"D-591: the guides are required and the design scopes stay forbidden (D-65)"},
{"path":"package.json","d":"D-580","why":"D-580: the version moves 0.2.2 -> 0.3.0 and `files` carries `docs/guides`"},
{"path":"demo/pane-drag-demo/demo.mjs","d":"D-118","why":"D-118: rebuilt because the version is a demo input"},
{"path":"README.md","d":"D-591","why":"D-591: 0.2.2 current, 0.3.0 prepared, and the guides' new home"},
{"path":"tests/unit/security-guest-tier.test.ts","d":"D-591","why":"D-591: SG-1"},
{"path":"tests/integration/mcp-surface/http-credential.test.ts","d":"D-591","why":"D-591: the D-86 live row"},
{"path":"tests/integration/settings-carrier-retirement/import.test.ts","d":"D-591","why":"D-591: IMP-10's guest-tier import"},
{"path":"tests/blind-security-gate.test.ts","d":"D-591","why":"D-591: the default/unchanged shape carries the new member"},
{"path":"tests/mcp-server-gate.test.ts","d":"D-591","why":"D-591: the gate snapshot carries the new member"},
{"path":"tests/secure-exclusion.test.ts","d":"D-591","why":"D-591: the state row's config shape"},
{"path":"tests/integration/central-data/value-arms.test.ts","d":"D-591","why":"D-591: the cold record's shape"},
{"path":"tests/integration/secure-panels/persistence.test.ts","d":"D-591","why":"D-591: the read answer's member set"},
{"path":"strata/decisions.md","d":"D-591","why":"D-591: this batch's ruling"},
{"path":"strata/records/operator-boundary-030-patch.md","d":"D-591","why":"D-591: this record"}
]}
```
