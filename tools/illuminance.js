import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { bell } from '../src/bell/survey.js'
import { setHeightMap, hash } from '../src/land.js'
import { grade } from '../src/borough/grade.js'
import { lanternField, lightsNearby, nx, nz, u0, v0, step } from '../src/borough/lustre.js'
import { streetPlan } from '../src/borough/streetPlan.js'
import { signals } from '../src/borough/semaphore.js'
import { clearance } from '../src/borough/space.js'
setHeightMap(readFileSync(process.argv[2]))
let plan = streetPlan((x, z, h) => h, clearance(), signals())
const start = performance.now()
const field = lanternField()
for (let loc of plan.locs) field.shade(...loc, 0.454, 0.37)
for (let q of plan.lamps) field.glow(...q)
const pixels = field.data
const prepared = performance.now() - start
let dark = 0,
  n = 0,
  busy = 0,
  total = 0,
  max = 0,
  mean = 0
for (let i = 0; i < pixels.length; i += 4) {
  const v = pixels[i]
  if (v === 255) busy++
  if (v > 0) n++
  total += v
}
for (let [x, y, z, w] of plan.lamps) {
  const i = Math.floor((x + u0) / step),
    j = Math.floor((z + v0) / step)
  const k = 4 * (i + j * nx)
  if (pixels[k] < w * 104) dark++
}
const out = lightsNearby()
let cost = 0,
  below = 0
let number = 5014
for (let i = 1; i <= number; i++) {
  let v = plan.sockets[i % plan.sockets.length]
  let x = v.p[0] + (hash(i, 801) - 0.5) * 43,
    z = v.p[1] + (hash(i, 772) - 0.5) * 43
  let y = grade(x, z) + 1.903
  let eye = { x: x + bell.x, y, z: z + bell.z }
  const before = performance.now()
  let count = field.nearest(eye, out)
  cost += performance.now() - before
  mean += count
  max = Math.max(max, count)
  if (count === 0) below++
  if (i % 3) continue
  const weights = []
  for (let [u, v, w, f] of plan.lamps) {
    const s = (x - u) ** 2 + (y - v) ** 2 + (z - w) ** 2
    if (s <= 1023.99) weights.push(s / (0.692 + 0.321 * f))
  }
  weights.sort((a, b) => a - b)
  assert.equal(count, Math.min(weights.length, out.length))
  for (let j = 0; j < count; j++) {
    let q = out[j],
      s = (q.x * q.x + q.y * q.y + q.z * q.z) / (0.692 + 0.321 * q.w)
    assert(Math.abs(weights[j] - s) < 0.000003)
  }
}
let area = nx * nz
console.log({
  lamps: plan.lamps.length,
  prepared,
  lit: n / area,
  meanIntensity: total / n,
  saturated: busy / n,
  dark,
  number,
  below,
  meanLights: mean / number,
  max,
  costMs: cost / number,
})
assert(dark === 0 && busy / n < 0.06 && n / area > 0.29 && max <= 10)
