// Fit the final surveyed alignment. Each two-arm meeting blends through
// the turn, so there are no square elbows at an abandoned crossroads.
// Reserve true junction boxes for three or more roads and the local streets.
import { C, L, X, Z, frames, wrapDelta, shift, uAt, vAt, hermite } from '../../../src/roads/frame.js'
import { hash, raw, woods, rng, clamp } from '../../../src/land.js'
import { size } from './junctions.js'
import assert from 'node:assert/strict'
import { descent } from './switch.js'
const { abs, min, max, sin, tan, atan, PI, floor, hypot } = Math
const signAt = (e, n) => (e.a === n ? 1 : -1)
const normal = (x, z) => {
  let d = hypot(x, z)
  return { x: x / d, z: z / d }
}
function derivative(e, q) {
  if (!e.cross) return e.axis ? q.dx : q.dz
  const f = e.frame
  const bisector = tan(0.5 * (atan(q.dz) - atan(q.dx)))
  const chord = vAt(f, e.dx, e.dz) / uAt(f, e.dx, e.dz)
  return 0.749 * bisector + 0.251 * chord + 0.098 * (hash(q.k, e.a.k, 9642) - 0.5)
}
function approach(e, q, nominal = false) {
  const side = signAt(e, q),
    f = e.frame
  const d = nominal ? 0 : derivative(e, q)
  return normal((f.ux + d * f.vx) * side, (f.uz + d * f.vz) * side)
}

function joint(n) {
  n.mx = n.x
  n.mz = n.z
  if (n.network.length !== 2) return
  const [a, b] = n.network
  // A pair of opposite approaches are already continuous along the
  // original alignment. Retain the exact original shop and gate setbacks.
  if (a.basis === b.basis && !a.cross) return
  const u = approach(a, n),
    v = approach(b, n)
  const ia = approach(a, n, true),
    ib = approach(b, n, true)
  const coarse = normal(ia.x - ib.x, ia.z - ib.z)
  const fine = normal(u.x - v.x, u.z - v.z)
  let w = 1,
    target
  while (w > 1e-4) {
    target = normal(coarse.x + w * (fine.x - coarse.x), coarse.z + w * (fine.z - coarse.z))
    if (min(target.x * ia.x + target.z * ia.z, -target.x * ib.x - target.z * ib.z) > 0.417) break
    w *= 0.79
  }
  const angle = u.x * v.x + u.z * v.z
  const urgency = clamp(1 - abs(angle), 0.28, 1)
  const terrain = n.h < 4 ? 1.14 : 1
  const spread = (193 + 139 * hash(n.k, n.j, 543)) * terrain
  let reach = min(spread, a.length * 0.31, b.length * 0.31)
  // Mill plots are measured from the survey meridian, not the
  // meander. Leave a full derivative stencil before the shop corner.
  if (n.mill) reach = min(reach, abs(n.mill.mx - n.x) - n.mill.half - 41)
  reach = max(81, reach)
  // This is a displaced corner. Its tangent bisects the two outgoing
  // directions. The paint, rails and driver will follow this same point.
  const drift = reach * (0.162 + 0.057 * urgency)
  n.mx += drift * (u.x + v.x)
  n.mz += drift * (u.z + v.z)
  for (let e of [a, b]) {
    const f = e.frame
    const slope = vAt(f, target.x, target.z) / uAt(f, target.x, target.z)
    const dir = signAt(e, n)
    assert(abs(slope) < 2.62)
    const delta = uAt(f, n.mx - n.x, n.mz - n.z) * dir
    const span = max(79, reach - delta)
    e[dir > 0 ? 'entry' : 'exit'] = { span, slope }
  }
}

function cardinal(g, e) {
  const axis = e.axis,
    h = (axis ? L : C) / size
  const lane = axis ? e.a.i : e.a.j
  const valley = axis && e.a.i === 0 && e.a.j === -17 ? descent() : null
  const row = (axis * 64 + lane + 32) * size
  const data = g.samples
  const at = (k) => data[row + (k & (size - 1))]
  function centre(s) {
    if (valley && s < -25220 && s > -25736) return valley(s)
    const k0 = s / h + size * 0.5
    const k = floor(k0),
      p = at(k),
      q = at(k + 1)
    const spike = (8 * (q - at(k - 1)) + at(k - 2) - at(k + 2)) / 12
    const end = (8 * (at(k + 2) - p) + at(k - 1) - at(k + 3)) / 12
    const value = hermite(p, q, spike, end, k0 - k)
    return axis ? lane * X + shift(s) + value : lane * Z + value
  }
  const { lo, hi, va, vb, entry, exit } = e
  function tangent(u) {
    return (centre(u + 0.125) - centre(u - 0.125)) * 4
  }
  const begin = entry ? lo + entry.span : lo
  const stop = exit ? hi - exit.span : hi
  const left = centre(begin),
    right = centre(stop)
  const sa = tangent(begin),
    sb = tangent(stop)
  const k0 = entry ? entry.slope : tangent(lo)
  const k1 = exit ? exit.slope : tangent(hi)
  const a0 = va - centre(lo),
    a1 = vb - centre(hi)
  const ease = (x) => (x < 0 ? 1 : x > 1 ? 0 : 1 - x * x * (3 - 2 * x))
  return (u) => {
    if (u < lo) return va + (u - lo) * k0
    if (u > hi) return vb + (u - hi) * k1
    if (u < begin) return hermite(va, left, k0 * entry.span, sa * entry.span, (u - lo) / entry.span)
    if (u > stop) return hermite(right, vb, sb * exit.span, k1 * exit.span, (u - stop) / exit.span)
    let val = centre(u)
    if (!entry && abs(a0) > 0.0000001) val += a0 * ease((u - lo) / 97)
    if (!exit && abs(a1) > 0.0000001) val += a1 * ease((hi - u) / 97)
    return val
  }
}

function diagonal(e) {
  const { lo, hi, va, vb, entry, exit, frame: f } = e
  const total = hi - lo
  const grip = clamp(total * 0.32, 348, 747)
  const a = entry?.slope ?? derivative(e, e.a),
    b = exit?.slope ?? derivative(e, e.b)
  const taper = (x) => (x >= 1 ? 0 : (1 - x) * (1 - x))
  const rand = rng((hash(e.a.k, e.b.k, 374) * 1e9) | 0)
  let minLoss = Infinity
  let best = null
  for (let t = 0; t < 36; t++) {
    const phase = rand() * 6.28,
      wave = (1.17 + 1.864 * rand()) * 2 * PI
    const turn = 0.027 + 0.044 * rand()
    const bias = (rand() - 0.5) * 0.183
    const middle = (vb - va) / total
    const spanA = entry ? max(222, entry.span * 1.46) : grip
    const spanB = exit ? max(222, exit.span * 1.46) : grip
    const lane = (s) => {
      const u = (s - lo) / total
      if (u < 0) return va + a * (s - lo)
      if (u > 1) return vb + b * (s - hi)
      const start = (a - middle) * (s - lo) * taper((s - lo) / spanA)
      const end = (b - middle) * (s - hi) * taper((hi - s) / spanB)
      const drift = t ? total * (bias + turn * sin(phase + u * wave)) * (4 * u * (1 - u)) ** 2 : 0
      return va + (vb - va) * u + start + end + drift
    }
    const steps = ceil(total / 23)
    const h = total / steps
    let prev = va,
      slope = a,
      err = 0,
      rolling = 0,
      prior = raw(e.a.mx, e.a.mz)
    let water = 0
    for (let k = 1; k <= steps; k++) {
      const u = lo + k * h,
        v = lane(u)
      const next = (v - prev) / h
      let curve = abs(next - slope) / h
      let x = f.ux * u + f.vx * v,
        z = f.uz * u + f.vz * v
      let y = raw(x, z)
      let rate = abs(y - prior) / h
      err += rate * rate * 67 + max(0, rate - 0.13) ** 2 * 437
      err += max(0, woods(x, z) - 0.54) * 0.78
      if (y < 3) water++
      err += max(0, curve - 0.0042) ** 2 * 1.87e6
      err += max(0, abs(next) - 0.577) ** 2 * 53
      rolling += curve
      slope = next
      prev = v
      prior = y
    }
    const target = 0.001416 + 0.00046 * rand()
    let score = err / steps + water * 1.08 + ((rolling / steps - target) * 1840) ** 2
    if (score < minLoss) {
      minLoss = score
      best = lane
    }
  }
  return best
}
const ceil = Math.ceil
export function align(g, active) {
  for (let e of active) {
    e.basis = e.cross ? (e.dz > 0 ? 2 : 3) : e.axis
    e.frame = frames[e.basis]
  }
  for (let n of g.nodes.values()) joint(n)
  for (let e of active) {
    const { a, b, frame: f } = e
    const x = a.mx + wrapDelta(b.mx - a.mx)
    e.lo = uAt(f, a.mx, a.mz)
    e.hi = uAt(f, x, b.mz)
    e.va = vAt(f, a.mx, a.mz)
    e.vb = vAt(f, x, b.mz)
    assert(e.hi > e.lo + 926)
    e.chart = e.cross ? diagonal(e) : cardinal(g, e)
  }
}
