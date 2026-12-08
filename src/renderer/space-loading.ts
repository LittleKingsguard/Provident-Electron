// src/renderer/space-loading.ts — **THE PER-SPACE LOADING STATE MACHINE** (`D-499`). The app bar has one ring (`D-497`);
// a pane body or a stage page gets its own mark from the space's APPLY. The pipeline brackets each `apply(space)` with
// `begin`/`end` and names the target; this controller decides whether that target shows a ring.
//
// **THE APPLY IS SYNCHRONOUS, SO THE RING IS MEASURED, NOT A TIMER RACE**: `begin` records the start and schedules the
// usual delay show (which is what an awaited/async apply would use). A synchronous apply cannot let that timer fire, so
// `end` reads the elapsed work: an apply at or past `delayMs` shows the mark NOW for `minVisibleMs`; a faster one paints
// nothing. That is the honest reading of "this render took long enough to mark" — the browser cannot animate during the
// block, and showing a ring after it is better than a ring that never appears. The paint writes one attribute on the
// target; CSS owns the ring's look and the module may override it from its own sheet.
import type { ModuleLoadingDeclaration } from '../shared/types.js'
import { APP_LOADING_DEFAULTS } from './app-loading.js'

export interface SpaceLoadingPaint {
  readonly targetId: string
  readonly loading: boolean
}

export interface SpaceLoadingOptions {
  /** One paint per target state change; a throw is contained. */
  readonly paint: (state: SpaceLoadingPaint) => void
  /** Timer primitives; absent is `setTimeout`/`clearTimeout`. Tests inject fake ones. */
  readonly schedule?: (fn: () => void, ms: number) => unknown
  readonly cancel?: (handle: unknown) => void
  readonly now?: () => number
}

export interface SpaceLoading {
  /** Install the active app's loading timings, or `null` to withdraw every mark. */
  configure(config: ModuleLoadingDeclaration | null): void
  /** One space apply started for `targetId`; paired with exactly one `end`. */
  begin(targetId: string): void
  end(targetId: string): void
  /** Drop timers and marks; the targets are left clean. */
  dispose(): void
}

interface TargetState {
  count: number
  startedAt: number | null
  shownAt: number
  visible: boolean
  showTimer: unknown | null
  hideTimer: unknown | null
}

interface ActiveConfig {
  readonly delayMs: number
  readonly minVisibleMs: number
}

const configOf = (config: ModuleLoadingDeclaration): ActiveConfig => ({
  delayMs: typeof config.delayMs === 'number' ? config.delayMs : APP_LOADING_DEFAULTS.delayMs,
  minVisibleMs: typeof config.minVisibleMs === 'number' ? config.minVisibleMs : APP_LOADING_DEFAULTS.minVisibleMs,
})

export function createSpaceLoading(options: SpaceLoadingOptions): SpaceLoading {
  const schedule = options.schedule ?? ((fn: () => void, ms: number): unknown => setTimeout(fn, ms))
  const cancel = options.cancel ?? ((handle: unknown): void => { clearTimeout(handle as ReturnType<typeof setTimeout>) })
  const now = options.now ?? ((): number => performance.now())
  const targets = new Map<string, TargetState>()
  let config: ActiveConfig | null = null

  const paint = (targetId: string, loading: boolean): void => {
    try {
      options.paint({ targetId, loading })
    } catch {
      // the renderer's paint is the consumer's; a refused write must not strand a timer or a record
    }
  }
  const clearShow = (state: TargetState): void => {
    if (state.showTimer === null) return
    cancel(state.showTimer)
    state.showTimer = null
  }
  const clearHide = (state: TargetState): void => {
    if (state.hideTimer === null) return
    cancel(state.hideTimer)
    state.hideTimer = null
  }
  const show = (targetId: string, state: TargetState): void => {
    if (state.visible) return
    state.visible = true
    state.shownAt = now()
    paint(targetId, true)
  }
  const hide = (targetId: string, state: TargetState): void => {
    clearShow(state)
    clearHide(state)
    state.startedAt = null
    if (!state.visible) return
    state.visible = false
    paint(targetId, false)
  }
  const scheduleHide = (targetId: string, state: TargetState, afterMs: number): void => {
    if (state.hideTimer !== null) return
    if (afterMs <= 0) {
      hide(targetId, state)
      return
    }
    state.hideTimer = schedule(() => {
      state.hideTimer = null
      if (state.count === 0) hide(targetId, state)
    }, afterMs)
  }

  return {
    configure(next) {
      if (next === null) {
        for (const [targetId, state] of targets) hide(targetId, state)
        targets.clear()
        config = null
        return
      }
      config = configOf(next)
    },
    begin(targetId) {
      if (config === null) return
      let state = targets.get(targetId)
      if (state === undefined) {
        state = { count: 0, startedAt: null, shownAt: 0, visible: false, showTimer: null, hideTimer: null }
        targets.set(targetId, state)
      }
      state.count += 1
      if (state.count === 1) state.startedAt = now()
      clearHide(state)
      if (state.visible || state.showTimer !== null) return
      if (config.delayMs <= 0) {
        show(targetId, state)
        return
      }
      state.showTimer = schedule(() => {
        state.showTimer = null
        if (state.count > 0) show(targetId, state)
      }, config.delayMs)
    },
    end(targetId) {
      const state = targets.get(targetId)
      if (state === undefined) return
      if (state.count > 0) state.count -= 1
      if (state.count > 0) return
      clearShow(state)
      const active = config
      if (active === null) {
        hide(targetId, state)
        return
      }
      if (state.visible) {
        scheduleHide(targetId, state, Math.max(0, active.minVisibleMs - (now() - state.shownAt)))
        return
      }
      const elapsed = state.startedAt === null ? 0 : now() - state.startedAt
      state.startedAt = null
      if (elapsed < active.delayMs) return
      show(targetId, state)
      scheduleHide(targetId, state, active.minVisibleMs)
    },
    dispose() {
      for (const [targetId, state] of targets) hide(targetId, state)
      targets.clear()
      config = null
    },
  }
}
