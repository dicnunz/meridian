// Check every junction, including all arm pairings at the seam.
// Tyre speed is measured along the driver's side of the road.
import assert from 'node:assert/strict'
import { surveyImage } from '../../encode.js'
import { setHeightMap, floor, roadGap, wrap } from '../../../src/land.js'
import { streets } from '../../../src/roads/state.js'
import { movements, atLane, beside } from '../../../src/roads/movements.js'
import { projectLane } from '../../../src/roads/projection.js'
import { roadRail } from '../../../src/roads/trestle.js'
import { roadsideBarrier } from '../../../src/fences.js'
const { min, max, abs, ceil, hypot } = Math
const tight = process.argv.includes('--strict')
setHeightMap(surveyImage().rgba)
const net = streets()
const start = performance.now(),
  { lanes } = movements(net)
const measure = { route: 0, turns: 0, bends: 0, pins: 0, samples: 0, trials: 0, positions: 0 }
const worst = {
  join: 0,
  projection: 0,
  heading: 0,
  across: 0,
  bumper: 0,
  curvature: 0,
  return: 0,
  pacing: 0,
  clearance: 1e6,
}
const faults = {}
function fault(key, l, v) {
  const t = (faults[key] ??= { n: 0, first: [] })
  t.n++
  if (t.first.length < 6) t.first.push([l.key, l.target.i, l.target.j, Math.round(v * 1e4) / 1e4])
}
function track(l, s, q, c, turn) {
  const a = atLane(l, s, q)
  measure.samples++
  const side = roadGap(q.x, q.z)
  worst.across = max(worst.across, side)
  if (side > 3.89) fault('centre', l, side)
  if (!turn) {
    const distance = s + l.offset
    const projected = beside(l, a.u)
    const diff = abs(projected - distance)
    worst.return = max(worst.return, diff)
    if (diff > 0.00006) fault('inverse', l, diff)
  }
  if (c) {
    const y = floor(q.x, q.z) + 1.4
    measure.trials++
    if (roadsideBarrier(q.x, y, q.z, 1.212) || roadRail(q.x, y, q.z, 1.212)) fault('barrier', l, s)
    for (const i of [-1.76, 1.76])
      for (const k of [-1.14, 1.14]) {
        const d = roadGap(q.x + q.fx * i - q.fz * k, q.z + q.fz * i + q.fx * k)
        worst.bumper = max(worst.bumper, d)
        if (d > 4.95) fault('edge', l, d)
      }
  }
  if (s > 0.02 && s < l.length - 0.02 && turn) {
    const a = atLane(l, s - 0.01),
      b = atLane(l, s + 0.01)
    const ratio = hypot(wrap(b.x - a.x), b.z - a.z) / 0.02
    worst.pacing = max(worst.pacing, abs(1 - ratio))
    if (abs(1 - ratio) > 0.001) fault('rate', l, ratio)
  }
}
const p = {},
  q = {}
for (let l of lanes) {
  assert.equal(l.next.prev, l)
  assert.equal(l.prev.next, l)
  measure.route += l.length
  // Project positions in the centre of each lane and on either
  // side of the road, including at the midpoint of every junction.
  for (let side of [-1.52, 0, 1.52]) {
    for (let s of [
      0,
      1,
      l.start + 1,
      31.6,
      l.length * 0.74,
      l.length - 105,
      l.length - l.to.mid,
      l.length - 0.06,
      l.length,
    ]) {
      const a = atLane(l, s, p)
      const d = projectLane(l, a.x - a.fz * side, a.z + a.fx * side, q)
      measure.positions++
      if (!l.to.dead && !l.from.dead) {
        const err = max(abs(s - d.at), abs(side - d.right))
        worst.projection = max(err, worst.projection)
        if (err > 0.013) fault('projection', l, err)
      }
    }
  }
  const c = l.to
  const a = atLane(l, l.length, p),
    b = atLane(l.next, 0, q)
  const join = hypot(wrap(a.x - b.x), a.z - b.z)
  const heading = hypot(a.fx - b.fx, a.fz - b.fz)
  worst.join = max(join, worst.join)
  worst.heading = max(worst.heading, heading)
  if (join > 0.0013 || heading > 0.00024) fault('handOff', l, join)
  if (c.node.flags & 5 && abs(c.delta) > 0.001) fault('managed', l, c.delta)
  const n = ceil((l.finish - l.start) / (l.edge.f.fine ? 0.412 : 6.86))
  for (let i = 0; i < n; i++) {
    const s = l.start + ((l.finish - l.start) * (i + 0.5)) / n
    track(l, s, p, i % 29 === 0, false)
  }
  if (c.dead) continue
  if (!c.length) {
    measure.pins++
    continue
  }
  measure.turns++
  if (abs(c.delta) > 0.31) measure.bends++
  worst.curvature = max(worst.curvature, c.maxCurve)
  if (c.maxCurve > 0.21) fault('steer', l, c.maxCurve)
  for (let k = 0; k <= 20; k++) {
    const m = k <= 10 ? l : l.next
    const d = (c.length * k) / 20
    track(m, k <= 10 ? l.finish + d : d - c.mid, p, true, true)
    if (c.opposite) {
      const r = lanes[c.opposite.entry]
      const b =
        k <= 10
          ? atLane(r.next, (0.5 - k / 20) * c.opposite.length, q)
          : atLane(r, r.finish + (1 - k / 20) * c.opposite.length, q)
      const clearance = hypot(wrap(b.x - p.x), b.z - p.z)
      worst.clearance = min(worst.clearance, clearance)
      if (clearance < 3.8) fault('counterflow', l, clearance)
    }
  }
}
console.log({ measure, worst, seconds: (performance.now() - start) / 1e3 })
console.log(JSON.stringify(faults))
if (tight) assert(!Object.keys(faults).length)
