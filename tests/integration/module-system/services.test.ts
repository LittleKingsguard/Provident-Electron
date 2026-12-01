// tests/integration/module-system/services.test.ts — **THE DECLARED SERVICE DOOR** (`C-17`, `D-350`): a module's manifest
// names the external services it may reach, and the host — not the module — resolves the endpoint, joins the path, bounds
// the answer, and aborts what a deactivate leaves in flight. UNMARKED and GATING (`D-40`).
//
// WHAT IS DRIVEN: the REAL `serviceTable` and `admitServices`, and one REAL `activate` over a stub host, against a REAL
// `node:http` server on 127.0.0.1 with an ephemeral port. No network beyond loopback, no live boot, no Electron.
//
// THE DESIGN INTENT, IN THE USER'S WORDS (`D-350`): *"a production app can be configured to connect/service entirely by a
// module change, without needing to make any direct change to the foundation app except for installing the appropriate
// module."* The rows below are that sentence's mechanics: the declaration is the allow-list, the host is the only one who
// resolves it, and every use has an inverse.
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'

import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'

import { activate, withdraw } from '../../../src/main/modules/activation.js'
import { admitServices } from '../../../src/main/modules/admission.js'
import { serviceTable } from '../../../src/main/modules/services.js'
import type { LoadedModule } from '../../../src/main/modules/loader.js'
import type { ModuleHost } from '../../../src/shared/module-contract.js'
import { SERVICE_METHODS } from '../../../src/shared/types.js'

let server: Server
let base = ''

beforeAll(async () => {
  server = createServer((request, response) => {
    if (request.url === '/ping') {
      response.writeHead(200, { 'content-type': 'text/plain' })
      response.end('ponk')
      return
    }
    if (request.url === '/echo' && request.method === 'POST') {
      const chunks: Buffer[] = []
      request.on('data', (chunk: Buffer) => chunks.push(chunk))
      request.on('end', () => {
        response.writeHead(201, { 'content-type': 'text/plain' })
        response.end(Buffer.concat(chunks).toString('utf8'))
      })
      return
    }
    if (request.url === '/redirect') {
      response.writeHead(302, { location: '/ping' })
      response.end()
      return
    }
    if (request.url === '/slow') {
      setTimeout(() => {
        response.writeHead(200, { 'content-type': 'text/plain' })
        response.end('late')
      }, 300)
      return
    }
    response.writeHead(404)
    response.end()
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})

afterAll(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()))
})

afterEach(() => {
  delete (globalThis as { __serviceDoor?: unknown }).__serviceDoor
})

const capabilitiesOf = (services: unknown): LoadedModule['manifest']['capabilities'] => ({ services } as never)
const tableOf = (services: unknown) => serviceTable(capabilitiesOf(services))
const one = (name: string, extra: Record<string, unknown> = {}) => [{ name, endpoint: base, ...extra }]

describe('module-system · the declared service door (`C-17`, `D-350`)', () => {
  it('SV-1 · A DECLARED SERVICE ANSWERS THROUGH THE HOST — the module names a service and a RELATIVE path, and the answer is the server’s', async () => {
    const table = tableOf(one('echo', { methods: ['GET', 'POST'] }))
    expect(table.names, 'the table resolves the manifest and nothing else').toEqual(['echo'])
    const ping = await table.handle('echo').request({ method: 'GET', path: '/ping' })
    expect(ping, 'a 2xx is an ANSWER: the host’s status and the body it landed').toEqual({ status: 'answered', code: 200, body: 'ponk' })
    const echoed = await table.handle('echo').request({ method: 'POST', path: '/echo', body: 'hello' })
    expect(echoed, 'the body crosses as text and the declaration’s second method is honoured').toEqual({ status: 'answered', code: 201, body: 'hello' })
  })

  it('SV-2 · THE DECLARATION IS THE METHOD ALLOW-LIST — a method it does not declare is refused BY NAME, and one outside the closed set is malformed', async () => {
    const table = tableOf(one('echo', { methods: ['GET'] }))
    const refused = await table.handle('echo').request({ method: 'DELETE', path: '/ping' })
    expect(refused.status, 'the declaration subtracted every method but GET').toBe('refused')
    if (refused.status !== 'refused') throw new Error('unreachable')
    expect(refused.reason, 'and the refusal names the rule').toBe('service-method-refused')
    expect(refused.subject, 'and its subject is service:method').toBe('echo:DELETE')
    const malformed = await table.handle('echo').request({ method: 'TRACE' as never, path: '/ping' })
    if (malformed.status !== 'refused') throw new Error('unreachable')
    expect(malformed.reason, 'a method outside the closed set is malformed, not merely undeclared').toBe('service-malformed')
    expect([...SERVICE_METHODS].sort(), 'the closed set is the one the contract declares').toEqual(['DELETE', 'GET', 'HEAD', 'PATCH', 'POST', 'PUT'])
  })

  it('SV-3 · A NAME THE MANIFEST DOES NOT CARRY IS `service-unknown` — the call can never compose a URL', async () => {
    const table = tableOf(one('echo'))
    const refused = await table.handle('other').request({ method: 'GET', path: '/ping' })
    if (refused.status !== 'refused') throw new Error('unreachable')
    expect(refused.reason).toBe('service-unknown')
    expect(refused.subject).toBe('other')
  })

  it('SV-4 · A PATH STAYS ON THE DECLARED ORIGIN — a host-spelled path and an absolute URL are both refused', async () => {
    const table = tableOf(one('echo'))
    for (const path of ['//127.0.0.1:1/x', 'http://elsewhere.example/x', 'https://elsewhere.example/x']) {
      const refused = await table.handle('echo').request({ method: 'GET', path })
      if (refused.status !== 'refused') throw new Error(`the path ${path} was admitted`)
      expect(refused.reason, `the path ${path} names another origin or climbs`).toBe('service-path-refused')
    }
  })

  it('SV-5 · THE HOST FOLLOWS NO REDIRECT — a 3xx is a refusal naming the redirect, never a second host', async () => {
    const table = tableOf(one('echo'))
    const refused = await table.handle('echo').request({ method: 'GET', path: '/redirect' })
    if (refused.status !== 'refused') throw new Error('unreachable')
    expect(refused.reason).toBe('service-unreachable')
    expect(refused.message, 'the sentence names the status it saw').toContain('302')
  })

  it('SV-6 · ADMISSION REFUSES A MALFORMED OR UNSAFE DECLARATION BY NAME — and a duplicate is ONE refusal', () => {
    const module = (services: unknown): LoadedModule => ({ manifest: { name: 'svc', version: '1.0.0', capabilities: capabilitiesOf(services) }, origin: 'source', text: 'function (ctx) { void ctx }' })
    const reason = (services: unknown): string => {
      const answer = admitServices(module(services))
      return answer.ok ? '(admitted)' : `${answer.reason}:${answer.subject}`
    }
    expect(reason(one('echo')), 'a sound declaration is admitted').toBe('(admitted)')
    expect(reason([{ endpoint: base }]), 'a name is required').toBe('service-malformed:(no name)')
    expect(reason(one('Bad.Name')), 'the name is the module’s namespace: lowercase, no dot').toBe('service-malformed:Bad.Name')
    expect(reason(one('echo', { endpoint: 'ftp://example' })), 'only http(s)').toBe('service-endpoint-refused:echo:ftp:')
    expect(reason(one('echo', { endpoint: 'not a url' })), 'the endpoint must parse').toBe('service-malformed:echo:endpoint')
    expect(reason(one('echo', { methods: ['OPTIONS'] })), 'the methods subtract from the closed set').toBe('service-malformed:echo:OPTIONS')
    expect(reason([...one('echo'), ...one('echo')]), 'a duplicate name is one refusal naming it').toBe('service-malformed:echo')
  })

  it('SV-7 · THE INVERSE ABORTS AN IN-FLIGHT REQUEST — a deactivate answers `service-aborted` rather than letting the call outlive its module', async () => {
    const table = tableOf(one('echo'))
    const pending = table.handle('echo').request({ method: 'GET', path: '/slow' })
    table.abort()
    const aborted = await pending
    if (aborted.status !== 'refused') throw new Error('unreachable')
    expect(aborted.reason, 'the request the module raised is aborted with it').toBe('service-aborted')
    const after = await table.handle('echo').request({ method: 'GET', path: '/ping' })
    if (after.status !== 'refused') throw new Error('unreachable')
    expect(after.reason, 'and a later call on the withdrawn table refuses before any egress').toBe('service-aborted')
  })

  it('SV-8 · THE ctx DOOR IS THE FIFTH MAIN KEY AND ITS HANDLE WORKS — activation builds the table, and `withdraw` runs its inverse', async () => {
    const host: ModuleHost = {
      store: {} as never,
      appVersion: () => '0.0.0',
      sendRegistration: () => undefined,
      log: () => undefined,
    }
    const module: LoadedModule = {
      manifest: {
        name: 'svc-door',
        version: '1.0.0',
        capabilities: capabilitiesOf(one('echo')),
        entry: 'function (ctx) { globalThis.__serviceDoor = ctx.service("echo") }',
      },
      origin: 'source',
      text: 'function (ctx) { globalThis.__serviceDoor = ctx.service("echo") }',
    }
    const made = activate(module, host)
    expect(made.ok, 'a module declaring a service activates').toBe(true)
    if (!made.ok) throw new Error('unreachable')
    const door = (globalThis as { __serviceDoor?: { request: (request: unknown) => Promise<unknown> } }).__serviceDoor
    expect(door, 'the ctx hands the declared service’s handle').toBeDefined()
    const answer = await door!.request({ method: 'GET', path: '/ping' })
    expect(answer, 'and the handle the entry holds is the working one').toEqual({ status: 'answered', code: 200, body: 'ponk' })
    expect(withdraw(made.record, host.store), 'the withdrawal runs no store verb and no failure').toEqual([])
    const after = await door!.request({ method: 'GET', path: '/ping' })
    expect((after as { status: string }).status, 'and the table it came from is aborted by that withdrawal').toBe('refused')
  })
})
