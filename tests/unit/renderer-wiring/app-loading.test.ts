// tests/unit/renderer-wiring/app-loading.test.ts — **THE LOADING INDICATOR'S TIMING** (`D-497`): the foundation's activity
// counter, not a module's toggles, shows the module-configured indicator after a delay, keeps it up for its minimum, and
// fades it. The state machine is pure over its paint callback and injected scheduler; these rows drive it under fake timers.
import { afterEach, describe, expect, it, vi } from 'vitest'

import { APP_LOADING_DEFAULTS, createAppLoading, type AppLoadingPaint } from '../../../src/renderer/app-loading.js'
import { createSpaceLoading, type SpaceLoadingPaint } from '../../../src/renderer/space-loading.js'
import { appAnimationRefusal } from '../../../src/shared/app-branding.js'

const setup = (config: Parameters<ReturnType<typeof createAppLoading>['configure']>[0] = { label: 'Loading', delayMs: 150, minVisibleMs: 400, fadeMs: 200 }) => {
  vi.useFakeTimers()
  const paints: AppLoadingPaint[] = []
  let clock = 0
  const loading = createAppLoading({
    paint: (state) => paints.push(state),
    now: () => clock,
    schedule: (fn, ms) => setTimeout(fn, ms),
    cancel: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
  })
  loading.configure(config)
  const advance = (ms: number): void => { clock += ms; vi.advanceTimersByTime(ms) }
  return { loading, paints, advance }
}

afterEach(() => { vi.useRealTimers() })

describe('D-497 · the loading indicator state machine', () => {
  it('AL-1 — a fast turn never shows: the delay is a gate, and an end before it paints nothing', () => {
    const { loading, paints, advance } = setup()
    loading.begin()
    loading.end()
    advance(APP_LOADING_DEFAULTS.delayMs + 10)
    expect(paints, 'the indicator never painted').toEqual([])
  })

  it('AL-2 — sustained work shows after the delay, and the minimum visible time outlives the work', () => {
    const { loading, paints, advance } = setup()
    loading.begin()
    advance(APP_LOADING_DEFAULTS.delayMs - 1)
    expect(paints, 'not before the delay').toEqual([])
    advance(1)
    expect(paints.at(-1), 'shown with the module label and fade').toEqual({ visible: true, label: 'Loading', fadeMs: 200 })
    loading.end()
    advance(APP_LOADING_DEFAULTS.minVisibleMs - 1)
    expect(paints.filter((p) => !p.visible), 'still visible through the minimum').toEqual([])
    advance(1)
    expect(paints.at(-1), 'then the fade-out state').toEqual({ visible: false, label: 'Loading', fadeMs: 200 })
  })

  it('AL-3 — a second work unit keeps the count up; `configure(null)` hides immediately and disables', () => {
    const { loading, paints, advance } = setup()
    loading.begin()
    advance(APP_LOADING_DEFAULTS.delayMs)
    loading.begin()
    loading.end()
    advance(10)
    expect(paints.filter((p) => !p.visible), 'one unit still in flight keeps it visible').toEqual([])
    loading.configure(null)
    expect(paints.at(-1), 'a withdrawn branding hides at once').toEqual({ visible: false, label: 'Loading', fadeMs: 200 })
    loading.begin()
    advance(10_000)
    expect(paints.filter((p) => p.visible)).toHaveLength(1)
  })

  it('AL-4 — a zero-delay configuration shows on the first begin; zero minimum fades on the end turn', () => {
    const { loading, paints, advance } = setup({ label: '', delayMs: 0, minVisibleMs: 0, fadeMs: 50 })
    loading.begin()
    expect(paints.at(-1), 'zero delay shows immediately').toEqual({ visible: true, label: '', fadeMs: 50 })
    loading.end()
    expect(paints.at(-1), 'zero minimum fades on the end turn').toEqual({ visible: false, label: '', fadeMs: 50 })
    advance(50)
  })
})


describe('D-498 · the loading animation shorthand\'s grammar', () => {
  it('AN-1 — a shorthand the ring can take is admitted; a second declaration is not', () => {
    expect(appAnimationRefusal('brand-pulse 1.2s ease-in-out infinite')).toBeNull()
    expect(appAnimationRefusal('spin 800ms steps(8, end) infinite')).toBeNull()
    expect(appAnimationRefusal('none')).toBeNull()
    expect(appAnimationRefusal('url(x) 1s linear')).toBe('animation:external')
    expect(appAnimationRefusal('spin 1s; display:none')).toBe('animation:syntax')
    expect(appAnimationRefusal('spin 1s } #app-name { display:none')).toBe('animation:syntax')
    expect(appAnimationRefusal('spin 1s\nlinear')).toBe('animation:syntax')
    expect(appAnimationRefusal('')).toBe('animation:empty')
    expect(appAnimationRefusal('x'.repeat(201))).toBe('animation:size')
    expect(appAnimationRefusal(7)).toBe('animation')
  })
})


const setupSpace = (config = { delayMs: APP_LOADING_DEFAULTS.delayMs, minVisibleMs: APP_LOADING_DEFAULTS.minVisibleMs }) => {
  vi.useFakeTimers()
  const paints: SpaceLoadingPaint[] = []
  let clock = 0
  const loading = createSpaceLoading({
    paint: (state) => paints.push(state),
    now: () => clock,
    schedule: (fn, ms) => setTimeout(fn, ms),
    cancel: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
  })
  loading.configure(config)
  /** Synchronous work: the clock moves, the timer queue does not. */
  const work = (ms: number): void => { clock += ms }
  /** An awaited turn: both the clock and the timer queue move. */
  const wait = (ms: number): void => { clock += ms; vi.advanceTimersByTime(ms) }
  return { loading, paints, work, wait }
}

describe('D-499 · the per-space loading state machine', () => {
  it('SL-1 — a fast apply marks nothing; the delay is a measured gate, not a race', () => {
    const { loading, paints, work, wait } = setupSpace()
    loading.begin('body-a')
    work(APP_LOADING_DEFAULTS.delayMs - 1)
    loading.end('body-a')
    wait(2_000)
    expect(paints, 'a sub-delay apply paints no mark').toEqual([])
  })

  it('SL-2 — a slow synchronous apply shows the mark after the block, for the minimum visible time', () => {
    const { loading, paints, work, wait } = setupSpace()
    loading.begin('body-a')
    work(APP_LOADING_DEFAULTS.delayMs + 50)
    expect(paints, 'nothing paints while the synchronous block runs').toEqual([])
    loading.end('body-a')
    expect(paints, 'the slow apply marks its own target').toEqual([{ targetId: 'body-a', loading: true }])
    wait(APP_LOADING_DEFAULTS.minVisibleMs - 1)
    expect(paints.filter((paint) => !paint.loading), 'still marked through the minimum').toEqual([])
    wait(1)
    expect(paints.at(-1), 'then the mark is withdrawn').toEqual({ targetId: 'body-a', loading: false })
  })

  it('SL-3 — an awaited apply shows at the delay and keeps the minimum from the show', () => {
    const { loading, paints, wait } = setupSpace()
    loading.begin('body-a')
    wait(APP_LOADING_DEFAULTS.delayMs)
    expect(paints, 'the delay timer shows mid-wait').toEqual([{ targetId: 'body-a', loading: true }])
    loading.end('body-a')
    wait(APP_LOADING_DEFAULTS.minVisibleMs)
    expect(paints.at(-1), 'and the minimum runs from the show, not the end').toEqual({ targetId: 'body-a', loading: false })
  })

  it('SL-4 — overlapping applies keep one count; withdraw takes every mark back', () => {
    const { loading, paints, work, wait } = setupSpace()
    loading.begin('body-a')
    loading.begin('body-a')
    work(200)
    loading.end('body-a')
    expect(paints, 'one apply still in flight defers the decision').toEqual([])
    loading.end('body-a')
    expect(paints.at(-1)).toEqual({ targetId: 'body-a', loading: true })
    loading.configure(null)
    expect(paints.at(-1), 'a withdrawn branding clears the mark at once').toEqual({ targetId: 'body-a', loading: false })
    loading.begin('body-a')
    wait(2_000)
    expect(paints.filter((paint) => paint.loading), 'and a disabled controller ignores new work').toHaveLength(1)
  })

  it('SL-5 — marks are per target: a slow pane does not mark a fast one', () => {
    const { loading, paints, work, wait } = setupSpace()
    loading.begin('body-a')
    work(200)
    loading.begin('body-b')
    work(10)
    loading.end('body-b')
    loading.end('body-a')
    expect(paints, 'only the slow target is marked').toEqual([{ targetId: 'body-a', loading: true }])
    wait(APP_LOADING_DEFAULTS.minVisibleMs)
    expect(paints.at(-1)).toEqual({ targetId: 'body-a', loading: false })
  })
})
