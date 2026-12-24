// src/main/modules/admin-registry.ts — **THE ADMIN ROUTE/PANEL REGISTRY** (FR-PROVIDENT-ELECTRON-01, Stage G; `D-641`).
//
// WHAT IT IS. The canonical `AdminRoutePanelPort` over an in-memory registry: a module declares an operator-surface route (and
// optionally the panel it renders), the registry judges the declaration, refuses a collision by name, and resolves a
// (path, method) to its route. It is NOT an HTTP surface: whether this host ever mounts one is the parity matrix's one OPEN
// row (`D-632`), and the registry is deliberately usable by an IPC/settings dispatch instead.
//
// WHY `renderPanel` REFUSES. A panel's content is authored UI, and this host has no admin transport to render it into. Rather
// than invent a panel DOM here, the call answers `panel-unreachable` and says why — the arm that will be replaced when the
// operator settles the transport, and the one that keeps this file honest today.
import { ASTRAL_LIMITS } from '../../shared/astral-contracts.js'
import type {
  AdminPanelRegistration,
  AdminRoutePanelPort,
  AdminRouteRegistration,
  AstralAnswer,
} from '../../shared/astral-contracts.js'
import type { Refusal, RefusalName } from '../../shared/refusal.js'

const refuse = (reason: RefusalName, subject: string, message: string): Refusal => ({ status: 'refused', reason, subject, message })
const isObject = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value)
const MODULE = /^[a-z][a-z0-9-]{0,63}$/u
const ID = /^[a-z0-9][a-z0-9._-]{0,95}$/u
const PATH = /^\/[A-Za-z0-9._~\-/]{0,255}$/u
const METHOD: ReadonlySet<string> = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE'])

const MAX_ROUTES = Number(ASTRAL_LIMITS.admin.maxRoutes)
const MAX_PANELS = Number(ASTRAL_LIMITS.admin.maxPanels)
const MAX_ROUTES_PER_MODULE = Number(ASTRAL_LIMITS.admin.maxRoutesPerModule)
const MAX_PANELS_PER_MODULE = Number(ASTRAL_LIMITS.admin.maxPanelsPerModule)
const MAX_METHODS = Number(ASTRAL_LIMITS.admin.routeMaxMethods)
const MAX_SECTIONS = Number(ASTRAL_LIMITS.admin.panelMaxSections)
const REAUTH_FRESH = Number(ASTRAL_LIMITS.auth.reauthFreshnessMs)

function readRoute(input: unknown): AstralAnswer<AdminRouteRegistration> {
  if (!isObject(input)) return refuse('admin-route-invalid', 'route', 'a route registration is a record')
  const routeId = input['routeId']
  if (typeof routeId !== 'string' || !ID.test(routeId)) return refuse('admin-route-invalid', String(routeId ?? '(none)').slice(0, 96), 'a route id is a bounded name')
  const moduleName = input['moduleName']
  if (typeof moduleName !== 'string' || !MODULE.test(moduleName)) return refuse('admin-route-invalid', routeId, 'a module name is lowercase and hyphen-separated')
  const path = input['path']
  if (typeof path !== 'string' || path.length > Number(ASTRAL_LIMITS.admin.routeMaxPathBytes) || !PATH.test(path)) return refuse('admin-route-invalid', routeId, 'a path is bounded and absolute')
  const methods = input['methods']
  if (!Array.isArray(methods) || methods.length === 0 || methods.length > MAX_METHODS) return refuse('admin-route-invalid', routeId, 'a route declares 1…' + String(MAX_METHODS) + ' methods')
  for (const method of methods) if (typeof method !== 'string' || !METHOD.has(method)) return refuse('admin-route-invalid', routeId, 'a method is a closed HTTP verb')
  if (input['surface'] !== 'operator') return refuse('admin-origin-required', routeId, 'the admin surface is the OPERATOR origin, never the app’s')
  if (typeof input['reauthRequired'] !== 'boolean') return refuse('admin-route-invalid', routeId, 're-auth is a boolean')
  if (typeof input['version'] !== 'number' || !Number.isSafeInteger(input['version']) || input['version'] < 1) return refuse('admin-route-invalid', routeId, 'a version is a positive integer')
  return input as unknown as AdminRouteRegistration
}

function readPanel(input: unknown): AstralAnswer<AdminPanelRegistration> {
  if (!isObject(input)) return refuse('admin-panel-invalid', 'panel', 'a panel registration is a record')
  const panelId = input['panelId']
  if (typeof panelId !== 'string' || !ID.test(panelId)) return refuse('admin-panel-invalid', String(panelId ?? '(none)').slice(0, 96), 'a panel id is a bounded name')
  const moduleName = input['moduleName']
  if (typeof moduleName !== 'string' || !MODULE.test(moduleName)) return refuse('admin-panel-invalid', panelId, 'a module name is lowercase and hyphen-separated')
  if (typeof input['routeId'] !== 'string' || typeof input['title'] !== 'string' || input['title'] === '' || input['title'].length > 256) {
    return refuse('admin-panel-invalid', panelId, 'a panel names its route and a bounded title')
  }
  if (input['surface'] !== 'operator') return refuse('admin-origin-required', panelId, 'the admin surface is the OPERATOR origin')
  if (typeof input['reauthRequired'] !== 'boolean') return refuse('admin-panel-invalid', panelId, 're-auth is a boolean')
  if (typeof input['version'] !== 'number' || !Number.isSafeInteger(input['version']) || input['version'] < 1) return refuse('admin-panel-invalid', panelId, 'a version is a positive integer')
  return input as unknown as AdminPanelRegistration
}

/** **ONE DISPATCH** — the IPC arm's own entry (`D-643`): the operator window asks for a route by path and method, and the
 *  answer is the route, its panel, or a named refusal. The three gates are the ones a cookie/CSRF transport would also carry:
 *  a principal (`admin-auth-required`), the admin role (`admin-forbidden`) and a FRESH re-authentication
 *  (`re-auth-required`, `auth.reauthFreshnessMs`). Nothing here reads a cookie: the transport is IPC. */
export interface AdminDispatchInput {
  readonly path: string
  readonly method: string
  readonly principalRef?: string
  readonly roles?: readonly string[]
  /** When the operator last proved itself, in ms; the freshness bound is the canonical one. */
  readonly reauthAt?: number
}

export interface AdminAuditRow {
  readonly operation: 'register-route' | 'unregister-route' | 'register-panel' | 'unregister-panel' | 'dispatch' | 'dispatch-refused'
  readonly outcome: 'committed' | 'refused'
  readonly principalRef: string
  readonly routeId?: string
  readonly panelId?: string
  readonly path?: string
  readonly method?: string
  readonly refusal?: RefusalName
  readonly at: number
}

export interface AdminRegistryOptions {
  readonly now?: () => number
  /** **ONE AUDIT SINK, INJECTED**: the composition hands `appendAuthAudit` here; a battery hands a recorder. */
  readonly audit?: (row: AdminAuditRow) => void
}

export interface AdminRegistry {
  readonly port: AdminRoutePanelPort
  routes(): readonly AdminRouteRegistration[]
  panels(): readonly AdminPanelRegistration[]
  /** The IPC arm's dispatch: the operator window's one call. */
  dispatch(input: AdminDispatchInput): AstralAnswer<{ readonly route: AdminRouteRegistration; readonly panel?: AdminPanelRegistration }>
}

export function createAdminRegistry(options: AdminRegistryOptions = {}): AdminRegistry {
  const now = options.now ?? (() => Date.now())
  const audit = options.audit ?? ((): void => undefined)
  const routes = new Map<string, AdminRouteRegistration>()
  const panels = new Map<string, AdminPanelRegistration>()

  const collision = (path: string, method: string, except?: string): AdminRouteRegistration | undefined =>
    [...routes.values()].find((route) => route.routeId !== except && route.path === path && route.methods.includes(method))

  const port: AdminRoutePanelPort = {
    async registerRoute(route) {
      const judged = readRoute(route)
      if ('status' in judged) return judged
      if (routes.has(judged.routeId)) return refuse('admin-route-collision', judged.routeId, 'a route already stands at that id')
      for (const method of judged.methods) {
        if (collision(judged.path, method) !== undefined) return refuse('admin-route-collision', `${judged.path} ${method}`, 'another route claims that path and method')
      }
      if (routes.size >= MAX_ROUTES) return refuse('admin-route-collision', judged.routeId, 'the route registry is at its bound')
      if ([...routes.values()].filter((entry) => entry.moduleName === judged.moduleName).length >= MAX_ROUTES_PER_MODULE) {
        return refuse('admin-route-collision', judged.moduleName, 'this module is at its route bound')
      }
      routes.set(judged.routeId, judged)
      return { registered: true, routeId: judged.routeId }
    },

    async unregisterRoute(routeId, moduleName) {
      const held = routes.get(routeId)
      if (held === undefined) return refuse('admin-route-unknown', routeId, 'no route stands at that id')
      if (held.moduleName !== moduleName) return refuse('admin-forbidden', routeId, 'a route is withdrawn by the module that declared it')
      routes.delete(routeId)
      for (const [id, panel] of panels) if (panel.routeId === routeId) panels.delete(id)
      return { unregistered: true }
    },

    async registerPanel(panel) {
      const judged = readPanel(panel)
      if ('status' in judged) return judged
      if (panels.has(judged.panelId)) return refuse('admin-panel-invalid', judged.panelId, 'a panel already stands at that id')
      if (!routes.has(judged.routeId)) return refuse('admin-route-unknown', judged.routeId, 'a panel names a route that stands')
      const route = routes.get(judged.routeId)!
      if (route.moduleName !== judged.moduleName) return refuse('admin-forbidden', judged.panelId, 'a panel belongs to the module that declared its route')
      if (panels.size >= MAX_PANELS) return refuse('admin-panel-invalid', judged.panelId, 'the panel registry is at its bound')
      if ([...panels.values()].filter((entry) => entry.moduleName === judged.moduleName).length >= MAX_PANELS_PER_MODULE) {
        return refuse('admin-panel-invalid', judged.moduleName, 'this module is at its panel bound')
      }
      panels.set(judged.panelId, judged)
      routes.set(route.routeId, { ...route, panelId: judged.panelId })
      return { registered: true, panelId: judged.panelId }
    },

    async unregisterPanel(panelId, moduleName) {
      const held = panels.get(panelId)
      if (held === undefined) return refuse('admin-panel-unknown', panelId, 'no panel stands at that id')
      if (held.moduleName !== moduleName) return refuse('admin-forbidden', panelId, 'a panel is withdrawn by the module that declared it')
      panels.delete(panelId)
      return { unregistered: true }
    },

    async listRegistrations() {
      return { routes: [...routes.values()], panels: [...panels.values()] }
    },

    async resolveRoute(path, method) {
      const held = [...routes.values()].find((route) => route.path === path && route.methods.includes(method))
      if (held === undefined) return refuse('admin-route-unknown', `${path} ${method}`, 'no route stands at that path and method')
      const panel = held.panelId === undefined ? undefined : panels.get(held.panelId)
      return { route: held, ...(panel === undefined ? {} : { panel }) }
    },

    async renderPanel(panelId, context) {
      const held = panels.get(panelId)
      if (held === undefined) return refuse('admin-panel-unknown', panelId, 'no panel stands at that id')
      if (typeof context?.principalRef !== 'string' || context.principalRef === '') return refuse('admin-auth-required', panelId, 'a panel is rendered for an authenticated operator')
      // **THE PANEL'S CHROME IS WRITTEN HERE, IN A CLOSED WRITER** (`D-644`): the title and the description as TEXT, escaped, and
      // no module-supplied HTML. A module's authored panel BODY is the renderer unit's to mount — until then this is the frame
      // the registry can honestly draw, and the module's own content is not smuggled in as markup.
      const escape = (text: string): string => text.replace(/&/gu, '&amp;').replace(/</gu, '&lt;').replace(/>/gu, '&gt;').replace(/"/gu, '&quot;').replace(/'/gu, '&#39;')
      const content = `<section class="provident-admin-panel" data-panel="${escape(held.panelId)}"><h2>${escape(held.title)}</h2>${typeof held.description === 'string' && held.description !== '' ? `<p>${escape(held.description)}</p>` : ''}</section>`
      return { panel: held, content }
    },
  }

  return {
    port,

    dispatch(input) {
      const at = now()
      const principal = typeof input.principalRef === 'string' && input.principalRef !== '' ? input.principalRef : null
      const auditRow = (outcome: 'committed' | 'refused', refusal?: RefusalName): void =>
        audit({ operation: outcome === 'committed' ? 'dispatch' : 'dispatch-refused', outcome, principalRef: principal ?? '(none)', path: input.path, method: input.method, ...(refusal === undefined ? {} : { refusal }), at })
      if (principal === null) {
        auditRow('refused', 'admin-auth-required')
        return refuse('admin-auth-required', String(input.path).slice(0, 256), 'the admin surface answers only an authenticated operator')
      }
      if (!Array.isArray(input.roles) || !input.roles.includes('admin')) {
        auditRow('refused', 'admin-forbidden')
        return refuse('admin-forbidden', principal, 'the admin surface answers the operator role')
      }
      if (typeof input.reauthAt !== 'number' || at - input.reauthAt > REAUTH_FRESH || input.reauthAt > at) {
        auditRow('refused', 're-auth-required')
        return refuse('re-auth-required', principal, 'the admin surface asks for a fresh re-authentication')
      }
      const route = [...routes.values()].find((entry) => entry.path === input.path && entry.methods.includes(input.method))
      if (route === undefined) {
        auditRow('refused', 'admin-route-unknown')
        return refuse('admin-route-unknown', `${input.path} ${input.method}`, 'no route stands at that path and method')
      }
      const panel = route.panelId === undefined ? undefined : panels.get(route.panelId)
      auditRow('committed')
      return { route, ...(panel === undefined ? {} : { panel }) }
    },

    routes: () => [...routes.values()],
    panels: () => [...panels.values()],
  }
}

/** The panel section bound is published beside the record: a later renderer reads it, and a registry that ignored it would be
 *  a second authority. */
export const ADMIN_PANEL_MAX_SECTIONS = MAX_SECTIONS
