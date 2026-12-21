# FR-25 (service lifecycle) reviewed — a well-formed 0.4.0 ask, with five answers owed before code

**Status:** REVIEWED (no unit opened) · **Date:** 2026-12-20 · **Source:** the operator's *"Review downstream FR-25 for adding
module surface for external service controls"* and `foundation-requests/FR-25-service-lifecycle.md` (filed from the published
`0.3.0`, `gitHead` `b3dd10a4`).

## What the ask is

`ModuleServiceDeclaration` today is a **resolution** (`name`, `endpoint`, `methods?`) and the host never spawns anything. The
consumer runs the engine from a hand-written dev bridge (`scripts/gnosis-bridge.mjs`) that spawns the server, reads its framed
token line and proxies with a Bearer header — every consumer re-implements the same supervisor, and the production app has
none. The ask is one optional `lifecycle` member (`command`, `args`, `cwd`, `env`, `ready`, `stop`, `restart`, `port`) with the
executor, refusals and operator state **in the same edit**.

**The review's first finding is in the ask's favour:** it cites the grammar's own rule — *"a grammar that wants a render hook
or a transform must land its consumer in the same edit"* (`D-352`) — and asks for declaration + executor, not a member first.
That is the right shape.

## The five answers owed before code

1. **What "the operator has enabled it" means.** The ask names the rule but not its record. A module **install** is an
   operator act, but it is not consent to spawn a process. The unit needs a host-owned allow-list keyed by
   `<module>.<service>` (default **off**), in the operator settings record or a sibling, with the settings surface reading
   it later. Without this the spawn gate has no address.
2. **How the READY line reaches the module.** The consumer's use case is not only readiness: the engine prints a framed line
   carrying a **boot token** used as `Authorization: Bearer …` by the bridge. The proposed `ready.stdout.expect` consumes the
   line for the probe and exposes nothing, so the module would have no token and the use case is not closed. The shape must
   deliver the ready output — a `ready` handle/`token` member on `ctx.service(name)`, or a substitution into the declared
   `env`/`args` — or state that the engine is called unauthenticated on loopback (a different security posture).
3. **The port grammar, exactly.** `port: {from:'allocated', token:'…'}` is not yet a grammar: where the token is substituted
   (endpoint only? args? env? the ready path?), what the literal spelling is, and how the allocation race is handled. The
   safest shape is the child binding the allocated port with a bounded restart on `EADDRINUSE`, or the child printing the
   bound port on the framed line so readiness and endpoint update are one act.
4. **Activation is synchronous.** `activate()` builds the service table, runs the entry and returns; it cannot await a spawn.
   The ask's own **`service-not-ready`** arm is the right one: start fire-and-forget at activation, answer `service-not-ready`
   (naming the probe) until ready, and never block the activation. The unit must state that `serviceTable` becomes a
   supervisory table with a ready state, not a map of URLs.
5. **Command, cwd and child safety.** `cwd:'app'` is read-only in a packaged app, and the consumer's binary lives in
   `~/.cache/gnosis-local`, outside the proposed closed set. Define `command` as an absolute, reviewed path and `cwd` as the
   closed set; keep `shell:false`, a minimal env base over which the allow-list merges, a process **group** killed as a tree,
   `SIGTERM` → bounded `SIGKILL`, stop on module withdraw **and** on app quit (this app has no `before-quit`/`will-quit`
   hook today — it quits at `window-all-closed`), and restart with backoff that resets after a stable run. State the one
   guarantee that cannot be kept: an app **crash** can orphan a child; a process group plus a parent-death watch is the
   best the host can do.

## The rest of the review

- **Version class: `0.4.0` (minor).** A new optional grammar member, an executor, a settings member and an operator surface
  are additive but not a patch; D-352's rule makes the executor mandatory in the same edit.
- **The executor rows**: start-before-first-resolution (or `service-not-ready`), allocated-port substitution, http and stdout
  readiness with a timed refusal, `service-exited` with the code, restart/backoff, stop on withdraw and quit, **enable-off
  spawns nothing**, env allow-list, no shell, bounded logs, and the named refusals the ask lists. The consumer's `verify:release`
  engine rows are the acceptance; the foundation's rows must fail first.
- **Operator state**: a bounded per-service log ring and a state (`starting|ready|exited|stopped|refused`) the settings surface
  can read; no module reads another service's ring.
- **A record-keeping defect in the downstream, worth fixing there**: there are **two OPEN `FR-25` files** —
  `FR-25-page-apply-target-at-mount-root.md` (2026-12-18) and `FR-25-service-lifecycle.md` (2026-12-20). They are different
  asks; one needs a new number so citations resolve. The foundation's review and rows name the **filename**, not the number,
  until the consumer renumbers.

## Recommendation

The ask is **well-formed and P1**; the consumer's use case is real and the declaration rule is respected. Do **not** code it
blind: answer (1)–(5) first, then open a `0.4.0` unit whose scope is the lifecycle grammar, the supervisor, the operator
enable/status and one failing row per obligation. A spawn is a privilege; the enable record is the gate, not the install.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"strata/records/downstream-fr25-service-lifecycle-review.md","d":"D-594","why":"D-594: this review"},
{"path":"strata/decisions.md","d":"D-594","why":"D-594: the review row"}
]}
```
