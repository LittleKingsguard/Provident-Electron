# Stage G — exposure, the admin registry, the public host, and the listener exception written in code

**Status:** LANDED IN PART (contracts and registry; the server-side filter and the admin transport are open; `0.7.0` open) ·
**Date:** 2026-12-24 · **Source:** `D-632`–`D-640` and the operator's *"Full 0.7.0 in one unit"*.

## What landed

**`src/main/modules/exposure.ts`** — the canonical `ToolExposureMetadata` and the three readings a surface needs: the
defaults (`mcpExposed: true`, `guiOnly: false`, `adminOnly: false`), the filter a `tools/list` answer is made of, and the
direct-call resolver that answers **`tool-unknown` for a hidden name exactly as for an absent one** — no error message may
confirm a tool the list hides. “Exposed AND UI-only” is `tool-exposure-conflict`, never silently narrowed, and a registry keeps
one record per name.

**`src/main/modules/admin-registry.ts`** — `AdminRoutePanelPort` over an in-memory registry: registration with
`admin-route-collision` keyed by path **and** method, per-module and total bounds, the operator surface only
(`admin-origin-required`), withdrawal by the declaring module (`admin-forbidden`), `resolveRoute`, and `renderPanel`
answering **`panel-unreachable`** — because this host mounts no admin transport, which is the parity matrix's one OPEN row.
The refusal is written rather than papered over with an invented panel DOM.

**`src/main/modules/public-host.ts`** — the canonical public host *without the listener*: `PUBLIC_HOST_DEFAULTS`
(`http://public.localhost:3779`, bind `127.0.0.1`), the CLI > env > config > defaults precedence **member by member**, the
separation check, a loopback-only bind (`host-origin-refused` above loopback), and `validateTlsConfig`, which admits **only**
`mode: 'disabled'` — `native` and `trusted-proxy` answer `tls-required` because nothing binds, and an inline certificate or
private key is `secret-ref-invalid`. The listener exception, written in code rather than left as prose.

## What G does not do, and why

- **The server-side filtering of the 32 published tools.** That is a change to the one surface every consumer sees, and it
  deserves its own unit with the operator's read of the tool census. The filter function is landed and rowed; wiring it into
  `registerTools` is the remaining half.
- **The admin transport.** The matrix's open row: IPC/settings dispatch versus an operator-origin route. The registry is
  written so either can mount it, and `renderPanel` says which is missing.

## Rows

`tests/integration/module-system/exposure-admin-host.test.ts`, new and gating:

- **GX-1** the defaults and the contradiction;
- **GX-2** the filter and the two `tool-unknown` arms (hidden and absent are indistinguishable);
- **GX-3** one record per name, and withdrawal;
- **GX-4** a route registered, resolved and withdrawn by its module, with the collision, the app-surface refusal and the
  foreign withdrawal;
- **GX-5** a panel naming a standing route, the resolution carrying it, `panel-unreachable`, and a withdrawn route taking its
  panel;
- **GX-6** the precedence member by member, the loopback bind refusal and the port bound;
- **GX-7** the separation and the TLS exception.

## Gates

- `npm run typecheck` — clean; `npm run typecheck:tests` — clean.
- The new file's rows: **7 of 7 green**.
- `npm run build` — OK.
- The whole-suite reading is taken at the next landing and stated there.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"src/main/modules/exposure.ts","d":"D-641","why":"D-641: the defaults, the filter, the non-enumeration and the registry"},
{"path":"src/main/modules/admin-registry.ts","d":"D-641","why":"D-641: the route/panel registry and the panel-unreachable refusal"},
{"path":"src/main/modules/public-host.ts","d":"D-641","why":"D-641: the names, the precedence, the separation and the TLS refusal"},
{"path":"tests/integration/module-system/exposure-admin-host.test.ts","d":"D-641","why":"D-641: GX-1…GX-7"},
{"path":"docs/guides/astral-parity.md","d":"D-641","why":"D-641: §3.8 and the stage table’s G row"},
{"path":"strata/decisions.md","d":"D-641","why":"D-641: this landing’s ruling"},
{"path":"strata/records/078-stage-g-exposure-admin-host.md","d":"D-641","why":"D-641: this record"},
{"path":"strata/.strata/units/astral-parity.json","d":"D-641","why":"D-641: the unit’s artifacts gain stage G"}
]}
```
