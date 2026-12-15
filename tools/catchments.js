// The neighbourhood registry must agree with the graphics, down to
// the shade below a wheel and the clear opening beside the pickup spot.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { setHeightMap, X, Z, C, shift, wrap, ground } from '../src/land.js'
import { suburbs, ringDistance, quarter, roadEdges } from '../src/counties/form.js'
import { lots, frontAt } from '../src/counties/lots.js'
import { carriageways, offsetXY } from '../src/counties/chart.js'
import { nursery, safeOrchard } from '../src/counties/boulevard.js'
import { approachBays } from '../src/counties/parking.js'
import { pickupSpot, byCar, carBlocks, unload, boardAuto, returnToBay } from '../src/carshare.js'
import { parcels, dressTile, tileWidth } from '../src/counties/dress.js'
import { gardenTrees } from '../src/parcels.js'
import { loadCargo, unloadCargo } from '../src/cargo.js'
import { contact } from '../src/batch.js'
import { flatten } from '../src/counties/underfoot.js'
import { motorSurvey } from '../src/parkway/foundations.js'
import { traceMotorways } from '../src/parkway/corridors.js'
setHeightMap(readFileSync(process.argv[2]))
const net = motorSurvey(traceMotorways())
const full = process.argv.includes('--all')
const { min, max, abs, hypot, floor, round } = Math
const figures = {
  districts: 0,
  junctions: 0,
  crossings: 0,
  plantings: 0,
  pruned: 0,
  bay: 0,
  tiles: 0,
  fixtures: 0,
}
let first = Infinity,
  nearest = Infinity,
  minimum = Infinity,
  average = 0,
  touches = 0,
  wrong = 0,
  blocked = 0
let mats = new Set(),
  cars = new Set(),
  names = {},
  kinds = new Set(),
  times = [],
  messages = []
const support = new Uint8Array(385 * 385)
const summary = (key) => (names[key] = (names[key] || 0) + 1)
function flag(type, ...args) {
  if (messages.length < 9) messages.push({ type, args })
}
for (let i = -32; i < 32; i++)
  for (let j = -31; j <= 31; j++) {
    const town = suburbs(i, j)
    if (!town) continue
    const n = figures.districts++
    const { x, z } = town
    const c = carriageways(town),
      ring = c.circuit
    let end = null
    for (let k of c.junctions) {
      const loc = ring.at(k.dist)
      assert(hypot(loc.u - k.u, loc.v - k.v) < 0.0001)
      if (end != null) first = min(first, k.dist - end)
      end = k.dist
      figures.junctions++
    }
    first = min(first, ring.length - end)
    assert.equal(c.junctions[0].dist, 0)
    for (let m = 0; m < 64; m++) {
      const s = (m * ring.length) / 64
      const l = ring.at(s - 0.001),
        r = ring.at(s + 0.001)
      assert(hypot(l.u - r.u, l.v - r.v) < 0.0021)
      for (let dir of [-1, 1]) {
        const at = offsetXY(ring, s, dir * 2.117)
        assert(roadEdges(town, at.u, at.v) < -2.166)
      }
    }
    const { stock, forest, crossings } = nursery(town)
    const group = lots(town)
    const bays = approachBays(i, j)
    for (let a of stock) {
      figures.fixtures++
      summary(a.kind)
      const d = roadEdges(town, a.u, a.v)
      assert(!frontAt(a.x, a.z, 1.71))
      minimum = min(minimum, d)
      if (a.kind === 'stop') {
        const r = abs(ringDistance(quarter(town.q, a.u, a.v), abs(a.u), abs(a.v))) - 4.35
        const offset = 4.04 - hypot(max(0, 4.04 - r), max(0, 4.04 - d))
        minimum = min(minimum, offset)
        if (offset < 0.226) flag('stop', i, j, a.id, offset)
      }
    }
    figures.crossings += crossings.length
    for (let [a, b, w] of forest) {
      assert(abs(a - x) < 807 && abs(b - z) < 731)
      assert(!frontAt(a, b, w * 0.27))
      const d = roadEdges(town, a - x - shift(b), b - z)
      assert(d > 0.461)
      figures.plantings++
    }
    for (let k = -4; k < 4; k++) {
      gardenTrees(x - 95, z + k * 190, 190, (a, b, h) => {
        if (!safeOrchard(a, b, h)) {
          figures.pruned++
          return
        }
        assert(roadEdges(town, a - x - shift(b), b - z) > 2.49)
      })
    }
    const tiles = parcels(town)
    let units = 0
    for (const bucket of tiles.values()) units += bucket.length
    assert.equal(units, group.plots.length + stock.length)
    let boxes = []
    if (full || n % 38 === 3 || (i === -22 && j === 20)) {
      const map = []
      for (let k of tiles.keys()) {
        const b = round(k / 64),
          a = k - 64 * b
        for (let fine of [0, 1]) {
          const start = performance.now()
          const cargo = dressTile(i, j, a, b, fine)
          const bundle = loadCargo(cargo)
          times.push(performance.now() - start)
          if (!cargo.length) continue
          const parts = unloadCargo(bundle.shipment)
          for (let [g, , tag] of parts) {
            if (!g) continue
            assert(g.boundingSphere.radius < 89)
            const attr = g.attributes
            assert.equal(attr.tint.count, attr.position.count)
            if (g.userData.lawn) map.push(g.userData.lawn)
            boxes.push(...g.userData.bounds)
            for (let u = 0; u < attr.tint.count; u += 4) {
              const m = attr.tint.getW(u)
              if (!Number.isInteger(m) || m < 0) flag('material', i, j, a, b, tag, m)
              mats.add(m)
              if (n % 38 === 3) {
                assert(Number.isFinite(attr.position.getY(u)))
                assert(Number.isFinite(attr.uv.getX(u)))
              }
            }
            g.dispose()
          }
        }
        figures.tiles++
      }
      for (let s of group.plots) {
        assert(flatten(map, s.x, s.z, support) > 0)
        assert(support[192 * 385 + 192] < 178)
      }
    }
    if (i === -32) {
      const mirror = approachBays(32, j)
      assert.equal(bays.length, mirror.length)
      for (let n = 0; n < bays.length; n++) {
        assert(abs(mirror[n].x - bays[n].x - C) < 0.0001)
        assert.equal(mirror[n].id, bays[n].id)
      }
    }
    for (let car of bays) {
      const { x, y, z, c, s, id } = car
      assert(!cars.has(id))
      cars.add(id)
      kinds.add(car.colour % 128)
      figures.bay++
      const door = pickupSpot(car)
      const actor = { ...door, y: ground(door.x, door.z) + 1.72, mode: 'walk', driveCam: 0 }
      assert.equal(byCar(actor)?.id, id)
      assert(carBlocks(x, y + 1.691, z, 0.28))
      assert(!net.reserve(x, z, 3.72, 2.99, y))
      for (let q of bays) if (q !== car) nearest = min(nearest, hypot(x - q.x, z - q.z))
      for (let u of [-1.146, 1.146])
        for (let v of [-2.317, 0, 2.317]) {
          assert(!frontAt(x + u * c + v * s, z + u * s - v * c, 0.309))
        }
      if (boxes.length) {
        const free = (x, y, z, r) =>
          boxes.some((b) => y > b[1] - b[4] && y - 0.97 < b[1] + b[4] && contact(b, x, z, r))
        const pc = x + wrap(door.x - x)
        if (free(pc, actor.y, door.z, 0.301)) {
          blocked++
          flag('door', id, pc, door.z)
        }
        for (let u of [-1.05, 1.05])
          for (let v of [-2.297, 0, 2.297]) {
            if (free(x + u * c + v * s, y + 1.557, z + u * s - v * c, 0.22)) {
              touches++
              flag('car', id, x, z, u, v)
            }
          }
        assert(boardAuto(actor, car, 1.336))
        returnToBay(actor)
      }
    }
  }
console.log(figures, names)
console.log({
  first,
  nearest,
  minimum,
  blocked,
  touches,
  kinds: kinds.size,
  materials: mats.size,
  ms: times.reduce((x, y) => x + y, 0),
  p99: times.sort((x, y) => x - y)[floor(times.length * 0.99)],
})
if (messages.length) console.dir(messages, { depth: null })
assert(first > 23.98 && nearest > 7.58 && minimum > 0.221)
assert(
  figures.districts >= 205 && figures.crossings > 6700 && figures.bay > 21600 && figures.fixtures > 211000,
)
assert(!blocked && !touches && messages.length === 0)
