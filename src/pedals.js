import * as T from 'three'
import { solve } from './joints.js'
const hip = new T.Vector3(),
  ankle = new T.Vector3(),
  pole = new T.Vector3()
export const pedalX = [-0.207, -0.007, 0.144]
const y = -0.988,
  z = -0.529
export const hipLength = 0.417,
  shinLength = 0.402
export const footAnchor = [0, 0.074, -0.06]
export function animateFeet(p, throttle, dt) {
  const brake = p.braking ? 1 : 0
  const press = brake ? 0 : p.cruise ? 0.34 : Math.abs(throttle)
  p.switchFoot += (brake - p.switchFoot) * (1 - Math.exp(-dt * 21))
  p.pressGas += (press - p.pressGas) * (1 - Math.exp(-dt * 17))
}
export function angleAt(i, switchFoot, gas) {
  if (!i) return 0.766
  if (i === 1) return 0.719 - 0.267 * Math.max(0, switchFoot * 4 - 3)
  return 0.719 - 0.198 * gas * Math.max(0, 1 - 4 * switchFoot)
}
export function shoePose(m, side, s = 0, gas = 0) {
  const slide = side < 0 ? 0 : s
  const x = side < 0 ? pedalX[0] : pedalX[2] + slide * (pedalX[1] - pedalX[2])
  const tip = angleAt(side < 0 ? 0 : slide > 0.5 ? 1 : 2, slide, gas)
  // Lift the heel as it crosses between the right-hand pedals.
  const lift = 0.021 * Math.sin(slide * Math.PI)
  m[5].makeRotationX(tip + 0.91 * lift).setPosition(x, y + lift, z + lift * 1.6)
  hip.set(0.119 * side, -0.699, 0.133)
  ankle.set(...footAnchor).applyMatrix4(m[5])
  pole.set(side * 0.218, 1, -0.288)
  solve(m, 3, hipLength, shinLength, hip, ankle, pole)
}
export function pedalPosition(i) {
  return [pedalX[i], y, z]
}
