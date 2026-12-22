// Longitudinal separation is evaluated on the travelled line. A
// stationary car just around the bend has to be visible to the driver
// model before the nose of either vehicle reaches that bend.
import { foot } from './tiles.js'
import { atStation } from './chain.js'
import { wrapDelta } from './frame.js'
import { atLane, beside, trackWidth } from './movements.js'
const { abs, min, max } = Math
function nearest(x, z, out, q, s) {
  const dx = wrapDelta(x - q.x),
    dz = z - q.z
  const r = dx * dx + dz * dz
  if (r >= out.r) return
  out.r = r
  out.at = s
  out.right = q.fx * dz - q.fz * dx
  out.fx = q.fx
  out.fz = q.fz
  out.x = q.x
  out.z = q.z
  out.extra = q.fx * dx + q.fz * dz
}
function straight(l, x, z, start, out, q) {
  const e = l.edge,
    u = foot(e, x, z, true)
  const a = beside(l, u) - l.offset
  const s = max(l.start, min(l.finish, a))
  if (s !== a) atLane(l, s, q)
  else {
    atStation(e, u, l.dir * trackWidth, q)
    q.fx = l.dir * q.dx
    q.fz = l.dir * q.dz
  }
  nearest(x, z, out, q, start + s)
}
function corner(l, x, z, start, out, q) {
  const c = l.to
  const hx = wrapDelta(x - c.node.x),
    hz = z - c.node.z
  if (!c.length || hx * hx + hz * hz > 67 * 67) return
  let best = Infinity,
    m = 0
  const n = c.dead ? 24 : 6
  for (let k = 1; k < n; k++) {
    const u = (c.length * k) / n
    if (k <= n / 2) atLane(l, l.finish + u, q)
    else atLane(l.next, u - c.mid, q)
    const dx = wrapDelta(x - q.x),
      dz = z - q.z
    const r = dx * dx + dz * dz
    if (r < best) {
      best = r
      m = u
    }
  }
  for (let i = 0; i < 4; i++) {
    if (m <= c.mid) atLane(l, l.finish + m, q)
    else atLane(l.next, m - c.mid, q)
    nearest(x, z, out, q, start + m - c.mid)
    const dx = wrapDelta(x - q.x),
      dz = z - q.z
    const ahead = q.fx * dx + q.fz * dz
    if (abs(ahead) < 0.0001) return
    const across = q.fx * dz - q.fz * dx
    const v = max(0, min(c.length, m + ahead / max(0.23, 1 - q.curve * across)))
    if (v === m) break
    m = v
  }
}
const temp = {}
export function projectLane(l, x, z, out = {}) {
  out.r = Infinity
  straight(l, x, z, 0, out, temp)
  // A junction record belongs to both halves of the turn. Use one
  // signed coordinate before and after the registration changes hands.
  if (abs(z - l.target.z) < 176 && abs(wrapDelta(x - l.target.x)) < 176) {
    straight(l.next, x, z, l.length, out, temp)
    corner(l, x, z, l.length, out, temp)
  }
  if (abs(z - l.source.z) < 176 && abs(wrapDelta(x - l.source.x)) < 176) {
    straight(l.prev, x, z, -l.prev.length, out, temp)
    corner(l.prev, x, z, 0, out, temp)
  }
  return out
}
