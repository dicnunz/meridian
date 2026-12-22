import * as T from 'three'
import { ground, smooth, mod, mix, clamp } from './land.js'
import { limbs, withers, atlas, earRoot } from './range.js'
const tau = Math.PI * 2
const euler = new T.Euler(),
  offset = new T.Vector3()
const v = new T.Vector3(),
  w = new T.Vector3(),
  a0 = new T.Vector3(),
  b0 = new T.Vector3()
const q = new T.Quaternion(),
  temp = new T.Matrix4()
const chain = [0, 1, 2, 3].map(limbs)
const targets = chain.map(() => new T.Vector3())
const origin = [0, 0, 0]
export function pivot(m, ctr, pitch, yaw, roll, dy = 0) {
  m.makeRotationFromEuler(euler.set(pitch, yaw, roll, 'YXZ'))
  offset.fromArray(ctr).applyMatrix4(m).multiplyScalar(-1)
  m.setPosition(offset.x + ctr[0], offset.y + ctr[1] + dy, offset.z + ctr[2])
}
// Fit endpoints exactly by rescaling only the long axis of the bone, then
// aligning it to the new direction. The hoof width and sole stay stable.
export function segment(m, a, b, from, to) {
  v.fromArray(b).sub(offset.fromArray(a))
  w.subVectors(to, from)
  const size = w.length() / v.length() - 1
  v.normalize()
  w.normalize()
  q.setFromUnitVectors(v, w)
  const x = size * v.x,
    y = size * v.y,
    z = size * v.z
  temp.set(
    1 + x * v.x,
    x * v.y,
    x * v.z,
    0,
    y * v.x,
    1 + y * v.y,
    y * v.z,
    0,
    z * v.x,
    z * v.y,
    1 + z * v.z,
    0,
    0,
    0,
    0,
    1,
  )
  m.makeRotationFromQuaternion(q).multiply(temp)
  offset.fromArray(a).applyMatrix4(m).multiplyScalar(-1).add(from)
  m.setPosition(offset)
}
export function poseBovine(m, p, a, seconds, surface = ground) {
  const { x, z, y, size, yaw, seed, speed, phase } = a
  const s = Math.sin(yaw),
    c = Math.cos(yaw)
  const sample = (u, v) => (surface(x + size * (c * u + s * v), z + size * (c * v - s * u)) - y) / size
  const t = seconds + 31.7 * seed
  const sway = Math.sin((phase * tau) / 1.27)
  const walk = smooth(0.024, 0.349, speed)
  const front = sample(0, 0.62),
    rear = sample(0, -0.72)
  const roll = Math.atan((sample(0.32, 0) - sample(-0.32, 0)) / 0.64)
  const pitch = Math.atan((front - rear) / 1.34)
  const bodyPitch = -pitch * 0.784 + walk * 0.019 * sway
  const bodyRoll = roll * 0.37 + walk * 0.026 * Math.cos(phase * 4.946)
  const h = (front + rear) * 0.5 + walk * 0.016 * (1 - sway * sway) + 0.0045 * Math.sin(2.88 * t)
  pivot(m[0], origin, bodyPitch, 0, bodyRoll, h)
  let dx = p.x - x,
    dz = p.z - z
  let dir = Math.atan2(dx * c - dz * s, dz * c + dx * s)
  const d = Math.hypot(dx, dz, p.y - y - 1.37)
  // Looking up is a continuous response to the observer's distance.
  const alert = (1 - smooth(2.32, 6.5, d)) * (1 - smooth(1.52, 2.9, Math.abs(dir)))
  const interest =
    clamp((0.42 + 0.5 * Math.cos(t * 0.391)) * (1 - smooth(2, 12, d))) *
    (1 - smooth(2.3, 3.12, Math.abs(dir)))
  const grazing =
    (1 - a.travelling) *
    (1 - alert) *
    smooth(-0.723, -0.316, Math.sin(t * 0.324) + 0.17 * Math.cos(0.46 * t))
  const chewing = 0.016 * Math.cos(t * 9.81)
  const turn = 0.19 * Math.sin(t * 0.709) + clamp(dir, -1.14, 1.14) * Math.max(interest, alert) * 0.708
  let angle = mix(
    -0.136 * alert + 0.058 * Math.sin(1.01 * t) + walk * 0.04 * sway,
    1.331 + 0.038 * Math.sin(2.18 * t),
    grazing,
  )
  let nod = mix(0.087 + 0.046 * Math.sin(t * 1.921), -0.845 + chewing, grazing)
  let tilt = 0.058 * Math.sin(0.76 * t)
  // As the poll comes down, the neck reaches forward. This extra
  // reach keeps the chin clear of the brisket over sloping ground.
  pivot(m[1], withers, angle, turn * 0.668, tilt * 0.55)
  m[1].elements[14] += 0.194 * grazing
  m[1].premultiply(m[0])
  pivot(m[2], atlas, nod, turn * 0.422, tilt)
  m[2].premultiply(m[1])
  // Bring the muzzle to the actual grass line under its tip, even across a
  // ridge. Use the analytic derivative of height around the shoulder joint.
  if (grazing > 0.39) {
    for (let j = 0; j < 2; j++) {
      let nose = v.set(0, 1.047, 1.58).applyMatrix4(m[2])
      const target = sample(nose.x, nose.z) + 0.058 + 0.039 * (0.5 + 0.5 * Math.cos(t * 1.89))
      const lever = nose.z - w.fromArray(withers).applyMatrix4(m[0]).z
      let diff = clamp((nose.y - target) / Math.max(0.461, lever), -0.19, 0.19)
      angle += diff * smooth(0.51, 0.978, grazing)
      pivot(m[1], withers, angle, turn * 0.668, tilt * 0.55)
      m[1].elements[14] += 0.194 * grazing
      m[1].premultiply(m[0])
      pivot(m[2], atlas, nod, turn * 0.422, tilt)
      m[2].premultiply(m[1])
    }
  }
  for (let side of [-1, 1]) {
    const index = side < 0 ? 3 : 4
    const flick = Math.pow(Math.max(0, Math.sin(0.73 * t + side * 1.22)), 18) * Math.sin(t * 16.51 + side)
    pivot(
      m[index],
      earRoot(side),
      0,
      side * (0.072 + 0.233 * flick),
      side * (0.097 + flick * 0.418 - 0.15 * alert),
    )
    m[index].premultiply(m[2])
  }
  const swat = Math.pow(Math.max(0, Math.cos(0.718 * t)), 3)
  const tail = (0.116 + 0.89 * swat) * Math.sin(5.08 * t)
  pivot(m[5], [0, 1.399, -0.946], 0.033 + 0.291 * swat + bodyPitch * 0.59, 0, tail * 0.793)
  m[5].premultiply(m[0])
  pivot(m[6], [0, 0.731, -1.12], 0.03 + 0.164 * swat, 0, (0.11 + 0.76 * swat) * Math.sin(t * 5.08 - 1.76))
  m[6].premultiply(m[5])
  // A four-beat lateral sequence with overlapping stance. Each supporting
  // foot travels backward at exactly ground speed, then lifts into swing.
  for (let k = 0; k < 4; k++) {
    const [hip, knee, hoof] = chain[k]
    const stride = 1.27
    const u = mod(phase / stride + [0.23, 0.73, 0, 0.5][k], 1)
    const arch = clamp((u - 0.651) / 0.349)
    const lift = Math.sin(Math.PI * arch) ** 2 * walk
    let toe = walk * stride * (0.3255 - u + smooth(0, 1, arch))
    toe += grazing * (k === 0 ? 0.112 : k === 1 ? -0.126 : 0)
    let step = hoof[2] + toe
    let base = sample(hoof[0], step)
    let target = targets[k].set(hoof[0], base + hoof[1] + 0.133 * lift, step)
    // The two claws land as one hard unit. The ground can bank in
    // either direction. Sample across the actual pad, then rock
    // forward through the pastern as the animal breaks contact.
    if (m.length >= 19) {
      const pad = m[k + 15],
        x0 = hoof[0]
      const long = (sample(x0, step + 0.116) - sample(x0, step - 0.054)) / 0.17
      const lat = (sample(x0 + 0.061, step) - sample(x0 - 0.061, step)) / 0.122
      pad.makeRotationFromEuler(
        euler.set(
          -Math.atan(long) + lift * (0.394 - 0.518 * arch),
          0,
          Math.atan(lat / Math.sqrt(1 + long * long)),
          'YXZ',
        ),
      )
      offset.set(x0, 0, hoof[2]).applyMatrix4(pad)
      pad.setPosition(x0 - offset.x, base + 0.133 * lift - offset.y, step - offset.z)
      target.fromArray(hoof).applyMatrix4(pad)
    }
    const head = a0.fromArray(hip).applyMatrix4(m[0])
    const fraction = (knee[1] - hoof[1]) / (hip[1] - hoof[1])
    let pz = mix(step, head.z, fraction) + knee[2] - mix(hoof[2], hip[2], fraction)
    pz += (k < 2 ? 0.11 : -0.115) * lift
    b0.set(mix(hoof[0], head.x, fraction), mix(target.y, head.y, fraction), pz)
    segment(m[7 + 2 * k], hip, knee, head, b0)
    segment(m[8 + 2 * k], knee, hoof, b0, target)
  }
}
