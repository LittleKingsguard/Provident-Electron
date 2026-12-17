# A4a — the vault: safeStorage primary, passphrase fallback, no plaintext downgrade

**Status:** LANDED in the tree (A4a; no version bump) · **Date:** 2026-12-17 · **Source:** the operator's *"Continue"* ·
**Plan:** `strata/records/auth-channel-plan.md`; `D-570` (the decision), A3a `D-576`.

## What landed

- **`src/main/auth/vault.ts`** — the `Vault` port: `arm()`, `seal()`, `open()`, `remove()`, `keys()`. The primary arm is the
  OS store; **`safeStorage.getSelectedStorageBackend() === 'basic_text'` is a hard refusal**, even when Electron reports
  encryption available, because its key is a hardcoded plaintext password. The fallback is an explicit passphrase vault:
  scrypt (`N=32768, r=8, p=1`) derives an AES-256-GCM key; each entry carries a random IV and tag; the file is 0600 and
  carries ciphertext only. No passphrase and no keyring answers `unavailable`; it never writes plaintext.
- **`src/main/auth/safe-storage.ts`** — the one Electron adapter, so the core and its tests never import `electron`. It
  prefers the async API when present (non-blocking, key rotation) and falls back to the sync arm.
- **`src/main/auth/service.ts`** — a provider login seals its **refresh token** under `refresh:<providerId>` when the vault
  is available; `logout` removes it; `restore()` reads the sealed entries at boot, refreshes through the provider engine,
  and re-establishes the OIDC session. A failed refresh removes the entry and leaves the guest state. Access tokens remain
  in memory.
- **`src/main/main.ts`** — the vault is constructed once with the real `safeStorage` adapter; a host without a keyring may
  opt into the explicit fallback with `PROVIDENT_VAULT_PASSPHRASE`. `restore()` runs after the auth subscription, so its
  change reaches the renderer.

## Tests

`tests/integration/auth/vault.test.ts` — `V-1` (OS arm round-trip, 0600, no plaintext), `V-2` (`basic_text` refused; the
passphrase is the only fallback; a wrong passphrase opens nothing), `V-3` (a tampered entry is refused by GCM).

## What remains (A4b)

The **operator-facing passphrase prompt/settings** for a host without a keyring, the admin provider-secret surface, and the
OAuth2 client-secret arm. The vault port and the refresh restore are landed; the UI is not.

## Gates

`npm test` **3,566 passed / 2 skipped of 3,568** on the idle-host reading; the final full run under load read **3,565
passed / 1 failed / 2 skipped**, the one red being the known 5 s `theme-control` row, which passes alone **61/61**.
`typecheck` / `typecheck:tests` / `build` clean (published types: 5 files, 33 names); `battery` **185/0**.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"src/main/auth/vault.ts","d":"D-577","why":"D-577: the vault port, safeStorage/basic_text and the passphrase arm"},
{"path":"src/main/auth/safe-storage.ts","d":"D-577","why":"D-577: the Electron safeStorage adapter"},
{"path":"src/main/auth/service.ts","d":"D-577","why":"D-577: refresh-token seal, logout removal and restore"},
{"path":"src/main/main.ts","d":"D-577","why":"D-577: the one vault construction and the boot restore"},
{"path":"tests/integration/auth/vault.test.ts","d":"D-577","why":"D-577: V-1..V-3"},
{"path":"tests/gesture-session.test.ts","d":"D-577","why":"D-577: the two new main-side files are named"},
{"path":"strata/records/auth-a4-vault.md","d":"D-577","why":"D-577: this record"},
{"path":"strata/decisions.md","d":"D-577","why":"D-577: the A4a decision row"}
]}
```
