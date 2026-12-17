// src/renderer/auth-panels.ts — **THE ISOLATED SIGN-IN SURFACE** (`D-574`/A2b). The app graph is agent-reachable, so a
// credential form must not live there: this panel authors its nodes in a SEPARATE `provident-ssr` scope (the
// `secure-panels` precedent), mounted in the shell's own `#auth-host`. The form's handlers call `window.provident.auth`;
// the password never enters the app graph, the MCP surface or a rendered read.
import {
  translateLegacy,
  Supervisor,
  EventBridge,
  DomAdapter,
  renderProducingProcess,
  createLinkHub,
  type RenderOptions,
  type LegacyInitialData,
} from 'provident-ssr'
import { createIsolatedScope, type GraphScope } from 'provident-ssr/core/registry.js'
import type { AuthStatus } from '../shared/auth.js'
import { authPanelState, type AuthPanelState } from '../shared/auth-panel.js'

interface AuthBridge {
  status(): Promise<AuthStatus>
  loginLocal(username: string, password: string): Promise<unknown>
  loginOs(): Promise<unknown>
  loginProvider(providerId: string): Promise<unknown>
  setupLocal(username: string, password: string): Promise<unknown>
  onChanged(handler: (status: AuthStatus) => void): () => void
}

const writeValueBody = (stateId: string): string => `function (ctx, value) {
  var all = ctx.tree.allNodes();
  var node = all.find(function (n) { return n && n.props && n.props.id === '${stateId}'; });
  if (!node) return;
  ctx.clientAPI.apply(node.id, [{ targetProp: 'content', mode: 'replace', value: value == null ? '' : String(value) }]);
}`

const readErrorBody = `function (ctx, answer) {
  if (!answer || answer.status !== 'refused') return;
  var all = ctx.tree.allNodes();
  var err = all.find(function (n) { return n && n.props && n.props.id === 'auth-error'; });
  if (!err) return;
  ctx.clientAPI.apply(err.id, [{ targetProp: 'content', mode: 'replace', value: answer.message || 'the sign-in did not answer' }]);
}`

const loginBody = `function (ctx) {
  var s = window && window.provident && window.provident.auth;
  if (!s) return;
  var all = ctx.tree.allNodes();
  function read(id) { var n = all.find(function (x) { return x && x.props && x.props.id === id; }); return n && typeof n.content === 'string' ? n.content : ''; }
  var p = s.loginLocal(read('auth-user-value'), read('auth-pass-value'));
  if (!p || typeof p.then !== 'function') return;
  p.then(function (a) { (${readErrorBody})(ctx, a); })['catch'](function () {});
}`

const setupBody = `function (ctx) {
  var s = window && window.provident && window.provident.auth;
  if (!s) return;
  var all = ctx.tree.allNodes();
  function read(id) { var n = all.find(function (x) { return x && x.props && x.props.id === id; }); return n && typeof n.content === 'string' ? n.content : ''; }
  var p = s.setupLocal(read('auth-user-value'), read('auth-pass-value'));
  if (!p || typeof p.then !== 'function') return;
  p.then(function (a) { (${readErrorBody})(ctx, a); })['catch'](function () {});
}`

const providerBody = (id: string): string => `function (ctx) {
  var s = window.provident && window.provident.auth;
  if (s) s.loginProvider(${JSON.stringify(id)});
  void ctx;
}`

const osBody = `function (ctx) {
  var s = window && window.provident && window.provident.auth;
  if (!s) return;
  var p = s.loginOs();
  if (!p || typeof p.then !== 'function') return;
  p.then(function (a) { (${readErrorBody})(ctx, a); })['catch'](function () {});
}`

export class AuthPanels {
  private readonly scope: GraphScope = createIsolatedScope()
  private supervisor!: Supervisor
  private adapter: DomAdapter
  private root!: unknown
  private nodes!: unknown[]
  private prevMap: Map<string, unknown> | null = null
  private mode: 'setup' | 'login' | null = null
  private state: AuthPanelState | null = null

  constructor(private readonly host: HTMLElement) {
    this.adapter = new DomAdapter(host, { onEvent: this.handleDomEvent })
  }

  /** The boot read and the one delivery: `auth.onChanged` is the same snapshot the app's re-drive uses. */
  start(): void {
    const bridge = (window as unknown as { provident?: { auth?: AuthBridge } }).provident?.auth
    if (bridge === undefined) {
      this.host.dataset.open = 'false'
      return
    }
    void bridge.status().then((status) => this.apply(status)).catch(() => { this.host.dataset.open = 'false' })
    bridge.onChanged((status) => this.apply(status))
  }

  private apply(status: AuthStatus): void {
    const state = authPanelState(status)
    this.state = state
    this.host.dataset.open = state.open ? 'true' : 'false'
    if (!state.open) return
    // **A FRESH DOCUMENT ON EVERY OPEN/CHANGE**: the form carries no credential across a hide/show, and a role refresh
    // cannot leave a previous attempt's values in the authored state nodes.
    this.mode = state.mode
    this.standDocument()
    this.render()
  }

  private standDocument(): void {
    const state = this.state
    if (state === null) return
    const hub = createLinkHub()
    const t = translateLegacy(this.envelope(state), { hub, graphScope: this.scope })
    this.supervisor = new Supervisor({ events: new EventBridge(), graphScope: this.scope })
    for (const node of t.nodes as unknown[]) this.supervisor.registerNode(node as never)
    this.root = t.root
    this.nodes = t.nodes as unknown[]
  }

  private envelope(state: AuthPanelState): LegacyInitialData {
    const submit = state.mode === 'setup' ? setupBody : loginBody
    const children: Record<string, unknown>[] = [
      { type: 'h2', content: state.title },
      { type: 'p', css: { classes: ['hint'] }, content: state.hint },
      { type: 'label', content: 'Username' },
      {
        type: 'input',
        props: { id: 'auth-username' },
        handlers: [{ name: 'auth-user-input', event: 'input', body: writeValueBody('auth-user-value') }],
      },
      { type: 'label', content: 'Password' },
      {
        type: 'input',
        props: { id: 'auth-password', type: 'password' },
        handlers: [{ name: 'auth-pass-input', event: 'input', body: writeValueBody('auth-pass-value') }],
      },
      {
        type: 'div',
        css: { classes: ['auth-row'] },
        children: [
          {
            type: 'button',
            props: { id: 'auth-submit' },
            css: { classes: ['btn'] },
            content: state.mode === 'setup' ? 'Create admin' : 'Sign in',
            handlers: [{ name: 'auth-submit', event: 'click', body: submit }],
          },
          ...(state.canOs && state.mode === 'login'
            ? [{
                type: 'button',
                props: { id: 'auth-os' },
                css: { classes: ['btn'] },
                content: 'Use operating system',
                handlers: [{ name: 'auth-os', event: 'click', body: osBody }],
              }]
            : []),
          ...(state.mode === 'login'
            ? state.providers.map((provider, index) => ({
                type: 'button',
                props: { id: `auth-provider-${String(index)}` },
                css: { classes: ['btn'] },
                content: `Continue with ${provider.label}`,
                handlers: [{ name: `auth-provider-${String(index)}`, event: 'click', body: providerBody(provider.id) }],
              }))
            : []),
        ],
      },
      { type: 'div', props: { id: 'auth-error' }, css: { classes: ['auth-error'] }, content: '' },
      { type: 'div', props: { id: 'auth-user-value' }, css: { style: { display: 'none' } }, content: '' },
      { type: 'div', props: { id: 'auth-pass-value' }, css: { style: { display: 'none' } }, content: '' },
    ]
    return {
      template: {
        root: {
          type: 'section',
          props: { id: 'auth-card' },
          css: { classes: ['card', 'auth-card'] },
          children,
        },
      },
    }
  }

  private render(): void {
    const cr = (this.root as { compile(nodes: unknown[]): { actionable: unknown[] } }).compile(this.nodes as never)
    this.supervisor.recordResolved(cr.actionable as never)
    const byNode = new Map(this.supervisor.allNodes().map((node) => [node.id, node]))
    const options: RenderOptions = { nodeIdAttribute: true, graphScope: this.scope }
    this.adapter.beginBatch()
    const dom = renderProducingProcess(cr.actionable as never, byNode as never, this.adapter, this.prevMap as never, options)
    this.adapter.endBatch()
    this.prevMap = dom.prevMap as unknown as Map<string, unknown>
  }

  private handleDomEvent = (wire: string, domEvent: Event): void => {
    const node = this.supervisor.getNode(wire)
    if (node === undefined) return
    const eventName = domEvent?.type ?? String(domEvent ?? '')
    const extra = domEvent?.target && 'value' in domEvent.target
      ? [String((domEvent.target as HTMLInputElement).value)]
      : []
    void this.settleDispatch(node.id, eventName, ...extra).catch((error) => {
      console.warn(`[provident-renderer] auth dispatch: ${error instanceof Error ? error.message : String(error)}`)
    })
  }

  private async settleDispatch(nodeId: string, eventName: string, ...args: unknown[]): Promise<void> {
    const results = this.supervisor.dispatchEvent(nodeId, eventName, ...args)
    const pending = (Array.isArray(results) ? results : []).filter(
      (entry): entry is Promise<unknown> => entry !== null && typeof entry === 'object' && typeof (entry as { readonly then?: unknown }).then === 'function',
    )
    if (pending.length > 0) await Promise.allSettled(pending)
    await this.supervisor.flush()
    this.render()
  }
}
