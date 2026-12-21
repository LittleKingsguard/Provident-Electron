# `provident-electron@0.4.0` is published — the service lifecycle

**Status:** **PUBLISHED AND PUSHED** · **Date:** 2026-12-21 (UTC) · **Source:** the operator's *"Awaiting publish validation,
check and proceed to update"*.

## The registry reading

| Reading | Value |
|---|---|
| `dist-tags.latest` | **`0.4.0`** |
| publish time | `2026-12-21T03:02:04.895Z` |
| tarball | `provident-electron-0.4.0.tgz` → **HTTP 200** (fetched with `npm pack`) |
| files / size | **25** / **1,739,404 packed / 7,803,470 unpacked** |
| shasum | `9ee5e39bf8261e31390589239e331022c00b0e81` |
| `gitHead` | `9d175c2fe645fd018517be2afd25ba6e8c9b966a` (`CH-331`) |

The publish's log records `PUT 202` and the "may take a few minutes" notice; the registry answered absent at `03:00Z` and
present at `03:02:04Z`. The local pack, the publish log and the registry agree on the shasum.

## The tarball's contents

`package.json` states `0.4.0`; **25 files** (the 24 of `0.3.0` plus `docs/guides/services.md`). The extracted main bundle
carries the supervisor and the `service-ready` event; the preload carries the `services` status member. The sample and the
source/test/design-scope trees are absent.

## The tag

**`v0.4.0`** is annotated at the published commit **`9d175c2f`**; this record's commit follows it. `0.3.0` and every earlier
release stay installable.

## What it carries

- **The lifecycle grammar** (`ModuleServiceLifecycle`, `ModuleServiceReady`, `ServiceCwd`) and its admission by field.
- **The supervisor**: enable/approval from `provident-services.json` (effective-config digest; `approval-required` on a
  mismatch), local spawn with allocated `${PORT}`, checks, `http`/`stdout` readiness with host-injected auth and redaction,
  restart/backoff, stop on withdraw/quit, and the remote redirect.
- **The module surface**: `ctx.service(name).state()` and `service-ready`/`service-exited`/`service-stopped`/`service-refused`;
  the spawn queued after the activation entry.
- **The operator read**: the `services.status` bridge/IPC.
- **The guide**: `docs/guides/services.md`.

The full implementation and tests are `strata/records/service-lifecycle-040-patch.md` (`D-599`).

## Owed

- The settings **UI/diff and an in-app approval write**; 0.4.0's approval is the policy file plus the logged/status digest,
  read at boot.
- The consumer's `astrographer-gnosis` lifecycle declaration and the dev-bridge retirement.
- A live quit-stop row (the abort path is tested; the `will-quit` hook is wired).

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"README.md","d":"D-600","why":"D-600: 0.4.0 is the current release, with the lifecycle named"},
{"path":"strata/records/foundation-release.md","d":"D-600","why":"D-600: the superseded pointer names 0.4.0"},
{"path":"strata/records/foundation-040-publication.md","d":"D-600","why":"D-600: this record"},
{"path":"strata/decisions.md","d":"D-600","why":"D-600: the publication row"}
]}
```
