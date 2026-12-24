# Stage D — guests, public viewers, their claims, and the cookies a host that served HTTP would send

**Status:** LANDED (implementation; Stage D complete; `0.7.0` open) · **Date:** 2026-12-24 · **Source:** `D-632`–`D-637`
and the operator's *"Full 0.7.0 in one unit"*.

## What landed

**`src/main/auth/public-viewers.ts`** — the public identity, **in memory only**. A restart logs every public viewer out; there
is no ProfileLayout entry and no durable root for it, which is the canonical decision and not an omission.

- **Guest sessions**: a token, its hash (`sha256(id NUL token)`), the host and a lifetime from `guest.*` (one hour absolute,
  fifteen minutes idle). A revoked guest answers `guest-session-revoked` and an expired or idle one `guest-session-expired`
  — the same correction `D-636` made for credentials: the session is found and refused by name, never silently turned into
  “invalid”.
- **Viewer sessions**: a validated OIDC principal mapped into `AuthenticatedPublicViewerRef`, `principalRef` =
  `oidc:<issuer>#<sub>`, roles and scopes the **public** host's; rotation mints a new session and revokes the old with
  `rotatedFromTokenHash`; `sweep` drops the dead in the canonical bounded pages.
- **`validateOidcClaims`**: issuer, audience, optional `azp`, `exp`/`nbf` with the canonical skew, `nonce`/`state` compared by
  hash, roles and scopes as bounded string lists, and the whole set bounded by `viewer.claimMaxBytes`. **A privileged role
  (`admin`, `operator`, `owner`, `superuser`) refuses the entire claim set** rather than being filtered, because a public
  viewer's authority is closed (`D-633`).
- **`cookieFor(kind, token, ttlMs)`**: the canonical descriptor from `ASTRAL_PUBLIC_COOKIES` and a `Max-Age` **floored** from
  the bound. This host sends no HTTP response (`D-632`), so the value exists for a host that does; it is not dead code, it is
  the contract's other half.

## How it joins the gate

A viewer's `PublicViewerContext` is exactly what `ContentStore.provider` takes: the same gate that hides an `authenticated`
unit from a guest shows it to a viewer, and both receive the **same** `content-store-unknown` for a unit neither may see. The
row `DJ-3` drives that end to end — claims → ref → session → context → an `authenticated` unit visible to the viewer and not
to the guest.

## Rows

`tests/integration/auth/public-viewers.test.ts`, new and gating:

- **DJ-1** a guest round-trips, revokes by name, and an unknown token is `guest-session-invalid`;
- **DJ-2** the absolute and idle bounds both answer `guest-session-expired`;
- **DJ-3** claims → ref → session → context reaches the provider's gate (and the guest does not);
- **DJ-4** the claim validator's refusals: issuer, audience, expiry, a privileged role, an oversize set, and the nonce/state
  hash;
- **DJ-5** rotation as the old session's inverse, with `rotatedFromTokenHash` and the old token answered revoked;
- **DJ-6** the two cookies, their attributes, and a floored `Max-Age`;
- **DJ-7** the sweep removes the dead and keeps the living.

## Gates

- `npm run typecheck` — clean; `npm run typecheck:tests` — clean.
- The new file's rows: **7 of 7 green**.
- `npm run build` — OK.
- The whole-suite reading is taken at the next landing and stated there; the previous one (C) was 3,692/2 of 3,696 with the
  host's load-sensitive pair named.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"src/main/auth/public-viewers.ts","d":"D-638","why":"D-638: the two session stores, the claim validator and the cookie derivation"},
{"path":"tests/integration/auth/public-viewers.test.ts","d":"D-638","why":"D-638: DJ-1…DJ-7"},
{"path":"docs/guides/astral-parity.md","d":"D-638","why":"D-638: §3.5 and the stage table’s D row"},
{"path":"strata/decisions.md","d":"D-638","why":"D-638: this landing’s ruling"},
{"path":"strata/records/075-stage-d-public-viewers.md","d":"D-638","why":"D-638: this record"},
{"path":"strata/.strata/units/astral-parity.json","d":"D-638","why":"D-638: the unit’s artifacts gain stage D"}
]}
```
