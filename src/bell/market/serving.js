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
  const drinking = sample.trade?.drink
  const drop = drinking ? (sample.sips ? smooth(1.92, 2.289, bite) : 0) : smooth(1.192, 1.796, bite)
  const raised = smooth(-0.03, 0.539, age) * (1 - drop)
  const reach = smooth(0.019, 0.509, bite),
    lunge = drinking
      ? smooth(0.157, 0.842, bite) * (1 - smooth(1.412, 2.092, bite))
      : reach * (1 - smooth(1.131, 1.691, bite))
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
  const carry = outside ? 1.201 : 1.421 - look * 0.156
  const up = raised * mix(carry - 0.891, drinking ? 0.333 : 0.441, lunge)
  shoulder.set(0.191, 0.434, 0.006).applyMatrix4(m[0])
  target.set(
    0.245 - (drinking ? 0.137 : 0.089) * raised + (drinking ? 0.037 : -0.048) * lunge + 0.013 * swing,
    0.891 + up + breath + 0.016 * swing,
    0.172 +
      (0.259 - (drinking ? 0.081 : outside ? 0 : 0.051 * look)) * raised -
      (drinking ? 0.053 : 0.14) * lunge +
      0.007 * swing,
  )
  const wrist = solve(m, 12, 0.303, 0.259, shoulder, target, pole.set(0.33, -1, -0.18))
  // Left palm faces up. Keep the dish horizontal through the stride.
  poseJoint(m, 14, wrist.x, wrist.y, wrist.z, 0, 1.398, -pi * 0.5)
  center.set(-0.034, -0.077, 0).applyMatrix4(m[14])
  const dish = position(center, 0)
  const offset = 0.0127
  morsel.copy(center)
  morsel.y += offset
  if (drinking) return drink(m, sample, position, dish, bite, age, swing, raised)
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

const chin = new Vector3(),
  turn = new Quaternion(),
  back = new Vector3(1, 0, 0)
const upright = new Vector3(0, 1, 0),
  tangent = new Vector3(),
  drape = new Quaternion(),
  spin = new Quaternion()
const rim = new Vector3(),
  handle = new Vector3(),
  lip = new Vector3()

// The cup stays in the right hand. Move it to the lips, tip it about
// their contact point, then replace it on the moving saucer. The upper
// surface of the liquid is level in the room even as the vessel tips.
function drink(m, t, position, dish, bite, age, swing, raised) {
  const lift = smooth(0.095, 0.881, bite) * (1 - smooth(1.49, 2.101, bite))
  const pour = smooth(0.962, 1.357, bite)
  const near = smooth(0.67, 0.967, bite) * (1 - smooth(1.412, 1.673, bite))
  const tilt = mix(t.sips ? 0.64 : 0.295, t.sips ? 1.139 : 0.64, pour)
  const pitch = -near * tilt
  const height = 0.09 - 0.0406 * Math.tan(tilt)
  // A pause, then a small backward tip of the head. Follow its actual
  // position, including while the traveller is in mid-stride.
  chin.setFromMatrixPosition(m[2])
  active.setFromRotationMatrix(m[2])
  turn.setFromAxisAngle(back, -tilt * 0.409 + 0.037)
  m[2]
    .makeRotationFromQuaternion(
      active.slerp(turn, smooth(0.17, 0.833, bite) * (1 - smooth(1.53, 1.966, bite))),
    )
    .setPosition(chin)
  lip.set(0, 0.061, 0.109).applyMatrix4(m[2])
  rim.set(0, 0.0909, -0.0431).applyAxisAngle(back, pitch)
  lip.sub(rim)
  morsel.lerp(lip, lift)
  const arc = Math.sin(pi * lift)
  morsel.z += 0.046 * arc
  morsel.y += 0.048 * arc
  morsel.x -= 0.051 * arc

  // The fingers follow the handle, curling inward. The cup and wrist
  // rotate together about the horizontal axis through the lip.
  shoulder.set(-0.191, 0.434, 0.006).applyMatrix4(m[0])
  // Swivel the thumb rest out along the natural line of the forearm.
  // A square grip with the handle pointing straight sideways would
  // force the wrist far past its range as the cup reaches the face.
  const azimuth = 0.914 + 0.252 * lift + 0.301 * (1 - raised)
  drape.setFromAxisAngle(back, pitch).multiply(spin.setFromAxisAngle(upright, azimuth))
  handle.set(-0.112, 0.051, -0.101).applyQuaternion(drape)
  target.copy(morsel).add(handle)
  tangent.set(0, 0, 1).applyQuaternion(drape)
  const wrist = solve(
    m,
    9,
    0.303,
    0.259,
    shoulder,
    target,
    pole.set(-0.771, -0.774, -0.11).addScaledVector(tangent, -0.858),
  )
  m[11]
    .makeRotationFromQuaternion(drape.multiply(spin.setFromAxisAngle(back, -pi * 0.5)))
    .setPosition(wrist)
  m.grasp = 2
  const cup = position(morsel, 0)
  cup.pitch = pitch
  cup.azimuth = azimuth
  const slope = Math.tan(pitch)
  const sway = (1 - near) * (0.022 * swing + 0.006 * Math.sin(age * 4.427) + 0.045 * arc)
  const heat = t.trade.hot ? (1 - smooth(28, 72, age)) * (1 - 0.958 * near) : 0
  const surface = position(center.copy(morsel).add(rim.set(0, height, 0).applyAxisAngle(back, pitch)), 0)
  return { dish, cup, kind: t.kind, height, slope: slope + sway, surface, heat, tint: t.tint }
}
