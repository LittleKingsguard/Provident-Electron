// tests/main-quit.test.ts — **THE UNHOOKED EXIT STOPS THE CHILDREN FIRST** (`D-605`, FR-27 §2): `app.exit` runs neither
// `before-quit` nor `will-quit`, so the stdio client-close arms and the fatal catch route through one helper that awaits
// `stopAllServices` and then exits — once, even when the stop rejects. The row drives the helper with a recording double;
// the wiring at the two call sites is the one line `src/main/main.ts` carries and is not re-implemented here.
//
// UNMARKED AND GATING (`D-30`, `D-40`): this row was authored after the rework sweep and states an exchange at a process
// boundary — the order a process ends in.

import { readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

import { createStopThenExit } from '../src/main/quit.js'

const tick = (): Promise<void> => new Promise((resolve) => { setTimeout(resolve, 0) })

describe('main-quit · the unhooked exit runs the service inverse first (D-605)', () => {
  it('QT-1 — stopAll is awaited, then the exit runs once with the code; a second call is a no-op', async () => {
    const order: string[] = []
    const hold: { settle: (() => void) | null } = { settle: null }
    const stopAll = (): Promise<void> => {
      order.push('stop')
      return new Promise<void>((resolve) => { hold.settle = resolve })
    }
    const stopThenExit = createStopThenExit(stopAll, (code) => { order.push(`exit:${String(code)}`) })

    stopThenExit(0)
    stopThenExit(1)
    expect(order, 'the stop is started once, and no exit has run before it settles').toEqual(['stop'])
    expect(hold.settle, 'the stop promise must be the one the helper waits on').not.toBe(null)
    hold.settle?.()
    await tick()
    expect(order, 'the exit runs after the stop, with the FIRST call’s code').toEqual(['stop', 'exit:0'])
    stopThenExit(1)
    await tick()
    expect(order, 'a later call does not exit a second time').toEqual(['stop', 'exit:0'])
  })

  it('QT-2 — a stop that REJECTS still exits: a failing shutdown never wedges the process it was asked to end', async () => {
    const exits: number[] = []
    const stopThenExit = createStopThenExit(() => Promise.reject(new Error('stop failed')), (code) => { exits.push(code) })
    stopThenExit(7)
    await tick()
    await tick()
    expect(exits).toEqual([7])
  })

  it('QT-3 — the two unhooked call sites USE the helper: the stdio arms and the fatal catch, with no bare `app.exit` beside them', () => {
    const text = readFileSync(new URL('../src/main/main.ts', import.meta.url), 'utf8')
    const stdio = /if \(transport === 'stdio'\) \{[\s\S]*?\n {2}\}/u.exec(text)?.[0] ?? ''
    expect(stdio, 'the stdio block must stand in `main.ts` for its arms to be read').not.toBe('')
    expect(stdio.match(/stopServicesThenExit\(0\)/gu) ?? [], 'both the end and the error arm call the helper').toHaveLength(2)
    expect(stdio, 'neither stdio arm may call `app.exit` directly').not.toContain('app.exit(')
    expect(text, 'the fatal catch takes the same helper with a non-zero code').toContain('stopServicesThenExit(1)')
    expect(text, 'the helper is the one `src/main/quit.ts` exports').toContain("from './quit.js'")
  })
})
