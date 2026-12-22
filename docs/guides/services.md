# Declared services and their lifecycle — the operator's side

**Who this is for.** The person or IT team operating an app built on this foundation: the module declares an external
service (a local engine, a remote database), and this page is the **enable, approval, override and redirect** contract. The
module author's page is `docs/guides/modules.md` §5; the ruling is `D-599` (FR-25).

## 1. The two halves

| Half | Where | What it says |
|---|---|---|
| The module's **declaration** | the manifest (`capabilities.services[]`) | the service name, endpoint, allowed methods, and **optionally a `lifecycle`** |
| The operator's **policy** | `<userData>/provident-services.json` (0600, read once at boot) | `enabled`, the approved digest, the **override** (command/args/env/ready/…), the checks and the redirect |

A declaration with **no lifecycle and no entry** is the 0.3.x resolution: the endpoint is called, nothing is started. A
declaration **with a lifecycle** starts only when the operator enabled it **and** approved the effective-config digest. A
module can never write the policy file.

## 2. The module's lifecycle

```json
"services": [{
  "name": "gnosis",
  "endpoint": "http://127.0.0.1:${PORT}",
  "lifecycle": {
    "command": "/opt/gnosis/bin/gnosis-server",
    "args": ["--bind", "127.0.0.1:${PORT}"],
    "cwd": "userData",
    "env": { "GNOSIS_LOG": "info" },
    "ready": { "probe": "stdout", "expect": "READY", "prefix": "READY ", "timeoutMs": 15000 },
    "stop": "sigterm",
    "restart": { "max": 3, "backoffMs": 500 },
    "port": { "from": "allocated" }
  }
}]
```

- **`command`** is absolute (or `~`-rooted), runs **without a shell**, and is never composed at run time.
- **`cwd`** is one of `app` (the app root; read-only in a packaged app), `userData`, or `module` (the module's own
  `userData/modules/<module>` directory).
- **`env`** merges over a reserved base (`PATH`, `HOME`, `TMPDIR`, `LANG`, `LC_ALL`, `TZ`, `SYSTEMROOT`, `WINDIR`, `COMSPEC`)
  that a manifest **cannot override**; `PORT` is added for an allocated port.
- **`port.from: 'allocated'`** substitutes `${PORT}` in `endpoint` and `args` and sets `PORT`; a bind collision retries
  within `restart.max` and then answers `service-port-unavailable`.
- **`ready`** is optional; `http` polls a path joined to the endpoint, `stdout` waits for a line containing `expect`. With
  **no `capture`**, a `stdout` probe's `prefix` also frames the ready token (0.4.0's coupling, kept for a declaration that
  names no capture); with a `capture`, the readiness line only marks readiness and the credential is the capture's.
- **`capture`** is the service's **own credential, independent of readiness** (`D-605`): `{from:'stdout', prefix, expect?,
  header, scheme?, maxChars?}`. A permanent line observer reads the value after `prefix` (bounded by `maxChars`, default
  4096) for the child's whole life, and the door sends `header: scheme + ' ' + value` on every request. The operator's
  `auth` (vault `secretRef`) **wins** when it stands, and the capture still runs so the log ring is redacted. A declared
  capture that has not arrived answers `service-auth-unavailable` rather than forwarding an unauthenticated request; every
  start re-captures, a restarted child's new value replaces the old, and the value never appears in a log, event, `state()`
  or `status()` row. The approval digest covers the capture whenever it is the credential in force.
- **`stop`** is `sigterm` (default) with a 5 s grace and `SIGKILL`; the child runs in its own process group (POSIX) or is
  tree-killed best-effort on Windows. A module withdraw, the app quit, the stdio client-close and the fatal catch all stop
  it (`D-605`); an **app crash** can orphan the child — a parent-death watch is the child's job.

## 3. Enable and approve

```json
{
  "services": {
    "astrographer-gnosis": {
      "gnosis": { "enabled": true, "approved": "<digest>" }
    }
  }
}
```

- A lifecycle with **no entry** does not start (`service-disabled` at every call).
- `enabled: true` with a **wrong or absent** digest is **`approval-required`**: the module activates, the service does not
  start, and the host logs `service-approval-required` with the **expected digest**. The settings panel's **Services**
  section (the isolated “Auth settings…” panel) shows the state, the effective command/checks, the current and approved
  digests and the approved snapshot, and **Enable / Approve / Disable** write the policy (admin-gated in main) and reload the
  live supervisors without reactivating the module. Approving writes the current effective digest and a display snapshot;
  a module update that changes an unpinned field returns to `approval-required`. The file below remains the seed and can be
  edited before boot.
- The digest is over the **effective** config: the manifest merged with the override, the checks, and (for a redirect) the
  mode/endpoint/prefix/headers/auth-key/methods. A module update that changes nothing effective — or only fields the
  override pins — keeps the approval; a change to an unpinned field returns to `approval-required`.
- The secret itself is never in this file or the digest: `auth.secretRef` names a **vault** key.

## 4. The override and the redirect

```json
"override": {
  "mode": "remote",
  "endpoint": "https://onprem.example:8443",
  "pathPrefix": "/db",
  "headers": { "x-tenant": "astro" },
  "auth": { "header": "authorization", "scheme": "Bearer", "secretRef": "service:db" },
  "methods": ["GET", "POST"]
}
```

The module's `ctx.service(name)` is unchanged: the same paths and methods, the effective endpoint (the override's, or the
manifest's), the host-injected auth and headers. `mode: 'remote'` starts **no process**; `mode: 'local'` starts the
lifecycle. A remote has an optional readiness probe and states `ready`/`unreachable`; a different protocol, mTLS or an
adapter is a consumer-side proxy, not this door (a private CA is the app's TLS trust).

`checks` are the operator's, additive, and run before a local spawn: `{kind:'path', path}`, `{kind:'executable', path}`,
`{kind:'sha256', path, value}`; a failure is `service-check-failed` and nothing starts. An IT team can pin a system binary,
add a config path check or a binary hash without touching the module.

## 5. What the module sees

- `ctx.service(name).state()` — `stopped | starting | ready | exited | refused | approval-required | unreachable` (plus
  endpoint/code/reason/probe).
- Events on the module's own bus: `service-ready {service, endpoint}`, `service-exited {service, code}`,
  `service-stopped`, `service-refused {service, reason}`. The spawn is queued **after** the activation entry returns, so a
  synchronous `ctx.events.on('service-ready', …)` is installed first. A request before ready answers `service-not-ready`.
- No event or state carries a token.

## 6. The operator's status read

`window.provident.services.status()` (the preload's read-only member) answers, per service: `state`, `mode`, endpoint (when
ready), pid/exit code, reason/probe, the approval digest, the approved digest/snapshot and the bounded log ring (token
redacted). The settings panel paints it; `window.provident.services.policy({module, service, action})` is the one write
(`enable|disable|approve`), admin-gated in main. Neither carries a token or a secret value.

## 7. What this page does not promise

- No shell, no `PATH` lookup, no command composed at run time.
- No sandbox: the child runs as the app's user; the enable record and the manifest review are the gate.
- No orphan-proof quit: a **crash** can outlive the supervisor; a graceful quit, a module withdraw and a disable do not.
- No protocol adapter: the service door is HTTP; a remote must speak the module's paths and methods.
