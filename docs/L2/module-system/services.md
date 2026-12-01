# L2 — `module-system` (services): one declared capability, and the host owns every byte of egress

- **Layer:** L2 · **Module:** `module-system` · **Unit:** `modularity` · **Branch:** `main` · **Rev:** 2 — **THE IMPLEMENTER'S GUIDE AND THE README POINT HERE** (`D-350`): `docs/guides/modules.md` is the module author's guide (the manifest, the two ctxs and this capability with a worked call), and `README.md` carries a short Modules section. Rev 1 was **NEW: THE DECLARED SERVICE CAPABILITY** (`C-17`, `D-350`): a module names the external services it reaches and the host resolves them; this page fixes the declaration, the admission rules, the door's answer and the inverse, and `docs/L3/module-system/services.md` carries the structure.
- **Ceiling:** 150 lines (class max); replaced, never appended (D-1, D-2) · **Citations:** a site and never an offset (D-41)
- **Write scope:** `docs/L2/module-system/` and `tests/integration/module-system/` (brief §3); `src/**` is read-only at this layer and neither package is ever modified (D-3, D-5)
- **Status:** LANDED — the capability, its admission, the runtime and the battery are on the tree; the group and the client route are deferred by name, not implied.

## 1. The intent, and the one rule it fixes

**A PRODUCTION APP IS CONFIGURED TO CONNECT BY A MODULE CHANGE** (`D-350`, the user's words): the CAPABILITY lands once in the foundation, and every later connection is a manifest plus the module that carries it. **THE FOUNDATION-SIDE ACT IS THE INSTALL.**

- **The module never composes a URL.** `ctx.service(name)` names a DECLARED service; `request({method, path, body?})` gives a method, a path RELATIVE to the declared endpoint, and an optional text body. **There is no URL position in the surface**, so the endpoint reachable at run time is the one the operator reviewed in the manifest (`C-17`).
- **The host resolves, joins, bounds and aborts.** It owns the timeout, refuses a redirect, bounds the body and aborts on withdraw — the module owns the intent and the answer, never the connection.

## 2. The declaration — `capabilities.services[]`

| Member | Type | What admission does with it |
|---|---|---|
| `name` | `string` | lowercase, no `.` or `:` (the module's own namespace); **a duplicate is one refusal naming it** (`D-129`) |
| `endpoint` | `string` | must parse, must be `http:` or `https:`, must have a host — `service-malformed` / `service-endpoint-refused` |
| `methods` | `ServiceMethod[]` | a SUBTRACTION from the closed `GET`/`POST`/`PUT`/`PATCH`/`DELETE`/`HEAD`; a method outside it is `service-malformed` |

- **THE THREE ADMISSION REFUSALS ARE VALUES NAMING THEIR SUBJECT** (`D-105`): `service-malformed` (no name, a bad name, an unparseable endpoint, a duplicate, a method outside the set) and `service-endpoint-refused` (a scheme or host the door will not reach). They stand in `admitServices`, beside `admitSource`/`admitDeclaration`, and run at install before any activation.
- **The table is rebuilt from the manifest at activation**, not from the call: a declaration admission would refuse is skipped there too, so a hand-written profile cannot smuggle an endpoint past the install gate — the name simply does not resolve (`service-unknown`).

## 3. The door — `MainHalfCtx.service(name)`

- **The fifth main key** (`D-350`): `service(name: string): ServiceHandle`, where `ServiceHandle` has one member, `request(request: ServiceRequest): Promise<ServiceAnswer>`. The client half is untouched: egress belongs where the store and the process are, and the client's route over the channel is a later slice (named, not implied).
- **The closed method set** is `ServiceMethod`'s six; a method outside it is `service-malformed`, and one outside the declaration is `service-method-refused` (subject `name:method`).
- **The path rule**: a path is relative, cannot start `//`, cannot carry a scheme, and after `new URL(path, endpoint)` its **origin must equal the declared endpoint's**. Anything else is `service-path-refused`. **No redirect is followed** — a 3xx is `service-unreachable` naming the status, so a declaration can never be redirected into a second host.
- **The bounds** (`serviceTable`'s constants): one timeout of **10 000 ms** (`service-timeout`) and an answer body of **1 048 576 characters** (`service-body-refused`). A 2xx, 4xx or 5xx is the **answered** arm — `{status:'answered', code, body}` — because a non-2xx is the caller's to read, never the host's to judge.
- **A name the manifest does not carry** answers `service-unknown` at the call; the request never reaches the network.

## 4. The inverse

**ONE ABORTER PER ACTIVATION, AND WITHDRAW RUNS IT FIRST** (`S-23` at this door): the activation's `ServiceTable` owns the controller, `withdraw` calls `abort()` before the store teardown, an in-flight request answers `service-aborted`, and a later call on the withdrawn table refuses before any egress. The table rides the `ActiveRecord`, so the inverse is the record's and no second registry exists.

## 5. What this does not buy, said plainly

- **Not a sandbox.** A module's source is trusted-equivalent to `code` (`module`+`code` gate the install), and an **undeclared** `fetch` remains possible. The manifest review is the control, exactly as it is for code; no token scan of network forms is attempted, because a token scan is not a sandbox.
- **No seventh gate group** in this landing: the capability is reachable only from an entry, which `module`+`code` already gate, so a dedicated `service` group is a **policy refinement deferred with its reason** — the six group ids are the roster's shape, and a seventh row is a UI/group-domain pass of its own.
- **No client door**: `ClientHalfCtx` keeps its five keys. The wire route (a channel-executed service request) is the next slice if a realm half needs one.

## 6. The battery — `tests/integration/module-system/services.test.ts`

- **`SV-1`** a declared service answers through the host (the 2xx, the body); **`SV-2`** the declaration is the method allow-list, and a method outside the closed set is malformed; **`SV-3`** an undeclared name is `service-unknown`; **`SV-4`** a host-spelled path and an absolute URL are `service-path-refused`; **`SV-5`** a redirect is refused naming its status; **`SV-6`** admission's six refusals by name; **`SV-7`** the inverse aborts an in-flight request and a later call; **`SV-8`** the ctx door through a real `activate`, its handle working, and `withdraw` aborting the table it came from.

## 7. Assumptions, each with the alternative it rejected

- **`ASM-MS-S1` — `http:`/`https:` only, text bodies only.** Rejected: sockets or child processes in this slice (each is a different lifecycle and a different bound).
- **`ASM-MS-S2` — the declaration is the allow-list and no URL position exists.** Rejected: a `fetch(url)` door, which would make the manifest's review a suggestion.
- **`ASM-MS-S3` — no redirects.** Rejected: following them, which would let a declared endpoint hand the connection to an undeclared one.
- **`ASM-MS-S4` — one aborter per activation, aborted first at withdraw.** Rejected: per-request controllers only, which would leave nothing for the module's inverse to stop.

```boundary-declared
{"unit":"modularity","layer":"L2","module":"module-system","writes":[{"path":"docs/L2/module-system/services.md","d":"D-350","why":"rev 2 - the guide and the README point here"},{"path":"docs/guides/modules.md","d":"D-350","why":"NEW - the module implementer's guide: the manifest, the two ctxs, the declared service with a worked call, and the refusals"},{"path":"README.md","d":"D-350","why":"a Modules section: the manifest, the declared services and where the guide and design live"}]}
```
