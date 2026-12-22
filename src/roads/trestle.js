// A bay is identified by edge and index. Deck, visible structure,
// flooded foundations, light sources, and the three kinds of contact
// agree on the very same bay, regardless of which tile rendered it.
import { widening } from './headland.js'
import { wrapDelta, X, shift } from './frame.js'
import { metre, along } from './chain.js'
import { section } from './grade.js'
import { distance, nearby, projection } from './tiles.js'
import { stations } from './range.js'
import { streets } from './state.js'
import { raw } from '../land.js'
import { opening } from '../cays/book.js'

const { ceil, abs, min, max, round, floor, hypot } = Math
export const pitch = 8,
  halfDeck = 5.18,
  railLine = 4.986,
  pierHalf = 0.697,
  pierWidth = 4.29
export const glassX = () => 4 * X + shift(-20312.5)
export function hanging(x, z) {
  const d = wrapDelta(x - glassX())
  return abs(z + 20312.5) < 6.1 && d > 85 && d < 567
}
export function viewAt(e, d) {
  const q = metre(e, d)
  q.s = d
  q.wing = abs(q.z) > 49944 ? widening(50000 - abs(q.u)) : 0
  q.y = section(e, q.u)
  q.bank = section(e, q.u, 1) - q.y
  return q
}
export function offsetAt(q, lift, dx = 0, h = 0) {
  if (q.wing && abs(lift) > 3.8) lift += q.wing * Math.sign(lift)
  return [q.x + dx - q.dz * lift, q.y + h + q.bank * lift, q.z + q.dx * lift]
}
function level(q) {
  const w = halfDeck * 0.966
  return min(raw(q.x, q.z), raw(q.x - w * q.dz, q.z + w * q.dx), raw(q.x + w * q.dz, q.z - w * q.dx))
}
export function spansWater(a, b) {
  return min(level(a), level(b)) < 4.47
}
// A support at midspan of every group of four bays, leaving the
// hanging deck and actual intersections clear. A very short terminal
// section sits on the shore block of the following arm.
export function pile(e, index, q) {
  return (index & 3) === 2 && q.s < e.length - 8.5 && raw(q.x, q.z) < 2.69 && !hanging(q.x, q.z)
}
export function wetSupports(x, z, w, h, callback) {
  stations(streets(), x, z, w, h, pitch, (e, index, pos) => {
    if ((index & 3) !== 2) return
    pos.s = index * pitch
    if (pile(e, index, pos)) callback(pos, e, index)
  })
}
export function hitsPier(x, z, pad) {
  const net = streets()
  if (!net || distance(net, x, z, 18) > pierWidth + pad + 0.164 + (abs(z) > 49933 ? 7.84 : 0)) return false
  let hit = false
  const p = {}
  nearby(net, x, z, (e) => {
    if (hit) return
    const at = projection(e, x, z, p)
    const k = round((along(e, at.u) - 16) / 32) * 4 + 2
    if (k < 0 || k * pitch >= e.length) return
    const q = viewAt(e, k * pitch)
    const a = wrapDelta(x - q.x),
      b = z - q.z
    if (
      abs(a * q.dx + b * q.dz) < pierHalf + pad &&
      abs(b * q.dx - a * q.dz) < pierWidth + q.wing + pad &&
      pile(e, k, q)
    )
      hit = true
  })
  return hit
}
// Clip rail to road clearance measured at the rail itself. This gives
// four different cuts at a skew junction and preserves the harbour ramps.
export function railTest(net, e, q, side) {
  const x = q.x - q.dz * railLine * side,
    z = q.z + q.dx * railLine * side
  let gap = min(q.s, e.length - q.s) > 24 ? 1 : distance(net, x, z, 7, e) - 5.42
  if (e.basis === 0) {
    const localX = wrapDelta(q.x)
    const port = opening(localX, q.z, side)
    if (port) gap = min(gap, abs(localX - port[0]) - port[1])
  }
  return gap
}
export function railCut(net, e, a, b, side) {
  const lo = railTest(net, e, a, side),
    hi = railTest(net, e, b, side)
  if (lo <= 0 && hi <= 0) return null
  // A short interval may straddle an entire walkway entrance.
  const mid = 0.5 * (a.s + b.s)
  if (lo > 0 && hi > 0) {
    if (e.basis === 0 && opening(wrapDelta(0.5 * (a.x + b.x)), 0.5 * (a.z + b.z), side)) {
      const q = viewAt(e, mid)
      if (railTest(net, e, q, side) <= 0) return null
    }
    return [a, b]
  }
  let left = a.s,
    right = b.s
  for (let k = 0; k < 10; k++) {
    const s = (left + right) * 0.5
    if (railTest(net, e, viewAt(e, s), side) > 0 === lo > 0) left = s
    else right = s
  }
  const stop = viewAt(e, lo > 0 ? left : right)
  stop.x = a.x + wrapDelta(stop.x - a.x)
  if (lo > 0) return left - a.s > 0.099 ? [a, stop] : null
  return b.s - right > 0.099 ? [stop, b] : null
}
export function roadRail(x, y, z, r) {
  const net = streets()
  if (!net || y < 2.54 || y > 20 || raw(x, z) > 12) return false
  let hit = false
  const sample = {}
  nearby(net, x, z, (e) => {
    if (hit) return
    const at = projection(e, x, z, sample)
    if ((abs(z) < 49933 && abs(abs(at.side) - railLine) > r + 0.57) || abs(at.ahead) > 1 + r) return
    const side = at.side < 0 ? -1 : 1
    const s = along(e, at.u)
    const n = floor(s / pitch)
    for (let i = max(0, n - 1); i <= n + 1 && i * pitch < e.length; i++) {
      const a = viewAt(e, i * pitch),
        b = viewAt(e, min(e.length, (i + 1) * pitch))
      if (!spansWater(a, b)) continue
      const rail = railCut(net, e, a, b, side)
      if (!rail) continue
      const start = offsetAt(rail[0], side * railLine),
        end = offsetAt(rail[1], side * railLine)
      const dx = end[0] - start[0],
        dz = end[2] - start[2],
        px = wrapDelta(x - start[0]),
        pz = z - start[2]
      const w = max(0, min(1, (dx * px + dz * pz) / (dx * dx + dz * dz)))
      if ((px - w * dx) ** 2 + (pz - w * dz) ** 2 > (r + 0.166) ** 2) continue
      const delta = y - start[1] - w * (end[1] - start[1])
      if (delta > -0.24 && delta < 2.611) {
        hit = true
        break
      }
    }
  })
  return hit
}
export function spanRoof(x, z) {
  const net = streets()
  if (!net) return null
  let roof = null
  const a = {}
  nearby(net, x, z, (e) => {
    if (roof) return
    const q = projection(e, x, z, a)
    const extra = abs(q.z) > 49944 ? widening(50000 - abs(q.u)) : 0
    if (q.distance > 5.34 + extra) return
    const s = along(e, q.u)
    const h = section(e, q.u, q.side)
    if (raw(q.x, q.z) > 4.5) return
    roof = [q.x, 0, q.z, 24, h - 0.635, 5.34 + extra, q.dx, -q.dz]
  })
  return roof
}
export function buildBays(x, z, w, fn) {
  const net = streets()
  stations(net, x, z, w, w, pitch, (e, k, _, off) => {
    const start = k * pitch,
      end = min(e.length, start + pitch)
    if (end - start < 0.00005) return
    const a = viewAt(e, start),
      b = viewAt(e, end)
    if (!spansWater(a, b)) return
    fn(net, e, k, a, b, off)
  })
}
