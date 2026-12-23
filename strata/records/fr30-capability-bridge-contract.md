# FR-30 — the host-capability bridge contract is published

**Status:** LANDED (documentation only; `0.5.1` prepared, awaiting publish) · **Date:** 2026-12-23 · **Source:** the
downstream's `foundation-requests/FR-30-capability-control-contract.md` (P1, `BLOCKED-ON-UPSTREAM` for
`unit-service-bridge-capability`).

## The request

The consumer can declare a host-capability service and call it, but cannot write the **bridge** the model names as its
verifier: the guides publish no signing bytes, no claim set/bounds, no key-distribution step and no control-frame grammar;
all four exist only in the shipped bundle. FR-30 asks for the contract to be **published**, not for a wire change.

## The ruling (`D-621`)

The encoding, grammar and key story are published in **`docs/guides/capability-bridge.md`**. The open questions are
answered as follows:

| # | Question | Answer |
|---|---|---|
| 1 | Compact JWS? | **No.** A JWS-shaped private format: three unpadded base64url segments, header exactly `{alg:"Ed25519", kid}`, no `typ`, no JOSE registry. `alg` is pinned; a verifier never honours a token-supplied algorithm. |
| 2 | Which claims may a bridge check? | The mandatory set is `v`, `aud`, `scope`, `module`, `kid`, `iat`/`exp`, `jti`, signature, key state and revocation. `sub`, `roles`, `kind`, `transport` and `sessionId` are **policy inputs** for the bridge's own route rules; they are not mandatory rejection predicates. `v` is the schema gate. |
| 3 | Is `keyIdRef` in the token? | **No.** It is the operator policy's stable **ring** id (also in `policyUpdate`); the token carries `kid`, the individual key. A bridge need not know `keyIdRef` to verify; it may compare the snapshot's value to its configured ring. |
| 4 | When does `retireKey` refuse? | **At the ack.** A token signed by the retired kid presented after that ack is refused even if its own `exp` is future; `notAfter`, when present, is an independent end. `overlapKey` is the window before retirement. An already-authenticated request may finish; the next request re-verifies. A `revoke` refuses its subject from the ack until `retainUntil`, at least 330 000 ms. |
| 5 | Is `controlAuth` verification required on the local arm? | **No — the spawned fd3/fd4 pipe is the authentication.** The host passes no control public key in env/argv/files; a bridge must not read `<userData>`. The **capability ring** keys arrive as `provisionKey` frames after the auth ack and are the verifier's keys. An **external** bridge has no host-owned pipe and **must** verify `controlAuth` with operator-provisioned control public keys. |
| 6 | `mode:'remote'` + capability? | **Supported.** It needs an enabled/approved entry, a non-empty `controlPublicKeys[]`, and for the external arm a `controlEndpoint` and non-empty `bridgePublicKeys[]`; the bridge presents `bridgeKid`/`bridgeSignature` at hello and verifies `controlAuth`. `capture` and the operator vault `auth` are forbidden beside the mode (no precedence). |
| 7 | Script or module? | **Script/process, never a module.** The local bridge is the host-spawned lifecycle command with fd3/fd4; the external bridge is the process listening on `controlEndpoint`. A module's `handler(args, invocation)` is the caller side and has no fd3/fd4/listen surface. |
| 8 | Closed refusal set? | Published in the guide's §7: the eight approval/start names, the service-door names, the control-channel failure vocabulary and the bridge's `401`, each with its layer and meaning. |

## What landed

- **`docs/guides/capability-bridge.md`** (new): encoding/canonical JSON/base64url, the closed claim table, the bounds, the
  strict 12-step verifier order, the worked shared vector (`CAP-1`, expired fixture), the policy digest, the fd3/fd4 and
  external control grammar (hello/auth/ack/snapshot/five ops/seq/resync/size), key distribution and rotation/revocation, the
  refusal set, and the script/module and remote answers.
- **`docs/guides/services.md` §8** and **`docs/guides/modules.md` §5** link the bridge page and state the spawn-pipe key model.
- **`scripts/release-foundation.mjs`** requires the new guide in the tarball.
- **`0.5.1`** is prepared (no wire, default or API change; a patch so the guide reaches an installed consumer).

## The gates

The `0.5.1` release reading is `strata/records/foundation-051-prepublish.md`: `npm test`, the typechecks, `build`, the demo
rebuild, `battery` and the foundation release check run on the final tree. The code is unchanged from the published 0.5.0
except the guide, its links, the release check's required list and the version.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"README.md","d":"D-621","why":"D-621: 0.5.1 prepared and the bridge contract named"},
{"path":"demo/pane-drag-demo/demo.mjs","d":"D-118","why":"D-118: rebuilt because the package version is a demo input"},
{"path":"docs/guides/capability-bridge.md","d":"D-621","why":"D-621: the published bridge contract"},
{"path":"docs/guides/modules.md","d":"D-621","why":"D-621: the module-author link and the script-vs-module sentence"},
{"path":"docs/guides/services.md","d":"D-621","why":"D-621: the operator link and the spawn-pipe key model"},
{"path":"package.json","d":"D-621","why":"D-621: the version moves to 0.5.1"},
{"path":"package-lock.json","d":"D-621","why":"D-621: the lock root version follows"},
{"path":"scripts/release-foundation.mjs","d":"D-621","why":"D-621: the new guide is a required tarball artifact"},
{"path":"strata/decisions.md","d":"D-621","why":"D-621: the FR-30 ruling"},
{"path":"strata/records/fr30-capability-bridge-contract.md","d":"D-621","why":"D-621: this record"}
]}
```
