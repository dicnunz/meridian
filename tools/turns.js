import { strict as assert } from 'node:assert'
import { cityNetwork } from '../src/borough/network.js'
import { angle, delta, dist, step, nearest, contains } from '../src/borough/axis.js'
import {
  laneRun,
  legal,
  options,
  turn,
  exitLane,
  laneCount,
  arrive,
  roadNear,
} from '../src/borough/lanes.js'
import { bell } from '../src/bell/survey.js'

const city = cityNetwork(),
  roads = city.arms.filter(legal)
const { min, max, abs } = Math
let least = 1e7,
  maxCurve = 0,
  links = 0,
  pairs = 0
const forward = new Map(roads.map((l) => [l, options(l)]))
const back = new Map(roads.map((l) => [l, []]))
for (let [l, exit] of forward) for (let m of exit) back.get(m).push(l)
for (let graph of [forward, back]) {
  const reach = new Set([roads[0]])
  for (let l of reach) for (let m of graph.get(l)) reach.add(m)
  assert.equal(reach.size, roads.length, 'Disconnected turn graph')
}
for (let l of roads) {
  const kerbs = l.partner.corners.map((j) => j.path.map((q) => q.q))
  let exits = options(l)
  assert(exits.length > 0)
  for (let m of exits) {
    links++
    for (let i = 0; i < laneCount(l); i++) {
      let j = exitLane(l, m, i)
      const t = turn(l, m, i, j),
        a = laneRun(l, i).line,
        b = laneRun(m, j).line,
        f = t.line
      assert(dist(a.at(a.length), f.at(0)) < 0.00001 && dist(b.at(0), f.at(f.length)) < 0.00001)
      assert(
        dist(a.frame(a.length).v, f.frame(0).v) < 0.00001 &&
          dist(b.frame(0).v, f.frame(f.length).v) < 0.00001,
      )
      let v0
      for (let s = 0; s <= f.length; s += 0.518) {
        const { p, v } = f.frame(s)
        for (let x of [-2.231, 0, 2.231]) {
          let point = step(p, v, x, 0)
          for (let row of kerbs) least = min(least, nearest(row, point).d)
        }
        if (v0) maxCurve = max(maxCurve, abs(delta(angle(v) - angle(v0))) / 0.518)
        if (s > 0.08 && s < f.length - 0.08)
          assert(contains(l.partner.polygon, p), 'Crossing ' + l.partner.id)
        v0 = v
      }
      pairs++
    }
  }
}
assert(maxCurve < 0.215 && least > 1.42)
for (let f of city.lots) {
  const p = { x: bell.x + f.cx, z: bell.z + f.cz, yaw: f.index }
  const ok = arrive(p)
  if (!ok) throw Error('Stranded in block ' + f.index)
  const hit = roadNear(p)
  assert(hit && hit.d < 0.001)
}
console.log({ roads: roads.length, links, pairs, least, maxCurve, arrivals: city.lots.length })
