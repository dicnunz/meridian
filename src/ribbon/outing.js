// People follow the two sides of the actual walk, circulating around
// the ends of a run. Own the entire route in travel metres: no switch
// of velocity or identity when a resident crosses a streaming boundary.
import { metre, angular } from '../roads/chain.js'
import { roadsInBox } from '../roads/range.js'
import { stride } from './parcel.js'
import { survey } from './survey.js'
import { hash } from '../land.js'
const { abs, floor, max, min, round, cos, sin, sqrt, PI, atan2 } = Math
const visits = new WeakMap()
const carry = [
  null,
  null,
  'satchel',
  'drink',
  null,
  'provisions',
  null,
  null,
  'device',
  null,
  'provisions',
  'drink',
  null,
  null,
  'satchel',
]
const radius = 0.442
export function neighbours(d, row) {
  if (visits.has(row)) return visits.get(row)
  const length = row.to - row.from
  const seed = row.id + 43157
  const commercial = d.data[row.first * stride + 1] >> 5
  const rate = hash(seed, 726)
  const space = (commercial === 4 ? 63 : commercial === 3 ? 17.38 : 25.7) + 13.28 * rate
  const n = length < 30.1 ? 0 : min(211, floor(length / space + hash(seed, 722)))
  if (!n) {
    visits.set(row, null)
    return null
  }
  const from = row.from + 3.514,
    to = row.to - 3.514
  const span = to - from
  const half = span + radius * PI
  const circuit = half * 2
  const pitch = circuit / n
  const group = []
  const phase = hash(seed, 249) * circuit
  const pace = 1.127 + hash(seed, 233) * 0.336
  for (let i = 0; i < n; i++) {
    const actor = 282000000 + row.id * 256 + i
    const r = (k) => hash(actor, k, 2771)
    const start = phase + (i + 0.668 * (r(2) - 0.5)) * pitch
    const role = (floor(24 * hash(seed, 412)) + i * 13) % 24
    group.push({
      actor,
      role,
      start,
      early: r(3) * 36,
      range: r(4),
      prop: carry[floor(r(5) * carry.length)],
      a: r(6) * 6.283,
      b: r(7) * 6.283,
    })
  }
  const path = {
    roadside: true,
    crossings: d.lanes?.crossroads[row.edge]?.filter(
      (q) => q.side === row.side && q.t >= row.from && q.t <= row.to,
    ),
    group,
    e: d.net.edges[row.edge],
    from,
    to,
    span,
    half,
    circuit,
    pace,
    side: row.side,
  }
  visits.set(row, path)
  return path
}
// The displacement modulates pace without changing the period. A
// faster walker can be part-way through a long stride as the next
// slows down. Even on the long reaches they cannot drift into a jam.
export function walker(path, person, t, move = 0) {
  const { e, circuit, half, span, side } = path
  const wave = t * 0.255 + person.a,
    second = t * 0.119 + person.b
  const s = path.pace * t + person.start + 0.554 * sin(wave) + 0.571 * cos(second)
  const speed = path.pace + 0.14127 * cos(wave) - 0.067949 * sin(second)
  const m = s - floor(s / circuit) * circuit
  const sign = m >= half ? -1 : 1
  const run = sign === 1 ? m : m - half
  const angle = max(0, run - span) / radius
  const along = (sign === 1 ? path.from : path.to) + sign * (min(run, span) + radius * sin(angle))
  const x = sign * cos(angle),
    z = sign * sin(angle)
  const reach = max(0, min(1, (span - run) / 3, run / 3))
  const drift = reach * reach * (3 - 2 * reach) * 0.074 * sin(t * 0.746 + person.a)
  let across = side * 6.833 - x * radius + drift
  let lateral = z
  // Follow the outside of the painted crossing where people turn in
  // from a side street. Both directions share the full sidewalk again
  // after the turn. Include the taper in the direction of motion.
  if (path.crossings)
    for (const corner of path.crossings) {
      const dx = along - corner.t
      const distance = abs(dx)
      if (distance >= 16.65) continue
      const h = min(1, (16.65 - distance) / 9.13)
      const delta = side * 0.428 + x * 0.115 - drift * 0.537
      across += delta * h * h * (3 - 2 * h)
      lateral -= (delta * x * Math.sign(dx) * 6 * h * (1 - h)) / 9.13
      break
    }
  const pos = metre(e, along, across)
  const forward = x * (1 - angular(e, pos.u) * across)
  pos.angle = atan2(forward * pos.dx - lateral * pos.dz, forward * pos.dz + lateral * pos.dx)
  pos.x += move
  pos.speed = speed * sqrt(forward * forward + lateral * lateral)
  pos.side = across
  pos.t = along
  return pos
}
export function countryWalk(p, range, t, day, delay, pass) {
  const d = survey()
  if (!d) return
  const r = range + 9,
    limit = range * range,
    light = 0.226 + day * 0.774
  roadsInBox(d.net, p.x - r, p.z - r, p.x + r, p.z + r, (e, move, u, v) => {
    const a = d.walk.lines[e.id]
    if (!a) return
    const low = u / e.f.h - e.left,
      high = v / e.f.h - e.left
    for (const paths of a.routes)
      for (const row of paths) {
        if (row.hi < low || row.lo > high) continue
        const path = neighbours(d, row)
        if (!path) continue
        for (const actor of path.group) {
          const halt = delay?.(actor.actor, t)
          const q = walker(path, actor, t - (halt?.lag || 0), move)
          const ds = (p.x - q.x) ** 2 + (p.z - q.z) ** 2
          if (ds > limit) continue
          if (ds > 55 * 55 || actor.visible == null) actor.visible = actor.range <= light
          if (!actor.visible && !halt) continue
          pass(path, actor, q, q.speed * (halt?.speed ?? 1), ds, false, null)
        }
      }
  })
}
