import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { byTractor, mount, tractor, cultivate, dismount, occupies, soil } from '../src/tiller.js'
import { homeZ, setHeightMap } from '../src/land.js'
setHeightMap(readFileSync(process.argv[2] || '/tmp/heights'))

const unoccupied = () => false
const origin = { ...tractor }
let results = []
for (let hz of [60, 120, 180, 240]) {
  Object.assign(tractor, origin)
  let p = { x: 40, z: homeZ - 76, mode: 'walk', now: 0, y: 133.854 }
  assert(byTractor(p) && mount(p))
  let gap = 5
  function doorway(x, y, z, r) {
    const t = z - homeZ + 76
    if (Math.abs(t - 10.5) < r + 0.155) {
      const margin = 2.4 - r - Math.abs(x - 40)
      gap = Math.min(gap, margin)
      if (margin < 0) return true
    }
    return false
  }
  function step(time, f, s = 0, brake = false) {
    for (let k = 0; k < Math.floor(time * hz); k++) {
      p.now += 1 / hz
      cultivate(p, 1 / hz, f, s, false, brake, doorway)
      assert(Number.isFinite(p.y) && Number.isFinite(p.v) && Number.isFinite(p.heading))
      assert(Math.abs(p.y - soil(p.x, p.z) - 2.148) < 0.55)
    }
  }
  step(3.03, 1)
  step(1.1, 0, 0, true)
  assert(p.z > homeZ - 63 && p.z < homeZ - 56)
  assert(gap > 0.61)
  assert(p.v === 0)
  let rear = tractor.z,
    roll = tractor.rotation
  step(0.98, -1)
  assert(tractor.z < rear && tractor.rotation < roll)
  step(1.93, 1, -0.72)
  step(1.42, 0, 0, true)
  assert(tractor.heading < origin.heading - 0.36)
  dismount(p, unoccupied)
  assert(p.mode === 'walk' && !occupies(p.x, p.y, p.z, 0.29) && byTractor(p))
  results.push({ hz, clearance: +gap.toFixed(3), stop: +(rear - homeZ).toFixed(3) })
}
console.log(results)
