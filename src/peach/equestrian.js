import { Vector3, Euler } from 'three'
import { solve } from '../joints.js'
import { horseAt, rideTime } from './riding.js'
import { common, roundabout } from './bearings.js'
const euler = new Euler(),
  a = new Vector3(),
  b = new Vector3(),
  pole = new Vector3()
const { sin, cos, PI, hypot, abs } = Math
// Each ankle is held against the bar of a real stirrup. Inverse
// kinematics gives a different knee angle for each rider even as
// all the contacts follow the same eccentric.
export function riderPose(obj, key, seconds) {
  const m = obj.userData.joints
  const sy = obj.scale.y,
    sx = obj.scale.x
  const hip = 1.171 / sy + 0.085
  const pulse = sin(seconds * 1.914 + key)
  const facing = 0.136 * cos(seconds * 0.942 + key) + 0.193 * cos(seconds * 0.312 + key)
  const look = 0.089 * sin(seconds * 1.637 + key)
  const set = (i, x, y, z, rx = 0, ry = 0, rz = 0) =>
    m[i].makeRotationFromEuler(euler.set(rx, ry, rz, 'YXZ')).setPosition(x, y, z)
  set(1, 0, hip, 0)
  set(0, 0.007 * pulse, hip, 0.01, 0.142 + 0.026 * pulse, 0.148 * facing, -0.015 * look)
  const h = a.set(0, 0.559, 0.02).applyMatrix4(m[0])
  set(2, h.x, h.y, h.z, 0.033 + look, facing - 0.079, 0.037 * pulse)
  for (let j = 0; j < 2; j++) {
    const side = j ? 1 : -1
    const leg = 3 + 3 * j,
      arm = 9 + 3 * j
    const foot = solve(
      m,
      leg,
      0.437,
      0.43,
      a.set(0.096 * side, hip, 0),
      b.set((side * 0.272) / sx, (0.463 + 0.088 * sy) / sy, 0.036 / sx),
      pole.set(side * 1.12, -0.176, 0.935),
    )
    set(leg + 2, foot.x, foot.y, foot.z, 0.013, side * 0.041)
    const reach = a.set(side * 0.19, 0.428, 0.006).applyMatrix4(m[0])
    const hand = solve(
      m,
      arm,
      0.305,
      0.26,
      reach,
      b.set((side * 0.094) / sx, 1.374 / sy, 0.246 / sx),
      pole.set(side * 0.518, -0.633, -1.12),
    )
    set(arm + 2, hand.x, hand.y, hand.z, -0.902, side * -0.156, side * 0.092)
  }
  m.grasp = 0.817
}
const visitors = [0, 2, 3, 6, 7, 9, 10, 11, 13]
const costumes = [17, 14, 21, 4, 11, 18, 15, 19, 5, 3, 22, 7, 2, 0]
const poses = costumes.map((number, i) => ({
  actor: 5830917 + 31 * i,
  number,
  quiet: true,
  indoors: true,
  borough: true,
  fair: true,
  act: riderPose,
  subject: i,
}))
export function roundTrip(p, t, people, U) {
  const viewer = U.eye.value
  const x = viewer.x - common.x,
    z = viewer.z - common.z
  if (abs(x - roundabout.x) > 49 || abs(z - roundabout.z) > 49 || viewer.y > 146) return
  const c = p.pastime?.fair
  const key = c?.ride === 1 ? c.slot : -1
  const clock = rideTime(p, t, 1)
  const q = {}
  for (let i = 0; i < 14; i++) {
    const privateSeat = i === key
    if (privateSeat ? c.view === 0 : !visitors.includes(i)) continue
    horseAt(clock, i, q)
    const a = q.x - 0.15 * q.c,
      b = q.z + 0.15 * q.s
    if (hypot(x - a, z - b, viewer.y - q.y - 1.26) > (U.fast.value ? 27.875 : 47.26)) continue
    const pose = poses[i]
    pose.base = q.y
    people.place(p, a + common.x, b + common.z, t, pose.number, q.a + PI * 0.5, 0, pose)
  }
}
