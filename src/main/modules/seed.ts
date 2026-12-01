// src/main/modules/seed.ts — **THE MODULE CENSUS'S SEED** (`S-26`'s shape (a), `D-326`, `S-28`'s subtraction route).
//
// WHAT THIS IS. `npm run build` emits one JSON manifest per module under `dist/modules/` (`scripts/build-modules.mjs`). This
// file turns those artifacts into CENSUS ROWS — the store rows `D-316`'s boot reads — so a fresh profile carries the shipped
// modules without an install call.
//
// **FORWARD-ONLY BY VERSION, AND THAT IS THE WHOLE CONTRACT** (`D-16`'s fix, `D-352`): a standing row the artifact does not
// out-version is `skipped`; a standing row whose artifact is NEWER is `updated` in place, so an edited module ships without
// a profile reset; and **a module the operator has disabled (a `disabled: true` row) is never touched**, whatever its
// artifact says. **THE SEED NEVER MOVES BACKWARD**: an operator's newer install is theirs, and the artifact cannot
// downgrade it — which is what `D-326`'s *"a module the operator … updated survives a restart"* still means.
// **A MALFORMED ARTIFACT IS NAMED AND NOT THROWN** (`D-105`): the boot continues with the rows it could admit.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

import type { ModuleCapabilities } from '../../shared/types.js'
import { isNewerVersion } from './resolver.js'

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
  /** A standing row whose artifact's version CHANGED, replaced in place (`D-16`, `D-352`). */
  readonly updated: readonly string[]
  readonly skipped: readonly string[]
  readonly refused: readonly { readonly name: string; readonly reason: string }[]
}

/** **SEED THE CENSUS**: an absent name is written; a standing row with the SAME version is skipped; a standing row with a
 *  DIFFERENT version is replaced; and an operator-disabled row is never touched (`D-16`, `D-352`). */
export function seedModuleCensus(store: SeedStore, artifacts: readonly ModuleArtifact[]): SeedAnswer {
  const seeded: string[] = []
  const updated: string[] = []
  const skipped: string[] = []
  const refused: { name: string; reason: string }[] = []
  for (const artifact of artifacts) {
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
    const standing = store.get(artifact.name) as { readonly version?: unknown; readonly disabled?: unknown } | undefined
    if (standing !== undefined) {
      // **THE OPERATOR'S DISABLE WINS OVER ANY ARTIFACT** (`D-16`): a row the operator has disabled is never re-seeded
      // over, whatever the artifact says — the census is the operator's after the first boot (`D-326`'s own posture).
      if (standing.disabled === true) {
        skipped.push(artifact.name)
        continue
      }
      // **FORWARD ONLY** (`D-16`, `D-352`): an artifact seeds over a standing row only when its version is NEWER. An equal
      // version is the same module (skip); an OLDER one is an operator's newer install, and the seed cannot downgrade it.
      if (!isNewerVersion(version, typeof standing.version === 'string' ? standing.version : '')) {
        skipped.push(artifact.name)
        continue
      }
    }
    try {
      store.put({ name: artifact.name, version, source: artifact.source, capabilities })
      if (standing === undefined) seeded.push(artifact.name)
      else updated.push(artifact.name)
    } catch (error) {
      refused.push({ name: artifact.name, reason: error instanceof Error ? error.message : String(error) })
    }
  }
  return { seeded, updated, skipped, refused }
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
