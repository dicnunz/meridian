import { Vector3 } from 'three'
import { poseJoint } from '../hiking.js'
import { solve } from '../joints.js'
import { smooth } from '../land.js'
import { onRun } from './dispatch.js'

const tip = new Vector3(),
  target = new Vector3(),
  pole = new Vector3()
export function carrying(p, t) {
  return !p.chimes && (onRun(p) || (p.delivery && t - p.delivery.at < 0.74 && t >= p.delivery.at))
}
export function messenger(m, p, t, away) {
  const h = p.hiker
  const job = p.courier || p.delivery
  const age = t - job.start,
    handed = t - job.at
  const delta = smooth(0, 0.484, handed) * Math.min(1, job.leg)
  const present = smooth(0, 0.529, age) * (job.finished ? 1 - smooth(0.31, 0.724, handed) : 1)
  const min = 3 - job.leg
  const move = smooth(0.34, 1.917, h.speed)
  const sway = Math.sin(h.gait * Math.PI * 2) * move
  const dip = sway * 0.021 + 0.008 * Math.sin(t * 2.762)
  const lift = Math.sin(delta * Math.PI)
  const shoulder = tip.set(0.191, 0.434, 0.006).applyMatrix4(m[0])
  target.set(
    0.254 - 0.063 * present + 0.011 * sway,
    0.937 + present * (away ? 0.13 : 0.236) + dip + 0.038 * lift,
    0.094 + 0.261 * present + 0.092 * lift,
  )
  const wrist = solve(m, 12, 0.303, 0.259, shoulder, target, pole.set(0.31, -1, -0.216))
  poseJoint(m, 14, wrist.x, wrist.y, wrist.z, 0, 1.337, -Math.PI * 0.5)
  tip.set(-0.037, -0.073, 0).applyMatrix4(m[14])
  const angle = Math.PI - h.heading,
    c = Math.cos(angle),
    s = Math.sin(angle)
  const poses = {}
  for (let i = 0; i <= min && i < 3; i++) {
    const out = i === min
    if (out && delta >= 1) break
    const a = out ? delta : 0
    const x = tip.x + [0, 0.012, -0.018][i] - 0.056 * a
    const y = tip.y + [0, 0.072, 0.131][i] + 0.046 * lift * a - 0.081 * a
    const z = tip.z + [0, -0.011, 0.009][i] + 0.367 * a
    poses['parcel' + i] = {
      x: p.x + c * x + s * z,
      y: p.y - 1.72 + y,
      z: p.z + c * z - s * x,
      angle: angle + [-0.043, 0.073, -0.071][i] - 0.24 * a,
      scale: 1 - 0.986 * smooth(0.416, 0.996, a),
    }
  }
  return poses
}
