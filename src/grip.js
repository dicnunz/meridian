import * as T from 'three'
import { solve } from './joints.js'
// Local cabin coordinates. Both hands grip the rim slightly above its
// widest chord. Elbow bend is solved in cabin space after steering.
export const hub = [0, -0.359, -0.492],
  tilt = -0.267,
  rimRadius = 0.191,
  wrist = [0.028, -0.031, 0.107]
const plane = new T.Matrix4().makeRotationX(tilt).setPosition(...hub)
const turn = new T.Matrix4(),
  joint = new T.Matrix4()
const target = new T.Vector3(),
  shoulder = new T.Vector3(),
  pole = new T.Vector3()
const lengths = [0.319, 0.31]
export function driverPose(m, side, steer, grip = 1, sight = null) {
  const roll = side * 0.509 - 1.21 * steer
  turn.makeRotationZ(roll)
  joint.makeScale(side, 1, 1).setPosition(side * rimRadius, 0, 0)
  m[0].copy(plane).multiply(turn).multiply(joint)
  // The knuckles clear the projecting rim before the wrist settles.
  // Feed the same reach into the two-bone solver throughout.
  if (grip < 1) {
    const a = 1 - grip,
      arch = 4 * grip * a
    const pos = m[0].elements
    pos[12] += side * (0.019 * a + 0.052 * arch)
    pos[13] -= 0.374 * a
    pos[14] += 0.318 * a + 0.064 * arch
    joint.makeRotationX(-0.816 * a)
    m[0].multiply(joint)
  }
  target.set(...wrist).applyMatrix4(m[0])
  shoulder.set(0.223 * side, -0.204, 0.049)
  // Torso follows the load, hands remain on the rim. Move both
  // shoulders together before solving the elbow and wrist anew.
  if (sight) {
    shoulder.x += sight.x * 0.609
    shoulder.y += sight.y * 0.614
    shoulder.z += sight.z * 0.582
  }
  const d = shoulder.distanceTo(target)
  const limit = lengths[0] + lengths[1] - 0.015
  if (d > limit) shoulder.lerp(target, 1 - limit / d)
  pole.set(0.453 * side, -1, 0.433)
  solve(m, 1, ...lengths, shoulder, target, pole)
  return m
}
export function cabinRig() {
  return Array.from({ length: 6 }, () => new T.Matrix4())
}
