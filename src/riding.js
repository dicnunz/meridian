import * as T from 'three'
import { bicycle } from './bicycle.js'
import { riderPose, bikePose } from './cyclist.js'
import { citizen } from './figure.js'
import { articulated, jointObject } from './residents.js'
import { trailCamera } from './hiking.js'
import { blocked } from './motion.js'
import { camera, U } from './render.js'

const outfit = { jacket: 0xc86230, pants: 0x374146, cap: 0x274654, rider: true }
function limbs(g) {
  const result = new T.BufferGeometry(),
    ix = []
  for (let [key, a] of Object.entries(g.attributes)) result.setAttribute(key, a)
  for (let i of g.index.array) {
    const id = g.attributes.joint.getX(i)
    if ((id >= 3 && id <= 8) || [10, 11, 13, 14].includes(id)) ix.push(i)
  }
  result.setIndex(ix)
  return result
}
export function riding() {
  let bike, rider, arms
  const offset = new T.Vector3()
  return (p, time) => {
    if (!p.bike || p.mode !== 'bike') {
      if (bike) bike.visible = rider.visible = arms.visible = false
      return
    }
    const b = p.bike
    if (!bike) {
      const mat = articulated(),
        model = citizen(12, 2, false, outfit)
      bike = jointObject(bicycle(), mat, 'cycle')
      rider = jointObject(model, mat, 'cyclist')
      arms = jointObject(limbs(model), mat, 'grips')
      arms.userData.joints = rider.userData.joints
      arms.userData.noCast = true
      bike.userData.rigidRadius = 1.29
      rider.userData.rigidRadius = arms.userData.rigidRadius = 2.248
    }
    const rig = b.view ? null : trailCamera(p, camera.fov, camera.aspect, blocked, undefined, true)
    bike.visible = rider.visible = true
    arms.visible = rider.userData.shadowOnly = !rig
    bikePose(bike.userData.joints, b)
    riderPose(rider.userData.joints, bike.userData.joints, p, time)
    bike.rotation.set(-b.grade, Math.PI - p.heading, b.lean, 'YXZ')
    bike.position.set(p.x, b.height + 0.003, p.z)
    for (let person of [rider, arms]) {
      person.quaternion.copy(bike.quaternion)
      person.position.copy(bike.position)
    }
    if (rig) {
      U.eye.value.set(rig.x, rig.y, rig.z)
      camera.rotation.set(rig.pitch, -rig.yaw, p.roll * 0.192, 'YXZ')
    } else {
      offset.set(0, 1.51 + b.lift, -0.213).applyQuaternion(bike.quaternion)
      U.eye.value.copy(bike.position).add(offset)
      camera.rotation.set(p.pitch + b.frame, -p.yaw, p.roll, 'YXZ')
    }
    if (U.day.value < 0.86) {
      const lamp = (b.lamp ??= new T.Vector3()),
        tail = (b.tail ??= new T.Vector3())
      lamp
        .set(0, 0.937, 0.096)
        .applyMatrix4(bike.userData.joints[3])
        .applyQuaternion(bike.quaternion)
        .add(bike.position)
      tail.set(0, 0.876, -0.316).applyQuaternion(bike.quaternion).add(bike.position)
      const eye = U.eye.value
      U.torch.value.set(lamp.x - eye.x, lamp.y - eye.y, lamp.z - eye.z, 1.31 * (1 - U.day.value))
      U.torchRay.value
        .set(-Math.sin(b.turn) * 0.68, -0.117, Math.cos(b.turn))
        .normalize()
        .applyQuaternion(bike.quaternion)
    } else b.lamp = null
  }
}
