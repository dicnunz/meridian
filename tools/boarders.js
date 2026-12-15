import { readFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { setHeightMap } from '../src/land.js'
import { fleet, tramAt, headway, schedule, platforms } from '../src/borough/line.js'
import { chairs } from '../src/borough/lakeside/saloon.js'
import { carPose, porch, worldFromCar, leafTravel, openDoor } from '../src/borough/lakeside/carriage.js'
import { commuters, availableSeat } from '../src/borough/lakeside/passage.js'
import { platformGuests, carriageGuests } from '../src/borough/lakeside/occupants.js'
setHeightMap(readFileSync(process.argv[2]))
const { abs, max, hypot } = Math
let density = 0,
  frames = 0,
  sample = 0,
  zone = 0
let brisk = 0,
  fastest = 0,
  worst = 0,
  closest = 8,
  sill = 1,
  hard = 0
let closestCase, sillCase
function cast(t) {
  const visitors = []
  const take = (d) => visitors.push(d)
  for (let i = 0; i < fleet; i++) {
    let e = tramAt(t, i)
    carriageGuests(t, carPose(e), e, take)
  }
  for (let stop of platforms) platformGuests(t, stop, take)
  const group = new Set(visitors.map((p) => p.key))
  const expected =
    fleet +
    2 * (fleet + platforms.length) +
    Array.from({ length: fleet }, (_, i) => commuters(i).length).reduce((a, b) => a + b)
  assert.equal(visitors.length, expected)
  assert.equal(group.size, expected, 'Unique riders at ' + t)
  assert.equal(visitors.filter((p) => p.type === 'return').length, 30)
  for (let p of visitors) {
    if (p.chair >= 0) {
      const c = chairs[p.chair]
      assert(!availableSeat(p.car, p.chair))
      if (p.sit > 0.99999) assert(hypot(c.x - p.x, c.z - p.z) < 0.011)
    }
  }
  if (visitors.length > density) density = visitors.length
  frames++
}
for (let t = -336; t < 1271; t += 0.3781) cast(t)
console.log({ frames, density })
for (let stop of platforms) {
  for (let id = 0; id < fleet; id++) {
    let prev = new Map()
    const origin = schedule.legs[stop.index].start + headway * id
    const fps = 45
    for (let j = -fps * 5; j < fps * 10; j++) {
      const a = (j + 0.021) / fps,
        t = origin + a
      const e = tramAt(t, id),
        f = carPose(e)
      let present = new Map(),
        arr = []
      const take = (p) => {
        if (p.type !== 'return') return
        present.set(p.key, p)
        arr.push(p)
      }
      carriageGuests(t, f, e, take)
      platformGuests(t, stop, take)
      assert.equal(present.size, 4)
      for (let k = 0; k < arr.length; k++) {
        const p = arr[k]
        const w = worldFromCar(p.frame, p.x, p.base, p.z)
        const loc = [w.x, w.y, w.z]
        p.loc = loc
        assert.ok(loc.every(Number.isFinite))
        if (p.feet)
          for (let foot of p.feet) {
            assert([foot.x, foot.z, foot.floor, foot.lift, foot.a, foot.heel].every(Number.isFinite))
            const y = p.base + (0.89 - 0.334 * p.sit)
            const reach = hypot(foot.x - p.x, foot.z - p.z, y - foot.floor - 0.09 - 0.113 * foot.lift)
            if (reach > hard) {
              hard = reach
            }
          }
        const old = prev.get(p.key)
        if (old) {
          const speed = hypot(loc[0] - old.loc[0], loc[1] - old.loc[1], loc[2] - old.loc[2]) * fps
          if (p.walk) brisk = max(brisk, p.speed)
          if (a >= -0.08 && a <= 7.4) fastest = max(fastest, speed)
          worst = max(speed, worst)
        }
        if (abs(p.x + 1.27) < 0.315) {
          const clear = leafTravel(e.door) * openDoor * 0.5 - abs(abs(p.z) - porch)
          zone++
          if (clear < sill) {
            sill = clear
            sillCase = [id, stop.index, a, p.x, p.z, e.door]
          }
        }
        for (let l = 0; l < k; l++) {
          const q = arr[l]
          const d = hypot(w.x - q.loc[0], w.z - q.loc[2])
          if (d < closest) {
            closest = d
            closestCase = [id, stop.index, a, p.key, p.x, p.z, q.key, q.x, q.z]
          }
        }
        sample++
      }
      prev = present
    }
  }
}
console.log({ sample, zone, brisk, fastest, worst, closest, closestCase, sill, sillCase, hard })
assert(zone > 7600 && sill > 0.33)
assert(closest > 1 && brisk < 1.736 && fastest < 2 && worst < 8)
// The pelvis yields several centimetres on the steps. The solved
// positions are checked against the soles again in motorman.js.
assert(hard < 0.951)
