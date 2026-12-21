# `0.4.0` — the service lifecycle: the host starts, waits for, supervises and stops what a module declares

**Status:** PREPARED (tree at `0.4.0`; publish awaits the operator's OTP) · **Date:** 2026-12-20 · **Source:** the operator's
*"Proceed"* after the FR-25 review (`D-594`), the rulings (`D-596`/`D-597`) and decision 5 (`D-598`).

## The grammar

`ModuleServiceDeclaration` gains an optional **`lifecycle`** (`ModuleServiceLifecycle`): `command` (absolute or `~`-rooted),
`args`, `cwd` (`app|userData|module`), `env`, `ready` (`http` or `stdout` + `expect`/`prefix` + `timeoutMs`), `stop`
(`sigterm|sigkill`), `restart` (`max`/`backoffMs`) and `port` (`from:'allocated'`, substituting `${PORT}` in the endpoint and
args). `ModuleServiceReady`/`ServiceCwd` join the published manifest leaf (36 names, `check-published-types`). Admission
refuses a malformed member `service-lifecycle-malformed` by field; a templated endpoint is lawful only with an allocated
port.

## The supervisor

`src/main/modules/service-lifecycle.ts` (main-only; the activation asks the host for the table, exactly as `storageFor`/
`dialogueFor`):

- **Enable + approval** from `provident-services.json` (`src/main/modules/service-config.ts`): a lifecycle with no entry is
  `service-disabled`; `enabled` + a matching **effective-config digest** starts; a mismatch is **`approval-required`** (the
  module active, the service stopped, the expected digest logged). A declaration with no lifecycle and no entry is the 0.3.x
  resolution (ready, no spawn).
- **Local**: checks (`path`/`executable`/`sha256`), allocated port + `${PORT}` substitution, `spawn` without a shell
  (`detached` on POSIX for a group kill), a reserved env base a manifest cannot override, readiness (`http` poll or `stdout`
  line), the ready token captured and **host-injected** as the override's `auth` header, redacted from every log/status.
- **Remote**: `mode:'remote'` starts no process; the override's `endpoint`/`pathPrefix`/`headers`/`auth`/narrowed methods are
  the effective service, resolved per request. A remote has no `service-exited`; `ready`/`unreachable` by the optional probe.
- **Lifecycle**: `service-ready`, `service-exited`, `service-stopped`, `service-refused` on the module's own event bus;
  `ctx.service(name).state()`. The spawn is queued **after** the activation entry returns, so a synchronous subscription is
  installed first. Restart on an unexpected exit with backoff/max, and a bounded fresh-port retry when an allocated-port child
  never answers readiness. Stop on module withdraw and on the app's **new `will-quit` hook**; `SIGTERM` with a 5 s grace,
  then `SIGKILL`.
- **Status**: `window.provident.services.status()` (a read-only preload member) and the `IPC_SERVICE_STATUS` route carry
  `{state, mode, endpoint?, pid?, exitCode?, reason?, probe?, digest, approval, logs}` — no token, no secret.

## The operator's config (`provident-services.json`, 0600, read once at boot)

`{services: {<module>: {<service>: {enabled, approved, override:{mode,endpoint,pathPrefix,headers,auth:{header,scheme,secretRef},
methods,command,args,cwd,env,ready,stop,restart,port,checks}, checks: [...]}}}}`. The digest is over the effective config;
an override that pins a field shields it from a module update. The auth secret is a **vault key**, never in the file or the
digest. `docs/guides/services.md` is the operator's page; `modules.md` §5 points at it.

## Tests

`SL-1` legacy ready/no spawn; `SL-2` disabled; `SL-3` approval-required + the digest in the refusal; `SL-4` local spawn,
token capture, service-ready, redaction; `SL-5` a failed check refuses by name; `SL-6` remote redirect (no spawn, endpoint/
prefix/headers/auth/methods); `SL-7` abort stops the child; `SL-8` admission by field; `SL-9` activation queues the start
after the entry, the module hears `service-ready`, withdraw kills; `SL-10` malformed/valid policy file; `SL-11` the digest is
over the effective config (an override pins); `SL-12` an exit restarts within the bound.

## Owed, stated

- **The settings UI and an in-app approval write**: 0.4.0's approval is the **file** (`approved` digest, logged when missing)
  and the status read; a settings pane with a diff and a one-click approval is a later unit. The file is read once at boot,
  so an edit applies on the next boot.
- **The consumer's adoption**: `astrographer-gnosis` declares its lifecycle; the dev bridge retires; the engine rows are the
  acceptance.
- **A live quit row** for the `will-quit` stop is not in the suite (the unit test covers `abort`; the hook is wired).
- A protocol/mTLS adapter is not this door; the remote must speak the module's HTTP paths/methods.

## Gates and artifact

See `strata/records/foundation-040-prepublish.md`.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"src/shared/types.ts","d":"D-599","why":"D-599: the lifecycle/ready/cwd grammar and the service status record"},
{"path":"src/shared/module-manifest.ts","d":"D-599","why":"D-599: the three published names"},
{"path":"src/shared/module-contract.ts","d":"D-599","why":"D-599: `ServiceHandle.state`, `ServiceTable`, `serviceFor` and the refusals"},
{"path":"src/main/modules/admission.ts","d":"D-599","why":"D-599: the lifecycle admission by field"},
{"path":"src/main/modules/services.ts","d":"D-599","why":"D-599: the shared table type, the state read and the lifecycle hooks"},
{"path":"src/main/modules/activation.ts","d":"D-599","why":"D-599: the host-built table and the queued start"},
{"path":"src/main/modules/service-config.ts","d":"D-599","why":"D-599: the operator policy, the effective config and the digest"},
{"path":"src/main/modules/service-lifecycle.ts","d":"D-599","why":"D-599: the supervisor"},
{"path":"src/main/main.ts","d":"D-599","why":"D-599: the policy read, `serviceFor`, the status read and the quit hook"},
{"path":"src/main/preload.ts","d":"D-599","why":"D-599: the `services.status` bridge member"},
{"path":"src/renderer/secure-panels.ts","d":"D-599","why":"D-599: the ambient bridge declaration"},
{"path":"docs/guides/services.md","d":"D-599","why":"D-599: the operator's page"},
{"path":"docs/guides/modules.md","d":"D-599","why":"D-599: the lifecycle pointer in §5"},
{"path":"scripts/release-foundation.mjs","d":"D-599","why":"D-599: the services guide is a required artifact"},
{"path":"package.json","d":"D-580","why":"D-580: the version moves 0.3.0 -> 0.4.0"},
{"path":"demo/pane-drag-demo/demo.mjs","d":"D-118","why":"D-118: rebuilt because the version is a demo input"},
{"path":"README.md","d":"D-599","why":"D-599: the release line names the prepared 0.4.0"},
{"path":"tests/integration/module-system/service-lifecycle.test.ts","d":"D-599","why":"D-599: SL-1..SL-12"},
{"path":"tests/unit/module-manifest.test.ts","d":"D-599","why":"D-599: the published census carries the three names"},
{"path":"tests/gesture-session.test.ts","d":"D-599","why":"D-599: the main-side census admits the three new files"},
{"path":"tests/integration/security-store-storeroom/isolation.test.ts","d":"D-599","why":"D-599: the bridge census reads the services member"},
{"path":"tests/e2e/security-store-storeroom/isolation.test.ts","d":"D-599","why":"D-599: the bridge and literal censuses"},
{"path":"tests/e2e/settings-carrier-retirement/scenarios.test.ts","d":"D-599","why":"D-599: the bridge and literal censuses"},
{"path":"strata/decisions.md","d":"D-599","why":"D-599: this batch's ruling"},
{"path":"strata/records/service-lifecycle-040-patch.md","d":"D-599","why":"D-599: this record"}
]}
```
