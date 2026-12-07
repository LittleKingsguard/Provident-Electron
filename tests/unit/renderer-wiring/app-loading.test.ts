// tests/unit/renderer-wiring/app-loading.test.ts — **THE LOADING INDICATOR'S TIMING** (`D-497`): the foundation's activity
// counter, not a module's toggles, shows the module-configured indicator after a delay, keeps it up for its minimum, and
// fades it. The state machine is pure over its paint callback and injected scheduler; these rows drive it under fake timers.
import { afterEach, describe, expect, it, vi } from 'vitest'

import { APP_LOADING_DEFAULTS, createAppLoading, type AppLoadingPaint } from '../../../src/renderer/app-loading.js'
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
