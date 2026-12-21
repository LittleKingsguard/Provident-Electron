# The Node web-host parity list — a local working note, not a package artifact

**Status:** RECORDED (no code; no package change) · **Date:** 2026-12-21 · **Source:** the operator's *"Save locally"* after
the master feature list was drawn.

## What was saved

`docs/web-host.md` — the master list for a Node.js application that wants the same module behavior in a browser:

- **A** host boot, identity and process lifecycle (the store, the policy, the gate record, the seed, the quit contract,
  the identity split);
- **B** the module system (manifest, admission by field, executor, activation and the registration frame, store scoping
  and `reentrant-call`, the tool route and the public aliases, admin gates, module events);
- **C** the main-half `ctx` (`store`, `node`, `declare`, `tool`, `service`, `storage`, `dialogue`, `events`, `auth`, `log`);
- **D** the client-half `ctx` (`store`, `node`, `onDelivery`, `action`, `graph`, `log`, `call`, `events`, `auth`, `tabs`,
  `storage`, `render`);
- **E** the render pipeline and the UI surfaces (author/intercept/apply, the SSR twin, the DOM→handler rule, tabs/view/tiles,
  the menu role route, keys, focus, the isolated panels, theme);
- **F** the agent surface (transports, tools, resources, module routes, the security gate, the rendered-realm read);
- **G** security, auth, services and the module doors (sessions and roles, providers, the vault, agent tokens, settings
  writes, the supervisor, storage roots, dialogues, settings sections and styles);
- **H** ten parity traps (rendered HTML's source, the trusted-gesture witness, `reentrant-call`, revision turns, address
  scoping, service redaction, exactly-one-active, one live realm, the quit contract, the name/identity split);
- **I** what the host does not need, and **J** the order that reaches parity.

## Where it lives, and why that is not the package

`package.json`'s `files` whitelist is `dist`, `docs/guides`, `README.md`, `LICENSE`; `docs/web-host.md` is outside it, so
`npm pack` and `node scripts/release-foundation.mjs` do not carry the note and the 0.4.1 tarball reading is unmoved. The
published guides keep their own pages; this is a reader's checklist, not a design scope and not a contract page.

## What it is not

No source, test, manifest, guide or package byte changes. The boundary rows and the four legs recorded in
`strata/records/foundation-041-prepublish.md` stand.

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"docs/web-host.md","d":"D-603","why":"D-603: the parity checklist itself"},
{"path":"strata/decisions.md","d":"D-603","why":"D-603: the ruling that records the note and its exclusion from the package"},
{"path":"strata/records/web-host-parity-note.md","d":"D-603","why":"D-603: this record"}
]}
```
