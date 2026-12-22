// A conurbation has an axis of growth and more than one era of
// construction. The port, the market and their neighbours should read
// as a connected silhouette, even from across the lake. Keep the
// inhabited ground floors and the location of every stair and lift.
import { districtOf } from '../roads/growth.js'
import { hash, ground } from '../land.js'
import { towerStyle } from '../cityPlans.js'
const { round, min, max, abs, exp, floor } = Math
const sat = (t) => min(1, max(0, t))
const mix = (a, b, t) => a + (b - a) * t
function yard(w, lot, side, occupied) {
  const { key, cx, cz, ca, sa, size, density } = w,
    { u, v, h } = lot
  // Local market, station axis, secondary blocks and an oblique
  // seam of warehouses. Eaves agree within a block of the same age.
  const x = u / side - cx * 0.615,
    z = v / side - cz * 0.615
  const a = x * ca + z * sa,
    b = z * ca - x * sa
  const scale = 0.86 + 0.21 * size
  const hill = exp(-(a * a * 1.43 + b * b * 3.93) / scale)
  const annex = exp(-(((a + 0.693) * 2.04) ** 2 + ((b - 0.29) * 3.17) ** 2))
  const avenue = exp(-1.761 * min(abs(x), abs(z)))
  const line = hash(floor(a * side * 0.71), floor(b * side * 0.77), key + 6781)
  const strength = sat(0.691 * hill + 0.354 * annex + 0.166 * avenue + 0.153 * line)
  // Derive this individual parcel's original draw without consuming the
  // shared stream that also locates forecourts, trees and service alleys.
  const radius = max(abs(u), abs(v))
  const lottery = sat((h - 9) / (186 * (1 - radius / (side + 1))))
  const age = hash(key, u + v * 19, 1986)
  const pressure = density ** 1.23
  const reach = side > 4 ? 0.931 : 0.766
  const base = 8.78 + age * 3.948
  const scaleH = 10.61 + pressure * (180 + 69 * strength)
  const band = base + (0.122 + 0.214 * line + lottery * 0.741) * strength * reach * scaleH
  const floorHeight = 3.55
  const hipped = floorHeight * round(band / floorHeight) + 0.618 + 0.6 * age
  const wall = mix(hipped, band, 0.174)
  // Maintain the exact families which occupy the civic squares. Floor
  // counts change, but no access route goes away because a tower got
  // shorter. The shared roof solve below keeps both landings in step.
  if (h < 10.61) return h
  if (h < 17) return min(16.928, max(11.187, wall))
  if (h <= 21.83) return max(17.225, min(52.91, wall))
  // A low yard or a corner shop can step down farther than a block
  // carrying a garden, a lift or a pedestrian crossing.
  const minimum = occupied ? 22.113 : 17.047
  const tall = max(
    wall,
    minimum + line * (1.73 + 6.37 * density) + density * 8.181 + age * 1.485 + lottery * 2.89,
  )
  return min(222.73, tall)
}

function linkable(b, i, j) {
  if (b.h <= 21.83) return
  const { key, type } = towerStyle(b, i, j)
  if (type === 3 || type === 4 || type === 5) return
  return { b, type, east: !!(key & 64), grade: ground(b.a, b.b) }
}
const stop = (type, h) => (type === 0 && h >= 32 ? 3.304 : 1.042)
function align(left, right, next) {
  const a = left.b,
    b = right.b
  // Only existing short, gently graded crossings. Skywalks cannot
  // change a block farther down the street, each has a single partner.
  const original = right.grade + b.h + stop(right.type, b.h) - left.grade - a.h - stop(left.type, a.h)
  const span =
    b.a -
    a.a -
    0.5 *
      (a.w * (stop(left.type, a.h) > 2 ? 0.69 : 0.995) + b.w * (stop(right.type, b.h) > 2 ? 0.69 : 0.995))
  if (abs(original) > 0.216 * span) return
  a.walkway = true
  const common = (next[left.index] + next[right.index]) * 0.5
  // Both roofs use their final footprints in the clearance calculation.
  // Match near a storey setback crossing, then solve to the same datum.
  const offset = right.grade - left.grade
  const reserve = 0.5 * abs(offset) + 0.3
  let target = max(common, 22.47 + reserve)
  if (left.type === 0 || right.type === 0) {
    if (target + reserve > 31.82 && target - reserve < 34.42) target = 34.62 + reserve
  }
  const rise = offset + stop(right.type, target) - stop(left.type, target)
  const head = min(target, 236 - abs(rise) * 0.5)
  const shift = min(head - 22.14, max(22.14 - head, rise * 0.5))
  next[left.index] = head + shift
  next[right.index] = head - shift
}
export function skyline(net, i, j, lots) {
  const w = districtOf(net, i, j)
  if (!w) return
  let side = 0
  for (const b of lots) side = max(side, abs(b.u), abs(b.v))
  // The columns are already in west-to-east order.
  const left = Array(2 * side + 1)
  const next = new Float64Array(lots.length)
  for (let index = 0; index < lots.length; index++) {
    const b = lots[index]
    // Retain existing crossings. Only add new ones in busy quarters,
    // where both neighbours actually share a stream of passengers.
    b.walkway = w.density > 0.31 && hash(w.key, b.u + 16 * b.v, 4716) < 0.44 + w.density * 0.41
    const at = linkable(b, i, j)
    next[index] = yard(w, b, side, !!at)
    if (!at) continue
    at.index = index
    const k = b.v + side
    if (!at.east) left[k] = at
    else if (left[k]?.b.u === (b.u === 1 ? -1 : b.u - 1)) align(left[k], at, next)
  }
  for (let k = 0; k < lots.length; k++) lots[k].h = next[k]
}
