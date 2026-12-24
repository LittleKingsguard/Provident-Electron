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
  `service-stopped`, `service-refused {service, reason}`. **`service-status`** carries the operator's full bounded row
  (`state`, endpoint, pid/exit, digest, approval and the token-redacted log ring) on every transition and once at activation,
  so an authored module row can paint pid/digest/logs without the preload (`D-627`). The spawn is queued **after** the
  activation entry returns, so a synchronous `ctx.events.on('service-ready', …)` is installed first. A request before ready
  answers `service-not-ready`.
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

## 8. Host-capability services (`auth: "host-capability"`)

The lifecycle above answers *who starts the process*. The **host-capability mode** answers *who the caller is*: the host
signs a short-lived Ed25519 capability per service request from the live invocation, and the bridge verifies it. It is the
`0.5.0` half of FR-FOUNDATION-01 (the canonical's `hostCapability` / `controlChannel`).

The module's declaration is a **closed request**, and the operator's policy is one snapshot **per service**:

```json
// manifest — capabilities.services[]
{ "name": "gnosis", "endpoint": "http://127.0.0.1:${PORT}",
  "auth": "host-capability",
  "capability": { "audience": "emerald-gnosis", "scope": "emerald-store:gnosis", "keyIdRef": "gnosis-ring-1" } }
```

```json
// <userData>/provident-services.json — additive beside "services"
"capabilityPolicies": {
  "services": {
    "gnosis": {
      "audience": "emerald-gnosis", "scope": "emerald-store:gnosis", "keyIdRef": "gnosis-ring-1",
      "allowedModules": ["emerald-editor", "emerald-intelligence", "emerald-refactor", "emerald-tests"],
      "policyDigest": "<sha256 of the canonical policy JSON>",
      "approvedAt": "2026-12-22T00:00:00Z", "approvedBy": "operator"
    }
  },
  "_control": {
    "gnosis": {
      "controlPublicKeys": [{ "kid": "control-gnosis-1", "publicKey": "-----BEGIN PUBLIC KEY-----\n…",
        "notBefore": "2026-12-22T00:00:00Z", "approvedBy": "operator", "approvedAt": "2026-12-22T00:00:00Z" }],
      "controlEndpoint": "http://127.0.0.1:3790/control",
      "bridgePublicKeys": []
    }
  }
}
```

- **The manifest requests; the operator approves.** The request is exactly `{audience, scope, keyIdRef}` — a manifest
  carrying `policyDigest` or `allowedModules` is refused, and so is `auth`/`capture` beside the mode (no precedence). The
  digest is **host-computed** over the canonical policy (`allowedModules` sorted-unique), and every miss is
  `approval-required` with a named reason (`policy-missing`, `policy-digest`, `module-not-allowed`, `policy-mismatch`,
  `control-key`, `control-endpoint`). A module must be in `allowedModules`.
- **The allowlist is bounded at 64** module names; 65 is refused by field, and a name must match
  `^[a-z][a-z0-9-]{0,63}$` (capability mode only — other modules are not narrowed).
- **Two key tiers.** The **control key** is operator-provisioned: its public half is the file's, its private half is sealed
  in the vault (`control:<kid>`). The **capability ring** is host-only in memory: `keyIdRef` is the stable ring id the
  digest covers, and rotating kids inside it needs no re-approval. A kid is provisioned/overlapped/retired over the live
  control channel.
- **One runtime, many modules.** A capability service is **service-scoped**: one process, one control connection and one
  key ring per service, with every consuming module reference-counted as a client. The first release leaves it up; the last
  stops the process, closes the control connection and drops the ring.
- **The control channel** (`0.5.0`): the spawned bridge reads JSON-line frames on **fd3** and writes acks on **fd4** (stdout
  and stderr remain log-only pipes); an external service uses the mutually authenticated **loopback socket** named by
  `controlEndpoint`, where the bridge must present an operator-provisioned `bridgePublicKeys[]` identity. The bridge opens
  with `controlHello {connNonce}` (and, on the external arm, `{bridgeKid, bridgeSignature}`), the host answers `controlAuth`
  (a signed control capability bound to that nonce), and only then re-sends the full policy/key/revocation snapshot, each
  frame acked in `seq` order. The bridge identity's signature is Ed25519 over the UTF-8 string
  `provident-control-hello.<service>.<connNonce>`, base64url-no-pad, with `bridgeKid` naming the operator key. A restart is
  new pipes, a new nonce, a new `controlAuth` and a fresh snapshot.
- **The request** carries `Authorization: Bearer <token>`, `X-Provident-Module` and `X-Provident-Correlation` (audit-only).
  The host refuses a request with **no live invocation handle** (`service-invocation-required`) before signing; the
  bridge's own **401 is the answer** (`code: 401`), which a consumer maps to unauthenticated.
- **The panel** (the isolated “Auth settings…” panel → Services) gains a capability section per service: audience, scope,
  ring id, the comma-separated module allowlist, **Approve capability** and **Provision control key**; it shows the host
  digest, the control key ids/states and the live ring kids. **Rotate capability key** provisions a fresh ring kid and
  overlaps the old one on the live control channel (`D-626`); the next token is signed by the new kid. Both writes are
  admin-gated in main and there is **no MCP tool** for them.
- **A bridge author's contract is published** at `docs/guides/capability-bridge.md`: the exact signing bytes, the claim set
  and bounds, the fd3/fd4 control-frame grammar, the key-distribution/rotation story, the closed refusal set and the
  script-vs-module answer. On a **spawned** bridge the OS-private pipe is the authentication and the capability ring keys
  arrive in `provisionKey` frames; an **external** bridge verifies `controlAuth` with operator-provisioned control public
  keys.
