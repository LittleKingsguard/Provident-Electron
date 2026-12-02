// src/shared/placeholders.ts — **THE FOUNDATION'S FOUR PLACEHOLDER IDS, DECLARED ONCE AND READ BY BOTH REALMS** (`D-12b`
// closed, `D-363`). The four authored live regions are the foundation's contribution to the placeholder domain; they lived
// in `src/renderer/secure-panels.ts` alone, so the main-side registry's foundation had none and the module-system's census
// could not see the ids it admits. The list is a value here; `secure-panels` re-exports it for the overlay's own surface.

/** **A FIFTH IS A FOUNDATION EDIT, NOT A PUSH** (`C-4`, `S-10`, `ASM-SP-3`/`ASM-SP-4`): a module may only ADD CHILDREN
 *  under one of these at `S-21`'s composition point, never redefine the id. */
export const FOUNDATION_PLACEHOLDER_IDS: readonly string[] = [
  'security-status',
  'status',
  'module-status',
  'module-list',
]
