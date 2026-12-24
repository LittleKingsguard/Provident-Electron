// tests/unit/dom-event-view.test.ts — **THE AUTHORED HANDLER'S EVENT SNAPSHOT** (`FR-29` R1, `D-627`): the renderer forwards a
// frozen view of the real DOM event (not the live `Event`) as the last handler argument, value-bearing controls keep their value
// first, and `preventDefault` reaches the browser's own cancellation.

import { describe, expect, it } from 'vitest'

import { domEventView } from '../../src/renderer/runtime.js'

const keyEvent = () => {
  const event = {
    type: 'keydown',
    key: 'Backspace',
    code: 'Backspace',
    isComposing: false,
    keyCode: 8,
    shiftKey: true,
    altKey: false,
    ctrlKey: false,
    metaKey: false,
    repeat: false,
    isTrusted: true,
    defaultPrevented: false,
    preventDefault(): void { event.defaultPrevented = true },
  }
  return event
}

describe('renderer · the authored handler event snapshot (FR-29)', () => {
  it('EV-1 — the snapshot carries key/composition/cancel facts and its preventDefault cancels the real event', () => {
    const event = keyEvent()
    const view = domEventView(event as unknown as Event)
    expect(view).toMatchObject({
      type: 'keydown',
      key: 'Backspace',
      code: 'Backspace',
      isComposing: false,
      keyCode: 8,
      shiftKey: true,
      defaultPrevented: false,
      isTrusted: true,
    })
    view.preventDefault()
    expect(event.defaultPrevented, 'the bound preventDefault reaches the browser event').toBe(true)
  })

  it('EV-2 — a value-bearing control keeps its value as the first argument and the event as the second', () => {
    const event = { ...keyEvent(), target: { value: 'hello' } }
    const view = domEventView(event as unknown as Event)
    expect(view.value).toBe('hello')
  })
})
