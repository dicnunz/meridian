import { readFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { Matrix4, Vector3, Vector4, Object3D } from 'three'
import { setHeightMap, hash } from '../src/land.js'
import { bell } from '../src/bell/survey.js'
import { headway, tramAt, fleet, schedule } from '../src/borough/line.js'
import { tramRig, worldFromCar } from '../src/borough/lakeside/carriage.js'
import { cable } from '../src/borough/lakeside/contact.js'
import { carriageGuests } from '../src/borough/lakeside/occupants.js'
import { knobAt } from '../src/borough/lakeside/controls.js'
import { attachRider, wheelPose, passengerPose, centreOfGrip } from '../src/borough/lakeside/acting.js'
setHeightMap(readFileSync(process.argv[2]))
const h = cable()
const rig = tramRig()
const actor = new Object3D()
const joints = Array.from({ length: 15 }, () => new Matrix4())
Object.assign(actor.userData, { joints, look: new Vector4() })
const grip = new Vector3(),
  actual = new Vector3(),
  a = new Vector3(),
  b = new Vector3()
let samples = 0,
  riders = 0,
  contact = 0,
  arms = 0,
  legs = 0,
  seat = 0,
  art = 0,
  footError = 0,
  minCab = 10
function inspect(d, t) {
  const id = d.face
  const size = 0.984 + 0.034 * hash(id, 1, 751)
  const width = size * (0.885 + 0.226 * hash(id, 42, 106))
  const p = worldFromCar(d.frame, d.x, d.base, d.z)
  actor.scale.set(width, size, width)
  actor.rotation.set(0, d.frame.angle + d.a, 0, 'YXZ')
  actor.position.set(p.x, p.y, p.z)
  if (d.type === 'motorman') {
    wheelPose(actor, d, t)
    samples++
  } else {
    passengerPose(actor, d, t)
    riders++
  }
  attachRider(actor, d)
  actor.updateMatrix()
  for (let i = 0; i < 2; i++) {
    const k = 3 * i + 3
    function measure(n, size) {
      a.set(0, -size, 0).applyMatrix4(joints[n])
      b.setFromMatrixPosition(joints[n + 1])
      return a.distanceTo(b)
    }
    legs = Math.max(legs, measure(k, 0.437), measure(k + 1, 0.43))
    arms = Math.max(arms, measure(k + 6, 0.307), measure(k + 7, 0.26))
    if (d.type === 'motorman') {
      const [x, y, z] = knobAt(rig.frames, i > 0)
      const m = d.frame.matrix.elements
      const v = i ? 0.024 : 0
      actual.set(x + m[4] * v + bell.x, y + m[5] * v, z + m[6] * v + bell.z)
      centreOfGrip(actor, i, grip).applyQuaternion(actor.quaternion).add(actor.position)
      contact = Math.max(contact, grip.distanceTo(actual))
      const cabin = d.z + joints[2].elements[14] * width - 5.041
      minCab = Math.min(minCab, cabin)
    }
    if (d.chair >= 0 && d.sit === 1) {
      const y = d.base + joints[1].elements[13] * size
      seat = Math.max(seat, Math.abs(y - 1.427))
    }
    if (d.walk) {
      const foot = d.feet[i]
      a.setFromMatrixPosition(joints[k + 2]).applyMatrix4(actor.matrix)
      const p = worldFromCar(d.frame, foot.x, foot.floor + 0.089 * size + 0.109 * foot.lift, foot.z)
      const err = a.distanceTo(b.set(p.x, p.y, p.z))
      if (err > footError) footError = err
    }
    if (d.task === 'read' || d.task === 'fold') {
      art++
      const binding = actor.userData.paper
      assert(Math.abs(binding.determinant() - 1) < 0.00001)
      const spread = a.setFromMatrixPosition(joints[11]).distanceTo(b.setFromMatrixPosition(joints[14]))
      assert(spread > 0.38 && spread < 0.528)
    }
  }
  assert(joints.every((m) => m.elements.every(Number.isFinite)))
}
for (let id = 0; id < fleet; id++)
  for (let s = 0; s < schedule.period; s += 0.1527) {
    const time = s + id * headway
    const e = tramAt(time, id)
    const frame = rig.update(e, h)
    carriageGuests(time, frame, e, (d) => {
      if (d.type === 'motorman' || e.eta < 3 || e.dwell || s % 1 < 0.2) {
        d.event = e
        inspect(d, time)
      }
    })
  }
console.log({ samples, riders, arms, legs, contact, seat, art, footError, minCab })
assert(contact < 0.0001 && footError < 0.005)
assert(legs < 0.000001 && arms < 0.000001)
assert(seat < 0.015 && minCab > 0.252)
