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

**No new dependency** was added: the JWS verifier is `src/main/auth/jwt.ts` on `node:crypto`, and the vault uses
`node:crypto` plus Electron's `safeStorage`.

## The artifact

The release check on the prepared tree:

- tarball `provident-electron-0.2.0.tgz` — **21 files, 1,655,803 bytes packed / 7,535,839 unpacked**;
- **20/20 required artifacts present**; **FOUNDATION RELEASE CHECK: GREEN**;
- the 21st file is `dist/types/auth.d.ts`, the published auth declaration that joined the closure with A1.

## What is still owed

The module halves' `ctx.auth`/`ctx.auth.onChange`, resource (rendered-HTML) gating for a guest HTTP connection, the visible
operator passphrase/provider-secret control, and per-user agent tokens. None of them blocks the feature release; they are
recorded in the A2b/A4b/A5a records.

## Gates

`npm test` **3,571 passed / 2 skipped of 3,573** on the idle-host reading; the final full run under load read **3,570 passed /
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
{"path":"package.json","d":"D-580","why":"D-580: 0.2.0 prepared (the published 0.1.12 is immutable)"},
{"path":"README.md","d":"D-580","why":"D-580: the tree carries 0.2.0 prepared, with the auth feature named"},
{"path":"demo/pane-drag-demo/demo.mjs","d":"D-580","why":"D-580: rebuilt because the version is a demo input (D-118)"},
{"path":"strata/records/foundation-020-prepublish.md","d":"D-580","why":"D-580: this record"},
{"path":"strata/decisions.md","d":"D-580","why":"D-580: the 0.2.0 prepublish row"}
]}
```
