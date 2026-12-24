// strata:marked-file rework — pins today's module machinery; the storeroom rework replaces it whole (D-30)
// tests/focus-tool.test.ts — THE RE-GRAINED BATTERY for `provident.focus`, wave F, after the focus retirement.
//
// CONTRACT NOW (the only source of truth): `docs/L2/mcp-surface/interface.md` — `§1` (the tool's
// published role bytes, before and after), `§2` (what the surface does with a call: validate the
// declared shape, make ONE invoke, answer verbatim), `§3` (THE ANSWER SHAPE — the record as the
// renderer re-read it after the write: `status`/`order`/`landing`/`rows`, plus the store's own
// `refused` member IFF the act's write was refused, plus the SEPARATE refusal arm
// `status`/`reason`/`message`/`address`), `§4` (`newTab`, and a target that names no standing row),
// `§5` (the description — prose, and not a battery's subject), `§6` (what the surface does not do)
// and `§7` (THE DISPOSITIONS, row by row). The record's own read answer is
// `docs/L2/store-tabs-record/interface.md` §2 and its refusal vocabulary is §3.
//
// THE ARCHIVED `docs/specs/focus-tool.md` (filed at `archive/gate-corpus-2026-10-29/specs/
// focus-tool.md`) IS THE GATE-ERA RECORD: every `§2.x`/`§3.x`/`§0A`/`§5.U` cite below names ITS
// clause so a reader can audit where a claim came from, and NO row reads its sentences as its
// subject.
//
// THE DELETION (D-141, D-142). The answer shape that was the renderer focus model's
// `{ activeId, entries, opened }` DOES NOT SURVIVE. The act is the TAB RECORD's, at `['tabs']` on
// the `file` tier, and the answer is the record as the renderer re-read it after the write. The
// three deleted names appear in NO answer fixture and in NO assertion about an answer, and the
// one-to-one reading is fixed here once: `activeId` → `landing` (the record's DERIVED landing
// entry, D-76), `entries` → `order` (and `rows` for row content), and `opened` → NOTHING — an
// opening is read off `order` GROWING BY ONE, because no arm carries an opening witness.
//
// THE ROLE BYTES ARE UNMOVED: the name `provident.focus`, the title `Focus a target`, the declared
// `{ target?, newTab? }` shape, the `dispatch` gate group and the ONE invoke seam.
//
// THE MARK, AND WHAT IT MEANS (D-30, D-40): this file carries the file-scope `rework` mark, so
// EVERY row here reports ON NOTICE and nothing in it gates. The rows that pin the DELETION are
// named rather than left to a reader's inference, and EACH NAMES ITS OWN EDIT: this file's
// `G4-E1`…`G4-E4` headstones read `src/renderer/renderer.ts` and are RED until L1 §6 `E-1`
// lands — the renderer's focus-carrier route, its transition call, its verb choice and its
// refusal derivation are deleted whole, and the record's `['tabs']`/`file` write route stands in
// their place — while the register's `P-FT-RS-1` drive (3) scans `src/main/mcp-server.ts` and is
// RED until `E-5`, the registration's DESCRIPTION edit, lands.
//
// THE REGISTER (`§5.5.1` + `§5.5.4` of the archived record) RIDES THIS SUITE (leg 1):
// `tests/focus-tool-register.ts` — a NON-test module, so it is never collected as a suite —
// carries the TWENTY typed rows / TWENTY terms / declared total `73`, and `REGISTER-EXEC-1` below
// EXECUTES them. Every row id, strategy id, term and cap is UNMOVED by this re-grain: the ids keep
// their cells under a RE-GRAIN or a HEADSTONE, never a retirement, so no count is orphaned.
//
// AUTHORING ORDER (`§4.2`): (a) the EXISTENCE rows → (b) the ROUTE rows → (c) the SHAPE rows
// → (d) the REFUSAL/READINESS and NEGATIVE rows → (e) the IDENTITY and SEMANTICS rows →
// (f) the register's remaining rows.
//
// ===========================================================================
// STATE ENUMERATION (the states this file drives), BEFORE a single assertion
// ===========================================================================
// HAPPY STATES (`§3.1`): M-1 a target the record seats · M-2 `newTab: true` (one row opened) ·
//   M-3 no arguments at all · M-4 the act's write REFUSED · M-5 a second identical call ·
//   M-6 the registration path.
// FAIL-STATES (`§3.2`): F-1 an own enumerable key outside `{target,newTab}` · F-2 the
//   renderer NOT READY · F-3 the store's refusal, carried as a VALUE (never a throw) · F-4 the
//   group disabled · F-5 a malformed answer passed through · F-6 an `id`-valued argument refused.
// ARGUMENT STATES (`§2.2`(C) `S-1`…`S-7`): target absent · target present · `newTab` absent ·
//   `newTab: true` · refusal · NOT READY · unknown key · `newTab` present and not `true`.
// INVARIANTS (`§3.3 I-1`…`I-13`), the STATIC rows (`§3.4 R-1`…`R-10`), the FIVE NEGATIVE
// CLAIMS (`§2.4`), the CENSUS (`§5.2` item 4 `C-a`…`C-c`, `E-a`…`E-d`, `N-5`, `N-11`) and
// the SEVEN MATRIX ROWS (`§5.U`) each carry their own row below.
//
// LAYER HONESTY (`§2.4`'s fence; `C-10`): every row here is `[T]` harness-side evidence.
// NO WINDOW BOOTS. The notify and re-render rows claim NO MORE THAN "no notification was
// invoked and the name sets are unchanged" — never that a real window did not re-render.
import { describe, it, expect } from 'vitest'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { ProvidentMcpServer } from '../src/main/mcp-server.js'
import { SecurityGate, groupForTool } from '../src/main/security.js'
import type { RpcMethod } from '../src/shared/types.js'
import {
  REGISTER, STOP_RULE_PROBE, DECLARED_TERMS, EXPECTED_ALL_TOOLS, EXPECTED_GROUPS,
  EXPECTED_MUTATING, DECLARED_MEMBERS, REQUIRED_MEMBERS, OPTIONAL_MEMBER, REFUSAL_ARM_MEMBERS,
  REFUSED_ALWAYS_MEMBERS, REFUSED_CARRIED_MEMBERS,
  DELETED_SHAPE_MEMBERS, CAP_PER_ROW, CAP_TOTAL,
  DECLARED_TOTAL, AS_FILED_TOTAL, AS_FILED_DECLARED_TERMS, EXECUTED_CELLS_SUM_AT_SETTLEMENT,
  DECLARED_TERM_CHAIN, DECLARED_DOMAIN_SUBTOTALS, DECLARED_TYPE_SUBTOTALS,
  DECLARED_BOUNDED_ROWS, DECLARED_READING_CLASSES, ENUMERATED_ROW_IDS, EXECUTED_CELLS_SUM,
  runRegister, reportDiagnostics, read, stripComments, scanLines, modelRuleSites, liveAllTools, liveRpcMethods,
  liveMutatingMethods, liveValidGroups, focusRouteSource, routeRegion, routeMarkerExtent,
  routeHandlerExtent, inRouteRegion, assertDeclaredShape, assertOptionalMember, assertRefusalArm,
  assertRefusedLedger, keysOf,
  recorder, newServer, callTool, callHandler, assertOneFocusCall, thrown,
  recordAnswer, refusalAnswer, storeRefused, recordRow, readingArm, deletedShapeSites,
  guardedKeysOf,
  wiringSource, wiringFocusRegion, wiringVerbChoiceSites, wiringRefusalDerivationSites,
  wiringTabsWriteSites,
} from './focus-tool-register.js'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const TOOL_NAME = 'provident.focus'
const METHOD = 'focus'
const TEST_REL = 'tests/focus-tool.test.ts'
/** **THE BATTERY'S CONTRACT NOW** — `docs/L2/mcp-surface/interface.md` (`X-3`). */
const CONTRACT_REL = 'docs/L2/mcp-surface/interface.md'
/** **THE ARCHIVED GATE-ERA RECORD** — cited by the `§2.x`/`§3.x`/`§0A` clauses below so a reader
 *  can audit a claim's provenance; pinned as FILED by `X-6b` and never read as this tool's
 *  answer (`docs/L2/mcp-surface/interface.md` §7). */
const SPEC_REL = 'archive/gate-corpus-2026-10-29/specs/focus-tool.md'
const RENDERER_REL = 'src/renderer/renderer.ts'

/** The `RpcMethod` union's 28 declared members, `'focus'` INCLUDED (`§5.2` item 4 `E-b`).
 *  This record is EXHAUSTIVE over the union: a member added to it is a `tsc` error here and
 *  at the additive `npm run typecheck:tests` leg — THE TYPE WALL (`§5.U` site 5). The five
 *  `data.*` members are the sixth group's bridge routes
 *  (`docs/L1/central-data-census-exception.md` §4: `RpcMethod` 22 → 27; D-11). */
const RPC_METHOD_CENSUS: Record<RpcMethod, true> = {
  dispatch: true, renderedHtml: true, markdown: true, listTargets: true, nodeState: true,
  load: true, op: true, export: true, validate: true, teardown: true,
  'code.get': true, 'code.set': true, 'code.create': true, 'code.delete': true,
  'code.validate': true, 'code.load': true, 'code.loadBatch': true, journal: true,
  'module.install': true, 'module.update': true, 'module.list': true, focus: true,
  'data.read': true, 'data.write': true, 'data.delete': true, 'data.list': true, 'data.journal': true, 'data.rollback': true,
    // **THE DOM-FOCUS ACT OF D-417**: a method, and the map is total over RpcMethod.
    focusNode: true,
    // **D-431's WINDOW ACTS**: main-side, and the tool's own arm answers it.
    window: true,
}

/** The default gate's registered subset (`§5.2` item 4 `C-c`: `7 → 8`). */
const EXPECTED_DEFAULT_GATE_TOOLS: string[] = [
  'provident.stream',
  'provident.dispatch', 'provident.focus_node', 'provident.get_rendered_html', 'provident.get_markdown',
  'provident.list_targets', 'provident.get_node_state', 'provident.code.get',
  'provident.code.validate', 'provident.focus', 'provident.window',
]

// ===========================================================================
// 1. THE EXISTENCE ROWS (`§3.5`) — authoring order `§4.2` item (a)
// ===========================================================================
describe('§3.5 X-1..X-7 — the existence rows', () => {
  it('X-1 — `provident.focus` IS in `ALL_TOOLS` and the `RpcMethod` member EXISTS', () => {
    const tools = liveAllTools()
    const rpc = liveRpcMethods()
    expect(tools, `§2.1 item 1 — the tool must be an ALL_TOOLS member (27 at this head). Measured: ${JSON.stringify(tools)}`).toContain(TOOL_NAME)
    expect(rpc, `§2.1 item 3 / the layer map's site 5 — the RpcMethod union must carry '${METHOD}'. Measured: ${JSON.stringify(rpc)}`).toContain(METHOD)
  })

  it("X-1b — the renderer's method SWITCH carries the matching case (the TYPE WALL and the switch must AGREE)", () => {
    expect(read(RENDERER_REL), `the layer map's site 6 — case '${METHOD}': must exist, or the union and the switch disagree.`).toMatch(new RegExp("case[ ]+'" + METHOD + "'[ ]*:"))
  })

  it('X-3 — the battery\'s contract document EXISTS at its pinned path', () => {
    // THE RE-GRAIN: the subject of this row is the document the battery's claims are now read
    // against — `docs/L2/mcp-surface/interface.md` (§3 the answer shape, §5 the description,
    // §7 the dispositions). The gate-era spec is the ARCHIVED record `X-6b` pins, cited and not
    // asserted; it is no longer the contract of this tool's answer (`docs/L2/mcp-surface/
    // interface.md` §7, D-141/D-142).
    expect(existsSync(join(ROOT, CONTRACT_REL)), `X-3 — the battery's contract must be filed at <${CONTRACT_REL}>; its §3 is the answer shape every row below reads.`).toBe(true)
    expect(existsSync(join(ROOT, SPEC_REL)), `X-3 — and the ARCHIVED gate-era record is still filed at <${SPEC_REL}>: cited, never asserted.`).toBe(true)
  })

  it('X-6 — this file is in the diff scope (`§5.1` row 5) and is non-empty', () => {
    expect(existsSync(join(ROOT, TEST_REL)), "§5.1 row 5 — this file is the red set's own home.").toBe(true)
    expect(read(TEST_REL).length, '§5.1 row 5 — non-empty, so its existence is a real reading.').toBeGreaterThan(1000)
  })

  it("X-6b — the unit's two INPUT RECORDS exist and are frozen", () => {
    expect(existsSync(join(ROOT, 'archive/gate-corpus-2026-10-29/specs/focus-tool-review.md')), 'the gate-1 record must exist.').toBe(true)
    expect(existsSync(join(ROOT, 'archive/gate-corpus-2026-10-29/specs/focus-tool-adoption-dossier.md')), 'the STEP-0 dossier must exist (`G-2`).').toBe(true)
  })

  it('X-7 / N-5 — the consumed module\'s spec-existence row now reads `true` (the row this pass FLIPS)', () => {
    const src = read('tests/focus-model.test.ts')
    expect(src.includes("archive/gate-corpus-2026-10-29', 'specs', 'focus-tool.md'"), "N-5 — the site that pins whether this unit's spec exists.").toBe(true)
    expect(
      src.includes("existsSync(join(ROOT, 'archive/gate-corpus-2026-10-29', 'specs', 'focus-tool.md')),"),
      '§5.2 item 4 N-5 — the spec IS filed, so that row must read `true` (`CURRENT STATE` item 6).',
    ).toBe(true)
  })

  it('X-8 / RT-5(b) — THE ROUTE REGION IS BOUNDED BY THE CONTRACT AND ITS FIRST LINE IS NOT THE MARKER (`§5.5.2` item 4b)', () => {
    // THE MEASURED DEFECT THIS ROW EXISTS FOR: the as-filed reader sliced from the FIRST QUOTED
    // OCCURRENCE OF THE TOOL NAME to end-of-file, so an occurrence of that quoted name ANYWHERE
    // ELSE moved every scan row's region — which is how `P-FT-ID-2`'s "the tool re-derived no
    // rule" scan reddened against a legitimate `===` in the SHARED `graph` loop.
    //
    // AND THE SECOND DEFECT, THE PREVIOUS PASS'S: the region began ON the marker line, whose own
    // text is `if (allowed.includes('provident.focus'))` — a line carrying the very `.includes(`
    // a route scan forbids, so every scan row was handed a pattern its own region always carried
    // and no implementation could hold it.
    //
    // AND THE THIRD DEFECT, THIS PASS'S (conflict 2): moving `start` past the marker line made
    // the region the marker block's BODY ONLY, and the tool's own route bytes — its handler, its
    // declared-members list and its key guard, which live at the module's TOP LEVEL — ended up
    // OUTSIDE the scanned region, so the scans read a region the tool's bytes no longer inhabited
    // and measured nothing of the tool's. THE REGION NOW STARTS AT THE MARKER BLOCK'S END IN THE
    // SENSE THE CONTRACT STATES: the marker LINE is outside it, and THE TOOL'S OWN ROUTE BYTES —
    // its schema, its handler and its guards — are INSIDE it. The claim is now a READING of the
    // handler span, asserted below, rather than a description of it.
    //
    // AND THE FOURTH DEFECT, THE PASS AFTER (measured `1 failed / 89 passed`): the region's END was
    // the next POSITIVE `if (allowed.includes(…))` marker, which cannot see the `provident.data.*`
    // registrations' own gate (`if (!allowed.includes(name)) continue`) — so the region ran THROUGH
    // the `dataTools` literal into a sibling's descriptions and `P-FT-RS-1`'s scan for the deleted
    // three names hit `provident.data.write`'s `entries`, a DATA-JOURNAL word. **THE ROW WAS RED ON A
    // SIBLING'S PROSE**, and the repair is the REGION's, never that description's: a battery that
    // greens by editing its subject's neighbours is the one thing this row's own comment forbids.
    // The region now ENDS at the marker block's own closing brace, and the assertion below says so.
    const region = routeRegion()
    expect(region, `RT-5(b) — the contract-named region must be LOCATABLE: the tool's own \`allowed.includes('${TOOL_NAME}')\` registration block is its marker.`).not.toBe(null)
    const marked = region as NonNullable<ReturnType<typeof routeRegion>>
    const extent = routeMarkerExtent()
    expect(extent, 'RT-5(b) — the marker line itself must be readable, or the boundary below is not a reading.').not.toBe(null)
    const m = extent as NonNullable<ReturnType<typeof routeMarkerExtent>>
    expect(marked.name, 'RT-5(b) — the marker is the tool row itself, not a neighbouring registration.').toBe(TOOL_NAME)
    // THE REGION'S EXTENT, IN THIS FILE'S OWN TERMS: `start` is AT OR AFTER the marker line's end,
    // so the marker line — and its own `.includes(` — is OUTSIDE the region read.
    expect(marked.start, 'RT-5(b) — the region STARTS AFTER THE MARKER LINE (never on it): the marker line carries `.includes(`, which the scans below forbid.').toBeGreaterThanOrEqual(m.markerLineEnd)
    expect(inRouteRegion(m.markerStart), 'RT-5(b) — the marker BYTE is OUTSIDE the region (the region\'s own first line is therefore not the marker).').toBe(false)
    expect(inRouteRegion(m.markerStart + m.markerLength), 'RT-5(b) — the marker MATCH is outside the region too; the region begins after its line terminator.').toBe(false)
    const src = read('src/main/mcp-server.ts')
    expect(marked.end, 'RT-5(b) — the region ENDS before the NEXT registration block (never at end-of-file), so a sibling tool\'s bytes are not scanned as this route.').toBeLessThan(src.length)
    expect(marked.end, 'RT-5(b) — and the region is BOUNDED at its end (end > start) rather than empty.').toBeGreaterThan(marked.start)
    expect(marked.end, 'RT-5(b) — the region ends at the MARKER BLOCK\'S OWN CLOSING BRACE (`§5.5.2` item 4b): the block the marker introduces is the tool\'s bytes, and the next POSITIVE marker is not a bound — it cannot see a `!allowed.includes(…)` group gate, which is how the region once ran into a sibling\'s descriptions.').toBe(m.blockEnd)
    const body = focusRouteSource() ?? ''
    expect(body.length, 'RT-5(b) — the bounded region is NON-VACUOUS: non-empty, so every scan row still reads real bytes at green time.').toBeGreaterThan(0)
    // THE TOOL'S OWN BYTES ARE INSIDE THE REGION (conflict 2, asserted as a READING): the handler
    // span carries `function focusHandler`, the declared-members list and the key guard, and every
    // byte of it is inside the region the scans read — while the marker line is not.
    const handler = routeHandlerExtent()
    expect(handler, 'RT-5(b) — the tool\'s own handler span must be LOCATABLE (`function focusHandler` … the key guard\'s close), or the "the tool\'s own bytes are inside the region" claim is not a reading.').not.toBe(null)
    const h = handler as NonNullable<ReturnType<typeof routeHandlerExtent>>
    for (const need of ['function focusHandler', 'DECLARED_ARGUMENTS', 'function keyAllowed']) {
      expect(h.body.includes(need), `RT-5(b) — the handler span carries the tool's own byte '${need}' (\`§5.1\` row 1's handler and its guard).`).toBe(true)
      expect(body.includes(need), `RT-5(b) — and THAT BYTE IS INSIDE THE SCANNED REGION: '${need}' must be read by every scan row, or the region the rows read is one the tool's bytes do not inhabit (conflict 2).`).toBe(true)
    }
    expect(body.includes("if (allowed.includes('"), 'RT-5(b) — the region STARTS AT THE MARKER BLOCK\'S END: no marker line of the tool\'s own is inside the scanned bytes (that line is what carried the forbidden `.includes(`).').toBe(false)
    // THE BOUNDED-REGION CLAIM, KEPT AND STRENGTHENED (never weakened by the move): a SECOND
    // RESOLUTION PATH, a NEW EXPORT or an alias written INSIDE the tool's own block OR INTO ITS
    // HANDLER is INSIDE this region — so it is read by the scan below and FAILS rather than
    // escaping the reading. Both falsifiers are driven here.
    const controlBlock = `${body}\nif (allowed.includes('provident.focus')) { return 'aliased-resolution-path' }\nconst secondPath = 'focus'\n`
    expect(scanLines(controlBlock, /===|\.includes\s*\(/).length, 'RT-5(b) control (a) — a SECOND RESOLUTION PATH written inside the block the marker introduces is INSIDE the region and IS caught by the scan.').toBeGreaterThan(0)
    const controlHandler = `${h.body}\n  const minted = crypto.randomUUID()\n`
    expect(scanLines(controlHandler, /randomUUID/).length, 'RT-5(b) control (b) — a MINTING site written INTO THE TOOL\'S OWN HANDLER is inside the region too: the handler span is appended to the scanned bytes, so the tool\'s own bytes are measured, not skipped.').toBeGreaterThan(0)
    for (const foreign of ["if (allowed.includes('provident.get_rendered_html'))", "if (allowed.includes('provident.get_node_state'))"]) {
      expect(body.includes(foreign), `RT-5(b) — the region must NOT reach a SIBLING registration block ('${foreign}' is outside it).`).toBe(false)
    }
    // THE MEASURED DEFECT THIS ROW NOW ALSO FENCES (the fourth): the sibling registrations below the
    // focus block are gated by a NEGATIVE read, so a next-positive-marker bound ran past them and
    // `P-FT-RS-1` read `provident.data.write`'s own description (`entries` as a JOURNAL word). The
    // region must end at the focus block, or a scan row reports on a tool that is not this one.
    expect(body.includes('provident.data.'), 'RT-5(b) — the region ENDS at the focus block: NO `provident.data.*` registration is inside the bytes every scan row reads, so no sibling tool\'s description can red or green this route.').toBe(false)
    expect(marked.bound, 'RT-5(b) — and the bound is the BLOCK\'S OWN CLOSE (read as a brace match), not a marker scan of any polarity.').toBe('block-close')
    // THE SCAN'S OWN READING, OVER THE WHOLE REGION (the tool's own bytes INCLUDED): the region is
    // free of a `===\s*`, an `.includes(` or an `.indexOf(` SITE. THIS READING IS DELIBERATELY NOT
    // ASSERTED HERE AS A PASS — the region now carries the tool's own guard, so it is a MEASUREMENT
    // of the tool (reported by the rows that own the claim, `I-10`/`ID-2`), never a shape this row
    // may require the region to have. A pass asserted here would re-commit the exact defect this
    // row exists for: engineering the region until the tool's own bytes are out of it.
    const sites = scanLines(stripComments(body), /===\s*|\.includes\s*\(|\.indexOf\s*\(/)
    expect(sites.every((line) => !line.includes("if (allowed.includes('")), `RT-5(b) — the ONLY \`.includes(\` sites inside the region belong to the TOOL'S OWN BYTES (never the marker line): measured ${JSON.stringify(sites)}`).toBe(true)
  })
})

// ===========================================================================
// 2. THE HAPPY STATES (`§3.1 M-1`…`M-6`)
// ===========================================================================
describe('§3.1 M-1..M-6 — one row per valid/happy state', () => {
  it('M-1 (a) a target the record seats: the record arm, `landing` naming it, `refused` ABSENT', async () => {
    // THE RE-GRAINED ANSWER (`docs/L2/mcp-surface/interface.md` §3): the record as the renderer
    // re-read it after the write — `status`/`order`/`landing`/`rows`. `landing` is the record's
    // DERIVED landing entry (`docs/L2/store-tabs-record/interface.md` §1, D-76), never a member
    // this tool computed.
    const answer = recordAnswer(['node-1', 'node-2'], 'node-1', [recordRow('node-1', { active: true }), recordRow('node-2')])
    const rec = recorder([answer])
    const got = (await callTool(newServer(rec.backend), TOOL_NAME, { target: 'node-1' })) as Record<string, unknown>
    assertOneFocusCall(rec, 'M-1')
    expect(got, 'M-1 — the record members are the record\'s own values, copied VERBATIM (`§3.3 I-5`).').toEqual(answer)
    assertDeclaredShape(got, 'M-1')
    assertOptionalMember(got, false, 'M-1')
    expect(got['landing'], 'M-1 — the identity the answer refers to is the record\'s DERIVED landing.').toBe('node-1')
    expect(got['order'], 'M-1 — the record\'s stored seat, in its own order.').toEqual(['node-1', 'node-2'])
    expect(Object.keys(got).sort(), 'M-1 / `§3.3 I-6` — the five REQUIRED members, in any order; `refused` ABSENT (not `undefined`).').toEqual([...REQUIRED_MEMBERS].sort())
    expect('refused' in got, 'M-1 — no `refused` own key outside a refused write (`§0A` note 4).').toBe(false)
    expect(deletedShapeSites(JSON.stringify(got)), 'M-1 — and NO deleted-shape member (`activeId`/`entries`/`opened`) is anywhere in the answer.').toEqual([])
  })

  it('M-1 (b) the arguments reach the renderer BY IDENTITY (`§2.3` item 3)', async () => {
    const rec = recorder([recordAnswer([], '', [])])
    await callTool(newServer(rec.backend), TOOL_NAME, { target: 'a b ', newTab: false })
    const passed = assertOneFocusCall(rec, 'M-1(b)') as Record<string, unknown>
    expect(passed, "M-1(b) — the caller's own values: no trim, no coercion, no re-keying.").toEqual({ target: 'a b ', newTab: false })
  })

  it('M-2 `newTab: true`: the flag is passed through, the record opens ONE row, no member added', async () => {
    // `newTab: true` opens ONE new record row carrying the caller's target and seats it active
    // (`docs/L2/mcp-surface/interface.md` §4, L1 §8 `ASM-1`); the id that row carries is the
    // RENDERER's mint, so the tool invents no identity and the answer simply reports it.
    const answer = recordAnswer(['a', 'a-2'], 'a-2', [recordRow('a'), recordRow('a-2', { target: 'a', active: true })])
    const rec = recorder([answer])
    const got = (await callTool(newServer(rec.backend), TOOL_NAME, { target: 'a', newTab: true })) as Record<string, unknown>
    const passed = assertOneFocusCall(rec, 'M-2') as Record<string, unknown>
    expect(passed['newTab'], 'M-2 — the flag reaches the renderer by identity.').toBe(true)
    expect(got, "M-2 — the record's own answer, verbatim (`§2.3` item 2).").toEqual(answer)
    expect((got['order'] as unknown[]).length, 'M-2 — the opening is read off `order`: it carries the standing row and the one the act opened.').toBe(2)
    expect(got['landing'], 'M-2 — and the landing is the row the record derived as active.').toBe('a-2')
    expect(Object.keys(got).sort(), 'M-2 — no member added by the tool; `refused` ABSENT on this landed act.').toEqual([...REQUIRED_MEMBERS].sort())
    assertOptionalMember(got, false, 'M-2')
  })

  it('M-3 no arguments at all: `{}` and an OMITTED arguments member are the same call (`§0A` note 3(a))', async () => {
    const shapes: Array<{ label: string; args: unknown; omit: boolean }> = [
      { label: 'an empty arguments object', args: {}, omit: false },
      { label: 'the arguments member OMITTED', args: undefined, omit: true },
    ]
    for (const shape of shapes) {
      const rec = recorder([recordAnswer([], '', [])])
      const got = (await callTool(newServer(rec.backend), TOOL_NAME, shape.args, { omitArguments: shape.omit })) as Record<string, unknown>
      assertOneFocusCall(rec, `M-3 (${shape.label})`)
      expect(Object.keys(got).sort(), `M-3 (${shape.label}) — the declared shape, no special case: the five required members, \`refused\` ABSENT.`).toEqual([...REQUIRED_MEMBERS].sort())
      assertOptionalMember(got, false, `M-3 (${shape.label})`)
    }
  })

  it('M-4 the act\'s write was REFUSED: the record arm WITH the store\'s `refused` and NO sixth member', async () => {
    // THE STORE'S REFUSAL RIDES THE SAME OBJECT (`docs/L2/mcp-surface/interface.md` §3, ASM-7):
    // `refused` is the store surface's own refusal answer carried UNCHANGED — `status` included —
    // and the record members beside it are the record as it still stands.
    // THE WIDENED FIXTURE (`docs/L2/mcp-surface/interface.md` §3 rev 3, ASM-10): the writer here
    // sends ALL THREE carried members, so the surface dropping any one of them is a red, and the
    // `log` is an array of plain `DataLogEntry` records (`src/main/data/types.ts`, D-103, D-107).
    const refused = storeRefused('declared-tier', "the tab record stands at 'file'", {
      storeStatus: 'ConstraintPassRefused',
      path: ['tabs'],
      log: [
        { kind: 'constraint-check', id: 'tabs-must-stand', opId: null, message: "the tab record stands at 'file'", state: null },
        { kind: 'outcome', id: null, opId: null, message: 'the pass closed as a refusal', state: 'KC-3' },
      ],
    })
    const answer = recordAnswer(['x'], 'x', [recordRow('x', { active: true })], refused)
    const rec = recorder([answer])
    const got = (await callTool(newServer(rec.backend), TOOL_NAME, { target: 'x' })) as Record<string, unknown>
    assertOneFocusCall(rec, 'M-4')
    expect(got, "M-4 — the store's own refusal member, carried VERBATIM (`§0A` note 4).").toEqual(answer)
    assertDeclaredShape(got, 'M-4')
    assertOptionalMember(got, true, 'M-4')
    expect(Object.keys(got).sort(), 'M-4 — the five reading members plus the optional `refused` the refused write carries; no sixth member.').toEqual([...DECLARED_MEMBERS].sort())
    expect(Object.keys(got['refused'] as Record<string, unknown>).sort(), "M-4 — `refused`'s own key set is EXACTLY what the store sent: no member invented, none dropped.").toEqual(Object.keys(refused).sort())
    assertRefusedLedger(got['refused'], refused, 'M-4 refused member')
    expect(got['status'], "M-4 — `status` keeps reporting the RECORD's read: a refused write is not converted into a success, nor the success into a refusal.").toBe('committed')
  })

  it('M-5 a SECOND identical call is a SECOND renderer call (`§2.3` item 5)', async () => {
    const settled = recordAnswer(['n'], 'n', [recordRow('n', { active: true })])
    const rec = recorder([settled, settled])
    const server = newServer(rec.backend)
    await callTool(server, TOOL_NAME, { target: 'n' })
    await callTool(server, TOOL_NAME, { target: 'n' })
    expect(rec.calls.map((c) => c.method), 'M-5 — two calls, two renderer calls (a cache hit would show ONE).').toEqual([METHOD, METHOD])
  })
  it('M-6 the registration path: registered ONCE under the EXISTING `dispatch` group, ON by default', () => {
    const allowed = newServer(recorder([{}]).backend).allowedToolNames()
    expect(allowed, 'M-6 — registered under the default gate (no human grant, `§2.1` item 2).').toContain(TOOL_NAME)
    expect(allowed.filter((n) => n === TOOL_NAME), 'M-6 — registered ONCE.').toHaveLength(1)
    expect(groupForTool(TOOL_NAME), 'M-6 / `§2.2` X-2 — the EXISTING `dispatch` group.').toBe('dispatch')
  })
})

// ===========================================================================
// 3. THE FAIL-STATES (`§3.2 F-1`…`F-6`)
// ===========================================================================
describe('§3.2 F-1..F-6 — one fail-safe row per documented fail-state', () => {
  it('F-1 an own enumerable key outside `{target,newTab}`: an error NAMING the key, BEFORE any renderer call', async () => {
    const rec = recorder([recordAnswer([], '', [])])
    const message = await thrown(() => callHandler(newServer(rec.backend), TOOL_NAME, { id: 'x' }))
    expect(message, 'F-1 / `§0A` note 3(d) — the malformed call does NOT return a `refused` record and does NOT succeed.').not.toBe(null)
    expect(message, `F-1 — the error names the REJECTED KEY. Measured: ${String(message)}`).toContain('id')
    expect(rec.calls, 'F-1 / `I-12` — an invalid call crosses NO IPC boundary.').toEqual([])
  })

  it("F-2 the renderer is NOT READY: rejects with the backend's readiness error, state UNTOUCHED", async () => {
    const rec = recorder([], 'renderer not ready (timeout 5000ms)')
    const message = await thrown(() => callTool(newServer(rec.backend), TOOL_NAME, { target: 'a' }))
    expect(message, 'F-2 / `§2.4` row 5 — a pre-ready call must REJECT.').not.toBe(null)
    expect(message, `F-2 — the readiness error form. Measured: ${String(message)}`).toMatch(/renderer not ready \(timeout \d+ms\)/)
    expect(rec.calls.map((c) => c.method), 'F-2 — exactly ONE attempt: nothing queued, no retry, no fallback.').toEqual([METHOD])
  })

  it("F-3 a STORE refusal is a VALUE carried as `refused` — never a throw", async () => {
    // THE RE-GRAINED CLAIM (`docs/L2/mcp-surface/interface.md` §3, class 1): the store's refusals
    // (`declared-tier`, `parent-absent` and the store's own statuses) are the STORE's judgement
    // travelling through a surface that transforms nothing. They arrive as the `refused` member —
    // a value, on the answer — and are NEVER converted into this tool's throw: the tool mints one
    // refusal class only, and that class is its ARGUMENTS' (`docs/L2/mcp-surface/interface.md` §3,
    // class 2; `§3.3 I-13`).
    const refused = storeRefused('parent-absent', 'the tab record does not stand')
    const rec = recorder([recordAnswer([], '', [], refused)])
    const message = await thrown(() => callTool(newServer(rec.backend), TOOL_NAME, { target: 'no' }))
    expect(message, 'F-3 — a refusal is a VALUE: only TWO throw classes are declared, and this is not one of them (`§3.3 I-13`).').toBe(null)
    const got = (await callHandler(newServer(recorder([recordAnswer([], '', [], refused)]).backend), TOOL_NAME, { target: 'no' })) as Record<string, unknown>
    expect(got['refused'], 'F-3 — and the refusal is CARRIED, verbatim, as the answer\'s own `refused` member.').toEqual(refused)
  })

  it("F-4 the group is DISABLED: not registered / not listed — the endpoint's existing semantics", () => {
    const gate = new SecurityGate().apply({ disable: ['dispatch'] })
    expect(gate.enabled.has('dispatch'), 'F-4 — the drive: `dispatch` is OFF.').toBe(false)
    expect(newServer(recorder([{}]).backend, gate).allowedToolNames(), 'F-4 / `RT-5` — the tool does not register.').not.toContain(TOOL_NAME)
  })

  it('F-5 a MALFORMED renderer answer is passed through — no shape guard, nothing coerced (the FENCE)', async () => {
    // **A RECORD-SHAPED BUT WRONG FIXTURE**: the members are four of the record arm's names, and every
    // value is the wrong sort — `order` a number, `landing` an array, `rows` a string. The tool is a
    // thin adapter and NOT a validation boundary over the ANSWER (`§0A` note 5), so the malformed
    // object passes through untouched, member for member.
    const malformed = { status: 'committed', order: 5, landing: ['not-an-id'], rows: 'not-a-row-array' }
    const got = (await callHandler(newServer(recorder([malformed]).backend), TOOL_NAME, {})) as Record<string, unknown>
    expect(got, 'F-5 / `§0A` note 5 — the tool is NOT a validation boundary: it guards nothing and coerces nothing.').toEqual(malformed)
    expect(Object.keys(got).sort(), 'F-5 — the malformed answer keeps its own key set: nothing added, nothing dropped, nothing re-keyed.').toEqual(Object.keys(malformed).sort())
  })

  it("F-6 a caller supplies an `id`-valued argument: refused by F-1's rule (the SHAPE FENCE)", async () => {
    const rec = recorder([{}])
    const message = await thrown(() => callHandler(newServer(rec.backend), TOOL_NAME, { target: 'a', id: 'minted' }))
    expect(message, 'F-6 — an added `id` member is NOT in the declared shape.').not.toBe(null)
    expect(rec.calls, 'F-6 — the refusal crosses no IPC boundary.').toEqual([])
  })
})

// ===========================================================================
// 4. THE SEMANTICS TABLE (`§2.2`(C) `S-1`…`S-7`)
// ===========================================================================
describe('§2.2(C) S-1..S-7 — every ANSWERED argument state', () => {
  it('S-2 `target` present: passed through UNINTERPRETED', async () => {
    const probes: unknown[] = ['plain', ' padded ', 'unicode-pad', '', 0, null, { nested: true }, ['a']]
    for (const target of probes) {
      const rec = recorder([recordAnswer([], '', [])])
      await callTool(newServer(rec.backend), TOOL_NAME, { target })
      const passed = assertOneFocusCall(rec, `S-2 (target=${JSON.stringify(target)})`) as Record<string, unknown>
      expect(passed['target'], 'S-2 — the target reaches the renderer BY IDENTITY.').toEqual(target)
    }
  })

  it('S-3 `newTab: true` opens ONE record row for the same target: the tool mints nothing', async () => {
    // THE ANALOGUE READING (`docs/L2/mcp-surface/interface.md` §4): there is no `opened` member in
    // any arm, so an opening is read off `order` GROWING BY ONE and off `landing` naming the row the
    // act seated. The id that row carries is the RENDERER's mint — the tool invents no identity.
    const answer = recordAnswer(['t', 't-2'], 't-2', [recordRow('t'), recordRow('t-2', { target: 't', active: true })])
    const rec = recorder([answer])
    const got = (await callTool(newServer(rec.backend), TOOL_NAME, { target: 't', newTab: true })) as Record<string, unknown>
    expect(got['order'], 'S-3 — the record\'s own order, with the opened row appended and nothing else moved.').toEqual(['t', 't-2'])
    expect(got['landing'], "S-3 — the returned identity is the record's own DERIVED landing: the row the act seated.").toBe('t-2')
    expect(Object.hasOwn(got, 'opened'), 'S-3 — and NO `opened` member exists to reflect: the opening is the `order` delta, not a boolean.').toBe(false)
    expect(got, "S-3 — the record's answer, verbatim: the tool adds nothing to report the opening.").toEqual(answer)
  })

  it('S-5 NOT READY crosses every argument state (`S-1`…`S-4`)', async () => {
    for (const args of [{}, { target: 'a' }, { target: 'a', newTab: true }, { target: 'refuse-me' }]) {
      const rec = recorder([], 'renderer not ready (timeout 100ms)')
      const message = await thrown(() => callTool(newServer(rec.backend), TOOL_NAME, args))
      expect(message, `S-5 (${JSON.stringify(args)}) — the readiness rejection for EVERY argument state.`).toMatch(/renderer not ready \(timeout \d+ms\)/)
    }
  })

  it('S-6 an own enumerable key outside the declared set: the validation THROW', async () => {
    const rec = recorder([{}])
    const message = await thrown(() => callHandler(newServer(rec.backend), TOOL_NAME, { target: 'a', extra: 1 }))
    expect(message, 'S-6 — a legal member with an unknown key is refused (the same edge as F-1).').not.toBe(null)
    expect(message, 'S-6 — the error names the rejected key, not the legal one.').toContain('extra')
    expect(rec.calls, 'S-6 — no renderer call on the throwing arm.').toEqual([])
  })

  it('S-7 `newTab` present and NOT `true`: no default, nothing re-derived', async () => {
    for (const value of [false, 0, '', null, 'yes']) {
      const rec = recorder([recordAnswer([], '', [])])
      await callTool(newServer(rec.backend), TOOL_NAME, { target: 'a', newTab: value })
      const passed = assertOneFocusCall(rec, `S-7 (newTab=${JSON.stringify(value)})`) as Record<string, unknown>
      expect(passed['newTab'], 'S-7 — the value reaches the renderer uninterpreted.').toEqual(value)
    }
  })
})

// ===========================================================================
// 5. THE INVARIANTS (`§3.3 I-1`…`I-13`)
// ===========================================================================
describe('§3.3 I-1..I-13 — the invariants that hold in every state', () => {
  it('I-1 / `R-3` the tool holds nothing between calls', () => {
    const src = focusRouteSource()
    expect(src, 'I-1 / `ID-5` — the route must exist to be scanned.').not.toBe(null)
    for (const token of [/new\s+Map\s*\(/, /new\s+Set\s*\(/, /new\s+WeakMap\s*\(/, /\bcounter\b/, /\bregistry\b/, /randomUUID/, /\.sort\s*\(/, /\bdedupe\b/, /\bmemo\b/, /uuid/i]) {
      expect(scanLines(stripComments(src ?? ''), token), `I-1 / R-3 — a minting/holding token on the route FAILS: ${String(token)}`).toEqual([])
    }
  })

  it('I-2 the handler makes EXACTLY ONE renderer call for each valid state driven here', async () => {
    const valid: Array<Record<string, unknown>> = [{}, { target: 'a' }, { target: 'a', newTab: true }, { target: 'r' }]
    // THE FOUR ANSWERS ARE THE RECORD'S (`docs/L2/mcp-surface/interface.md` §3): the empty reading,
    // a seated row, an opening (one row added, `order` grown by one) and a refused write.
    const answers = [
      recordAnswer([], '', []),
      recordAnswer(['a'], 'a', [recordRow('a', { active: true })]),
      recordAnswer(['a', 'a-2'], 'a-2', [recordRow('a'), recordRow('a-2', { target: 'a', active: true })]),
      recordAnswer([], '', [], storeRefused('declared-tier', "the tab record stands at 'file'")),
    ]
    for (let i = 0; i < valid.length; i += 1) {
      const rec = recorder([answers[i]])
      await callTool(newServer(rec.backend), TOOL_NAME, valid[i])
      expect(rec.calls, `I-2 (${JSON.stringify(valid[i])}) — exactly one renderer call.`).toHaveLength(1)
    }
  })

  it("I-3 / `§2.5` item 2 the live authority is the RENDERER's: the tool imports NO sibling mechanism", () => {
    const src = focusRouteSource()
    expect(src, 'I-3 — the route exists to be read.').not.toBe(null)
    expect(scanLines(src ?? '', /^\s*import\s/), 'I-3 / `R-7` — an import edge from the tool to a sibling is a FABRICATED EDGE.').toEqual([])
  })

  it('I-4 / `ID-1` the tool MINTS NO ID', async () => {
    const got = (await callTool(newServer(recorder([recordAnswer(['k'], 'k', [recordRow('k', { active: true })])]).backend), TOOL_NAME, { target: 'k' })) as Record<string, unknown>
    expect(got['landing'], "I-4 — the identity is the RECORD's own DERIVED landing (`§2.3` item 1; `docs/L2/store-tabs-record/interface.md` §1): the tool minted nothing.").toBe('k')
    expect(scanLines(stripComments(focusRouteSource() ?? ''), /randomUUID|\bcounter\b|\buuid\b/i), 'I-4 — no minting site on the route.').toEqual([])
  })

  it('I-5 every passed value travels BY IDENTITY on input and on output', async () => {
    // THE UNNORMALISED ANSWER: `order` is unsorted and carries the SAME id twice, `rows` repeats that
    // id, `landing` is not one of `order`'s ids, and `newTab` on the way IN is a string. Nothing is
    // sorted, deduped, trimmed, validated or re-derived on either side (`§2.3` item 3).
    const answer = recordAnswer(['z', 'a', 'z'], 'not-in-order', [recordRow('z'), recordRow('a'), recordRow('z', { label: 'dup' })])
    const rec = recorder([answer])
    const got = (await callHandler(newServer(rec.backend), TOOL_NAME, { target: ' b ', newTab: 'no' })) as Record<string, unknown>
    expect(got, 'I-5 — the unsorted duplicate `order`, the repeated row id and the off-`order` landing are NOT normalised.').toEqual(answer)
    expect((got['order'] as unknown[]).length, 'I-5 — no dedupe: three ids, two of them the same.').toBe(3)
    expect(rec.calls[0]?.args, 'I-5 — the input members travel uninterpreted too.').toEqual({ target: ' b ', newTab: 'no' })
  })

  it('I-6 the five reading members, `refused` present exactly on a refused write, never `refused: undefined`', async () => {
    const drives: Array<{ label: string; answer: Record<string, unknown> }> = [
      { label: 'landed', answer: recordAnswer([], '', []) },
      { label: 'refused', answer: recordAnswer([], '', [], storeRefused('declared-tier', "the tab record stands at 'file'")) },
    ]
    for (const d of drives) {
      const got = (await callTool(newServer(recorder([d.answer]).backend), TOOL_NAME, {})) as Record<string, unknown>
      assertDeclaredShape(got, `I-6 (${d.label})`)
      assertOptionalMember(got, d.label === 'refused', `I-6 (${d.label})`)
      expect(Object.keys(got).sort(), `I-6 (${d.label}) — the five required members, plus \`refused\` IFF the act's write was refused.`).toEqual((d.label === 'refused' ? [...DECLARED_MEMBERS] : [...REQUIRED_MEMBERS]).sort())
      expect(Object.prototype.hasOwnProperty.call(got, 'refused'), `I-6 (${d.label}) — presence matches the store's own answer.`).toBe(d.label === 'refused')
      expect(Object.values(got).every((v) => v !== undefined), `I-6 (${d.label}) — no member is present as undefined.`).toBe(true)
    }
    // **THE TWO ARMS ARE ASSERTED SEPARATELY** (`docs/L2/mcp-surface/interface.md` §3): the arm with
    // no record to answer with is its OWN key set, and it is not the record arm's. `status` is what
    // tells them apart, so a single key-set equality over both would be satisfiable only by an
    // answer the contract does not declare.
    const arm = refusalAnswer('parent-absent', 'the tab record does not stand', null)
    const gotArm = (await callHandler(newServer(recorder([arm]).backend), TOOL_NAME, {})) as Record<string, unknown>
    assertRefusalArm(gotArm, 'I-6 (refusal arm)')
    expect(gotArm, 'I-6 (refusal arm) — a reading the client itself REFUSED is carried unchanged, member for member.').toEqual(arm)
    expect(Object.keys(gotArm).sort(), 'I-6 (refusal arm) — the refused reading carries EXACTLY its own four declared names.').toEqual([...REFUSAL_ARM_MEMBERS].sort())
    expect(Object.keys(gotArm).sort(), 'I-6 — and the two arms are NOT one key set: the refusal arm is never read as the record arm.').not.toEqual([...REQUIRED_MEMBERS].sort())
    expect(deletedShapeSites(JSON.stringify(gotArm)), 'I-6 — the refusal arm names none of the three deleted members.').toEqual([])
    // AND THE OTHER TWO NON-RECORD READINGS KEEP THE CLIENT'S OWN MEMBERS: `absent` is
    // `{status, reason}` and `unread` is `{status, reason, detail}` (`src/renderer/tabs-client.ts`),
    // so an answer that re-spelt either into the four-member refusal shape FAILS here.
    for (const reading of [readingArm('absent', 'no-tabs-member'), readingArm('unread', 'answer-not-declared', 'order is not an array')]) {
      const gotReading = (await callHandler(newServer(recorder([reading]).backend), TOOL_NAME, {})) as Record<string, unknown>
      expect(gotReading, `I-6 (${String(reading['status'])}) — carried BY IDENTITY: no status rewritten and no member minted.`).toEqual(reading)
      expect(Object.keys(gotReading).sort(), `I-6 (${String(reading['status'])}) — and its OWN key set is kept, never the refusal arm's four.`).not.toEqual([...REFUSAL_ARM_MEMBERS].sort())
    }
  })

  it('I-7 `VALID_GROUPS` holds its SIX members and `MUTATING_METHODS` gains NO member', () => {
    expect(liveValidGroups().sort(), 'I-7 / `E-c` — name-set-equal to its SIX members.').toEqual([...EXPECTED_GROUPS].sort())
    expect(liveMutatingMethods().sort(), 'I-7 / `E-d` — name-set-equal to its SEVEN members, NO EIGHTH.').toEqual([...EXPECTED_MUTATING].sort())
    expect(liveMutatingMethods(), "I-7 — 'focus' must be ABSENT (a later addition is a CONTRACT VIOLATION).").not.toContain(METHOD)
  })

  it('I-8 the tool emits no notification, persists nothing and forces no re-render', () => {
    const src = focusRouteSource()
    expect(src, 'I-8 — the route exists to be scanned.').not.toBe(null)
    for (const token of [/sendResourceUpdated/, /notifyGraphChanged/, /app-graph-changed/, /resources\/updated/, /invalidate/i, /localStorage/, /sessionStorage/, /indexedDB/, /writeFile/, /state-slice/]) {
      expect(scanLines(stripComments(src ?? ''), token), `I-8 — a push/invalidation/store/writer token on the route FAILS: ${String(token)}`).toEqual([])
    }
  })

  it('I-9 / `R-2` the tool authors NO rendered surface', () => {
    const src = focusRouteSource()
    expect(src, 'I-9 — the route exists to be scanned.').not.toBe(null)
    for (const token of [/createElement/, /innerHTML/, /document\./, /appendChild/, /classList/, /setAttribute/, /style\./]) {
      expect(scanLines(stripComments(src ?? ''), token), `I-9 / P-FT-2 — an authored rendered-surface byte FAILS gate 6: ${String(token)}`).toEqual([])
    }
  })

  it('I-10 the tool re-derives NO model rule', async () => {
    const rec = recorder([recordAnswer(['same'], 'same', [recordRow('same', { active: true })])])
    const got = (await callHandler(newServer(rec.backend), TOOL_NAME, { target: 'same' })) as Record<string, unknown>
    expect(got['order'], 'I-10 — the answer is the RECORD\'s; the tool compared nothing and re-derived nothing.').toEqual(['same'])
    expect(got['landing'], 'I-10 — and the landing is the record\'s derived one, not a value this tool settled.').toBe('same')
    // ⟶ 2026-09-27 RE-SCOPE (`§0A` note 7, defect 2) — THE AS-FILED INSTRUMENT IS KEPT VISIBLE
    // BESIDE ITS REPLACEMENT, because it was OVER-BROAD: `/===\s*|\.sort\s*\(|\.includes\s*\(|
    // \.indexOf\s*\(/` FLAGS THE TOOL'S MANDATORY UNKNOWN-KEY GUARD
    // (`DECLARED_ARGUMENTS.includes(key)`), and rejecting a key outside the declared set is a
    // `§2.1` item 4 REQUIREMENT (`F-1`/`AR-2`). THE SCAN'S CLAIM IS *"NO RE-DERIVATION OF THE
    // MODEL'S RULES"* — the model's ACTIVATION on the target, its IDENTITY rule and its ID
    // POLICY — AND NOT *"no key validation"*. The instrument is therefore scoped to the
    // MODEL-RULE TOKENS: a second equality/assignment on the model-owned fields the caller
    // passes through, a membership test over the caller's opaque values, and a minted id.
    expect(
      modelRuleSites(stripComments(focusRouteSource() ?? '')),
      'I-10 / `§2.3` item 4 — a MODEL-RULE site (a comparison/assignment on `target`/`entryId`, a membership test over the caller’s `entries`/`activeId`/`opened`, or a minted id) FAILS the no-second-authority half. The required declared-key guard is EXEMPT BY NAME (see `modelRuleSites`).',
    ).toEqual([])
    // THE FALSIFIER STAYS REAL — and it is DRIVEN here rather than described: a body that
    // RE-IMPLEMENTS one of the model's rules (a second equality on the target, a membership
    // test over the caller's values, a minted id) is still CAUGHT by the re-scoped scan.
    expect(modelRuleSites('  if (args.target === ' + "'x'" + ') return {}'), 'I-10 falsifier — a SECOND EQUALITY on the target is a re-derived activation rule and MUST FAIL.').not.toEqual([])
    expect(modelRuleSites('  if (args.entries.includes(args.target)) return {}'), "I-10 falsifier — a MEMBERSHIP TEST over the caller's opaque values re-implements the model's identity rule and MUST FAIL.").not.toEqual([])
    expect(modelRuleSites('  const id = crypto.randomUUID()'), 'I-10 falsifier — a MINTED id re-implements the model’s id policy and MUST FAIL.').not.toEqual([])
    // AND THE EXEMPTION IS NOT A LOOPHOLE: the required guard is exempt, a comparison hidden
    // behind it is NOT, and the key guard is asserted HERE as the tool's own live byte.
    expect(modelRuleSites('  return DECLARED_ARGUMENTS.includes(key)'), 'I-10 — the REQUIRED declared-key guard is NOT a model rule: validation against the tool’s own declared set is exempt BY NAME.').toEqual([])
    expect(modelRuleSites('  const dup = DECLARED_ARGUMENTS.includes(key) ? (args.target = key) : key'), 'I-10 falsifier — the exemption is NOT a loophole: a line that ALSO assigns into a model-owned field is still a model-rule site.').not.toEqual([])
    expect(focusRouteSource() ?? '', 'I-10 — the required guard IS read inside the scanned region (the exemption is a reading of the tool’s own bytes, not a hole in the region).').toContain('DECLARED_ARGUMENTS.includes(key)')
  })

  it('I-11 a focus call is NEVER a real user gesture — no gesture, DOM read or focus WALK on the route', () => {
    for (const token of [/dispatchEvent/, /addEventListener/, /activeElement/, /matchMedia/, /getComputedStyle/, /focus\s*\(/, /blur\s*\(/]) {
      expect(scanLines(stripComments(focusRouteSource() ?? ''), token), `I-11 / R-9 — a gesture, DOM read or focus WALK FAILS: ${String(token)}`).toEqual([])
    }
  })

  it('I-12 an invalid call crosses NO IPC boundary', async () => {
    const rec = recorder([{}])
    await thrown(() => callHandler(newServer(rec.backend), TOOL_NAME, { nope: 1 }))
    expect(rec.calls, "I-12 — the renderer stub's call count is 0 on a rejected drive.").toEqual([])
  })

  it('I-13 the throw-class set is CLOSED and TWO-MEMBERED', async () => {
    const bad = await thrown(() => callHandler(newServer(recorder([{}]).backend), TOOL_NAME, { nope: 1 }))
    expect(bad, 'I-13 — the validation arm throws.').not.toBe(null)
    const notReady = await thrown(() => callTool(newServer(recorder([], 'renderer not ready (timeout 7ms)').backend), TOOL_NAME, {}))
    expect(notReady, "I-13 — the readiness arm rejects with the backend's own error.").toMatch(/renderer not ready \(timeout \d+ms\)/)
    const refused = await thrown(() => callTool(newServer(recorder([recordAnswer([], '', [], storeRefused('declared-tier', 'x'))]).backend), TOOL_NAME, {}))
    expect(refused, 'I-13 — a STORE refusal is a VALUE carried as `refused`, NEVER a throw: no third class exists.').toBe(null)
  })
})

// ===========================================================================
// 6. THE STATIC ROWS (`§3.4 R-1`…`R-10`)
// ===========================================================================
describe('§3.4 R-1..R-10 — the static rows', () => {
  it('R-1 THE VOCABULARY SCAN over the HANDLER SPAN — no tab/pane/zone/region noun, the exemptions NAMED', () => {
    // **THE SCAN REGION IS RE-GRAINED TO THE HANDLER SPAN** (`docs/L2/mcp-surface/interface.md`
    // §5, §7): `routeHandlerExtent()?.body` — `focusHandler` + `DECLARED_ARGUMENTS` + `keyAllowed`,
    // the tool's own route bytes, where the caller's two members are validated and passed on.
    //
    // WHY NOT THE WHOLE REGION: the registration's DESCRIPTION now legitimately names the tab
    // record — that is exactly the wording change D-141 asks for — so a scan over the whole region
    // would FORBID the required edit and red on the very sentence the contract requires. The
    // description is PROSE, and the contract says prose is not a battery's subject
    // (`docs/L2/mcp-surface/interface.md` §5; ASM-8; D-30, L1 §6 `E-5`). The ban this row carries
    // is the HANDLER's own vocabulary, and it is what is read.
    const handler = routeHandlerExtent()
    expect(handler, 'R-1 — the handler span must be LOCATABLE (`function focusHandler` … the key guard\'s close), or the scan reads nothing of the tool\'s.').not.toBe(null)
    const body = stripComments((handler as NonNullable<ReturnType<typeof routeHandlerExtent>>).body)
    expect(body.length, 'R-1 — and the span is non-empty, so the scan is non-vacuous.').toBeGreaterThan(0)
    for (const need of ['function focusHandler', 'DECLARED_ARGUMENTS', 'function keyAllowed']) {
      expect(body.includes(need), `R-1 — the scanned span carries the tool's own byte '${need}' (the handler, its declared set and its guard).`).toBe(true)
    }
    for (const token of [/\btab\b/i, /\bpane\b/i, /\bzone\b/i, /\bregion\b/i]) {
      expect(scanLines(body, token), `R-1 / P-FT-1 — a consumer noun in the HANDLER SPAN FAILS: ${String(token)}`).toEqual([])
    }
    expect(scanLines('const tab = 1', /\btab\b/i), 'R-1 control — the scan CAN hit: a line carrying the noun is reported, so the emptiness above is a reading and not a vacuous scan.').not.toEqual([])
  })

  it('R-3 THE MINTING-SITE SCAN', () => {
    for (const token of [/new\s+Map\b/, /new\s+Set\b/, /randomUUID/, /\bcounter\b/i, /\bregistry\b/i, /\.sort\s*\(/, /\.dedupe/, /\bmemo\b/i]) {
      expect(scanLines(stripComments(focusRouteSource() ?? ''), token), `R-3 — a minting/ordering token FAILS: ${String(token)}`).toEqual([])
    }
  })

  it('R-4 THE NAME-SET EQUALITY ROWS — `ALL_TOOLS` and `RpcMethod` (SET equality, never a bare count)', () => {
    const tools = liveAllTools()
    expect(tools, 'R-4 / E-a — NAME-SET-EQUAL to its 27 members INCLUDING `provident.focus`.').toContain(TOOL_NAME)
    expect([...tools].sort(), `R-4 / E-a — set equality against the names. Measured: ${JSON.stringify([...tools].sort())}`).toEqual([...EXPECTED_ALL_TOOLS].sort())
    expect(new Set(tools).size, 'R-4 — no duplicate (the check beside the equality).').toBe(tools.length)
    expect(liveRpcMethods(), `R-4 / E-b — the union carries '${METHOD}' (the name, not a count).`).toContain(METHOD)
    expect(Object.keys(RPC_METHOD_CENSUS).sort(), 'R-4 / E-b — this record is exhaustive over the 28 declared members.').toEqual([...liveRpcMethods(), METHOD].sort().filter((v, i, a) => a.indexOf(v) === i))
  })

  it("R-5 THE SHAPE ROW — the five reading members always present, `refused` IFF the write was refused, no sixth member", async () => {
    const got = (await callTool(newServer(recorder([recordAnswer(['x'], 'x', [recordRow('x', { active: true })])]).backend), TOOL_NAME, { target: 'x' })) as Record<string, unknown>
    assertDeclaredShape(got, 'R-5')
    assertOptionalMember(got, false, 'R-5')
    expect(Object.keys(got).sort(), 'R-5 / `§0A` note 4 — the reading\'s own five names on a landed act, nothing added or re-keyed.').toEqual([...REQUIRED_MEMBERS].sort())
    // THE TWO FALSIFIERS, BOTH DRIVEN HERE (the accepted arm and the optionality claim cannot be
    // asserted as one five-name equality):
    // (a) a record MISSING A REQUIRED MEMBER fails the shape read, and (b) a record CARRYING
    // `refused` when the act's write was not refused fails the optionality read.
    expect(keysOf({ status: 'committed', order: [], landing: '' }), 'R-5 control (a) — a record arm missing `rows` FAILS the required-member half (the falsifier is real, not a relaxation).').not.toEqual([...REQUIRED_MEMBERS].sort())
    expect(keysOf(recordAnswer([], '', [], storeRefused('declared-tier', 'r'))), 'R-5 control (b) — a record arm carrying `refused` with NO refused write FAILS the absence half.').not.toEqual([...REQUIRED_MEMBERS].sort())
  })

  it('R-6 THE NO-THROW ROW — no throw escapes on any ACCEPTED shape', async () => {
    for (const args of [{}, { target: 'a' }, { target: 'a', newTab: true }, { newTab: false }]) {
      const message = await thrown(() => callTool(newServer(recorder([recordAnswer([], '', [])]).backend), TOOL_NAME, args))
      expect(message, `R-6 (${JSON.stringify(args)}) — an accepted shape must not throw.`).toBe(null)
    }
  })

  it('R-7 THE IMPORT ROW — no sibling mechanism, no storage module', () => {
    const route = focusRouteSource() ?? ''
    expect(scanLines(route, /from\s+['"].*focus-model/), 'R-7 — the tool does NOT import the consumed module.').toEqual([])
    for (const token of [/require\s*\(/, /node:fs/, /from\s+['"]node:/, /provident-ssr/]) {
      expect(scanLines(route, token), `R-7 — a sibling/storage/engine import on the route FAILS: ${String(token)}`).toEqual([])
    }
  })

  it('R-8 THE PRELOAD ROW — the preload bridge is UNCHANGED (`§5.1` row 12)', () => {
    const preload = read('src/main/preload.ts')
    expect(preload.includes(`'${METHOD}'`), 'R-8 / `§2.1` item 10 — the route adds NOTHING to the preload bridge.').toBe(false)
    expect(preload, 'R-8 — the route rides the EXISTING invoke path.').toContain('IPC_INVOKE')
  })

  it('R-9 THE NO-FOCUS-WALK ROW', () => {
    for (const token of [/activeElement/, /matchMedia/, /addEventListener/, /focusable/, /querySelector/, /getComputedStyle/, /\.focus\s*\(/]) {
      expect(scanLines(stripComments(focusRouteSource() ?? ''), token), `R-9 / §0 ruling 15 — a focus WALK on the route FAILS: ${String(token)}`).toEqual([])
    }
    expect(read(RENDERER_REL), 'R-9 — the case may (and must) be NAMED `focus`: the ban is on the walk, not the word.').not.toBe('')
  })

  it('R-10 THE PAGE-DESIGN ROW — `docs/skills/designing-pages.md` does not exist', () => {
    expect(existsSync(join(ROOT, 'docs', 'skills', 'designing-pages.md')), 'R-10 — if it comes to exist, this unit OWES an ABSENCE row.').toBe(false)
  })
})

// ===========================================================================
// 7. THE FIVE NEGATIVE CLAIMS (`§2.4`)
// ===========================================================================
describe('§2.4 rows 1..5 — the five negative claims, with their falsifiers', () => {
  it("§2.4 row 1 / `RT-4` NOT IN `MUTATING_METHODS` — the SEVEN-member set pinned BY NAME (an EIGHTH entry FAILS)", () => {
    const live = liveMutatingMethods()
    expect(live.sort(), `§2.4 row 1 — name-set equality against the SEVEN members. Measured: ${JSON.stringify(live)}`).toEqual([...EXPECTED_MUTATING].sort())
    expect(live, "§2.4 row 1 — and the member 'focus' is ABSENT.").not.toContain(METHOD)
  })

  it('§2.4 row 2 / `RF-3` EMITS NO NOTIFICATION — the notify PREDICATE stays KEYED ON that set (a BARE COUNT IS NOT THE INSTRUMENT)', () => {
    const renderer = read(RENDERER_REL)
    expect(/MUTATING_METHODS[.]has[(]/.exec(renderer)?.[0], '§2.4 row 2 — THE INSTRUMENT: the predicate itself, not a count of pushes (the notify site is reached on EVERY successful reply).').not.toBeUndefined()
    expect(liveMutatingMethods(), "§2.4 row 2 — the set the predicate is keyed on carries NO 'focus'.").not.toContain(METHOD)
    expect(scanLines(stripComments(focusRouteSource() ?? ''), /notify|sendResourceUpdated|resources\/updated|app-graph-changed/i), '§2.4 row 2 — a push site on the route FAILS (`§5.U` row 3).').toEqual([])
  })

  it('§2.4 row 3 / `RF-4` PERSISTS NOTHING — the storage-token scan: ANY HIT FAILS', () => {
    for (const token of [/localStorage/, /sessionStorage/, /indexedDB/, /writeFile/, /node:fs/, /storage/i]) {
      expect(scanLines(stripComments(focusRouteSource() ?? ''), token), `§2.4 row 3 / P-FT-4 — a storage token on the route FAILS: ${String(token)}`).toEqual([])
    }
  })

  it('§2.4 row 4 / `RF-4` CANNOT FORCE A RE-RENDER — no state-slice write, no invalidation, and NO MORE THAN THAT IS CLAIMED', () => {
    for (const token of [/state-slice/, /applyCommand/, /invalidate/i, /re-?render/i]) {
      expect(scanLines(stripComments(focusRouteSource() ?? ''), token), `§2.4 row 4 — a WRITER on the route FAILS: ${String(token)}`).toEqual([])
    }
    expect(liveMutatingMethods(), "§2.4 row 4 — the name sets are unchanged: the predicate's set carries no 'focus' (the whole of what this instrument reaches).").not.toContain(METHOD)
  })

  it('§2.4 row 5 / `RF-2` THE NOT-READY REJECTION — fully node-observable', async () => {
    const rec = recorder([], 'renderer not ready (timeout 4242ms)')
    const message = await thrown(() => callTool(newServer(rec.backend), TOOL_NAME, { target: 'x' }))
    expect(message, '§2.4 row 5 — the strongest of the five: the whole claim is observable node-side.').toMatch(/renderer not ready \(timeout 4242ms\)/)
    expect(rec.calls, '§2.4 row 5 — one attempt, nothing queued, no silent no-op, no fallback.').toEqual([{ method: METHOD, args: { target: 'x' } }])
  })
})

// ===========================================================================
// 8. `§5.U` — THE SEVEN-ROW MATRIX (node-side halves; rows 3/4 LABELLED)
// ===========================================================================
describe('§5.U — the seven matrix rows (node-side halves; rows 3/4 LABELLED)', () => {
  it('§5.U row 1 — the tool IS LISTED (a name-set read over `ALL_TOOLS`)', () => {
    expect(ProvidentMcpServer.ALL_TOOLS, '§5.U row 1 — the listing is a name in an in-repo set.').toContain(TOOL_NAME)
    expect([...ProvidentMcpServer.ALL_TOOLS].sort(), '§5.U row 1 / E-a — asserted by SET EQUALITY.').toEqual([...EXPECTED_ALL_TOOLS].sort())
  })

  it('§5.U row 2 — REGISTERED UNDER THE DEFAULT GATE: the resolution read resolves `dispatch`, ON by default', () => {
    const server = newServer(recorder([{}]).backend)
    expect(server.getGateConfig().enabled, '§5.U row 2 — the default gate is an in-repo constant.').toContain('dispatch')
    expect(groupForTool(TOOL_NAME), '§5.U row 2 — the resolved group name (falsifier: any group but `dispatch`).').toBe('dispatch')
    expect(server.allowedToolNames(), '§5.U row 2 — registered under the default gate without a human grant.').toContain(TOOL_NAME)
  })

  it('§5.U row 3 (LABELLED: the structurally-not-observable half) — no graph/resource notification is emitted', () => {
    // THE LABEL, IN THE ROW: the notify predicate is a MAIN-SIDE push keyed on
    // `MUTATING_METHODS` membership and `'focus'` is absent from that set, so the predicate
    // cannot fire for this method. THE STRONGER CLAIM — that no real window re-rendered — is
    // NOT observable on this unit's instruments and is therefore NOT CLAIMED.
    expect(/MUTATING_METHODS[.]has[(]/.test(read(RENDERER_REL)), "§5.U row 3 — the predicate's keying site.").toBe(true)
    expect(liveMutatingMethods(), "§5.U row 3 — the set the predicate is keyed on, with 'focus' ABSENT.").not.toContain(METHOD)
  })

  it('§5.U row 4 (LABELLED) — no re-render and no invalidation: no writer on the route; the claim is NO MORE THAN the instrument reaches', () => {
    expect(scanLines(stripComments(focusRouteSource() ?? ''), /state-slice|applyCommand|invalidate/i), '§5.U row 4 — a state-slice write or an invalidation FAILS this row.').toEqual([])
    expect(liveMutatingMethods(), '§5.U row 4 — "the name sets are unchanged".').not.toContain(METHOD)
  })

  it('§5.U row 5 — a REFUSED WRITE returns the record arm with the store\'s `refused` and changes nothing', async () => {
    // THE RE-GRAINED CLAIM (`docs/L2/mcp-surface/interface.md` §3, §7): the refusal is the STORE's
    // own answer travelling through, carried as the `refused` member — its `reason` untrimmed and
    // uninvented, its own members unchanged — with the reading's five members standing beside it.
    // THE WIDENED FIXTURE (§3 rev 3, ASM-10): all three carried members ride it here, `path` keeping
    // this row's own `['tabs', 'order']`, so the member is read against a whole ledger and not
    // against whatever a single-field fixture happened to send.
    const reason = '  refused: unicode-pad  '
    const refused = storeRefused(reason, '  message-pad  ', {
      storeStatus: 'ConstraintPassRefused',
      path: ['tabs', 'order'],
      log: [
        { kind: 'constraint-check', id: 'tabs-must-stand', opId: null, message: '  message-pad  ', state: null },
        { kind: 'outcome', id: null, opId: null, message: 'the pass closed as a refusal', state: 'KC-3' },
      ],
    })
    const got = (await callTool(newServer(recorder([recordAnswer([], '', [], refused)]).backend), TOOL_NAME, { target: 'x' })) as Record<string, unknown>
    assertDeclaredShape(got, '§5.U row 5')
    assertOptionalMember(got, true, '§5.U row 5')
    expect(Object.keys(got).sort(), "§5.U row 5 — the asserted object is the returned object's own key set: the five reading members + the optional one the refused write carries.").toEqual([...DECLARED_MEMBERS].sort())
    expect((got['refused'] as Record<string, unknown>)['reason'], "§5.U row 5 — the reason is the STORE's own string, untrimmed and uninvented.").toBe(reason)
    expect(Object.keys(got['refused'] as Record<string, unknown>).sort(), "§5.U row 5 — and refused's own members are exactly the store's, `path` included.").toEqual(Object.keys(refused).sort())
    assertRefusedLedger(got['refused'], refused, '§5.U row 5 refused member')
  })

  it('§5.U row 6 — the not-ready rejection: the readiness gate is crossed BEFORE dispatch', async () => {
    const rec = recorder([], 'renderer not ready (timeout 9ms)')
    const message = await thrown(() => callTool(newServer(rec.backend), TOOL_NAME, {}))
    expect(message, '§5.U row 6 — falsifiers: a pre-ready success, a silent no-op, a queued mutation.').toMatch(/renderer not ready \(timeout \d+ms\)/)
    const okRec = recorder([recordAnswer(['z'], 'z', [recordRow('z', { active: true })])])
    expect(await thrown(() => callTool(newServer(okRec.backend), TOOL_NAME, {})), '§5.U row 6 — the SAME call services once READY.').toBe(null)
  })

  it('§5.U row 7 — a repeated target seats its STANDING ROW with NO APPEND, and the tool compared nothing', async () => {
    // THE RE-GRAINED READING (`docs/L2/mcp-surface/interface.md` §4, §7): the record's own answers,
    // three calls deep. The first is the record BEFORE the seating (nothing reads active, so its
    // derived landing is the empty spelling), the second seats the standing row without appending,
    // and the third is the APPEND CONTROL — `newTab: true` opens one row.
    const answers = [
      recordAnswer(['e'], '', [recordRow('e')]),
      recordAnswer(['e'], 'e', [recordRow('e', { active: true })]),
      recordAnswer(['e', 'other'], 'other', [recordRow('e'), recordRow('other', { target: 'other', active: true })]),
    ]
    const rec = recorder(answers)
    const server = newServer(rec.backend)
    const first = (await callTool(server, TOOL_NAME, { target: 'e' })) as Record<string, unknown>
    const second = (await callTool(server, TOOL_NAME, { target: 'e' })) as Record<string, unknown>
    const third = (await callTool(server, TOOL_NAME, { target: 'other', newTab: true })) as Record<string, unknown>
    expect(first, "§5.U row 7 — the record's own first answer, echoed.").toEqual(answers[0])
    expect(second['landing'], "§5.U row 7 — the seating is BY IDENTITY: the standing row's own id, as the record derived it.").toBe('e')
    expect((second['order'] as unknown[]).length, '§5.U row 7 — NO APPEND on a repeated target.').toBe(1)
    expect(third['order'] as unknown[], '§5.U row 7 — the APPEND CONTROL: `newTab: true` opens exactly one row, as declared.').toEqual(['e', 'other'])
    expect((third['order'] as unknown[]).length - (second['order'] as unknown[]).length, '§5.U row 7 — opening is the `order` delta: ONE id, and nothing else.').toBe(1)
    expect(Object.hasOwn(third, 'opened'), '§5.U row 7 — and there is no `opened` member to read: the opening is the delta, not a boolean.').toBe(false)
    expect(rec.calls.map((c) => c.method), '§5.U row 7 — three calls, three renderer calls: nothing is held between calls.').toEqual([METHOD, METHOD, METHOD])
  })
})

// ===========================================================================
// 9. THE SHAPE ROW'S THREE DRIVES (`§2.1` item 5; `§3.2 F-5`'s fence)
// ===========================================================================
describe("§2.1 item 5 / §3.2 F-5 — the shape row's three declared drives", () => {
  it("RS-1(a) a serviced call with the record's own well-formed answer", async () => {
    const answer = recordAnswer(['a'], 'a', [recordRow('a', { active: true })])
    const got = (await callTool(newServer(recorder([answer]).backend), TOOL_NAME, { target: 'a' })) as Record<string, unknown>
    assertDeclaredShape(got, 'RS-1(a)')
    assertOptionalMember(got, false, 'RS-1(a)')
    expect(Object.keys(got).sort(), 'RS-1(a) — the five required members on the landed arm; `refused` ABSENT.').toEqual([...REQUIRED_MEMBERS].sort())
    expect(got, 'RS-1(a) — the record\'s answer, verbatim, member for member.').toEqual(answer)
  })

  it("RS-1(b) a REFUSED WRITE: five names with the store's `refused`, and `refused`'s own key set is exactly what the store sent", async () => {
    // THE OTHER DIRECTION OF THE WIDENING, DRIVEN HERE (`docs/L2/mcp-surface/interface.md` §3 rev 3,
    // ASM-10): the writer sends NONE of `storeStatus`/`path`/`log`, so the member carries the bare
    // three and no own `undefined` key stands in their place — the "absent where not carried" half.
    const refused = storeRefused('declared-tier', "the tab record stands at 'file'")
    const got = (await callTool(newServer(recorder([recordAnswer(['a'], 'a', [recordRow('a', { active: true })], refused)]).backend), TOOL_NAME, { target: 'a' })) as Record<string, unknown>
    assertDeclaredShape(got, 'RS-1(b)')
    assertOptionalMember(got, true, 'RS-1(b)')
    expect(Object.keys(got).sort(), 'RS-1(b) — the five reading members with the optional `refused` the refused write carries; no sixth member.').toEqual([...DECLARED_MEMBERS].sort())
    expect(Object.keys(got['refused'] as Record<string, unknown>).sort(), 'RS-1(b) — the tool invents NO code and adds NO member inside `refused`: its key set is the store\'s own.').toEqual(Object.keys(refused).sort())
    assertRefusedLedger(got['refused'], refused, 'RS-1(b) refused member')
    expect(got['status'], 'RS-1(b) — and `status` still reports the RECORD\'s read: the refused write is not the answer\'s whole body.').toBe('committed')
  })

  it("RS-1(c) a MALFORMED, RECORD-SHAPED answer is passed through and the tool adds nothing (`§3.2 F-5`'s fence)", async () => {
    // A RECORD-SHAPED BUT WRONG fixture: the member NAMES are the record arm's, the VALUES are all
    // the wrong sort. The fence is the claim — the tool guards nothing and coerces nothing — and it
    // is asserted on the shape a record answer would have, not on an arbitrary object.
    const malformed = { status: 'committed', order: 'not-an-id-list', landing: 42, rows: { not: 'an array' } }
    const got = (await callHandler(newServer(recorder([malformed]).backend), TOOL_NAME, {})) as Record<string, unknown>
    expect(got, 'RS-1(c) — the tool guards nothing and coerces nothing.').toEqual(malformed)
    expect(Object.keys(got).sort(), 'RS-1(c) — the malformed answer keeps its own key set: no member is repaired, added or dropped.').toEqual(Object.keys(malformed).sort())
  })
})

// ===========================================================================
// 10. THE CENSUS (`§5.2` item 4) — COUNTS DISTINGUISHED FROM NAME-SET EQUALITIES
// ===========================================================================
describe('§5.2 item 4 — the census as a list: counts (duplicate checks) beside name-set equalities', () => {
  it('C-a/E-a `ALL_TOOLS`: the COUNT 31 beside the name-set equality', () => {
    const live = ProvidentMcpServer.ALL_TOOLS
    expect([...live].sort(), 'E-a — the load-bearing half: name-set equality including `provident.focus`.').toEqual([...EXPECTED_ALL_TOOLS].sort())
    expect(live.length, 'C-a — the count, retained ONLY as a duplicate check (32 at D-624).').toBe(32)
    expect(live, 'E-a — the NAME, not the count, is what pins the invariant.').toContain(TOOL_NAME)
  })

  it("C-b/E-b `RpcMethod`: the COUNT 30 beside the union's name-set equality (the TYPE WALL)", () => {
    expect(Object.keys(RPC_METHOD_CENSUS).length, 'C-b — the count, beside the name-set equality.').toBe(30)
    expect(Object.keys(RPC_METHOD_CENSUS), "E-b — 'focus' IS a member of the exhaustive record.").toContain(METHOD)
    expect(liveRpcMethods(), `E-b — the union in the source carries '${METHOD}' (name, not count).`).toContain(METHOD)
  })

  it('C-c/E-d/F-4 the default-gate registered subset 7 → 8, and `MUTATING_METHODS` gains none', () => {
    const subset = newServer(recorder([{}]).backend).allowedToolNames().filter((n) => !n.startsWith('module:'))
    expect(subset.sort(), `C-c — the ON-by-default group's registered subset, NAME-complete. Measured: ${JSON.stringify([...subset].sort())}`).toEqual([...EXPECTED_DEFAULT_GATE_TOOLS].sort())
    expect(groupForTool(TOOL_NAME), 'C-c / `§2.2` X-2 — the tool joins the EXISTING group; it mints no sixth.').toBe('dispatch')
    expect(liveMutatingMethods().sort(), 'E-d — name-set-equal to its SEVEN members, NO EIGHTH.').toEqual([...EXPECTED_MUTATING].sort())
  })

  it('N-11 THE TYPE WALL — the `RpcMethod` member and the switch case AGREE (a missing member is a TYPECHECK red)', () => {
    expect(read(RENDERER_REL), `N-11 — the switch case '${METHOD}' must exist, or the union and the switch disagree.`).toMatch(new RegExp("case[ ]+'" + METHOD + "'[ ]*:"))
    expect(liveRpcMethods(), `N-11 / E-b — the union member '${METHOD}' (its ABSENCE is the TYPE-WALL red, not a runtime red).`).toContain(METHOD)
    expect(Object.keys(RPC_METHOD_CENSUS), "N-11 — this file's own exhaustive record is the compile-time half of the same pin.").toContain(METHOD)
  })
})

// ===========================================================================
// 11. THE REGISTER HARNESS (`§5.5.1`) — DECLARED-VS-MEASURED, THE CAPS, THE STOP RULE
// ===========================================================================
let REGISTER_REPORT: Awaited<ReturnType<typeof runRegister>> | null = null
let REGISTER_EXEC_ERROR: unknown = null
/** THE READINGS, ONE LINE, captured at the register's own execution site so they are
 *  reportable at RED time (`REGISTER-ATTEMPT-TOTALS-PRINT-THEIR-TERMS`). */
let REGISTER_DIAGNOSTICS = '(the register did not reach its execution site)'

describe('§5.5.1 / §5.5.4 — THE EXECUTED PROPERTY REGISTER (20 typed rows / 20 terms / declared total 73)', () => {
  it('REGISTER-EXEC-1 — the register EXECUTES: the harness runs it once and reports every row (an un-run row is a FAILURE)', async () => {
    try {
      REGISTER_REPORT = await runRegister(REGISTER)
    } catch (e) {
      REGISTER_EXEC_ERROR = e
      // THE READINGS COME BACK EVEN ON THE FAILING PATH: the harness's own failure message IS
      // the readings (declared total with its terms, the executed total, every row's
      // attempts/held/broken, and the un-run rows NAMED as failures).
      REGISTER_DIAGNOSTICS = e instanceof Error ? e.message : String(e)
    }
    if (REGISTER_EXEC_ERROR !== null) throw REGISTER_EXEC_ERROR
    const report = REGISTER_REPORT as NonNullable<typeof REGISTER_REPORT>
    const perRow = report.rows
      .map((r) => `${r.id} ${r.attemptsRun}/${r.declaredTerm} held=${r.held} broken=${r.broken} controls=${r.controls} ${r.state}`)
      .join(' | ')
    // THE READINGS, PRINTED WHETHER OR NOT THEY PASS (`REGISTER-ATTEMPT-TOTALS-PRINT-THEIR-
    // TERMS`): the declared total WITH its terms, the executed total, each row's own
    // attempts/held/broken, and the un-run rows NAMED as FAILURES. This file pins NO expected
    // per-row state: both deletions the register's static rows pin have landed (`E-5`'s
    // registration description and `E-1`'s renderer route), and a row that reds here is reporting
    // its SUBJECT rather than an expected count — while an un-run row must be reported as a
    // failure rather than absorbed.
    REGISTER_DIAGNOSTICS = reportDiagnostics(report)
    // THE READINGS, PRINTED ONE LINE AT THE EXECUTION SITE (`REGISTER-ATTEMPT-TOTALS-
    // PRINT-THEIR-TERMS`): the declared total WITH its twenty terms, `rowsExecuted`,
    // `registerStoppedAt`, and every row that is `broken` — so the gate-4 red run's
    // report carries the register's own figures verbatim rather than a summary.
    process.stdout.write(
      `FOCUS-TOOL REGISTER READINGS :: termsDeclared=${report.termsDeclared} totalDeclared=${report.totalDeclared} `
      + `attemptsExecuted=${report.attemptsExecuted} rowsExecuted=${report.rowsExecuted} rows=${report.rows.length} `
      + `registerStoppedAt=${String(report.registerStoppedAt)} unrun=${JSON.stringify(report.unrunRows)} `
      + `broken=${JSON.stringify(report.rows.filter((r) => r.state === 'broken').map((r) => r.id))} `
      + `terms=${JSON.stringify(report.rows.map((r) => r.declaredTerm))}\n`,
    )
    expect(
      report.unrunRows,
      `REGISTER — un-run rows are FAILURES, never passes. termsDeclared=${report.termsDeclared} · totalDeclared=${report.totalDeclared} · attemptsExecuted=${report.attemptsExecuted} · rowsExecuted=${report.rowsExecuted} · rows=${report.rows.length} · registerStoppedAt=${String(report.registerStoppedAt)} · un-run=${JSON.stringify(report.unrunRows)} · PER ROW: ${perRow}`,
    ).toEqual([])
    expect(report.rows.filter((r) => r.state === 'broken').map((r) => r.id), `REGISTER — every row held (no row is a pass while broken). PER ROW: ${perRow}`).toEqual([])
    expect(report.attemptsExecuted, `REGISTER — the EXECUTED attempts equal the twenty declared terms. PER ROW: ${perRow}`).toBe(report.termsDeclared)
    expect(report.totalDeclared, `REGISTER — the declared total is the twenty-cell sum the cells themselves carry. PER ROW: ${perRow}`).toBe(report.termsDeclared)
  })

  it('REGISTER-TERMS — the declared total is the sum of its TWENTY printed TERMS: `73` (`§5.5.4` item 2)', () => {
    const rowTerms = REGISTER.map((r) => r.term)
    expect(rowTerms, `REGISTER — the twenty typed row cells carry their terms IN ROW ORDER. Measured: ${JSON.stringify(rowTerms)} vs declared: ${JSON.stringify([...DECLARED_TERMS])}`).toEqual([...DECLARED_TERMS])
    expect(REGISTER.length, 'REGISTER — exactly `20` typed rows (`§5.5.1` enumerates twenty; the two `P-FT-PROBE-*` rows are the stop-rule CONTROL, reported beside the register).').toBe(20)
    expect(new Set(REGISTER.map((r) => r.id)).size, 'REGISTER — the row ids are distinct (`P-FT-*`).').toBe(REGISTER.length)
    expect(new Set(REGISTER.map((r) => r.strategyId)).size, 'REGISTER — TWENTY DISTINCT strategy ids, one per row (`S-FT-*`).').toBe(REGISTER.length)
    // THE DECLARED TOTAL (`§5.5.4` item 2, discharged by the row-set settlement):
    // it is the sum of the executed cells' OWN twenty terms — asserted live, never a
    // figure the execution contradicts — and the superseded seventeen-cell `67` is
    // kept VISIBLE as a WITHDRAWN reading beside it (`73 − 6` = `67`).
    expect(rowTerms.reduce((a, b) => a + b, 0), 'REGISTER — the declared total = the sum of the cells\' own twenty terms: `73`.')
      .toBe(73)
    expect(rowTerms.reduce((a, b) => a + b, 0), 'REGISTER — and that live sum is the register\'s own DECLARED_TOTAL literal (a literal the cells contradict is a review finding).')
      .toBe(DECLARED_TOTAL)
    expect(DECLARED_TOTAL, 'REGISTER — the re-grained declared total literal.').toBe(73)
    expect([...DECLARED_TERMS].reduce((a, b) => a + b, 0), 'REGISTER — the DECLARED_TERMS literal sums to `73` too (no second authority).').toBe(73)
    // THE WITHDRAWN READING, KEPT VISIBLE AND NEVER AN ASSERTION TARGET:
    expect(AS_FILED_TOTAL, 'REGISTER — the SUPERSEDED seventeen-cell total, kept visible as WITHDRAWN.').toBe(67)
    expect(EXECUTED_CELLS_SUM_AT_SETTLEMENT, 'REGISTER — the superseded reading is MEASURED from its own terms, not re-typed.').toBe(67)
    expect(AS_FILED_DECLARED_TERMS.length, 'REGISTER — seventeen cells at the settlement (the superseded row count).').toBe(17)
    expect([...DECLARED_TERMS].length - AS_FILED_DECLARED_TERMS.length, 'REGISTER — the settlement added THREE rows: `+6` drives (`2 + 2 + 2`) is the whole of the `67` → `73` move (`§5.5.4` item 1/2).').toBe(3)
    expect(DECLARED_TOTAL - AS_FILED_TOTAL, 'REGISTER — `73 − 67` = `6` = the three restored rows\' own declared drives.').toBe(6)
    // THE CHAIN, RECOMPUTED FROM THE TERMS AND CLOSING ON THE FINAL TOTAL. THE DERIVED CHAIN
    // IS WHAT IS ASSERTED; `§5.5.4` item 2's PRINTED chain is NOT (`… 43 → 45 → 47 → 59 …`):
    // that sequence applies the `AR` rows in `§5.5.1` TABLE order while the `DECLARED_TERMS`
    // list printed in the same sentence runs `… 43 → 44 → 46 → 58 …`, and it carries TWENTY
    // running figures under a *"nineteen steps"* label. THE EXECUTED CELLS GOVERN (`§5.5.3`),
    // so the divergence is REPORTED, not bent: the closure on `73` is asserted under EITHER
    // derivation, and the step-count WORD is asserted against the cells, never quoted.
    expect([...DECLARED_TERM_CHAIN], 'REGISTER — the chain, one term at a time in `DECLARED_TERMS` order (the contract\'s printed chain orders the `AR`/`RS` cells differently; reported, not asserted).').toEqual([4, 7, 10, 12, 14, 16, 19, 29, 31, 32, 43, 45, 47, 59, 63, 65, 67, 69, 72, 73])
    expect(DECLARED_TERM_CHAIN.length, 'REGISTER — a chain over the twenty terms carries TWENTY running figures (asserted against the cells, NOT the contract\'s "nineteen-step" WORD, which its own twenty printed figures refute).').toBe(DECLARED_TERMS.length)
    expect(DECLARED_TERM_CHAIN[DECLARED_TERM_CHAIN.length - 1], 'REGISTER — the chain CLOSES on the declared total, so the total is the sum of its own terms.').toBe(DECLARED_TOTAL)
    expect([4, 7, 10, 12, 14, 16, 19, 29, 31, 32, 43, 45, 47, 59, 63, 65, 67, 69, 70, 73][19], 'REGISTER — the contract\'s PRINTED chain (table-ordered `AR`, `[1, 3]`-ordered `RS`) ALSO closes on `73`: the two derivations differ in ORDER, never in total.').toBe(DECLARED_TOTAL)
    // THE TWO SUBTOTAL DECOMPOSITIONS, each recomputed from the cells' own terms:
    const domainOfId = (id: string): string => id.split('-')[2] as string
    const byDomain: Record<string, number> = {}
    const byType: Record<string, number> = {}
    for (const r of REGISTER) {
      byDomain[domainOfId(r.id)] = (byDomain[domainOfId(r.id)] ?? 0) + r.term
      byType[r.type] = (byType[r.type] ?? 0) + r.term
    }
    expect(byDomain, 'REGISTER — the five by-domain subtotals, EACH THE SUM OF THE ADDENDS IT NAMES (`14 + 18 + 27 + 10 + 4` = `73`).').toEqual({ ...DECLARED_DOMAIN_SUBTOTALS })
    expect(Object.values(byDomain).reduce((a, b) => a + b, 0), 'REGISTER — the five-way domain sum closes on the final total.').toBe(DECLARED_TOTAL)
    expect(byType, 'REGISTER — the three by-type subtotals over `§5.5.1`\'s own `Type` column (`41 + 14 + 18` = `73`; `§5.5.4` item 2\'s printed `43`/`16` are not the sum of the addends it lists — reported, not asserted).').toEqual({ ...DECLARED_TYPE_SUBTOTALS })
    expect(Object.values(byType).reduce((a, b) => a + b, 0), 'REGISTER — the three-way type sum closes on the final total.').toBe(DECLARED_TOTAL)
    expect(new Set(REGISTER.map((r) => r.type)), 'REGISTER — the three families, and never an `F-` row.').toEqual(new Set(['P-IM', 'P-SM', 'P-TP']))
    for (const r of REGISTER) expect(['P-IM', 'P-SM', 'P-TP'], `REGISTER — ${r.id} is a TYPED row.`).toContain(r.type)
    // THE FIVE DOMAINS, READ FROM THE ROW ID'S OWN DOMAIN PREFIX (`§5.5`'s declaration:
    // the prefix is PART of the id so a reader sees which domain a row drives).
    expect([...new Set(REGISTER.map((r) => domainOfId(r.id)))].sort(), 'REGISTER — the FIVE declared domains (RT/ID/AR/RF/RS), by name.').toEqual(['AR', 'ID', 'RF', 'RS', 'RT'])
  })

  it('REGISTER-ROW-SET — EVERY one of the TWENTY enumerated rows executes: NO enumerated-but-unexecuted row (`§5.5.4`)', () => {
    const ids = REGISTER.map((r) => r.id)
    expect([...ids].sort(), 'REGISTER — the register carries EXACTLY the twenty ids `§5.5.1` enumerates, by name (`§5.5.4` item 1: every enumerated row has a recorded fate).').toEqual([...ENUMERATED_ROW_IDS].sort())
    for (const id of ENUMERATED_ROW_IDS) {
      expect(ids, `REGISTER — the enumerated row ${id} IS executed (the row-set settlement EXECUTES it rather than withdrawing it).`).toContain(id)
      const row = REGISTER.find((r) => r.id === id) as (typeof REGISTER)[number] | undefined
      expect(row?.drives.length, `REGISTER — ${id} carries its own declared drives (no enumerated row rides another row's drives).`).toBe(row?.term)
    }
    // THE THREE ROWS THE SETTLEMENT RESTORES, EACH WITH ITS OWN DECLARED PROPERTY, FAMILY,
    // STRATEGY ID AND DRIVE COUNT (`§5.5.4` item 1(a)/(b)/(c)) — and NONE of them is a
    // re-numbered or re-used existing row.
    const restored: Array<{ id: string; type: string; strategyId: string; term: number }> = [
      { id: 'P-FT-AR-2', type: 'P-TP', strategyId: 'S-FT-EDGE-1', term: 2 },
      { id: 'P-FT-AR-3', type: 'P-IM', strategyId: 'S-FT-PASS-1', term: 2 },
      { id: 'P-FT-RF-3', type: 'P-SM', strategyId: 'S-FT-PUSH-1', term: 2 },
    ]
    for (const r of restored) {
      const row = REGISTER.find((x) => x.id === r.id) as (typeof REGISTER)[number] | undefined
      expect(row, `REGISTER — the restored row ${r.id} is present.`).toBeTruthy()
      expect(
        { type: row?.type, strategyId: row?.strategyId, term: row?.term },
        `REGISTER — ${r.id}'s own declared family, strategy id and drive count, unmoved from \`§5.5.1\`'s cell.`,
      ).toEqual({ type: r.type, strategyId: r.strategyId, term: r.term })
      expect(row?.bound, `REGISTER — ${r.id} is ENUMERATED (the bounded set is unchanged by the settlement).`).toBe('enumerated')
    }
    // THE BOUNDED SET AND THE READING CLASSES, BOTH UNMOVED (`§5.5.4` item 3(c)).
    expect(REGISTER.filter((r) => r.bound === 'bounded').map((r) => r.id), 'REGISTER — `§5.5.2` item 2\'s FIVE `(bounded)` rows, still the five the contract names.').toEqual([...DECLARED_BOUNDED_ROWS])
    const allIds = REGISTER.map((r) => r.id)
    for (const [cls, members] of Object.entries(DECLARED_READING_CLASSES)) {
      for (const id of members) expect(allIds, `REGISTER — the reading class "${cls}" names ${id}, which IS a register row.`).toContain(id)
    }
    expect(REGISTER.filter((r) => r.term > 0).length, 'REGISTER — NO row carries a zero term: every row drives its own pool.').toBe(20)
  })

  it('REGISTER-CAPS — `<=100` attempts per row · `<=400` total · no seed and no generator', () => {
    for (const r of REGISTER) {
      expect(r.term, `REGISTER — ${r.id}'s term is within the per-row cap <=100.`).toBeLessThanOrEqual(CAP_PER_ROW)
      expect(r.drives.length, `REGISTER — ${r.id} carries exactly its declared term count of drives (no sampling, no adaptive search).`).toBe(r.term)
    }
    expect(REGISTER.reduce((n, r) => n + r.term, 0), 'REGISTER — the total is within the <=400 cap.').toBeLessThanOrEqual(CAP_TOTAL)
    expect(REGISTER.every((r) => r.strategyId.startsWith('S-FT-')), "REGISTER — every strategy id is this unit's own (`S-FT-*`).").toBe(true)
    expect(REGISTER.every((r) => !/seed|random|lcg/i.test(r.strategyId)), 'REGISTER — NO SEED AND NO GENERATOR: no row samples.').toBe(true)
    expect(REGISTER.every((r) => /^P-FT-[A-Z]+-\d+$/.test(r.id)), 'REGISTER — every row id is a typed `P-FT-<domain>-<n>` id.').toBe(true)
    const bounded = REGISTER.filter((r) => r.bound === 'bounded').map((r) => r.id)
    expect(bounded, "REGISTER — `§5.5.2` item 2 declares FIVE of the TWENTY rows `(bounded)` (a quantifier over a pool: the 10/11/12 shapes, the tool's own bytes, reachable by name); UNMOVED by the settlement — all three restored rows are ENUMERATED.").toEqual(['P-FT-ID-3', 'P-FT-ID-5', 'P-FT-AR-1', 'P-FT-AR-4', 'P-FT-RS-2'])
  })

  it("REGISTER-STOP-RULE-CONTROL — stop-after-5-consecutive-failures abandons the row's remaining attempts and starts NO further row", async () => {
    const probe = await runRegister(STOP_RULE_PROBE)
    expect(probe.rows[0]?.attemptsRun, 'REGISTER — the probe row abandons its remaining attempts at the 5th consecutive failure (7 driven, 5 run).').toBe(5)
    expect(probe.registerStoppedAt, 'REGISTER — the stop is RECORDED with the row it stopped at; a null here on a broken register is a harness defect.').toBe('P-FT-PROBE-1')
    expect(probe.rows[1]?.state, 'REGISTER — no further row starts; the un-run row is reported as `un-run`, never as a pass.').toBe('un-run')
    expect(probe.unrunRows, 'REGISTER — and the un-run row is NAMED in the report.').toEqual(['P-FT-PROBE-2'])
  })

  it('REGISTER-HONESTY — what the register does NOT prove, and the two reading classes kept apart', () => {
    const report = REGISTER_REPORT
    // THE READINGS, so a RED register still reports every figure it reached — and the
    // superseded `67` is read as WITHDRAWN beside the live `73` rather than silently gone.
    expect(typeof REGISTER_DIAGNOSTICS, 'REGISTER — the readings line is captured on BOTH paths (a returned report or the harness\'s own failure message).').toBe('string')
    expect(REGISTER_DIAGNOSTICS, `REGISTER — the readings carry the re-grained declared total.\n${REGISTER_DIAGNOSTICS}`).toContain('totalDeclared=73')
    expect(report?.totalDeclared ?? DECLARED_TOTAL, `REGISTER — the live declared total is the twenty-cell sum. ${REGISTER_DIAGNOSTICS}`).toBe(73)
    expect(AS_FILED_TOTAL, 'REGISTER — and the withdrawn reading is `67`, never asserted as live.').toBe(67)
    if (report !== null) {
      expect(report.totalDeclared, 'REGISTER — the declared total printed by the harness is the re-grained `73` (the settled figure), never the superseded `67`.').toBe(73)
      expect(report.totalDeclared, 'REGISTER — and it is the SAME figure the executed cells sum to: no printed total the execution contradicts.').toBe(REGISTER.reduce((n, r) => n + r.term, 0))
      expect(report.termsDeclared, 'REGISTER — and it is the sum of the twenty printed terms.').toBe(73)
      expect(report.termsDeclared, 'REGISTER — the cells\' own live sum, asserted rather than the literal alone.').toBe(EXECUTED_CELLS_SUM)
      expect(report.attemptsExecuted, `REGISTER — the EXECUTED attempt total. Executed: ${report.attemptsExecuted} · declared: ${report.termsDeclared}`).toBeLessThanOrEqual(CAP_TOTAL)
      expect(report.rows.length, 'REGISTER — per-row attemptsRun/held/broken/readings/controls are reported for EVERY row.').toBe(REGISTER.length)
      expect(report.controlsRun, 'REGISTER — the control drives are reported BESIDE the term and are not counted inside it.').toBeGreaterThan(0)
      expect(report.assertionsPrinted, 'REGISTER — the assertions printed beside the terms.').toBeGreaterThan(0)
    }
    const allDrives = REGISTER.flatMap((r) => r.drives.map((d) => d.label))
    expect(allDrives.some((l) => /window|rendered surface|geometry|pointer|gesture|display|OS\b/i.test(l)), 'REGISTER §5.5.2 item 6 — no row drives a rendered surface, a window, an OS, a display, a transport peer or a human gesture: the excluded shapes are a BOUNDARY, not a gap.').toBe(false)
    expect(allDrives.some((l) => /real ipc|socket|electron window/i.test(l)), 'REGISTER §5.5.2 item 4 — the two reading classes are kept apart: a stub-driven row is [T] evidence about THE ROUTE, not about the real renderer.').toBe(false)
  })
})

// ===========================================================================
// 12. THE GATE-4 REGRESSION ROWS (`§0A` note 8, obligations (i)/(ii)) — RED-FIRST
// ===========================================================================
// THE FIVE DISPOSITIONS ARE THE AUTHORITY (`§0A` note 8, as re-grained by D-142): (1) a
// NON-OBJECT arguments member IS REFUSED, never routed as an empty call; (2) **THE TAB RECORD
// IS THE ENTRY-RESOLUTION AUTHORITY** — the route passes the caller's value THROUGH
// UNINTERPRETED, the RECORD seats the standing row or opens one, and the answer is THE RECORD AS
// THE RENDERER RE-READ IT, never a construction of the tool's (the deleted holder harness is
// D-142's, and `G4-B1`…`B4` now read the record); (3) the REFUSAL is the STORE'S and is CARRIED
// unchanged as the `refused` member, NON-LOSSY and NEVER `undefined`-valued; (4) the THROW-CLASS
// claim is STABLE FOR OWN-KEY VIOLATIONS ONLY (the wider reading is WITHDRAWN); (5) the reprints
// are contract arithmetic, not a host behaviour.
//
// ROW STATES ENUMERATED FIRST (one happy path per state, one fail-safe per
// documented fail-state), THEN the rows:
//   G4-A  the six non-object arguments forms: number · boolean · string · Date ·
//         Map · function — each REFUSED, naming its rejected form, NO renderer call.
//   G4-B  the RECORD's own answer: the caller's members through the seam by identity ·
//         the answer as the record re-read it · a standing row seated with no append ·
//         `newTab: true` opening exactly ONE row in `order`.
//   G4-C  the store's `refused` member: its own members survive; no member is `undefined`.
//   G4-D  the throw class: stable for OWN-KEY violations; the engine's own error may
//         cross otherwise (the withdrawn wider claim is NOT re-asserted).
// EVERY row drives the LIVE route (`tools/call`), never a handler call, so the
// schema path is live and the renderer-call count is the tool's own behaviour.
// ===========================================================================
// THE `§0A`/`§2.x`/`§3.x` CITES BELOW NAME THE ARCHIVED GATE-ERA RECORD
// (`archive/gate-corpus-2026-10-29/specs/focus-tool.md`): they say where a claim came from.
// What the claims are read AGAINST is `docs/L2/mcp-surface/interface.md` §3/§4/§7.
// ===========================================================================
/** The rejected-form descriptor, read out of the message: a refusal that does not
 *  NAME its rejected form is a refusal this row FAILS. THE FORM IS ITS OWN WORD
 *  (`\bdate\b`, `\bmap\b`, `\bfunction\b`) — never a substring of prose, so the
 *  read cannot pass by accident. */
const rejectedForm = (message: string, form: string): boolean =>
  new RegExp(`(?:^|[^A-Za-z0-9_$])${form}(?:$|[^A-Za-z0-9_$])`, 'i').test(message)

/** The route's DECLARED validation error, matched on the tool's own two words —
 *  a bare "it threw" is not this row's subject (`§3.3 I-13`). */
const validationError = (message: string): boolean =>
  /argument/i.test(message) && /declared shape/i.test(message)

/** The engine's OWN error class, as opposed to the tool's two declared throws
 *  (`§0A` note 8, defect 4: *the class is stable for OWN-KEY violations*). */
const engineError = (message: string): boolean => !validationError(message) && !/renderer not ready/i.test(message)

describe('§0A note 8, defect 1 — a NON-OBJECT arguments member IS REFUSED, NEVER ROUTED (obligation (i))', () => {
  it('G4-A1 — a number, a boolean, a string, a `Date`, a `Map` and a function are EACH REFUSED at validation, naming their rejected form', async () => {
    const forms: Array<{ form: string; args: unknown; descriptor: string }> = [
      { form: 'a number', args: 42, descriptor: 'number' },
      { form: 'a boolean', args: true, descriptor: 'boolean' },
      { form: 'a string', args: 'target', descriptor: 'string' },
      { form: 'a Date', args: new Date(0), descriptor: 'date' },
      { form: 'a Map', args: new Map<string, string>([['target', 'a']]), descriptor: 'map' },
      { form: 'a function', args: (): unknown => undefined, descriptor: 'function' },
    ]
    for (const drive of forms) {
      const rec = recorder([recordAnswer([], '', [])])
      const message = await thrown(() => callTool(newServer(rec.backend), TOOL_NAME, drive.args))
      expect(message, `G4-A1 [${drive.form}] — \`§0A\` notes 3/8, defect 1: a NON-OBJECT arguments member is REFUSED (a throw), NEVER ROUTED as an empty call. A returned value here is the malformed call LOOKING like a legal no-argument call.`).not.toBe(null)
      expect(message, `G4-A1 [${drive.form}] — and the refusal NAMES ITS REJECTED FORM (\`number\`/\`boolean\`/\`string\`/\`Date\`/\`Map\`/\`function\`); a refusal that does not name what it rejected FAILS. Measured: ${String(message)}`).toContain('argument')
      expect(rejectedForm(String(message), drive.descriptor), `G4-A1 [${drive.form}] — the rejected form is NAMED (\`\bnumber\b\`, \`\bdate\b\`, \`\bmap\b\`, \`\bfunction\b\` …). Measured: ${String(message)}`).toBe(true)
      // AND THE SECOND, LOAD-BEARING HALF OF THE SAME CLAUSE: the malformed call
      // may not be SERVICED as an empty one. A `Date` or a `Map` is a RECORD to the
      // envelope, so the landed handler reaches it, finds no own keys and
      // dispatches an EMPTY argument set — which is the measured defect (\`§0A\`
      // note 8, defect 1: *A MALFORMED CALL LOOKS LIKE A LEGAL NO-ARGUMENT CALL*).
      // AND IT IS THE CALL THE CONTRACT FORBIDS THAT FAILS HERE: where a member IS
      // serviced, `message` is `null` above and no descriptor read can rescue it —
      // the row is RED at THAT assertion rather than at this one.
      expect(/argument/i.test(String(message)), `G4-A1 [${drive.form}] — the refusal is about the ARGUMENTS member, not about the call: the member is what the declared shape cannot describe. Measured: ${String(message)}`).toBe(true)
      expect(rec.calls, `G4-A1 [${drive.form}] — and NO RENDERER CALL may occur: the refusal is thrown BEFORE any renderer call is attempted (\`§0A\` note 3(d), \`I-12\`). Measured: ${JSON.stringify(rec.calls)}`).toEqual([])
    }
  })

  it('G4-A2 — the OMITTED arguments member and `{}` stay the SAME legal call (the fence is on a NON-OBJECT member, not on emptiness)', async () => {
    for (const shape of [{ label: 'the arguments member OMITTED', args: undefined, omit: true }, { label: 'the empty arguments object', args: {}, omit: false }]) {
      const rec = recorder([recordAnswer([], '', [])])
      const message = await thrown(() => callTool(newServer(rec.backend), TOOL_NAME, shape.args, { omitArguments: shape.omit }))
      expect(message, `G4-A2 [${shape.label}] — \`§0A\` note 3(a): an omitted arguments member is the SAME CALL as \`{}\`, and neither is refused.`).toBe(null)
      assertOneFocusCall(rec, `G4-A2 [${shape.label}]`)
    }
  })

  it('G4-A3 THE FALSIFIER — a body that ROUTES a non-object member as an empty call FAILS these reads (the readings are real, not vacuous)', () => {
    const routedAsEmpty: unknown[] = []
    const route = (args: unknown): number => { routedAsEmpty.push(args); return routedAsEmpty.length }
    expect(route(new Date(0)), 'G4-A3 falsifier (a) — a body that pushes the member onto the renderer-call log IS caught: the log is non-empty, so "no renderer call occurred" FAILS.').toBe(1)
    expect(routedAsEmpty, 'G4-A3 falsifier (a) — the routed member is the CALLER\'S OWN value, handed on as though it were a legal call.').toHaveLength(1)
    // A refusal that does NOT name its rejected form FAILS the descriptor read,
    // and the real refusal DOES name it (both directions driven here).
    expect(rejectedForm('provident.focus: malformed arguments — the declared shape is { target?, newTab? }', 'date'), 'G4-A3 falsifier (b) — a refusal that does NOT name its rejected form FAILS the descriptor read.').toBe(false)
    expect(rejectedForm("provident.focus: malformed arguments — a Date is not the declared shape { target?, newTab? }", 'date'), 'G4-A3 falsifier (b) — and a refusal that DOES name it passes, so the read is not vacuous.').toBe(true)
    // AND A RETURNED VALUE WHERE THE CONTRACT REQUIRES A THROW FAILS: `thrown`
    // reports `null` for a body that SERVICES the malformed call, which is exactly
    // how the landed handler's empty-call dispatch reddens G4-A1.
    expect(route(new Map()), 'G4-A3 falsifier (c) — the empty-call route is exactly the defect: it hands on a member the declared shape cannot describe.').toBe(2)
  })

  it('G4-A4 — THE HANDLER-LEVEL COMPANION: a non-object member with NO OWN KEYS reaches the handler as an EMPTY CALL (the defect `§0A` note 8, defect 1 measured)', async () => {
    // THIS ROW IS THE MEASURED DEFECT'S OWN DRIVE, AND ITS INSTRUMENT IS STATED
    // HONESTLY: the LIVE route (`tools/call`, G4-A3/G4-A5) never reaches it,
    // because the engine's own JSON-RPC envelope refuses a non-record `arguments`
    // member first — so the empty-call dispatch is observable ONE LAYER DOWN, at
    // the registered handler, and that is where `§0A` note 8, defect 1 measured it
    // (*the landed handler skips validation for a member with no own keys and
    // dispatches an EMPTY argument set*). The row's claim is the contract's: the
    // malformed member must be REFUSED, so a serviced call FAILS here.
    for (const form of [{ label: 'a `Date`', args: new Date(0) }, { label: 'a `Map`', args: new Map<string, string>([['target', 'a']]) }]) {
      const rec = recorder([recordAnswer([], '', [])])
      const message = await thrown(() => callHandler(newServer(rec.backend), TOOL_NAME, form.args))
      expect(message, `G4-A4 [${form.label}] — a non-object arguments member is REFUSED, never routed as an empty call (\`§0A\` note 8, defect 1; \`§0A\` note 3(d)/(f)). A serviced call here is the malformed call LOOKING LIKE a legal no-argument call. Measured: ${String(message)}`).not.toBe(null)
      expect(rejectedForm(String(message), form.label.includes('Date') ? 'date' : 'map'), `G4-A4 [${form.label}] — and the refusal NAMES its rejected form. Measured: ${String(message)}`).toBe(true)
      expect(rec.calls, `G4-A4 [${form.label}] — and no renderer call is made for the malformed member. Measured: ${JSON.stringify(rec.calls)}`).toEqual([])
    }
  })

  it('G4-A5 — the refusal is thrown BEFORE any renderer call, driven live (the schema path is LIVE, never a handler call)', async () => {
    const rec = recorder([recordAnswer(['a'], 'a', [recordRow('a', { active: true })])])
    const message = await thrown(() => callTool(newServer(rec.backend), TOOL_NAME, 7))
    expect(message, 'G4-A4 — the live route (`tools/call`) refuses the non-object member too: the schema path is what this row measures.').not.toBe(null)
    expect(rec.calls, 'G4-A4 — and the malformed call crosses NO IPC boundary.').toEqual([])
    const okRec = recorder([recordAnswer([], '', [])])
    expect(await thrown(() => callTool(newServer(okRec.backend), TOOL_NAME, { target: 'a' })), 'G4-A4 — the SAME route services a declared shape: the refusal is about the member\'s form, not about the call.').toBe(null)
    assertOneFocusCall(okRec, 'G4-A4')
  })
})

describe('§0A note 8, defect 2 (re-grained by D-142) — the TAB RECORD is the ENTRY-RESOLUTION AUTHORITY; the route hands the caller\'s value through UNINTERPRETED and answers the record it re-read', () => {
  it('G4-B1 — the caller\'s two members reach the seam BY IDENTITY and NOTHING ELSE is forwarded: the tool constructs no id', async () => {
    // **THE RE-GRAIN** (`docs/L2/mcp-surface/interface.md` §2, §7): the question is no longer what a
    // deleted holder resolved, it is what the SEAM actually received. The caller sent `{target,
    // newTab}`; the seam must be handed exactly those two members, by identity, and no `id` — a
    // `id` in the forwarded payload would be a SECOND ID POLICY, minted by this tool (D-142).
    const answer = recordAnswer(['a'], 'a', [recordRow('a', { active: true })])
    const rec = recorder([answer])
    const got = (await callTool(newServer(rec.backend), TOOL_NAME, { target: 'a', newTab: true })) as Record<string, unknown>
    const forwarded = assertOneFocusCall(rec, 'G4-B1') as Record<string, unknown>
    expect(Object.keys(forwarded).sort(), 'G4-B1 falsifier (a) — THE ROUTE MAY NOT CONSTRUCT AN ID: the forwarded payload carries the caller\'s two members and NOTHING ELSE, so an `id` the caller never supplied FAILS here. Measured: ' + JSON.stringify(forwarded)).toEqual(['newTab', 'target'])
    expect(Object.hasOwn(forwarded, 'id'), 'G4-B1 — spelled out: there is NO `id` member on the forwarded payload (`docs/L2/mcp-surface/interface.md` §4: the id a new row carries is the RENDERER\'s mint, not this surface\'s).').toBe(false)
    expect(forwarded['target'], 'G4-B1 — the caller\'s own `target`, uninterpreted (no trim, no coercion, no substitution, no lookup).').toBe('a')
    expect(forwarded['newTab'], 'G4-B1 — and the caller\'s own `newTab`, uninterpreted (no default, no `Boolean()`).').toBe(true)
    expect(got, 'G4-B1 — the answer is the record the seam answered, verbatim: the tool adds no member to the forwarded payload and no member to the answer.').toEqual(answer)
    // THE CONTROL, SO THE FALSIFIER IS REAL: the same read on a payload carrying a constructed id
    // DOES fail, and the tool's own forwarded payload is what passes it.
    expect(Object.keys({ target: 'a', newTab: true, id: 'minted-by-the-route' }).sort(), 'G4-B1 control — a constructed `id` in the forwarded payload FAILS the two-member read above; the falsifier is real, not a vacuous key list.').not.toEqual(['newTab', 'target'])
  })

  it('G4-B2 — the answer is the RECORD the seam re-read: a `landing` the caller never named proves the tool re-derives nothing', async () => {
    // **THE DIVERGENCE IS OBSERVABLE** (`docs/L2/mcp-surface/interface.md` §3, §7): the caller names
    // `a-target-the-record-never-carried`, and the answer's `landing` names a row the caller never
    // supplied. A tool that derived an identity from the target, or that looked anything up, would
    // diverge from this fixture — and the assertion is MEMBER FOR MEMBER, not a spot check.
    const reRead = recordAnswer(
      ['standing-a', 'standing-b'],
      'standing-b',
      [recordRow('standing-a'), recordRow('standing-b', { active: true })],
    )
    const rec = recorder([reRead])
    const got = (await callTool(newServer(rec.backend), TOOL_NAME, { target: 'a-target-the-record-never-carried' })) as Record<string, unknown>
    expect(got, 'G4-B2 — the LIVE route\'s answer IS the record the seam answered: a re-derived id or a refusal the route derived itself would diverge right here.').toEqual(reRead)
    for (const member of REQUIRED_MEMBERS) {
      expect(got[member], `G4-B2 — member '${member}' is the record's own value, copied, never composed.`).toEqual(reRead[member])
    }
    expect(got['landing'], 'G4-B2 — and the landing is a row the CALLER never named: the identity is the record\'s derived fact (`§2.3` item 1, D-76).').toBe('standing-b')
    expect(got['landing'], 'G4-B2 falsifier (a) — the answer does NOT echo the caller\'s target as an identity: that equality is exactly what a constructing tool would produce.').not.toBe('a-target-the-record-never-carried')
    expect(Object.keys(got).sort(), 'G4-B2 — the answer is the record arm and nothing else: no member the fixture did not carry.').toEqual([...REQUIRED_MEMBERS].sort())
    expect(deletedShapeSites(JSON.stringify(got)), 'G4-B2 — and no deleted-shape member appears anywhere in it.').toEqual([])
  })

  it('G4-B3 — a STANDING ROW is seated and `order` gains NOTHING: the record\'s own answer, member for member', async () => {
    // `docs/L2/mcp-surface/interface.md` §4: a target a standing row carries seats that row and moves
    // `order` not at all. Two calls, two answers: the record before the seating (nothing reads active,
    // so its derived landing is the empty spelling) and the record after it.
    const before = recordAnswer(['s'], '', [recordRow('s')])
    const after = recordAnswer(['s'], 's', [recordRow('s', { active: true })])
    const rec = recorder([before, after])
    const server = newServer(rec.backend)
    const first = (await callTool(server, TOOL_NAME, { target: 's' })) as Record<string, unknown>
    const second = (await callTool(server, TOOL_NAME, { target: 's' })) as Record<string, unknown>
    expect(first['landing'], 'G4-B3 — the record BEFORE the seating: its derived landing is the empty spelling, because no row reads active.').toBe('')
    expect(second, 'G4-B3 — the answer is the record re-read after the write, verbatim: the route returned no member the record did not answer with.').toEqual(after)
    expect(second['landing'], `G4-B3 — the standing row's own id, as the record DERIVED it: the tool looked nothing up. Measured: ${JSON.stringify(second)}`).toBe('s')
    expect(second['order'], 'G4-B3 — and NO APPEND: `order` is the SAME seat, byte for byte, before and after the seating.').toEqual(first['order'])
    expect((second['order'] as unknown[]).length, 'G4-B3 — still one id.').toBe(1)
    expect(Object.hasOwn(second, 'opened'), 'G4-B3 — and no `opened` member: a seating is `landing` moving, not a flag.').toBe(false)
    expect(rec.calls.map((c) => c.method), 'G4-B3 — two calls, two renderer calls (no cache, nothing held between them).').toEqual([METHOD, METHOD])
  })

  it('G4-B4 — `newTab: true` opens EXACTLY ONE row: `order` grows by one id and NO deleted-shape member appears', async () => {
    // `docs/L2/mcp-surface/interface.md` §4 and L1 §8 `ASM-1`: one row, added once, and no standing
    // row's bytes moved. **THE OPENING IS READ OFF `order`** — there is no `opened` member in any arm,
    // and `DELETED_SHAPE_MEMBERS` is driven here so the absence is a reading of this answer.
    const before = recordAnswer(['x'], 'x', [recordRow('x', { target: 'x', active: true })])
    const after = recordAnswer(['x', 'x-2'], 'x-2', [recordRow('x', { target: 'x' }), recordRow('x-2', { target: 'x', active: true })])
    const rec = recorder([before, after])
    const server = newServer(rec.backend)
    const first = (await callTool(server, TOOL_NAME, { target: 'x' })) as Record<string, unknown>
    const second = (await callTool(server, TOOL_NAME, { target: 'x', newTab: true })) as Record<string, unknown>
    const firstOrder = first['order'] as readonly string[]
    const secondOrder = second['order'] as readonly string[]
    expect(secondOrder.length, 'G4-B4 — the opening grows `order` by EXACTLY ONE id.').toBe(firstOrder.length + 1)
    expect(secondOrder.filter((id) => !firstOrder.includes(id)), 'G4-B4 — and the id it gains is exactly ONE, the row the act opened.').toHaveLength(1)
    expect(secondOrder.filter((id) => firstOrder.includes(id)), 'G4-B4 — no standing id was dropped or reseated: the ones that stood still stand.').toEqual([...firstOrder])
    expect(second['landing'], 'G4-B4 — and the landing is the row the act seated, as the record derived it.').toBe('x-2')
    expect(((second['rows'] as Array<{ target?: unknown }>) ?? []).filter((r) => r.target === 'x'), 'G4-B4 — the opened row carries the CALLER\'s target; its id is the renderer\'s mint and the tool invented nothing.').toHaveLength(2)
    for (const gone of DELETED_SHAPE_MEMBERS) {
      expect(Object.hasOwn(second, gone), `G4-B4 — NO deleted-shape member: '${gone}' is absent from the answer (opening is the \`order\` delta).`).toBe(false)
    }
    expect(deletedShapeSites(JSON.stringify(second)), 'G4-B4 — and the deleted-shape reader finds none of the three names anywhere in the opening answer.').toEqual([])
    expect(Object.keys(second).sort(), 'G4-B4 — the answer is the reading\'s five members and nothing else.').toEqual([...REQUIRED_MEMBERS].sort())
  })
})

describe('§0A note 8, defect 3 (re-grained by D-142) — the store\'s `refused` member is NON-LOSSY and NEVER `undefined`-valued', () => {
  it('G4-C1 — a well-formed store refusal keeps the record\'s members and its OWN members, and carries no member whose value is `undefined`', async () => {
    const refused = storeRefused('declared-tier', "the tab record stands at 'file'", { storeStatus: 'declared-tier' })
    const answer = recordAnswer([], '', [], refused)
    const got = (await callTool(newServer(recorder([answer]).backend), TOOL_NAME, { target: 'z' })) as Record<string, unknown>
    expect(got, "G4-C1 — every declared member survives, and `refused` is the STORE's own answer carried VERBATIM (`§0A` note 4; D-136, D-142).").toEqual(answer)
    expect(Object.keys(got['refused'] as object).sort(), 'G4-C1 — and `refused`\'s own key set is EXACTLY the store\'s: nothing invented, nothing dropped.').toEqual(Object.keys(refused).sort())
    assertRefusedLedger(got['refused'], refused, 'G4-C1 refused member')
    expect((got['refused'] as Record<string, unknown>)['reason'], 'G4-C1 — never `refused: { reason: undefined }`.').not.toBe(undefined)
    expect(Object.values(got['refused'] as Record<string, unknown>).every((v) => v !== undefined), 'G4-C1 — nor is any OTHER member of it present as `undefined`.').toBe(true)
  })

  it('G4-C2 — a store refusal whose source LACKS a member never yields an own key with an `undefined` value, and drops no declared member', async () => {
    // THE EMPTY REFUSAL RECORD: the store answered a refusal carrying no member at all. The tool
    // neither invents `reason` for it nor collapses a record member into it.
    const answer = recordAnswer([], '', [], {})
    const got = (await callTool(newServer(recorder([answer]).backend), TOOL_NAME, { target: 'z' })) as Record<string, unknown>
    const nested = got['refused'] as Record<string, unknown>
    expect(Object.keys(got).sort(), 'G4-C2 — the RECORD\'s declared members survive: no declared member is collapsed into, or dropped by, the refusal record.').toEqual([...DECLARED_MEMBERS].sort())
    expect(Object.prototype.hasOwnProperty.call(nested, 'reason'), 'G4-C2 — A REFUSAL WHOSE SOURCE LACKS A MEMBER MUST NOT GAIN THAT MEMBER: no own key with an `undefined` value. Measured: ' + JSON.stringify(got)).toBe(false)
    expect(Object.values(nested).every((v) => v !== undefined), 'G4-C2 — and no member of the refusal record is present as `undefined`.').toBe(true)
    expect(Object.values(got).every((v) => v !== undefined), 'G4-C2 — nor of the returned object itself (`I-6`; `RS-1`; `§6` item 5).').toBe(true)
    expect(nested, 'G4-C2 — the store\'s own refusal record survives BY VALUE: the route neither drops a member it carries nor invents one it does not.').toEqual({})
    expect('reason' in nested, 'G4-C2 — and `reason` is NOT invented for a refusal whose source lacks it. Measured: ' + JSON.stringify(got)).toBe(false)
  })

  it('G4-C3 THE FALSIFIERS — a lossy mapping and an `undefined`-valued mapping each FAIL these reads (both halves)', () => {
    const source = recordAnswer([], '', [], {})
    const lossy = (answer: Record<string, unknown>): Record<string, unknown> => {
      const { refused: _dropped, ...rest } = answer
      return rest
    }
    const undefinedValued = (): Record<string, unknown> => recordAnswer([], '', [], { reason: undefined })
    expect(Object.keys(lossy(source)).sort(), 'G4-C3 falsifier (a) — A LOSSY MAPPING drops a declared member and FAILS the survival read.').not.toEqual([...DECLARED_MEMBERS].sort())
    expect(Object.hasOwn(undefinedValued()['refused'] as object, 'reason'), 'G4-C3 falsifier (b) — A MAPPING THAT EMITS `refused` WITH AN `undefined` VALUE FAILS the own-key read: the key is PRESENT.').toBe(true)
    expect(Object.values(undefinedValued()['refused'] as Record<string, unknown>).every((v) => v !== undefined), 'G4-C3 falsifier (b) — and it FAILS the no-undefined read too, so neither half is vacuous.').toBe(false)
  })
})

describe('§0A note 8, defect 4 — the throw-class claim AT ITS NARROWED READING (own-key violations only)', () => {
  it('G4-D1 — the class is STABLE for OWN-KEY violations: every drive throws the tool\'s OWN declared validation error, never a bare engine error', async () => {
    const drives: Array<{ label: string; args: unknown }> = [
      { label: 'a single unknown key', args: { id: 'x' } },
      { label: 'a legal member with an unknown key', args: { target: 'a', extra: 1 } },
      { label: 'an unknown key with a non-string value', args: { nope: Symbol('s') } },
      { label: 'an unknown key supplied last', args: { target: 'a', newTab: true, zz: null } },
    ]
    for (const drive of drives) {
      const rec = recorder([recordAnswer([], '', [])])
      const message = await thrown(() => callTool(newServer(rec.backend), TOOL_NAME, drive.args))
      expect(message, `G4-D1 [${drive.label}] — an OWN-ENUMERABLE KEY outside `+ '`{target, newTab}`' + ` is REFUSED (\`§0A\` note 3(d)).`).not.toBe(null)
      expect(validationError(String(message)), `G4-D1 [${drive.label}] — the class is STABLE for OWN-KEY violations: the tool's own validation error, not the engine's. Measured: ${String(message)}`).toBe(true)
      expect(rec.calls, `G4-D1 [${drive.label}] — and no renderer call is made on a rejected drive.`).toEqual([])
    }
  })

  it('G4-D2 — the ENGINE\'S OWN error MAY CROSS OTHERWISE, and the WITHDRAWN wider claim is NOT re-asserted', () => {
    // THE NARROWED READING, STATED AS A READING: the wider *"the class is stable
    // across the WHOLE hostile pool"* claim is WITHDRAWN — a revoked or
    // trap-throwing arguments proxy may let the ENGINE'S OWN error cross. This row
    // therefore asserts NO universal over the hostile pool; it asserts only that the
    // engine's error is DISTINGUISHABLE from the tool's two declared throws, so a
    // later pass can tell the two apart rather than re-asserting the wider claim.
    expect(engineError('Cannot read properties of a revoked proxy'), 'G4-D2 — the engine\'s own error class is distinguishable from the tool\'s validation error.').toBe(true)
    expect(engineError('provident.focus: unknown argument \'id\' — the declared shape is { target?, newTab? }'), 'G4-D2 — and the tool\'s own validation error is NOT read as an engine error.').toBe(false)
    expect(engineError('renderer not ready (timeout 5000ms)'), 'G4-D2 — nor is the readiness rejection (`§2.3` item 6: the tool\'s TWO declared throws).').toBe(false)
    // AND THE HOSTILE POOL IS DELIBERATELY NOT DRIVEN THROUGH THE ROUTE: a
    // JSON-RPC call cannot carry a `Proxy` or a `Symbol` (`§5.5.2` item 4b's
    // instrument-reading class), so asserting a class over it would be
    // over-reading this unit's instruments.
    const proxy = new Proxy({ id: 'x' }, { ownKeys: (): never => { throw new Error('ownKeys trap') } })
    expect(guardedKeysOf(proxy), 'G4-D2 — this unit\'s own key read is GUARDED, and the failure is the CONSUMER\'S own — never one invented by the tool (`§5.5.2` item 4b).').toBe(null)
    // THE FALSIFIER: a row that re-asserted the withdrawn claim — "every hostile
    // arguments shape throws the tool's OWN validation error" — FAILS, because the
    // engineered proxy refuses at the ENGINE'S layer.
    expect(engineError('ownKeys trap'), 'G4-D2 falsifier — a hostile arguments shape whose failure is the ENGINE\'S own is NOT the tool\'s validation class, so the withdrawn universal FAILS if it is re-asserted.').toBe(true)
  })
})

// ===========================================================================
// 13. THE HEADSTONE ROWS — THE FOCUS-CARRIER WIRING IS DELETED WHOLE (D-142) — RED-FIRST
// ===========================================================================
// WHY THESE ROWS READ THE WIRING'S BYTES, STATED PLAINLY: THE ROUTE SEAM IS NOT WHERE THE
// DEFECT LIVES. The main-side handler forwards the caller's value and returns the record's
// answer verbatim (measured live in `G4-B1`…`B4`, `G4-C1`…`C3`), so the id-minting, the verb
// choice and the refusal derivation the gate-4 pass measured were in THE RENDERER WIRING'S
// carrier call site — `focusRoute` in `src/renderer/renderer.ts` — which the node suite cannot
// reach as a live drive (no Electron boot; the suite offers no `[U]`/`[D]` leg).
//
// **AND THAT SUBJECT IS NOW DELETED WHOLE** (`docs/L2/mcp-surface/interface.md` §7, D-142; L1
// §6 `E-1`): the renderer composes the record from its own committed reading and hands it to
// the existing `data.write` route at `['tabs']` / `file`
// (`docs/L2/store-tabs-record/interface.md` §5, renderer-wiring §2/§3). So the four rows below
// are HEADSTONES: each asserts that the deleted thing is GONE from the file, and each locates
// its REPLACEMENT — or, where the replacement is not the same reading, asserts the deletion.
// **EVERY ONE OF THEM REDS UNTIL L4'S `E-1` LANDS**, and that is by design: a headstone that
// could pass before the deletion would be measuring a file that still carries the carrier.
// Each row keeps a CONTROL proving its own scan can hit, so no absence here is a vacuous scan.
describe('D-142 / §0A note 8, defect 2 — the focus-carrier wiring is DELETED: no carrier route, no transition call, no verb choice, no derived refusal', () => {
  it('G4-E1 — THE CARRIER ROUTE IS GONE and the RECORD\'S WRITE ROUTE is what stands in its place', () => {
    // THE CARRIER ROUTE (`§2.1` item 6, the layer map's site 6) was `function focusRoute(` in
    // `src/renderer/renderer.ts`. D-142 deletes it whole, so the region reader must answer
    // NOTHING — and the replacement the contract names is the renderer's whole-record write at
    // `['tabs']` / `file` (`docs/L2/store-tabs-record/interface.md` §5).
    expect(
      wiringFocusRegion(),
      'G4-E1 — THE DELETION IS D-142\'s: the renderer\'s focus-carrier route is deleted whole, so `wiringFocusRegion()` must answer `null` (`function focusRoute(` no longer exists in src/renderer/renderer.ts). This row REDS until L4\'s `E-1` lands.',
    ).toBe(null)
    const source = wiringSource()
    const replacement = wiringTabsWriteSites(source)
    expect(
      replacement,
      'G4-E1 — and the REPLACEMENT site is LOCATED: the renderer\'s whole-record write route at `[\'tabs\']` / `\'file\'` (the `data.write` route the record is handed to) must exist where the carrier stood. This row REDS until L4\'s `E-1` lands.',
    ).not.toEqual([])
    // THE CONTROLS: the replacement reader CAN hit a present site, and does NOT hit an unrelated
    // line — so the non-emptiness above is a reading of this file and not a match-everything scan.
    expect(
      wiringTabsWriteSites("  const written = await dataRoute('write', { path: ['tabs'], tier: 'file', value })"),
      'G4-E1 control (a) — the replacement-site reader CAN hit the record\'s write route (`dataRoute(\'write\'` + `[\'tabs\']` + `\'file\'`), so the absence above would be a reading.',
    ).not.toEqual([])
    expect(
      wiringTabsWriteSites("  const written = await (window.provident as any).data.write({ path: ['tabs'], tier: 'file', value })"),
      'G4-E1 control (a) — and it is TOLERANT of the spellings L4 may land: a `data.write(` call carrying `[\'tabs\']` and `\'file\'` is a site too.',
    ).not.toEqual([])
    expect(
      wiringTabsWriteSites('  const unrelated = 1'),
      'G4-E1 control (b) — the reader does NOT hit a line that is not the record\'s write route.',
    ).toEqual([])
    // AND PROSE IS NOT A SITE (the reader's own narrowing, driven rather than described): two
    // adjacent COMMENT lines carrying the address and the tier state no call, so they locate
    // nothing — otherwise "the replacement site is located" could be satisfied by a docblock.
    expect(
      wiringTabsWriteSites("  // the record root ['tabs']\n  // is written at the tier 'file' by the act\n"),
      'G4-E1 control (c) — two adjacent PROSE lines carrying the address and the tier are NOT a site: the reader excludes comments from both candidacy and its window.',
    ).toEqual([])
    expect(
      wiringTabsWriteSites("  // what the act does\n  const written = await dataRoute('write', { path: ['tabs'], tier: 'file', value })"),
      'G4-E1 control (c) — and a comment beside a REAL call does not stop the call being found.',
    ).not.toEqual([])
  })

  it('G4-E2 — THE TRANSITION CALL IS GONE: `src/renderer/renderer.ts` carries no `focusTransition` at all', () => {
    // THE SECOND HALF OF THE SAME DELETION (D-142): the retained focus model's transition was the
    // renderer's activation authority. It has no counterpart now — the record's own
    // `exactly-one-active` repair judges the value (`docs/L2/store-tabs-record/interface.md` §4) —
    // so the file must carry no call to it, anywhere.
    // **THE SCAN IS OVER COMMENT-ELIDED CODE** (`stripComments`): the claim is that no CALL remains,
    // and a prose line that merely names the deleted function is not a call — a reading that reddened
    // on a comment would keep the row red against a conformant deletion.
    const sites = scanLines(stripComments(read(RENDERER_REL)), /focusTransition/)
    expect(
      sites,
      `G4-E2 — THE DELETION IS D-142's: src/renderer/renderer.ts no longer carries the focus model's transition call. This row REDS until L4's \`E-1\` lands. Measured: ${JSON.stringify(sites)}`,
    ).toEqual([])
    expect(
      scanLines('const result = focusTransition(state, verb, arg)', /focusTransition/),
      'G4-E2 control — the scan CAN hit the token where it exists, so the emptiness above is a reading and not a vacuous scan.',
    ).not.toEqual([])
    expect(
      scanLines('const result = view.focusRoute(payload)', /focusTransition/),
      'G4-E2 control — and it does NOT hit an unrelated call: the pattern is the transition\'s own name, not the word "focus".',
    ).toEqual([])
  })

  it('G4-E3 — NO VERB CHOICE: the wiring decides between `open` and `activate` NOWHERE', () => {
    // A THIRD READING, OVER THE WHOLE FILE: the open/activate decision was the deleted carrier's
    // (`§2.1` item 7, `§0A` note 8, defect 2), a SECOND ACTIVATION AUTHORITY the record now owns.
    const sites = wiringVerbChoiceSites(stripComments(wiringSource()))
    expect(
      sites,
      `G4-E3 — THE DELETION IS D-142's: no verb choice remains in src/renderer/renderer.ts. This row REDS until L4's \`E-1\` lands. Measured: ${JSON.stringify(sites)}`,
    ).toEqual([])
    expect(
      wiringVerbChoiceSites("  const verb = attempt.newTab === true ? 'open' : 'activate'"),
      'G4-E3 control — the verb-choice pattern CAN hit, so the emptiness above is a reading.',
    ).not.toEqual([])
    expect(
      wiringVerbChoiceSites('  const landing = reading.landing'),
      'G4-E3 control — and reading the record\'s own answer is NOT a verb choice: the pattern is not over-broad.',
    ).toEqual([])
  })

  it('G4-E4 — NO MODEL-REFUSAL DERIVATION: the wiring extracts no refusal out of a model record', () => {
    // A FOURTH READING, OVER THE WHOLE FILE: the tool may not derive a refusal (`§0A` note 4 — the
    // `reason` is the STORE's own string, carried verbatim). The store's refusals travel as VALUES
    // (`docs/L2/mcp-surface/interface.md` §3), so nothing in the renderer may mine a code out of a
    // refusal list to ship as one.
    const sites = wiringRefusalDerivationSites(stripComments(wiringSource()))
    expect(
      sites,
      `G4-E4 — THE DELETION IS D-142's: no model-refusal derivation remains in src/renderer/renderer.ts. This row REDS until L4's \`E-1\` lands. Measured: ${JSON.stringify(sites)}`,
    ).toEqual([])
    expect(
      wiringRefusalDerivationSites('  refused: { reason: (result.refusals[0] as { code?: unknown })?.code }'),
      'G4-E4 control — the refusal-derivation pattern CAN hit, so the emptiness above is a reading.',
    ).not.toEqual([])
    expect(
      wiringRefusalDerivationSites("  const refused = answer['refused'] ?? null"),
      'G4-E4 control — and passing the store\'s own refusal through is NOT a derivation: the pattern is not over-broad.',
    ).toEqual([])
  })
})
