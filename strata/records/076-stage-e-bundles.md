# Stage E — signed bundles, the public-key trust store, and what exactly is signed

**Status:** LANDED (implementation; Stage E complete; `0.7.0` open) · **Date:** 2026-12-24 · **Source:** `D-632`–`D-638`
and the operator's *"Full 0.7.0 in one unit"*.

## What landed

**`src/main/modules/bundles.ts`** — `createBundleInstaller`, with:

- `trust` (`BundleTrustPort`: `lookupPublisherKey`, `listTrustRecords`), and the operator-only `addTrustRecord` /
  `revokeTrustRecord`. The store is `<userData>/provident-bundle-trust.json`, 0600, temp + rename, and **a record carrying a
  PRIVATE key is refused** — the trust store holds public halves only.
- `install(request, authority)`: manifest → trusted publisher → self-digest → signature → artifacts → assembly → version,
  in that order, each a canonical refusal by name.
- A quarantine path: a failed verification after staging writes `refusal.json` under
  `module-artifacts/quarantine/<ns>-<id>-<stamp>/` and an install record whose state is `quarantined`. Nothing is deleted.

## The bytes, stated because the corpus leaves them to the first host

```
payload        = canonical JSON of the manifest WITHOUT signature, manifestDigest and assemblyDigest
manifestDigest = sha256(payload)
signature      = base64url(ed25519(payload))
assemblyDigest = sha256(canonical { bundleId, appNamespace, manifestDigest, artifactDigests, ownedModules })
```

`assemblyDigest` is **derived**, not signed: it is a function of the signed facts, so signing it would be signing the same
information twice and would make the payload depend on its own digest. That decision is recorded here and in the guide §3.6.

## The refusals

`bundle-malformed`, `bundle-limit-refused`, `bundle-namespace-refused`, `bundle-publisher-untrusted`,
`bundle-digest-mismatch` (and the quarantine), `bundle-signature-invalid`, `bundle-assembly-mismatch`,
`bundle-version-conflict`, `bundle-install-refused`, and `admin-forbidden` for a caller that is not the operator origin or the
stdio admin. No new name was needed; the Stage A vocabulary already carried all ten.

## Rows

`tests/integration/module-system/bundles.test.ts`, new and gating, over real Ed25519 keys and a real profile:

- **BN-1** a public key is trusted, listed and revoked, and a PRIVATE key is refused;
- **BN-2** a well-formed bundle installs and its artifacts land under the namespace;
- **BN-3** another key's signature refuses, and a manifest that does not hash to itself refuses;
- **BN-4** an untrusted publisher, a revoked key and a namespace the key does not carry each refuse;
- **BN-5** a tampered artifact refuses **and quarantines**, with the evidence directory and the record's state;
- **BN-6** a wrong assembly digest refuses, and a second assembly at a standing id is a version conflict;
- **BN-7** trusting and installing are the operator's (`admin-forbidden`), and a malformed publisher id refuses.

## Gates

- `npm run typecheck` — clean; `npm run typecheck:tests` — clean.
- The new file's rows: **7 of 7 green**.
- `npm run build` — OK.
- The whole-suite reading is taken at the next landing and stated there.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"src/main/modules/bundles.ts","d":"D-639","why":"D-639: the manifest reader, the trust store, the installer and the quarantine"},
{"path":"tests/integration/module-system/bundles.test.ts","d":"D-639","why":"D-639: BN-1…BN-7"},
{"path":"docs/guides/astral-parity.md","d":"D-639","why":"D-639: §3.6 and the stage table’s E row"},
{"path":"strata/decisions.md","d":"D-639","why":"D-639: this landing’s ruling"},
{"path":"strata/records/076-stage-e-bundles.md","d":"D-639","why":"D-639: this record"},
{"path":"strata/.strata/units/astral-parity.json","d":"D-639","why":"D-639: the unit’s artifacts gain stage E"}
]}
```
