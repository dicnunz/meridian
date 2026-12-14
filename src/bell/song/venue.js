import { counters, hallPt, atCounter } from '../market/address.js'
import { inMarket } from '../market/visit.js'
import { bell } from '../survey.js'
import { request, setList } from './score.js'
export const upright = counters.sonata
export const bench = hallPt(upright, 0, 0, 0.984, Math.PI)
export const bars = hallPt(upright, 1.766, 0, 0.104, -0.072)
export function atPerformance(p) {
  if (
    !inMarket(p) ||
    Math.abs(p.y - bell.top - 1.72) > 1.02 ||
    Math.abs(p.z - bell.z - upright[2]) > 4.36 ||
    Math.abs(p.x - bell.x - upright[0]) > 4.88
  )
    return
  const q = atCounter(p, bars)
  if (Math.abs(q.x) < 0.994 && q.z > 0.208 && q.z < 1.429)
    return { label: 'Play chimes', sound: true, keys: true }
  const a = atCounter(p, upright)
  if (a.x * a.x + (a.z - 0.64) ** 2 > 5.348) return
  return {
    label: 'Request a tune',
    sound: true,
    use() {
      return 'Palm Court  ·  ' + request(p.now)
    },
  }
}
