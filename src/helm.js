import * as T from 'three'
import {
  plotPoint as pt,
  plotHalfWidth as w,
  plotHalfHeight as h,
  swivelAt,
  swivelTurn,
} from './valley/keel/pattern.js'
import { pilotAction } from './valley/keel/boarding.js'
import { Frame } from './airframe.js'
import { mesh, uni, U, camera } from './render.js'
import { smooth, clamp } from './land.js'
import { gloveMaterial } from './motoring.js'
import { drivingGear } from './gloves.js'
import { articulated, jointObject } from './residents.js'
import { bite } from './valley/people/speech.js'
import { dressFace } from './valley/people/field.js'
import { Figure } from './figure.js'
import { portrait } from './face.js'
import {
  helmHub,
  seatEye,
  helmTilt,
  deckRig,
  wheelPose,
  palmOpen,
  steerAngle,
  followSkiff,
} from './helmPose.js'
import { chartplotter, panelMaterial } from './soundings.js'

const shell = 0xf0e9d5
const sides = [-1, 1],
  x = helmHub[0]
const wheelAt = new T.Vector3(...helmHub),
  offset = new T.Vector3(),
  leverAt = new T.Vector3(...swivelAt)
const trim = new T.Quaternion(),
  turn = new T.Quaternion(),
  angles = new T.Euler()
function compassCard(B) {
  const a = 0.46,
    y = 1.284,
    z = -0.78,
    r = 0.061
  for (let i = 0; i < 40; i++) {
    const point = (t, k) => [a + Math.sin(t) * r * k, y, z - Math.cos(t) * r * k]
    const uv = (t, k) => [0.5 + 0.5 * k * Math.sin(t), 0.5 + 0.5 * k * Math.cos(t)]
    const lo = (i * Math.PI) / 20,
      hi = lo + Math.PI / 20
    const s = B.p.length / 3
    B.vertex(point(lo, 1), 0xffffff, 2, ...uv(lo, 1))
    B.vertex(point(hi, 1), 0xffffff, 2, ...uv(hi, 1))
    B.vertex(point(hi, 0), 0xffffff, 2, 0.5, 0.5)
    B.i.push(s, s + 1, s + 2)
  }
}
// The cards and names are the only changing surfaces in the
// dashboard. The surrounding die castings have already been lit.
function traces() {
  const B = new Frame()
  compassCard(B)
  B.quad(pt(-w, -h, 0.0042), pt(w, -h, 0.0042), pt(w, h, 0.0042), pt(-w, h, 0.0042), 0xffffff, 1)
  for (const k of sides) {
    const u = k * 0.648 - 0.188
    B.quad(
      [u, 0.437, 2.299],
      [u + 0.376, 0.437, 2.299],
      [u + 0.376, 0.621, 2.299],
      [u, 0.621, 2.299],
      shell,
      3,
    )
  }
  return B.build()
}
// Keep the skinned portrait in its own neck frame. Copying positions
// into a solid hull batch would lose eyelids, gaze and skin response.
function skipper() {
  const b = new Figure(2)
  const id = 18
  b.detailedHead = true
  portrait(b, id, 0xb8805c, 0x382619, null, 0, false, true)
  bite(b, id)
  const g = b.finish()
  if (!g.attributes.alternate)
    g.setAttribute('alternate', new T.BufferAttribute(new Float32Array(4 * g.attributes.position.count), 4))
  dressFace(g, 0, id, 2)
  const part = jointObject(g, articulated(), 'skiff-sailor')
  part.userData.number = id
  part.userData.variation.set(0.13, -0.31, 0.11, -0.34)
  part.userData.rigidRadius = 1.933
  part.userData.joints[0].makeRotationY(Math.PI).setPosition(x, 1.004, 0.206)
  return part
}
export function skipperView(polish, wheel, lever, spencer, offer) {
  const pieces = {}
  const release = new T.Vector2(),
    pose = {}
  const collar = new T.Vector3(x, 1.564, 0.184),
    reversal = new T.Matrix4().makeRotationY(Math.PI)
  let chart, rig
  function init() {
    chart = chartplotter()
    rig = deckRig()
    uni('skipperRig', rig)
    uni('pilotRelease', release)
    pieces.sailor = skipper()
    const group = {
      plot: traces(),
      spencer,
      wheel,
      lever,
      hands: drivingGear(true),
    }
    for (let [name, geometry] of Object.entries(group)) {
      const m = name === 'plot' ? panelMaterial() : name === 'hands' ? gloveMaterial(true) : polish
      const part = mesh(geometry, m, 1)
      part.userData.always = true
      part.userData.kind = 'skiff-' + name
      if (name !== 'plot') part.layers.enable(1)
      pieces[name] = part
    }
    for (const part of [pieces.hands, pieces.sailor]) {
      offer?.(part)
      offer?.(part, part.userData.complete.caster, true)
    }
  }
  return (boat, p, time) => {
    if (
      !boat.visible ||
      (p.mode !== 'boat' && Math.hypot(boat.position.x - p.x, boat.position.z - p.z, p.y) > 41)
    ) {
      for (const part of Object.values(pieces)) part.visible = false
      return
    }
    if (!chart) init()
    const manned = p.mode === 'boat' && !!p.boat
    pilotAction(p, time, pose)
    const inSeat = pose.weight > 0.733
    const q = p.boat
    if (manned) chart(p, time)
    if (inSeat) {
      wheelPose(rig, pose.tiller, pose.lever, pose.left, pose.right)
      release.set(palmOpen(pose.left), palmOpen(pose.right))
    }
    for (const [name, part] of Object.entries(pieces)) {
      part.visible = name === 'sailor' || name === 'hands' || name === 'spencer' ? inSeat : true
      part.position.copy(boat.position)
      part.quaternion.copy(boat.quaternion)
    }
    const head = pieces.sailor
    // Leave the skipper in the reflected world and the sun atlas
    // while the main camera is sitting between the lenses.
    head.userData.shadowOnly = !pose.view
    if (inSeat) {
      const yaw = pose.view ? 0.218 * pose.tiller : clamp(p.yaw - p.heading, -0.814, 0.814)
      const pitch = pose.view ? -0.106 : clamp(p.pitch * 0.523, -0.5, 0.413)
      trim.setFromEuler(angles.set(pitch + 0.019 * Math.sin(time * 2.247), -yaw, -0.201 * p.roll, 'YXZ'))
      head.userData.joints[2].makeRotationFromQuaternion(trim).multiply(reversal).setPosition(collar)
    }
    const wheel = pieces.wheel
    offset.copy(wheelAt).applyQuaternion(boat.quaternion)
    wheel.position.add(offset)
    trim.setFromEuler(angles.set(helmTilt, 0, steerAngle(pose.tiller), 'XYZ'))
    wheel.quaternion.multiply(trim)
    const lever = pieces.lever
    lever.position.add(offset.copy(leverAt).applyQuaternion(boat.quaternion))
    lever.rotateX(swivelTurn(pose.lever))
    if (!manned) return inSeat ? rig : null
    if (q.view) {
      const pose = followSkiff(p, camera.aspect, camera.fov)
      U.eye.value.set(pose.x, pose.y, pose.z)
      camera.rotation.set(pose.pitch, -pose.yaw, pose.roll, 'YXZ')
    } else {
      // The eyes orbit the neck when looking aft. Lean a little closer
      // to see the footwell when the player looks straight down.
      const head = p.yaw - p.heading,
        behind = smooth(0.806, 2.9, Math.abs(head))
      const lean = smooth(1.016, 1.5, -p.pitch)
      offset.set(...seatEye)
      const near = smooth(0.576, 1.212, -p.pitch)
      const reach = near * smooth(0.173, 0.792, Math.abs(head)) * (1 - behind)
      offset.x += Math.sin(head) * (0.152 * behind + 0.063 * lean + 0.187 * reach)
      offset.z += 0.473 * behind - 0.148 * lean * Math.cos(head) - 0.091 * near - 0.094 * reach
      offset.y += 0.044 * behind - 0.014 * lean
      offset.applyQuaternion(boat.quaternion)
      U.eye.value.copy(boat.position).add(offset)
      turn.setFromEuler(angles.set(p.pitch, p.heading - p.yaw, 0, 'YXZ'))
      camera.quaternion.copy(boat.quaternion).multiply(turn)
    }
    return inSeat ? rig : null
  }
}
