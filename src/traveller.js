import { carrying, messenger } from './bell/parcelPose.js'
import { tasting } from './bell/market/taste.js'
import { serve } from './bell/market/serving.js'
import { stepAround } from './sidestep.js'
import { smooth } from './land.js'
import { inDistrict } from './errand.js'
import { carry } from './basket.js'
import { wave } from './hello.js'
import { canHike, hikePose, trailCamera } from './hiking.js'
import { garment } from './cast.js'
import { articulated, jointObject } from './residents.js'
import { blocked, footing } from './motion.js'
import { camera, U } from './render.js'

// The pilot uses the same joints as the hiker. Solve them in the local
// frame of the moving floor, then rotate the entire stance with the basket.
function pilotPose(actor, p, time) {
  const q = p.aerostat,
    at = q.pose
  const heading = q.outside ? q.walk : p.yaw + at.turn
  const lean = 1.69 * Math.sin(at.roll)
  actor.position.set(
    p.x + lean * Math.cos(at.turn),
    p.y - 1.69 * Math.cos(at.roll),
    p.z - lean * Math.sin(at.turn),
  )
  actor.rotation.set(0, at.turn, at.roll, 'YXZ')
  actor.rotateY(Math.PI - heading)
  hikePose(actor.userData.joints, { yaw: heading, pitch: q.outside ? -0.12 : p.pitch, vy: 0 }, time)
  stepAround(actor.userData.joints, q, heading)
}

export function traveller(bodyShape) {
  let actor, arm, body, hands
  return (p, time, manual) => {
    if (actor) actor.visible = false
    if (arm) arm.visible = false
    if (body) body.visible = false
    if (hands) hands.visible = false
    p.loadedBasket = null
    p.serving = p.parcels = null
    const eating = tasting(p, time),
      seated = eating && p.cafeSeat?.spot.court
    const basket = p.mode === 'balloon' && p.aerostat
    if (basket) {
      p.walkRig = null
      p.hiker = null
    }
    if (manual || (!basket && !seated && !canHike(p))) {
      if (p.mode !== 'bike') p.walkRig = null
      p.hiker = null
      return
    }
    const rig = basket || seated ? null : trailCamera(p, camera.fov, camera.aspect, blocked)
    const shopping = !basket && p.errand && inDistrict(p)
    const post = !eating && !shopping && !basket && carrying(p, time)
    const outside = rig || basket?.outside
    const downward = !seated && !outside && p.pitch < -0.365 && p.zoom < 1.43
    if (!outside && U.fast.value && !shopping && !downward && !eating && !post) return
    if (!actor) {
      actor = jointObject(bodyShape ?? garment('traveller'), articulated(), 'traveller')
      actor.userData.rigidRadius = 2.14
    }
    actor.userData.joints.grasp = 0
    actor.visible = !seated
    actor.userData.shadowOnly = !outside
    if (basket) pilotPose(actor, p, time)
    else {
      actor.position.set(p.x, p.y - 1.72, p.z)
      hikePose(actor.userData.joints, p, time, footing)
      if (time - p.waveAt < 1.78 && time >= p.waveAt)
        wave(actor.userData.joints, 12, (time - p.waveAt) * 1.219)
      if (eating || post) {
        if (!rig) p.hiker.heading = p.yaw
        if (post) p.parcels = messenger(actor.userData.joints, p, time, !!rig)
        else p.serving = serve(actor.userData.joints, p, time, !!rig)
        if (!rig && !downward) {
          if (!hands) {
            const g = actor.geometry.clone(),
              j = g.attributes.joint,
              index = g.index.array,
              keep = []
            for (let t = 0; t < index.length; t += 3)
              if (j.getX(index[t]) >= 9) keep.push(index[t], index[t + 1], index[t + 2])
            g.setIndex(keep)
            hands = jointObject(g, articulated(), 'serving')
            hands.userData.noCast = true
            hands.userData.joints = actor.userData.joints
          }
          hands.visible = true
          hands.position.copy(actor.position)
          hands.rotation.y = Math.PI - p.hiker.heading
        }
      } else if (shopping) {
        if (!rig) p.hiker.heading = p.yaw
        p.loadedBasket = carry(actor.userData.joints, p, time)
        if (!rig && !downward) {
          if (!arm) {
            // Retain just the supporting forearm and open hand in first person.
            const g = actor.geometry.clone(),
              j = g.attributes.joint,
              index = g.index.array
            const keep = []
            for (let t = 0; t < index.length; t += 3)
              if (j.getX(index[t]) >= 13) keep.push(index[t], index[t + 1], index[t + 2])
            g.setIndex(keep)
            arm = jointObject(g, articulated(), 'basket arm')
            arm.layers.disable(1)
            arm.userData.joints = actor.userData.joints
          }
          arm.visible = true
          arm.position.copy(actor.position)
          arm.rotation.y = Math.PI - p.hiker.heading
        }
      }
      actor.rotation.set(0, Math.PI - p.hiker.heading, 0, 'YXZ')
    }
    if (downward) {
      // Looking down moves the eye forward as the neck bends. The torso
      // and both hands share the exact matrices used for the cast shadow.
      if (!body) {
        const g = actor.geometry.clone(),
          j = g.attributes.joint,
          index = g.index.array
        const keep = []
        for (let t = 0; t < index.length; t += 3)
          if (j.getX(index[t]) !== 2) keep.push(index[t], index[t + 1], index[t + 2])
        g.setIndex(keep)
        body = jointObject(g, articulated(), 'first person')
        body.layers.disable(1)
        body.userData.joints = actor.userData.joints
      }
      body.visible = true
      body.position.copy(actor.position)
      body.quaternion.copy(actor.quaternion)
      const lean = smooth(0.365, 1.519, -p.pitch)
      const aim = eating || post ? 0.129 : basket ? 0.246 : 0.316 + 0.072 * smooth(2.1, 6.74, p.hiker.speed)
      let push = lean * aim
      const x = Math.sin(p.yaw),
        z = -Math.cos(p.yaw)
      if (!basket && push > 0.16 && blocked(p.x + x * push, p.y + 0.61, p.z + z * push, 0.053)) push = 0.164
      U.eye.value.set(p.x + x * push, p.y + p.bob - lean * 0.048, p.z + z * push)
    }
    if (rig) {
      U.eye.value.set(rig.x, rig.y, rig.z)
      camera.rotation.set(rig.pitch, -rig.yaw, 0, 'YXZ')
    }
  }
}
