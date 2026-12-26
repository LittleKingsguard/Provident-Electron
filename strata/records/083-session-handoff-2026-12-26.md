# Session handoff — 2026-12-26: the Astral–Firmament parity union, and `0.7.0` published

**Status:** HANDOFF (nothing in flight; the working tree is clean and both refs agree) · **Date:** 2026-12-26 ·
**Source:** the operator's *"Draft session handoff and commit"*, closing the session that began with FR-PROVIDENT-ELECTRON-01
on 2026-12-24.

## Where the tree stands

| Field | Value |
|---|---|
| `main` = `release/foundation` | **`798f1597`** (CH-381) |
| `package.json` | **`0.7.0`**, published |
| registry | `provident-electron@0.7.0` is `latest`, **2026-12-24T23:00:13.344Z**, `gitHead` `dfb74898` |
| tag | **`v0.7.0`** annotated at **`dfb74898`**, pushed (`e5bf7404` is the tag object) |
| tarball | **30 files, 1,843,818 packed / 8,207,885 unpacked**, npm-signed |
| unit | `strata/.strata/units/astral-parity.json` reads **`done`** |
| suite (published commit, after a full build) | **3,730 passed / 2 skipped of 3,732 over 277 files, zero failures** |
| other legs | `build` OK (five artifacts) · `typecheck` clean · `typecheck:tests` clean · release check GREEN |

## What the session did, in one line each

- **Reviewed** the FR (`D-631`), found the Node corpus is **design-only** — so this host became the first implementation, and
  said so before writing code.
- **Took the operator's two answers**: no public HTTP serving (`D-632`, an accepted break, three exception rows), and the
  0.7.0 union as one unit.
- **Landed A–G** (records `070`–`080`): the census and the eleventh `MainHalfCtx` door; the binary content store, its provider
  and the sanitized projection; the scoped suite credential and the non-public `pushGraph` ingestion; guests, viewers, claims
  and the single-use authorization state; signed bundles against a public-only trust store; the bridge port with its reconnect
  decision; exposure filtering on the published set and the admin registry on IPC, with the public host and the TLS exception
  written in code.
- **Closed AC-07 last** (`D-644`): the re-authentication instant the auth service was missing, the IPC arm behind it, and the
  panel's own escaped chrome.
- **Published 0.7.0** (`D-646`) and read it back: registry, tarball contents, `gitHead`, tag at the `gitHead`, `0.6.0` still
  installable.

## What the next session inherits, with owners

1. **Suite-Design's parity matrix must name the `GET /<slug>` break.** The operator's ruling (`D-632`) is **wider** than the
   FR's §4 item 4 ("listener/TLS/ACME mechanics only"). Owner: Suite-Design. Until it is written there the two corpora
   disagree, and no amount of prose here fixes their side.
2. **`AC-06`'s mTLS dial and keepalive timers** are the host's: the port, the state machine, the backoff decision and the
   vault-only config are landed; the socket is injected by design. Owner: whoever composes a real bridge.
3. **`M-7`'s poll** (the in-bar branding row) breaks as soon as the *name* lands and then asserts the *style node*, which is a
   second delivery. It reds intermittently at different arms under load and it reds at the parent commit too. Owner: that row.
   It is **unmarked, un-skipped and un-re-bounded**, on purpose.
4. **Consumer adoption**: `^0.6.0` → `^0.7.0` is a pin move; the release is additive over `0.6.0` (`AC-10`). Owner: the
   consumer.

## The traps this session paid for, so the next one does not

- **`dist/` IS NOT THE FULL SET AFTER A RELEASE CHECK.** `node scripts/release-foundation.mjs` leaves the *foundation* artifact
  set — no `demo.json`, no demo module — and the app-layout rows then red for want of the demo shell. `npm run build` first,
  always; the six reds that reading produces are not a regression (the publication record states the discarded run).
- **THE DEMO BUNDLE'S PROVENANCE INCLUDES `package.json`.** A version bump makes `demo.mjs` stale and `DB-1`/`DB-2` red until
  `node demo/pane-drag-demo/build.mjs` runs. This caught the session twice.
- **THE DECLARATION GRAMMAR IS STRICTER THAN IT LOOKS** (`P-2`/`P-5`/`P-6`/`P-7`): one entry per path, only paths the landing
  actually writes (no pre-filing, no leftovers from a previous landing), a `layer` of `L0`–`L3`, and no path declared twice
  across in-flight records. A record's own block is checked before the commit, not after.
- **`M-7` AND `CS-15` ARE THIS HOST'S LOAD-SENSITIVE PAIR**; both pass alone and both red under several Electron boots. Name
  the reading, never smooth it.
- **The corpus's own instruments bite by design**: `X-5` (theme vocabulary), `F-9(b)` (a sibling's `src/main` path), the three
  bridge-census rows and the isolation literal sets all had to be re-derived BY NAME, each with its reason and a `D-n`. A
  green suite after such a change is only believable because those rows were moved deliberately.

## Where to start, if the work resumes

- Read `strata/brief.md` §6 for the instruments at this head, `strata/records/079-070-parity-status.md` for the AC-01…AC-10
  reading, `082-070-publication.md` for the release, and `docs/guides/astral-parity.md` for what a consumer may rely on.
- `D-626`…`D-646` are the session's rulings, in order; `D-632` (the serving break), `D-643`/`D-644` (the IPC admin arm) and
  `D-646` (the publication) are the ones a later pass is most likely to need to cite.
- Nothing is blocked here and nothing is half-written: the tree is committed, pushed, tagged and published.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"strata/records/083-session-handoff-2026-12-26.md","d":"D-647","why":"D-647: this handoff"},
{"path":"strata/decisions.md","d":"D-647","why":"D-647: the handoff's ruling"},
{"path":"strata/.strata/units/astral-parity.json","d":"D-647","why":"D-647: the unit's handoff artifact"}
]}
```
