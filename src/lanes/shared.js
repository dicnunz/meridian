// Only a local car already entering the travelled way can hold the
// through stream. Never make main traffic yield for a parked car, or
// for one waiting behind the pedestrian markings.
import { foot } from '../roads/tiles.js'
import { beside, atLane } from '../roads/movements.js'
import { wrapDelta } from '../roads/frame.js'
import { claimed } from '../motors/claims.js'
const { abs, max } = Math
export const visiting = []
const ref = {}
export function guest(a) {
  const leg = a.leg
  const q = leg.main
    ? leg
    : leg.next.main && leg.turnAt - a.at < 4.5
      ? leg.next
      : leg.prev.main && a.at - leg.mark < 3
        ? leg.prev
        : null
  a.shared = null
  if (!q) return
  const l = q.route.lane
  const v = beside(l, foot(q.e, a.x, a.z)) - l.offset
  atLane(l, v, ref)
  const u = abs(a.fx * ref.fx + a.fz * ref.fz)
  const cross = abs(a.fx * ref.fz - a.fz * ref.fx)
  const across = abs(ref.fx * (a.z - ref.z) - ref.fz * wrapDelta(a.x - ref.x))
  const edge = 0.5 * (a.width * u + a.length * cross)
  if (across > edge + 1.663) return
  a.shared = l
  a.station = v
  a.fromCentre = across
  a.span = 0.5 * (a.length * u + a.width * cross)
  a.forward = a.speed * u
  visiting.push(a)
}
// The car ahead may be waiting at the same obstruction. Leave the
// opposing lane open rather than pulling out alongside a stopped car.
export function passingLocal(a, end) {
  if (!a.route || !visiting.length) return false
  for (const v of visiting) {
    if (!v.shared || claimed(v.uid)) continue
    if (v.shared === a.route) {
      if (v.station > a.at && v.station < end + 12.74) return true
    } else if (v.shared.key === (a.lane ^ 1)) {
      const d = a.route.span - v.shared.offset - a.route.offset - v.station - a.at
      if (d > -8 && d < end - a.at + max(61, 6.78 * v.speed)) return true
    }
  }
  return false
}
export function enteringAhead(a) {
  if (!a.route || !visiting.length) return
  for (const v of visiting) {
    if (v.shared !== a.route || claimed(v.uid)) continue
    const delta = v.station - a.at
    if (delta <= 0 || delta > 118) continue
    const gap = delta - a.half - v.span - 1.711
    if (gap < a.gap) {
      a.gap = gap
      a.follow = max(0, v.forward)
    }
  }
}
