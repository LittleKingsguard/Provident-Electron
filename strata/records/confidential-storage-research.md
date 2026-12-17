# Confidential-data storage, cross-platform — options and the acceptance predicate

**Status:** L0 RESEARCH · **Date:** 2026-12-17 · **Scope:** where an Electron main process can keep refresh
tokens, optional OAuth client secrets and local password material at rest. It commits no dependency (D-23, §4).

| # | Finding | Source | Confidence | If false |
|---|---|---|---|---|
| 1 | **`safeStorage` is OS-backed and main-process-only**: macOS Keychain, Windows DPAPI, Linux Secret Service/KWallet; usable after `app` is ready; Electron 44 carries sync and async forms. | `electron@44.4.5` `docs/api/safe-storage.md` | high | A direct keychain binding would be needed. |
| 2 | **Linux `basic_text` is not protection**: with no secret store, `safeStorage` encrypts under a hardcoded plaintext password; `getSelectedStorageBackend()` names it. | same, Linux section | high | `safeStorage` alone would suffice on Linux. |
| 3 | **macOS Keychain access needs a stable code signature**; an unsigned/renamed build may re-prompt or lose its ACL. | same, Important note | high | No packaging constraint. |
| 4 | **DPAPI protects against other OS users, not other apps in the same user session**; Keychain's ACL is the stronger app-scoped arm. | same, platform list | high | The Windows threat model would be weaker than stated. |
| 5 | **The sync API can block on a Keychain/secret-service prompt**; the async API is non-blocking, reports `shouldReEncrypt`, and is the recommended path. | same, API notes | high | A UI freeze risk on first unlock. |
| 6 | **`keytar` is archived** (repo archived; latest `7.9.0`), is a native ABI dependency, and adds no backend `safeStorage` lacks. | `api.github.com/repos/atom/node-keytar`; npm registry | high | It could be reused. |
| 7 | **`@napi-rs/keyring@2.1.3` is an active N-API binding to `keyring-rs`** with prebuilt per-platform packages; a direct keychain API option if `safeStorage` is unsuitable. | npm registry metadata | medium | Only `safeStorage` remains. |
| 8 | **Argon2id is available in Electron 44's Node 24.21** (`crypto.argon2`, Node ≥24.7), but raises the Node floor; **`crypto.scrypt` is universal** and keeps the consumed package's `>=22.12` floor. | `node:crypto` docs; `ELECTRON_RUN_AS_NODE` reading | high | A native Argon2 package would be required. |
| 9 | **Native OAuth uses the external browser, PKCE, a loopback redirect and `state`/`nonce`**; the implicit flow is not recommended. | RFC 8252 §4, §6, §7.3, §8.1, §8.9, §8.12 | high | The provider flow would be unsafe. |
| 10 | **A shipped client secret is not confidential**; public native clients must not treat one as proof of identity. | RFC 8252 §8.5 | high | Every provider would need a client-secret vault. |
| 11 | **OIDC ID-token validation is signature-via-JWKS plus `iss`, `aud`/`azp`, `exp`/`iat` and `nonce`**; a token accepted without these is not authentication. | OpenID Connect Core 1.0 §3.1.3.7 | high | Token acceptance would be spoofable. |
| 12 | **A passphrase vault is the portable fallback**: scrypt-derived key + AES-256-GCM, random salt/IV, explicit unlock; the passphrase is the root of trust. | `node:crypto` `scrypt`, `createCipheriv('aes-256-gcm')` | high | No keyring-free option would exist. |
| 13 | **No portable hardware-backed store** (TPM/Secure Enclave) is exposed by Node/Electron; platform-specific add-ons are out of scope for a baseline. | Electron/Node API surface | medium | A stronger at-rest claim would be possible. |

**Acceptance predicate (the option is judged by this, not by its name):** refresh tokens and optional client secrets
are encrypted at rest under the OS user/app boundary; a `basic_text` or absent keyring is **detected and refused**, never
silently downgraded; an explicit passphrase vault is offered where the OS store is absent; access tokens and plaintext
secrets live in main-process memory only. **Recommendation:** `safeStorage` primary, passphrase vault fallback, a
`VaultPort` seam so CI can fake both; `keytar` rejected, `@napi-rs/keyring` kept as a named option. **Not covered:**
encryption of ordinary user content in the `file` store families — that is the store's and a separate ask.

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"strata/records/confidential-storage-research.md","d":"D-567","why":"D-567: the cross-platform options and the acceptance predicate"}
]}
```
