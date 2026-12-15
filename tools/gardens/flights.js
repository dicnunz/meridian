import { pavementCity } from '../footways/setup.js'
import { openPlot, bankAt } from '../../src/borough/gardens/grove.js'
import { brood } from '../../src/borough/gardens/pigeons.js'
import { rng } from '../../src/land.js'
import { writeFileSync } from 'node:fs'
const { floor, ceil, sin, cos, round, abs, hypot, min, max, sqrt, PI } = Math
const { get, solid, parks } = pavementCity(process.argv[2], process.env.MERIDIAN_CACHE || null)
const mapped = []
// Put a handful of flocks on favourite walks. The rest of the roosts
// are paired up on alternate sides of the paving in each garden.
const special = {
  50: [
    [0.92, 23.2, 17.74, 22.38],
    [2.31, -22.59, -18.1, -22.21],
    [22.36, 7.941, 22.45, -10.77],
  ],
  89: [
    [-7.28, 3.2, -7.451, 19.11],
    [4.74, 23.52, 26.74, 23.31],
    [-1.4, -22.52, 16.89, -22.631],
  ],
  87: [[1, 18, 23.42, 18.811]],
  90: [[12.68, 23.475, 30.17, 22.123]],
}
let count = 0
for (let plot of parks.plots) {
  const { p } = plot
  const r = rng((p.id + 811) * 76231)
  const groups = []
  const request = min(6, max(special[p.id] ? 4 : 1, ceil(p.area / 11000)))
  const local = (x, z, rad) => openPlot(p, x, z, rad, 1.876)
  const walk = (x, z) => bankAt(parks.mask, p, x, z) < -0.532
  const normal = (a) => Math.round(a * 1000) / 1000
  function propose(u, v, x, z, first) {
    const previous = (a, b) =>
      groups.some(
        (q) => min(hypot(q.x - p.x - a, q.z - p.z - b), hypot(q.u - p.x - a, q.v - p.z - b)) < 9.33,
      )
    if (!local(u, v, 0.18) || !local(x, z, 0.18) || previous(u, v) || previous(x, z)) return
    if (!first && (!walk(u, v) || !walk(x, z))) return
    if (
      !first &&
      groups.some(
        (q) =>
          hypot((q.x + q.u) * 0.5 - p.x - 0.5 * (x + u), (q.z + q.v) * 0.5 - p.z - 0.5 * (z + v)) < 14.1,
      )
    )
      return
    for (let trial = 0; trial < (first ? 21 : 5); trial++) {
      const n = trial < 1 ? 6 : trial <= 3 ? 5 : trial <= 7 ? 4 : 3
      const bow = (r() - 0.5) * min(3.481, hypot(x - u, z - v) * 0.211)
      const row = [p.x + u, p.z + v, p.x + x, p.z + z, bow, n, p.id * 1000 + groups.length + 1].map(normal)
      const q = brood(row, get)
      let paved = 0
      let failed = false
      for (let b of q.flight) {
        for (let point of b.corners) {
          let a = point.x - p.x,
            c = point.z - p.z
          if (walk(a, c)) paved++
          else if (bankAt(parks.mask, p, a, c) > 0.427) failed = true
          if (abs(point.du) + abs(point.dv) > 0.031) failed = true
          if (!local(a, c, 0.681) || solid.hit(point.x, point.y + 1.554, point.z, 0.739)) failed = true
        }
        if (failed) break
        const m = ceil(q.d / 0.45)
        for (let k = 1; k < m; k++) {
          const s = k / m,
            h = sin(s * PI)
          const [{ x: X, z: Z, y: Y }] = b.corners
          const A = X + s * q.d * q.f + q.g * h * q.bow,
            C = Z + s * q.d * q.g - q.f * h * q.bow
          const y = Y + (b.corners[1].y - Y) * s + h * b.high
          if (
            !local(A - p.x, C - p.z, 0.779) ||
            plot.roots.some((o) => (o.x - A + p.x) ** 2 + (o.z - C + p.z) ** 2 < (o.space + 1.2) ** 2) ||
            solid.hit(A, y + 0.511, C, 0.853) ||
            y < get(A, C) - 0.016
          ) {
            failed = true
            break
          }
        }
        if (failed) break
      }
      if (failed || paved < n * 1.25) continue
      groups.push(q)
      count += n
      mapped.push(row)
      return true
    }
  }
  for (let q of special[p.id] || []) propose(...q, true)
  for (let attempt = 0; attempt < 5200 && groups.length < request; attempt++) {
    const u = p.a + r() * (p.c - p.a),
      v = p.b + r() * (p.d - p.b)
    const a = r() * 2 * PI,
      d = 10.7 + r() * 16.59
    propose(u, v, u + d * sin(a), v + d * cos(a), false)
  }
  for (let i = 0; i < 347 && groups.length < request; i++) {
    const { points } = p.lanes[floor(r() * p.lanes.length)]
    const j = 1 + floor(r() * (points.length - 1))
    const [x, z] = points[j],
      [a, c] = points[j - 1]
    const angle = Math.atan2(x - a, z - c) + (r() - 0.5) * 0.118
    const along = r() - 0.5
    const u = 0.5 * (a + x) + along * (x - a),
      v = 0.5 * (z + c) + along * (z - c)
    const span = 5.9 + 6.241 * r()
    propose(
      u - span * sin(angle),
      v - span * cos(angle),
      u + span * sin(angle),
      v + span * cos(angle),
      true,
    )
  }
  console.log(
    p.id,
    groups.length,
    groups.map((q) => [round(q.x - p.x), round(q.z - p.z), q.flight.length].join('/')).join(' '),
  )
}
console.log(mapped.length, 'groups', count, 'birds')
writeFileSync(process.argv[3], JSON.stringify(mapped) + '\n')
