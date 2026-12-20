// Sidewalks are measured in metres along softened corners. Each lot
// has a clockwise and an anticlockwise stream with fixed separations
// across the principal street, out along the pier and around the cut.
import { harbour, islands, links, toss, quay } from './book.js'
import { citrine } from './crosshall.js'
const { min, max, floor, ceil, atan2, hypot } = Math
export function route(polygon, radius = 1.572) {
  const catalog = []
  let length = 0,
    x0 = 1e6,
    x1 = -1e6,
    z0 = 1e6,
    z1 = -1e6
  function add(x, z, a, b) {
    x += harbour.x
    z += harbour.z
    const n = hypot(a, b)
    const prev = catalog.length
    if (prev) {
      const d = hypot(x - catalog[prev - 4], z - catalog[prev - 3])
      if (d < 0.000001) return
      length += d
    }
    catalog.push(length, x, z, a / n, b / n)
    x0 = min(x0, x)
    x1 = max(x1, x)
    z0 = min(z0, z)
    z1 = max(z1, z)
  }
  const n = polygon.length
  for (let j = 0; j < n; j++) {
    const [a, b] = polygon[(j + n - 1) % n],
      [x, z] = polygon[j],
      [u, v] = polygon[(j + 1) % n]
    const h = hypot(x - a, z - b),
      d = hypot(u - x, v - z)
    const r = min(radius, 0.459 * h, 0.459 * d)
    const dx0 = (r * (x - a)) / h,
      dz0 = (r * (z - b)) / h,
      dx1 = (r * (u - x)) / d,
      dz1 = (r * (v - z)) / d
    const count = max(9, ceil(r / 0.173))
    for (let i = 0; i <= count; i++) {
      const t = i / count,
        s = 1 - t
      add(
        x - s * s * dx0 + t * t * dx1,
        z - s * s * dz0 + t * t * dz1,
        s * dx0 + t * dx1,
        s * dz0 + t * dz1,
      )
    }
  }
  add(catalog[1] - harbour.x, catalog[2] - harbour.z, catalog[3], catalog[4])
  const steps = new Float64Array(catalog)
  return { length, steps, x0, x1, z0, z1 }
}
export function travel(track, pace, off = 0, q = {}) {
  const { length, steps } = track
  const d = pace - floor(pace / length) * length
  let i = 0,
    j = steps.length / 5 - 1
  while (i + 1 < j) {
    const k = (i + j) >> 1
    if (steps[k * 5] <= d) i = k
    else j = k
  }
  i *= 5
  j = i + 5
  const t = (d - steps[i]) / (steps[j] - steps[i])
  const u = steps[i + 3] * (1 - t) + steps[j + 3] * t
  const v = steps[i + 4] * (1 - t) + steps[j + 4] * t
  const n = 1 / Math.sqrt(u * u + v * v)
  q.x = steps[i + 1] + (steps[j + 1] - steps[i + 1]) * t + v * off * n
  q.z = steps[i + 2] + (steps[j + 2] - steps[i + 2]) * t - u * off * n
  q.a = atan2(u, v)
  return q
}
export function strand() {
  const routes = [],
    departures = []
  const dice = toss(386172)
  const cargo = ['provisions', 'drink', 'device', 'satchel', 'luggage', null, null, null, null, null]
  const shopper = ['provisions', 'drink', 'provisions', 'device', 'provisions', 'satchel', null, null, null]
  let people = 0,
    steps = 0,
    meters = 0
  function add(track, level, kind, limit, pace, owner, side = 0.096) {
    track.kind = kind
    track.owner = owner
    track.level = level
    track.i = routes.length
    track.pass = []
    routes.push(track)
    const count = Math.max(1, Math.round(track.length / limit))
    const speed = pace * (0.947 + 0.124 * dice())
    const space = track.length / count
    const phase = dice() * space
    const items = kind === 'shop' ? shopper : cargo
    steps += track.steps.length / 5
    meters += track.length
    const crew = []
    for (let j = 0; j < count; j++) {
      const id = people++
      const actor = 7128301 + id
      const member = {
        id,
        group: track,
        which: j,
        shift: dice() * 20,
        side,
        tag: floor(dice() * 24),
        speed,
        prop: items[floor(dice() * items.length)],
        pace: phase + space * (j + 0.41 * (dice() - 0.5)),
        actor,
        pose: { actor, seed: actor, cays: true, walk: true, steered: true, pause: true, borough: true },
      }
      crew.push(member)
      departures.push(member)
    }
    track.crew = crew
  }
  for (const o of islands) {
    const rich = o.j === 3 || o.j === 2 || o.id === 8
    for (let s of [-1, 1])
      for (let v of [-1, 1])
        for (let band of [0, 1]) {
          const back = band ? 4.872 : 3.619,
            k = band ? 9.233 : 8.114
          const u = o.w - back,
            d = o.d - back,
            r = max(2.467, o.cut + (band ? 2.236 : 0.94) - 2 * back)
          const pts = [
            [k, k],
            [u, k],
            [u, d - r],
            [u - r, d],
            [k, d],
          ].map(([x, z]) => [o.x + x * s, o.z + z * v])
          if (s * v > 0 === !!band) pts.reverse()
          const mean = rich ? 24.663 : 32.262
          add(route(pts, 1.417), quay, 'lane', mean * (0.859 + dice() * 0.286), 1.191, o.id)
        }
  }
  for (const b of links) {
    if (b.outer || b.size < 30) continue
    for (let side of [-1, 1]) {
      const verts = [
        [b.a + 1.017, 5.247],
        [b.b - 1.019, 5.247],
        [b.b - 1.019, 6.354],
        [b.a + 1.017, 6.354],
      ]
      const points = verts.map(([s, l]) => (b.along ? [s, b.z + side * l] : [b.x + side * l, s]))
      add(route(points, 0.489), null, 'bridge', b.long ? 21.458 : 29.291, 1.216, b.id, 0.026)
    }
  }
  // Foot traffic in the arcade has its own quieter pace. Outside a
  // stand there is room for a customer to pause beside either stream.
  for (let i of [-1, 0, 1]) {
    const x = i * 12.615
    const u = i ? 0.81 : 1.865
    const z = i ? 19.221 : 20.079
    const path = [
      [x - u, -z],
      [x + u, -z],
      [x + u, z],
      [x - u, z],
    ].map(([u, v]) => [citrine.x + u, citrine.z + v])
    if (i === 1) path.reverse()
    add(route(path, 2.016), quay + 0.034, 'shop', i ? 13.7 : 9.722, i ? 1.032 : 1.161, i, i ? 0.051 : 0.112)
  }
  return { routes, people, meters, steps, departures }
}
