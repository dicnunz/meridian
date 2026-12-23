import { nearPicnic } from './borough/gardens/picnic.js'
import { lensDrop } from './borough/suites/census.js'
import { clothes } from './closet.js'
import { tailored } from './townwear.js'
import { carrying, messenger } from './bell/parcelPose.js'
import { tasting } from './bell/market/taste.js'
import { serve } from './bell/market/serving.js'
import { stepAround } from './sidestep.js'
import { smooth } from './land.js'
import { inDistrict } from './errand.js'
import { carry } from './basket.js'
import { wave } from './hello.js'
import { canHike, faceTrail, hikePose, trailCamera } from './hiking.js'
import { garment } from './cast.js'
import { articulated, jointObject } from './residents.js'
import { blocked, footing } from './motion.js'
import { camera, scene, U, uni, shader } from './render.js'
import { Vector4 } from 'three'
import { fieldKit } from './valley/people/fieldKit.js'
import { fittingVertex, fittingFragment } from './valley/people/materials.js'
import { fitShoulders, drawTool, turnHandle } from './valley/people/reach.js'
import { closeWorks } from './works/bounds.js'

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

export function traveller(bodyShape, pattern) {
  uni('fieldGear', new Vector4())
  let whole, original = false
  const inspection = { torch:false, joints:null }
  const locker = clothes()
  let revision = -1,
    actor,
    arm,
    body,
    hands,
    dogArm,
    garb = bodyShape
  // Replace geometry only on an actual fitting. Keep the poses and
  // the meshes. The copies show the first-person subset of the rig.
  function change() {
    revision = locker.revision
    const next = locker.copy()
    original = !next.top && !next.hat
    if (garb && garb !== bodyShape) garb.dispose()
    garb = next.top || next.hat ? tailored(next) : (bodyShape ??= garment('traveller'))
    if (actor) actor.geometry = garb
    for (const part of [hands, arm, body, dogArm]) {
      if (!part) continue
      const label = part.userData.kind
      part.geometry.dispose()
      part.geometry = visiblePart(label)
    }
  }
  function visiblePart(label) {
    const g = garb.clone(),
      j = g.attributes.joint,
      index = g.index.array,
      keep = []
    for (let t = 0; t < index.length; t += 3) {
      const node = j.getX(index[t])
      if (label === 'handler' ? node >= 9 && node <= 11 : label === 'serving' ? node >= 9 : label === 'basket arm' ? node >= 13 : node !== 2)
        keep.push(index[t], index[t + 1], index[t + 2])
    }
    g.setIndex(keep)
    return g
  }
  return (p, time, manual, lamp = false) => {
    if (whole) whole.visible = false
    if (dogArm) dogArm.visible = false
    if (p.pastime?.fetch) {
      if (revision !== locker.revision) change()
      if (!dogArm) {
        dogArm = jointObject(visiblePart('handler'), articulated(), 'handler')
        dogArm.userData.noCast = true
        dogArm.userData.rigidRadius = 2.37
        dogArm.visible = false
      }
      p.pastime.fetch.arm=dogArm
    }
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
    if (manual || p.slip || (!basket && !seated && !canHike(p))) {
      if (p.mode !== 'bike') p.walkRig = null
      p.hiker = null
      return
    }
    const rig = basket || seated ? null : trailCamera(p, camera.fov, camera.aspect, blocked)
    const shopping = !basket && p.errand && inDistrict(p)
    const post = !eating && !shopping && !basket && carrying(p, time)
    const meal = !shopping && !basket && !post && !eating && nearPicnic(p)
    const outside = rig || basket?.outside
    const walking = !basket && !seated && !outside && !shopping && !meal && !eating && !post
    if (revision !== locker.revision) change()
    const local = walking && closeWorks(p.x, p.z, 3)
    const field = original && walking
    const holding = field && drawTool(p.hiker ?? faceTrail(p),lamp,time)
    const downward = !seated && !outside && p.pitch < -0.365 && p.zoom < 1.43
    if (
      !outside &&
      U.fast.value &&
      !local &&
      !shopping &&
      !meal &&
      !downward &&
      !holding &&
      !eating &&
      !post &&
      !(p.deck?.suite && p.y > p.deck.top + 3.29)
    )
      return
    if (!actor) {
      actor = jointObject(garb, articulated(), 'traveller')
      actor.userData.rigidRadius = 2.14
      scene.userData.explorer = actor
    }
    actor.userData.joints.grasp = 0
    actor.userData.coat = null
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
            hands = jointObject(visiblePart('serving'), articulated(), 'serving')
            hands.userData.noCast = true
            hands.userData.joints = actor.userData.joints
          }
          hands.visible = true
          hands.position.copy(actor.position)
          hands.rotation.y = Math.PI - p.hiker.heading
        }
      } else if (shopping || meal) {
        if (!rig) p.hiker.heading = p.yaw
        p.loadedBasket = carry(actor.userData.joints, p, time, meal || p.errand)
        if (meal) p.loadedBasket.picnic = meal
        if (!rig && !downward) {
          if (!arm) {
            // Retain just the supporting forearm and open hand in first person.
            arm = jointObject(visiblePart('basket arm'), articulated(), 'basket arm')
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
    if (field && (downward || holding || local)) {
      if (!whole) {
        whole = jointObject(pattern ?? fieldKit(), shader(fittingVertex, fittingFragment), 'field kit')
        whole.name = 'Field kit'
        whole.userData.noCast = true
        whole.layers.disable(1)
        whole.userData.joints = actor.userData.joints
      }
      whole.position.copy(actor.position)
      whole.quaternion.copy(actor.quaternion)
      whole.visible = downward || holding
      actor.userData.coat = whole
      const h = p.hiker
      inspection.torch = holding
      inspection.joints = whole.userData.joints
      U.fieldGear.value.set(p.roadWater || 0, +holding, 0,
        .098 + .728 * smooth(.72, 7.38, h.speed) + .15 * h.air)
      fitShoulders(p, inspection.joints, U.eye.value, blocked)
      if (holding && p.valveHand) p.valveHand=null
      if (!holding && local && turnHandle(p, inspection.joints, time, U.eye.value)) {
        whole.visible = true
        U.fieldGear.value.y = 2 + p.valveHand.pressure
      }
    } else if (downward) {
      // Looking down moves the eye forward as the neck bends. The torso
      // and both hands share the exact matrices used for the cast shadow.
      if (!body) {
        body = jointObject(visiblePart('first person'), articulated(), 'first person')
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
    if (!rig && p.deck?.suite) U.eye.value.y -= lensDrop(p.y - p.deck.top)
    if (whole?.visible) return inspection
    if (rig) {
      U.eye.value.set(rig.x, rig.y, rig.z)
      camera.rotation.set(rig.pitch, -rig.yaw, 0, 'YXZ')
    }
  }
}
