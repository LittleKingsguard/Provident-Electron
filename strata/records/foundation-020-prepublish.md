# `provident-electron@0.2.0` — the auth channel (prepared, not published)

**Status:** **PREPARED** (tree at `0.2.0`; publish awaits the operator's OTP) · **Date:** 2026-12-17 ·
**Source:** the operator's *"Continue"* through A1–A5a; the plan `strata/records/auth-channel-plan.md`.

## What 0.2.0 carries

The auth channel, on top of the published `0.1.12`:

- **A1** — the manifest grammar and admission (`capabilities.auth`, roles, providers, gates, effective capabilities);
  `D-572`.
- **A2a** — the session service, local and OS arms, first-run setup, the bridge and the session re-drive; `D-573`.
- **A2b** — the isolated sign-in surface and its rendered e2e row; `D-574`/`D-575`.
- **A3a/A3b** — OIDC/OAuth2 discovery, PKCE, loopback, JWKS/ID-token verification on `node:crypto`, provider grants,
  client secrets; `D-576`/`D-578`.
- **A4a** — the vault: `safeStorage` primary, `basic_text` refused, explicit passphrase fallback, refresh restore; `D-577`.
- **A5a** — per-connection MCP authority (stdio operator; HTTP token-or-guest), tool filtering, and the client
  store/storage/event gates; `D-579`.
- **A5b** — `ctx.auth` on both module halves, per-user agent tokens (admin-issued, timing-safe, in memory), resource and
  foundation-tool gating for a guest HTTP connection, and the isolated operator auth settings (vault arm/passphrase,
  provider secrets, token issue/revoke); `D-582`.

**No new dependency** was added: the JWS verifier is `src/main/auth/jwt.ts` on `node:crypto`, and the vault uses
`node:crypto` plus Electron's `safeStorage`.

## The artifact

The release check on the prepared tree:

- tarball `provident-electron-0.2.0.tgz` — **21 files, 1,659,086 bytes packed / 7,553,973 unpacked**;
- **20/20 required artifacts present**; **FOUNDATION RELEASE CHECK: GREEN**;
- the 21st file is `dist/types/auth.d.ts`, the published auth declaration that joined the closure with A1.

## What is still owed

None of the A5b items blocks the release: the module `ctx.auth`/`onChange`, the guest-resource rule, the operator auth
settings and per-user agent tokens are all landed. The remaining residuals are the shared security token's role in HTTP
(fallback), the guest read tools' access to the window's rendered HTML, and per-user token persistence across restarts —
each recorded in `D-582`.

## Gates

`npm test` **3,576 passed / 2 skipped of 3,578** on the idle-host reading; the final full run under load read **3,575 passed /
1 failed / 2 skipped**, the one red being the known 5 s `theme-control` row, which passes alone **61/61**. The suite is
run on the FULL build (the release check's `build:foundation` leaves `dist/modules` without the sample, which would red the
app-layout rows). `typecheck` / `typecheck:tests` / `build` clean; `battery` **185/0**.

## Publish

`npm publish --access public` requires the operator's OTP. After it, the tarball must be re-read from the registry (file
count, unpacked size, shasum) and `v0.2.0` tagged at this tree's commit; `strata/records/foundation-020-publication.md`
records that reading.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"README.md","d":"D-580","why":"D-580: the tree carries 0.2.0 prepared, with the auth feature named"},
{"path":"strata/records/foundation-020-prepublish.md","d":"D-580","why":"D-580: this record"}
]}
```
