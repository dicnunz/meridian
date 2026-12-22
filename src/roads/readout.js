// Read just the service waves within a small moving window. A car's
// identity is its phase on a complete circuit. The drawing chart, the
// delayed physical vehicle and the driver all use the same coordinates.
import { hash, mod, wrap } from '../land.js'
import { streets } from './state.js'
import { roadsInBox } from './range.js'
import { atLane, beside } from './movements.js'
import { period, service } from './pulse.js'
import { departure } from './pace.js'
const { max, floor, hypot, atan, atan2, cos, sin, abs } = Math

export function registration(l, w, k) {
  const ring = l.loop
  const slot = ring.first + mod(w - l.serial, ring.count)
  return 4 * slot + k
}
const frequencies = [0.891, 0.745, 0.571, 0.367]
export function inService(seed) {
  // A group may be a single truck or several cars with a late rider.
  // The whole circuit receives the same answer, including at the seam.
  const rank = seed & 3
  const strength = hash(seed - rank, 80763, 4295)
  return hash(seed, 76136, 3119) < frequencies[rank] + 0.424 * (strength - 0.5)
}
export function trip(l, w, at) {
  const lap = floor((w - l.serial) / l.loop.count)
  return l.roadStart + at + l.loop.length * lap
}
export function moveAlong(p, d) {
  let s = p.at + d,
    l = p.route
  while (s >= l.length) {
    s -= l.length
    p.wave += l.waves
    l = l.next
  }
  while (s < 0) {
    l = l.prev
    p.wave -= l.waves
    s += l.length
  }
  p.d += d
  p.at = s
  p.route = l
}
// Positive displacement is always towards the passenger door. Steering
// combines the road curvature and any gradual change of lane.
export function locate(p, x) {
  const l = p.route
  atLane(l, p.at, p)
  p.x = x + wrap(p.x - x)
  const drift = p.offset || 0
  if (drift) {
    p.x -= p.fz * drift
    p.z += p.fx * drift
  }
  p.mult = 1 - drift * p.curve
  let steer = atan((2.889 * p.curve) / p.mult)
  if (p.swing) {
    const change = atan(p.swing / max(2.31, p.speed * p.mult)),
      u = p.fx
    const a = cos(change),
      b = sin(change)
    p.fx = a * u - b * p.fz
    p.fz = b * u + a * p.fz
    steer += p.wheel || 0
  }
  p.lane = l.key
  p.steer = steer
  p.angle = atan2(p.fx, p.fz)
  p.axis = l.edge.basis
  p.dir = l.dir
  const n = p.at < l.length * 0.5 ? l.source : l.target
  p.i = n.i
  p.j = n.j
  const next = p.at < l.start + 2.91 ? l.from : l.to
  p.intent =
    (next === l.from || l.length - p.at < max(29, p.speed * 3) + next.mid) && abs(next.delta) > 0.36
      ? Math.sign(next.delta)
      : 0
  return p
}
function tails(v, p, t, queue) {
  const tail = queue?.get(v.seed)
  const elapsed = tail ? t - tail.stamp : Infinity
  const local = tail && elapsed >= 0 ? max(0, tail.lag - 3.239 * elapsed) : 0
  const correction = local || p.cruise?.tails?.get(v.seed) || 0
  if (local && elapsed < 0.05) {
    v.brake = tail.brake
    v.speed = tail.speed
    v.queued = true
  }
  if (correction > 0) {
    moveAlong(v, -correction)
    if (p.v < 3) v.brake = true
  }
}
const tangent = (l, s) => s - l.offset
function window(net, x, z, reach, which, direction) {
  const { lanes } = service(net)
  const data = []
  const r = reach + 39
  roadsInBox(net, x - r, z - r, x + r, z + r, (e, off, a, b) => {
    if (which !== -1 && e.basis !== which) return
    for (let side = 0; side < 2; side++) {
      const l = lanes[2 * e.id + side]
      if (direction && l.dir !== direction) continue
      const start = tangent(l, beside(l, side ? b : a))
      const end = tangent(l, beside(l, side ? a : b))
      data.push({ l, low: start - 32, high: end + 32 })
    }
  })
  return data
}
export function approach() {
  let base, cx, cz, last, sign, axis, limit
  const pose = {}
  return (p, t, each, range = 469, which = -1, direction = 0) => {
    const net = streets()
    if (!net) return
    const queues = which === -1 && p.mode === 'drive'
    const queue = queues && p.turnQueue?.until >= t ? p.turnQueue.cars : null
    const delayed = queue || (queues && p.cruise?.tails)
    const r = range + (delayed ? 109 : 0)
    // Hold the geometry for several frames and refresh it well outside
    // the drawing range. The sampler is also used at the tyre step.
    if (
      base !== net ||
      sign !== direction ||
      which !== axis ||
      r > limit ||
      Math.abs(wrap(p.x - cx)) > 51 ||
      Math.abs(p.z - cz) > 51 ||
      limit > r + 163
    ) {
      cx = p.x
      cz = p.z
      sign = direction
      axis = which
      limit = r
      base = net
      last = window(net, cx, cz, r + 57, which, direction)
    }
    for (let i = 0; i < last.length; i++) {
      const { l, low, high } = last[i]
      for (let k = 0; k < 4; k++) {
        const a = floor((t - l.to.time[k]) / period) - l.waves + 1
        const b = floor((t - l.from.time[k]) / period)
        for (let w = a; w <= b; w++) {
          const seed = registration(l, w, k)
          if (!inService(seed)) continue
          departure(l, k, t - period * w, t, pose)
          if (pose.at < low || pose.at > high) continue
          const data = {
            route: l,
            seed,
            wave: w,
            k,
            at: pose.at,
            d: trip(l, w, pose.at),
            speed: pose.speed,
            brake: pose.brake,
          }
          if (delayed) tails(data, p, t, queue)
          locate(data, p.x)
          const dx = data.x - p.x,
            dz = data.z - p.z
          if (abs(data.z) > 49997 || dx * dx + dz * dz > range * range) continue
          each(data, data.axis, data.dir, data.i, data.j, hypot(dx, dz))
        }
      }
    }
  }
}
export const throughTraffic = approach()
