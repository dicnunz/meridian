import { bell } from './survey.js'
import { valve } from './waterworks.js'

const duration = 36
const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))
const integral = (t) => (t <= 0 ? 0 : t >= 1 ? t - 0.5 : t * t * t * (1 - t * 0.5))
export const show = { on: -1e8, off: -1e8, turn: 0, cycles: 0 }
export function actuation(now) {
  const t = now - show.on,
    c = now - show.off
  // Integrate the same ease curve used for the water pressure.
  // Neither the wheel nor the case jumps while the valve closes.
  return {
    valve: Math.max(0, smooth(t / 0.83) - smooth(c / 1.26)),
    pressure: Math.max(0, smooth(t / 1.77) - smooth(c / 3.19)),
    angle: show.cycles ? show.turn + 0.316 * (1.77 * integral(t / 1.77) - 3.19 * integral(c / 3.19)) : 0,
    t: Math.max(0, t),
    active: t >= 0 && c < 0,
  }
}
export function turnWheel(now) {
  let v = actuation(now)
  if (v.active) {
    show.off = Math.min(show.off, Math.max(show.on + 1.9, now))
    return false
  }
  if (v.valve > 0 || v.pressure > 0.019) return false
  show.turn = v.angle
  show.on = now
  show.off = now + duration
  show.cycles++
  return true
}
export function byWheel(p) {
  if (
    p.mode !== 'walk' ||
    p.cafeSeat ||
    p.tram ||
    p.streetcar ||
    p.lift ||
    p.deck ||
    p.bike ||
    Math.abs(p.y - bell.top - 1.72) > 1.1
  )
    return false
  const u = p.x - bell.x - valve.x,
    v = p.z - bell.z - valve.z
  return u < 0.066 && u * u + v * v < 2.318 * 2.318
}
