#!/usr/bin/env node
// tests/zone-resize-live.mjs — **THE ZONE-RESIZE LEG** (`D-609`): the four zone strips driven by a REAL, TRUSTED pointer on
// the app's own rendered page, and the boxes read DURING the gesture, not only after the release.
//
// WHY A LEG AND NOT A VITEST ROW. The defect (`D-609`) is a POSITIONING bug that exists only where the layout exists: the
// delivery gives the stage (the x-axis remainder) and the arrangement (the y-axis remainder) an exact, non-shrinkable
// `flex: 0 0 <measured>` basis, so a zone preview that changes only the zone's size is absorbed by the other shrinkable
// zone — and a right/bottom strip stands on the changed box's MAIN-START edge, which no size write can move. The node
// suite's shim is layout-less (`tileViewport()` answers `measured:false`), so the stage never gets the exact basis there and
// the defect cannot appear; `PS-7` (the unit row) pins the preview's TWO WRITES, and this leg pins the RESULTING BOXES.
//
// WHAT IT DOES. Boots the built bundle on a scratch profile with `--remote-debugging-port=0`, attaches a raw CDP session to
// the page (the `secure-exclusion-live` pattern), and for each of the four strips:
//   1. reads the strip, the stage, the arrangement and the opposite zone's boxes;
//   2. presses the strip's centre and moves 10 × 4 px toward the stage (right/bottom move back by −40; left/top forward by
//      +40), reading every box after each move;
//   3. releases and waits for the delivery;
//   4. asserts, MID-GESTURE, that the strip follows the pointer, the remainder shrank by the delta, and the opposite zone did
//      NOT lose a pixel; then asserts the post-release boxes are the MID-GESTURE ones — no snap.
//
// A `DISPLAY` IS A PREREQUISITE (run under `xvfb-run -a`). Exit code 0 = all four rows held; 1 = a row failed, with its numbers.

import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { Client } from '@modelcontextprotocol/sdk/client/index.js'

import { ChildProcessTransport, electronBin, repoRoot } from '../scripts/electron-spawn.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const MAIN = join(repoRoot, 'dist', 'main', 'main.mjs')
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// ── the CDP channel (the secure-exclusion leg's shape, cut to what a drag needs) ──────────────────────────────────────────
class Cdp {
  static async attach(port) {
    const listing = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
    const page = listing.find((target) => target.type === 'page')
    if (page === undefined) throw new Error('no CDP page target in the app renderer')
    const cdp = new Cdp(page.webSocketDebuggerUrl)
    await cdp.open()
    return cdp
  }
  constructor(url) {
    this.url = url
    this.id = 0
    this.pending = new Map()
  }
  open() {
    this.ws = new WebSocket(this.url)
    this.ws.addEventListener('message', (event) => {
      let message
      try { message = JSON.parse(event.data) } catch { return }
      const entry = message.id === undefined ? undefined : this.pending.get(message.id)
      if (entry === undefined) return
      clearTimeout(entry.timer)
      this.pending.delete(message.id)
      entry.resolve(message)
    })
    return new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve)
      this.ws.addEventListener('error', reject)
    })
  }
  send(method, params = {}) {
    const id = ++this.id
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { this.pending.delete(id); reject(new Error(`NO REPLY to ${method}`)) }, 15_000)
      this.pending.set(id, { resolve, reject, timer })
      this.ws.send(JSON.stringify({ id, method, params }))
    })
  }
  async evaluate(expression) {
    const reply = await this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
    if (reply.result?.exceptionDetails) throw new Error(String(reply.result.exceptionDetails.exception?.description ?? reply.result.exceptionDetails.text))
    return reply.result?.result?.value
  }
  close() { try { this.ws.close() } catch { /* already gone */ } }
}

const boxOf = (id) => `(function(){var e=document.getElementById(${JSON.stringify(id)});if(!e)return null;var r=e.getBoundingClientRect();return {x:r.left,y:r.top,w:r.width,h:r.height,right:r.right,bottom:r.bottom}})()`

// ── the four cases: the strip, its subject, the edge the strip stands on, the direction toward the stage, the remainder ────
const CASES = [
  // THE ORDER PUTS CONTENT IN EACH ZONE FIRST (`movePane` below): the right, bottom and left zones are EMPTY at a fresh
  // boot and an empty zone presents COLLAPSED, so their strips would resize a record no box shows. The report's own
  // configuration has panes in them.
  { row: 'ZR-2', handle: 'zone-right-vertical', zone: 'right', axis: 'x', dir: -1, edge: 'x', remainder: 'stage', opposite: 'left', member: 'w', panes: { 'pane-a': 'left', 'pane-inspector': 'right' } },
  { row: 'ZR-4', handle: 'zone-bottom-horizontal', zone: 'bottom', axis: 'y', dir: -1, edge: 'y', remainder: 'arrangement', opposite: 'top', member: 'h', panes: { 'pane-a': 'left', 'pane-inspector': 'bottom' } },
  { row: 'ZR-1', handle: 'zone-left-vertical', zone: 'left', axis: 'x', dir: 1, edge: 'right', remainder: 'stage', opposite: 'right', member: 'w', panes: { 'pane-a': 'left', 'pane-inspector': 'right' } },
  { row: 'ZR-3', handle: 'zone-top-horizontal', zone: 'top', axis: 'y', dir: 1, edge: 'bottom', remainder: 'arrangement', opposite: 'bottom', member: 'h', panes: { 'pane-a': 'bottom', 'pane-inspector': 'top' } },
]
const DELTA = 40
const TOL = 2.5

const failures = []
const check = (row, ok, message) => {
  if (ok) return
  failures.push(`${row}: ${message}`)
  console.error(`  ✗ ${row}: ${message}`)
}
const near = (value, expected, tolerance = TOL) => typeof value === 'number' && Math.abs(value - expected) <= tolerance

// ── one boot ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
const profile = mkdtempSync(join(tmpdir(), 'zone-resize-'))
let child = null
let cdp = null
const cleanup = () => {
  try { cdp?.close() } catch { /* already gone */ }
  if (child !== null) { try { child.kill('SIGKILL') } catch { /* already gone */ } }
  try { rmSync(profile, { recursive: true, force: true }) } catch { /* best effort */ }
}
process.on('exit', cleanup)

console.log('\nZONE-RESIZE LEG (D-609) — the four strips, a trusted pointer, the boxes during the gesture')
console.log('='.repeat(94))
if (typeof process.env.DISPLAY !== 'string' || process.env.DISPLAY === '') {
  console.error('PREREQUISITE — no DISPLAY. This leg boots a real BrowserWindow; run it under `xvfb-run -a node tests/zone-resize-live.mjs`.')
  process.exit(1)
}

// THE SEED: a scratch profile with a null token is the app's open mode, which paints the same page every boot uses; the drag
// itself is the operator's own gesture and needs no group.
writeFileSync(join(profile, 'provident-security.json'), JSON.stringify({ token: null, enabled: ['read', 'dispatch', 'graph', 'code', 'module', 'data'] }, null, 2))
child = spawn(electronBin, [MAIN, '--mcp-transport=stdio', '--no-sandbox', '--disable-gpu', '--disable-software-rasterizer',
  '--in-process-gpu', '--ozone-platform=x11', '--disable-dev-shm-usage', '--remote-debugging-port=0',
  `--user-data-dir=${profile}`, `--provident-user-data=${profile}`], {
  cwd: repoRoot, stdio: ['pipe', 'pipe', 'pipe'], env: { ...process.env, ELECTRON_DISABLE_SANDBOX: '1' },
})
let stderr = ''
child.stderr.on('data', (chunk) => { stderr += String(chunk) })
child.on('error', (error) => { console.error(`spawn error: ${String(error)}`) })

let port = null
for (let poll = 0; poll < 200 && port === null; poll += 1) {
  const found = /DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//.exec(stderr)
  if (found !== null) port = Number(found[1])
  else await sleep(100)
}
if (port === null) {
  console.error(`PREREQUISITE — the app never printed a DevTools endpoint. stderr tail:\n${stderr.split('\n').slice(-12).join('\n')}`)
  process.exit(1)
}
cdp = await Cdp.attach(port)
for (let poll = 0; poll < 200; poll += 1) {
  const ready = await cdp.evaluate(`!!document.getElementById('zone-right-vertical') && !!document.getElementById('stage') && !!document.getElementById('arrangement')`)
  if (ready === true) break
  await sleep(100)
}
// ── the MCP client over the SAME child's stdio: one act per case puts a pane in the zone so its box exists ────────────────
const transport = new ChildProcessTransport(child)
const client = new Client({ name: 'zone-resize-leg', version: '0.1.0' })
await client.connect(transport)
const writePaneZone = async (pane, zone) => {
  // THE REALM ARM ARRIVES A LITTLE AFTER THE PAINT: `no-store-host` is the renderer store not yet armed, so the write is
  // retried inside a stated bound and any OTHER refusal is thrown at once (a refused value is never retried into a pass).
  let last = ''
  for (let attempt = 0; attempt < 75; attempt += 1) {
    const answer = await client.callTool({ name: 'provident.data.write', arguments: { path: ['panes', pane, 'zone'], tier: 'file', value: zone } })
    const text = answer.content?.[0]?.text ?? ''
    let parsed = null
    try { parsed = JSON.parse(text) } catch { /* a throw reads below */ }
    if (answer.isError !== true && parsed !== null && parsed.status === 'committed') return
    last = text
    if (parsed !== null && parsed.reason !== 'no-store-host') break
    await sleep(200)
  }
  throw new Error(`provident.data.write(['panes','${pane}','zone'] = ${zone}) refused: ${last.slice(0, 300)}`)
}
const booted = await cdp.evaluate(`!!document.getElementById('zone-right-vertical') && !!document.getElementById('zone-bottom-horizontal')`)
if (booted !== true) {
  console.error('PREREQUISITE — the four zone strips and the stage/arrangement are not in the painted page.')
  process.exit(1)
}

// ── the four drags ───────────────────────────────────────────────────────────────────────────────────────────────────────
for (const held of CASES) {
  // THE ZONE MUST HAVE A BOX: move the demo's inspector pane into it, then wait for the delivery's paint.
  for (const [pane, zone] of Object.entries(held.panes)) await writePaneZone(pane, zone)
  for (let poll = 0; poll < 60; poll += 1) {
    const box = await cdp.evaluate(boxOf(held.zone))
    if (box !== null && (held.axis === 'x' ? box.w > 40 : box.h > 40)) break
    await sleep(100)
  }
  await sleep(150)
  const readAll = async () => ({
    handle: await cdp.evaluate(boxOf(held.handle)),
    stage: await cdp.evaluate(boxOf('stage')),
    arrangement: await cdp.evaluate(boxOf('arrangement')),
    opposite: await cdp.evaluate(boxOf(held.opposite)),
    zone: await cdp.evaluate(boxOf(held.zone)),
  })
  const before = await readAll()
  const pressX = before.handle.x + before.handle.w / 2
  const pressY = before.handle.y + before.handle.h / 2
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: pressX, y: pressY })
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: pressX, y: pressY, button: 'left', clickCount: 1, buttons: 1 })
  let mid = before
  let lastX = pressX
  let lastY = pressY
  for (let step = 1; step <= DELTA / 4; step += 1) {
    lastX = held.axis === 'x' ? pressX + held.dir * step * 4 : pressX
    lastY = held.axis === 'y' ? pressY + held.dir * step * 4 : pressY
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: lastX, y: lastY, button: 'left', buttons: 1 })
    await sleep(16)
    mid = await readAll()
  }
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: lastX, y: lastY, button: 'left', clickCount: 1, buttons: 0 })
  await sleep(300)
  const after = await readAll()

  if (process.env.ZR_DEBUG === '1' && held.row === 'ZR-3') {
    const styles = await cdp.evaluate(`(function(){
      function st(id){var e=document.getElementById(id); if(!e) return null; var c=getComputedStyle(e); var r=e.getBoundingClientRect();
        return {id:id, flex:c.flex, minH:c.minHeight, height:c.height, top:r.top, bottom:r.bottom, width:r.width, position:c.position, overflow:c.overflow}}
      return {root:st('app-surface'), top:st('top'), strip:st('zone-top-horizontal'), arrangement:st('arrangement'), stage:st('stage'), bottom:st('bottom'), bottomStrip:st('zone-bottom-horizontal')}
    })()`)
    console.error('ZR-3 DEBUG', JSON.stringify({ before: { handle: before.handle, arr: before.arrangement, stage: before.stage }, mid: { handle: mid.handle, arr: mid.arrangement, stage: mid.stage }, after: { handle: after.handle, arr: after.arrangement, stage: after.stage }, styles }, null, 1))
  }
  // THE STRIP FOLLOWS THE POINTER: its stage-facing edge is where the pointer stands (the press centre ± the drag).
  const expectedEdge = held.edge === 'right' ? before.handle.right + DELTA : held.edge === 'bottom' ? before.handle.bottom + DELTA : held.edge === 'x' ? before.handle.x - DELTA : before.handle.y - DELTA
  const midEdge = held.edge === 'right' ? mid.handle.right : held.edge === 'bottom' ? mid.handle.bottom : held.edge === 'x' ? mid.handle.x : mid.handle.y
  check(held.row, near(midEdge, expectedEdge), `the ${held.handle} edge mid-drag read ${String(midEdge)}, expected ${String(expectedEdge)} (the pointer's own position) — the strip ${near(midEdge, expectedEdge) ? 'follows' : 'is PINNED or lagging'}`)

  // THE REMAINDER GIVES BY THE DELTA.
  const memberKey = held.member
  const beforeRemainder = before[held.remainder][memberKey]
  const midRemainder = mid[held.remainder][memberKey]
  // THE ARMING DISTANCE IS 4 px (the affordance's own threshold), so the chosen delta is at most `DELTA` and at least
  // `DELTA - 4`; the assertion is the SIDE and the ORDER, not a pixel-exact 40.
  check(
    held.row,
    midRemainder <= beforeRemainder - DELTA * 0.8 && midRemainder >= beforeRemainder - DELTA - 2.5,
    `the ${held.remainder}'s ${memberKey === 'w' ? 'width' : 'height'} mid-drag read ${String(midRemainder)} against ${String(beforeRemainder)}: it must GIVE the zone's growth (${String(beforeRemainder - DELTA)}…${String(beforeRemainder - DELTA * 0.8)}), not the opposite zone`,
  )

  // THE OPPOSITE ZONE DOES NOT LOSE A PIXEL.
  const beforeOpposite = before.opposite[memberKey]
  const midOpposite = mid.opposite[memberKey]
  check(held.row, near(midOpposite, beforeOpposite), `the opposite ${held.opposite} mid-drag read ${String(midOpposite)}, expected ${String(beforeOpposite)} — the wrong side shrank`)

  // NO SNAP: the release leaves the geometry the last sample already had.
  const afterEdge = held.edge === 'right' ? after.handle.right : held.edge === 'bottom' ? after.handle.bottom : held.edge === 'x' ? after.handle.x : after.handle.y
  check(held.row, near(afterEdge, midEdge), `after release the ${held.handle} edge read ${String(afterEdge)} against the mid-drag ${String(midEdge)} — the box SNAPPED`)
  check(held.row, near(after[held.remainder][memberKey], midRemainder), `after release the ${held.remainder} read ${String(after[held.remainder][memberKey])} against the mid-drag ${String(midRemainder)} — the box SNAPPED`)

  console.log(`  ${failures.some((line) => line.startsWith(held.row)) ? '✗' : '✓'} ${held.row} ${held.handle}: handle ${held.edge} ${String(beforeEdgeOf(before, held))} → ${String(midEdge)} (pointer ${String(expectedEdge)}); ${held.remainder} ${String(beforeRemainder)} → ${String(midRemainder)}; opposite ${String(beforeOpposite)} → ${String(midOpposite)}; after ${String(afterEdge)}`)
}

function beforeEdgeOf (reading, held) {
  return held.edge === 'right' ? reading.handle.right : held.edge === 'bottom' ? reading.handle.bottom : held.edge === 'x' ? reading.handle.x : reading.handle.y
}

console.log('='.repeat(94))
if (failures.length > 0) {
  console.error(`ZONE-RESIZE LEG: ${String(failures.length)} failure(s).`)
  process.exit(1)
}
console.log('ZONE-RESIZE LEG: all four rows held — the strip follows, the remainder gives, the opposite zone stands, no snap.')
process.exit(0)
