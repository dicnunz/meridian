import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { Matrix4, Vector3, Object3D } from 'three'
import { setHeightMap, hash } from '../src/land.js'
import { fleet, schedule, tramAt, platforms } from '../src/borough/line.js'
import {
  carPose,
  carFromWorld,
  worldFromCar,
  porch,
  openDoor,
  leafTravel,
} from '../src/borough/lakeside/carriage.js'
import { arrive, boarding, journeyStart, lineTime } from '../src/borough/lakeside/conductor.js'
import { carriageGuests, platformGuests, makeRoom } from '../src/borough/lakeside/occupants.js'
import { passengerPose, attachRider } from '../src/borough/lakeside/acting.js'
import {
  restoreRide,
  resetPoint,
  stepAboard,
  boardAt,
  lineAction,
  syncRide,
} from '../src/borough/lakeside/passage.js'
setHeightMap(readFileSync(process.argv[2]))
const { abs, min, max, hypot } = Math
const ob = new Object3D()
const joints = (ob.userData.joints = Array.from({ length: 15 }, () => new Matrix4()))
const head = new Vector3(),
  shoulder = new Vector3(),
  eye = new Vector3(),
  elbow = new Vector3()
let passes = 0,
  tests = 0,
  near = 0,
  stairWidth = 1,
  bad = 0,
  spots = {},
  cases = new Map()
function event(p, e, step, dir, age) {
  const f = carPose(e),
    now = lineTime(p),
    stop = e.here
  eye.set(p.x, p.y, p.z)
  const loc = carFromWorld(f, p.x, p.y, p.z)
  const take = (d) => {
    if (d.type !== 'return' || !d.walk || abs(d.z - loc.z) > 1.8 || abs(d.x - loc.x) > 1.6) return
    makeRoom(d, p, eye)
    const w = worldFromCar(d.frame, d.x, d.base, d.z)
    const id = d.face
    const size = 0.984 + 0.034 * hash(id, 1, 751)
    const width = size * (0.885 + 0.226 * hash(id, 42, 106))
    ob.scale.set(width, size, width)
    ob.rotation.set(0, d.frame.angle + d.a, 0, 'YXZ')
    ob.position.set(w.x, w.y, w.z)
    passengerPose(ob, d, p.now + 0.207 * id)
    attachRider(ob, d)
    ob.updateMatrix()
    head.set(0, 0.121, 0.037).applyMatrix4(joints[2]).applyMatrix4(ob.matrix)
    const face = eye.distanceTo(head)
    const dist = hypot(w.x - eye.x, w.z - eye.z, w.y + 1.436 - eye.y)
    if (dist < 0.221) bad++
    let sleeve = 10,
      hand = 10
    for (let side of [-1, 1]) {
      shoulder
        .set(0.186 * side, 0.428, 0.011)
        .applyMatrix4(joints[0])
        .applyMatrix4(ob.matrix)
      sleeve = min(sleeve, eye.distanceTo(shoulder))
      elbow.setFromMatrixPosition(joints[side < 0 ? 10 : 13]).applyMatrix4(ob.matrix)
      hand = min(hand, eye.distanceTo(elbow))
    }
    if (abs(d.x + 1.288) < 0.204)
      stairWidth = min(stairWidth, leafTravel(e.door) * openDoor * 0.5 - abs(abs(d.z) - porch))
    const num = (n) => Math.round(n * 1000) * 0.001
    for (let [k, v] of Object.entries({ face, dist, sleeve, hand })) {
      if (v < (spots[k]?.min ?? 10))
        spots[k] = {
          min: v,
          id,
          stop: stop.index,
          step: num(step),
          dir,
          start: num(age),
          age: num(d.age),
          out: d.out,
          player: [loc.x, loc.y, loc.z].map(num),
          other: [d.x, d.base, d.z].map(num),
        }
    }
    const type = [Math.floor(d.age * 2) * 0.5, dir, d.out ? 'out' : 'in', Math.sign(d.z)].join('/')
    if (!cases.has(type) || cases.get(type).face > face)
      cases.set(type, {
        face,
        details: [face, dist, sleeve, age, loc.x, loc.z, d.x, d.z, d.sit].map((a) => +a.toFixed(3)),
      })
    tests++
    if (face < 0.265 || sleeve < 0.162) near++
  }
  carriageGuests(now, f, e, take)
  platformGuests(now, stop, take)
}
const limit = process.argv.includes('--fast')
const fps = limit ? 18 : 41
for (let stop of platforms) {
  const j = stop.index
  if (limit && j > 1) continue
  for (let i of [-1, 1]) {
    for (let dir of ['in', 'out', 'wait', 'walk', 'stairs']) {
      let ages = [journeyStart, 1.913, 1.962, 2.58, 3.21, 3.643, 4.21, 4.776, 5.534, 6.735]
      for (let a = 0.8; a < 8; a += limit ? 0.257 : 0.14) ages.push(a)
      for (let age of ages) {
        const id = limit ? 0 : passes % fleet
        const p = { now: 0 }
        const e = arrive(p, id, stop, age)
        if (!boarding(e)) continue
        if (dir === 'out') {
          restoreRide(p, { id, time: schedule.legs[j].start + age, z: i * porch, x: 0 })
          lineAction(p).use()
        } else {
          resetPoint(p, stop, i, true)
          if (dir === 'stairs') assert(stepAboard(p, { stepOn: true, e, z: i * porch }))
          else boardAt(p)
        }
        assert.equal(p.mode, 'streetcar')
        assert.ok(p.streetcar.transfer)
        passes++
        for (
          let n = 0;
          n < fps * (dir === 'wait' ? 7 : dir === 'walk' ? 4 : dir === 'stairs' ? 4 : 2.9);
          n++
        ) {
          if (!p.streetcar) break
          const ev = tramAt(lineTime(p), id)
          if (!ev.dwell) break
          event(p, ev, n / fps, dir, age)
          p.now += 1 / fps
          syncRide(p, 1 / fps, dir === 'walk' ? 1 : 0, 0, false)
        }
      }
    }
  }
}
console.log({
  passes,
  tests,
  near,
  bad,
  stairWidth,
  clearance: Object.fromEntries(Object.entries(spots).map(([k, s]) => [k, s.min])),
})
if (process.argv.includes('--cases')) {
  for (let [k, { face, details }] of Array.from(cases)
    .sort((a, b) => a[1].face - b[1].face)
    .slice(0, 32))
    console.log(k, details.join(' '))
}
assert.equal(near, 0)
assert.equal(bad, 0)
assert(stairWidth > 0.201 && spots.hand.min > 0.238)
