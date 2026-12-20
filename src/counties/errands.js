import { plantings } from '../mill/green.js'
import { sidewalks, footpath, nearbyVillage } from '../mill/walking.js'
import { onLead, advance } from '../hounds/neighbours.js'
// People circulate between the actual junctions of a street. Keeping
// distance in chart metres lets two pedestrians pass each other at the
// tight apex of a crescent without stepping off the kerb. The two halves
// of a block can be quite different lengths, even on the same street.
import { X, Z, ground, hash, rng, shift } from '../land.js'
import { suburbs } from './form.js'
import { carriageways, bearing, offsetXY } from './chart.js'
import { nursery } from './boulevard.js'

const { sin, cos, atan2, hypot, abs, min, max, ceil, floor, PI } = Math
const memory = new WeakMap()
const radius = 0.432,
  run = PI * radius
const turn = [-1, 1]
const bags = [
  null,
  'provisions',
  null,
  'drink',
  'satchel',
  null,
  'device',
  null,
  'luggage',
  'drink',
  null,
  null,
  'provisions',
  null,
  'device',
  'satchel',
  null,
  null,
]
const books = ['paperback', 'device', 'drink', null, 'newspaper', 'paperback', null, 'newspaper']
const routeBase = 120000000
function ticket(plan) {
  return routeBase + ((plan.i & 63) + (plan.j + 32) * 64) * 4096
}
function walk(plan, line, side, a, b, rand, id) {
  if (b - a < 20.471) return
  const wide = line.kind === 'street'
  const d = side * (line.width + (wide ? 2.254 : 2.143))
  if (wide) {
    // Outside the belt a road can turn into a causeway. Its footpath
    // ends before the railings, even if the name carries across.
    const pieces = ceil((b - a) / 5.6)
    for (let k = 0; k <= pieces; k++) {
      const { u, v } = offsetXY(line, a + ((b - a) * k) / pieces, d)
      const z = plan.z + v
      if (ground(plan.x + shift(z) + u, z) < 2.92) return
    }
  }
  const length = 2 * (b - a + run)
  const pace = 1.092 + 0.28 * rand()
  // Most of the crowds form near the traders on the avenues.
  const traffic = wide ? 24 : line.kind === 'ring' ? 32 : line.kind === 'spoke' ? 49 : 67
  const count = floor((length * (0.604 + 0.761 * rand() + 0.406 * plan.growth)) / traffic)
  if (!count) return
  const gap = length / count
  const phase = rand() * gap
  const group = []
  for (let i = 0; i < count; i++) {
    const actor = id + i
    const role = floor(24 * hash(actor, 8317))
    const prop = bags[floor(bags.length * hash(actor, 7112))]
    const start = phase + gap * (i + (rand() - 0.5) * 0.639)
    const range = hash(actor, 2191)
    group.push({ actor, role, prop, start, range, early: 29.7 * hash(actor, 422) })
  }
  let x0 = Infinity,
    x1 = -Infinity,
    z0 = Infinity,
    z1 = -Infinity
  const samples = ceil((b - a) / 18)
  for (let j = 0; j <= samples; j++) {
    const { u, v } = offsetXY(line, a + ((b - a) * j) / samples, d)
    const z = plan.z + v,
      x = plan.x + shift(z) + u
    x0 = min(x, x0)
    z0 = min(z, z0)
    x1 = max(x, x1)
    z1 = max(z, z1)
  }
  return { a, b, x0: x0 - 7, z0: z0 - 5, x1: x1 + 7, z1: z1 + 5, line, d, length, group, pace }
}
export function paths(plan) {
  if (plan.mill) return sidewalks(plan, ticket(plan), bags)
  let tab = memory.get(plan)
  if (tab) return tab
  const { sides, circuit, junctions, approaches } = carriageways(plan)
  const rand = rng(floor(plan.seed * 41943019))
  let next = ticket(plan)
  const rows = []
  function block(line, side, a, b) {
    const path = walk(plan, line, side, a, b, rand, next)
    if (path) {
      rows.push(path)
      next += path.group.length
    }
  }
  for (let side of turn) {
    let last = 13.1
    for (let k of junctions) {
      if (k.dist < 1) continue
      if (k.line && side > 0 !== (k.line.kind === 'spoke')) continue
      const margin = k.line ? 12.318 : 13.1
      block(circuit, side, last, k.dist - margin)
      last = k.dist + margin
    }
    block(circuit, side, last, circuit.length - 13.1)
    for (let line of sides) block(line, side, line.kind === 'bow' ? 10.714 : 14.93, line.length - 11.46)
    for (let line of approaches) {
      block(line, side, line.from + 1, line.cross - 12.756)
      block(line, side, line.cross + 12.756, line.to - 2.149)
    }
  }
  tab = { rows, count: next - ticket(plan) }
  memory.set(plan, tab)
  return tab
}
export function readers(plan) {
  const tab = paths(plan)
  if (tab.rest) return tab.rest
  let id = ticket(plan) + 3648
  const list = []
  const seats = plan.mill ? plantings(plan) : nursery(plan)
  for (let bench of seats.stock) {
    if (bench.kind !== 'bench') continue
    const actor = id++
    if (hash(actor, 3182) > 0.432) continue
    const { x, y, z, a, b } = bench
    const s = (hash(actor, 634) - 0.5) * 0.7
    list.push({
      x: x + a * s + 0.022 * b,
      y,
      z: z - b * s + 0.022 * a,
      angle: atan2(b, a),
      actor,
      bench,
      role: floor(24 * hash(actor, 8317)),
      early: 29.7 * hash(actor, 422),
      prop: books[floor(books.length * hash(actor, 782))],
      range: hash(actor, 4868),
    })
  }
  return (tab.rest = list)
}
// A half circle joins the two footways at each end. Feet keep moving
// at the same cadence as on the straight. No reversal in one frame.
export function progress(path, s) {
  const { length, a, b, d } = path
  const lap = s - length * floor(s / length)
  const sign = lap < length * 0.5 ? 1 : -1
  const h = sign > 0 ? lap : lap - length * 0.5
  const end = sign > 0 ? b : a
  if (h <= b - a)
    return { along: sign === 1 ? a + h : b - h, offset: d + radius * sign, dir: sign, across: 0 }
  const theta = (h - b + a) / radius
  return {
    along: end + radius * sin(theta) * sign,
    offset: d + radius * cos(theta) * sign,
    dir: sign * cos(theta),
    across: -sign * sin(theta),
  }
}
export function stride(plan, path, distance) {
  if (plan.mill) return footpath(path, distance)
  const { along, offset, dir, across } = progress(path, distance)
  const { x, z, a, b } = bearing(plan, path.line, along, offset)
  const angle = atan2(a * dir + b * across, -b * dir + a * across)
  return { x, z, angle, along, offset }
}
export function aroundAvenues(x, z, range, add) {
  nearbyVillage(x, z, range, add)
  for (let i = ceil((x - range - 798) / X); i * X < x + range + 798; i++)
    for (let j = ceil((z - range - 722) / Z); j * Z < z + range + 722; j++) {
      if (abs(x - i * X - shift(z)) < 305 - range && abs(z - j * Z) < 287 - range) continue
      const plan = suburbs(i, j)
      if (plan) add(plan)
    }
}
export function residentsHere(plan, x, z, range, t, day, delay, pass) {
  const d = range * range
  const share = 0.291 + 0.709 * day
  let near = false
  for (let path of paths(plan).rows) {
    if (x < path.x0 - range || x > path.x1 + range || z < path.z0 - range || z > path.z1 + range) continue
    near = true
    const { pace, group } = path
    for (let member of group) {
      const pause = delay?.(member.actor, t)
      const s = (t - (pause?.lag || 0)) * pace + member.start
      const step = stride(plan, path, s)
      const ds = (x - step.x) ** 2 + (z - step.z) ** 2
      if (ds > d) continue
      // Keep the people already in conversation, even as night falls.
      // Reconsider attendance once per outing, outside the near area.
      if (ds > 55 * 55 || member.visible == null) member.visible = member.range <= share
      if (!member.visible && !pause) continue
      if (!member.prop && ds < 74 * 74 && onLead(member.actor))
        step.dog = stride(plan, path, s + advance(t, member.actor))
      pass(member, step, pace * (pause?.speed ?? 1), ds, false)
    }
  }
  if (near)
    for (let o of readers(plan)) {
      const ds = (x - o.x) ** 2 + (z - o.z) ** 2
      if (ds > d) continue
      if (ds > 55 * 55 || o.visible == null) o.visible = o.range <= share
      if (o.visible) pass(o, o, 0, ds, true)
    }
}
