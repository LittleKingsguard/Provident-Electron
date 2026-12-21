# FR-25 (service lifecycle) — the operator's rulings on 1–4, and decision 5 elaborated

**Status:** RULINGS 1–4 TAKEN; 5 ELABORATED, AWAITING THE OPERATOR · **Date:** 2026-12-20 · **Source:** the operator's
*"1. Take recommended, but include in admin settings/config an explicit override … 2-3. As recommended; 4. use event signaling
… 5. Elaborate"*.

## 1. Enablement — the allow-list **and** an explicit operator override

The allow-list is the gate; the override is the operator's config, not the module's:

```
services: {
  "<module>": {
    "<service>": {
      enabled: true,
      approved: { digest: "sha256:…" },        // the digest of the EFFECTIVE config
      override: {                                // every field optional; field-wise over the manifest
        command: "/opt/it/gnosis-server",        // an IT team may pin a system binary
        args: ["--strict"],
        env: { GNOSIS_LOG: "info" },             // merged over the reserved base
        cwd: "userData",
        ready: { probe: "http", path: "/engine/status", timeoutMs: 20000 },
        stop: "sigterm",
        restart: { max: 3, backoffMs: 500 },
        port: { from: "allocated" },
        checks: [                                // ADDITIVE, never overridable by the manifest
          { kind: "sha256", path: "/opt/it/gnosis-server", value: "…" },
          { kind: "path", path: "/opt/it/gnosis.cfg", mustExist: true }
        ]
      }
    }
  }
}
```

- The **effective config** is the manifest's `lifecycle` with `override` merged field by field; `checks` are the
  operator's and are additive. The **digest is over the effective config**, not the raw manifest — so an override that
  pins the security-relevant fields shields the service from a module's change (see 5).
- A malformed override, a failed check or an override naming a field outside the lifecycle is a **named refusal**
  (`service-override-malformed`, `service-check-failed`) and the service does not start; every field the override omits is
  the manifest's, field by field.
- The override is operator-owned (`provident-services` config or the operator settings record) — a module can never write
  it. The settings surface (later unit) shows the effective command/checks, the approval state and a diff on change.

## 2–3. As recommended

- **Ready token:** the host captures the token from the framed line and **injects** `Authorization: Bearer …` at the
  door; the line is redacted from logs/status; `state()` exposes state/endpoint only.
- **Port:** host-allocated; `${PORT}` substituted into `endpoint`/`args`, `PORT` in the env; a bounded retry on
  `EADDRINUSE`; the endpoint is resolved **per request** so a restart's new port is used.

## 4. Event signaling, not a ready promise

The service's activation is signalled on the **module's own event bus**; the module subscribes where its entry already
subscribes to its other events.

- **Events** (module-scoped — `host.events.emit(module, name, data)`, so only the declaring module hears them):
  - `service-ready` — `{service, endpoint}`;
  - `service-exited` — `{service, code}`;
  - `service-stopped` — `{service}` (host-initiated stop: withdraw/quit/disable);
  - `service-refused` — `{service, reason}` (start/check/port failure).
- **State read:** `ctx.service(name).state()` answers the current
  `starting|ready|exited|stopped|refused` (plus endpoint/code/reason). A module that subscribes after the transition reads
  the state; the event is a transition, not a replay.
- **Ordering:** the spawn is queued **after the activation entry returns** (one microtask), so a synchronous
  `ctx.events.on('service-ready', …)` in the entry is installed first. The activation never blocks; a request before ready
  answers `service-not-ready` naming the probe.
- **Restart:** every ready emits again with the new endpoint; the module must not cache the endpoint (the handle resolves it
  per request).
- **No token in any event or state read.**

## 5. Elaborated — does a lifecycle change require re-enable?

**The question.** A module update can change `command`/`args`/`env`/`ready`/… under an enable the operator already gave.
Which updates keep the enable?

**The options.**

| Option | What happens on an update | Cost |
|---|---|---|
| **A. Digest-bound (manifest)** | any lifecycle change turns the service **off** until re-enabled | no silent command swap; every benign args/timeout change costs an approval; an operator override that pins the command is ignored by the invalidation |
| **B. Carry the enable** | the service keeps running under the new lifecycle | an updated/compromised module changes the command and inherits consent — the TOFU hole; unacceptable for a spawn |
| **C. Effective-config binding** | the digest is over the **effective** config (manifest ⊕ override); a change to a field the override pins does **not** invalidate; a change to an unpinned field does | the IT override shields the command; a fully pinned service survives updates; the rule is one sentence: *the thing you approved is the thing that runs* |
| **D. Approval-at-update** | an update that changes the effective config lands the module **active but its service stopped**, state `approval-required`, with a diff; one approval starts it | the same security as A/C with a better moment (the update, not the next boot) and a reviewable diff; needs the settings surface/diff |

**The recommendation: C+D.** Bind the enable to the **digest of the effective config**, and make the mismatch a **named
state** (`approval-required`) rather than a boot-time surprise: the module activates, its service does not start, the
operator sees what changed (old vs new command/args/env/ready/checks) and approves in the settings surface. A module update
that changes nothing effective — or changes only fields the override pins — keeps the enable and restarts normally.

**The sub-questions this settles, and the ones it leaves.**

- **Digest scope:** `command`, `args`, `cwd`, `env` (keys and values), `port`, `ready` (probe/path/expect/timeout), `stop`,
  `restart`, and the operator's `checks`. **Not** `endpoint` separately: it is the port's product and is resolved at start;
  a literal endpoint change in the manifest is a lifecycle change (include it). `methods` is not lifecycle.
- **Override shielding:** an override field that fully determines a digest member shields it; a partial override (e.g. only
  `env`) does not shield `command`.
- **Approval UX:** a settings row per service with state, effective command, checks, and *Approve the new lifecycle*; the
  approval writes the new digest. No approval is needed for a module **uninstall** (the service stops; the entry can be
  pruned) or a **reinstall with the same effective config** (the digest matches).
- **Running vs updated:** a module update withdraws the activation (stop first), so there is no "old child under new
  manifest"; the new activation sees the mismatch and stays `approval-required` until approved.
- **The one remaining choice for the operator:** C+D as stated, or **C only** (a mismatch is a **refusal at start** with no
  `approval-required` state and no diff — the operator must notice and edit the record). C+D costs a settings row; C only
  costs a silent-ish refusal. The review recommends **C+D**.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"strata/records/fr25-service-lifecycle-rulings.md","d":"D-596","why":"D-596: these rulings and the elaboration"},
{"path":"strata/decisions.md","d":"D-596","why":"D-596: the rulings row"}
]}
```
