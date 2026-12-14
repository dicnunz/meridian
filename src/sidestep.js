import { Matrix4 } from 'three'
import { smooth, mod } from './land.js'
import { legIK, poseJoint } from './hiking.js'
import { rim, shuffle } from './winch.js'

const { sin, cos, hypot, abs, PI } = Math,
  plane = new Matrix4()
// Move a foot by one stride along the circular walkway while it is
// airborne. For the second half of its cycle it stays on the same plank.
// The direction the player is looking may be unrelated to this tangent.
export function stepAround(m, q, heading) {
  const gain = q.walking
  if (gain < 0.0001) return
  const hip = m[1].elements[13],
    sway = m[1].elements[12]
  for (let k = 0; k < 2; k++) {
    const sign = k * 2 - 1,
      index = 3 + 3 * k
    const phase = mod(q.cycle + 0.5 * k, 1)
    const swing = Math.max(0, 2 * phase - 1)
    const angle = q.walk + shuffle * (0.25 - phase + smooth(0, 1, swing))
    const across = abs(cos(angle - heading))
    const side = rim * (sin(angle) - sin(q.walk))
    const fore = rim * (cos(q.walk) - cos(angle))
    const start = sign * 0.11 + sway * 0.361
    const x = gain * (0.107 * sign * across - sway * 0.361 - side * cos(heading) - fore * sin(heading))
    const z = sign * 0.058 + gain * (side * sin(heading) - fore * cos(heading))
    const up = gain * sin(PI * swing) ** 2
    const height = 0.088 + 0.081 * up
    // Solve the knee in a plane tipped towards the planted foot. At a
    // change of direction the leg still has the same two segment lengths.
    const lean = Math.atan2(x, hip - height)
    const gap = hypot(x, hip - height)
    legIK(m, k, 0, 0, 0, -gap, z, 0)
    plane.makeRotationZ(lean).setPosition(start, hip, 0)
    m[index].premultiply(plane)
    m[index + 1].premultiply(plane)
    const foot = m[index + 2].premultiply(plane).elements
    poseJoint(m, index + 2, foot[12], foot[13], foot[14], 0.094 * up, sign * 0.063)
  }
}
