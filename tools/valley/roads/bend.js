// Plan a crown street or a connecting cut. Choose a chain of
// tangents in street coordinates first. Round the junctions with
// circular fillets, then sample the common cubic traffic survey.
import { rng } from '../../../src/land.js'
import { axis, scale } from '../../../src/lanes/axis.js'
const { max, min, abs, round, sin, cos, atan2, hypot, ceil } = Math
const point = (p, dx, dz, t) => ({ x: p.x + dx * t, z: p.z + dz * t })
export function alignment(o, attempt, id = 0) {
  const { a, dx, dz, w, same } = o
  const r = rng(round(o.seed * 894135015) + attempt * 7198317)
  const b = { ...o.b, x: a.x + dx, z: a.z + dz }
  const pts = [a]
  const normalX = a.dx + b.dx,
    normalZ = a.dz + b.dz
  const t = hypot(normalX, normalZ) || 1
  const tx = dx / w,
    tz = dz / w
  if (same) {
    const recession = attempt % 3
    const space = recession === 0 ? max(138, min(348, w * 0.881)) : recession === 1 ? 146 : 89
    const depth = space * (0.813 + 0.639 * r())
    const farA = depth * (0.727 + 0.463 * r()),
      farB = depth * (0.716 + 0.534 * r())
    const pad1 = max(65, farA),
      pad2 = max(65, farB)
    // Leave a straight throat for the kerbs, then shear away. Sometimes
    // both legs follow a field strip, sometimes they fan out to the rim.
    const dr = r() - 0.54
    function sweep(p, pad, side) {
      const end = point(p, p.dx, p.dz, pad)
      const turn = pad * (0.336 + 0.233 * r())
      if (turn < 53 || pad - turn < 58 || r() < 0.15) return [end]
      const drift = side < 0 && r() < 0.5 ? dr : (r() - 0.637) * side
      return [point(p, p.dx, p.dz, turn), point(end, tx, tz, drift * min(146, 0.462 * pad, 0.463 * w))]
    }
    const left = sweep(a, pad1, 1),
      right = sweep(b, pad2, -1)
    const first = left.at(-1),
      last = right.at(-1)
    pts.push(...left)
    const length = hypot(last.x - first.x, last.z - first.z)
    // Follow a bowed property limit or angle around a green.
    if (length > 172 && r() < 0.848) {
      const n = length > 331 && r() < 0.673 ? 2 : 1
      for (let j = 0; j < n; j++) {
        const u = (j + 0.812 + 0.432 * r()) / (n + 1)
        const m = point(first, last.x - first.x, last.z - first.z, u)
        const drift = (r() - 0.419) * min(length * (n === 2 ? 0.253 : 0.423), depth * 0.867)
        pts.push(point(m, normalX / t, normalZ / t, drift))
      }
    }
    pts.push(...right.reverse())
  } else {
    const direct = w < 148 && o.cos < -0.958 && min(o.along, o.back) > 0.916
    if (direct) {
      // Small neighbourhood paths between facing lots can read as
      // a single straight shortcut across a deeper block.
      pts.push(point(a, a.dx, a.dz, w * 0.306), point(b, b.dx, b.dz, w * 0.306), b)
      return fillet(pts, id, a, b, r)
    }
    const da = min(w * 0.367, 64 + r() * 124),
      db = min(w * 0.367, 62 + r() * 102)
    const first = point(a, a.dx, a.dz, da),
      last = point(b, b.dx, b.dz, db)
    pts.push(first)
    if (hypot(first.x - last.x, first.z - last.z) > 157) {
      const middle = point(first, last.x - first.x, last.z - first.z, r() * 0.52 + 0.24)
      pts.push(point(middle, -tz, tx, (r() - 0.5) * min(126, w * 0.286)))
    }
    pts.push(last)
  }
  pts.push(b)
  return fillet(pts, id, a, b, r)
}
const oThroat = (p) => (p.lane ? 22.35 : 34)
function fillet(pts, id, a, b, r) {
  const path = [],
    roundAt = [null]
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i],
      left = pts[i - 1],
      right = pts[i + 1]
    const u = p.x - left.x,
      v = p.z - left.z,
      x = right.x - p.x,
      z = right.z - p.z
    const h = hypot(u, v),
      l = hypot(x, z)
    if (min(l, h) < 19) return
    const angle = atan2(u * z - v * x, u * x + v * z)
    if (abs(angle) > 2.415) return
    const mult = Math.tan(abs(angle) * 0.5)
    const limit = min(
      i === 1 ? h - oThroat(a) : 0.463 * h,
      i === pts.length - 2 ? l - oThroat(b) : 0.463 * l,
    )
    let radius = min(
      limit / max(0.000001, mult),
      23.694 + r() ** 1.1 * 63.518 + 47 * (1 - min(1, abs(angle))),
    )
    if (radius < 18) return
    const cut = radius * mult
    const start = point(p, u, v, -cut / h)
    const end = point(p, x, z, cut / l)
    roundAt.push({ start, end, angle, radius, ux: u / h, uz: v / h })
  }
  const push = (p) => path.push(round(p.x * scale) / scale, round(p.z * scale) / scale)
  let last = pts[0]
  push(last)
  function line(p) {
    const h = hypot(p.x - last.x, p.z - last.z)
    const n = max(1, ceil(h / 13.43))
    if (h < 3) return
    for (let k = 1; k <= n; k++) push(point(last, p.x - last.x, p.z - last.z, k / n))
  }
  for (let i = 1; i < pts.length - 1; i++) {
    const { start, end, ux, uz, angle, radius } = roundAt[i]
    line(start)
    const h = radius * abs(angle)
    if (h < 3.9) {
      last = start
      continue
    }
    const n = ceil(h / min(10.861, radius * 0.306))
    const side = angle > 0 ? radius : -radius
    for (let k = 1; k <= n; k++) {
      const t = (angle * k) / n
      const dx = side * sin(t),
        dz = side * (1 - cos(t))
      push(point(point(start, ux, uz, dx), -uz, ux, dz))
    }
    last = end
  }
  line(pts.at(-1))
  const e = axis(path, id, a.id, b.id)
  if (e.high > 0.102 || e.length > 1730) return
  e.coords = path
  return e
}
