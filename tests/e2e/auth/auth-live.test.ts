// tests/e2e/auth/auth-live.test.ts — **THE RENDERED AUTH ROW** (`D-574`/A2b): one boot of the built bundle, a real
// Electron renderer, the isolated sign-in host and the session's census. The drive is the panes leg's channel: a
// driver-authored provident HANDLER BODY loaded through `provident.load` and driven by `provident.dispatch`. The bodies
// click the REAL rendered form controls; their own DomAdapter turns the click into the panel graph's handler and the
// bridge act. The session's census is read through the live `module.list` tool (main-side, session-filtered); the
// isolated host is read through the rendered driver node. No new MCP tool, no CDP, no renderer-eval call.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { ROW_MS, boot, call, makeProfile, sleep, type Boot } from '../harness/live-boot.js'

const MODULE = 'auth-fixture'
const moduleSource = (): string => JSON.stringify({
  name: MODULE,
  version: '1.0.0',
  entry: 'function (ctx) { void ctx }',
  capabilities: {
    panes: [
      { paneId: 'pane-public', head: 'auth-public-head', body: 'auth-public-body' },
      { paneId: 'pane-admin', head: 'auth-admin-head', body: 'auth-admin-body' },
    ],
    auth: { gates: { panes: { 'pane-admin': ['admin'] } } },
  },
})

/** **THE SYNCHRONOUS HOST READ** (the panes leg's channel): the form's visibility and its button word are DOM, read in
 *  the dispatch turn and written into the driver's authored output; the census is `module.list`'s and is read by the
 *  test, not from the handler. */
const READ_BODY = `function (ctx) {
  var out = null;
  var all = ctx.tree.allNodes();
  for (var i = 0; i < all.length; i += 1) {
    var n = all[i];
    if (n && n.props && n.props.id === 'auth-out') out = n;
  }
  if (!out) return;
  var host = document.getElementById('auth-host');
  var submit = document.getElementById('auth-submit');
  var card = document.getElementById('auth-card');
  var lines = [
    'open=' + encodeURIComponent(host ? String(host.getAttribute('data-open')) : 'null'),
    'submit=' + encodeURIComponent(submit ? String(submit.textContent || '') : ''),
    'card=' + encodeURIComponent(card ? String(card.textContent || '').slice(0, 80) : ''),
  ];
  ctx.clientAPI.apply(out.id, [{ targetProp: 'content', mode: 'replace', value: 'AUTH_OBS!' + lines.join(';') + '!END_OBS' }]);
}`
/** The act bodies return immediately; the bridge call and the panel's own turn land on later turns, which the test polls. */
const SETUP_BODY = `function (ctx) {
  var s = window.provident && window.provident.auth;
  if (s) s.setupLocal('admin', 'correct horse battery');
  void ctx;
}`
const LOGOUT_BODY = `function (ctx) {
  var s = window.provident && window.provident.auth;
  if (s) s.logout();
  void ctx;
}`
const LOGIN_BODY = `function (ctx) {
  var user = document.getElementById('auth-username');
  var pass = document.getElementById('auth-password');
  var submit = document.getElementById('auth-submit');
  if (!user || !pass || !submit) return;
  user.value = 'admin';
  pass.value = 'correct horse battery';
  user.dispatchEvent(new Event('input', { bubbles: true }));
  pass.dispatchEvent(new Event('input', { bubbles: true }));
  // The panel's two input handlers write the hidden state nodes on their own turns; give them a settle before the
  // submit click reads those nodes (the human path's pause between typing and pressing Sign in).
  setTimeout(function () { submit.click(); }, 250);
  void ctx;
}`

const driverEnvelope = (): Record<string, unknown> => ({
  template: {
    root: {
      type: 'div',
      props: { id: 'auth-driver' },
      children: [
        { type: 'button', css: { id: 'auth-read' }, props: { id: 'auth-read' }, content: 'read', handlers: [{ name: 'auth-read', event: 'click', body: READ_BODY }] },
        { type: 'button', css: { id: 'auth-setup' }, props: { id: 'auth-setup' }, content: 'setup', handlers: [{ name: 'auth-setup', event: 'click', body: SETUP_BODY }] },
        { type: 'button', css: { id: 'auth-logout' }, props: { id: 'auth-logout' }, content: 'logout', handlers: [{ name: 'auth-logout', event: 'click', body: LOGOUT_BODY }] },
        { type: 'button', css: { id: 'auth-login' }, props: { id: 'auth-login' }, content: 'login', handlers: [{ name: 'auth-login', event: 'click', body: LOGIN_BODY }] },
        { type: 'div', props: { id: 'auth-out' }, content: '(no observation yet)' },
      ],
    },
  },
  content: [],
  clientConfig: { runInstantiation: true, runRendering: true },
})

interface HostReading {
  readonly open: string
  readonly submit: string
  readonly card: string
}

const parseHost = (html: string): HostReading | null => {
  const match = /AUTH_OBS!([\s\S]*?)!END_OBS/.exec(html)
  if (match === null) return null
  const fields = new Map<string, string>()
  for (const part of match[1].split(';')) {
    const eq = part.indexOf('=')
    if (eq >= 0) fields.set(part.slice(0, eq), decodeURIComponent(part.slice(eq + 1)))
  }
  return { open: fields.get('open') ?? '', submit: fields.get('submit') ?? '', card: fields.get('card') ?? '' }
}

interface ListedRow { readonly name?: unknown; readonly capabilities?: { readonly panes?: readonly { readonly paneId?: unknown }[] } }
const paneIds = async (client: Client): Promise<readonly string[]> => {
  const listed = await call(client, 'module.list', {})
  const payload = listed.value
  const rows: ListedRow[] = Array.isArray(payload)
    ? (payload as ListedRow[])
    : Array.isArray((payload as { modules?: unknown } | null)?.modules)
      ? ((payload as { modules: ListedRow[] }).modules)
      : []
  const fixture = rows.find((row) => row.name === MODULE)
  return (fixture?.capabilities?.panes ?? []).map((pane) => String(pane.paneId ?? ''))
}

let booted: Boot | null = null
const client = (): Client => {
  if (booted === null) throw new Error('the auth boot is not standing')
  return booted.client
}
const dispatch = async (node: string): Promise<void> => {
  await call(client(), 'provident.dispatch', { target: { kind: 'cssId', cssId: node }, event: 'click' })
}
const readHost = async (): Promise<HostReading> => {
  await dispatch('auth-read')
  const html = await call(client(), 'provident.get_rendered_html', {})
  const text = String((html.value as { renderedHtml?: unknown } | null)?.renderedHtml ?? '')
  const read = parseHost(text)
  if (read === null) throw new Error(`the auth host reading did not render: ${text.slice(0, 400)}`)
  return read
}
const waitFor = async (until: (read: HostReading, panes: readonly string[]) => boolean, what: string): Promise<{ readonly read: HostReading; readonly panes: readonly string[] }> => {
  let read: HostReading = { open: '', submit: '', card: '' }
  let panes: readonly string[] = []
  for (let poll = 0; poll < 50; poll += 1) {
    read = await readHost()
    panes = await paneIds(client())
    if (until(read, panes)) return { read, panes }
    await sleep(150)
  }
  throw new Error(`the auth state did not reach '${what}' within the bound: host=${JSON.stringify(read)} panes=${JSON.stringify(panes)}`)
}

beforeAll(async () => {
  booted = await boot(makeProfile('provident-auth'))
  const installed = await call(client(), 'module.install', { name: MODULE, version: '1.0.0', source: moduleSource() })
  expect(installed.ok, `the auth fixture installs: ${installed.text.slice(0, 400)}`).toBe(true)
  const verdicts = installed.value as readonly { readonly status?: unknown; readonly reason?: unknown }[] | null
  expect(verdicts?.[0]?.status, `the auth fixture is admitted and active: ${installed.text.slice(0, 400)}`).toBe('installed')
  const loaded = await call(client(), 'provident.load', { kind: 'envelope', envelope: driverEnvelope() })
  expect(loaded.ok, `the driver envelope loads: ${loaded.text.slice(0, 400)}`).toBe(true)
  await sleep(300)
}, ROW_MS)

afterAll(async () => {
  if (booted !== null) {
    await booted.stop()
    booted = null
  }
})

describe('auth — the rendered isolated sign-in surface and the session census', () => {
  it('AL-1 — the open owner sees both panes and no sign-in host; setup enforces, logout becomes a guest with only the public pane and the rendered form, and the form logs back in', async () => {
    const open = await waitFor((read, panes) => read.open === 'false' && panes.join(',') === 'pane-public,pane-admin', 'open owner')
    expect([open.read.open, open.read.submit, open.panes.join(',')]).toEqual(['false', '', 'pane-public,pane-admin'])

    await dispatch('auth-setup')
    const setup = await waitFor((read, panes) => read.open === 'false' && panes.join(',') === 'pane-public,pane-admin', 'setup admin')
    expect(setup.panes.join(',')).toBe('pane-public,pane-admin')

    await dispatch('auth-logout')
    const guest = await waitFor((read, panes) => read.open === 'true' && read.submit === 'Sign in' && panes.join(',') === 'pane-public', 'guest')
    expect([guest.read.open, guest.read.submit, guest.panes.join(',')], 'the guest loses the admin pane and the isolated host opens').toEqual(['true', 'Sign in', 'pane-public'])
    expect(guest.read.card, 'the rendered card names the sign-in').toContain('Sign in')

    await dispatch('auth-login')
    const login = await waitFor((read, panes) => read.open === 'false' && panes.join(',') === 'pane-public,pane-admin', 'form login')
    expect(login.panes.join(','), 'the rendered form drives the bridge and the admin pane returns').toBe('pane-public,pane-admin')

    await dispatch('auth-logout')
    const out = await waitFor((read, panes) => read.open === 'true' && panes.join(',') === 'pane-public', 'second guest')
    expect([out.read.open, out.panes.join(',')], 'and a second logout is the guest state again').toEqual(['true', 'pane-public'])
  }, ROW_MS)
})
