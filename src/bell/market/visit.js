import { counters, atCounter } from './address.js'
import { bell } from '../survey.js'
export function inMarket(p) {
  return (
    p.mode === 'walk' &&
    !p.cafeSeat &&
    !p.lift &&
    !p.streetcar &&
    !p.tram &&
    !p.deck &&
    !p.bike &&
    !p.derby &&
    !p.dive &&
    !p.climb
  )
}
export function trade(p) {
  if (!inMarket(p) || Math.abs(p.y - bell.top - 1.72) > 1.09) return
  const x = p.x - bell.x,
    z = p.z - bell.z
  if (x < -13.01 || x > -0.86 || Math.abs(z) > 32.39) return
  if (z > 22.14) {
    let v = atCounter(p, counters.daily)
    if (Math.abs(v.x) < 2.31 && v.z > 1.341 && v.z < 3.569) return { label: 'Read the Arc', page: 'paper' }
    if (Math.abs(v.z) < 1.201 && v.x < -2.166 && v.x > -3.989)
      return { label: 'Browse books', page: 'book' }
  }
  if (z < -17.201 && z > -24.975) {
    const v = atCounter(p, counters.mariner)
    if (
      (Math.abs(v.x) < 2.616 && v.z > -1.619 && v.z < 3.475) ||
      (Math.abs(v.z) < 1.696 && Math.abs(v.x) < 4.318)
    )
      return { label: 'Browse books', page: 'book' }
  }
}
