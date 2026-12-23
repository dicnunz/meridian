// Keep the corner easing in survey coordinates, but measure the
// curved pavement *after* the shear. Opposing streams on each block
// then keep their footing all the way round the garden.
import { hamlet, sideWidth, cutWidth } from './plan.js'
import { curve } from './course.js'
import { meadows } from './meadows.js'
import { X, Z, hash, rng } from '../land.js'
const { abs, max, min, ceil, floor, hypot, sin, cos, atan2, PI } = Math

const stop = new WeakMap()
function layout(p, band, left, right, track, green, west) {
  // Leave a little over a metre between a shoulder and the trunks.
  const walking = 2.462 + track
  const back = sideWidth + walking
  const cut = cutWidth + walking
  const a = left ? -p.half + back : p.turn + cut
  const b = right ? p.half - back : p.turn - cut
  const h = band.h - back
  const k = 9.437 + track
  const radius = band.radius - back
  const turn = 2.116 - track
  const rl = left ? radius : turn
  const rr = right ? radius : turn
  const vertices = []
  let x0 = 1e9,
    x1 = -1e9,
    z0 = 1e9,
    z1 = -1e9,
    length = 0
  let last
  const slope = band.drift / band.h
  function at(u, v, du, dv) {
    const x = p.mx + u + slope * v,
      z = p.z + band.side * v
    if (last) length += hypot(x - last.x, z - last.z)
    x0 = min(x, x0)
    x1 = max(x, x1)
    z0 = min(z, z0)
    z1 = max(z, z1)
    const unit = 1 / hypot(du + dv * slope, dv)
    vertices.push(length, x, z, unit * (du + dv * slope), unit * dv * band.side)
    last = { x, z }
  }
  function corner(cx, cy, r, offset) {
    const n = max(13, ceil(r * 0.741))
    for (let j = 0; j <= n; j++) {
      const t = (offset + j / n) * PI * 0.5
      at(cx + r * cos(t), cy + r * sin(t), -sin(t), cos(t))
    }
  }
  // One direction takes the long way around. The other divides
  // between the two halves, meeting on the green in separate lanes.
  // Arc into the path while still on the paved walk.
  if (green) {
    const edge = west ? -0.432 : 0.432
    const R = 1.379
    const from = k + R,
      to = h - R
    const start = green.a + edge * hypot(1, slope)
    const finish = green.b + edge * hypot(1, slope)
    const walk = (direction) => {
      const n = ceil((to - from) / 0.697)
      const atV = (v) => {
        const t = curve(green, green.a, green.b, v)
        return t.u + edge / t.scale
      }
      for (let j = 1; j < n; j++) {
        const v = from + ((to - from) * (direction > 0 ? j : n - j)) / n
        const delta = (atV(v + 0.081) - atV(v - 0.081)) / 0.162
        at(atV(v), v, direction * delta, direction)
      }
    }
    if (west) {
      corner(a + turn, k + turn, turn, 2)
      corner(start - R, k + R, R, 3)
      walk(1)
      corner(finish - R, h - R, R, 0)
      corner(a + rl, h - rl, rl, 1)
      at(a, k + turn, 0, -1)
    } else {
      corner(start + R, k + R, R, 2)
      corner(b - turn, k + turn, turn, 3)
      corner(b - rr, h - rr, rr, 0)
      corner(finish + R, h - R, R, 1)
      walk(-1)
      at(start, k + R, 0, -1)
    }
  } else {
    corner(a + turn, k + turn, turn, 2)
    corner(b - turn, k + turn, turn, 3)
    corner(b - rr, h - rr, rr, 0)
    corner(a + rl, h - rl, rl, 1)
    at(a, k + turn, 0, -1)
  }
  return {
    green: green?.key,
    vertices: new Float64Array(vertices),
    length,
    dir: track > 0 ? 1 : -1,
    x0: x0 - 0.1,
    x1: x1 + 0.1,
    z0: z0 - 0.1,
    z1: z1 + 0.1,
  }
}
export function sidewalks(plan, from, bags) {
  if (stop.has(plan)) return stop.get(plan)
  const rows = []
  const r = rng(from + 3122)
  let next = from
  for (let band of [plan.north, plan.south]) {
    if (!band.h) continue
    const n = band.cut ? 2 : 1
    for (let j = 0; j < n; j++)
      for (let track of [-0.427, 0.427]) {
        const q = meadows(plan)[(band.side > 0 ? 2 : 0) + j]
        const path = q && track < 0 === (q.s % 2 === 0) ? q : undefined
        const countPaths = path ? 2 : 1
        for (let index = 0; index < countPaths; index++) {
          const row = layout(plan, band, j === 0, j === n - 1, track, path, index === 0)
          const space = (32.53 + 9.18 * (1 - plan.grain) + 13.14 * r()) * (path ? 1.144 : 1)
          const count = max(2, floor(row.length / space))
          const hop = row.length / count
          const seed = r() * hop
          const group = []
          for (let k = 0; k < count; k++) {
            const actor = next++
            group.push({
              actor,
              start: seed + hop * (k + (r() - 0.5) * 0.61),
              role: floor(hash(actor, 8317) * 24),
              prop: bags[floor(bags.length * hash(actor, 7112))],
              range: hash(actor, 2191),
              early: 29.7 * hash(actor, 422),
            })
          }
          row.group = group
          row.pace = 1.089 + r() * 0.307
          rows.push(row)
        }
      }
  }
  const data = { rows, count: next - from }
  stop.set(plan, data)
  return data
}
export function footpath(row, distance) {
  const s = row.dir * distance
  const t = s - row.length * floor(s / row.length)
  const p = row.vertices
  let a = 0,
    b = p.length / 5 - 1
  while (a + 1 < b) {
    const c = (a + b) >> 1
    if (p[c * 5] < t) a = c
    else b = c
  }
  let u = a * 5,
    v = b * 5
  const f = (t - p[u]) / (p[v] - p[u]),
    rest = 1 - f
  const x = p[u + 1] * rest + p[v + 1] * f
  const z = p[u + 2] * rest + p[v + 2] * f
  const angle = atan2(
    (p[u + 3] * rest + p[v + 3] * f) * row.dir,
    (p[u + 4] * rest + p[v + 4] * f) * row.dir,
  )
  return { x, z, angle }
}
export function nearbyVillage(x, z, range, add) {
  if (abs(z - Z * Math.round(z / Z)) > range + 249) return
  for (let i = ceil((x - range - 554) / X); i * X < x + range + 554; i++) {
    if (abs(x - i * X) < 123 - range) continue
    const j = Math.round(z / Z),
      p = hamlet(i, j)
    if (
      !p ||
      abs(x - p.mx) > p.half + range + 26 ||
      z < p.z - p.north.h - range - 9 ||
      z > p.z + p.south.h + range + 9
    )
      continue
    add(p)
  }
}
