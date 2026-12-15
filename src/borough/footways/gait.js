import { Euler, Vector3 } from 'three'
import { mod, clamp, hash, smooth } from '../../land.js'
const rot = new Euler(),
  bodyPoint = new Vector3(),
  tau = Math.PI * 2
// The supporting foot moves backwards at exactly the walking speed. During
// swing the knee is solved as a two-link mechanism above a raised ankle.
export function stride(m, id, seconds, speed = 1.25, glance = 0, slope = null, ratioXZ = 1) {
  const gait = Math.min(1, speed / 1.22)
  const beat = seconds * (0.904 + hash(id, 83, 7) * 0.054)
  const phase = mod(beat, 1)
  const lean = Math.sin(phase * tau) * gait
  const twist = Math.cos(phase * tau) * gait
  const breath = Math.sin(seconds * 2.54 + id)
  const hip = 0.904 - 0.027 * Math.cos(phase * tau * 2) * gait + 0.004 * breath
  const sway = -0.021 * lean
  const set = (i, x, y, z, rx = 0, ry = 0, rz = 0) => {
    m[i].makeRotationFromEuler(rot.set(rx, ry, rz, 'YXZ')).setPosition(x, y, z)
  }
  set(1, sway, hip, 0, 0, 0.081 * twist, 0.035 * lean)
  set(0, sway, hip, 0.005, 0.043 + 0.014 * gait + 0.006 * breath, -0.115 * twist, -0.012 * lean)
  const point = bodyPoint.set(0, 0.56, 0.026).applyMatrix4(m[0])
  set(
    2,
    point.x,
    point.y,
    point.z,
    0.028 * breath + 0.028 * twist,
    0.09 * Math.sin(seconds * 0.724 + id) + glance,
    0.029 * lean,
  )
  for (let k = 0; k < 2; k++) {
    const s = 2 * k - 1
    const limb = 3 + k * 3
    const u = mod(phase + k * 0.5, 1)
    const ratio = 0.559
    const step = (speed * ratio) / (0.904 + hash(id, 83, 7) * 0.054)
    const lifting = u >= ratio
    const v = lifting ? (u - ratio) / (1 - ratio) : u / ratio
    const z = (lifting ? -0.5 * Math.cos(Math.PI * v) : 0.5 - v) * step
    const high = lifting ? Math.sin(v * Math.PI) * gait : 0
    const x = s * 0.094 + sway
    const ramp = slope ? (x * slope.u + z * slope.v) * ratioXZ : 0
    const foot = 0.089 + ramp + high * (0.114 + 0.031 * Math.sin(v * tau))
    const heel = lifting
      ? 0.42 * Math.sin(v * tau) * gait + 0.081 * gait
      : gait * (0.31 * smooth(0.77, 1, v) - 0.22 * (1 - smooth(0, 0.27, v)))
    const dy = hip - foot
    const radial = clamp(Math.hypot(z, dy), 0.46, 0.864)
    const alpha =
      Math.atan2(z, dy) +
      Math.acos(clamp((0.437 * 0.437 + radial * radial - 0.43 * 0.43) / (0.874 * radial), -1, 1))
    const ky = hip - 0.437 * Math.cos(alpha),
      kz = 0.437 * Math.sin(alpha)
    const flex = Math.atan2(z - kz, ky - foot)
    set(limb, x, hip, 0, -alpha, 0, -s * 0.014)
    set(limb + 1, x - 0.007 * s, ky, kz, -flex, 0, s * 0.013)
    set(limb + 2, x - 0.001 * s, foot, z, heel - (slope?.v || 0), s * 0.076, slope?.u || 0)
    const arm = 9 + k * 3
    const shoulder = bodyPoint.set(s * 0.19, 0.431, 0.008).applyMatrix4(m[0])
    const swing = hash(id, 623, 61)
    const armAngle = -s * (0.311 + 0.116 * swing) * twist - (0.021 + 0.027 * swing) + 0.014 * breath
    set(arm, shoulder.x, shoulder.y, shoulder.z, armAngle, 0, s * 0.146)
    const elbow = bodyPoint.set(0, -0.303, 0).applyMatrix4(m[arm])
    const wristAngle = armAngle - (0.167 + 0.118 * swing) - (0.097 * lean + 0.034 * twist) * s
    set(arm + 1, elbow.x, elbow.y, elbow.z, wristAngle, -0.112 * s, -s * 0.033)
    const palm = bodyPoint.set(0, -0.259, 0).applyMatrix4(m[arm + 1])
    set(
      arm + 2,
      palm.x,
      palm.y,
      palm.z,
      wristAngle + 0.087 + 0.036 * lean * s,
      -(0.224 + 0.11 * swing + 0.073 * twist) * s,
      -s * (0.107 + 0.027 * lean),
    )
  }
}
