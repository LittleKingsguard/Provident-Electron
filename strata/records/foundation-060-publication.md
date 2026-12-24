# `provident-electron@0.6.0` is published — streamed notification hints and the adjacent-FR batch

**Status:** **PUBLISHED AND PUSHED** · **Date:** 2026-12-24 (UTC) · **Source:** the operator's *"provident-electron@0.6.0 is
now visible on the npm registry (HTTP 200)"* with the instruction to read the registry, write this record, update the
pointers and tag `v0.6.0`.

## The registry reading

| Reading | Value |
|---|---|
| `dist-tags.latest` | **`0.6.0`** |
| publish time | `2026-12-24T01:17:19.173Z` |
| tarball | `provident-electron-0.6.0.tgz` → **HTTP 200** (fetched with `npm pack`) |
| files / size | **27** / **1,795,588 packed / 8,020,962 unpacked** |
| shasum | `d51184bfe867e7e7f767170d9116e47bfbf655af` |
| integrity | `sha512-MGo9poWQRnBs3mAcm/YFiwWY06JVQgIQZD96u2GKDv8gJADw5gGRThCe/4cAo0ZyrPAvZFOFLeKwIxqZ6kBmfQ==` |
| `gitHead` | `e13be2f0fce822088c7535ad663d832fcb2a9aad` (`CH-361`) |

The registry and the prepared release check agree **byte for byte**: 27 files / 1,795,588 packed / 8,020,962 unpacked, the
reading `strata/records/foundation-060-prepublish.md` recorded on the finished tree. The `gitHead` is `CH-361`, the commit
that carries the measured package.

## The tarball's contents

`package.json` states `0.6.0`. **27 files** — one more than `0.5.1`: `docs/guides/mcp-streams.md`. The main/renderer bundles
carry the stream hub, the `/mcp/stream` arm, `provident.stream`, the rotation/status/context/render batch; the published types
remain **5 declaration files / 37 names**. The sample, source, tests, scripts, corpus, design scopes and archive remain absent;
the five operator guides are packed.

## The tag

**`v0.6.0`** is annotated at the published commit **`e13be2f0`** and pushed. Every earlier release stays installable.

## What it carries

- **FR-PROVIDENT-MCP-01's streamed notification hints**: the bounded `NotificationHub`, authenticated `GET /mcp/stream` SSE
  beside the unchanged stateless POST path, `provident.stream` (`status`/`subscribe`/`unsubscribe`) over
  `module:<module>.<event>` channels, `notifications/provident/event` hints, 8 subscriptions / 256 hints / 512 KiB / 64 KiB
  payload, coalescing, slow-consumer close, and `stream-unavailable`/`use:"poll"` wherever push is not possible.
- **The adjacent-FR batch**: capability-ring rotation from the panel (**Rotate capability key**, `D-626`); `service-status`
  carrying the operator's bounded service row to the declaring module (`D-627`); the trusted invocation-context fields
  (`groups`, `sessionExpiresAt`, `mutatingToolNames`, `localOrigin`, `boundary`, `D-628`); and the frozen authored DOM event
  view as the handler's last argument with a `render-refused` event on a non-applied `layer-apply` (`D-629`).
- **FR-25's target-resolution half remains open**: the first apply-time target check refused the app's own initial
  landing/error pages and was reverted; the consumer's `D-95` row stays its own to re-run.

## Owed

- The consumer's `^0.6.0` pin at adoption; the Augur/console streamed-notification adoption is optional (polling remains
  mandatory); Emerald's FR-FOUNDATION-02/03 and the FR-25 re-measure remain their own or later units.
- `SIGTERM`/`SIGINT` handlers remain out by `D-605`.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"README.md","d":"D-630","why":"D-630: 0.6.0 is the current release, with its reading"},
{"path":"strata/records/foundation-release.md","d":"D-630","why":"D-630: the superseded pointer names 0.6.0"},
{"path":"strata/records/foundation-060-publication.md","d":"D-630","why":"D-630: this record"},
{"path":"strata/decisions.md","d":"D-630","why":"D-630: the publication row"}
]}
```
