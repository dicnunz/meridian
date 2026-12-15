import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { setHeightMap } from '../src/land.js'
import { bell } from '../src/bell/survey.js'
import { Vector3 } from 'three'
import { clamp, sub, dist, step } from '../src/borough/axis.js'
import { tramAt, circuit, schedule, platforms, atRail, railLocation } from '../src/borough/line.js'
import { crown, boardLevel } from '../src/borough/embedded.js'
import {
  part,
  tramRig,
  worldFromCar,
  carFromWorld,
  lever,
  pickup,
  runner,
  firstStep,
  radius,
  halfTrack,
  porch,
} from '../src/borough/lakeside/carriage.js'
import { cable } from '../src/borough/lakeside/contact.js'
import { CarBuilder } from '../src/borough/lakeside/carBuilder.js'
import { mechanism } from '../src/borough/lakeside/mechanism.js'
const { abs, min, max, hypot, PI } = Math
setHeightMap(readFileSync(process.argv[2]))
const line = cable()
const rig = tramRig()
const m = rig.frames
let slide = 0,
  rise = 0,
  delta = 0,
  missing = 0,
  skew = 0,
  lip = 100,
  reach = 0,
  stepGap = 0,
  wire = 0,
  rotation = 0,
  contact = 0,
  slip = 0
let n = 0
const v = new Vector3()
for (let t = -5; t <= schedule.period + 5; t += 0.0091) {
  const state = tramAt(t)
  n++
  const p = rig.update(state, line, abs(Math.sin(t)), 0)
  for (let j = 0; j < m.length; j++) rotation = max(rotation, abs(m[j].determinant() - 1))
  const a = rig.point
  slide = max(slide, abs(a.x))
  rise = max(rise, abs(a.y - 4.722))
  delta = max(delta, abs(a.z - pickup))
  const point = v.set(a.x, runner, 0).applyMatrix4(m[part.bow])
  wire = max(wire, hypot(point.x - a.track.x[0], point.y - a.track.h, point.z - a.track.x[1]))
  let top = v.set(0, 0, 0).applyMatrix4(m[part.bow]).clone()
  for (let j = 0; j < 2; j++) {
    const arm = m[part.elbow + j * 2],
      link = m[part.elbow + j * 2 + 1]
    const u = new Vector3(0, lever, 0).applyMatrix4(arm)
    missing = max(
      missing,
      u.distanceTo(v.set(0, 0, 0).applyMatrix4(link)),
      top.distanceTo(v.set(0, lever, 0).applyMatrix4(link)),
    )
  }
  const car = worldFromCar(p, 0.546, 2.333, 4.839)
  let back = carFromWorld(p, car.x, car.y, car.z)
  skew = max(skew, hypot(back.x - 0.546, back.y - 2.333, back.z - 4.839))
  for (let j = 0; j < 4; j++) {
    for (let sign of [-1, 1]) {
      const u = v.set(sign * halfTrack, 0, 0).applyMatrix4(m[part.wheels + j])
      const h = crown([u.x, u.z])
      contact = max(contact, abs(u.y - h - radius))
      if (n % 15 === 0) slip = max(slip, abs(abs(railLocation([u.x, u.z]).w) - halfTrack))
    }
  }
  if (state.dwell && state.door > 0.99) {
    const d = state.here
    for (let z of [-porch, porch]) {
      let w = worldFromCar(p, -1.441, firstStep, z)
      let q = railLocation([w.x - bell.x, w.z - bell.z])
      const approach = step(q.p, q.v, 0, 1.508)
      const h = d.index ? boardLevel(approach) : bell.top
      lip = min(lip, 1.508 - q.w)
      reach = max(reach, 1.508 - q.w)
      stepGap = max(stepGap, w.y - h)
    }
  }
}
console.log({ n, slide, rise, delta, missing, skew, lip, reach, stepGap, wire, rotation, contact, slip })
assert.ok(slide < 0.57 && rise < 0.23 && delta < 0.00001 && wire < 0.00001)
assert.ok(rotation < 1e-7 && missing < 1e-7 && skew < 1e-7)
assert.ok(lip > 0.018 && reach < 0.139 && stepGap < 0.281)
assert.ok(contact < 0.001 && slip < 0.004)
for (let k = 0; k < 4; k++) {
  const B = new CarBuilder()
  mechanism(B, k)
  const g = B.finish()
  const n = g.attributes.position.count
  for (let att of Object.values(g.attributes)) {
    assert.equal(att.count, n)
    assert.ok(att.array.every(Number.isFinite))
  }
  console.log(k, n, 'vertices', g.index.count / 3, 'triangles')
}
