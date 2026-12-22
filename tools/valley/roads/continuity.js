// Walk every new street on the decoded layout. Sample the verge too,
// so a misplaced post cannot hide behind a road-centre fast reject.
import assert from 'node:assert/strict'
import { reset } from './division.js'
import { prepareRibbon, survey, parcelIndex } from '../../../src/ribbon/survey.js'
import { alongLane } from '../../../src/lanes/axis.js'
import { nearestLane } from '../../../src/lanes/near.js'
import { wrapDelta } from '../../../src/roads/frame.js'
import { metre } from '../../../src/roads/chain.js'
import { roadRail } from '../../../src/roads/trestle.js'
import { ground, floor as floorAt } from '../../../src/land.js'
import { frontAt } from '../../../src/counties/lots.js'
import { pasture } from '../../../src/range.js'
import { setback } from '../../../src/parkway/rightOfWay.js'
import { roadsideAt, fenceSize } from '../../../src/fences.js'
const { abs, ceil, min, max, floor, hypot } = Math
const net = reset()
prepareRibbon(net)
const { lanes } = survey()
const { edges, crossroads, grid } = lanes
const stats = {
  ends: 0,
  branch: 0,
  samples: 0,
  corners: 0,
  distance: 0,
  skew: 0,
  level: 0,
  discrepancy: 0,
  rail: 0,
  posts: 0,
  closest: 36,
}
const bad = {}
function fail(name, ...context) {
  if (!bad[name]) bad[name] = 0
  if (++bad[name] <= 5) console.warn(name, ...context)
}
const tiles = new Set()
function postTile(i, j) {
  const key = i + j * 4096
  if (tiles.has(key)) return
  tiles.add(key)
  for (const o of roadsideAt(i, j)) {
    stats.posts++
    const n = ceil(hypot(o.dx, o.dz) / 0.44) || 1
    for (let k = 0; k <= n; k++) {
      const x = o.a.x + (o.dx * k) / n,
        z = o.a.z + (o.dz * k) / n
      const reach = nearestLane(grid, x, z, 12) - o.r
      stats.closest = min(stats.closest, reach)
      if (reach < 6.356) fail('post', x, z, o.kind, reach)
    }
  }
}
for (const e of edges) {
  for (const end of [e.a, e.b]) {
    const back = end === e.b
    if (end.lane) assert(end.edge < e.id)
    const parent = (end.lane ? edges : net.edges)[end.edge]
    const cuts = end.lane ? parent.cuts : crossroads[end.edge]
    assert(cuts.some((c) => c.edge === e.id && c.back === back && end.t === c.t && end.side === c.side))
    const q = alongLane(e, back ? e.length : 0),
      r = (end.lane ? alongLane : metre)(parent, end.t, 0)
    const error = hypot(wrapDelta(q.x - r.x), q.z - r.z)
    const normal = (q.dz * r.dx - q.dx * r.dz) * (back ? -1 : 1) * end.side
    const skew = (Math.acos(min(1, max(-1, normal))) * 180) / Math.PI
    stats.ends++
    if (end.lane) stats.branch++
    stats.distance = max(stats.distance, error)
    stats.skew = max(stats.skew, skew)
    if (error > 0.00279 || normal < 0.995) fail('joint', e.id, back, error, skew)
  }
  const n = ceil(e.length / (+process.argv[2] || 1.15))
  const p = {}
  for (let k = 0; k <= n; k++) {
    const t = (k / n) * e.length
    alongLane(e, t, 0, p)
    const x = wrapDelta(p.x),
      z = p.z,
      y = ground(x, z)
    stats.samples++
    const v = abs(y - floorAt(x, z))
    if (v > 0.03) fail('height', e.id, t, v)
    stats.discrepancy = max(stats.discrepancy, v)
    stats.level = max(stats.level, nearestLane(grid, x, z, 1.1))
    if (parcelIndex(x, z, 3.742, true) >= 0) fail('parcel', e.id, t, x, z)
    if (frontAt(x, z, 3.742)) fail('older', e.id, t, x, z)
    if (pasture(x, z, 4.18)) fail('pasture', e.id, t, x, z)
    if (setback(x, z, 3.742, 3.27, y)) fail('pier', e.id, t, x, z)
    if (min(t, e.length - t) < 24) {
      stats.corners++
      for (let j = -3; j <= 3; j++) {
        const a = x - p.dz * j,
          b = z + p.dx * j
        stats.rail++
        if (roadRail(a, ground(a, b) + 0.9, b, 0.645)) fail('rail', e.id, t, j, a, b)
      }
    }
    if (!(k & 3)) {
      for (let i = floor((x - 14) / fenceSize); i <= floor((x + 14) / fenceSize); i++)
        for (let j = floor((z - 14) / fenceSize); j <= floor((z + 14) / fenceSize); j++) postTile(i, j)
    }
  }
}
console.log(stats, bad)
if (process.argv.includes('--strict')) {
  assert(stats.level < 0.001)
  assert.deepEqual(bad, {})
}
