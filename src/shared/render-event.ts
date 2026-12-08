// src/shared/render-event.ts — **THE `D-461` RE-EMISSION'S ONE PREDICATE** (`D-500`). Every module-namespaced event the
// realm delivers normally gets a fresh targeted `pane-rendered`/`stage-rendered` after the handler returns, so a paint has
// a guaranteed turn. Two kinds are excluded: a RENDER event itself (the re-emission cannot loop), and a QUIET event (the
// emitter states the delivery is model-only, so no repaint turn is asked for). The predicate is a value over the broker's
// event, not a second routing rule; the payload reaches every subscriber either way.
import type { BrokerEvent } from './module-broker.js'
import { RENDER_EVENT_NAMES } from './module-contract.js'

export function reEmitsRenderEvents(event: BrokerEvent): boolean {
  if (event.from !== 'realm' || typeof event.emitter !== 'string' || event.emitter === '') return false
  if (!event.name.startsWith('module:')) return false
  if (event.name.endsWith(`.${RENDER_EVENT_NAMES.pane}`) || event.name.endsWith(`.${RENDER_EVENT_NAMES.stage}`)) return false
  if (event.quiet === true) return false
  return true
}
