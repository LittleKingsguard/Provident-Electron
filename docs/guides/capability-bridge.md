# Host-capability bridges — the published contract

**Who this is for.** The author of a **service bridge**: the process on the far side of a service declared
`auth: 'host-capability'` (FR-FOUNDATION-01). It verifies the host's per-request Ed25519 capability and speaks the
authenticated control channel. The operator's side is `docs/guides/services.md` §8; the caller's side is
`docs/guides/modules.md` §5.

**Status.** This page publishes the contract that `provident-electron@0.5.0` implemented. It adds no wire format: every
rule below is the shipped one. **It is not RFC 7515 compact JWS** — it has the same three-segment shape and nothing else
from JOSE. Do not feed it to a JOSE library's default acceptance rules.

## 1. The three facts a bridge needs

| Question | Answer |
|---|---|
| What bytes do I verify? | `base64url-no-pad(canonicalJson(header)) + "." + base64url-no-pad(canonicalJson(claims))`; the Ed25519 signature is over the UTF-8 bytes of that string. The token is that string `+ "." + base64url-no-pad(signature)`. |
| Where do the verifying keys come from? | The **capability ring** arrives as `provisionKey` frames on the control channel. On a **spawned** bridge the fd3/fd4 pipe is the authentication and no control key is read from the environment, argv or `<userData>`; on an **external** bridge the operator provisions the control public keys out of band so the bridge can verify `controlAuth`. |
| What do I read and write? | Read JSON lines on **fd3**, write JSON lines (acks) on **fd4**; both are OS-private spawned descriptors. An external bridge uses the operator's loopback `controlEndpoint` socket instead. The grammar is §5. |

## 2. The capability encoding

### 2.1 Canonical JSON

Object keys sorted, compact separators, UTF-8, no whitespace, `undefined` members dropped, non-finite numbers refused.
Strings are JSON strings; no lone surrogates. The host's serializer is `canonicalJson` in `src/shared/capability.ts`; the
published shared vector (§4) is the byte-for-byte conformance fixture.

### 2.2 base64url

RFC 4648 §5 alphabet `A–Z a–z 0–9 - _`, **no padding** and no `+`/`/`. A verifier must reject a segment carrying `=` or a
non-alphabet character: padding is a second spelling of the same bytes and must not be accepted. The signature segment of a
64-byte Ed25519 signature is 86 characters.

### 2.3 Header and claims

The header is the closed object:

```json
{"alg":"Ed25519","kid":"kid-vector-1"}
```

The claims are the closed object:

| Claim | Type | Meaning |
|---|---|---|
| `v` | integer `1` | the capability schema version; any other value is refused |
| `aud` | string 1..128 | the service audience, equal to the operator snapshot's `audience` |
| `scope` | string 1..128 | the service scope, equal to the operator snapshot's `scope` |
| `sub` | string 1..128 | an opaque, stable principal id (a hashed window identity or an agent-token record id); never a session id, never displayed |
| `module` | string `^[a-z][a-z0-9-]{0,63}$` | the calling module; equals `X-Provident-Module` and is in the snapshot's `allowedModules` |
| `roles` | array of unique `guest`/`user`/`admin` | the **builtin** role set; a human is non-empty (`["guest"]` when no builtin was held), an agent is `[]`; module roles are never signed |
| `kind` | `"human"` \| `"agent"` | the caller class |
| `transport` | `"stdio"` \| `"http"` \| `"window"` | the trusted delivery origin; `window` is an origin, not a network transport |
| `sessionId` | string, optional | the live window session; present only for a session-origin caller |
| `iat` | integer ms | issued-at |
| `exp` | integer ms | expiry |
| `jti` | 32 lowercase hex | one-use token id |
| `kid` | string | the ring key, equal to `header.kid` |

`aud`, `scope`, `sub` and `sessionId` are 1..128 characters; `sessionId` matches
`^[A-Za-z0-9._:-]{1,128}$`. The `roles` array is a **set**: a verifier must not require a particular order or reject an
unknown order; the host emits `guest`, `user`, `admin` order. There are no other claims and no other header members.

### 2.4 Bounds (contract values)

| Bound | Value | Refusal |
|---|---|---|
| maximum lifetime | `exp - iat <= 300000` ms | `ttl` |
| positive lifetime | `exp > iat` | `exp<=iat` |
| expiry | `exp > now` **strict** | `expired` |
| future issue time | `iat <= now + 30000` ms | `iat-skew` |
| old issue time | accepted until `exp`; an old `iat` is not a skew failure | — |
| raw token | `<= 8192` UTF-8 bytes, measured before decode | size refusal (bridge 401) |
| control frame | `<= 65536` UTF-8 bytes, measured before JSON parse | `control-oversize` |

`iat` and `exp` are integer Unix epoch **milliseconds**. The effective maximum validity from first observation is
330 000 ms (`iat` may be up to 30 s ahead and the lifetime up to 300 s).

## 3. Verification order (the strict sequence)

A bridge must perform these in order and refuse on the first failure. The order matters: size before decode; key before
signature; audience/scope against the **operator's** snapshot, never against the token's self-asserted values.

1. **Size**: raw token UTF-8 bytes `<= 8192` (the `Authorization: Bearer ` prefix and header name excluded).
2. **Shape**: three non-empty segments separated by dots; each segment matches the unpadded base64url alphabet; the
   signature is 86 characters.
3. **Parse** the header and claims as canonical JSON. Reject duplicate keys, unknown keys, malformed types, lone
   surrogates and non-finite numbers. `JSON.parse` alone does not reject duplicate keys; use a parser or pre-scan that does.
4. **Header**: exactly `{alg:"Ed25519", kid}`; `alg` is pinned (never honour a token-supplied algorithm); `header.kid ===
   claims.kid`.
5. **Version**: `v === 1`.
6. **Key**: the `kid` exists in the provisioned ring, is within `notBefore`/`notAfter`, not retired, and not past an
   `overlapUntil` end.
7. **Signature**: Ed25519 `verify` over the exact UTF-8 signing input against the key's SPKI public PEM.
8. **Audience/scope**: `claims.aud` equals the operator snapshot's `audience`; `claims.scope` equals its `scope`. These
   are the bridge's configured values, not values echoed from the token.
9. **Module**: `claims.module` equals `X-Provident-Module` and is in the snapshot's `allowedModules`.
10. **Time**: `0 < exp - iat <= 300000`, `exp > now` strict, `iat <= now + 30000`; an old `iat` stands.
11. **Replay/revocation**: `jti` is 32 lowercase hex and has not been seen before its `exp`; the subject is not revoked
    (`sub`, `sessionId`, `module` or `jti`), and the revocation is within its `retainUntil`.
12. **Invoke**: only after all of the above. A refusal is `401`; do not call the engine.

`sub`, `roles`, `kind`, `transport` and `sessionId` are **policy inputs**, not mandatory rejection predicates: a bridge may
use them for its own route policy (guest read-only, window-session-required, role-gated operations), but it must not reject
a token merely for carrying a role or kind it does not itself use. `v` is the schema gate; a future incompatible claim set
bumps it.

## 4. Worked example (the published shared vector)

This is the canonical shared vector, also embedded as `CAP-1` in `tests/unit/capability.test.ts`. **It is a fixture, not a
credential**: `iat`/`exp` are 2026-01-01, so it is **expired** and cannot be replayed as a live token. Its key is a
throwaway test key; the private half is not published.

Header canonical JSON:

```json
{"alg":"Ed25519","kid":"kid-vector-1"}
```

Claims canonical JSON:

```json
{"aud":"emerald-gnosis","exp":1767225900000,"iat":1767225600000,"jti":"0123456789abcdef0123456789abcdef","kid":"kid-vector-1","kind":"human","module":"emerald-editor","roles":["admin"],"scope":"emerald-store:gnosis","sessionId":"session-vector-1","sub":"principal-vector-1","transport":"window","v":1}
```

Base64url segments and signing input:

```text
header   eyJhbGciOiJFZDI1NTE5Iiwia2lkIjoia2lkLXZlY3Rvci0xIn0
payload  eyJhdWQiOiJlbWVyYWxkLWdub3NpcyIsImV4cCI6MTc2NzIyNTkwMDAwMCwiaWF0IjoxNzY3MjI1NjAwMDAwLCJqdGkiOiIwMTIzNDU2Nzg5YWJjZGVmMDEyMzQ1Njc4OWFiY2RlZiIsImtpZCI6ImtpZC12ZWN0b3ItMSIsImtpbmQiOiJodW1hbiIsIm1vZHVsZSI6ImVtZXJhbGQtZWRpdG9yIiwicm9sZXMiOlsiYWRtaW4iXSwic2NvcGUiOiJlbWVyYWxkLXN0b3JlOmdub3NpcyIsInNlc3Npb25JZCI6InNlc3Npb24tdmVjdG9yLTEiLCJzdWIiOiJwcmluY2lwYWwtdmVjdG9yLTEiLCJ0cmFuc3BvcnQiOiJ3aW5kb3ciLCJ2IjoxfQ
signature Jyh9IjvYbUE81kdA6GgEY-S8MZGYGqubHFdlgH9nDaqpkEk_YT_h7fb9h9sqvLN8DdWjZgqrYk_pNci1-sMwBA
```

The token is `header.payload.signature` joined by one dot:

```text
eyJhbGciOiJFZDI1NTE5Iiwia2lkIjoia2lkLXZlY3Rvci0xIn0.eyJhdWQiOiJlbWVyYWxkLWdub3NpcyIsImV4cCI6MTc2NzIyNTkwMDAwMCwiaWF0IjoxNzY3MjI1NjAwMDAwLCJqdGkiOiIwMTIzNDU2Nzg5YWJjZGVmMDEyMzQ1Njc4OWFiY2RlZiIsImtpZCI6ImtpZC12ZWN0b3ItMSIsImtpbmQiOiJodW1hbiIsIm1vZHVsZSI6ImVtZXJhbGQtZWRpdG9yIiwicm9sZXMiOlsiYWRtaW4iXSwic2NvcGUiOiJlbWVyYWxkLXN0b3JlOmdub3NpcyIsInNlc3Npb25JZCI6InNlc3Npb24tdmVjdG9yLTEiLCJzdWIiOiJwcmluY2lwYWwtdmVjdG9yLTEiLCJ0cmFuc3BvcnQiOiJ3aW5kb3ciLCJ2IjoxfQ.Jyh9IjvYbUE81kdA6GgEY-S8MZGYGqubHFdlgH9nDaqpkEk_YT_h7fb9h9sqvLN8DdWjZgqrYk_pNci1-sMwBA
```

Verification key (SPKI PEM):

```text
-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEAPlhCJJP3E/y2+J6ygo/CyOqbMm9q8nsqcUoX2YrA/X8=
-----END PUBLIC KEY-----
```

The policy vector and its digest (the `policyUpdate` value):

```json
{"allowedModules":["emerald-editor","emerald-intelligence","emerald-refactor","emerald-tests"],"audience":"emerald-gnosis","keyIdRef":"ring-vector-1","scope":"emerald-store:gnosis"}
```

```text
sha256(canonical JSON) = 26e4f6b2fe14ead412790b5554ca152490b457adae6f835e686b80ab0475229e
```

A Node recipe (the same bytes `CAP-1` verifies; the time check will reject the expired vector, so pass the vector's own
`now` when reproducing the signature only):

```js
import { createHash, createPublicKey, verify } from 'node:crypto'

const TOKEN = '…the token above…'
const PEM = `…the SPKI PEM above…`
const AUD = 'emerald-gnosis'
const SCOPE = 'emerald-store:gnosis'
const B64 = /^(?:[A-Za-z0-9_-]{4})*(?:[A-Za-z0-9_-]{2,3})?$/

if (Buffer.byteLength(TOKEN, 'utf8') > 8192) throw new Error('size')
const [h, p, s] = TOKEN.split('.')
if (h === undefined || p === undefined || s === undefined) throw new Error('shape')
for (const part of [h, p, s]) if (!B64.test(part) || part.includes('=')) throw new Error('base64url')
const header = JSON.parse(Buffer.from(h, 'base64url').toString('utf8'))
const claims = JSON.parse(Buffer.from(p, 'base64url').toString('utf8'))
if (header.alg !== 'Ed25519' || header.kid !== claims.kid || claims.v !== 1) throw new Error('header')
const key = createPublicKey(PEM) // in production: the ring key selected by claims.kid
if (!verify(null, Buffer.from(`${h}.${p}`, 'utf8'), key, Buffer.from(s, 'base64url'))) throw new Error('signature')
if (claims.aud !== AUD || claims.scope !== SCOPE) throw new Error('audience')
if (claims.module !== 'emerald-editor') throw new Error('module')
if (!(claims.exp > claims.iat && claims.exp - claims.iat <= 300000)) throw new Error('ttl')
```

## 5. The control channel

### 5.1 Transports

| Arm | Read | Write | Authentication |
|---|---|---|---|
| **spawned** (`mode:'local'`) | fd3 | fd4 | the OS-private spawned descriptors; the host writes fd3 and reads fd4, the bridge reads fd3 and writes fd4; stdout/stderr are log-only pipes |
| **external** (`mode:'remote'`) | the loopback socket at `_control.<service>.controlEndpoint` | the same socket | mutual: the bridge presents `bridgeKid`/`bridgeSignature`; the host verifies against `bridgePublicKeys[]`; the bridge verifies the host's `controlAuth` against operator-provisioned control public keys |

Every frame is one UTF-8 JSON line terminated by `\n`. The line bound is **65 536 bytes** (exact accepted, +1 refused with
`control-oversize`); a line over the bound closes the channel. Control frames never share a stream with stdout/stderr.

### 5.2 Handshake

1. The bridge sends `controlHello`:

```json
{"op":"controlHello","connNonce":"<32 lowercase hex>"}
```

   On the external arm it also sends `{"bridgeKid":"…","bridgeSignature":"…"}`, where the signature is Ed25519 over the
   UTF-8 string `provident-control-hello.<service>.<connNonce>`, base64url-no-pad, using the operator-provisioned bridge
   private key. The host refuses an unknown/expired `bridgeKid` or a bad signature before sending any key or revocation
   state.
2. The host sends `controlAuth` as sequence **1**:

```json
{"seq":1,"op":"controlAuth","capability":"<control capability token>"}
```

3. The bridge verifies the control capability (external arm **must**; local arm may verify if it holds the keys, but the
   pipe is the authentication — see §6) and acks:

```json
{"seq":1,"applied":true}
```

   `applied:false` carries `error` and the host closes the connection; the bridge must not continue.
4. Only after the auth ack does the host send the snapshot, one frame at a time, each acked before the next:
   `policyUpdate`, then one `provisionKey` per live ring key, then every retained `revoke`. A missing/duplicate/gapped
   `seq` is a resync.

The control capability is the same encoding as a capability token, with this closed claim set:

| Claim | Value |
|---|---|
| `v` | `1` |
| `typ` | `"control"` |
| `aud` | `"provident-control"` |
| `scope` | `"service-control"` |
| `sub` | `"host"` |
| `connNonce` | 32 lowercase hex, equal to the one in `controlHello` |
| `iat`, `exp` | integer ms; the same TTL/skew predicates |
| `jti` | 32 lowercase hex, single-use |
| `kid` | the control key id, equal to `header.kid` |

Verify `alg:"Ed25519"`, the control key is active, the signature over the exact signing input, the nonce, the time
predicates, and the single-use `jti`. A failure is `control-auth-unavailable:<reason>` (host) or `401` (bridge).

### 5.3 Snapshot and live operations

All frames are host→bridge and carry a monotonic `seq` (the next after `controlAuth`). The bridge acks each with
`{"seq":<n>,"applied":true|false,"error":"…"?}`. `applied` is a boolean; `error` is a non-empty string when present.

| Op | Fields |
|---|---|
| `policyUpdate` | `policyDigest`, `audience`, `scope`, `allowedModules[]`, `keyIdRef` |
| `provisionKey` | `kid`, `alg:"Ed25519"`, `publicKey` (SPKI PEM), `notBefore` (ISO-8601 UTC), `notAfter?` |
| `overlapKey` | `kid`, `overlapUntil` (ISO-8601 UTC) |
| `retireKey` | `kid` |
| `revoke` | `subject:{kind:"principal"|"session"|"module"|"jti",value}`, `at` (ISO), `retainUntil` (ISO), `reason?` |

`seq` starts at 1 for `controlAuth`; a duplicate ack for the same `seq` and body is idempotent; an ack for a `seq` the host
never sent, a gap, or an out-of-order ack is a **resync**: close the connection, re-spawn/reconnect, issue a fresh
`controlHello`/nonce/`controlAuth`, and resend the full snapshot. A new connection never reuses a nonce or a `controlAuth`.

`applied:false` obliges the host to fail closed: close the channel and refuse the service; a bridge returning `false` must
not pretend the state changed. A bridge must not accept a `provisionKey`/`overlapKey`/`retireKey`/`revoke` until the preceding
frame is acked.

### 5.4 Failure vocabulary

| Name | Meaning / disposition |
|---|---|
| `control-hello-timeout` | no hello within the host's bound; close |
| `control-auth-timeout` | no ack for `controlAuth`; close |
| `control-hello-duplicate` | a second hello on one connection; close |
| `control-hello-malformed` | bad/missing `connNonce`; close |
| `control-bridge-unauthenticated` | external hello identity failed; close before state |
| `control-malformed` | unparseable frame or a frame that is neither hello nor ack; close |
| `control-oversize` | line over 65 536 bytes; close, resync |
| `control-resync-required` | ack gap/out-of-order; close, resync |
| `control-auth-unavailable:<reason>` | the host cannot sign `controlAuth` (no control key); start fails |
| `control-auth-refused:<reason>` | the bridge refused `controlAuth`; close |
| `control-pipe-closed` / `control-socket-closed` / `control-closed` | transport closed; start/refuse or stop |

## 6. Keys, `keyIdRef`, rotation and revocation

### 6.1 Where the keys come from

- **Spawned bridge (`mode:'local'`)**: the fd3/fd4 descriptors are created by the host and are OS-private; **the pipe is the
  authentication**. The host does not pass `controlPublicKeys[]` in the environment, argv or a file, and a bridge must not
  read `<userData>/provident-services.json` to find them. `controlAuth` is still sent for wire uniformity; a local bridge
  may verify it if it chooses, but it is not required to. The **capability ring** keys arrive as `provisionKey` frames after
  the auth ack; those are the keys it verifies requests with. This is the answer to the "where does the key come from"
  question: **the same authenticated snapshot that carries the policy**, not a spawn secret.
- **External bridge (`mode:'remote'`)**: the operator provisions the bridge out of band with the control public keys (the
  public halves of the same `_control.<service>.controlPublicKeys[]`), because there is no host-owned pipe. The bridge
  **must** verify `controlAuth` against them. The host verifies the bridge's hello identity against
  `_control.<service>.bridgePublicKeys[]`; both directions are required on this arm.

### 6.2 `keyIdRef`

`keyIdRef` is **not a token claim**. It is the stable **ring** id in the operator policy and in `policyUpdate`; the token
carries `kid`, the individual key. A bridge does not need to know `keyIdRef` to verify; if it is configured with an expected
ring id, it may compare `policyUpdate.keyIdRef` to it and refuse a mismatch. A kid rotation inside the ring does not change
`keyIdRef` and requires no operator re-approval.

### 6.3 Rotation, overlap, retirement, revocation

- `provisionKey` adds a kid and its public PEM with `notBefore` (and optional `notAfter`). The host issues with the newest
  live key; older keys stay verifiable until their overlap ends.
- `overlapKey` sets the old kid's `overlapUntil`; the bridge keeps verifying it until that instant.
- `retireKey` removes the kid **at the ack**: a token signed by that kid presented after the `retireKey` ack is refused
  (`401`), even if its own `exp` is still in the future. A request already authenticated before the ack may finish; the next
  request is re-verified. `notAfter`, if present, is an independent end.
- `revoke` refuses the matching subject from the ack until `retainUntil`; map `principal`→`sub`, `session`→`sessionId`,
  `module`→`module`, `jti`→`jti`. Retain at least 330 000 ms (`MAX_CAPABILITY_TTL_MS + MAX_CLOCK_SKEW_MS`); do not evict an
  unexpired revocation.
- The `jti` cache rejects a replayed token until its `exp`; a token whose `jti` is revoked is refused even before `exp`.

**A2/A3 in one sentence:** after the rotation/revocation ack, the **next** token is signed by the new kid / carries the new
subject and verifies, while a token under the retired kid or revoked subject is refused — no host restart, no
re-approval, no app rebuild.

## 7. The refusal set

A bridge maps the wire's **401** to unauthenticated. Host-side names by layer (a consumer can distinguish unauthenticated,
not permitted and misconfigured):

**Approval / start (host; `state: approval-required` or a start refusal):** `policy-request`, `policy-malformed`,
`policy-missing`, `policy-digest`, `module-not-allowed`, `policy-mismatch`, `control-key`, `control-endpoint`,
`capability-service-conflict`, `capability-control-unavailable`. The host log/event name for a refused capability start is
`service-capability-refused`; a start that fails after approval answers the door with `service-start-failed`.

**Service door (module's `ctx.service`):** `service-invocation-required` (no live handle), `service-auth-unavailable` (the
token could not be signed), `service-approval-required`, `service-disabled`, `service-not-ready`, `service-exited`,
`service-unreachable`, `service-method-refused`, `service-path-refused`, `service-timeout`, `service-body-refused`,
`service-aborted`, `service-unknown`.

**Control channel:** §5.4's closed list.

**Bridge:** `401` for any capability failure (size, shape, header, key, signature, audience/scope, module, time, `jti`,
revocation). A non-2xx other than 401 is the bridge's own HTTP answer and the module's to read.

## 8. Script or module; `mode:'remote'`

**A bridge is a host-spawned script for the local arm, or an external process listening on `controlEndpoint`; it is never a
module.** A module's `handler(args, invocation)` is the **caller-side** form (it calls `ctx.service`); a module has no
inherited fd3/fd4 and no listen surface, so it cannot be the control-channel endpoint. The local declaration therefore
needs a `lifecycle` whose command is the bridge; the external declaration is `mode:'remote'` with `controlEndpoint` and
`bridgePublicKeys[]`.

**`mode:'remote'` + `auth:'host-capability'` is supported.** It requires the operator entry enabled/approved, a non-empty
`controlPublicKeys[]`, and for the external arm a `controlEndpoint` and a non-empty `bridgePublicKeys[]`; otherwise the
service is `approval-required` with `control-key` / `control-endpoint`. `capture` and the operator's vault `auth` are
**mutually exclusive** with the capability mode (admission refuses the conflict; there is no precedence), so a remote
capability service has neither. The external bridge presents `bridgeKid`/`bridgeSignature` at `controlHello` and verifies
the host's `controlAuth` as §5/§6 describe.
