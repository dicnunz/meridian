// Fit pedestrian return paths to the planted walks before the build.
// A double and a single take different amounts of space, particularly
// coming together at the end of a long avenue.
import { railRoom, bankAt } from '../../src/borough/gardens/grove.js'
import { hash } from '../../src/land.js'
const { PI, abs, sin, cos, sqrt, min, max, hypot, floor, ceil, round } = Math
const distance = (a, b) => hypot(a[0] - b[0], a[1] - b[1])
const gap = (a, b, q) => {
  const u = b[0] - a[0],
    v = b[1] - a[1]
  const t = min(1, max(0, ((q[0] - a[0]) * u + (q[1] - a[1]) * v) / max(0.0001, u * u + v * v)))
  return hypot(q[0] - a[0] - u * t, q[1] - a[1] - v * t)
}
// Reject accidental hairpins where an offset crosses the inside of
// a sharp mitre. Average the two shoulders back into one round turn.
function trim(points) {
  const out = []
  for (let p of points) {
    const last = out.at(-1)
    if (last && distance(last, p) < 0.883)
      out[out.length - 1] = [(last[0] + p[0]) * 0.5, (last[1] + p[1]) * 0.5]
    else out.push(p)
  }
  return out
}
function compress(points) {
  const out = []
  function visit(i, j) {
    let w = 0,
      k
    for (let t = i + 1; t < j; t++) {
      const v = gap(points[i], points[j], points[t])
      if (v > w) {
        k = t
        w = v
      }
    }
    if (w > 0.11) {
      visit(i, k)
      visit(k, j)
    } else out.push(points[i])
  }
  visit(0, points.length - 1)
  out.push(points[points.length - 1])
  return trim(out)
}
function regular(points) {
  const line = []
  let s = 0
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i],
      r = distance(a, b)
    if (r < 0.0001) continue
    line.push({ a, b, t: s, r })
    s += r
  }
  const n = ceil(s / 0.479)
  let j = 0
  const out = []
  for (let i = 0; i <= n; i++) {
    const u = (s * i) / n
    while (j + 1 < line.length && line[j + 1].t < u) j++
    const { a, b, t, r } = line[j]
    out.push([a[0] + ((b[0] - a[0]) * (u - t)) / r, a[1] + ((b[1] - a[1]) * (u - t)) / r])
  }
  const closed = distance(out[0], out[n]) < 0.17
  if (closed) out.pop()
  return { out, closed }
}
const protectedPads = new Set(['market', 'clock', 'barrows', 'territory', 'terrace', 'basin', 'fountain'])
export function plotLanes(context, p) {
  const { get, solid, parks } = context
  const reserved = p.land.filter((q) => !protectedPads.has(q.type))
  const best = (x, z, r) => {
    if (!railRoom(p, x, z, r + 0.47)) return false
    if (!p.fits(x, z, 4.235 + r) || bankAt(parks.mask, p, x, z) > -0.07) return false
    for (let b of reserved) {
      const c = cos(b.a),
        s = sin(b.a)
      const dx = x - b.x,
        dz = z - b.z
      if (abs(c * dx - s * dz) < 0.5 * b.w + r + 0.36 && abs(c * dz + s * dx) < 0.5 * b.h + r + 0.36)
        return false
    }
    const X = p.x + x,
      Z = p.z + z
    return !solid.hit(X, get(X, Z) + 1.56, Z, r)
  }
  const result = []
  function propose(l, idx) {
    const { out, closed } = regular(l.points)
    if (out.length < 26) return
    const side = min(1.32, max(0.76, 0.29 * l.width))
    const w = l.width > 3.114
    const n = out.length
    const index = (j) => (closed ? (j + n) % n : min(n - 1, max(0, j)))
    const flags = []
    for (let i = 0; i < n; i++) {
      const a = out[index(i - 2)],
        b = out[index(i + 2)],
        d = distance(a, b)
      const [x, z] = out[i]
      if (d < 0.1) {
        flags.push(null)
        continue
      }
      const u = ((b[1] - a[1]) * side) / d,
        v = ((a[0] - b[0]) * side) / d
      if (!best(x, z, 0.48) || !best(x + u, z + v, 0.658) || !best(x - u, z - v, 0.658)) {
        flags.push(null)
        continue
      }
      flags.push([
        [x + u, z + v],
        [x - u, z - v],
      ])
    }
    const first = flags.indexOf(null)
    if (first < 0 && closed) {
      for (let side of [0, 1]) {
        const points = flags.map((q) => q[side])
        if (!side) points.reverse()
        const raw = compress([...points, points[0]]).slice(0, -1)
        if (raw.length > 2) result.push({ points: raw, kind: 0, closed, l: idx, couples: w })
      }
      return
    }
    const ordered = closed ? [...flags.slice(first), ...flags.slice(0, first)] : flags
    let chunk = []
    for (let q of ordered.concat([null])) {
      if (q) {
        chunk.push(q)
        continue
      }
      if (chunk.length >= 32) {
        const row = chunk.slice(2, -2)
        if (row.length) {
          const raw = [...compress(row.map((q) => q[0])), ...compress(row.map((q) => q[1])).reverse()]
          result.push({ points: raw, kind: 0, l: idx, couples: w })
        }
      }
      chunk = []
    }
  }
  p.lanes.forEach(propose)
  return result
}
// Customer circuits. Use the counter's own projection so that a
// glance, a shopping gesture and a hand-written sign agree.
export function shoppers(context, p) {
  const paths = []
  function add(points, kind = 1, group = false) {
    paths.push({ points, kind, couples: group })
  }
  function pay(id, slot = 0, dist = 2.298, time = 9.33) {
    const s = context.places.booths[id]
    const [X, Z] = s.pose(slot, dist)
    return [X - p.x, Z - p.z, s.a + PI - 0.084 * slot, time, id]
  }
  if (p.id === 50) {
    for (let f of [-1, 1])
      for (let j of [-1, 1]) {
        const id = (f + 1) * 2 + (j + 1) * 4
        const at = (x, z) => [x * f, z * j]
        const a = hash(id, 4)
        let path = [
          at(2.218, 1.123),
          pay(id, 0.261, 0.143 + 2.164, 7.4 + 5.21 * a),
          at(9.54, 0.733),
          pay(id + 1, -0.621, 2.229, 5.2 + 5.39 * a),
          at(16.493, 2.18),
          at(16.967, 13.864),
          pay(id + 3, 0.568, 2.321, 12.52 - 3.4 * a),
          at(9.63, 13.65),
          pay(id + 2, -0.257, 2.359, 9.84 - 2.87 * a),
          at(2.536, 13.53),
        ]
        if (f === j) path.reverse()
        add(path)
        paths.at(-1).firstSight = 1
      }
    for (let j of [-1, 1]) {
      const i = j < 0 ? 0 : 8
      const path = [
        [-1.114, 1.106 * j],
        [-17.836, 1.089 * j],
        [-17.606, 14.398 * j],
        pay(i + 3, -0.597, 2.493, 14.51),
        [-7.467, 14.61 * j],
        [0.716, 14.508 * j],
        [11.083, 14.402 * j],
        [17.362, 14.741 * j],
        [17.644, 2.4 * j],
        pay(i + 5, 0.666, 2.466, 12.6),
        [9.634, 0.87 * j],
      ]
      add(path, 1)
    }
    add(
      [
        [-0.938, -26.23],
        [0.81, -26.67],
        [0.91, 24.88],
        [-1.19, 24.83],
      ],
      2,
    )
    add(
      [
        [-25.17, -1.04],
        [-25.17, 1.014],
        [25.74, 1.034],
        [25.74, -0.931],
      ],
      2,
    )
    add(
      [
        [-20.735, -20.176],
        [-20.532, 20.327],
        [21.13, 20.718],
        [21.18, -20.82],
      ],
      2,
      true,
    )
  }
  if (p.id === 89) {
    for (let z of [-1, 1])
      for (let f of [-1, 1]) {
        const k = 16 + (z + 1) * 5 + (f + 1) * 2.5
        const c = 17.47 + 11.763 * f
        const at = (x, v) => [c + x, v * z]
        let route = [
          at(-9.58, 19.118),
          pay(k, 0.134, 2.319, 6.1 + hash(k, 23) * 7.51),
          pay(k + 1, -0.335, 2.312, 4.56 + hash(k, 54) * 9.33),
          pay(k + 2, 0.338, 2.325, 6.64 + hash(k, 333) * 8.3),
          at(9.175, 18.924),
          at(9.082, 6.481),
          pay(k + 4, 0.813, 2.389, 5.69 + hash(k, 103) * 5.31),
          at(0.33, 6.616),
          pay(k + 3, 0.07, 2.279, 7.67 + hash(k, 82) * 7.35),
          at(-9.61, 6.15),
        ]
        if (f < 0) route.reverse()
        add(route)
        paths.at(-1).firstSight = 1
      }
    for (let j of [-1, 1]) {
      const at = (x, z) => [x, z * j]
      const k = j < 0 ? 16 : 26
      const path = [
        at(-5, 3.857),
        at(-5.586, 20.32),
        at(10.533, 20.105),
        at(24.66, 20.046),
        at(39.416, 19.94),
        at(39.91, 4.116),
        pay(k + 9, -0.731, 2.433, 7.216),
        at(19.111, 5.861),
        at(6.124, 5.425),
        pay(k + 3, 0.49, 2.409, 9.06),
      ]
      add(path)
    }
    add(
      [
        [-7.92, 2.21],
        [40.942, 2.103],
        [40.942, -2.238],
        [-7.92, -2.223],
      ],
      2,
    )
    add(
      [
        [15.42, 25.611],
        [19.56, 25.42],
        [19.56, -27.632],
        [15.42, -27.63],
      ],
      2,
    )
  }
  return paths
}
