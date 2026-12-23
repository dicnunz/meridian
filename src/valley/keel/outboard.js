// The tachometer and underwater motion come from the same engine,
// reduction gear and neutral detent as the sound. Use the integral of
// the exponential smoothing response so a frame hitch doesn't move
// the screw a different amount.
import { marineSensors, reduction } from '../audio/propeller.js'
import { pilotAction } from './boarding.js'
import { smooth } from '../../land.js'

const { PI, exp, min } = Math
export function outboard(u) {
  const pose = {}
  let turn = 0,
    speed = 0
  return (p, t, dt) => {
    const b = p.mode === 'boat' && p.boat ? marineSensors(p, t) : null
    pilotAction(p, t, pose)
    const power = smooth(0.47, 0.86, pose.weight)
    const rpm = b ? b.rpm * power : 0
    const target = b ? rpm * b.idler * (b.stern ? -1 : 1) : 0
    const response = 1 - exp(-dt / 0.086)
    const motion = target * dt + (speed - target) * 0.086 * response
    speed += (target - speed) * response
    turn = (turn + (motion * 2 * PI) / (60 * reduction)) % (2 * PI)
    u.x = pose.tiller
    u.y += (min(1, rpm / 6000) - u.y) * (1 - exp(-dt * 11.64))
    u.z += (power - u.z) * (1 - exp(-dt * 13.04))
    u.w = turn
  }
}
