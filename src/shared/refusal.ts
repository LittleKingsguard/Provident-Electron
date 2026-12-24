// src/shared/refusal.ts — **THE REFUSAL VOCABULARY, ALONE IN A PURE FILE** (`D-105`, `D-632`).
//
// WHY IT MOVED. The Astral–Firmament parity census (`astral-contracts.ts`) publishes ports and records whose answers are
// refusals, and `scripts/check-published-types.mjs` refuses a published declaration that reaches `provident-ssr`,
// `provident-storeroom` or `package.json`. `module-contract.ts` imports all three, so the value and its closed name union
// live here — a file with NO import at all — and `module-contract.ts` RE-EXPORTS both, so every reader bound to that path
// keeps its binding and no second copy exists (`D-351`'s rule).
//
// THE UNION IS CLOSED AND ITS NAMES ARE A LITERAL: a door answers one of them or it does not refuse. The names added below
// the original block are the parity set's (D-633); each names the arm that answers it, never a numeric code (`ASM-MS-3`).

/** Every refusal is a VALUE carrying its SUBJECT; no numeric code stands beside it (`D-105`, `ASM-MS-3`). */
export interface Refusal {
  readonly status: 'refused'
  readonly reason: RefusalName
  readonly subject: string
  readonly message: string
}

export type RefusalName =
  | 'host-api-token'
  | 'declaration-overstated'
  | 'foundation-tool'
  | 'declaration-undeclared'
  /** THE DOOR's two (`L2` §11): a name no standing record publishes, and a body that threw. */
  | 'tool-unknown'
  | 'handler-threw'
  /** THE SERVICE DOOR's (`C-17`, `D-350`): admission's three and the runtime's six, each naming its subject. */
  | 'service-malformed'
  | 'service-endpoint-refused'
  | 'service-unknown'
  | 'service-method-refused'
  | 'service-path-refused'
  | 'service-timeout'
  | 'service-aborted'
  | 'service-unreachable'
  | 'service-body-refused'
  /** **THE SERVICE LIFECYCLE'S** (`D-599`, FR-25): admission's one, and the supervisor's states as named answers. */
  | 'service-lifecycle-malformed'
  | 'service-config-malformed'
  | 'service-not-ready'
  | 'service-start-failed'
  | 'service-exited'
  | 'service-port-unavailable'
  | 'service-check-failed'
  | 'service-auth-unavailable'
  | 'service-invocation-required'
  | 'service-approval-required'
  | 'service-disabled'
  | 'entry-malformed'
  /** **THE BROKER'S ADMISSION** (Stage 0, `D-366`/`D-367`): a request must name a declared tool; a constraint row is
   *  one edge, its id unique, its own handles declared, a foreign handle required, and no cycle across the graph. */
  | 'request-malformed'
  | 'request-undeclared'
  | 'constraint-malformed'
  | 'constraint-duplicate'
  | 'constraint-unknown'
  | 'constraint-unrequired'
  | 'constraint-cycle'
  | 'constraint-ambiguous'
  /** **THE STORE-CONSTRAINT SCOPE'S TWO** (`D-466`): a pair outside the caller's own data, and a pair id in a
   *  foundation-owned handle namespace (`module:` listener handles, `family-` host repairs). */
  | 'constraint-foreign'
  | 'constraint-id-refused'
  /** **A MAIN HALF'S LISTENER VERB** (`D-467`): listener registration is the declaration path (`capabilities.listeners`
   *  or `ctx.declare`), never a store `listen`/`register` from a module body. */
  | 'listener-declaration-required'
  /** **THE DECLARED-ADDRESS SCOPE** (`D-468`): a store address outside the module's own or its dependencies' declared
   *  addresses, and a malformed address declaration. */
  | 'store-foreign'
  | 'addresses-malformed'
  /** **A STORE LISTENER'S HANDLE** (`D-470`): a direct store listener must name `module:<name>:store:<key>`; another
   *  module's namespace, a declaration handle (`module:<name>#<key>`) or a family repair is not its to take. */
  | 'listener-handle-refused'
  | 'entry-threw'
  | 'dependency-cycle'
  | 'dependency-unsatisfied'
  | 'application-version-unsatisfied'
  | 'reentrant-call'
  | 'no-store-host'
  /** THE WIRE ARM's one (`D-470`): a client with no direct store cannot carry a listener body across the wire, so its four
   *  listener verbs answer this name. A direct store (the app's) installs the listener instead, scoped (`D-466`/`D-470`). */
  | 'client-registration-refused'
  /** **THE CALL'S** (Stage 2, `D-371`): the name is not in the caller's `requests`, is not the caller's own module, the
   *  route is not standing, or the answer cannot cross. Each is a VALUE naming its subject. */
  /** **THE STORAGE DOOR's** (`C-18`, `D-403`): admission's one and the runtime's six, each naming its subject — the
   *  declaration, the name at the call, the path the jail refused, the body past its bound, the handle after a deactivate,
   *  the host with no root, and the fs error the host contained. */
  /** **A DELIVERY CARRIED TWO MANIFESTS UNDER ONE NAME** (`D-414`): the gate refuses the name, never the last entry. */
  | 'module-duplicate'
  /** **THE APP NAMESPACE'S TWO** (`UR-03a`, `D-447`): no boot namespace stood, or a second owner claimed one. */
  | 'app-namespace-unset'
  | 'app-namespace-claimed'
  | 'app-namespace-malformed'
  /** **THE APP BRANDING'S** (`D-497`): a malformed name, icon data URL or loading configuration. */
  | 'app-malformed'
  /** **THE TILE TREE'S** (`D-510`): a malformed id, kind, axis, size, nesting or duplicate id in `capabilities.tiles`. */
  | 'tiles-malformed'
  /** **THE PUBLIC ALIAS'S TWO** (`UR-03a`, `D-447`): the mapping is malformed, or two modules claim one public name. */
  | 'public-tool-malformed'
  | 'public-tool-claimed'
  /** **THE DIALOGUE DOOR's** (`C-23`, `D-413`): admission's one, and the runtime's five — the name, the host, a path outside
   *  the operator's pick, a file past its bound, and the handle after a deactivate. */
  | 'dialogue-malformed'
  | 'dialogue-unknown'
  | 'dialogue-unavailable'
  | 'dialogue-path-refused'
  | 'dialogue-body-refused'
  | 'dialogue-withdrawn'
  | 'dialogue-failed'
  /** **A VERB THE DECLARED KIND DOES NOT CARRY** (`D-420`/`D-421`): `write` on a `file` dialogue, `read` on a `save` one. */
  | 'dialogue-kind-refused'
  /** **ONE LISTING'S BOUND** (`D-421`): a picked directory's entries past the door's cap are refused by name, never truncated. */
  | 'dialogue-limit-refused'
  | 'tabs-unavailable'
  | 'tabs-foreign'
  | 'tabs-unknown'
  /** **THE RUNTIME TARGET'S TWO** (`D-503`): the module-supplied target/label/id is malformed, or the declared template
   *  carries no constraint to authorize a runtime row. */
  | 'tabs-runtime-malformed'
  | 'tabs-runtime-unvalidated'
  | 'settings-malformed'
  | 'style-malformed'
  | 'family-malformed'
  | 'storage-malformed'
  | 'storage-unknown'
  | 'storage-unavailable'
  | 'storage-path-refused'
  | 'storage-body-refused'
  | 'storage-limit-refused'
  | 'storage-withdrawn'
  | 'storage-failed'
  | 'call-undeclared'
  | 'call-foreign'
  | 'call-unavailable'
  | 'call-timeout'
  | 'call-policy-refused'
  | 'call-not-retryable'
  | 'not-transport-safe'
  /** **THE RUNTIME FOREST SURFACE'S** (`D-464`): a target the caller does not own, a target that does not stand, a forest
   *  node without its own id, a render whose code threw, and a realm with no render host at all. Each names its subject. */
  | 'render-foreign'
  | 'render-target-unknown'
  | 'render-node-unaddressable'
  | 'render-threw'
  | 'render-unavailable'
  /** **THE AUTH GRAMMAR'S** (`D-567`): a malformed block/role/gate/provider, a reserved or duplicate role, a role no
   *  declaration makes reachable, a foreign role outside `requires`, an unknown gate surface/key, and a bad setup ask. */
  | 'auth-malformed'
  | 'auth-role-malformed'
  | 'auth-role-reserved'
  | 'auth-role-duplicate'
  | 'auth-role-unknown'
  | 'auth-role-unrequired'
  | 'auth-gate-malformed'
  | 'auth-gate-unknown'
  | 'auth-provider-malformed'
  | 'auth-provider-duplicate'
  | 'auth-setup-malformed'
  /** **A CONNECTION OR CLIENT ACT THE SESSION'S ROLES DO NOT ADMIT** (`D-579`/A5). */
  | 'auth-forbidden'
  /** **THE ADMIN ROUTE/PANEL REGISTRY’S** (`D-633`): one name per refusal arm the parity set publishes. */
  | 'admin-auth-required'
  | 'admin-forbidden'
  | 'admin-origin-required'
  | 'admin-panel-invalid'
  | 'admin-panel-unknown'
  | 'admin-required'
  | 'admin-route-collision'
  | 'admin-route-invalid'
  | 'admin-route-unknown'
  | 'panel-unreachable'
  | 're-auth-required'
  | 'csrf-refused'
  /** **THE SCOPED CREDENTIAL’S AND THE INGESTION ROUTE’S** (`D-633`): one name per refusal arm the parity set publishes. */
  | 'auth-required'
  | 'scope-insufficient'
  | 'scope-invalid'
  | 'token-scope-invalid'
  | 'unknown-credential'
  | 'invalid-credentials'
  | 'security-malformed'
  | 'origin-spoof-forbidden'
  /** **THE CONTENT STORE’S TEN** (`D-633`): one name per refusal arm the parity set publishes. */
  | 'content-store-malformed'
  | 'content-store-unknown'
  | 'content-store-unavailable'
  | 'content-store-withdrawn'
  | 'content-store-path-refused'
  | 'content-store-body-refused'
  | 'content-store-limit-refused'
  | 'content-store-type-refused'
  | 'content-store-failed'
  | 'content-store-version-conflict'
  /** **THE PUBLIC PROJECTION’S AND THE PUBLIC HOST’S** (`D-633`): one name per refusal arm the parity set publishes. */
  | 'public-presentation-refused'
  | 'public-route-reserved'
  | 'public-slug-refused'
  | 'public-surface-unavailable'
  | 'host-origin-refused'
  | 'host-origin-required'
  /** **THE GUEST/VIEWER SESSION’S** (`D-633`): one name per refusal arm the parity set publishes. */
  | 'guest-session-invalid'
  | 'guest-session-expired'
  | 'guest-session-revoked'
  | 'guest-session-refused'
  | 'guest-authority-forbidden'
  | 'oidc-claim-refused'
  | 'oidc-state-mismatch'
  /** **THE SIGNED BUNDLE’S NINE** (`D-633`): one name per refusal arm the parity set publishes. */
  | 'bundle-malformed'
  | 'bundle-limit-refused'
  | 'bundle-signature-invalid'
  | 'bundle-publisher-untrusted'
  | 'bundle-digest-mismatch'
  | 'bundle-namespace-refused'
  | 'bundle-assembly-mismatch'
  | 'bundle-version-conflict'
  | 'bundle-install-refused'
  /** **THE HOST BRIDGE’S EIGHT** (`D-633`): one name per refusal arm the parity set publishes. */
  | 'bridge-target-invalid'
  | 'bridge-target-unknown'
  | 'bridge-id-unknown'
  | 'bridge-state-refused'
  | 'bridge-connect-failed'
  | 'bridge-auth-failed'
  | 'bridge-static-address-unavailable'
  | 'bridge-cache-unsupported'
  /** **THE EXPOSURE METADATA’S TWO** (`D-633`): one name per refusal arm the parity set publishes. */
  | 'tool-metadata-malformed'
  | 'tool-exposure-conflict'
  /** **THE PUBLIC-HOST/TLS CONFIG’S, CARRIED EVEN WHERE THE LISTENER IS THE NAMED EXCEPTION** (`D-633`): one name per refusal arm the parity set publishes. */
  | 'config-invalid'
  | 'tls-required'
  | 'tls-certificate-unavailable'
  | 'tls-domain-conflict'
  | 'tls-acme-failed'
  | 'trusted-proxy-refused'
  | 'secret-ref-invalid'
  | 'secret-ref-refused'
  /** **THE PUBLIC PROJECTION’S THREE RENDER NAMES** (`D-633`): one name per refusal arm the parity set publishes. */
  | 'render-content-refused'
  | 'render-style-refused'
  | 'render-url-refused'
  /** **THE EXTENSION CENSUS’S TWO, WHICH EVERY VALIDATOR BELOW ANSWERS** (`D-633`): one name per refusal arm the parity set publishes. */
  | 'value-not-admitted'
  | 'value-polluted'

  /** **THE INGESTION ROUTE'S SEVEN** (`D-637`): the one non-public operation's own bounds and dispatch arms. They are the
   *  canonical `channel-*` names the ingestion contract maps to, and they are the ONLY members of that family this host
   *  publishes — the wire and transport names stay out, because this host has no `/channel` RPC surface. */
  | 'channel-payload-invalid'
  | 'channel-payload-oversize'
  | 'channel-method-unknown'
  | 'channel-method-forbidden'
  | 'channel-timeout'
  | 'channel-busy'
  | 'channel-rate-limited'
