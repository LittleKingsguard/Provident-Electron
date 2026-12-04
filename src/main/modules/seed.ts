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
import { isAbsolute, join, relative, resolve } from 'node:path'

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
  /** **THE DESCRIPTOR'S FRESH-PROFILE DISABLE** (`UR-06`, `D-448`): an optional writer the boot uses only when the
   *  profile is fresh. Absent is a fixture that cannot disable, and the seed still answers the names it would have. */
  readonly setDisabled?: (name: string, disabled: boolean) => void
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
  /** **THE NAMES THE DESCRIPTOR DISABLED ON THIS FRESH BOOT** (`UR-06`, `D-448`), in the descriptor's order. */
  readonly disabled: readonly string[]
}

/** **THE APP-OWNED DEPLOYMENT DESCRIPTOR** (`UR-06`, `D-448`): `app.modules.json` relative to the app root. It is
 *  deployment config, never a module capability. Absent is today's seed exactly. */
export interface AppModulesDescriptor {
  readonly schema: 'app-modules/1'
  readonly modulesDir: string
  readonly disable: readonly string[]
  readonly update: 'never' | 'on-change'
}

export interface AppCensus {
  readonly descriptor: AppModulesDescriptor
  /** The resolved directory the artifacts are read from: `<appRoot>/dist/modules` unless the descriptor names another. */
  readonly directory: string
  readonly refusals: readonly { readonly name: string; readonly reason: string }[]
}

const DEFAULT_MODULES_DIR = 'dist/modules'
const DEFAULT_DESCRIPTOR: AppModulesDescriptor = {
  schema: 'app-modules/1',
  modulesDir: DEFAULT_MODULES_DIR,
  disable: [],
  update: 'never',
}

/** **READ `app.modules.json` AND RESOLVE ITS DIRECTORY** (`UR-06`, `D-448`): a malformed descriptor is NAMED and the
 *  boot continues with today's default; a `modulesDir` outside the app root is `app-modules-path-refused` and the
 *  default directory is used. The schema is closed at `app-modules/1`, `update` at `never|on-change`, and `disable`
 *  at a list of non-empty strings. */
export function appCensusFrom(root: string): AppCensus {
  const fallback = (reason: string, subject: string): AppCensus => ({
    descriptor: DEFAULT_DESCRIPTOR,
    directory: resolve(root, DEFAULT_MODULES_DIR),
    refusals: [{ name: 'app.modules.json', reason: `${reason}:${subject}` }],
  })
  const path = join(root, 'app.modules.json')
  if (!existsSync(path)) return { descriptor: DEFAULT_DESCRIPTOR, directory: resolve(root, DEFAULT_MODULES_DIR), refusals: [] }
  let parsed: unknown
  try {
    parsed = JSON.parse(readFileSync(path, 'utf8'))
  } catch {
    return fallback('app-modules-malformed', 'unparsable')
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return fallback('app-modules-malformed', 'not-an-object')
  const held = parsed as { schema?: unknown; modulesDir?: unknown; disable?: unknown; update?: unknown }
  if (held.schema !== undefined && held.schema !== 'app-modules/1') return fallback('app-modules-malformed', 'schema')
  const modulesDir = held.modulesDir === undefined ? DEFAULT_MODULES_DIR : held.modulesDir
  if (typeof modulesDir !== 'string' || modulesDir.trim() === '') return fallback('app-modules-malformed', 'modulesDir')
  if (held.disable !== undefined) {
    if (!Array.isArray(held.disable) || held.disable.some((name) => typeof name !== 'string' || name === '')) {
      return fallback('app-modules-malformed', 'disable')
    }
  }
  const disable = (held.disable ?? []) as readonly string[]
  const update = held.update === undefined ? 'never' : held.update
  if (update !== 'never' && update !== 'on-change') return fallback('app-modules-malformed', 'update')
  const directory = isAbsolute(modulesDir) ? resolve(modulesDir) : resolve(root, modulesDir)
  const relation = relative(root, directory)
  if (relation === '' || relation.startsWith('..') || isAbsolute(relation)) {
    return fallback('app-modules-path-refused', modulesDir)
  }
  // **A PATH THAT IS A FILE IS NOT A MODULE DIRECTORY** (`D-448`): `readModuleArtifacts` would otherwise hand
  // `readdirSync` a file and take the boot down. It is the same named refusal as an outside-root path.
  try {
    if (existsSync(directory) && !statSync(directory).isDirectory()) return fallback('app-modules-path-refused', modulesDir)
  } catch {
    return fallback('app-modules-path-refused', modulesDir)
  }
  return {
    descriptor: { schema: 'app-modules/1', modulesDir, disable, update },
    directory,
    refusals: [],
  }
}

/** **SEED THE CENSUS**: an absent name is written; a standing row with the SAME version is skipped; a standing row with a
 *  DIFFERENT version is replaced; and an operator-disabled row is never touched (`D-16`, `D-352`). */
export interface SeedOptions {
  /** `never` is today's forward-only by-version skip; `on-change` also re-seeds an EQUAL version whose source differs. */
  readonly update?: 'never' | 'on-change'
  /** Shipped names the descriptor disables, on a FRESH profile only. */
  readonly disable?: readonly string[]
  /** True only when the profile held no module rows before this pass. */
  readonly fresh?: boolean
}

export function seedModuleCensus(store: SeedStore, artifacts: readonly ModuleArtifact[], options: SeedOptions = {}): SeedAnswer {
  const seeded: string[] = []
  const updated: string[] = []
  const skipped: string[] = []
  const refused: { name: string; reason: string }[] = []
  const onChange = options.update === 'on-change'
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
    const standing = store.get(artifact.name) as { readonly version?: unknown; readonly disabled?: unknown; readonly source?: unknown } | undefined
    if (standing !== undefined) {
      // **THE OPERATOR'S DISABLE WINS OVER ANY ARTIFACT** (`D-16`): a row the operator has disabled is never re-seeded
      // over, whatever the artifact says — the census is the operator's after the first boot (`D-326`'s own posture).
      if (standing.disabled === true) {
        skipped.push(artifact.name)
        continue
      }
      // **FORWARD ONLY** (`D-16`, `D-352`): an artifact seeds over a standing row only when its version is NEWER, or — under
      // `on-change` — when the version is EQUAL and the source differs. An OLDER version is an operator's newer install,
      // and the seed cannot downgrade it. `never` is the landed skip byte for byte.
      const standingVersion = typeof standing.version === 'string' ? standing.version : ''
      const newer = isNewerVersion(version, standingVersion)
      const changed = onChange && version === standingVersion && standing.source !== artifact.source
      if (!newer && !changed) {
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
  const disabled: string[] = []
  if (options.fresh === true && options.disable !== undefined && options.disable.length > 0) {
    const shipped = new Set(artifacts.map((artifact) => artifact.name))
    for (const name of options.disable) {
      if (!shipped.has(name)) continue
      const standing = store.get(name)
      if (standing === undefined || typeof store.setDisabled !== 'function') continue
      try {
        store.setDisabled(name, true)
        disabled.push(name)
      } catch {
        refused.push({ name, reason: 'disable-failed' })
      }
    }
  }
  return { seeded, updated, skipped, refused, disabled }
}

/** **THE ARTIFACTS ON DISK**: every `*.json` under `dir`, its base as the name. A missing directory is an empty set — a
 *  tree built before any module exists is lawful. */
export function readModuleArtifacts(dir: string): ModuleArtifact[] {
  if (!existsSync(dir)) return []
  // **A PATH THAT IS NOT A DIRECTORY IS THE SAME EMPTY SET AS AN ABSENT ONE** (`D-451`): the descriptor's path guard names
  // the refusal before this reader sees it, but a default `dist/modules` that is a file must not take `readdirSync` down.
  try {
    if (!statSync(dir).isDirectory()) return []
  } catch {
    return []
  }
  let files: string[]
  try {
    files = readdirSync(dir).sort()
  } catch {
    return []
  }
  const out: ModuleArtifact[] = []
  for (const file of files) {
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
