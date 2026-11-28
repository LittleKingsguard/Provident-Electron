// src/main/modules/seed.ts — **THE MODULE CENSUS'S SEED** (`S-26`'s shape (a), `D-326`, `S-28`'s subtraction route).
//
// WHAT THIS IS. `npm run build` emits one JSON manifest per module under `dist/modules/` (`scripts/build-modules.mjs`). This
// file turns those artifacts into CENSUS ROWS — the store rows `D-316`'s boot reads — so a fresh profile carries the shipped
// modules without an install call, and a profile that already holds a row is left alone.
//
// **IDEMPOTENT BY NAME, AND THAT IS THE WHOLE CONTRACT**: a row that stands is `skipped`, never rewritten, so a module the
// operator has disabled (a `disabled: true` row) is not re-seeded over. **A MALFORMED ARTIFACT IS NAMED AND NOT THROWN**
// (`D-105`): the boot continues with the rows it could admit.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

import type { ModuleCapabilities } from '../../shared/types.js'

/** The two verbs the seeder needs, narrowed from the store's literal so a row can drive a fake. */
export interface SeedStore {
  readonly get: (name: string) => unknown
  readonly put: (record: {
    readonly name: string
    readonly version: string
    readonly source: string
    /** **THE CENSUS ROW CARRIES THE DECLARED SURFACE** (`S-8`): a seeded row without it is a module main's registry and
     *  the renderer's roster cannot read a pane, a group or a placeholder from — measured at `S-26`'s first boot, where
     *  the pane record was never minted. */
    readonly capabilities?: ModuleCapabilities
  }) => unknown
}

/** One built artifact: its name (the file's base) and the manifest text the loader will parse. */
export interface ModuleArtifact {
  readonly name: string
  readonly source: string
}

export interface SeedAnswer {
  readonly seeded: readonly string[]
  readonly skipped: readonly string[]
  readonly refused: readonly { readonly name: string; readonly reason: string }[]
}

/** **SEED THE CENSUS**: a name the store already holds is skipped; a name it does not is written as ONE row. */
export function seedModuleCensus(store: SeedStore, artifacts: readonly ModuleArtifact[]): SeedAnswer {
  const seeded: string[] = []
  const skipped: string[] = []
  const refused: { name: string; reason: string }[] = []
  for (const artifact of artifacts) {
    if (store.get(artifact.name) !== undefined) {
      skipped.push(artifact.name)
      continue
    }
    let version = '0.0.0'
    let capabilities: ModuleCapabilities | undefined
    try {
      const parsed: unknown = JSON.parse(artifact.source)
      if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
        refused.push({ name: artifact.name, reason: 'artifact-not-a-manifest' })
        continue
      }
      const held = (parsed as { version?: unknown }).version
      if (typeof held === 'string' && held !== '') version = held
      const surface = (parsed as { capabilities?: unknown }).capabilities
      if (surface !== null && typeof surface === 'object' && !Array.isArray(surface)) {
        capabilities = surface as ModuleCapabilities
      }
    } catch {
      refused.push({ name: artifact.name, reason: 'artifact-unparsable' })
      continue
    }
    try {
      store.put({ name: artifact.name, version, source: artifact.source, capabilities })
      seeded.push(artifact.name)
    } catch (error) {
      refused.push({ name: artifact.name, reason: error instanceof Error ? error.message : String(error) })
    }
  }
  return { seeded, skipped, refused }
}

/** **THE ARTIFACTS ON DISK**: every `*.json` under `dir`, its base as the name. A missing directory is an empty set — a
 *  tree built before any module exists is lawful. */
export function readModuleArtifacts(dir: string): ModuleArtifact[] {
  if (!existsSync(dir)) return []
  const out: ModuleArtifact[] = []
  for (const file of readdirSync(dir).sort()) {
    if (!file.endsWith('.json')) continue
    const path = join(dir, file)
    // **A DIRECTORY NAMED `*.json` IS NOT AN ARTIFACT** (measured: a bare read threw `EISDIR` on the boot's seed): only a
    // FILE is read, and a name that is a directory is skipped like any other non-artifact.
    try {
      if (!statSync(path).isFile()) continue
    } catch {
      continue
    }
    out.push({ name: file.slice(0, -'.json'.length), source: readFileSync(path, 'utf8') })
  }
  return out
}
