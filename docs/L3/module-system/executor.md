# L3 — `module-system` (executor): the install pseudocode, its activation loop, the deactivation, the invocation door, and the resolver's order

- **Layer:** L3 · **Module:** `module-system` · **Unit:** `modularity` · **Branch:** `main` · **Rev:** 2 — **THE INACTIVE PROJECTION JOINS THE EXECUTOR'S SURFACE** (`D-337`, `AN-42`): `inactive()` answers the ADMITTED modules whose co-effects are unsatisfied, so the bridge can carry the pair and the roster can paint "waiting on a provider". Rev 1 was **NEW: THE PSEUDOCODE HALF, SPLIT BY OWNER** (`AN-15`, `D-335`). `design.md` keeps the files, the contract shapes, the doors' decisions, the realm half, the guardrails and the debts; this page keeps §4–§5 — `install`, its activation loop, `deactivate`, the invocation door and the resolver's ordering — **with their NUMBERS UNMOVED** (`D-41`).
- **Inputs:** `docs/L2/module-system/interface.md` §1/§3/§5 and `execution.md` §6–§9; `docs/L3/module-system/design.md` §3 (the five doors) and `signatures.md`; `src/main/modules/{index,activation,resolver,moves}.ts`.
- **Write scope:** `docs/L3/module-system/` (brief §3); `src/**` read-only at this layer (`D-3`) · **Status:** LANDED — the pseudocode is the landed code's reading; the split moves TEXT and nothing else.

## 4. Pseudocode — `install`, its activation loop, `deactivate`, and the invocation door

```
install(delivery):
  loaded = loadDelivery(delivery); refused = Map(); out = Map()      # verdict order IS delivery order
  for src in loaded: for check in [s => admitSource(s), s => admitDeclaration(s, FOUNDATION)]   # host-api-token, then foundation-tool
    a = check(src); if !a.ok && !refused.has(src.name): refused.set(src.name, a)
  plan = resolve(standing ++ loaded.filter(s => !refused.has(s.name)), host.appVersion())  # §5, C-11
  if !plan.ok: return loaded.map(src => rejected(src, refused.get(src.name) ?? plan))
  for src in plan.order where src is IN THIS DELIVERY:   # activation follows the RESOLVER, not the delivery
    if refused.has(src.name): continue
    standing = records.get(src.name)
    if standing && standing.version === src.manifest.version: sendFrame(standing); out.set(src, 'no-op'); continue
    if standing: withdraw(standing, host.store)    # the entry's own inverses, contained
    made = activate(src)
    if made.ok: records.set(src.name, made.record)
    out.set(src, made.ok ? (standing ? 'updated' : 'installed') : rejected(src, made))
  order = plan.order.filter(name => records.has(name))
  return loaded.map(src => out.get(src) ?? rejected(src, refused.get(src.name)))
rejected(src, r) = {status: 'rejected', name: src.manifest.name, version: src.manifest.version, reason: `${r.reason}: ${r.subject}`}   # the NAME *and* the thing it refused (ASM-MS-3)
activate(src):                                       # its failure answers are an `ActivationOutcome`'s `{ok: false, reason, subject}` — neither a `Refusal` nor the door's `refuse(…)` (signatures.md §2)
  cap = src.manifest.capabilities; mains = Map(); reg = {tools: Set(), mains, handlers: Map(), refusal: null}   # mains: addressKey -> compiled main | null
  ctx = {store: refusingStore(),                     # the FOUR members, EXACTLY (L2 §3, §10)
         declare: d => { mains.set(addressKey(d.address), d.main ? compileMain(d.main) : null); return moduleHandle(src.name, addressKey(d.address)) },
         tool: (t, h) => { n = toolName(src.name, t); reg.tools.add(n); reg.handlers.set(n, h)   # the map the DOOR reads (§3)
                           if isFoundationTool(n): reg.refusal ??= {reason: 'foundation-tool', subject: n}; return n },
         log: (line, detail) => host.log(`module:${src.name}: ${line}`, detail)}
  try { compileMain(src.manifest.entry)(ctx) } catch e { return failed({reason: 'entry-threw', subject: msg(e)}) }
  c = compare(cap, reg)      # BOTH directions; a declaration with NO `main` is the passthrough arm and lawful (C-12)
  if c || reg.refusal: return failed(c ?? reg.refusal)     # nothing reaches the store before this comparison
  bindings = []
  for d in cap.listeners ?? []:                       # ONE store entry per DECLARATION (D-307, L2 §4)
    k = addressKey(d.address); h = moduleHandle(src.name, k)
    if d.main && !mains.get(k): return failed({reason: 'declaration-overstated', subject: k})   # C-12, dir. 1
    bindings.push({address: d.address, handle: h, main: mains.get(k) ?? undefined})
    host.store.listen(h, d.address)                   # the watching, under the declaration's ONE handle
    host.store.register(h, contained(mains.get(k) ?? passthrough(d.address)))   # the body; the wrapper is U3's
  if src.manifest.client: sendFrame(src)              # {module, client}, ONCE, by value (L2 §9)
  return {ok: true, record: {name: src.manifest.name, version: src.manifest.version, manifest: src.manifest,
                             tools: [...reg.tools], listeners: bindings, handlers: reg.handlers}}   # `Activation` never hands it out
deactivate(name):
  rec = records.get(name)
  if !rec: return {status: 'no-op', name}             # nothing stands: NO store call, no throw to contain
  failures = []
  for b in [...rec.listeners].reverse():              # reverse of the registration order (L2 §6)
    for verb in ['removeListener', 'unlisten']:       # ONE entry's two store-side halves, withdrawn as a UNIT:
      try host.store[verb](b.handle)                  #   a failed body-withdrawal ABORTS the pair, so the watch the
      catch e: failures.push({handle: b.handle, message: msg(e)}); break   # retry needs is never consumed (N2)
  if failures.length:                                 # the record STANDS, so the inverse stays retryable
    return {status: 'rejected', name, reason: `${failures[0].handle}: ${failures[0].message}`}
  records.delete(name); order = order.filter(n => n !== name)   # the handler map goes WITH the record (§3)
  return {status: 'deactivated', name}
invoke(toolName, args):                               # THE DOOR (L2 §11, ASM-MS-4): ONE route, re-read AT THE TURN
  for name in order:                                  # the STANDING records, never a table a listing handed out
    h = records.get(name)?.handlers.get(toolName)
    if !h: continue
    try return h(args)                                # the handler's OWN value, VERBATIM; `args` travels BY IDENTITY
    catch e: return refuse('handler-threw', toolName, msg(e))     # a throwing body is a VALUE, never a throw
  return refuse('tool-unknown', toolName, `no activated handler publishes ${toolName}`)
refuse(reason, subject, message) = {status: 'refused', reason, subject, message}   # D-105: four members, a VALUE
```

## 5. Pseudocode — the resolver's ordering (`L2` §7), and the one number it judges

```
resolve(candidates, appVersion):                   # its refusals are `{ok: false, reason, subject}` — a RESOLUTION answer and never a `Refusal` (no `status`, no `message`: signatures.md §2's `Resolution`)
  for c in candidates:
    if c.requires?.app && !satisfies(appVersion, c.requires.app):
      return gap('application-version-unsatisfied', `requires app ${c.requires.app}; ${appVersion} stands`)
    for dep in c.requires?.modules ?? []:
      held = byName(dep.name)
      if !held || !satisfies(held.version, dep.versionRange): return gap('dependency-unsatisfied', `requires ${dep.name} ${dep.versionRange}; ${held ? held.version : 'not admitted'}`)
  indegree = Map(c => 0); dependents = Map()                  # edges: dependency -> dependent, built per candidate
  for c, for dep in c.requires?.modules ?? []: dependents.get(dep.name).push(c); indegree(c) += 1
  ready = candidates.filter(indegree 0); order = []           # arrival order, so ties keep it — never a sort
  while ready.length: n = ready.shift(); order.push(n)
    for d in dependents.get(n) ?? []: if --indegree(d) === 0: ready.push(d)
  if order.length < candidates.length: return gap('dependency-cycle', `cycle among ${candidates.filter(c => !order.includes(c)).map(name)}`)
  return {ok: true, order}   # the FOUNDATION's own nodes precede every module's by construction, and
                             # `activations()` carries modules only, so no prefix is added here (C-6)
satisfies(version, range): ...   # `>`, `>=`, `<`, `<=`, `=` and a bare exact version, on dotted numerics; an UNPARSABLE range is UNSATISFIED — `L2` §7's refusal-by-name read at a range: one the authority cannot satisfy is named and refused, never silently satisfied
```


```boundary-declared
{"unit":"modularity","layer":"L3","module":"module-system","writes":[{"path":"docs/L3/module-system/executor.md","d":"D-337","why":"rev 2 \u2014 `inactive()` joins the executor's surface: the admitted-but-unsatisfied names, for the roster's row"},{"path":"src/shared/module-contract.ts","d":"D-337","why":"`ModuleExecutor.inactive()`","by":"L4"},{"path":"src/main/modules/index.ts","d":"D-337","why":"the projection: admitted order filtered by held-and-not-active","by":"L4"},{"path":"src/main/main.ts","d":"D-337","why":"`moduleBridgeResult` carries `inactive: modulePort.inactive()`","by":"L4"},{"path":"src/renderer/module-client.ts","d":"D-337","why":"the reading and the shape carry `inactive`, validated as a string array","by":"L4"},{"path":"src/renderer/secure-panels.ts","d":"D-337","why":"the roster's row appends ` (inactive: waiting on a provider)`","by":"L4"},{"path":"tests/module-pane.test.ts","d":"D-337","why":"the fake bridge answers `inactive: []`, and row 4 drives the marker through `applyAppState`","by":"L4"},{"path":"tests/integration/module-system/move-source.test.ts","d":"D-337","why":"`M-30(i)` asserts `inactive()` names the dependent","by":"L4"},{"path":"tests/integration/settings-carrier-retirement/app-state-delivery.test.ts","d":"D-337","why":"the bridge fixture's answer carries the member","by":"L4"},{"path":"demo/pane-drag-demo/demo.mjs","d":"D-337","why":"the bundle is a BUILD PRODUCT (`D-118`), regenerated by its own `build.mjs`","by":"L4"}]}
```
