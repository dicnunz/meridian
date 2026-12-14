import * as T from 'three'
import { mix, smooth } from './land.js'
import { wheelRadius, axle, front, rear, crank } from './cycle.js'
import { gripX, gripY, gripZ, steerZ } from './bicycle.js'
import { poseJoint } from './hiking.js'

import { solve } from './joints.js'
const bend = new T.Vector3(),
  hand = new T.Vector3(),
  hub = new T.Vector3()
export function bikePose(m, b) {
  m[0].identity()
  poseJoint(m, 1, 0, wheelRadius, rear, b.spin)
  poseJoint(m, 3, 0, 0, steerZ, 0, -b.turn)
  const o = hub.set(0, wheelRadius, front - steerZ).applyMatrix4(m[3])
  poseJoint(m, 2, o.x, o.y, o.z, b.spin, -b.turn)
  poseJoint(m, 4, 0, axle.y, axle.z, b.angle)
  for (let k = 0; k < 2; k++) {
    const s = 2 * k - 1
    const pedal = hub.set(0.134 * s, s * crank, 0).applyMatrix4(m[4])
    poseJoint(m, 5 + k, pedal.x, pedal.y, pedal.z)
  }
}
export function riderPose(m, bike, p, clock) {
  const b = p.bike,
    rest = b.rest ?? 0
  const motion = smooth(0, 3, b.cadence)
  const cadence = Math.sin(b.angle) * motion
  const hips = 0.992 + b.seat * 0.713 + 0.009 * motion * Math.sin(b.angle * 2) - 0.095 * rest
  const offset = -0.222 + 0.035 * b.seat + 0.149 * rest
  const slide = 0.017 * motion * Math.cos(b.angle) + 0.017 * rest
  poseJoint(m, 1, slide, hips, offset, 0, -0.061 * cadence, 0.039 * cadence)
  const lean =
    0.705 + 0.705 * b.seat + 0.124 * b.turn * b.turn - 0.236 * rest + 0.008 * Math.sin(clock * 3.31)
  const turn = -0.714 * b.turn + 0.026 * cadence
  poseJoint(m, 0, slide - 0.258 * Math.sin(turn), hips, offset, lean, turn, 0.02 * cadence)
  const head = hub.set(0, 0.557, 0.026).applyMatrix4(m[0])
  poseJoint(
    m,
    2,
    head.x,
    head.y,
    head.z,
    0.122 - 0.244 * p.pitch,
    -b.turn - 0.267 * Math.sin(p.yaw - p.heading),
    0.047 * cadence,
  )
  for (let k = 0; k < 2; k++) {
    const s = 2 * k - 1
    const i = 3 + 3 * k
    const heel = 0.076 + s * 0.141 * Math.cos(b.angle)
    const onGround = s > 0 ? rest : 0
    const pedal = hand.setFromMatrixPosition(bike[5 + k])
    pedal.y += 0.097 * Math.cos(heel) + 0.086 * Math.sin(heel)
    pedal.z += 0.097 * Math.sin(heel) - 0.086 * Math.cos(heel)
    pedal.x = mix(pedal.x, 0.226, onGround)
    pedal.y = mix(pedal.y, 0.087, onGround)
    pedal.z = mix(pedal.z, -0.093, onGround)
    const hip = hub.set(0.096 * s, 0, 0).applyMatrix4(m[1])
    const end = solve(m, i, 0.437, 0.43, hip, pedal, bend.set(0.053 * s, 0, 1))
    poseJoint(m, i + 2, end.x, end.y, end.z, heel * (1 - onGround), 0.02 * s)
    const grip = hand.set(s * gripX, gripY + 0.033, gripZ - steerZ - 0.049).applyMatrix4(bike[3])
    const shoulder = hub.set(s * 0.193, 0.431, 0.008).applyMatrix4(m[0])
    const j = 9 + 3 * k
    solve(m, j, 0.303, 0.259, shoulder, grip, bend.set(0.54 * s, -1, -0.482))
    poseJoint(m, j + 2, end.x, end.y, end.z, -0.958, -b.turn)
  }
}
