import * as hall from '../src/borough/gardens/marketHall.js'
import { canopyMap, marketCover, surveyRoofs } from '../src/borough/gardens/umbrellas.js'
import { pavementCity } from './footways/setup.js'
import { bell } from '../src/bell/survey.js'
import { measure } from './gardens/shapes.js'
import { strict as assert } from 'node:assert'
const { abs, sin, cos, max, min, hypot, PI } = Math
const { places, solid } = pavementCity(process.argv[2], process.argv[3])
for (let [key, budgets] of Object.entries({
  column: [40, 500, 3380],
  wing: [90, 960, 2010],
  portal: [90, 850, 1920],
  clerestory: [80, 177],
  rib: [107, 1150, 2201],
  garland: [869, 2161, 4471],
  rose: [576, 3050, 6725],
  glazingBars: [1250, 7333, 9714],
  entrance: [96, 2450, 2673],
  glassRows: [60],
  coloured: [144, 336],
})) {
  const seen = measure(hall[key], budgets.length, budgets)
  for (let m of seen) {
    assert(m.lo[0] > -20 && m.hi[0] < 20 && m.lo[2] > -17 && m.hi[2] < 17)
  }
}
const roof = canopyMap(places)
const { panels, sample } = roof
const U = {}
const activate = surveyRoofs(places, (key, value) => (U[key] = { value }), U)
let total = 0,
  highest = 0
const market = places.sites.find((s) => s.type === 'market')
const { x, y, z, canopy } = market
for (let r of panels) {
  const { width, height } = r.texture.image
  assert(width === height && r.bytes.length === width * width)
  for (let a of r.areas) {
    assert.equal(r, roof.nearest(a.x, a.z))
    const p = { x: a.x + bell.x, z: a.z + bell.z, y: a.h + 1.74, mode: 'walk' }
    activate(p)
    let edge = U.dripEdges.value
    assert(abs(edge.x - (r.x + bell.x)) < 1e-5 && abs(edge.y - (r.z + bell.z)) < 1e-5)
    assert(marketCover(p))
    assert(!marketCover({ ...p, y: p.y + 33 }))
  }
  // Registration of every covered texel with the geometry of its roof.
  let step = 96 / width
  for (let j = 0; j < height; j++)
    for (let i = 0; i < width; i++) {
      let byte = r.bytes[i + j * width]
      if (!byte) continue
      const u = r.x + (i + 0.5 - width / 2) * step,
        v = r.z + (j + 0.5 - height / 2) * step
      let top = r.h + byte * 0.1
      assert(sample(u, top - 0.139, v), [u, top, v])
      assert(!sample(u, top + 0.001, v))
      total++
      highest = max(highest, byte)
    }
}
activate({ x: 207, z: 31 })
assert.equal(U.dripEdges.value.w, 0)
for (let s of places.booths) {
  assert(sample(s.x, s.h + 1.56, s.z))
  for (let c of s.crates) {
    const [u, v] = s.pose(c.u, 2.61)
    const h = sample(u, s.h + 1.83, v)
    assert.equal(!!h, s.hall)
  }
}
const { breadth: X, aisle: W, bay: D } = hall.marketSize
let open = 0
for (let d of [-1, 1]) {
  for (let j = -3.5; j <= 3.5; j++) {
    for (let x0 of [X, W]) {
      assert(solid.hit(x + d * x0, y + 1.526, z + D * j, 0.19))
    }
  }
  for (let i = 0; i < 161; i++) {
    const t = (i / 160) * 2 - 1
    for (let [u, v] of [
      [0.763 * t, d * 24 * t],
      [24 * t, d * 0.891 * t],
      [d * 16.643, t * 18],
      [d * 1.683, t * 18],
    ]) {
      assert(!solid.hit(x + u, y + 1.702, z + v, 0.337), [u, v])
      open++
    }
  }
}
console.log({ panels: panels.length, total, highest, open })
assert(open >= 1200 && total > 39700 && highest < 254)
