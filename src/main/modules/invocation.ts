// src/main/modules/invocation.ts — **THE PER-CALL INVOCATION REGISTER** (FR-FOUNDATION-01, D-21 Option A / D-27). The host mints
// one opaque handle per tool/action invocation from the authenticated caller (the MCP connection's roles/kind/transport or the
// window session's), hands it to the handler as its second argument, and deletes it at the handler's settle. A service request
// resolves the handle against this register and gets the claims only while the invocation is active and for the same module.
//
// **THE SYMBOL IS OPAQUE; THE MAP IS THE AUTHORITY.** A module cannot construct a registered handle, and a handle copied and
// passed after settle resolves to `null`. `randomBytes` makes the symbol's description unique in a log without carrying a
// secret; the register never leaves this process and is never serialized.
import { randomBytes } from 'node:crypto'

import type { HostInvocationContext, InvocationCaller, InvocationHandle } from '../../shared/module-contract.js'

interface Held {
  readonly context: HostInvocationContext
  readonly module: string
  settled: boolean
}

const REGISTER = new Map<InvocationHandle, Held>()

/** Mint one handle for one invocation of one module. The caller's claims are copied; the handle is the symbol. */
export function mintInvocation(caller: InvocationCaller, module: string): HostInvocationContext {
  const invocation: InvocationHandle = Symbol(`provident.invocation.${randomBytes(8).toString('hex')}`)
  const context: HostInvocationContext = { ...caller, invocation }
  REGISTER.set(invocation, { context, module, settled: false })
  return context
}

/** **THE SERVICE DOOR'S RESOLUTION**: the handle must be a live invocation of THIS module; a stale, foreign or unregistered
 *  handle answers `null` (the caller refuses by name). */
export function resolveInvocation(handle: unknown, module: string): HostInvocationContext | null {
  if (typeof handle !== 'symbol') return null
  const held = REGISTER.get(handle)
  if (held === undefined || held.settled || held.module !== module) return null
  return held.context
}

/** Discard one invocation at its handler's settle; every later resolution is a foreign handle. */
export function settleInvocation(invocation: InvocationHandle): void {
  const held = REGISTER.get(invocation)
  if (held === undefined) return
  held.settled = true
  REGISTER.delete(invocation)
}

/** The live count, for the tests' zero proof. */
export function activeInvocations(): number {
  return REGISTER.size
}
