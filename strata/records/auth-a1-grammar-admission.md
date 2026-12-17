# A1 — the auth grammar and admission (the `0.2.0` plan's first phase)

**Status:** LANDED in the tree (A1; no version bump, no release) · **Date:** 2026-12-17 · **Source:** the operator's
*"Proceed on A1"* · **Plan:** `strata/records/auth-channel-plan.md` (`D-567`), the boundary at `D-569`, the lazy check at
`D-571`, the rulings at `D-568`.

## What A1 is, and what it is not

A1 is the **grammar and the admission** only: the declarations, the pure readers, the effective view, the manifest
judge and its refusal names. It is **not** a session, a provider flow, a vault or a UI — those are A2–A4. No manifest is
re-gated at runtime yet, and no `0.2.0` version bump is taken.

## The grammar (the published unit)

- **`src/shared/auth.ts`** (pure; no store, no main, no `node:`): `ModuleRoleDeclaration`, `AuthProviderDeclaration`,
  `ModuleAuthDeclaration`, `RoleGate`/`RoleId`, `AuthProviderMode`, `LocalProviderKind`, `AuthSurfaceKind` and the closed
  surface list. `BUILTIN_ROLES` is `guest`/`user`/`admin`; **`guest` is the public marker every session carries**
  (`D-568`). A module role is `module:<module>.<role>` (`D-567`).
- **`AuthProviderDeclaration`** names an `oidc`, `oauth2` or `local` provider. It may state `issuer`, `clientId`,
  `scopes`, `userinfoEndpoint`, `subjectClaim`, `redirectPort` and `localKind`; it may **not** carry a client secret
  (the operator's admin surface owns that). `oidc`/`oauth2` require an `https:` issuer; `http:` is admitted only on the
  loopback (the A3 fake-provider arm). `oauth2` requires a UserInfo endpoint; `local` carries the OS/password arm.
- **`ModuleAuthDeclaration`** carries `roles`, `providers`, `default`, `setup` (`optional`/`required`) and `gates` — a
  per-surface map keyed by the declaration's own id (`tools` by bare name, `addresses`/`listeners` by the `/`-joined
  address key, `events` by bare event name). The default gate is public; a specific gate wins.

## The admission (`src/main/auth/admission.ts`)

- **Roles:** a declaration cannot use `guest`/`user`/`admin`, a `module:` spelling or a dot; it must match
  `[A-Za-z][A-Za-z0-9_-]*`; a duplicate is named. A gate may name a built-in, an **own declared** role, or a role
  declared by a module in the **`requires` closure**. A foreign role outside the closure is `auth-role-unrequired`; a
  standing owner that does not declare it is `auth-role-unknown`; an owner not yet installed is **provisional** — the
  same inert-until-both-stand rule as a foreign constraint handle (`D-366`).
- **Gates:** a surface must be one of the closed list; a key must name a declaration (tools, panes, settings, keys,
  templates, placeholders, tiles, families, addresses, listeners, storage, services, dialogues, styles, groups) or a
  bare event name (`events`); a missing key/surface is `auth-gate-unknown`; an empty/non-list gate is
  `auth-gate-malformed`.
- **Providers:** id `[a-z][a-z0-9-]*`, unique; mode-shaped members; a `clientSecret`/`secret` member is refused by name;
  a non-loopback `http:` URL is refused; a bad `redirectPort`/`localKind`/`subjectClaim` is named.
- **Setup:** only `optional`/`required`; anything else is `auth-setup-malformed`.
- **Wiring:** `src/main/modules/index.ts` builds the held+delivery manifest map and calls `admitAuth` in the same
  admission list as the other seats; `RefusalName` gains the eleven `auth-*` names; `ModuleCapabilities` gains `auth?`;
  `module-manifest.ts` publishes the auth declarations and the pin test's list/sources grow with them.

## The effective view (`effectiveCapabilities`)

Given a session's role iterable, it returns the same manifest with every gated entry removed — tools, public aliases,
panes, zones, groups, settings, keys, templates, placeholders, tiles (recursively by tile id), families, addresses,
listeners, storage, services, dialogues and styles. A specific gate wins over the module default; an absent/empty gate
is public; the input is never mutated. A gated pane tile is removed; a container whose children all disappear remains
(the layout slot is the host's). This is the function A2 will hand the channel; **A1 does not wire a session into it**.

## Tests

- `tests/unit/auth/grammar.test.ts` — `AR-1` (public `guest`, user/admin), `AR-2` (module role spelling and holder),
  `AR-3` (default vs specific gate over every surface; no mutation), `AR-4` (tile subtree), `AR-5` (address key).
- `tests/integration/auth/admission.test.ts` — `AG-1` (well-formed block), `AG-2` (reserved/duplicate/bad role),
  `AG-3` (own/dependency/provisional role closure), `AG-4` (gate keys and empty gate), `AG-5` (provider shapes and the
  loopback arm), `AG-6` (setup), `AG-7` (the executor calls the judge: reserved rejects, valid installs).
- `tests/unit/module-manifest.test.ts` — the published census now includes the nine auth names; `auth.ts` joins the
  dependency-free source closure.
- `tests/gesture-session.test.ts` / `tests/overlay.test.ts` — the two standing census rows name the new sibling
  `src/main/auth/` and the two files that legitimately spell `dialogues`; no assertion's subject moved.

## Gates

`npm test` **3,549 passed / 2 skipped of 3,551**; `typecheck`, `typecheck:tests` and `build` clean (published types: 5
declaration files, 33 names); `battery` **185/0**. An earlier full run's only red was the known 5 s `theme-control` row
under host load; that file passes alone **61/61** and the final idle-host run is the reading above. The suite's other
earlier reds were the demo bundle's staleness, the two sibling-census rows above, and the worktree boundary before this
record declared the pass.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"src/shared/auth.ts","d":"D-572","why":"D-572: the auth grammar and the pure effective view"},
{"path":"src/main/auth/admission.ts","d":"D-572","why":"D-572: the manifest judge for roles, gates and providers"},
{"path":"src/main/modules/index.ts","d":"D-572","why":"D-572: the admission list calls admitAuth with the manifest set"},
{"path":"src/shared/types.ts","d":"D-572","why":"D-572: ModuleCapabilities.auth"},
{"path":"src/shared/module-contract.ts","d":"D-572","why":"D-572: the eleven auth refusal names"},
{"path":"src/shared/module-manifest.ts","d":"D-572","why":"D-572: the published auth declarations"},
{"path":"tests/unit/auth/grammar.test.ts","d":"D-572","why":"D-572: AR-1..AR-5"},
{"path":"tests/integration/auth/admission.test.ts","d":"D-572","why":"D-572: AG-1..AG-7"},
{"path":"tests/unit/module-manifest.test.ts","d":"D-572","why":"D-572: the published census and source closure"},
{"path":"tests/gesture-session.test.ts","d":"D-572","why":"D-572: the new sibling path is named"},
{"path":"tests/overlay.test.ts","d":"D-572","why":"D-572: the two files that spell dialogues are named"},
{"path":"demo/pane-drag-demo/demo.mjs","d":"D-572","why":"D-572: rebuilt because shared types changed (D-118)"},
{"path":"strata/modules.json","d":"D-572","why":"D-572: the auth row (endpoints 9)"},
{"path":"strata/records/auth-a1-grammar-admission.md","d":"D-572","why":"D-572: this record"},
{"path":"strata/decisions.md","d":"D-572","why":"D-572: the A1 decision row"}
]}
```
