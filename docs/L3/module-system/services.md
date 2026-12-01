# L3 — `module-system` (services): the table, the three bounds, and the inverse

- **Layer:** L3 · **Module:** `module-system` · **Unit:** `modularity` · **Branch:** `main` · **Rev:** 1 — **NEW: THE SERVICE RUNTIME'S STRUCTURE AND SIGNATURES** (`C-17`, `D-350`): `src/main/modules/services.ts`, its exports, the request's pseudocode and the five guardrails; `docs/L2/module-system/services.md` owns the contract.
- **Inputs:** `docs/L2/module-system/services.md` §1–§6; `src/shared/module-contract.ts` (`MainHalfCtx`, `ServiceRequest`, `ServiceAnswer`, `ServiceHandle`); `src/shared/types.ts` (`ModuleServiceDeclaration`, `ServiceMethod`, `SERVICE_METHODS`)
- **Ceiling:** 150 lines (class max); replaced, never appended (D-1, D-2) · **Citations:** a site and never an offset (D-41)
- **Write scope:** `docs/L3/module-system/` (brief §3); `src/**` is read-only at this layer (D-3)
- **Status:** LANDED — the table, the door and the inverse are on the tree; the guardrails below are the code's own.

## 1. The declared surface — `src/main/modules/services.ts`

| Name | Kind | What it is |
|---|---|---|
| `ServiceTable` | type | one activation's table: `names`, `handle(name)`, `abort()` |
| `serviceTable(capabilities)` | function | builds the table from the MANIFEST — a declaration admission would refuse is skipped, so the name does not resolve |
| `declaredServices(capabilities)` | function | the manifest's `services` array, or `[]` |
| `SERVICE_TIMEOUT_MS` | const | `10_000` — the one timeout, stated once |
| `SERVICE_BODY_LIMIT` | const | `1_048_576` — the answer body's bound, in characters |

- **THE TABLE IS THE MANIFEST'S, NOT THE CALL'S.** `resolved` is a `Map<name, {endpoint, methods}>` built once per activation; `handle(name)` closes over the same aborter and resolves nothing at request time. `abort()` is idempotent and total.
- **THE CONTRACT SHAPES ARE `module-contract.ts`'s AND ARE NOT RE-SPELLED HERE.** `ServiceRequest` is `{method, path, body?}`; `ServiceAnswer` is `{status:'answered', code, body}` or `Refusal`; `ServiceHandle` is `{request}`.

## 2. The request, in pseudocode

```
request(request):
  held = resolved.get(name)                    # absent -> service-unknown
  if aborted            -> service-aborted
  if method not in SERVICE_METHODS -> service-malformed
  if method not in held.methods    -> service-method-refused
  if path empty, begins "//", or carries a scheme -> service-path-refused
  url = new URL(path, held.endpoint)
  if url.origin != held.endpoint.origin -> service-path-refused
  signal = AbortSignal.any([controller.signal, AbortSignal.timeout(TIMEOUT)])
  response = fetch(url, {method, body?, signal, redirect:'manual'})
  if 3xx -> service-unreachable (naming the status)
  text = response.text(); if text.length > BODY_LIMIT -> service-body-refused
  return { status:'answered', code: response.status, body: text }
  catch -> aborted ? service-aborted : timeout ? service-timeout : service-unreachable
```

## 3. Where the door is wired

- **`activation.ts`** builds the table BEFORE the entry runs (`const services = serviceTable(manifest.capabilities)`), hands `service: (name) => services.handle(name)` as the ctx's fifth member, and carries the table on the `ActiveRecord`.
- **`withdraw`** calls `record.services.abort()` **first**, then the store-side inverses. A withdrawal therefore stops egress before the entries go.
- **`admission.ts`** exports `admitServices` and `index.ts` runs it in the install check list, after `admitSource` and before `admitDeclaration` — so a refused declaration stops the module at the door, with its subject named.

## 4. The guardrails

- **`SV-G1` — NO URL POSITION.** The call takes a name, a method and a relative path; the URL is composed by the host from the manifest. A surface with a URL argument would make the manifest's review a suggestion.
- **`SV-G2` — THE ORIGIN IS CHECKED AFTER THE JOIN.** `new URL(path, endpoint)` is where a `//host` or a scheme would escape, so the origin equality is read on the JOINED value and never on the string.
- **`SV-G3` — NO REDIRECT IS FOLLOWED.** `redirect:'manual'` and a 3xx answered as `service-unreachable`; a redirect is how a declared endpoint would hand the connection to an undeclared one.
- **`SV-G4` — EVERY BOUND IS A NAME.** The timeout, the body bound, the method set and the origin are constants or closed sets, each answering a refusal that names it (`D-105`).
- **`SV-G5` — ONE ABORTER, ONE INVERSE.** The controller is the activation's, aborted first at withdraw; a request cannot outlive the module that raised it, and a later call refuses before any egress.

```boundary-declared
{"unit":"modularity","layer":"L3","module":"module-system","writes":[{"path":"docs/L3/module-system/services.md","d":"D-350","why":"NEW - the service runtime's structure: the table, the request's pseudocode, the wiring and the five guardrails"},{"path":"src/main/modules/services.ts","d":"D-350","why":"NEW - the service table, the three bounds and the inverse","by":"L4"},{"path":"src/shared/types.ts","d":"D-350","why":"ModuleServiceDeclaration, ServiceMethod and SERVICE_METHODS; capabilities.services","by":"L4"},{"path":"src/shared/module-contract.ts","d":"D-350","why":"ServiceRequest/ServiceAnswer/ServiceHandle, the nine refusals, and the ctx's fifth key","by":"L4"},{"path":"src/main/modules/admission.ts","d":"D-350","why":"admitServices and its three refusals","by":"L4"},{"path":"src/main/modules/activation.ts","d":"D-350","why":"the table is built before the entry, the ctx hands it, the record carries it, and withdraw aborts it first","by":"L4"},{"path":"src/main/modules/index.ts","d":"D-350","why":"admitServices runs in the install check list","by":"L4"},{"path":"tests/integration/module-system/services.test.ts","d":"D-350","why":"NEW - SV-1..SV-8: the declared service door, its bounds, its inverse and the ctx wiring","by":"L4"},{"path":"tests/integration/module-system/executor.test.ts","d":"D-350","why":"the ctx-probe row reads five keys","by":"L4"},{"path":"tests/unit/module-system/executor.test.ts","d":"D-350","why":"MS-2's ctx set reads five keys","by":"L4"},{"path":"demo/pane-drag-demo/demo.mjs","d":"D-350","why":"the build product is regenerated after the shared contract and types moved (D-118)","by":"L4"}]}
```
