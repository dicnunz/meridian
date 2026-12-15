import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { setHeightMap } from '../src/land.js'
import { bell } from '../src/bell/survey.js'
import { Batch, contact } from '../src/batch.js'
import { platforms, nextService, tramAt } from '../src/borough/line.js'
import { railDeck, boardLevel, railDatum, doorGap, islandBack } from '../src/borough/embedded.js'
import { pavement } from '../src/borough/avenue.js'
import { tiles, pavingGrid } from '../src/borough/feet.js'
import { grade } from '../src/borough/grade.js'
import { clearance } from '../src/borough/space.js'
import { depotSurvey, centralDisplay, shelter, shelterGlazing } from '../src/borough/lakeside/stop.js'
import {
  bay,
  seatOffset,
  platformBack,
  depotPosition,
  shelterRoof,
  wayStation,
} from '../src/borough/lakeside/platform.js'
import { faceplates, loopDots } from '../src/borough/lakeside/plates.js'
import { crossings } from '../src/borough/routes.js'
import { along, sub, cross, dot, dist } from '../src/borough/axis.js'
const { min, max, abs, hypot } = Math
setHeightMap(readFileSync(process.argv[2]))
const solid = clearance()
const lamps = []
const { islands, hall } = depotSurvey(solid, {
  glow(...item) {
    lamps.push(item)
  },
  shade() {},
})
assert.equal(lamps.length, 28)
assert.equal(islands.length, 7)
assert.equal(hall.length, 2)
for (let [i, a] of faceplates.entries()) {
  const [x, y, w, h] = a
  assert.ok(x >= 0 && x + w <= 2048 && y >= 0 && y + h <= 2048)
  for (let [u, v, l, d] of faceplates.slice(i + 1))
    assert.ok(u + l <= x || x + w <= u || v + d <= y || y + h <= v)
}
assert.equal(loopDots.length, platforms.length)
const { slab } = pavement(),
  street = tiles(slab, pavingGrid(slab))
const { track } = railDeck(street),
  paving = tiles(track, pavingGrid(track))
const { runs } = crossings()
let error = 0,
  roads = 100,
  turns = 100,
  samples = 0,
  posted = 0
for (let d of platforms) {
  for (let time = -27.51; time < 602.183; time += 0.04277) {
    const n = nextService(time, d)
    const car = tramAt(time + n.seconds + 0.5, n.id)
    assert.equal(car.here.index, d.index)
    assert.ok(car.dwell)
    assert.ok(n.departure >= 1.32 && n.seconds < 61.79)
    posted++
  }
  if (!d.index) continue
  const row = islands[d.index - 1]
  const q = (s, w) => depotPosition(d, s, w)
  for (let j = -127; j <= 127; j++) {
    const s = j * 0.096
    for (let w of [1.6, 1.94, 2.407, 2.817, 3.326, 3.872, 4.013]) {
      const [x, z] = q(s, w)
      const full = { x: x + bell.x, z: z + bell.z, y: boardLevel([x, z]) + 1.71 }
      const find = wayStation(full.x, full.z)
      assert.ok(find.stop === d && abs(find.s - s) + abs(find.w - w) < 0.0001)
      const roof = shelterRoof(full)
      const h = paving(x, z, street(x, z, grade(x, z)))
      const surface = row[1] - s * row[8] + (platformBack - w) * row[9]
      error = max(error, abs(h - surface))
      const obstacle = solid.hit(x, h + 1.71, z, 0.287)
      if (w >= 1.93 && w <= 2.817) assert.ok(!obstacle, d.name + ' blocked at ' + [s, w])
      if (w > 3.83) assert.ok(obstacle)
      if (abs(s) < bay * 2 && w > 1.84 && w < 3.9) assert.ok(roof && contact(roof, full.x, full.z))
      if (abs(s) > bay * 2 + 0.4) assert.ok(!roof)
      samples++
    }
  }
  for (let u of [-seatOffset, 0, seatOffset]) {
    let [x, z] = q(u, 3.412)
    assert.ok(solid.hit(x, boardLevel([x, z]) + 1.52, z, 0.127))
  }
  // Distance to the occupied island, against swept car extents.
  let p = q(0, (islandBack + doorGap) / 2)
  let laneMin = 100,
    turnMin = 100
  for (let run of runs) {
    function sample(line, isBend) {
      if (dist(line.points[0], p) > line.length + 26 || line.locate(p).d > 24) return
      for (let b = 0; b <= line.length + 0.127; b += 0.126) {
        const { p: pt, v } = line.frame(min(line.length, b))
        let a = abs(dot(v, d.v)),
          c = abs(cross(v, d.v))
        let x = abs(along(pt, p, d.v)) - 12.146 - 2.46 * a - 0.977 * c
        let y = abs(cross(d.v, sub(pt, p))) - (islandBack - doorGap) * 0.5 - 0.977 * a - 2.46 * c
        const gap = hypot(max(0, x), max(0, y))
        if (isBend) turnMin = min(turnMin, gap)
        else laneMin = min(laneMin, gap)
      }
    }
    sample(run.lane.line, false)
    if (dist(run.link.partner.p, p) > 66) continue
    for (let c of run.choices) sample(c.bend.line, true)
  }
  roads = min(laneMin, roads)
  turns = min(turnMin, turns)
  console.log(d.name, 'slope', +row[8].toFixed(4), 'clear', +laneMin.toFixed(3), +turnMin.toFixed(3))
}
console.log({ error, roads, turns, samples, posted })
assert.ok(roads > 0.61 && turns > 0.41)
assert.ok(error < 0.037)
for (let model of [shelter, centralDisplay, shelterGlazing]) {
  const costs = []
  for (let i = 0; i < 3; i++) {
    const b = new Batch(true)
    model(b, i)
    for (let data of [b.p, b.st, b.c]) assert.ok(data.every(Number.isFinite))
    const g = b.build()
    assert.equal(g.attributes.facet.count, g.attributes.position.count)
    costs.push(g.index.count / 3)
  }
  console.log(model.name, costs)
}
