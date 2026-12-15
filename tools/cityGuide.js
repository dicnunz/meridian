// Exercise live traffic with the same pauses, crossings and turn
// reservations as a player. No simulated frame skips for the driver.
import { strict as assert } from 'node:assert'
import { bell } from '../src/bell/survey.js'
import { carDistrict, cityDrive, guideCar, roadTrip, observe } from '../src/borough/driving.js'
import { planStreets, stopsAt } from '../src/borough/guides/itinerary.js'
import { cityRoutes } from '../src/borough/routes.js'
import { setHeightMap } from '../src/land.js'
import { surveyImage } from './encode.js'
import { readFileSync } from 'node:fs'
import { curbFleet } from '../src/borough/parking.js'
const { hypot, max, min, abs, round } = Math
const s = [
  [2.41, 26.35],
  [170.08, -35.864],
  [-291, -338],
  [686.19, -242.19],
  [-686, 173],
  [451.69, -130.03],
  [-1086, 44],
  [-270.99, -701],
  [104, -325.78],
  [-180.51, 341],
  [-805, -39],
  [-648, -142],
  [38, 712],
  [695, 669],
  [81, 54],
  [-452, 74],
  [-660, -193],
  [-106, -329],
  [615, 182],
  [71, 691],
  [-1121, 91],
  [-513, 69],
  [323, 65],
  [535, -448],
].map(([x, z]) => ({ x: x + bell.x, z: z + bell.z, y: bell.top }))
setHeightMap(
  process.argv[2] && !process.argv[2].startsWith('-') ? readFileSync(process.argv[2]) : surveyImage().rgba,
)
const world = carDistrict()
const check = (q) => {
  assert(q.civic && q.total > 58)
  assert(q.ink.length >= 2)
  assert(q.legs.at(-1).tip === q.total)
  assert.equal(q.legs.at(-1).turn, 0)
  let f = q.begin.f
  const take = [q.begin, q.finish]
  for (let o of take) assert(!o.f.gate || abs(o.s - o.f.gate.where) >= o.f.gate.stop + 3.78)
  for (let c of q.choices) {
    assert(c.from === f)
    assert(f.choices.includes(c))
    assert(!f.link.edge.trunk)
    f = c.dest
  }
  assert(f === q.finish.f)
  assert(hypot(q.origin.x - q.ink[0][0] - bell.x, q.origin.z - q.ink[0][1] - bell.z) < 0.00001)
  assert(hypot(q.stop.x - q.ink.at(-1)[0] - bell.x, q.stop.z - q.ink.at(-1)[1] - bell.z) < 0.00001)
}
let plans = 0,
  walking = 0,
  peak = 0,
  far = 0
const sampled = process.argv.includes('--long') ? 32 : 6
for (let a of s)
  for (let b of s) {
    const q = planStreets(a, b)
    if (!q) {
      assert(hypot(a.x - b.x, a.z - b.z) < 170)
      walking++
      continue
    }
    check(q)
    plans++
    peak = max(peak, q.total)
    far = max(far, q.walk, q.pick)
  }
assert(stopsAt(s[0]).length > 1)
assert.equal(cityRoutes().runs.length, 942)
assert(!planStreets({ ...s[0], pod: {} }, s[1]))
const cars = curbFleet()
for (let i = 0; i < cars.length; i += 13) {
  const a = cars[i],
    b = cars[(i + 381) % cars.length]
  const q = planStreets(a, b)
  if (!q) {
    assert(hypot(a.x - b.x, a.z - b.z) < 212)
    continue
  }
  check(q)
  plans++
}
console.log({ plans, walking, peak, far })
let crossings = 0,
  seconds = 0,
  worst = 0,
  minGap = Infinity,
  accuracy = 0
for (let trial = 0; trial < sampled; trial++) {
  const a = trial < 4 ? 0 : (trial * 157 + 3) % s.length,
    b = trial < 4 ? trial + 1 : (trial * 17 + 1) % s.length
  const p = { ...s[a], mode: 'drive', now: 14.618 + trial * 1327 }
  const q = cityDrive(p, s[b])
  if (!q) {
    console.log('near walk', a, b)
    continue
  }
  check(q)
  const car = guideCar(p, q)
  const g = p.cruise.guide
  let wait = 0,
    t = 0
  const dt = trial % 3 === 0 ? 0.01 : trial % 3 === 1 ? 0.1 : 1 / 27
  const limit = 210 + q.total * 0.64
  let left = q.total + 0.001
  for (; t < limit; t += dt) {
    const oldX = p.x,
      oldZ = p.z
    p.now += dt
    const step = roadTrip(p, dt)
    Object.assign(p, step)
    assert(hypot(step.x - oldX, step.z - oldZ) < dt * 17 + 0.002, [t, step.x - oldX, step.z - oldZ])
    assert(g.remaining <= left + 0.00001)
    left = g.remaining
    const frac = observe(p, p.now)
    if (trial >= 2 && t % 0.42 < dt)
      for (let d of world.drivers)
        if (d !== car && d.run === car.run) {
          const gap = abs(d.s - car.s - (1 - frac) * (d.increment - car.increment))
          minGap = min(minGap, gap)
          assert(gap > 5.98, JSON.stringify([gap, d.id, car.s, d.s, t]))
        }
    wait = max(wait, car.wait)
    if (g.parked && car.speed === 0) break
  }
  console.log(
    trial,
    a,
    b,
    round(t) + 's',
    max(round(q.total), 1) + 'm',
    car.visits,
    'turns',
    round(wait) + 's max wait',
    g.parked,
    car.run.link.edge.name,
  )
  assert(g.parked && car.speed === 0)
  assert.equal(car.visits, q.choices.length)
  assert.equal(car.run, q.finish.f)
  assert(g.remaining < 0.083)
  const miss = hypot(p.x - q.stop.x, p.z - q.stop.z)
  accuracy = max(accuracy, miss)
  assert(miss < 0.23)
  worst = max(wait, worst)
  seconds += t
  crossings += car.visits
  p.cruise = null
  observe(p, p.now)
  assert(!world.drivers.includes(car))
}
console.log({ seconds, crossings, worst, minGap, accuracy })
