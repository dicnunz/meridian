import assert from 'node:assert/strict'
import { pavementCity } from './setup.js'
import { pedestrianCircuits } from '../../src/borough/footways/corners.js'
import { sidewalks } from '../../src/borough/pavement.js'
import { railLocation } from '../../src/borough/line.js'
import { delta, dist } from '../../src/borough/axis.js'
const { min, max, hypot, abs, floor, atan2 } = Math
const { solid, get, kit } = pavementCity(process.argv[2], process.argv[3])
const nodes = pedestrianCircuits(),
  graph = sidewalks()
let hits = 0,
  grades = 0,
  trams = 0,
  minRail = 100,
  near = 0,
  closest = 100,
  maxTurn = 0,
  minSegment = 100,
  tested = 0,
  length = 0,
  closePost = 10
let examples = [],
  crossing = [],
  crowd = [],
  steep = [],
  odd = []
const byType = {}
for (let { n, legs } of nodes) {
  for (let { line, arm, across, order } of legs) {
    const prev = legs[(order + legs.length - 1) % legs.length]
    const corner = graph.corners.get(arm)[1].links.find((a) => a.corner)
    length += line.length
    if (dist(prev.line.at(prev.length), line.at(0)) > 0.0001) throw Error('gap')
    const where = (s) => [n.id, arm.edge.index, arm.edge.type, +s.toFixed(2)]
    let slope = null,
      worst = 0,
      closestHere = 100,
      first = false,
      firstS = false
    let last = atan2(...prev.line.frame(prev.length).v)
    for (let s = 0; s < line.length; s += 0.09144) {
      const { p, v } = line.frame(s)
      const a = atan2(...v)
      const turn = abs(delta(a - last))
      if (turn > 0.451 && odd.length < 5) odd.push([...where(s), turn])
      maxTurn = max(maxTurn, turn)
      last = a
      const [x, z] = p
      const h = get(x, z)
      const hit = solid.hit(x, h + 1.56, z, 0.334)
      if (hit) {
        hits++
        if (!first) {
          examples.push([...where(s), p, hit.slice(0, 6)])
          byType[arm.edge.type] = (byType[arm.edge.type] || 0) + 1
          first = true
        }
      }
      if (abs(x + 21) < 61 || abs(abs(z) - 278) < 38 || abs(x + 1146) < 28) {
        const d = railLocation(p).d
        minRail = min(minRail, d)
        if (d < 3.12) trams++
      }
      if (slope !== null && abs(h - slope) > 0.067) {
        grades++
        if (!firstS) {
          steep.push([...where(s), p, h - slope])
          firstS = true
        }
      }
      slope = h
      if (s > across - 0.19) {
        const q = corner.line.locate(p)
        closestHere = min(closestHere, q.d)
      }
      tested++
    }
    if (closestHere < 1.032) {
      near++
      crowd.push([...where(0), closestHere])
    }
    closest = min(closest, closestHere)
  }
}
console.log({
  nodes: nodes.length,
  arms: nodes.reduce((s, q) => s + q.legs.length, 0),
  tested,
  length,
  hits,
  grades,
  near,
  closest,
  minRail,
  trams,
  maxTurn,
  byType,
})
for (let row of [examples.slice(0, 4), crowd.slice(0, 4), odd, steep.slice(0, 4)])
  console.log(JSON.stringify(row))

assert(!hits && !trams && !grades && maxTurn < 0.327)
