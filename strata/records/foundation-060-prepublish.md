# `provident-electron@0.6.0` — MCP streamed notification hints (published)

**Status:** PUBLISHED (`2026-12-24T01:17:19Z`; tag `v0.6.0` → `e13be2f0`) · **Date:** 2026-12-24 · **Source:** the Suite-Design
`fr-provident-mcp-streamed-notifications.md` and the operator's **A** ruling on the HTTP shape (`D-623`, `D-624`); the
registry reading is `strata/records/foundation-060-publication.md`.

## What 0.6.0 carries

- **The bounded hub** (`src/main/mcp-notifications.ts`): one connection per stdio server or authenticated `/mcp/stream`,
  `module:<module>.<event>` subscriptions, `notifications/provident/event` hints, 8 subscriptions / 256 pending hints / 512 KiB
  queued / 64 KiB payload, coalescing, slow-consumer close (`channel-busy`/`channel-closed`), non-portable refusal, and no
  host-added secret or capability material.
- **`GET /mcp/stream`**: the same `httpAuthority` gate as POST, eight live streams, an opaque `streamId` in `event: ready`,
  one `event: message` per hint, 15 s keepalive, cleanup on close. The `POST /mcp` path is unchanged and stateless.
- **`provident.stream`** (new `ALL_TOOLS` member, group `read`; default subset 10 → 11): `status`/`subscribe`/`unsubscribe`,
  HTTP stream binding to the same principal/roles, stdio on the long-lived server, and `stream-unavailable`/`use:"poll"`
  wherever push is not possible.
- **The module-event tap** (`module-channel`): non-quiet `ctx.events.emit` and the supervisor events reach the hub after the
  broker dispatch; the active module and its `events` gate are checked against the MCP caller.
- **`docs/guides/mcp-streams.md`**: the consumer contract. The layer design scopes remain their layers'.

- **The adjacent-FR batch** (`D-626`..`D-629`): capability-ring rotation is reachable from the panel (**Rotate capability
  key**); `service-status` carries the operator's bounded service row to the declaring module; the trusted invocation context
  gains `groups`, `sessionExpiresAt`, `mutatingToolNames`, `localOrigin` and `boundary`; and the renderer forwards a frozen DOM
  event view as the handler's last argument while a non-applied `layer-apply` emits `render-refused`. **FR-25's
  target-resolution half is left open** (the first apply-time check refused the app's own initial landing/error pages and was
  reverted); the consumer's `D-95` row remains its own to re-run.

**No wire/API break.** The new tool and stream endpoint are additive; `0.5.1` clients, the stateless POST path and the
existing tools/resources are unchanged.

## The artifact

Measured by `node scripts/release-foundation.mjs` on the finished tree, after the gates:

- tarball `provident-electron-0.6.0.tgz` — **27 files, 1,795,588 bytes packed / 8,020,962 unpacked**; **26/26** required
  artifacts; **FOUNDATION RELEASE CHECK: GREEN**; published types **5 declaration files / 37 names**.
- One new package file over `0.5.1`: `docs/guides/mcp-streams.md`. The sample, source, tests, scripts, corpus, design scopes
  and archive remain absent.

## The gates

Measured on the finished tree at `0.6.0`:

- `npm test` — **3,659 passed / 2 skipped of 3,661** (266 files), **no red** (run with `--testTimeout=30000` on a host under
  unrelated heavy load; assertions unchanged).
- `typecheck` and `typecheck:tests` clean; `build` clean (**37 published names**, 5 declaration files); the demo bundle
  rebuilt (`D-118`); `battery` **185 checks / 0 failures**.
- The release check stands **LAST**: `build:foundation` leaves `dist/modules` without the sample, so a later suite run must
  rebuild first.

## Publish

`npm publish --access public` requires the operator's OTP. After it, the registry reading is recorded in
`strata/records/foundation-060-publication.md`, `README.md`/`strata/records/foundation-release.md` move to `0.6.0` as
current, and `v0.6.0` tags the published commit. **Nothing is published yet; `0.5.1` remains the registry's latest.**

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"strata/records/foundation-060-prepublish.md","d":"D-625","why":"D-625: this release record"}
]}
```
