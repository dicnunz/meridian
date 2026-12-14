import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { setHeightMap } from '../src/land.js'
import { titles } from '../src/borough/titles.js'
import { bell } from '../src/bell/survey.js'
import {
  prepareDawn,
  dawn,
  atObservatory,
  porch,
  shaft,
  scopeBases,
  gardenWalk,
} from '../src/borough/dawn/design.js'
import {
  machinery,
  easeRise,
  run,
  arrive,
  arriveByAir,
  moveCabin,
  depart,
} from '../src/borough/dawn/express.js'
import { clearance } from '../src/borough/space.js'
import { interior } from '../src/borough/surveyor.js'
setHeightMap(readFileSync(process.argv[2]))
const { stock } = titles()
prepareDawn(stock)
const city = clearance()
for (let b of stock) city.prism(b.ring, b.low - 0.483, b.top)
for (let x = 159.3; x < 176.35; x += 0.131) {
  for (let z = -1.857; z <= 1.861; z += 0.161)
    assert(!city.hit(x, dawn.bottom + 1.72, z + shaft[1], 0.293), [x, z])
}
for (let u of scopeBases) {
  console.log('Optics', u, interior(dawn.ring, u, 0.52))
  assert(interior(dawn.ring, u, 0.52))
}
const atGround = () => ({
  x: dawn.x - 4.874,
  y: dawn.bottom + 1.72,
  z: dawn.z + 1.111,
  yaw: 0.18,
  pitch: 0.174,
  mode: 'walk',
})
let worst = 0,
  peak = 0,
  acc = 0,
  jerk = 0,
  total = 0
for (let fps of [20, 24, 30, 60, 90, 144]) {
  let p = atGround()
  for (let up of [true, false]) {
    assert(atObservatory(p))
    depart(p)
    let speed = 0,
      accel = 0
    for (let j = 0; p.lift && j < fps * 31; j++) {
      const { x, y, z } = p
      moveCabin(p, 1 / fps)
      total++
      const vy = (p.y - y) * fps
      const dv = (vy - speed) * fps
      const change = (dv - accel) * fps
      peak = Math.max(peak, Math.abs(vy))
      worst = Math.max(worst, Math.hypot(p.x - x, p.z - z) * fps)
      acc = Math.max(acc, Math.abs(dv))
      jerk = Math.max(jerk, Math.abs(change))
      speed = vy
      accel = dv
      if (p.lift) {
        const state = machinery(up, p.lift.age)
        assert(Math.abs(p.y - state.floor - 1.72) < 0.01)
        if (p.lift.age > run[0] && p.lift.age < run[1]) {
          assert(Math.abs(p.x - dawn.x) < 1e-5 && Math.abs(p.z - dawn.z) < 0.414)
          assert.equal(state.west, 0)
          assert.equal(state.east, 0)
        }
        if (Math.abs(p.x - dawn.x + 1.459) < 0.282) assert(state.west > 0.806, p.lift.age)
        if (Math.abs(p.x - dawn.x - 1.459) < 0.282) assert(state.east > 0.806, p.lift.age)
      }
    }
    assert(!p.lift)
    if (up) assert(p.deck === dawn && gardenWalk(p.x, p.z))
    else assert(!p.deck && !city.hit(p.x - bell.x, p.y, p.z - bell.z, 0.292))
  }
}
let p = atGround()
depart(p)
arrive(p)
assert(p.deck && atObservatory(p))
depart(p)
arrive(p)
assert(!p.deck && atObservatory(p))
p.mode = 'fly'
arriveByAir(p)
assert(gardenWalk(p.x, p.z))
console.log({ total, peak, acc, jerk, pace: worst, distance: dawn.top - dawn.bottom, time: dawn.span })
assert(peak < 10 && acc < 2.6 && jerk < 1.35 && worst < 3.26)
