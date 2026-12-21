# FR-25 (service lifecycle) — the open decisions, elaborated

**Status:** PROPOSED (no operator ruling; no code) · **Date:** 2026-12-20 · **Source:** the operator's *"Elaborate on open
decisions"*, on the review at `strata/records/downstream-fr25-service-lifecycle-review.md` (`D-594`).

Each section states the choice, the options with what each costs, and a recommended default the operator can rule on. The
grammar member and its executor land in one edit (`D-352`); a recommendation here is not a decision.

## 1. What enables a spawn

**The question.** A module install is an operator act; is it also consent to run a process from that module's manifest?

**Options.** **(a) Install consent**: simplest, and wrong — an update could change the command under an install the operator
already accepted. **(b) A host-owned allow-list** keyed by module + service, default **off**, in the operator settings record
or a sibling `services` record, read by the supervisor and later by the settings surface. **(c) An `enabled` flag in the
manifest**: the module would consent to itself; refused.

**Recommendation: (b), with a digest.** Each entry records `{enabled: true, digest}` where the digest covers the normalized
lifecycle block (command, args, cwd, env, port, ready, stop, restart). A module **update** that changes any of those changes
the digest, so the service is **off until re-enabled** — the TOFU hole an install-only consent leaves. A module the operator
disables does not activate, so no child starts. Runtime disable stops a running child; runtime enable starts it if its
module is active. Key the map nested (`{module: {service: entry}}`) rather than a `module.service` string, so no name grammar
can make two services collide.

## 2. The READY line's credential

**The question.** The engine prints a framed line carrying a boot token; the consumer's bridge uses it as
`Authorization: Bearer …`. The host's `ready.stdout.expect` currently would consume the line and expose nothing.

**Options.** **(a) A `ready()` member on the service handle** returning `{state, endpoint, line?}`; the module parses the line
and sends the header — but `ServiceRequest` has **no headers**, so the door needs a header member (an expansion). **(b) The
host captures the token and injects it** for that service's requests (`lifecycle.auth: {header:'authorization',
scheme:'Bearer', from:'ready'}`), so the module never holds it; the ready line is not exposed. **(c) Both**: a `ready()`
read for state and an opt-in injection for the secret.

**Recommendation: (b) for the credential, (a) for state.** Add `ServiceHandle.ready(): Promise<ReadyAnswer>` (state, endpoint,
the probe it waited on — never the secret) and a `lifecycle.auth` capture that adds the header at the door. The capture
grammar must be explicit: `ready.stdout: {expect: string, token?: {prefix: string}}` — the token is the remainder after the
prefix, one line, bounded (64 KiB, line-based). The line is **redacted from the log ring** and from every status read; on a
restart the supervisor captures a new token and the door uses it. A module that needs the raw line (not the consumer's case)
can use `ready()`, and the secret then belongs to the module. Do **not** add a general `headers` member to `ServiceRequest`
in this unit; the host-injected credential is the narrow, auditable shape.

## 3. The port grammar

**The question.** `port: {from:'allocated', token:'…'}` is not yet a grammar: where the token substitutes, how the child and
the host agree on the port, and how a restart avoids a stale endpoint.

**Options.** **(a) Host allocates, substitutes `${PORT}`** into `endpoint` and `args` (and sets `PORT` in the child env), the
child binds; a race remains between allocation and bind. **(b) The child binds `:0` and prints the bound port** on the ready
line; the host parses it and resolves the endpoint after ready — no race, but the endpoint is unknown until ready (which
is exactly what `service-not-ready` already means). **(c) Host opens the listening socket and passes the fd** — platform-
specific, not portable to arbitrary servers.

**Recommendation: (a) with a bounded retry.** `port: {from:'allocated'}`; the host allocates a free loopback port, sets
`PORT` in the child env, and substitutes the exact token `${PORT}` in `endpoint` and each `args` element. On `EADDRINUSE`
(seen by the readiness probe timing out or the child exiting with the usual code), retry with a fresh port up to the
`restart.max`, then refuse `service-port-unavailable`. The **endpoint is resolved at each request** from the supervisor's
live state, never captured in a handle, so a restart's new port is used. Admission accepts the templated endpoint by
validating the substituted form at start, not at install.

## 4. Activation, withdrawal and quit

**The question.** `activate()` is synchronous; a spawn and a readiness probe are not.

**Options.** **(a) Fire-and-forget at activation** and a `service-not-ready` refusal (naming the probe) until ready; a
`ready()` promise for a caller that wants to await. **(b) Make activation async** — changes the executor's contract and every
caller and test; refused. **(c) Block the activation thread** — refused.

**Recommendation: (a).** `serviceTable` becomes a supervisory table: each service has `state`
(`starting|ready|exited|stopped|refused`), a start promise and a stop inverse. `request` answers `service-not-ready` until
ready, `service-exited` (with code) after an unrecovered exit, `service-start-failed`/`service-port-unavailable` when the
start cannot land. `withdraw` stops the service **before** the existing service abort (egress first, then the child); the
stop is `SIGTERM`, a bounded wait (e.g. 5 s), then `SIGKILL`. **App quit needs a hook the app does not have today**: this
app quits at `window-all-closed`; add a `will-quit` (or `before-quit` with `preventDefault` and a bounded settle) that stops
every live supervisor, then quits. A module **update** (source change) withdraws and reactivates, so the child stops and a
fresh one starts with the new digest. Two modules declaring the same command/port are two children; a shared service is out
of scope (a dependency can expose its own tool instead).

## 5. Command, cwd, env and child safety

**The question.** How much of the host does a manifest get to execute?

**Recommendation.** **Command**: an absolute path after `~` expansion, reviewed in the manifest; no `PATH` lookup, no shell
(`shell:false`), no runtime composition. **cwd**: a closed set — `app` (`app.getAppPath()`), `userData`, `module` (the
module's own directory); `app` is read-only in a packaged app, so a child that writes uses `userData`. The consumer's binary
lives in `~/.cache/gnosis-local`, which is an **absolute command** with `cwd:'userData'`, not a new cwd token. **env**: a
minimal reserved base (`PATH`, `HOME`, `TMPDIR`, `LANG`, `TZ`, `SYSTEMROOT` on Windows) that a manifest **cannot override**,
over which the declared allow-list merges; `PORT` is added for an allocated port. **Process**: `detached:true` on POSIX and
a group kill (`process.kill(-pid, …)`); on Windows the tree kill is best-effort (`child.kill()`), stated. The one guarantee
that cannot be kept: an app **crash** can orphan the child; a parent-death watch is the module's child's job, and the
foundation should not pretend otherwise. **Logs**: a per-service bounded ring (stdout/stderr, e.g. 64 KiB), the ready line
redacted; the operator status reads it, a module reads only its own service's state, never another service's ring.

## 6. The status surface

**The question.** Where does an operator see `starting|ready|exited` and the last exit/log?

**Recommendation.** A host-owned read: `services.status()` on the operator settings surface (or a dedicated read-only IPC),
returning `{module, service, state, pid?, endpoint?, exitCode?, lastLines}`; the settings pane can paint it in a later unit.
A module's `ctx.service(name).ready()`/`state()` reads only its own service. The read is bounded and carries no token, no
full env and no cross-service logs.

## 7. Class, rows and acceptance

- **Class: `0.4.0` minor** (new optional grammar member + executor + settings member + status read).
- **Rows, one per obligation**: enable-off spawns nothing; a changed digest disables; start-before-first-resolution and
  `service-not-ready`; `${PORT}` substitution and a restart on a new port; http and stdout readiness with a timed
  `service-not-ready`; `service-start-failed`/`service-exited`/`service-port-unavailable` by name; stop on withdraw and on
  quit (a child that ignores SIGTERM is killed inside the bound); restart/backoff and its max; the env base is not
  overridable; no shell; the log ring is bounded and the token redacted.
- **Acceptance**: the consumer's `verify:release` engine rows (the `stage_surface`-independent engine start/status/stop) and
  the bridge's retirement.

## 8. What remains genuinely open for the operator

1. The enable record's home: the **operator settings record** (a new `services` member) or a **sibling `provident-services.json`**.
2. Whether the ready token is **host-injected** (recommended) or **module-read** via `ready()`.
3. Whether an allocated port is **host-substituted** (recommended) or **child-reported** on the ready line.
4. Whether the **quit stop** is a `will-quit` hook or a `before-quit` preventDefault settle (the app quits at
   `window-all-closed` today).
5. Whether a **module update** that changes the lifecycle requires re-enable (recommended) or carries the old enable.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"strata/records/fr25-service-lifecycle-decisions.md","d":"D-595","why":"D-595: this elaboration"},
{"path":"strata/decisions.md","d":"D-595","why":"D-595: the elaboration row"}
]}
```
