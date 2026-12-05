// src/main/modules/handles.ts — the MAIN side's two spellings, and nothing else (`D-310`).
//
// ONE HANDLE PER DECLARATION, composed from the contract's `moduleHandle` and from nowhere else: no
// counter, no random id, no store-minted handle, no collision with a constraint id (`C-3`, `D-310`).
// `toolName` is the PUBLISHED name and is never minted here (`L2` §4 vs §11).
import { moduleHandle, type RegistrationFrame } from '../../shared/module-contract.js'
import type { ModuleManifest } from '../../shared/types.js'

/** The key ONE declaration is held under: its address, written once and read by every side. */
export function addressKey(address: readonly string[]): string {
  return address.join('/')
}

/** The declaration's ONE handle — the store's own identity for the entry it holds (`C-3`), and the SAME
 *  identity the realm's `onDelivery` mints: **client-keyed when the declaration names a client half, address-keyed
 *  otherwise**, so a declaration's two halves never carry two handles (`C-3`, `D-307`). */
export function listenerHandle(module: string, declaration: { readonly address: readonly string[]; readonly client?: string }): string {
  return moduleHandle(module, declaration.client ?? addressKey(declaration.address))
}

/** **THE ONE REGISTRATION FRAME** (Stage 0, `D-369`): the client source, the declared listeners' policies under their
 *  OWN handles, and the two admitted declaration sets. **A module with no client source sends none** — the frame is the
 *  client half's, and a clientless module's rows stay main-side (the census) until Stage 1's registry. The frame's
 *  extra members are READ BY NOTHING YET; the executor sends the same frame from the boot path and the no-op path so
 *  there is one composition and no second spelling (`D-129`). */
export function registrationFrame(manifest: ModuleManifest): RegistrationFrame | null {
  const client = manifest.client
  if (typeof client !== 'string' || client === '') return null
  const capabilities = manifest.capabilities ?? {}
  const policies = (capabilities.listeners ?? []).flatMap((declaration) =>
    declaration.policy === undefined
      ? []
      : [{ handle: listenerHandle(manifest.name, declaration), policy: declaration.policy }])
  const constraints = capabilities.constraints ?? []
  const requests = capabilities.requests ?? []
  const tools = capabilities.tools ?? []
  // **THE DECLARED STORE ROOTS RIDE THE FRAME** (`D-466`): the realm scopes a module's store constraints to its own data,
  // and a declared family root is that ownership before the module's first write.
  const familyRoots = (capabilities.families ?? []).map((family) => [family.root])
  const addresses = capabilities.addresses ?? []
  return {
    module: manifest.name,
    client,
    // **THE MENUS SLOT GATE'S FACTS** (`UR-04`'s replacement, `D-449`): the module's own bare tools and its `requires`
    // ride the SAME frame, so the realm can admit a `menus` slot contribution only from a module that requires `menus`
    // and only for its own declared tools.
    ...(tools.length === 0 ? {} : { tools }),
    ...(manifest.requires === undefined ? {} : { requires: manifest.requires }),
    ...(policies.length === 0 ? {} : { policies }),
    ...(constraints.length === 0 ? {} : { constraints }),
    ...(requests.length === 0 ? {} : { requests }),
    ...(familyRoots.length === 0 ? {} : { familyRoots }),
    ...(addresses.length === 0 ? {} : { addresses }),
  }
}
