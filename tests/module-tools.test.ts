// strata:marked-file rework — pins today's module machinery; the storeroom rework replaces it whole (D-30)
// tests/module-tools.test.ts — RED tests for Unit U3 of the module.* extension
// system (docs/specs/module-import-proposal.md §2 ModuleManifest + §3
// import/versioning/update/list + §5 gating). This unit wires the module store
// (U2) into the MCP tool surface. The module.* tools are MAIN-process (the
// persisted node:fs store), so they are handled by `handleModuleTool` in
// mcp-server.ts, NOT routed to the renderer.
//
// These tests are RED because the module.* tool surface does NOT exist yet:
//   - `ModuleManifest` / `ModuleInstallResult` / `ModuleListResult` are not in
//     src/shared/types.ts
//   - `RpcMethod` lacks 'module.install' / 'module.update' / 'module.list'
//   - `handleModuleTool` does not exist in mcp-server.ts
//   - `ProvidentMcpServer.ALL_TOOLS` lacks the module.* tools
// The Implementer makes this file green with NO changes to these tests.
import { describe, it, expect, beforeAll } from 'vitest'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { installShim, mountEl } from '../src/shared/dom-shim.js'
import { demoEnvelope } from '../src/shared/demo-envelope.js'
import { Runtime } from '../src/renderer/runtime.js'
import { ProvidentMcpServer, handleModuleTool, type McpBackend, type ModuleStore } from '../src/main/mcp-server.js'
// THE FIXTURE IS THE CROSSING'S, NOT A FILE'S (2026-11-02, D-78's second clause / D-81): the rows
// arrive through `tests/module-registry-fixture.ts`, which builds the registry over
// `createSettingsSurface` — the same surface `src/main/main.ts` reads and commits — because
// `src/main/module-store.ts` and the `provident-modules.json` file it wrote are DELETED.
import { createModuleRegistry } from './module-registry-fixture.js'
import { SecurityGate } from '../src/main/security.js'
import type { ModuleManifest } from '../src/shared/types.js'

beforeAll(() => {
  installShim()
})

function freshDir(): string {
  return mkdtempSync(join(tmpdir(), 'provident-modtools-'))
}

function rmSyncSafe(dir: string): void {
  try {
    rmSync(dir, { recursive: true, force: true })
  } catch {
    // best-effort cleanup
  }
}

/** The module registry over a throwaway temp profile — the crossing's rows, at the shape
 *  `src/main/main.ts` composes them (`tests/module-registry-fixture.ts`). */
function storeWithDir(): { store: ModuleStore; dir: string } {
  const dir = freshDir()
  return { store: createModuleRegistry(dir), dir }
}

const SOURCE = `export const greeting = () => 'hello from the module'`

// ---- Manifest types (compile-time + runtime shape) -------------------------

describe('ModuleManifest type shape (§2)', () => {
  it('1. a full ModuleManifest object is constructible with the contract shape', () => {
    const manifest: ModuleManifest = {
      name: 'capture',
      version: '1.0.0',
      requires: { modules: [{ name: 'embed', versionRange: '>=0.2.0' }], app: '0.1.0' },
      capabilities: {
        tools: ['module:capture.screenshot'],
        hooks: ['after-render'],
        transforms: ['highlight'],
        listeners: [{ address: ['capture'], client: 'note' }],
        services: [{ name: 'wiki', endpoint: 'https://wiki.example/api', methods: ['GET'] }],
        placeholders: ['module-status'],
      },
      entry: SOURCE,
      client: 'function (ctx) { void ctx }',
      coeffects: { modules: [], panes: [], groups: [], placeholders: ['module-status'] },
    }
    expect(manifest.name).toBe('capture')
    expect(manifest.version).toBe('1.0.0')
    expect(manifest.capabilities.tools).toContain('module:capture.screenshot')
    expect(manifest.capabilities.hooks).toContain('after-render')
    expect(manifest.capabilities.transforms).toContain('highlight')
    expect(manifest.entry).toBe(SOURCE)
    // **ONE MANIFEST** (`D-18`, `D-351`): the name from `types.ts` carries `client`, `requires` and `coeffects` — the
    // legacy twin omitted all three, and a construction with them here would not have compiled against it.
    expect(manifest.client).toContain('function')
    expect(manifest.requires?.app).toBe('0.1.0')
    expect(manifest.coeffects?.placeholders).toEqual(['module-status'])
  })

  it('1b. a minimal pure-capability manifest (no entry and no retired members) is constructible', () => {
    const manifest: ModuleManifest = {
      name: 'embed',
      version: '0.2.0',
      capabilities: { hooks: ['after-render'] },
    }
    expect(manifest.entry).toBeUndefined()
    // THE RETIREMENT IS COMPILER-ENFORCED (`OWED-6`, `CH-78`, `D-309`): a literal carrying `needsCode` or `dependsOn`
    // no longer satisfies `ModuleManifest`, so this row's bite is `typecheck:tests` and not a runtime assertion.
  })
})

// ---- handleModuleTool: module.install ---------------------------------------

describe('handleModuleTool — module.install (§3)', () => {
  it('2b. the census row carries the WHOLE declared surface — listeners, services and placeholders too (`D-12a`)', () => {
    const { store } = storeWithDir()
    const source = JSON.stringify({
      name: 'surface',
      version: '1.0.0',
      capabilities: {
        tools: ['echo'],
        listeners: [{ address: ['surface'], main: 'function (a) { return a }', client: 'note' }],
        services: [{ name: 'wiki', endpoint: 'https://wiki.example/api', methods: ['GET', 'POST'] }],
        placeholders: ['module-status'],
      },
      entry: 'function (ctx) { void ctx }',
    })
    handleModuleTool(store, 'module.install', { name: 'surface', source, version: '1.0.0' })
    const listed = handleModuleTool(store, 'module.list', {}) as Array<{ name: string; capabilities?: { listeners?: unknown[]; services?: unknown[]; placeholders?: string[] } }>
    const held = listed.find((entry) => entry.name === 'surface')
    expect(held?.capabilities?.listeners, 'a listener declaration survives the census row').toHaveLength(1)
    expect(held?.capabilities?.services, 'and so does a service declaration').toEqual([{ name: 'wiki', endpoint: 'https://wiki.example/api', methods: ['GET', 'POST'] }])
    expect(held?.capabilities?.placeholders, 'and the placeholder ids').toEqual(['module-status'])
  })

  it('2. installs a module and persists it (a later module.list includes it)', () => {
    const { store, dir } = storeWithDir()
    try {
      const res = handleModuleTool(store, 'module.install', { name: 'capture', source: SOURCE, version: '1.0.0' }) as { status: string }
      expect(res.status).toBe('installed')
      const listed = handleModuleTool(store, 'module.list', {}) as Array<{ name: string; version: string; capabilities?: unknown }>
      const found = listed.find((m) => m.name === 'capture')
      expect(found).toBeDefined()
      expect(found?.version).toBe('1.0.0')
      expect(found?.capabilities).toBeDefined()
    } finally {
      rmSyncSafe(dir)
    }
  })

  it('3. same name+version is a no-op (idempotent, E-c1)', () => {
    const { store, dir } = storeWithDir()
    try {
      handleModuleTool(store, 'module.install', { name: 'capture', source: SOURCE, version: '1.0.0' })
      const res = handleModuleTool(store, 'module.install', { name: 'capture', source: SOURCE, version: '1.0.0' }) as { status: string }
      expect(res.status).toBe('no-op')
    } finally {
      rmSyncSafe(dir)
    }
  })

  it('4. same name + different version is rejected unless force:true (E-c1)', () => {
    const { store, dir } = storeWithDir()
    try {
      handleModuleTool(store, 'module.install', { name: 'capture', source: SOURCE, version: '1.0.0' })
      const rejected = handleModuleTool(store, 'module.install', { name: 'capture', source: SOURCE, version: '2.0.0' }) as { status: string }
      expect(rejected.status).toBe('rejected')
      const listed = handleModuleTool(store, 'module.list', {}) as Array<{ name: string; version: string }>
      expect(listed.find((m) => m.name === 'capture')?.version).toBe('1.0.0')
    } finally {
      rmSyncSafe(dir)
    }
  })

  it('4b. force:true replaces the module at the new version', () => {
    const { store, dir } = storeWithDir()
    try {
      handleModuleTool(store, 'module.install', { name: 'capture', source: SOURCE, version: '1.0.0' })
      const res = handleModuleTool(store, 'module.install', { name: 'capture', source: SOURCE, version: '2.0.0', force: true }) as { status: string }
      expect(res.status).toBe('installed')
      const listed = handleModuleTool(store, 'module.list', {}) as Array<{ name: string; version: string }>
      expect(listed.find((m) => m.name === 'capture')?.version).toBe('2.0.0')
    } finally {
      rmSyncSafe(dir)
    }
  })

  it('5. a malformed payload (missing name/source) is a clean error, never a crash', () => {
    const { store, dir } = storeWithDir()
    try {
      expect(() => handleModuleTool(store, 'module.install', {} as never)).toThrow()
      expect(() => handleModuleTool(store, 'module.install', { name: 'x' } as never)).toThrow()
      expect(() => handleModuleTool(store, 'module.install', { source: SOURCE } as never)).toThrow()
    } finally {
      rmSyncSafe(dir)
    }
  })
})

// ---- handleModuleTool: module.list ------------------------------------------

describe('handleModuleTool — module.list (§3)', () => {
  it('6. returns the installed modules with name + version + capabilities', () => {
    const { store, dir } = storeWithDir()
    try {
      handleModuleTool(store, 'module.install', { name: 'capture', source: SOURCE, version: '1.0.0' })
      handleModuleTool(store, 'module.install', { name: 'embed', source: SOURCE, version: '0.2.0' })
      const listed = handleModuleTool(store, 'module.list', {}) as Array<{ name: string; version: string; capabilities?: unknown }>
      expect(listed.length).toBe(2)
      const names = listed.map((m) => m.name).sort()
      expect(names).toEqual(['capture', 'embed'])
      for (const m of listed) {
        expect(typeof m.name).toBe('string')
        expect(typeof m.version).toBe('string')
        expect(m.capabilities).toBeDefined()
      }
    } finally {
      rmSyncSafe(dir)
    }
  })
})

// ---- handleModuleTool: module.update -----------------------------------------

describe('handleModuleTool — module.update (§3)', () => {
  it('7. updates a module version/source; module.list reflects the new version', () => {
    const { store, dir } = storeWithDir()
    try {
      handleModuleTool(store, 'module.install', { name: 'capture', source: SOURCE, version: '1.0.0' })
      const res = handleModuleTool(store, 'module.update', { name: 'capture', source: SOURCE, version: '2.0.0' }) as { status: string }
      expect(res.status).toBe('updated')
      const listed = handleModuleTool(store, 'module.list', {}) as Array<{ name: string; version: string }>
      expect(listed.find((m) => m.name === 'capture')?.version).toBe('2.0.0')
    } finally {
      rmSyncSafe(dir)
    }
  })
})

// ---- MCP registration + gating (J6-style) -----------------------------------

describe('MCP registration + gating (§5)', () => {
  it('8. module.install / module.update / module.list are in ALL_TOOLS', () => {
    expect(ProvidentMcpServer.ALL_TOOLS).toContain('module.install')
    expect(ProvidentMcpServer.ALL_TOOLS).toContain('module.update')
    expect(ProvidentMcpServer.ALL_TOOLS).toContain('module.list')
  })

  it('9. default gate excludes module.* tools; module.list allowed after module granted', () => {
    const backend: McpBackend = { invoke: async () => ({}) }
    const server = new ProvidentMcpServer({ backend, transport: 'stdio', gate: new SecurityGate() })
    expect(server.allowedToolNames()).not.toContain('module.install')
    expect(server.allowedToolNames()).not.toContain('module.update')
    expect(server.allowedToolNames()).not.toContain('module.list')
  })

  it('9b. after applyGatePatch({groups:["module"]}), module.list IS allowed', () => {
    const backend: McpBackend = { invoke: async () => ({}) }
    const server = new ProvidentMcpServer({ backend, transport: 'stdio', gate: new SecurityGate() })
    server.applyGatePatch({ groups: ['module'] })
    expect(server.allowedToolNames()).toContain('module.list')
  })

  it('9c. module.install/update require module AND code (module-only does NOT allow them)', () => {
    const backend: McpBackend = { invoke: async () => ({}) }
    const server = new ProvidentMcpServer({ backend, transport: 'stdio', gate: new SecurityGate() })
    server.applyGatePatch({ groups: ['module'] })
    expect(server.allowedToolNames()).toContain('module.list')
    expect(server.allowedToolNames()).not.toContain('module.install')
    expect(server.allowedToolNames()).not.toContain('module.update')
  })

  it('9d. with module AND code granted, install/update/list are all allowed', () => {
    const backend: McpBackend = { invoke: async () => ({}) }
    const server = new ProvidentMcpServer({ backend, transport: 'stdio', gate: new SecurityGate() })
    server.applyGatePatch({ groups: ['module', 'code'] })
    expect(server.allowedToolNames()).toContain('module.install')
    expect(server.allowedToolNames()).toContain('module.update')
    expect(server.allowedToolNames()).toContain('module.list')
  })

  it('9e. disabling code re-gates module.install/update (F1 adversarial fix)', () => {
    const backend: McpBackend = { invoke: async () => ({}) }
    const server = new ProvidentMcpServer({ backend, transport: 'stdio', gate: new SecurityGate() })
    server.applyGatePatch({ groups: ['module', 'code'] })
    expect(server.allowedToolNames()).toContain('module.install')
    // disable code — module.install/update must drop out (two-gate), module.list stays
    server.applyGatePatch({ disable: ['code'] })
    expect(server.allowedToolNames()).not.toContain('module.install')
    expect(server.allowedToolNames()).not.toContain('module.update')
    expect(server.allowedToolNames()).toContain('module.list')
  })
})
