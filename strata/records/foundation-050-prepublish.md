# `provident-electron@0.5.0` — the authenticated service handle (published)

**Status:** PUBLISHED (`2026-12-23T07:49:19Z`; tag `v0.5.0` → `eefa88e4`) · **Date:** 2026-12-23 · **Source:** the
operator's *"Make ready for 0.5.0 publish and discard the alternate stashed changes"*; the registry reading is
`strata/records/foundation-050-publication.md`.

## What 0.5.0 carries

- **The shared contract** (`src/shared/capability.ts`, `types.ts`, `module-manifest.ts`): `auth:'host-capability'`, the closed
  request `capability: { audience, scope, keyIdRef }`, the service-level `CapabilityPolicySnapshot`/`CapabilityControlRecord`/
  `CapabilityPolicies`, the published `CapabilityPolicyRequest` (**37 names**), and the pure canonical JSON/base64url/signing
  input/token/policy digest/grammar/time predicates.
- **The invocation context**: `InvocationHandle`/`HostInvocationContext`/`ServiceRequestOptions`/`InvocationCaller`, the
  handler's additive second argument, the per-call register, and the executor's caller-aware `invoke`.
- **The policy gate**: the mode/request/module-name/capture admission and the effective gate over the service-level snapshot,
  the module allowlist (64 admitted, 65 refused), the host-computed digest, the control key and the external endpoint/bridge
  key; every miss is `approval-required` with a named reason.
- **The signer and control channel**: the in-memory Ed25519 capability ring (stable `keyIdRef`, live rotation), the separate
  `connNonce`-bound control capability, fd3/fd4 JSON-line frames with `controlHello` → `controlAuth` → acked full snapshot,
  and the external mutually authenticated loopback socket.
- **The service-scoped runtime**: one process, one control connection and one key ring per service, reference-counted across
  modules; the per-request `Authorization`/`X-Provident-Module`/`X-Provident-Correlation` headers, the no-handle refusal, the
  401 answer, immediate module and session revocation, rotation/retirement and retained revocations.
- **Caller threading and the panel**: the live window `sessionId`, the MCP agent/operator/guest authority, the menu/keyboard
  paths and the client-half `ctx.call`; the isolated panel's capability-policy approval and control-key provisioning (public
  record in the operator file, private half in the vault), with no MCP tool for either.
- **The rows**: `CAP-1`..`CAP-5`, `CS-1`..`CS-15`, `CG-1`..`CG-5`, `I-19`, `CC-1`, `A2-7`, and the shared vector byte for byte.
  The two operator/module pages are `docs/guides/services.md` §8 and `docs/guides/modules.md` §5.

**Additive, no new dependency.** The handler's second argument, `ServiceRequestOptions`, the `capability` status/panel
members and the published `CapabilityPolicyRequest` are additive; `^0.4` does not admit `0.5.0`, so a consumer pins
`^0.5.0` at adoption. No new package file: the code is bundled into the existing main/renderer artifacts.

## The artifact

Measured by `node scripts/release-foundation.mjs` on the finished tree, after the gates:

- tarball `provident-electron-0.5.0.tgz` — **25 files, 1,765,278 bytes packed / 7,917,690 unpacked**; **24/24** required
  artifacts; **FOUNDATION RELEASE CHECK: GREEN**; published types **5 declaration files / 37 names**.
- The sample, source, tests, scripts, corpus, design scopes and archive are absent; the operator guides are packed. No new
  file over `0.4.3`; the main bundle carries the runtime/signer/control code and the renderer carries the panel section.

## The gates

Measured on the finished tree at `0.5.0`:

- `npm test` — **3,651 passed / 2 skipped of 3,653** (263 files), **no red** (run with `--testTimeout=30000` on a host under
  unrelated heavy load; the assertions are unchanged, and `M-7`'s delivery poll is twelve seconds).
- `typecheck` and `typecheck:tests` clean; `build` clean (**37 published names**, 5 declaration files); the demo bundle
  rebuilt (`D-118`); `battery` **185 checks / 0 failures**.
- The release check stands **LAST**: `build:foundation` leaves `dist/modules` without the sample, so any later suite run must
  rebuild first.

## Publish

`npm publish --access public` requires the operator's OTP. After it, the registry reading is recorded in
`strata/records/foundation-050-publication.md`, `README.md`/`strata/records/foundation-release.md` name `0.5.0` as current,
and `v0.5.0` tags the published commit. **Nothing is published yet; `0.4.3` remains the registry's latest.**

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"package.json","d":"D-619","why":"D-619: the version moves to 0.5.0"},
{"path":"package-lock.json","d":"D-619","why":"D-619: the lock's root version follows the package"},
{"path":"README.md","d":"D-619","why":"D-619: the tree carries 0.5.0 (prepared, unpublished) and what it adds"},
{"path":"demo/pane-drag-demo/demo.mjs","d":"D-118","why":"D-118: rebuilt because the package version is a demo input"},
{"path":"strata/records/foundation-050-prepublish.md","d":"D-619","why":"D-619: this release record"},
{"path":"strata/decisions.md","d":"D-619","why":"D-619: the release-prep ruling"}
]}
```
