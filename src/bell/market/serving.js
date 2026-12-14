// The plate and sample are separate rigid pieces. The attachment changes
// from the plate to the fingertips only when the two have met.
import { solve } from '../../joints.js'
import { poseJoint } from '../../hiking.js'
import { smooth, mix } from '../../land.js'
import { Vector3, Quaternion } from 'three'
const shoulder = new Vector3(),
  target = new Vector3(),
  pole = new Vector3()
const center = new Vector3(),
  morsel = new Vector3(),
  rest = new Vector3()
const original = new Quaternion(),
  active = new Quaternion()
const pi = Math.PI

export function serve(m, p, t, outside) {
  const h = p.hiker,
    sample = p.tasting
  const age = t - sample.since,
    bite = sample.biteAt == null ? -1 : t - sample.biteAt
  const raised = smooth(-0.03, 0.539, age) * (1 - smooth(1.192, 1.796, bite))
  const reach = smooth(0.019, 0.509, bite),
    lunge = reach * (1 - smooth(1.131, 1.691, bite))
  const lift = smooth(0.56, 1.067, bite)
  const swing = Math.sin(h.gait * 2 * pi) * smooth(0.04, 1.37, h.speed)
  const breath = 0.007 * Math.cos(t * 2.411)
  const angle = pi - h.heading,
    co = Math.cos(angle),
    si = Math.sin(angle)
  function position(c, y, swivel = 0) {
    return {
      x: p.x + co * c.x + si * c.z,
      y: p.y - 1.72 + c.y + y,
      z: p.z + co * c.z - si * c.x,
      angle: angle + swivel,
    }
  }
  const look = smooth(0.19, 0.86, -p.pitch)
  const carry = outside ? 1.201 : 1.421 - look * 0.096
  const up = raised * mix(carry - 0.891, 0.441, lunge)
  shoulder.set(0.191, 0.434, 0.006).applyMatrix4(m[0])
  target.set(
    0.245 - 0.089 * raised - 0.048 * lunge + 0.013 * swing,
    0.891 + up + breath + 0.016 * swing,
    0.172 + 0.259 * raised - 0.14 * lunge + 0.007 * swing,
  )
  const wrist = solve(m, 12, 0.303, 0.259, shoulder, target, pole.set(0.33, -1, -0.18))
  // Left palm faces up. Keep the dish horizontal through the stride.
  poseJoint(m, 14, wrist.x, wrist.y, wrist.z, 0, 1.398, -pi * 0.5)
  center.set(-0.034, -0.077, 0).applyMatrix4(m[14])
  const dish = position(center, 0)
  const offset = 0.0127
  morsel.copy(center)
  morsel.y += offset
  m.grasp = smooth(0.342, 0.606, bite) * (1 - smooth(1.173, 1.578, bite))
  if (lunge > 0) {
    // Keep the leading edge of the thumb opposite the three fingertips.
    shoulder.set(-0.191, 0.434, 0.006).applyMatrix4(m[0])
    rest.setFromMatrixPosition(m[11])
    original.setFromRotationMatrix(m[11])
    const yaw = 2.187 + 0.236 * lift,
      sampleX = 0.116 * -Math.cos(yaw) + 0.014 * Math.sin(yaw),
      sampleZ = 0.116 * Math.sin(yaw) + 0.014 * Math.cos(yaw)
    target.set(
      mix(center.x - sampleX, -0.096, lift),
      mix(center.y + offset + 0.078, 1.587, lift) +
        0.058 * Math.sin(lift * pi) +
        0.129 * Math.sin(lunge * pi),
      mix(center.z - sampleZ, 0.048, lift) + 0.042 * Math.sin(pi * lift),
    )
    const q = solve(m, 9, 0.303, 0.259, shoulder, rest.lerp(target, lunge), pole.set(-0.332, -1, -0.153))
    poseJoint(m, 11, q.x, q.y, q.z, 0, yaw, -pi * 0.5)
    if (lunge < 1) {
      active.setFromRotationMatrix(m[11])
      m[11].makeRotationFromQuaternion(original.slerp(active, lunge)).setPosition(q)
    }
    if (bite >= 0.509) morsel.set(0.078, -0.116, 0.014).applyMatrix4(m[11])
  }
  return { dish, kind: sample.kind, food: bite < 1.03 ? position(morsel, 0, 0.217) : null }
}
