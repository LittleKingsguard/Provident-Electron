# Writing a module — the contract, the two halves, and a declared service

**What this is.** The implementer's guide to the module surface this app runs today: one JSON manifest, two optional
halves, and the ctx each half is handed. It is a GUIDE and not an authority — the contract is `src/shared/module-contract.ts`
and its design is `docs/L2/module-system/` and `docs/L3/module-system/` (`docs/L2/module-system/services.md` for the
capability this page's last section shows). Where the two disagree, the code and the design pages win.

## 1. What a module is

A module is a **manifest** — a JSON object with an optional main half (`entry`, a function-STRING) and an optional client
half (`client`, a function-STRING) — installed through `module.install`. The main half is compiled and run in the MAIN
process; the client half is delivered as data and evaluated in the RENDERER. Nothing else is a module: no file in the
app, no bridge route, no second store.

```json
{
  "name": "notes",
  "version": "1.0.0",
  "requires": { "modules": [], "app": "0.1.0" },
  "capabilities": {
    "tools": ["add"],
    "listeners": [{ "address": ["notes"], "main": "function (address) { return { seen: address } }", "client": "note" }],
    "services": [{ "name": "wiki", "endpoint": "https://wiki.example/api", "methods": ["GET"] }]
  },
  "entry": "function (ctx) { ctx.declare({ kind: 'listener', address: ['notes'], main: function (address) { return { seen: address } } }); ctx.tool('add', function (args) { return { ok: true, args: args } }) }",
  "client": "function (ctx) { ctx.onDelivery('note', function (entry) { ctx.log('note', entry.outcome) }) }"
}
```

**Version ranges are comparison-only** (`satisfies`, `src/main/modules/resolver.ts`): `>`, `>=`, `<`, `<=`, `=` or an exact `x.y.z` — **a caret or a tilde is not a range here**, and an unsupported spelling reads as *unsatisfied*, so a manifest written with `^0.1.0` never activates. **The install gate.** `module.install`/`module.update` require the **`module` and `code`** groups: a module carries
executable code and is trusted-equivalent to `code`. The declaration is checked in BOTH directions at activation — a
declared tool the entry did not register is `declaration-overstated`, a registration the manifest did not declare is
`declaration-undeclared` — and nothing reaches the store before that comparison.

## 2. The two ctxs — exact key sets

**Main half** (`MainHalfCtx`, five keys):

| Key | What it is |
|---|---|
| `store` | the full store surface, but **every verb refuses `reentrant-call`**: the channel owns every write turn |
| `declare({kind:'listener', address, main?, client?})` | a listener at run time; `main` is a function-STRING or the live function the entry already holds |
| `tool(name, handler)` | one `module:<name>.<name>` registration; the handler is the door's at the turn |
| `service(name)` | a handle for a **declared** service (`§5`) — the call names a relative path, never a URL |
| `log(line, detail?)` | the module's own evidence, contained per module |

**Client half** (`ClientHalfCtx`, five keys):

| Key | What it is |
|---|---|
| `store` | nine verbs, each a **Promise**: a client store act is an e2e request the channel executes; the six registration verbs are refused |
| `onDelivery(name, fn)` | the delivery table, keyed by the declaration's `client` name; the entry is `{turn, module, listener, outcome, address?, data?, refusal?}` |
| `action(name, fn)` | a named action in the renderer's one name → function table (this is what a tab template's `stage` names) |
| `graph({parent, nodes})` | authored nodes merged into the composed authored envelope before translation |
| `log(line, detail?)` | the module's own evidence |

## 3. Tools, listeners, and the wire

- **A tool** is published as `module:<name>.<tool>` — the name must not contain `.` or `:`. The foundation's own
  `provident.` namespace is refused (`foundation-tool`).
- **A listener declaration** names ONE address and up to two halves: `main` (a function-STRING, compiled in main) and
  `client` (the realm listener's name). A declaration with no `main` is the `passthrough` arm — lawful, and the entry
  carries the address.
- **The wire** sends ONE message per write turn. Each entry is one of five arms: `return` (the settled value — a
  synchronous return crosses too, since `2.1.2`), `passthrough`, `empty` (the `undefined`-returner's silence), `threw`
  (`main-half-threw`), `refused` (`not-transport-safe`).

## 4. What a module must never do

- **Never name a host-API token**: `window`, `window.provident`, `ipcRenderer`, `contextBridge`, `ipcMain`,
  `webContents` — the source is refused `host-api-token` at install.
- **Never keep a second record or a second store**: the store is the app's one instance (one per host), and the client
  half's `store` is the realm's.
- **Never compose a URL at a service call** — see §5.
- **`css.style` takes CSS TEXT or an OBJECT, and since `0.6.2` both land** (`AN-51` answered): the object used to answer `applied` and write an EMPTY attribute (`D-203`); the engine now serialises it at the css state boundary, so `{ display: 'block' }` and `'display: block'` reach the same attribute — a string is byte-identical and is what this app's paints write.

## 5. A declared service — connecting to an external app

**The capability lands once, so a production app connects by a MODULE CHANGE** (`D-350`, `C-17`): the manifest names the
services, the host resolves them, and no foundation edit is needed to add a connection.

```json
"capabilities": {
  "services": [
    { "name": "wiki", "endpoint": "https://wiki.example/api", "methods": ["GET", "POST"] }
  ]
}
```

```js
// the main half
ctx.service('wiki').request({ method: 'GET', path: '/pages/home' }).then(function (answer) {
  if (answer.status === 'answered') ctx.log('wiki', { code: answer.code, body: answer.body })
  else ctx.log('wiki', answer.reason)          // a Refusal, by name
})
```

| Rule | What it means |
|---|---|
| **The declaration is the allow-list** | `ctx.service(name)` resolves against `capabilities.services[]`; a name the manifest does not carry is `service-unknown`, and **there is no URL position** in the call |
| **The path is relative** | it cannot begin `//` or carry a scheme, and after the host joins it to the endpoint its **origin must equal the endpoint's** — otherwise `service-path-refused` |
| **No redirect is followed** | a 3xx answers `service-unreachable` naming the status, so a declared endpoint cannot hand the connection to an undeclared one |
| **Two bounds** | one 10-second timeout (`service-timeout`) and a 1 MiB answer body (`service-body-refused`); a non-2xx is an **answer** (`code`), the caller's to read |
| **One inverse** | one aborter per activation, aborted first at deactivate; an in-flight request answers `service-aborted` |

**Admission refuses a declaration by name**: `service-malformed` (no name, a bad name, a duplicate, an unparseable
endpoint, a method outside the closed `GET`/`POST`/`PUT`/`PATCH`/`DELETE`/`HEAD`) and `service-endpoint-refused` (a scheme
or host the door will not reach).

**And the caveats, plainly.** The door is the **main half's** only — the client half has no service route yet. It is
**not a sandbox**: the install gate already trusts the module's code, and an undeclared `fetch` remains possible; the
manifest review is the control, exactly as it is for code. The capability is gated by `module`+`code`; a dedicated
`service` group is a policy refinement not yet landed.

## 6. The refusal vocabulary a module author meets

`host-api-token`, `declaration-overstated`, `declaration-undeclared`, `foundation-tool`, `tool-unknown`,
`handler-threw`, `entry-malformed`, `entry-threw`, `dependency-cycle`, `dependency-unsatisfied`,
`application-version-unsatisfied`, `reentrant-call`, `client-registration-refused`, and the nine `service-*` names above.
**Every refusal is a VALUE naming its subject** — a module never catches a throw to learn what happened.
