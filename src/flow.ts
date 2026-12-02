// Flow: how "in the zone" you are, from 0 to 1. It climbs with clean keystrokes, drops hard on a mistake,
// costs a little when you correct, and drains when you pause. Pure functions: the app only paints the number.
export type Flow = { v: number; at: number; peak: number } // at = last time the value was brought up to date (ms)

export const newFlow = (): Flow => ({ v: 0, at: 0, peak: 0 })

const GAIN = 0.012 // per correct key: ~80 clean keys (about 16 words) fill it
const ERROR_KEEPS = 0.4 // a mistake keeps 40% of what you had
const BACK_COST = 0.03 // each backspace
const IDLE_MS = 900 // a pause shorter than this costs nothing
const DRAIN_PER_S = 0.3 // after that it drains: a few seconds of silence empties it

// bring the value up to `now`; safe to call as often as you like (a timer calls it while you're not typing)
export function flowDrain(f: Flow, now: number): Flow {
  if (!f.at) return f
  const idle = now - f.at - IDLE_MS
  if (idle <= 0) return f
  return { ...f, v: Math.max(0, f.v - (idle / 1000) * DRAIN_PER_S), at: now - IDLE_MS } // keeps the pause counted once
}

export function flowKey(f: Flow, now: number, kind: 'ok' | 'err' | 'back'): Flow {
  const d = flowDrain(f, now)
  const v = kind === 'ok' ? Math.min(1, d.v + GAIN) : kind === 'err' ? d.v * ERROR_KEEPS : Math.max(0, d.v - BACK_COST)
  return { v, at: now, peak: Math.max(d.peak, v) }
}
