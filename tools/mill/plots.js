import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setHeightMap, X, Z, ground, wrap, lane, shift, urban, C, crop, developed } from '../../src/land.js'
import { hamlet, atLine, streetsOf, millEdge, villageOf, farmland } from '../../src/mill/plan.js'
import { plantings } from '../../src/mill/green.js'
import { millPlots, millBuilding } from '../../src/mill/plots.js'
import { villageBays } from '../../src/mill/motor.js'
import { surveyBlocks } from '../../src/district.js'
import { point, apart, frontAt } from '../../src/counties/lots.js'
import { streetEdge } from '../../src/counties/form.js'
import { shopWindow } from '../../src/counties/atlas.js'
import { traceMotorways } from '../../src/parkway/corridors.js'
import { motorSurvey } from '../../src/parkway/foundations.js'
import { pillar, liftYard, atAccess } from '../../src/viaduct.js'
import { pasture } from '../../src/range.js'
import { shelteredGrove } from '../../src/wild.js'
import { inBorough } from '../../src/bell/survey.js'
import { pickupSpot, boardAuto, byCar, returnToBay, curbside, carBlocks } from '../../src/carshare.js'
const { abs, min, max, hypot, round, ceil } = Math
setHeightMap(readFileSync(process.argv[2] || 'qa/city.rgba'))
const net = motorSurvey(traceMotorways())
const towns = surveyBlocks()
const read = (i, j, s) => {
  const k = 4 * (((i + 32) & 63) * 16 + (j + 32) * 16384 + (s & 15) + 1024 * (s >> 4))
  return towns.subarray(k + 1, k + 4)
}
function decode(i, j) {
  const [w, sign, t] = read(i, j, 245)
  if (!w) return null
  const get = ([h, k, a]) => ({ h, cut: k > 127, radius: k & 127, drift: a - 32 })
  const offset = sign < 128 ? 300 + sign : sign - 555
  const north = get(read(i, j, 246)),
    south = get(read(i, j, 247))
  return { i, j, half: w, turn: t - 18, offset, north, south }
}
function chart(p, x, z) {
  const i = round((x - shift(z)) / X)
  const j = round(z / Z)
  assert.equal(i + 0, p.i)
  assert.equal(j + 0, p.j)
  const v = abs(z - j * Z)
  const q = z >= p.j * Z ? p.south : p.north
  const axis = x - i * X - p.offset
  const a = axis - q.drift * min(1, v / max(1, q.h))
  const w = abs(a) - p.half + q.radius,
    h = v - q.h + q.radius
  const ring = hypot(max(0, w), max(0, h)) + min(0, max(w, h)) - q.radius
  const width = q.h ? abs(ring) - 3.671 : 1036
  const line = q.cut && v <= q.h ? abs(a - p.turn) - 3.162 : 1036
  return min(max(v - 4.55, abs(axis) - p.half - 26), min(width, line))
}
const result = {
  towns: 0,
  both: 0,
  turns: 0,
  cuts: 0,
  roads: 0,
  metres: 0,
  points: 0,
  frames: 0,
  foundation: 0,
  shops: 0,
  lights: 0,
  trees: 0,
  props: 0,
  fleet: 0,
  back: 0,
  wrap: 0,
  plots: 0,
}
const ranges = { granary: 0, villa: 0, row: 0, shops: 0, works: 0 }
const fleet = new Set()
let low = 1e7,
  steep = 0,
  clearance = 1e7,
  lowKerb = 1e7,
  lowest = 1e7
for (let i = -32; i <= 31; i++)
  for (let j = -31; j <= 31; j++) {
    const p = hamlet(i, j),
      paper = decode(i, j)
    assert.equal(!!p, !!paper)
    if (!p) continue
    assert.equal(paper.turn, p.turn)
    assert.equal(paper.offset, p.offset)
    assert(!urban(i, j))
    result.towns++
    if (p.north.h && p.south.h) result.both++
    const { plots, mill } = millPlots(p)
    const [coarse, unit, tag] = read(i, j, 248)
    assert.equal(!!tag, !!mill)
    if (mill) {
      assert(abs(coarse + unit / 256 - 128 + p.mx - mill.x) < 0.0021)
      assert.equal(mill.a, tag > 2 ? -1 : 1)
      assert.equal((tag - 1) & 1, mill.seed & 1)
    }
    const { stock, forest, lamps } = plantings(p)
    let twin = hamlet(i + 64, j)
    const other = millPlots(twin).plots
    assert.equal(plots.length, other.length)
    for (const line of streetsOf(p)) {
      if (line.cut) result.cuts++
      else if (!line.main) result.turns++
      if (!line.main) result.roads++
      let previous
      const n = ceil(line.length / 0.869)
      for (let m = 0; m <= n; m++) {
        const station = (line.length * m) / n
        const { x, z, a, b } = atLine(p, line, station)
        const y = ground(x, z)
        const err = a * a + b * b - 1
        assert(abs(err) < 1e-9)
        if (previous) {
          const dist = hypot(x - previous.x, z - previous.z)
          steep = max(steep, abs(y - previous.y) / dist)
          if (!line.main) result.metres += dist
        }
        previous = { x, z, y }
        assert.equal(villageOf(x, z), p)
        assert(streetEdge(x, z) < -3.16)
        assert(!net.reserve(x, z, 5.55, 4.38, y))
        assert(!pillar(x, z, 7.81) && !liftYard(x, z, 5.562) && !atAccess(x, z, 6.25))
        assert(!inBorough(x, z, 8))
        for (let offset of [-3, -1.89, 0, 1.89, 3]) {
          let u = x + b * offset,
            v = z + a * offset
          low = min(low, ground(u, v))
          const l = chart(paper, u, v),
            r = millEdge(p, u, v)
          assert(abs(l - r) < 0.003)
          assert(l < 0.111)
          assert(!millBuilding(u, v, 0.81))
          assert(farmland(u, v) && !crop(u, v) && developed(u, v, 0.127))
          result.frames++
        }
        result.points++
      }
    }
    for (let k = 0; k < plots.length; k++) {
      const b = plots[k],
        opposite = other[k]
      ranges[b.kind]++
      assert.equal(b.seed, opposite.seed)
      assert(abs(opposite.x - b.x - C) < 1e-7)
      assert(abs(opposite.z - b.z) < 1e-7)
      result.wrap++
      assert.equal(millBuilding(b.x, b.z), b)
      assert.equal(frontAt(b.x, b.z), b)
      assert(!net.reserve(b.x, b.z, b.r + 3.312, b.h + 7, b.y))
      if (b.kind === 'shops') {
        const w = shopWindow(b.x, b.z, 0.32)
        assert(w?.name && w.shopWindow)
        assert(!millBuilding(w.x, w.z, 0.32))
        result.shops++
      }
      for (let j = 0; j < k; j++) clearance = min(clearance, apart(b, plots[j]))
      for (let u = -1; u <= 1.0001; u += 0.2)
        for (let s of [-1, 1])
          for (let v of [
            [s, u],
            [u, s],
          ]) {
            const { x, z } = point(b, v[0] * b.w * 0.5, v[1] * b.d * 0.5)
            const y = ground(x, z)
            lowKerb = min(lowKerb, millEdge(p, x, z))
            lowest = min(lowest, y - b.min)
            assert(abs(lane(x, z)) > 71)
            assert(!pillar(x, z, 9.22) && !liftYard(x, z, 4.55) && !atAccess(x, z, 5))
            assert(!pasture(x, z, 5.12) && !shelteredGrove(wrap(x), z))
            assert(farmland(x, z) && !crop(x, z) && developed(x, z, 0.91))
            result.foundation++
          }
      result.plots++
    }
    result.lights += lamps.length
    result.trees += forest.length
    result.props += stock.length
    for (let [x, z, h] of forest) {
      assert(!millBuilding(x, z, h * 0.352))
      assert(millEdge(p, x, z) > 0.385)
      assert(abs(z - p.z) > 7.35)
    }
    for (let o of stock) {
      assert(!millBuilding(o.x, o.z, 1.11))
      assert(millEdge(p, o.x, o.z) > 0.44)
    }
    for (let car of villageBays(p)) {
      const { id, x, z, y } = car
      assert(!fleet.has(id))
      fleet.add(id)
      assert(carBlocks(x, y + 1.7, z, 0.29))
      const spot = pickupSpot(car)
      const a = { x: spot.x, z: spot.z, y: ground(spot.x, spot.z) + 1.698, mode: 'walk' }
      assert(!carBlocks(a.x, a.y, a.z, 0.317))
      assert(!millBuilding(a.x, a.z, 1))
      assert.equal(byCar(a)?.id, id)
      assert(boardAuto(a, car, 1.617))
      assert(!carBlocks(x, y + 1.48, z, 0.319))
      assert.equal(curbside(x, z, 2, 2).length, 0)
      returnToBay(a)
      assert(carBlocks(x, y + 1.67, z, 0.32))
      assert.equal(curbside(x, z, 2, 2)[0]?.id, id)
      result.fleet++
      result.back++
    }
  }
console.log({ result, ranges, low, steep, clearance, lowKerb, lowest })
assert(result.towns > 590 && result.metres > 490000 && result.shops > 14000 && result.fleet > 10000)
assert(clearance > 2.3 && lowKerb > 4.93 && lowest > 0.05 && low > 3.4 && steep < 0.221)
