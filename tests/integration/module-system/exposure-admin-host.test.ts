// tests/integration/module-system/exposure-admin-host.test.ts — **EXPOSURE, THE ADMIN REGISTRY AND THE PUBLIC HOST**
// (FR-PROVIDENT-ELECTRON-01, Stage G; `D-641`). Pure and in-memory: the defaults, the filter, the non-enumeration, the route
// collisions, the operator surface and the listener exception in code. UNMARKED and GATING (`D-40`).
import { describe, expect, it } from 'vitest'

import {
  createExposureRegistry,
  filterMcpExposedTools,
  resolveMcpDirectCall,
  resolveToolExposureDefaults,
  validateToolExposureMetadata,
} from '../../../src/main/modules/exposure.js'
import { ADMIN_PANEL_MAX_SECTIONS, createAdminRegistry } from '../../../src/main/modules/admin-registry.js'
import type { AdminAuditRow } from '../../../src/main/modules/admin-registry.js'
import {
  PUBLIC_HOST_DEFAULTS,
  parsePublicHostEnv,
  resolvePublicHostConfig,
  validatePublicHostSeparation,
  validateTlsConfig,
} from '../../../src/main/modules/public-host.js'
import type { AdminPanelRegistration, AdminRouteRegistration, ToolExposureMetadata } from '../../../src/shared/astral-contracts.js'
import type { Refusal } from '../../../src/shared/refusal.js'

const refusalOf = (answer: unknown): Refusal => {
  const held = answer as Refusal
  if (held?.status !== 'refused') throw new Error(`expected a refusal, got ${JSON.stringify(answer)}`)
  return held
}
const answered = <T>(answer: T | Refusal): T => {
  if ((answer as Refusal)?.status === 'refused') throw new Error(`expected an answer, got ${JSON.stringify(answer)}`)
  return answer as T
}

const exposed = (toolName: string, over: Record<string, unknown> = {}): ToolExposureMetadata => ({ schemaVersion: 1, toolName, mcpExposed: true, guiOnly: false, adminOnly: false, ...over }) as ToolExposureMetadata
const route = (over: Record<string, unknown> = {}): AdminRouteRegistration => ({
  schemaVersion: 1, routeId: 'r-1', moduleName: 'ac-mod', path: '/admin/one', methods: ['GET'], surface: 'operator',
  reauthRequired: true, version: 1, ...over,
}) as AdminRouteRegistration
const panel = (over: Record<string, unknown> = {}): AdminPanelRegistration => ({
  schemaVersion: 1, panelId: 'p-1', routeId: 'r-1', moduleName: 'ac-mod', title: 'One', surface: 'operator',
  reauthRequired: true, version: 1, ...over,
}) as AdminPanelRegistration

describe('exposure · the defaults, the filter and the non-enumeration (`D-641`)', () => {
  it('GX-1 · THE DEFAULTS AND THE CONTRADICTION — a tool is exposed unless named, and “exposed AND UI-only” refuses', () => {
    expect(answered(resolveToolExposureDefaults('provident.dispatch'))).toMatchObject({ mcpExposed: true, guiOnly: false, adminOnly: false })
    expect(refusalOf(validateToolExposureMetadata(exposed('t-1', { guiOnly: true }))).reason).toBe('tool-exposure-conflict')
    expect(refusalOf(validateToolExposureMetadata(exposed('t-1', { mcpExposed: 'yes' }))).reason).toBe('tool-metadata-malformed')
  })

  it('GX-2 · THE LIST IS THE EXPOSED SET AND THE DIRECT CALL CANNOT CONFIRM A HIDDEN NAME — both answer `tool-unknown`', () => {
    const tools = [exposed('a'), exposed('b', { mcpExposed: false, adminOnly: true }), exposed('c', { mcpExposed: false, guiOnly: true })]
    expect((answered(filterMcpExposedTools(tools)) as readonly { toolName: string }[]).map((tool) => tool.toolName)).toEqual(['a'])
    expect(answered(resolveMcpDirectCall(tools, 'a')).toolName).toBe('a')
    expect(refusalOf(resolveMcpDirectCall(tools, 'b')).reason, 'a hidden tool is not confirmed').toBe('tool-unknown')
    expect(refusalOf(resolveMcpDirectCall(tools, 'never-declared')).reason, 'and neither is an absent one').toBe('tool-unknown')
  })

  it('GX-3 · THE REGISTRY KEEPS ONE RECORD PER NAME — a second declaration refuses rather than overwriting the first', () => {
    const registry = createExposureRegistry()
    answered(registry.declare(exposed('a')))
    expect(refusalOf(registry.declare(exposed('a', { mcpExposed: false }))).reason).toBe('tool-exposure-conflict')
    expect(registry.withdraw('a')).toBe(true)
    expect(registry.all()).toEqual([])
  })
})

describe('admin registry · the route and the panel (`D-641`)', () => {
  it('GX-4 · A ROUTE IS REGISTERED, RESOLVED AND WITHDRAWN BY ITS MODULE — a collision by path and method refuses, and a foreign withdrawal is forbidden', async () => {
    const registry = createAdminRegistry()
    expect(answered(await registry.port.registerRoute(route()))).toEqual({ registered: true, routeId: 'r-1' })
    expect(refusalOf(await registry.port.registerRoute(route({ routeId: 'r-2' }))).reason, 'the same path and method twice').toBe('admin-route-collision')
    expect(refusalOf(await registry.port.registerRoute(route({ routeId: 'r-3', surface: 'app' }))).reason).toBe('admin-origin-required')
    const resolved = answered(await registry.port.resolveRoute('/admin/one', 'GET'))
    expect(resolved.route.routeId).toBe('r-1')
    expect(refusalOf(await registry.port.resolveRoute('/admin/one', 'POST')).reason).toBe('admin-route-unknown')
    expect(refusalOf(await registry.port.unregisterRoute('r-1', 'other-mod')).reason).toBe('admin-forbidden')
    answered(await registry.port.unregisterRoute('r-1', 'ac-mod'))
    expect(registry.routes()).toEqual([])
  })

  it('GX-5 · A PANEL NAMES A STANDING ROUTE AND ITS CHROME IS WRITTEN BY A CLOSED WRITER — the title and description as TEXT, no module HTML, and an unauthenticated render refuses', async () => {
    const registry = createAdminRegistry()
    expect(refusalOf(await registry.port.registerPanel(panel())).reason, 'no route stands yet').toBe('admin-route-unknown')
    answered(await registry.port.registerRoute(route()))
    expect(answered(await registry.port.registerPanel(panel()))).toEqual({ registered: true, panelId: 'p-1' })
    expect(answered(await registry.port.resolveRoute('/admin/one', 'GET')).panel?.panelId).toBe('p-1')
    const rendered = answered(await registry.port.renderPanel('p-1', { panelId: 'p-1', principalRef: 'operator', requestId: 'r' }))
    expect(rendered.content).toContain('One')
    expect(rendered.content).toContain('<section class="provident-admin-panel"')
    expect(refusalOf(await registry.port.renderPanel('p-1', { panelId: 'p-1', principalRef: '', requestId: 'r' })).reason, 'a panel is not rendered for nobody').toBe('admin-auth-required')
    expect(ADMIN_PANEL_MAX_SECTIONS).toBe(64)
    answered(await registry.port.unregisterRoute('r-1', 'ac-mod'))
    expect(registry.panels(), 'a withdrawn route takes its panel').toEqual([])
  })
})

describe('public host · the names, the precedence and the listener exception (`D-641`)', () => {
  it('GX-8 · THE IPC DISPATCH’S THREE GATES AND ITS AUDIT — no principal, the wrong role and a stale re-authentication each refuse BY NAME, and every attempt is a row', async () => {
    const rows: AdminAuditRow[] = []
    const registry = createAdminRegistry({ now: () => 1_700_000_000_000, audit: (row) => rows.push(row) })
    answered(await registry.port.registerRoute(route()))
    expect(refusalOf(registry.dispatch({ path: '/admin/one', method: 'GET', roles: ['admin'], reauthAt: 1_700_000_000_000 })).reason, 'no principal').toBe('admin-auth-required')
    expect(refusalOf(registry.dispatch({ path: '/admin/one', method: 'GET', principalRef: 'operator', roles: ['user'], reauthAt: 1_700_000_000_000 })).reason, 'the operator role is required').toBe('admin-forbidden')
    expect(refusalOf(registry.dispatch({ path: '/admin/one', method: 'GET', principalRef: 'operator', roles: ['admin'], reauthAt: 1_699_999_000_000 })).reason, 'a stale re-authentication').toBe('re-auth-required')
    expect(refusalOf(registry.dispatch({ path: '/absent', method: 'GET', principalRef: 'operator', roles: ['admin'], reauthAt: 1_700_000_000_000 })).reason).toBe('admin-route-unknown')
    expect(answered(registry.dispatch({ path: '/admin/one', method: 'GET', principalRef: 'operator', roles: ['admin'], reauthAt: 1_700_000_000_000 })).route.routeId).toBe('r-1')
    expect(rows.length, 'every dispatch attempt is audited').toBe(5)
    expect(rows.filter((row) => row.outcome === 'refused').map((row) => row.refusal)).toEqual(['admin-auth-required', 'admin-forbidden', 're-auth-required', 'admin-route-unknown'])
    expect(rows[rows.length - 1].outcome).toBe('committed')
  })

  it('GX-6 · CLI BEATS ENV BEATS CONFIG BEATS THE DEFAULTS, MEMBER BY MEMBER — and a public bind or a non-DNS host refuses', () => {
    expect(answered(resolvePublicHostConfig({}))).toMatchObject({ origin: PUBLIC_HOST_DEFAULTS.origin, source: 'default' })
    expect(answered(resolvePublicHostConfig({ env: { PROVIDENT_PUBLIC_PORT: '4000' }, cli: { publicHost: 'suite.local' } }))).toMatchObject({ host: 'suite.local', port: 4000, source: 'cli' })
    expect(answered(resolvePublicHostConfig({ config: { publicHost: 'cfg.local', publicPort: 5000 }, env: { PROVIDENT_PUBLIC_PORT: '4100' } }))).toMatchObject({ host: 'cfg.local', port: 4100, source: 'env' })
    expect(refusalOf(parsePublicHostEnv({ PROVIDENT_PUBLIC_BIND: '0.0.0.0' })).reason, 'a public bind is the listener exception, not a config').toBe('host-origin-refused')
    expect(refusalOf(parsePublicHostEnv({ PROVIDENT_PUBLIC_HOST: 'not a host' })).reason).toBe('host-origin-refused')
    expect(refusalOf(resolvePublicHostConfig({ config: { publicPort: 0 } })).reason).toBe('config-invalid')
  })

  it('GX-7 · THE SEPARATION AND THE TLS EXCEPTION — the public origin is its own host, and only a disabled TLS mode is honest here', () => {
    expect(answered(validatePublicHostSeparation({ publicOrigin: 'http://public.localhost:3779', appOrigin: 'http://app.localhost:3778', operatorOrigin: 'http://127.0.0.1:3770' })).publicOrigin).toBe('http://public.localhost:3779')
    expect(refusalOf(validatePublicHostSeparation({ publicOrigin: 'http://app.localhost:3778', appOrigin: 'http://app.localhost:3778', operatorOrigin: 'http://127.0.0.1:3770' })).reason).toBe('host-origin-refused')
    expect(answered(validateTlsConfig({ schemaVersion: 1, mode: 'disabled' })).mode).toBe('disabled')
    expect(refusalOf(validateTlsConfig({ schemaVersion: 1, mode: 'native', certificateSecretRef: 'vault:tls/cert' })).reason, 'no listener, no native TLS').toBe('tls-required')
    expect(refusalOf(validateTlsConfig({ schemaVersion: 1, mode: 'disabled', privateKeySecretRef: '-----BEGIN PRIVATE KEY-----' })).reason).toBe('secret-ref-invalid')
  })
})
