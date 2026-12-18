# `0.2.2` — the diagnostics patch: a printable refusal, a retryable timeout, and the log destination stated

**Status:** PREPARED (tree at `0.2.2`; publish awaits the operator's OTP) · **Date:** 2026-12-18 · **Source:** the operator's
*"Proceed on 0.2.2"*, from `D-588`'s review.

## D-80 — a refusal that crosses a throwing seam prints

The main writer's half landed at `D-565`; the renderer half did not, and the downstream's console carried
`[object Object]` from a crossing refusal.

- **`src/shared/refusal-printable.ts`** (new) is the ONE conversion: a non-`Error` refusal becomes an `Error` whose message
  names the status, the refusal's `message` (a message that is itself an object is JSON-stringified) or its log lines, and
  the address; the original rides as `.refusal`/`.cause`. An `Error` and a primitive pass through unchanged.
- **`module-channel/writer.ts`** now imports it (the local copy retires), so the main half and the renderer half cannot
  drift.
- **`module-channel-client.ts`** uses it twice: `directStore`'s non-constraint rejection is wrapped (`DR-1`), and
  `messageOf` — the constraint-refusal message — is the printable text rather than `String(plainObject)`. A
  `constraintRefusal` also carries a **non-enumerable `toString`**, so a consumer that concatenates the returned value
  prints `reason: message`; its JSON and wire shape are unchanged.
- **`docs/guides/modules.md` §4.1** states the second half: a store VALUE admits no `null` member; a nullable record is a
  **JSON string leaf** (`JSON.stringify`/`JSON.parse`) or the member is omitted, and a null is refused
  `value-not-admitted` (`ValueRefusedAtBoundary`).

## D-85 — `realm-timeout` is a transient, not an authority refusal

`DataLedger` gains an optional **`retryable`** member (additive). The three realm ports (data, view, tabs) stamp
`retryable: true` on `realm-timeout`; `no-store-host` stays un-retryable because there is no host to become one. The refusal
sentence says it, and the guide states the rule: a **read** may be repeated; a **write** must not be retried blindly,
because the abandoned act may have landed — read it back first. `H-4` drives both arms.

## D-89 — where a log line lands

The guide now states it: a main-half `ctx.log` is `[provident-main] module: <name>: <line>` on **stderr**; a client-half
`ctx.log` reaches the **renderer console only**, read over CDP (`Runtime.consoleAPICalled`). An empty stderr is never
"no events".

## Tests

`DR-1` (a plain-object throw becomes an `Error` naming status/message/address with the original on `.refusal`), `DR-2` (a
real `Error` is not re-worded), `H-4` (`realm-timeout` matches `retryable:true`; `no-store-host` does not). No row weakens a
prior claim: the value-shaped refusals are unchanged, and the wire JSON is unchanged.

## Gates and artifact

See `foundation-022-prepublish.md` for the release artifact and the four legs. No API break; no new dependency.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"src/shared/refusal-printable.ts","d":"D-589","why":"D-589: the one printable-refusal conversion (D-80)"},
{"path":"src/main/module-channel/writer.ts","d":"D-589","why":"D-589: the main seam now imports the shared conversion"},
{"path":"src/renderer/module-channel-client.ts","d":"D-589","why":"D-589: the renderer seam wraps its rejection and prints its constraint message"},
{"path":"src/main/data/types.ts","d":"D-589","why":"D-589: the additive `retryable` ledger member (D-85)"},
{"path":"src/main/data/realm-port.ts","d":"D-589","why":"D-589: the three ports stamp the timeout transient"},
{"path":"src/main/data/mapper.ts","d":"D-589","why":"D-589: the timeout sentence states the retry rule"},
{"path":"docs/guides/modules.md","d":"D-589","why":"D-589: the nullable-record, printable-refusal, transient and log-destination rules"},
{"path":"tests/unit/module-channel/direct-refusal.test.ts","d":"D-589","why":"D-589: DR-1/DR-2"},
{"path":"tests/integration/central-data/realm-host.test.ts","d":"D-589","why":"D-589: H-4's retryable assertion"},
{"path":"package.json","d":"D-580","why":"D-580: the version moves 0.2.1 -> 0.2.2"},
{"path":"demo/pane-drag-demo/demo.mjs","d":"D-118","why":"D-118: rebuilt because the version is a demo input"},
{"path":"README.md","d":"D-589","why":"D-589: the release line names the prepared 0.2.2"},
{"path":"strata/records/diagnostics-022-patch.md","d":"D-589","why":"D-589: this record"}
]}
```
