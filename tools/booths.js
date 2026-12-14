import { strict as assert } from 'node:assert'
import { market } from '../src/bell/market/index.js'
import { counters, hallPt, atCounter } from '../src/bell/market/address.js'
import { prints } from '../src/bell/press.js'
import { bell } from '../src/bell/survey.js'
import { Batch } from '../src/batch.js'
import { precinct, relocate } from '../src/bell/clearance.js'
const built = []
market((name, tag) => {
  let b = new Batch(true)
  built.push([name, b, tag])
  return b
})
let count = 0
for (let [name, b, tag] of built) {
  assert(b.p.every(Number.isFinite), name)
  assert(
    b.i.every((v) => v >= 0 && v < b.p.length / 3),
    name,
  )
  assert(b.st.every(Number.isFinite), name)
  assert(b.c.every(Number.isFinite), name)
  let bounds = relocate(b.bounds, tag.repeat)
  count += bounds.length
  precinct.register(bounds)
}
let n = 0
function visitor(name, x, y, z) {
  let fit = counters[name]
  let [u, h, v] = hallPt(fit, x, y, z)
  const p = { x: u + bell.x, y: h + bell.top, z: v + bell.z, mode: 'walk', now: 27.5 }
  const q = atCounter(p, fit)
  assert(Math.hypot(x - q.x, y - q.y, z - q.z) < 1e-9, 'roundtrip ' + name)
  return p
}
function walk(name, x, z, a, b, y = 1.72) {
  let steps = Math.ceil(Math.hypot(x - a, z - b) / 0.034)
  for (let i = 0; i <= steps; i++) {
    let u = x + ((a - x) * i) / steps,
      v = z + ((b - z) * i) / steps
    let p = visitor(name, u, y, v)
    n++
    assert(!precinct.test(p.x - bell.x, p.y - bell.top, p.z - bell.z, 0.31), 'barrier at ' + [name, u, v])
  }
}
walk('orchard', -2.61, 1.06, 2.81, 1.06)
walk('orchard', -1.089, -1.103, 1.264, -1.103)
walk('daily', -2.95, 1.883, 2.95, 1.883)
walk('daily', 2.94, 1.871, 2.94, -1.95)
walk('daily', -2.94, 1.871, -2.94, -1.95)
walk('daily', -2.94, -2.014, 2.945, -2.014)
walk('daily', -1.363, -2.011, -1.363, -0.051)
walk('daily', -1.363, -0.051, 1.501, -0.051)
walk('mariner', -3.33, 1.971, 3.28, 1.971)
walk('mariner', 0.908, 2.18, 0.908, -0.294)
walk('mariner', 0.908, -0.294, -1.801, -0.294)
walk('mariner', -3.23, -1.926, 3.11, -1.926)
const pages = Object.entries(prints)
for (let [key, [x, y, w, h]] of pages) {
  assert(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= 4096 && y + h <= 2048, key)
  for (let [key2, [u, v, a, b]] of pages) {
    if (key === key2) continue
    assert(x >= u + a || u >= x + w || y >= v + b || v >= y + h, [key, key2])
  }
}
console.log({ tests: n, sheets: pages.length, bounds: count })
