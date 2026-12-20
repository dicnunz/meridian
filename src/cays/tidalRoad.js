// Follow each directed bank. Taking the first street to the right
// traces the faces of the bridge graph. The resulting routes share
// no lane and need no signals or invisible turnarounds at the edge.
import { islands, harbour } from './book.js'
const { sin, cos, PI, ceil, floor, min, max, hypot, sqrt, atan2 } = Math
const width = 2.142,
  inside = 4.443,
  cross = width + inside
const orbit = 3.89,
  gap = 7.883
function arcs() {
  const outlets = new Map()
  for (let o of islands) {
    const ways = o.links.map((b, k) => (b && !b.outer ? k : -1)).filter((k) => k >= 0)
    for (let j = 0; j < ways.length; j++) {
      const exit = ways[j]
      const entry = (ways[(j + 1) % ways.length] + 2) % 4
      const b = o.links[exit]
      const next = b.from === o ? b.to : b.from
      const turn = (exit - entry + 4) % 4
      const key = o.id * 4 + entry
      outlets.set(key, {
        key,
        o,
        entry,
        exit,
        turn,
        b,
        next: next.id * 4 + exit,
        arm: turn === 2 ? gap : cross,
      })
    }
  }
  const circuits = []
  while (outlets.size) {
    const path = []
    let item = outlets.values().next().value
    do {
      path.push(item)
      outlets.delete(item.key)
      item = outlets.get(item.next)
    } while (item)
    if (path.at(-1).next !== path[0].key) throw Error('Open bridge route')
    circuits.push(path)
  }
  return circuits
}
function segments(steps, index) {
  const points = []
  let prior,
    total = 0
  const top = 9.737 + 1.06 * sin(index * 573)
  for (let i = 0; i < steps.length; i++) {
    const a = steps[i],
      b = steps[(i + 1) % steps.length]
    const { turn, o, arm } = a
    const bearing = a.entry * 0.5 * PI
    const c = cos(bearing),
      s = sin(bearing)
    function point(u, v, theta = 0, radius = 0, tag = 0) {
      const x = o.x + harbour.x + u * c - v * s,
        z = o.z + harbour.z + v * c + u * s
      if (prior) {
        const len = hypot(x - prior.x, z - prior.z)
        if (len < 0.00001) {
          prior.v = min(prior.v, radius ? sqrt(2.921 * radius) : top)
          return
        }
        total += len
      }
      const heading = bearing + theta
      const fx = sin(heading),
        fz = -cos(heading)
      prior = { x, z, fx, fz, d: total, v: radius ? sqrt(2.921 * radius) : top, curve: tag, link: i, t: 0 }
      points.push(prior)
    }
    if (turn === 2) {
      // Start opening the steering a full car length before reaching
      // the mouth. The circular part is 7.78 m across at axle height.
      for (let j = 0; j <= 45; j++) {
        const d = j / 45
        point(
          width + (orbit - width) * (0.5 - 0.5 * cos(PI * d)),
          gap * (1 - d),
          atan2((orbit - width) * PI * 0.5 * sin(PI * d), gap),
          orbit,
          2,
        )
      }
      for (let j = 1; j <= 76; j++) {
        const t = (j * PI) / 76
        point(orbit * cos(t), -orbit * sin(t), -t, orbit, 2)
      }
      for (let j = 1; j <= 45; j++) {
        const d = 1 - j / 45
        point(
          -(width + (orbit - width) * (0.5 - 0.5 * cos(PI * d))),
          gap * (1 - d),
          -PI - atan2((orbit - width) * PI * 0.5 * sin(PI * d), gap),
          orbit,
          2,
        )
      }
    } else if (turn === 1 || turn === 3) {
      const sign = turn === 3 ? -1 : 1
      const r = cross - sign * width
      const n = ceil((PI * 0.5 * r) / 0.173)
      for (let j = 0; j <= n; j++) {
        const t = (j / n) * PI * 0.5
        point(sign * (cross - r * cos(t)), cross - r * sin(t), sign * t, r, turn)
      }
    } else {
      point(width, arm)
      point(width, 0)
      point(width, -arm)
    }
    a.out = total
    const length = hypot(o.x - b.o.x, o.z - b.o.z) - arm - b.arm
    // Straight lane measure excludes both junction arcs.
    const incoming = a.exit * PI * 0.5
    const n = ceil(length / 2.07)
    for (let j = 1; j < n; j++) {
      const delta = (length * j) / n
      const u = cos(incoming - bearing),
        v = sin(incoming - bearing)
      point(u * width + v * (arm + delta), -(arm + delta) * u + width * v, incoming - bearing)
    }
    a.length = length
  }
  const first = points[0]
  const length = total + hypot(first.x - prior.x, first.z - prior.z)
  const count = points.length
  // Use two complete passes to carry both limits through distance 0.
  for (let i = 0; i < count * 2; i++) {
    const o = points[i % count],
      p = points[(i + 1) % count]
    const ds = p.d - o.d + (p.d === 0 ? length : 0)
    p.v = min(p.v, sqrt(o.v * o.v + 2 * 1.753 * ds))
  }
  for (let i = count * 2 - 1; i >= 0; i--) {
    const o = points[i % count],
      p = points[(i + 1) % count]
    const ds = p.d - o.d + (p.d === 0 ? length : 0)
    o.v = min(o.v, sqrt(p.v * p.v + 2 * 2.441 * ds))
  }
  points.push({ ...first, d: length })
  const lookup = new Uint16Array(ceil(length))
  for (let i = 0; i < count; i++) {
    const a = points[i],
      b = points[i + 1]
    b.t = a.t + (2 * (b.d - a.d)) / (a.v + b.v)
    for (let j = ceil(a.d); j < b.d; j++) lookup[j] = i
  }
  return { index, points, length, period: points[count].t, steps, lookup, top }
}
let lanes
export const routes = () => (lanes ??= arcs().map(segments))
export function roadAt(lane, d, p = {}) {
  const { points, length } = lane
  const s = d - floor(d / length) * length
  let i = lane.lookup[floor(s)] ?? 0
  while (i + 1 < points.length - 1 && points[i + 1].d < s) i++
  const a = points[i],
    b = points[i + 1]
  const l = b.d - a.d,
    u = (s - a.d) / l
  p.x = a.x + (b.x - a.x) * u
  p.z = a.z + (b.z - a.z) * u
  p.fx = a.fx + (b.fx - a.fx) * u
  p.fz = a.fz + (b.fz - a.fz) * u
  p.speed = a.v + (b.v - a.v) * u
  p.curve = a.curve || b.curve
  p.link = a.link
  p.point = i
  return p
}
export function mileage(lane, t) {
  const { points, period } = lane
  t -= floor(t / period) * period
  let i = 0,
    j = points.length - 1
  while (j > i + 1) {
    const k = (i + j) >> 1
    if (points[k].t > t) j = k
    else i = k
  }
  const a = points[i],
    b = points[j],
    dt = t - a.t
  return a.d + dt * (a.v + (0.5 * dt * (b.v - a.v)) / (b.t - a.t))
}
export function align(x, z, angle, snap = 95, filter = null) {
  const u = sin(angle),
    v = -cos(angle)
  let best = null,
    cost = Infinity
  for (let lane of routes()) {
    const points = lane.points
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i]
      if (filter && !filter(lane, a, b)) continue
      const span = b.d - a.d
      const dx = x - a.x,
        dz = z - a.z
      if (dx * dx + dz * dz > (snap + span) ** 2) continue
      const t = min(1, max(0, (dx * (b.x - a.x) + dz * (b.z - a.z)) / (span * span)))
      const d = a.d + t * span,
        p = roadAt(lane, d)
      const dist = hypot(p.x - x, p.z - z)
      if (dist > snap) continue
      const heading = u * p.fx + v * p.fz,
        energy = dist - 5.82 * heading
      if (energy >= cost) continue
      cost = energy
      best = { lane, d, dist, heading, p }
    }
  }
  return best
}
