import * as T from 'three'
import {plotPoint as pt, plotHalfWidth as w, plotHalfHeight as h, swivelAt, swivelTurn} from './valley/keel/pattern.js'
import {loaded} from './valley/keel/boarding.js'
import { Frame } from './airframe.js'
import { mesh, uni, U, camera } from './render.js'
import { smooth } from './land.js'
import { gloveMaterial } from './motoring.js'
import { drivingGear } from './gloves.js'
import { Figure } from './figure.js'
import { portrait } from './face.js'
import {
  helmHub,
  seatEye,
  helmTilt,
  deckRig,
  wheelPose,
  steerAngle,
  followSkiff,
} from './helmPose.js'
import { chartplotter, panelMaterial } from './soundings.js'

const shell = 0xf0e9d5,
  dark = 0x142126,
  ink = 0x192023,
  blue = 0x204451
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
function traces(){
  const B = new Frame()
  compassCard(B)
  B.quad(pt(-w,-h,.0042),pt(w,-h,.0042),pt(w,h,.0042),pt(-w,h,.0042),0xffffff,1)
  for(const k of sides){
    const u = k*.648-.188
    B.quad([u,.437,2.299],[u+.376,.437,2.299],[u+.376,.621,2.299],[u,.621,2.299],shell,3)
  }
  return B.build()
}
function skipper() {
  const head = new Figure(2),
    B = new Frame(),
    bib = new Frame()
  const skin = 0xae7551,
    coat = 0xe47736,
    trim = 0xff9a44
  portrait(head, 17, skin, 0x332522, blue, 0)
  for (let i = 0; i < head.pos.length / 3; i++) {
    const p = head.pos
    B.p.push(x - p[i * 3], 1.524 + p[i * 3 + 1], 0.172 - p[i * 3 + 2])
    B.c.push(head.tint[i * 4], head.tint[i * 4 + 1], head.tint[i * 4 + 2], 0)
    B.st.push(0, 0)
  }
  for (const i of head.index) B.i.push(i)
  B.rod([x, 1.477, 0.206], [x, 1.602, 0.167], 0.072, skin, 0, 16, 0.061)
  for (const s of sides) {
    B.bead(x + 0.043 * s, 1.675, 0.077, 0.05, 0.029, 0.012, 0x22333b, 0, 18, 9)
    B.rod([x + 0.086 * s, 1.682, 0.084], [x + 0.101 * s, 1.68, 0.183], 0.005, 0x171b22, 0)
    bib.bead(x + s * 0.119, 1.295, 0.116, 0.129, 0.254, 0.112, coat, 13, 22, 14)
    bib.bead(x + s * 0.143, 1.492, 0.196, 0.094, 0.066, 0.133, trim, 13, 21, 11)
    bib.bead(x + s * 0.118, 1.441, 0.048, 0.059, 0.058, 0.021, shell, 13, 14, 8)
    for (let y of [1.142, 1.217]) {
      bib.rod([x + 0.021 * s, y, 0.016], [x + s * 0.203, y, 0.056], 0.021, dark, 0, 12)
    }
  }
  B.rod([x - 0.023, 1.681, 0.073], [x + 0.023, 1.681, 0.073], 0.004, ink, 0)
  bib.bead(x, 1.331, 0.327, 0.237, 0.197, 0.094, coat, 13, 24, 10)
  bib.box(x, 1.466, 0.394, 0.154, 0.063, 0.019, shell)
  for (let y of [1.142, 1.217]) bib.box(x, y, 0.021, 0.049, 0.052, 0.035, 0x162025)
  return { spencer: bib.build(), sailor: B.build() }
}
export function skipperView(mat,polish,wheel,lever) {
  const pieces = {}
  let chart, rig
  function init() {
    chart = chartplotter()
    rig = deckRig()
    uni('skipperRig', rig)
    const group = {
      plot: traces(),
      ...skipper(),
      wheel,
      lever,
      hands: drivingGear(true),
    }
    for (let [name, geometry] of Object.entries(group)) {
      const m =
        name === 'plot'
          ? panelMaterial()
          : name === 'hands'
            ? gloveMaterial(true)
            : name === 'wheel' || name === 'lever'
              ? polish
              : mat
      const part = mesh(geometry, m, 1)
      part.userData.always = true
      part.userData.kind = 'skiff-' + name
      if (name !== 'plot') part.layers.enable(1)
      pieces[name] = part
    }
  }
  return (boat, p, time) => {
    if (!boat.visible || (p.mode!=='boat' && Math.hypot(boat.position.x-p.x,boat.position.z-p.z,p.y)>41)) {
      for (const part of Object.values(pieces)) part.visible = false
      return
    }
    if (!chart) init()
    const manned=p.mode==='boat'&&!!p.boat
    const inSeat=manned&&loaded(p,time)
    const q = p.boat||{steer:0}
    if(manned)chart(p,time)
    wheelPose(rig, q.steer)
    for (const [name, part] of Object.entries(pieces)) {
      part.visible = name==='sailor'?inSeat&&!!q.view:
        name==='hands'||name==='spencer'?inSeat:true
      part.position.copy(boat.position)
      part.quaternion.copy(boat.quaternion)
    }
    const wheel = pieces.wheel
    offset.copy(wheelAt).applyQuaternion(boat.quaternion)
    wheel.position.add(offset)
    trim.setFromEuler(angles.set(helmTilt, 0, steerAngle(q.steer), 'XYZ'))
    wheel.quaternion.multiply(trim)
    const lever = pieces.lever
    lever.position.add(offset.copy(leverAt).applyQuaternion(boat.quaternion))
    lever.rotateX(swivelTurn(q.throttle||0))
    if(!manned)return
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
      offset.x += Math.sin(head) * (0.153 * behind + 0.063 * lean)
      offset.z += 0.473 * behind - 0.208 * lean * Math.cos(head)
      offset.y += 0.044 * behind - 0.014 * lean
      offset.applyQuaternion(boat.quaternion)
      U.eye.value.copy(boat.position).add(offset)
      turn.setFromEuler(angles.set(p.pitch, p.heading - p.yaw, 0, 'YXZ'))
      camera.quaternion.copy(boat.quaternion).multiply(turn)
    }
  }
}
