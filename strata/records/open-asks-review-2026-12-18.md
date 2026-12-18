# The open asks after `0.2.1`, and the one follow-up — a review, not a unit

**Status:** REVIEWED (no code, no release opened) · **Date:** 2026-12-18 · **Source:** the operator's *"Review the open asks
and the follow-up"*, after the downstream's P21 verification (`b2606d2`) and the `0.2.1` publication.

## The named live asks, read against the code

| Ask | Owner | What it actually blocks | The fix shape | Class |
|---|---|---|---|---|
| **D-65** docs not in the tarball | packaging | every "the guide says" citation is a source-tree citation; an installed consumer has no contract | add a `docs/guides` subset to `files` (and teach `release-foundation.mjs` the new required set), or a README pointer to the tag | **minor** — `files` and the release check move |
| **D-80** unprintable crossing refusal; no nullable value | foundation + upstream | a consumer logs `[object Object]`; a nullable record cannot be a store value | the direct-store seam (`module-channel-client.ts`'s `directStore`) catches and rejects a non-`Error` refusal as an `Error` carrying `status`/`message`/member; document that a nullable record is a **JSON string leaf**, not a value (the value vocabulary is the storeroom's, D-5) | **patch** — additive diagnostics, no API change |
| **D-81** landing settle after modules | foundation | a module-opened page is hidden by the host's late landing re-show; every consumer needs a bounded watch | settle the landing **before** modules load, or emit a settle event and never re-show landing over a tab a module made current | **minor** — tab/stage timing, needs a live row |
| **D-85** `realm-timeout` indistinguishable from a refusal | foundation | a loaded boot reads as an authority failure; batteries cannot tell busy from refused | a distinct transient (`retryable:true` / `status:'unavailable'`) and/or one bounded retry inside the realm port | **patch** — the `realm-port.ts` ledger shape grows additively |
| **D-86** guest is a profile state, not a request tier | foundation | a token-configured profile cannot serve an unauthenticated local reader beside a bearer agent | `allowGuest: true` (or `guestGroups`) in the security record; a **presented-but-unknown** credential stays 401, so P10 is not undone | **minor** — a configuration field and a gate decision |
| **D-89** a client `ctx.log` reaches no process stream | docs (foundation) | a battery greps stderr and concludes "no events"; the descriptor row needed CDP | state it in `docs/guides/modules.md` (client log = renderer-console fact; main log = stderr fact), or add a deliberate main-process mirror | **patch** (doc) / **minor** (mirror) |

Also open, **not** in the named live set and not re-measured by P21: **D-62** (a form control's authored `content` is in the
SSR twin and not the renderer DOM; a `.value` write is in no agent read) and **D-54** (the never-purged read buffer grows
with authored nodes). Both need a fresh reading before they are scoped; they are not assumed here.

## The follow-up: FR-23 §1's after-turn

The partial is now precisely stated by the consumer: the descriptor fires for the **composition re-mint** (2 events, 0
before), but not for the **surface toggle's own after-turn**; deleting the 150 ms re-settle reds W1/W2 with a blank
`editor-md-surface`. So the follow-up is **not** another spelling of the emission — it is a second emission site, after the
**stage page's own apply/turn**, and its acceptance row is the consumer's W1/W2 **with the timer deleted**.

Before code, the unit needs one measurement: which turn owns the toggle's apply (the module's `clientAPI.apply` of the
surfaces, the page display re-drive, or the tab re-show), and whether the correct signal is `stage-rendered` or a new
`page-applied` descriptor. Emitting the same event from a second site without that reading risks a double settle and a
new race. **No code in this pass.**

## The recommended shape

Two releases, not one:

1. **`0.2.2` — diagnostics and transients** (patch, no API break): **D-80** (printable rejection + the nullable-record
   rule), **D-85** (distinguishable/retryable `realm-timeout`), **D-89** (the client-log paragraph). Each is cheap, each
   has a node row that can fail (the rejection's type/message; the transient's class; a source/doc assertion is *not*
   enough for D-89 if the mirror is taken).
2. **`0.3.0` — the operator boundary** (minor): **D-86** (`allowGuest`/`guestGroups`, with the P10 401 arm intact), **D-65**
   (the docs subset and the release check), **D-81** (the landing settle), and the **FR-23 §1 after-turn**, each with a
   live row and the consumer's W1/W2 as the acceptance for the last.

**Why this order.** The diagnostics unblock the next consumer's measurements without touching the auth or packaging
contract; the minor carries the three changes that alter configuration, the artifact set or the stage's timing, where a
regression is a rendered-surface or a compatibility reading and deserves its own release and its own downstream pass.
D-86 is the only item that could be argued into the patch (it is additive), but it changes what a token-configured profile
*means* and is better read beside a live `verify:auth` pair than slipped into a diagnostics patch.

**Not taken here:** any code, any version bump, any new FR. The `0.2.1` release stays the published latest; the three
fixed diagnostics would ship from a clean tree with their own prepublish record, and the minor would follow only after
the operator chooses it.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"strata/records/open-asks-review-2026-12-18.md","d":"D-588","why":"D-588: this review"},
{"path":"strata/decisions.md","d":"D-588","why":"D-588: the review row"}
]}
```
