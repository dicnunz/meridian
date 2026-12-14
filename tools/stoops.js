import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { stepMotion } from '../src/stepMotion.js'
import { Batch } from '../src/batch.js'
import { setHeightMap } from '../src/land.js'
import { bell } from '../src/bell/survey.js'
import { readDeeds } from '../src/borough/titles.js'
import { skin } from '../src/borough/bond.js'
import { tiles, districts, registerGround } from '../src/borough/feet.js'
import { roadworks } from '../src/borough/works.js'
import { ridge, grade } from '../src/borough/grade.js'
import { clearance } from '../src/borough/space.js'
import { signals } from '../src/borough/semaphore.js'
import { streetPlan } from '../src/borough/streetPlan.js'
import { streetKit } from '../src/borough/easement.js'
import { treeWalk } from '../src/borough/planting.js'
import { approaches, position, prepareStairs } from '../src/borough/shops/approach.js'
import { slab, baluster, rail, assembleSteps } from '../src/borough/shops/treads.js'
import { surveyRoom } from '../src/borough/shops/fitting.js'
import { sidewalks } from '../src/borough/pavement.js'
setHeightMap(readFileSync(process.argv[2]))
const city = roadworks(ridge())
const { deeds, stairs } = city.find(([, , tag]) => tag.kind === 'walls')[0].userData
const { stock, blocks } = readDeeds(deeds)
for (let b of blocks) skin(b)
for (let [g] of city) if (g.userData.steps) registerGround(tiles(g, g.userData.steps))
const surface = (x, z, h) => districts(x + bell.x, z + bell.z, h)
const base = (x, z) => surface(x, z, grade(x, z))
const solid = clearance()
const survey = streetPlan(surface, solid, signals())
for (let b of stock) solid.prism(b.ring, b.low - 0.483, b.top)
const start = performance.now()
const { records, index } = approaches(stock, null, null, stairs)
const construct = performance.now() - start
assert.equal(records.length, 2291)
assert.deepEqual(prepareStairs(stock, base), stairs)
const placement = assembleSteps(records, solid)
let low = 100,
  high = 0
const violations = [],
  shortfalls = {},
  flights = [],
  turns = []
const { abs, min, max, ceil } = Math
function fail(type, e, ...extra) {
  shortfalls[type] = (shortfalls[type] || 0) + 1
  if (shortfalls[type] < 26) violations.push([type, e, ...extra])
}
for (let e of records) {
  let a = e.stair
  assert(a.count === a.pads.length && a.rise < 0.207)
  if (a.count > 1) flights.push(e)
  if (a.turn) turns.push(e)
  for (let p of a.pads) {
    let y = index.surface(...p.p)
    if (abs(y - p.y) > 0.012) fail('tread', e.id, p.p, y - p.y)
    for (let i of [-1, 0, 1])
      for (let j of [-1, 1]) {
        const x = p.p[0] + i * p.w * p.c * 0.5 + j * p.len * p.s * 0.5
        const z = p.p[1] - i * p.w * p.s * 0.5 + j * p.len * p.c * 0.5
        let h = base(x, z)
        if (h < p.y - p.depth - 0.001 || h > p.y + 0.071) fail('grade', e.id, [x, z], h - p.y)
        if (x > 159.13 && x < 174.76 && abs(z + 35.863) < 3.081) fail('express', e.id)
      }
  }
  let q = a.at(0, a.length + 0.026)
  let l = a.pads.at(-1).y - base(...q)
  high = max(high, l)
  low = min(low, l)
  if (l > 0.231 || l < -0.047) fail('foot', e.id, l)
}
registerGround(index.surface)
const trees = treeWalk(surface, solid, survey)
const kit = streetKit(surface, solid, null, trees)
let samples = 0,
  walk = 0,
  entrances = 0
const mesh = { slab, rail, baluster }
for (let key in mesh) {
  let B = new Batch(true)
  for (let k of [2, 1, 0]) mesh[key](B, k)
  assert(B.p.every(Number.isFinite) && B.i.every(Number.isFinite))
  for (let item of placement[key]) assert.equal(item.every(Number.isFinite), true)
}
for (let e of records) {
  const a = e.stair
  if (!e.private) {
    const district = stock.find((b) => b.id === e.id)
    const r = surveyRoom(district)
    assert(r && r.d >= 4.37 && r.w >= 4.46)
    assert(r.w * 0.5 - abs(r.near) > e.width * 0.5 + 0.084)
    entrances++
  }
  let prev = null
  for (let j = 0; j <= 42; j++) {
    const xz = a.at(0, (a.length + 0.614) * (1 - j / 42))
    const y = surface(...xz, -1e5)
    if (y < -0.2) fail('foundation', e.id, xz, y)
    const b = solid.hit(xz[0], y + 1.72, xz[1], 0.308)
    if (b) fail('route', e.id, xz, b.length)
    if (prev !== null && Math.abs(prev - y) > 0.25)
      fail('step height', e.id, j, xz, prev - y, prev, y, a.length, a.depth, a.count, a.rise)
    prev = y
    samples++
  }
  for (let s of [-1, 0, 1]) {
    const [x, z] = position(e, 0.198 * s, 0.374)
    const y = surface(x, z, -1e5)
    const b = solid.hit(x, y + 1.72, z, 0.3)
    if (b) fail('threshold', e.id, e.type, s, [x, z], b.slice(0, 8))
    if (abs(y - e.y) > 0.069) fail('top', e.id, y - e.y)
    samples++
  }
}
for (let span of sidewalks().spans) {
  const n = ceil(span.line.length / 0.284)
  for (let i = 0; i <= n; i++) {
    let [x, z] = span.line.at((span.line.length * i) / n)
    let y = surface(x, z, -1e5)
    if (solid.hit(x, y + 1.72, z, 0.378)) fail('footway', span.id, [x, z])
    if (index.surface(x, z) > -100) fail('landing', span.id, [x, z])
    walk++
  }
}
console.log({
  entries: records.length,
  flights: flights.length,
  turns: turns.length,
  rails: flights.filter((x) => x.stair.rail).length,
  entrances,
  walk,
  samples,
  low,
  high,
  construct,
  stairs: stairs.byteLength,
  kit: kit.fronts.length,
  instances: Object.fromEntries(Object.entries(placement).map(([k, v]) => [k, v.length])),
  shortfalls,
  violations,
})
assert.equal(violations.length, 0)

// Compare camera advances on every flight at a range of frame rates.
// Integrate at walking speed and sprint speed. The feet and obstacles
// continue to see the unfiltered treads.
let tests = 0,
  metrics = [],
  error = 0
for (let hz of [30, 60, 90, 144]) {
  for (let speed of [1.5, 3.45, 7.8]) {
    let peak = 0,
      direct = 0,
      offset = 0
    for (let e of flights) {
      const { stair: a } = e
      if (a.count < 4) continue
      for (let direction of [-1, 1]) {
        const dt = 1 / hz,
          sub = Math.ceil(dt / 0.015)
        const p = { v: speed }
        const sample = (t) => {
          let distance = direction > 0 ? t : a.length - t
          return e.y - Math.min(a.count - 1, Math.max(0, Math.ceil(distance / a.tread))) * a.rise
        }
        let u = -0.047
        let foot = sample(u),
          prev = foot,
          face = foot
        while (u < a.length + 0.605 * speed) {
          let planted = foot
          for (let j = 0; j < sub; j++) {
            u += (speed * dt) / sub
            let height = sample(u)
            let sd = stepMotion(p, height - foot, dt / sub)
            foot = height
            face = foot + sd
            offset = Math.max(offset, Math.abs(sd))
          }
          peak = Math.max(peak, Math.abs(face - prev))
          direct = Math.max(direct, Math.abs(foot - planted))
          prev = face
        }
        error = Math.max(error, Math.abs(face - foot))
        tests++
      }
    }
    metrics.push({ hz, speed, peak, direct, offset })
  }
}
console.table(metrics)
console.log({ tests, error })
assert(error < 0.00004)
for (let m of metrics) assert(m.peak < m.direct && m.offset < 0.253)
