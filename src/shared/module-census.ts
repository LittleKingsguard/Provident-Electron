// src/main/modules/census.ts — **THE MODULE CENSUS'S TWO DERIVED VALUES** (FR-20 P1; `D-538`).
//
// The boot prints one machine-readable line —
//   [provident-census] root=… dir=… descriptor=… modules=n digest=…
// — and `scripts/compose-runtime.mjs` writes the same readings into `runtime/assembly.json` so a
// deployment can diff the boot against the tree it just composed. The digest and the version map
// live HERE, in the main process's own graph, and the script carries a copy pinned to this one by
// `tests/unit/compose-runtime.test.ts` (a script cannot import a bundled TS module, so the test is
// what keeps the two readings equal).
//
// `appRootOf` is the depth assertion FR-20 P1 asks for: the bundle's two-level root, normalized
// (`fileURLToPath` keeps a trailing slash on a directory URL), so `dist/main/main.mjs` and
// `runtime/main/main.mjs` both resolve the SAME package root. A wrong depth would silently read
// `dist/modules` or nothing; the boot now names a root that carries no `package.json`.
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

/** The two members the digest reads: the artifact's base name and its manifest text. Structural, so
 *  `readModuleArtifacts`' `ModuleArtifact` satisfies it without an import cycle. */
export interface CensusArtifact {
  readonly name: string
  readonly source: string
}

/** **THE APP ROOT, FROM THE BUNDLE'S OWN URL** (FR-20 P1): two directories above the entry artifact.
 *  `fileURLToPath` preserves a directory URL's trailing separator, so the answer is normalized to
 *  the absolute path a `join`/`resolve` consumer expects. */
export function appRootOf(moduleUrl: string): string {
  return resolve(fileURLToPath(new URL('../../', moduleUrl)))
}

/** **THE ROOT ASSERTION'S OWN PROBE**, kept here so `src/main/main.ts` imports no `node:fs` (the retirement
 *  battery pins that file's `node:fs` surface to nothing). */
export function rootCarriesPackage(root: string): boolean {
  return existsSync(join(root, 'package.json'))
}

/** The artifacts in a stable order (name, then source) so the digest is independent of `readdir`. */
function ordered(artifacts: readonly CensusArtifact[]): CensusArtifact[] {
  return [...artifacts].sort((left, right) => (left.name < right.name ? -1 : left.name > right.name ? 1 : 0))
}

/** The SHA-256 of one artifact's manifest text, first eight hex characters — the `sha8` the assembly names. */
export function artifactSha8(artifact: CensusArtifact): string {
  return createHash('sha256').update(artifact.source).digest('hex').slice(0, 8)
}

/** **THE CENSUS'S ONE DIGEST**: sorted `name \0 sha256(source) \n` over every artifact. Two trees with
 *  the same artifacts in any readdir order answer the same value; one changed manifest changes it. */
export function moduleCensusDigest(artifacts: readonly CensusArtifact[]): string {
  const hash = createHash('sha256')
  for (const artifact of ordered(artifacts)) {
    hash.update(artifact.name)
    hash.update('\0')
    hash.update(createHash('sha256').update(artifact.source).digest('hex'))
    hash.update('\n')
  }
  return hash.digest('hex')
}

/** The assembly's `modules` map: `{name: "version:sha8"}`. A manifest that does not parse, or carries no
 *  string `version`, is named `?` rather than refusing the boot — the loader names the malformed artifact
 *  separately (`D-105`). */
export function moduleCensusModules(artifacts: readonly CensusArtifact[]): Record<string, string> {
  const out: Record<string, string> = {}
  for (const artifact of ordered(artifacts)) {
    let version = '?'
    try {
      const parsed = JSON.parse(artifact.source) as { version?: unknown }
      if (typeof parsed?.version === 'string') version = parsed.version
    } catch {
      /* the loader refuses the malformed artifact by name; the census still names the file */
    }
    out[artifact.name] = `${version}:${artifactSha8(artifact)}`
  }
  return out
}
