# The last AC-07 unit — the re-authentication instant, the IPC arm, and the panel's chrome

**Status:** LANDED (implementation; AC-07 whole; `0.7.0` prepared and NOT published) · **Date:** 2026-12-24 · **Source:** the
operator's *"Land the last AC-07 unit, then publish"*.

## What landed

**The re-authentication instant** (`src/main/auth/service.ts`): `reauthAt()` is set at the ONE place a session is established or
replaced (`setSession`, which every arm — local, OS, provider, OIDC restore — goes through) and cleared at sign-out. It is the
honest input the admin dispatch's freshness gate was missing, and it is **main's**, never a renderer's claim (`RA-1`).

**The IPC arm** (`src/main/main.ts`, `src/main/preload.ts`, `src/shared/types.ts`): `window.provident.admin` carries two
members — `list()` and `dispatch({path, method})`. The channels are `provident:admin:list` and `provident:admin:dispatch`; the
handler reads the session's identity, the roles and the re-authentication instant from the auth service, so the renderer
supplies a path and a method and nothing else. Every attempt is one row on the **one** audit trail: `AuthAuditRow.act` gained
`admin.register`, `admin.unregister` and `admin.dispatch`, and the registry's audit sink is mapped onto it.

**The panel's chrome** (`src/main/modules/admin-registry.ts`): `renderPanel` now answers `{panel, content}` where the content is
a `<section>` with the title and description as ESCAPED TEXT and no module HTML, and an unauthenticated render refuses
`admin-auth-required`. A module's authored panel *body* is the renderer unit's; the frame the registry can honestly draw is this.

## Rows

- **RA-1** (new, `tests/integration/auth/reauth.test.ts`): the instant is set when a session opens and cleared when it closes.
- **GX-5** re-grained: the panel's chrome is written by a closed writer, the title is text, and an empty principal refuses.
- **GX-8** unchanged: the dispatch's three gates and its five audit rows.
- The three bridge-census rows (`ISO-4` in both isolation files and `ISO-4` in the settings-carrier scenarios) gain the
  `admin` member BY NAME and move the count `15 → 16` with a dated note — the set equality keeps its teeth, so a member these
  lists do not carry still fails.

## Gates

- `npm run typecheck` — clean; `npm run typecheck:tests` — clean.
- The affected rows: `RA-1`, `GX-5`, `GX-8` and the three census rows all green; the census trio reads **21 of 21**.
- `npm run build` — OK.
- The whole-suite reading at the previous commit was **3,727 passed / 2 skipped of 3,731**, the two reds being the host's known
  load-sensitive pair (`M-7`, `CS-15`), both green alone; this commit's reading is taken at the release prep.

## What remains: the release
`package.json` is still `0.6.0`. The next act is the prepublish commit (`0.7.0`), the four legs, and then **publication on the
operator's OTP** — which is theirs alone.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"src/main/auth/service.ts","d":"D-644","why":"D-644: the re-authentication instant, set at session establishment and cleared at sign-out"},
{"path":"src/main/auth/agents.ts","d":"D-644","why":"D-644: the audit union gains the three admin acts"},
{"path":"src/main/main.ts","d":"D-644","why":"D-644: the admin registry composed, the two IPC handlers with main-side authority"},
{"path":"src/main/preload.ts","d":"D-644","why":"D-644: the `admin` bridge member"},
{"path":"src/shared/types.ts","d":"D-644","why":"D-644: the two channel constants"},
{"path":"src/main/modules/admin-registry.ts","d":"D-644","why":"D-644: the panel's closed chrome writer"},
{"path":"tests/integration/auth/reauth.test.ts","d":"D-644","why":"D-644: RA-1"},
{"path":"tests/integration/module-system/exposure-admin-host.test.ts","d":"D-644","why":"D-644: GX-5 re-grained"},
{"path":"tests/integration/security-store-storeroom/isolation.test.ts","d":"D-644","why":"D-644: ISO-4's member set and count"},
{"path":"tests/e2e/security-store-storeroom/isolation.test.ts","d":"D-644","why":"D-644: the same set at the e2e reading"},
{"path":"tests/e2e/settings-carrier-retirement/scenarios.test.ts","d":"D-644","why":"D-644: the declared bridge set and its count"},
{"path":"docs/guides/astral-parity.md","d":"D-644","why":"D-644: §3.8 and the stage table’s G row"},
{"path":"strata/decisions.md","d":"D-644","why":"D-644: this landing’s ruling"},
{"path":"strata/records/080-ac07-ipc-dispatch.md","d":"D-644","why":"D-644: this record"},
{"path":"strata/.strata/units/astral-parity.json","d":"D-644","why":"D-644: the unit’s artifacts"}
]}
```
