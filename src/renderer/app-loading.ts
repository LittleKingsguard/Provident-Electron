// src/renderer/app-loading.ts — **THE LOADING INDICATOR'S ONE STATE MACHINE** (`D-497`). The foundation's activity counter
// (`begin`/`end`) drives a module-configured indicator: show after `delayMs` of sustained activity (a fast turn must not
// flicker), keep it visible at least `minVisibleMs`, then fade over `fadeMs`. The module supplies the label and timings
// through `capabilities.app.loading`; it never toggles the indicator itself. The paint callback is the renderer's (one
// `state-slice` on `#app-loading`); this module knows no DOM, no runtime and no timer implementation beyond the injected
// scheduler, so the state machine is driveable under fake timers.
import type { ModuleLoadingDeclaration } from '../shared/types.js'

export interface AppLoadingConfig {
  readonly label?: string
  readonly delayMs?: number
  readonly minVisibleMs?: number
  readonly fadeMs?: number
}

export interface AppLoadingPaint {
  readonly visible: boolean
  readonly label: string
  readonly fadeMs: number
}

export interface AppLoadingOptions {
  /** One paint per state change; the renderer writes `#app-loading`'s style/content here. A throw is contained. */
  readonly paint: (state: AppLoadingPaint) => void
  /** The timer primitives; absent is `setTimeout`/`clearTimeout` (the browser's own). Tests inject fake ones. */
  readonly schedule?: (fn: () => void, ms: number) => unknown
  readonly cancel?: (handle: unknown) => void
  readonly now?: () => number
}

export interface AppLoading {
  /** Install a module's configuration, or `null` to disable and reset the indicator. */
  configure(config: ModuleLoadingDeclaration | null): void
  /** One unit of renderer activity started; paired with exactly one `end`. */
  begin(): void
  end(): void
  /** Drop timers/config; the indicator is left hidden. */
  dispose(): void
}

/** The declared defaults: a short delay so a fast turn never flashes, a comfortable minimum, and a short fade. */
export const APP_LOADING_DEFAULTS = { delayMs: 150, minVisibleMs: 400, fadeMs: 200 } as const

interface ActiveConfig {
  readonly label: string
  readonly delayMs: number
  readonly minVisibleMs: number
  readonly fadeMs: number
}

const configOf = (config: ModuleLoadingDeclaration): ActiveConfig => ({
  label: typeof config.label === 'string' ? config.label : '',
  delayMs: typeof config.delayMs === 'number' ? config.delayMs : APP_LOADING_DEFAULTS.delayMs,
  minVisibleMs: typeof config.minVisibleMs === 'number' ? config.minVisibleMs : APP_LOADING_DEFAULTS.minVisibleMs,
  fadeMs: typeof config.fadeMs === 'number' ? config.fadeMs : APP_LOADING_DEFAULTS.fadeMs,
})

export function createAppLoading(options: AppLoadingOptions): AppLoading {
  const schedule = options.schedule ?? ((fn: () => void, ms: number): unknown => setTimeout(fn, ms))
  const cancel = options.cancel ?? ((handle: unknown): void => { clearTimeout(handle as ReturnType<typeof setTimeout>) })
  const now = options.now ?? ((): number => performance.now())
  let config: ActiveConfig | null = null
  let active = 0
  let visible = false
  let shownAt = 0
  let showTimer: unknown = null
  let hideTimer: unknown = null

  const paint = (state: AppLoadingPaint): void => {
    try {
      options.paint(state)
    } catch {
      // The renderer's paint is the consumer's; a refused write must not leave a timer or a record behind.
    }
  }
  const clearShow = (): void => {
    if (showTimer === null) return
    cancel(showTimer)
    showTimer = null
  }
  const clearHide = (): void => {
    if (hideTimer === null) return
    cancel(hideTimer)
    hideTimer = null
  }
  const show = (): void => {
    const current = config
    if (current === null || active <= 0 || visible) return
    clearHide()
    visible = true
    shownAt = now()
    paint({ visible: true, label: current.label, fadeMs: current.fadeMs })
  }
  const hide = (): void => {
    const current = config
    if (!visible) return
    visible = false
    paint({ visible: false, label: current?.label ?? '', fadeMs: current?.fadeMs ?? APP_LOADING_DEFAULTS.fadeMs })
  }
  const scheduleShow = (): void => {
    const current = config
    if (current === null || showTimer !== null) return
    if (current.delayMs <= 0) {
      show()
      return
    }
    showTimer = schedule(() => {
      showTimer = null
      if (active > 0) show()
    }, current.delayMs)
  }
  const scheduleHide = (afterMs: number): void => {
    if (hideTimer !== null) return
    if (afterMs <= 0) {
      hide()
      return
    }
    hideTimer = schedule(() => {
      hideTimer = null
      if (active === 0) hide()
    }, afterMs)
  }

  return {
    configure(next) {
      if (next === null) {
        clearShow()
        clearHide()
        active = 0
        // Hide over the OLD label/fade, then drop the configuration: the fade-out keeps the module's own timing.
        hide()
        config = null
        return
      }
      const changed = config === null || config.label !== (next.label ?? '') || config.delayMs !== (next.delayMs ?? APP_LOADING_DEFAULTS.delayMs)
        || config.minVisibleMs !== (next.minVisibleMs ?? APP_LOADING_DEFAULTS.minVisibleMs) || config.fadeMs !== (next.fadeMs ?? APP_LOADING_DEFAULTS.fadeMs)
      config = configOf(next)
      if (!changed) return
      if (visible) paint({ visible: true, label: config.label, fadeMs: config.fadeMs })
      else if (active > 0) scheduleShow()
    },
    begin() {
      if (config === null) return
      active += 1
      if (active === 1 && !visible) scheduleShow()
    },
    end() {
      if (config === null) return
      if (active > 0) active -= 1
      if (active > 0) return
      clearShow()
      if (!visible) return
      const remaining = config === null ? 0 : Math.max(0, config.minVisibleMs - (now() - shownAt))
      if (remaining > 0) scheduleHide(remaining)
      else hide()
    },
    dispose() {
      clearShow()
      clearHide()
      config = null
      active = 0
      visible = false
    },
  }
}
