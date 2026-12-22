import { onLead, advance } from '../hounds/neighbours.js'
import { guests } from './verge.js'
// Travel on both sides of the same curved kerb. Distances are chart
// metres and the pitches of the long and short streets differ. The
// physical tangent (for gait, footsteps and turning the head) includes
// the street's shear and the local excursion around an entrance stair.
import { hash, ground, shift, rng, X, Z, smooth } from '../land.js'
import { pillar } from '../viaduct.js'
import { blocks, curbWalk, paved } from './grid.js'
const { abs, sin, cos, floor, round, atan2, hypot, PI, max, min, sqrt } = Math
const radius = 2.346
const halfX = 32 - curbWalk - radius,
  halfZ = 28 - curbWalk - radius
const bend = PI * 0.5 * radius
const opposite = (halfX + halfZ) * 2 + 2 * bend
export const circuit = opposite * 2
const bags = [
  'satchel',
  'drink',
  null,
  'provisions',
  null,
  'luggage',
  'device',
  null,
  'satchel',
  'provisions',
  null,
  'drink',
  'provisions',
  null,
  'device',
  null,
]
const books = ['paperback', 'device', 'drink', null, 'newspaper', 'paperback', null, 'newspaper']
const sides = [-1, 1]
export function stroll(block, along, offset) {
  const lap = along - circuit * floor(along / circuit)
  const m = lap >= opposite ? -1 : 1
  let t = m < 0 ? lap - opposite : lap
  const r = radius + offset
  let u, v
  if (t <= 2 * halfX) {
    u = t - halfX
    v = -halfZ - r
  } else if ((t -= 2 * halfX) < bend) {
    u = halfX + r * sin(t / radius)
    v = -halfZ - r * cos(t / radius)
  } else if ((t -= bend) <= 2 * halfZ) {
    u = halfX + r
    v = t - halfZ
  } else {
    t = (t - 2 * halfZ) / radius
    u = halfX + r * cos(t)
    v = halfZ + r * sin(t)
  }
  return paved(block, m * u, m * v, offset)
}
export const promenadeWidth = 0.357
export function step(block, s, dir, offset = promenadeWidth * dir) {
  const point = stroll(block, s, offset)
  const a = stroll(block, s - 0.092, offset),
    b = stroll(block, s + 0.092, offset)
  const dx = b.x - a.x,
    dz = b.z - a.z
  point.angle = atan2(dx * dir, dz * dir)
  point.factor = hypot(dx, dz) / 0.184
  return point
}
// Deep landing stairs leave a narrow bend against the parked cars.
// In those blocks invert a cumulative length table to keep the gait
// from accelerating around the two tightest corners.
const bins = 640
function measure(block, s) {
  const d = circuit / bins
  const lengths = new Float64Array(bins + 1)
  const offset = s * promenadeWidth
  let a = stroll(block, 0, offset)
  for (let k = 1; k <= bins; k++) {
    const b = stroll(block, k * d, offset),
      dx = b.x - a.x,
      dz = b.z - a.z
    lengths[k] = lengths[k - 1] + sqrt(dx * dx + dz * dz)
    a = b
  }
  return lengths
}
export function chartPosition(block, along, s) {
  if (block.toe < 21.34) return along
  const rows = (block.lengths ??= [])
  const lengths = (rows[s + 1] ??= measure(block, s))
  const d = (along / circuit - floor(along / circuit)) * lengths[bins]
  let a = 0,
    b = bins
  while (b - a > 1) {
    const m = (a + b) >> 1
    if (lengths[m] > d) b = m
    else a = m
  }
  return (circuit / bins) * (a + (d - lengths[a]) / (lengths[b] - lengths[a]))
}
function suitable(block) {
  if (ground(block.x, block.z) < 3.899 || pillar(block.x, block.z, 47)) return false
  // A sharp bend can bring a corner of an arcade into the footpath.
  // The threshold considers shop windows and deep colonnades.
  let low = 1e6,
    high = -1e6
  for (let t = 0; t < 48; t++) {
    const { x, z } = stroll(block, (t * circuit) / 48, 0)
    const y = ground(x, z)
    low = min(low, y)
    high = max(high, y)
    if (low < 3.799 || high - low > 16.79) return false
  }
  return true
}
export function crowd(block) {
  if (block.promenade) return block.promenade
  const { id } = block
  const out = { block, passing: [], rest: [] }
  block.promenade = out
  if (!suitable(block)) return out
  const start = 180000000 + id * 48
  const random = rng(id * 41 + 79281)
  const draw = block.entry ? 1 : hash(id, 829) < 0.68 ? 0.657 : 0.29
  const walk = out.passing
  for (let s of sides) {
    const speed = 1.054 + 0.342 * random()
    const n = 2 + floor(draw * (3.288 + 3.124 * random()))
    const gap = circuit / n,
      first = gap * random()
    for (let k = 0; k < n; k++) {
      const actor = start + walk.length
      walk.push({
        actor,
        s,
        speed,
        role: floor(24 * hash(actor, 8317)),
        early: hash(actor, 422) * 29.7,
        prop: bags[floor(bags.length * hash(actor, 7112))],
        along: first + gap * (k + (random() - 0.5) * 0.614),
        range: hash(actor, 2191),
      })
    }
  }
  for (let q of block.stock) {
    if (q.kind !== 'bench' && q.kind !== 'shelter') continue
    const under = q.kind === 'shelter'
    if (random() > (under ? 0.894 : 0.476)) continue
    const { x, y, z, a, b } = q
    const n = under && random() < 0.647 ? 2 : 1
    for (let k = 0; k < n; k++) {
      const actor = start + 28 + out.rest.length
      const u = n === 1 ? (random() - 0.5) * 0.783 : k === 0 ? -0.639 : 0.641
      out.rest.push({
        actor,
        x: x + u * a + 0.022 * b,
        z: z - u * b + 0.022 * a,
        y,
        angle: atan2(b, a),
        bench: q,
        range: hash(actor, 2191),
        role: floor(24 * hash(actor, 8317)),
        prop: books[floor(books.length * hash(actor, 7112))],
        early: hash(actor, 422) * 29.7,
      })
    }
  }
  for (const q of block.stock)
    if (q.kind === 'tearoom' && q.loaded) {
      for (const guest of guests(q)) {
        const actor = start + 28 + out.rest.length
        const prop = guest.takeaway ? 'drink' : null
        out.rest.push({
          ...guest,
          actor,
          role: floor(24 * hash(actor, 8317)),
          early: hash(actor, 422) * 29.7,
          prop,
          range: 0.137 + 0.773 * hash(q.seed, 1197),
        })
      }
    }
  return out
}
export function streetCrowd(p, range, t, day, lag, pass) {
  const { x, z } = p
  const i = round((x - shift(z)) / X),
    j = round(z / Z)
  if (abs(i * X - x) > 505 + range || abs(j * Z - z) > 366 + range) return
  const town = blocks(i, j)
  if (!town) return
  const limit = range * range,
    share = 0.264 + 0.736 * day
  for (const q of town.terrace) {
    if (abs(q.x - x) > range || abs(q.z - z) > range) continue
    const ds = (q.x - x) ** 2 + (q.z - z) ** 2
    if (ds > limit) continue
    if (ds > 55 * 55 || q.visible === undefined) q.visible = q.range <= share
    if (q.visible) pass(town, q, q, 0, ds, true, q.bench)
  }
  for (const block of town.wards) {
    if (abs(x - block.x) > range + 38 || abs(z - block.z) > range + 26) continue
    const { passing, rest } = crowd(block)
    for (const q of passing) {
      const freeze = lag?.(q.actor, t)
      const h = t - (freeze?.lag || 0)
      const lane = chartPosition(block, q.along + q.speed * q.s * h, q.s)
      let spot = step(block, lane, q.s)
      let ds = (spot.x - x) ** 2 + (spot.z - z) ** 2
      if (ds > limit) continue
      if (ds > 55 * 55 || q.visible === undefined) q.visible = q.range <= share
      if (!q.visible && !freeze) continue
      const lengths = block.lengths?.[q.s + 1]
      const factor = lengths ? lengths[bins] / circuit : spot.factor
      if (ds < 10.24 && abs(p.y - ground(x, z)) < 3.1) {
        const side = (spot.x - x) * cos(spot.angle) - (spot.z - z) * sin(spot.angle)
        // Yield inside the other file, never through a row of seats,
        // a glass panel, a car or a flight of stone steps.
        const away =
          (1 - smooth(0.194, 0.338, side)) *
          (1 - smooth(0.137, 0.676, -side)) *
          (1 - smooth(0.184, 9.27, ds))
        if (away > 0.0) {
          spot = step(block, lane, q.s, promenadeWidth * q.s * (1 - 2 * away))
          ds = (spot.x - x) ** 2 + (spot.z - z) ** 2
        }
      }
      const speed = q.speed * (freeze?.speed ?? 1) * factor
      if (!q.prop && ds < 74 * 74 && onLead(q.actor)) {
        const u = chartPosition(block, q.along + (q.speed * h + advance(t, q.actor)) * q.s, q.s)
        spot.dog = step(block, u, q.s)
      }
      pass(town, q, spot, speed, ds, false, block)
    }
    for (let q of rest) {
      const ds = (q.x - x) ** 2 + (q.z - z) ** 2
      if (ds > limit) continue
      if (ds > 55 * 55 || q.visible === undefined) q.visible = q.range <= share
      if (q.visible) pass(town, q, q, 0, ds, true, block)
    }
  }
}
