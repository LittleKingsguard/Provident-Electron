// src/renderer/auth-admin.ts — **THE ISOLATED OPERATOR AUTH SETTINGS** (`D-582`/A5b): provider client secrets, the passphrase
// arm and per-user agent tokens. Like the sign-in panel it lives in its own `provident-ssr` scope in the shell's host, so
// the app graph and the MCP endpoints cannot read the secrets. The menu item only OPENS it; every write is admin-gated in
// the service.
import {
  translateLegacy, Supervisor, EventBridge, DomAdapter, renderProducingProcess, createLinkHub,
  type RenderOptions, type LegacyInitialData,
} from 'provident-ssr'
import { createIsolatedScope, type GraphScope } from 'provident-ssr/core/registry.js'
import type { AuthAgentScope, AuthAgentTokenView, AuthProviderSecretState } from '../shared/auth.js'
import type { ServiceCapabilityRequest, ServicePolicyRequest, ServiceStatusRecord } from '../shared/types.js'

interface AuthAdminBridge {
  vaultArm(): Promise<'safeStorage' | 'passphrase' | 'unavailable'>
  providerSecrets(): Promise<readonly AuthProviderSecretState[]>
  setProviderSecret(providerId: string, secret: string): Promise<unknown>
  agentTokens(): Promise<readonly AuthAgentTokenView[]>
  issueAgentToken(label?: string, scope?: AuthAgentScope): Promise<unknown>
  revokeAgentToken(id: string): Promise<boolean>
  setVaultPassphrase(passphrase: string): Promise<boolean>
  openAdmin(): Promise<unknown>
  onAdmin(handler: () => void): () => void
}

interface AdminData {
  readonly arm: string
  readonly providers: readonly AuthProviderSecretState[]
  readonly tokens: readonly AuthAgentTokenView[]
  readonly services: readonly ServiceStatusRecord[]
}

/** **THE SERVICE POLICY'S BRIDGE** (`D-601`, FR-25): the isolated panel's status read and its one write (enable/disable/
 *  approve). The main process gates both by the admin session; the panel never composes the digest. */
interface ServiceBridge {
  status(): Promise<readonly ServiceStatusRecord[]>
  policy(request: ServicePolicyRequest): Promise<unknown>
  capability(request: ServiceCapabilityRequest): Promise<unknown>
}

const refresh = `window.provident.auth.openAdmin()`
const saveSecret = (index: number, id: string): string => `function (ctx) {
  var s = window.provident && window.provident.auth;
  if (!s) return;
  var el = document.getElementById('auth-admin-secret-${String(index)}');
  var value = el && typeof el.value === 'string' ? el.value : '';
  s.setProviderSecret(${JSON.stringify(id)}, value).then(function () { ${refresh}; });
  void ctx;
}`
const clearSecret = (id: string): string => `function (ctx) {
  var s = window.provident && window.provident.auth;
  if (s) s.setProviderSecret(${JSON.stringify(id)}, '').then(function () { ${refresh}; });
  void ctx;
}`
const usePassphrase = `function (ctx) {
  var s = window.provident && window.provident.auth;
  if (!s) return;
  var el = document.getElementById('auth-admin-pass');
  var value = el && typeof el.value === 'string' ? el.value : '';
  if (value === '') return;
  s.setVaultPassphrase(value).then(function () { ${refresh}; });
  void ctx;
}`
// **THE ISSUED BEARER IS NEVER PAINTED INTO THE PAGE** (FR-24 `P4`). The admin panel is graph-isolated, not DOM-isolated: any
// handler body in the page (and an agent holding `code` can author one) can read a rendered node. So the token goes to the
// clipboard once and the page only ever shows the OUTCOME. A failed copy says so and tells the operator to revoke and
// reissue; it never falls back to rendering the secret.
const issue = `function (ctx) {
  var s = window.provident && window.provident.auth;
  if (!s) return;
  var labelEl = document.getElementById('auth-admin-token-label');
  var groupsEl = document.getElementById('auth-admin-token-groups');
  var daysEl = document.getElementById('auth-admin-token-days');
  var out = document.getElementById('auth-admin-token-out');
  var label = labelEl && typeof labelEl.value === 'string' ? labelEl.value : '';
  var groups = groupsEl && typeof groupsEl.value === 'string' && groupsEl.value.trim() !== ''
    ? groupsEl.value.split(',').map(function (part) { return part.trim(); }).filter(function (part) { return part !== ''; })
    : undefined;
  var days = daysEl && typeof daysEl.value === 'string' && daysEl.value.trim() !== '' ? Number(daysEl.value) : undefined;
  var scope = {};
  if (groups !== undefined) scope.groups = groups;
  if (days !== undefined && isFinite(days)) scope.expiresInDays = days;
  s.issueAgentToken(label, scope).then(function (answer) {
    if (!answer || answer.status !== 'answered') {
      if (out) out.textContent = answer && answer.message ? answer.message : 'Issue refused';
      return;
    }
    var token = answer.issued && answer.issued.token;
    if (!token) return;
    var copied;
    try {
      copied = window.navigator && window.navigator.clipboard && window.navigator.clipboard.writeText
        ? window.navigator.clipboard.writeText(token)
        : Promise.reject(new Error('no clipboard'));
    } catch (error) {
      copied = Promise.reject(error);
    }
    copied.then(function () {
      if (out) out.textContent = 'Token copied to the clipboard. It is not shown again — paste it where the agent runs.';
    }, function () {
      if (out) out.textContent = 'Token issued but NOT copied. It cannot be shown again: Revoke it and issue another.';
    });
  });
  void ctx;
}`
const revoke = (id: string): string => `function (ctx) {
  var s = window.provident && window.provident.auth;
  if (s) s.revokeAgentToken(${JSON.stringify(id)}).then(function () { ${refresh}; });
  void ctx;
}`
const close = `function (ctx) {
  var host = document.getElementById('auth-admin-host');
  if (host) host.setAttribute('data-open', 'false');
  void ctx;
}`
const serviceAction = (module: string, service: string, action: 'enable' | 'disable' | 'approve'): string => `function (ctx) {
  var s = window.provident && window.provident.services;
  if (!s) return;
  s.policy({ module: ${JSON.stringify(module)}, service: ${JSON.stringify(service)}, action: ${JSON.stringify(action)} }).then(function () {
    var auth = window.provident && window.provident.auth;
    if (auth) auth.openAdmin();
  });
  void ctx;
}`
// **THE CAPABILITY POLICY'S PANEL ACT** (FR-FOUNDATION-01): the fields are the operator's; the host recomputes the digest and
// the approval is written only behind the admin gate. The key provisioning seals the private half in the vault and shows
// only the public record's kid/state.
const capabilityApprove = (service: string, index: number): string => `function (ctx) {
  var s = window.provident && window.provident.services;
  if (!s || !s.capability) return;
  var audit = document.getElementById('auth-admin-cap-audience-${String(index)}');
  var scope = document.getElementById('auth-admin-cap-scope-${String(index)}');
  var ring = document.getElementById('auth-admin-cap-ring-${String(index)}');
  var modules = document.getElementById('auth-admin-cap-modules-${String(index)}');
  var allowed = modules && typeof modules.value === 'string'
    ? modules.value.split(',').map(function (part) { return part.trim(); }).filter(function (part) { return part !== ''; })
    : [];
  s.capability({
    service: ${JSON.stringify(service)},
    action: 'approve',
    audience: audit && typeof audit.value === 'string' ? audit.value : '',
    scope: scope && typeof scope.value === 'string' ? scope.value : '',
    keyIdRef: ring && typeof ring.value === 'string' ? ring.value : '',
    allowedModules: allowed
  }).then(function () { var auth = window.provident && window.provident.auth; if (auth) auth.openAdmin(); });
  void ctx;
}`
const capabilityRotate = (service: string): string => `function (ctx) {
  var s = window.provident && window.provident.services;
  if (!s || !s.capability) return;
  s.capability({ service: ${JSON.stringify(service)}, action: 'rotate-capability-key' }).then(function () {
    var auth = window.provident && window.provident.auth;
    if (auth) auth.openAdmin();
  });
  void ctx;
}`
const capabilityProvision = (service: string): string => `function (ctx) {
  var s = window.provident && window.provident.services;
  if (!s || !s.capability) return;
  s.capability({ service: ${JSON.stringify(service)}, action: 'provision-control-key' }).then(function () {
    var auth = window.provident && window.provident.auth;
    if (auth) auth.openAdmin();
  });
  void ctx;
}`
const servicesRefresh = `function (ctx) {
  var auth = window.provident && window.provident.auth;
  if (auth) auth.openAdmin();
  void ctx;
}`

export class AuthAdminPanels {
  private readonly scope: GraphScope = createIsolatedScope()
  private supervisor!: Supervisor
  private readonly adapter: DomAdapter
  private root!: unknown
  private nodes!: unknown[]
  private prevMap: Map<string, unknown> | null = null
  private data: AdminData | null = null
  private bridge: AuthAdminBridge | null = null

  constructor(private readonly host: HTMLElement) {
    this.adapter = new DomAdapter(host, { onEvent: this.handleDomEvent })
  }

  start(): void {
    const bridge = (window as unknown as { provident?: { auth?: AuthAdminBridge } }).provident?.auth
    if (bridge === undefined) return
    this.bridge = bridge
    bridge.onAdmin(() => { void this.open() })
  }

  private async open(): Promise<void> {
    const bridge = this.bridge
    if (bridge === null) return
    const services = (window as unknown as { provident?: { services?: ServiceBridge } }).provident?.services
    const [arm, providers, tokens, rows] = await Promise.all([
      bridge.vaultArm(),
      bridge.providerSecrets(),
      bridge.agentTokens(),
      services === undefined ? Promise.resolve([]) : services.status().catch(() => []),
    ])
    this.data = { arm, providers, tokens, services: rows }
    this.host.dataset.open = 'true'
    this.standDocument()
    this.render()
    void bridge
  }

  private standDocument(): void {
    const hub = createLinkHub()
    const t = translateLegacy(this.envelope(), { hub, graphScope: this.scope })
    this.supervisor = new Supervisor({ events: new EventBridge(), graphScope: this.scope })
    for (const node of t.nodes as unknown[]) this.supervisor.registerNode(node as never)
    this.root = t.root
    this.nodes = t.nodes as unknown[]
  }

  private envelope(): LegacyInitialData {
    const data = this.data
    const children: Record<string, unknown>[] = [
      { type: 'h2', content: 'Auth settings' },
      { type: 'p', css: { classes: ['hint'] }, content: `Vault: ${data?.arm ?? 'unknown'}` },
      { type: 'label', content: 'Passphrase (only when the vault arm is passphrase)' },
      {
        type: 'div',
        css: { classes: ['auth-row'] },
        children: [
          { type: 'input', props: { id: 'auth-admin-pass', type: 'password' } },
          { type: 'button', props: { id: 'auth-admin-pass-set' }, css: { classes: ['btn'] }, content: 'Use passphrase', handlers: [{ name: 'auth-admin-pass-set', event: 'click', body: usePassphrase }] },
        ],
      },
      { type: 'h2', content: 'Provider client secrets' },
      ...(data?.providers ?? []).flatMap((provider, index) => [
        { type: 'p', css: { classes: ['hint'] }, content: `${provider.label ?? provider.id} — ${provider.sealed ? 'sealed' : 'not set'}` },
        {
          type: 'div',
          css: { classes: ['auth-row'] },
          children: [
            { type: 'input', props: { id: `auth-admin-secret-${String(index)}`, type: 'password' } },
            { type: 'button', props: { id: `auth-admin-save-${String(index)}` }, css: { classes: ['btn'] }, content: 'Save', handlers: [{ name: `auth-admin-save-${String(index)}`, event: 'click', body: saveSecret(index, provider.id) }] },
            { type: 'button', props: { id: `auth-admin-clear-${String(index)}` }, css: { classes: ['btn'] }, content: 'Clear', handlers: [{ name: `auth-admin-clear-${String(index)}`, event: 'click', body: clearSecret(provider.id) }] },
          ],
        },
      ]),
      { type: 'h2', content: 'Services' },
      { type: 'p', css: { classes: ['hint'] }, content: 'The operator policy for declared service lifecycles. Approve the effective config to start it; a module update that changes an unpinned field returns here.' },
      { type: 'div', css: { classes: ['auth-row'] }, children: [
        { type: 'button', props: { id: 'auth-admin-services-refresh' }, css: { classes: ['btn'] }, content: 'Refresh', handlers: [{ name: 'auth-admin-services-refresh', event: 'click', body: servicesRefresh }] },
      ] },
      ...(data?.services ?? []).flatMap((row, index) => [
        {
          type: 'p',
          css: { classes: ['hint'] },
          content: (() => {
            const prior = row.approvedSnapshot as { readonly command?: unknown } | undefined
            const was = typeof prior?.command === 'string' ? ` · approved command: ${prior.command}` : ''
            return `${row.module}.${row.service} — ${row.state} · ${row.approval}${row.command === undefined ? '' : ` · ${row.command}`}${was}${row.checks === undefined ? '' : ` · checks: ${row.checks.join(', ')}`}`
          })(),
        },
        {
          type: 'div',
          css: { classes: ['auth-row'] },
          children: [
            { type: 'span', css: { classes: ['hint'] }, content: `digest ${row.digest.slice(0, 16)}…${row.approved === undefined ? '' : row.approved === row.digest ? ' · approved' : ` · approved ${row.approved.slice(0, 16)}…`}` },
            { type: 'button', props: { id: `auth-admin-service-enable-${String(index)}` }, css: { classes: ['btn'] }, content: 'Enable', handlers: [{ name: `auth-admin-service-enable-${String(index)}`, event: 'click', body: serviceAction(row.module, row.service, 'enable') }] },
            { type: 'button', props: { id: `auth-admin-service-approve-${String(index)}` }, css: { classes: ['btn'] }, content: 'Approve', handlers: [{ name: `auth-admin-service-approve-${String(index)}`, event: 'click', body: serviceAction(row.module, row.service, 'approve') }] },
            { type: 'button', props: { id: `auth-admin-service-disable-${String(index)}` }, css: { classes: ['btn'] }, content: 'Disable', handlers: [{ name: `auth-admin-service-disable-${String(index)}`, event: 'click', body: serviceAction(row.module, row.service, 'disable') }] },
          ],
        },
        // **THE SERVICE-LEVEL CAPABILITY POLICY** (`D-26`): the one snapshot every consuming module requests. The fields are
        // the operator's; Approve writes the host-computed digest. The control key's public record and the ring ids are shown
        // without any private key material.
        ...(row.capability === undefined ? [] : [
          {
            type: 'p',
            css: { classes: ['hint'] },
            content: `Capability: ${row.capability.approved ? 'approved' : `approval-required (${row.capability.reason ?? 'policy'})`} · ring ${row.capability.keyIdRef || '—'}${row.capability.policyDigest === undefined ? '' : ` · digest ${row.capability.policyDigest.slice(0, 16)}…`}`,
          },
          {
            type: 'div',
            css: { classes: ['auth-row'] },
            children: [
              { type: 'input', props: { id: `auth-admin-cap-audience-${String(index)}`, value: row.capability.audience, placeholder: 'audience' } },
              { type: 'input', props: { id: `auth-admin-cap-scope-${String(index)}`, value: row.capability.scope, placeholder: 'scope' } },
              { type: 'input', props: { id: `auth-admin-cap-ring-${String(index)}`, value: row.capability.keyIdRef, placeholder: 'key ring id' } },
              { type: 'input', props: { id: `auth-admin-cap-modules-${String(index)}`, value: row.capability.allowedModules.join(','), placeholder: 'allowed modules (comma separated)' } },
            ],
          },
          {
            type: 'div',
            css: { classes: ['auth-row'] },
            children: [
              { type: 'span', css: { classes: ['hint'] }, content: (() => {
                const controls = row.capability!.controlKeys ?? []
                const ring = row.capability!.keys ?? []
                const control = controls.length === 0 ? 'control key: none provisioned' : `control: ${controls.map((key) => `${key.kid} ${key.state}`).join(', ')}`
                const live = ring.length === 0 ? 'ring: no live key' : `ring: ${ring.map((key) => `${key.kid} ${key.state}`).join(', ')}`
                return `${control} · ${live}`
              })() },
              { type: 'button', props: { id: `auth-admin-cap-provision-${String(index)}` }, css: { classes: ['btn'] }, content: 'Provision control key', handlers: [{ name: `auth-admin-cap-provision-${String(index)}`, event: 'click', body: capabilityProvision(row.service) }] },
              { type: 'button', props: { id: `auth-admin-cap-rotate-${String(index)}` }, css: { classes: ['btn'] }, content: 'Rotate capability key', handlers: [{ name: `auth-admin-cap-rotate-${String(index)}`, event: 'click', body: capabilityRotate(row.service) }] },
              { type: 'button', props: { id: `auth-admin-cap-approve-${String(index)}` }, css: { classes: ['btn'] }, content: 'Approve capability', handlers: [{ name: `auth-admin-cap-approve-${String(index)}`, event: 'click', body: capabilityApprove(row.service, index) }] },
            ],
          },
        ]),
      ]),
      { type: 'h2', content: 'Agent tokens' },
      { type: 'p', css: { classes: ['hint'] }, content: 'Optional scope: tool groups (read, dispatch, graph, data, module, code) and a lifetime in days. Empty means the app\'s enabled groups and no expiry.' },
      {
        type: 'div',
        css: { classes: ['auth-row'] },
        children: [
          { type: 'input', props: { id: 'auth-admin-token-label', placeholder: 'label (optional)' } },
          { type: 'input', props: { id: 'auth-admin-token-groups', placeholder: 'groups (optional: read,dispatch)' } },
          { type: 'input', props: { id: 'auth-admin-token-days', placeholder: 'days (optional)' } },
          { type: 'button', props: { id: 'auth-admin-token-issue' }, css: { classes: ['btn'] }, content: 'Issue', handlers: [{ name: 'auth-admin-token-issue', event: 'click', body: issue }] },
        ],
      },
      { type: 'div', props: { id: 'auth-admin-token-out' }, css: { classes: ['auth-error'] }, content: '' },
      ...(data?.tokens ?? []).flatMap((view) => [
        {
          type: 'div',
          css: { classes: ['auth-row'] },
          children: [
            { type: 'span', content: `${view.label ?? view.id} — ${view.roles.join(', ')}${view.groups === undefined ? '' : ` · groups: ${view.groups.join(',')}`}${view.expiresAt === undefined ? '' : ` · expires ${view.expiresAt}`}${view.origin === 'env' ? ' · env' : ''}` },
            { type: 'button', props: { id: `auth-admin-revoke-${view.id}` }, css: { classes: ['btn'] }, content: 'Revoke', handlers: [{ name: `auth-admin-revoke-${view.id}`, event: 'click', body: revoke(view.id) }] },
          ],
        },
      ]),
      { type: 'button', props: { id: 'auth-admin-close' }, css: { classes: ['btn'] }, content: 'Close', handlers: [{ name: 'auth-admin-close', event: 'click', body: close }] },
    ]
    return {
      template: {
        root: { type: 'section', props: { id: 'auth-admin-card' }, css: { classes: ['card', 'auth-admin-card'] }, children },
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
    const extra = domEvent?.target && 'value' in domEvent.target ? [String((domEvent.target as HTMLInputElement).value)] : []
    void this.settleDispatch(node.id, eventName, ...extra).catch((error) => {
      console.warn(`[provident-renderer] auth admin dispatch: ${error instanceof Error ? error.message : String(error)}`)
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
