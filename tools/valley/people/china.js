// Reconstruct the dressed arm and its finger controls from the same
// weighted vertices used in a close view. Sample against the surveyed
// table tops and a conservative envelope for cups and saucers.
import { seatPlan, dimensions, joints } from './seating.js'
import { hospitality } from '../../../src/valley/people/seated.js'
import { garment } from '../../../src/cast.js'
import { dressFor } from '../../../src/borough/footways/wardrobes.js'
import { clamp } from '../../../src/land.js'
import './crossCut.js'
import assert from 'node:assert/strict'

const seats = seatPlan(process.argv[2])
const cache = new Map(),
  m = joints()
let bodyHits = 0,
  closest = 100,
  chest
let tests = 0,
  frames = 0,
  peak = 0,
  over = 0,
  bad = new Set(),
  crockery = 0,
  worst,
  least = 1,
  service
function arms(id) {
  if (cache.has(id)) return cache.get(id)
  const g = garment(id, 2),
    a = g.attributes
  const { position: p, tint: t, joint: j, alternate: b, lidDelta: lid, smileDelta: open } = a
  const arms = []
  for (let i = 0; i < p.count; i++) {
    const k = j.getX(i),
      code = t.getW(i)
    if (k < 9 || k > 14) continue
    const f =
      code < 1.4 &&
      code > 1.1 &&
      [11, 14].includes(k) &&
      open.getX(i) ** 2 + open.getY(i) ** 2 + open.getZ(i) ** 2 > 0.5
        ? 0.113
        : 0
    let other = code >= 15 ? b.getW(i) : 0
    arms.push({
      k,
      x: p.getX(i),
      y: p.getY(i),
      z: p.getZ(i),
      dx: f * lid.getX(i),
      dy: f * lid.getY(i),
      dz: f * lid.getZ(i),
      j: Math.floor(other),
      mix: other % 1,
      X: b.getX(i),
      Y: b.getY(i),
      Z: b.getZ(i),
      code,
    })
  }
  assert(arms.length > 480)
  cache.set(id, arms)
  return arms
}
const { abs, min, max, sin, cos, sqrt } = Math
const by = {}
for (let step = 0; step < +(process.env.SAMPLES || 88); step++) {
  const clock = 0.0713 + step * 0.54781
  seats(clock, (name, table, x, z, a, t, num, pose) => {
    if (!table) return
    const round = !!table.r
    const { id, who, size, width } = dimensions(num, pose)
    const model = pose.borough ? dressFor(id, who) : id
    const points = arms(model)
    const height = pose.atTable
    const lateral = sin(a) * width,
      across = cos(a) * width
    const dx = x - table.x,
      dz = z - table.z,
      r = sqrt(dx * dx + dz * dz)
    const quay = table.r > 0.6
    const tx = sin(table.a || 0),
      tz = cos(table.a || 0)
    // The little china service, handle, saucer, cutlery and biscuits
    // are not centred directly in front of the chair.
    const side = dx * tz - dz * tx > 0 ? 1 : -1
    const u = quay ? -side * tz : -dx / r,
      v = quay ? side * tx : -dz / r
    const cx = quay ? side * (0.402 * tz + 0.042 * tx) : -0.356 * u + 0.047 * v
    const cz = quay ? side * (0.042 * tz - 0.402 * tx) : -0.356 * v - 0.047 * u
    const bench = pose.aboard
    hospitality(m, id, t, pose.look || 0, pose.role, size, bench, pose.counter, pose.exchange, height)
    const grip = clamp(m.grasp - 3)
    frames++
    for (let h of points) {
      const x = h.x + h.dx * grip,
        y = h.y + h.dy * grip,
        z = h.z + h.dz * grip
      const el = m[h.k].elements
      let X = el[0] * x + el[4] * y + el[8] * z + el[12],
        Y = el[1] * x + el[5] * y + el[9] * z + el[13],
        Z = el[2] * x + el[6] * y + el[10] * z + el[14]
      if (h.mix) {
        const b = m[h.j].elements
        X += (b[0] * h.X + b[4] * h.Y + b[8] * h.Z + b[12] - X) * h.mix
        Y += (b[1] * h.X + b[5] * h.Y + b[9] * h.Z + b[13] - Y) * h.mix
        Z += (b[2] * h.X + b[6] * h.Y + b[10] * h.Z + b[14] - Z) * h.mix
      }
      if (h.k === 11 || h.k === 14) {
        const c = m[0].elements
        const x = X - c[12],
          z = Z - c[14],
          y = Y - c[13]
        const a = x * c[0] + y * c[1] + z * c[2]
        const b = x * c[8] + y * c[9] + z * c[10] - 0.016
        const d = x * c[4] + y * c[5] + z * c[6]
        const chestR = max(sqrt((a / 0.176) ** 2 + (b / 0.134) ** 2) - 1, d - 0.51, -0.02 - d)
        if (chestR < closest) {
          closest = chestR
          chest = { name, time: clock, id, k: h.k, a, b, d }
        }
        if (chestR < 0) bodyHits++
      }
      const q = dx + X * across + Z * lateral,
        s = dz + Z * across - X * lateral,
        y0 = Y * size - height
      const limit = round
        ? table.r - sqrt(q * q + s * s)
        : min(0.371 - abs(q * tz - s * tx), 0.381 - abs(q * tx + s * tz))
      const depth = min(limit, -y0, y0 + (quay ? 0.081 : round ? 0.067 : 0.041))
      if (depth > peak) {
        worst = {
          name,
          time: clock,
          id,
          model,
          k: h.k,
          offer: pose.exchange?.offer,
          lift: pose.exchange?.hand,
          code: h.code,
          q,
          s,
          y0,
        }
        peak = depth
      }
      if (depth > 0) {
        over++
        bad.add(name)
        const key = name[0] + h.k
        const entry = (by[key] ??= { n: 0, min: 0, max: 0, hi: 0 })
        entry.n++
        entry.min = min(entry.min, y0)
        entry.max = max(entry.max, limit)
        entry.hi = max(entry.hi, depth)
      }
      if (round) {
        const d = sqrt((q - cx) ** 2 + (s - cz) ** 2)
        const lateral = (q - cx) * v - (s - cz) * u,
          forward = (q - cx) * u + (s - cz) * v
        const gap = min(
          max(d - (quay ? 0.132 : 0.121), y0 - 0.037, -y0),
          max(d - (quay ? 0.128 : 0.093), y0 - (quay ? 0.131 : 0.105), -y0),
          max(
            abs(lateral - (quay ? 0.168 : -0.036)) - (quay ? 0.049 : 0.037),
            abs(forward + (quay ? 0.007 : 0.104)) - (quay ? 0.081 : 0.034),
            y0 - 0.058,
            -y0,
          ),
          max(
            abs(lateral + (quay ? 0.083 : 0.16)) - (quay ? 0.061 : 0.043),
            abs(forward - 0.016) - 0.105,
            y0 - 0.042,
            -y0,
          ),
        )
        if (gap < 0) crockery++
        if (gap < least) {
          least = gap
          service = { name, id, model, k: h.k, time: clock, s, q, y0 }
        }
      }
      tests++
    }
  })
}
console.log({
  bodyHits,
  closest,
  chest,
  frames,
  tests,
  over,
  crockery,
  worst,
  peak,
  bad: [...bad],
  least,
  service,
  by,
})
assert(Number.isFinite(least) && least < 0.7)
assert.equal(bodyHits, 0)
assert.equal(over, 0)
assert.equal(crockery, 0)
