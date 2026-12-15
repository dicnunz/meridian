// The same fifteen joints animate appearances and define the
// keeper's contact volumes. Coordinates are in metres.
import { Matrix4, Vector3 } from 'three'
import { solve } from '../../joints.js'
import { poseJoint } from '../../hiking.js'
import { clamp, smooth, mix } from '../../land.js'
const { sin, cos, min, max, abs, PI, hypot } = Math
export const playerBones = () => Array.from({ length: 15 }, () => new Matrix4())
const from = new Vector3(),
  to = new Vector3(),
  pole = new Vector3()
const tmp = new Vector3(),
  tilt = new Matrix4(),
  origin = new Vector3()
function foot(m, k, px, py, pz, ankle, splay = 0) {
  const s = 2 * k - 1,
    i = 3 + k * 3
  from.set(0.094 * s, 0, 0).applyMatrix4(m[1])
  const lock = solve(m, i, 0.437, 0.43, from, to.set(px, py, pz), pole.set(0.183 * s, 0, 1))
  poseJoint(m, i + 2, lock.x, lock.y, lock.z, ankle, splay)
}
function arm(m, k, px, py, pz, out = 0.621, roll = 0) {
  const s = k * 2 - 1,
    i = 9 + k * 3
  from.set(0.185 * s, 0.429, 0.009).applyMatrix4(m[0])
  const lock = solve(m, i, 0.303, 0.259, from, to.set(px, py, pz), pole.set(out * s, -1, -0.271))
  // Continue the line through the glove so contact with a fingertip counts.
  m[i + 2].copy(m[i + 1]).setPosition(lock)
  if (roll) m[i + 2].multiply(tilt.makeRotationY(roll))
}
function face(m, t = 0, pan = 0) {
  const n = tmp.set(0, 0.551, 0.012).applyMatrix4(m[0])
  poseJoint(m, 2, n.x, n.y, n.z, t, pan)
}
export function roadRunner(m, time, gait, speed = 3.86, offset = 0) {
  const v = clamp((speed - 1.9) / 4.87)
  const stride = gait * PI * 2,
    beat = cos(stride)
  const h = 0.867 + 0.029 * cos(2 * stride + 0.51) + 0.036 * v
  const l = 0.091 + 0.246 * v
  poseJoint(m, 1, 0.021 * beat, h, 0, 0.04, -0.217 * beat, 0.043 * sin(stride))
  poseJoint(m, 0, 0.019 * beat, h + 0.016, 0.01, l, 0.283 * beat, 0.045 * beat)
  face(m, 0.018 + v * 0.136, 0.047 * sin(time * 1.23 + offset) - 0.063 * beat)
  for (let k = 0; k < 2; k++) {
    const s = 2 * k - 1,
      f = stride + PI * k
    const phase = sin(f),
      reach = cos(f)
    const flight = max(0, phase)
    let ankle = 0.086 + (0.274 + 0.149 * v) * flight * (0.993 - 0.461 * reach)
    const swing = (0.406 + 0.143 * v) * reach - 0.139 * flight
    foot(
      m,
      k,
      s * (0.126 - 0.064 * v) - s * 0.034 * flight,
      ankle,
      swing,
      -0.164 * reach + 0.96 * flight,
      s * 0.056,
    )
    const thrust = -reach
    const i = 9 + k * 3
    from.set(0.189 * s, 0.428, 0.011).applyMatrix4(m[0])
    const drive = -0.71 * thrust - 0.12 + 0.111 * v
    poseJoint(m, i, from.x, from.y, from.z, drive, -s * 0.077, s * (0.172 + 0.083 * phase))
    to.set(0, -0.303, 0).applyMatrix4(m[i])
    poseJoint(m, i + 1, to.x, to.y, to.z, drive - 1.36 - 0.207 * v, -s * 0.169, s * 0.062)
    tmp.set(0, -0.259, 0).applyMatrix4(m[i + 1])
    poseJoint(m, i + 2, tmp.x, tmp.y, tmp.z, drive - 1.429 - 0.162 * v, -s * 0.184, s * 0.081)
  }
}
// Kick at t=0. The planted left leg takes the weight while the right
// boot follows a backswing, contact and follow-through, then lands.
export function striker(m, t, aim, clock) {
  const run = smooth(-1.074, -0.14, t)
  const kick = smooth(-0.347, -0.223, t) * (1 - smooth(0.273, 0.867, t))
  const wave = smooth(-0.984, -0.689, t) * (1 - smooth(-0.348, -0.212, t))
  const settle = smooth(0.584, 1.332, t)
  const action = sin((t + 0.513) * PI * 3.171)
  const lean =
    0.158 +
    0.172 * run -
    0.351 * smooth(-0.084, 0.123, t) +
    0.139 * smooth(0.332, 0.767, t) -
    0.091 * settle
  const h = 0.86 + 0.012 * sin(clock * 4.026) - 0.075 * kick + 0.039 * wave * cos(t * 21.46)
  const twirl = 0.532 * (smooth(-0.151, 0.179, t) - 0.516) * kick
  poseJoint(m, 1, 0, h, 0, 0, twirl + 0.112 * action * wave, -0.097 * kick)
  poseJoint(m, 0, 0.025 * kick, h, 0.024, lean, -0.574 * twirl, 0.145 * kick)
  face(m, 0.161 + 0.236 * kick - 0.383 * smooth(0.031, 0.283, t) * kick, -aim * 0.154)
  const forward = smooth(-0.173, 0.141, t)
  const through = smooth(0, 0.183, t)
  const leg = smooth(-0.319, -0.181, t) * (1 - smooth(0.208, 0.724, t))
  const fx = mix(-0.459, 0.697, forward)
  const z = mix(-0.083 + action * wave * 0.409, fx, leg)
  const arc = 1 - smooth(-0.145, -0.029, t)
  const y = 0.094 + max(0, -action) * 0.318 * wave + leg * (0.366 * arc + 0.536 * through)
  foot(
    m,
    0,
    -0.149 - 0.058 * kick,
    y,
    z,
    0.024 + arc * 0.914 * leg - 0.41 * through * leg + wave * 0.721 * max(0, -action),
    -0.102 - aim * 0.133,
  )
  foot(
    m,
    1,
    0.161 + 0.072 * kick,
    0.093 + 0.335 * wave * max(0, action),
    0.113 - 0.379 * wave * action - 0.168 * through * kick,
    0.006 + wave * 0.856 * max(0, action),
    0.2,
  )
  arm(
    m,
    0,
    -0.333 - 0.177 * kick,
    h + 0.011 + 0.137 * kick,
    0.204 + 0.267 * wave * action + 0.418 * kick * (through - 0.363),
  )
  arm(
    m,
    1,
    0.316 + 0.483 * kick,
    h + 0.034 + 0.377 * kick,
    0.091 - 0.269 * wave * action + 0.364 * kick * (0.43 - through),
  )
  return {
    u: -0.221 + 0.56 * (1 - run) - 0.484 * settle,
    v: -3.279 + run * 2.425 + 0.437 * smooth(-0.24, 0.079, t) + 0.724 * smooth(0.149, 0.803, t),
  }
}
function limits(m) {
  let lowest = 10
  for (let i = 0; i < 15; i++) {
    const e = m[i].elements
    let pad = i < 2 ? 0.151 : i === 2 ? 0.069 : i < 9 ? 0.076 : 0.064
    if (i === 5 || i === 8) pad = 0.082 + 0.145 * max(0, -e[9])
    if (i === 11 || i === 14) pad = 0.04 + 0.151 * max(0.0, e[5])
    lowest = min(lowest, e[13] - pad)
  }
  return lowest
}
// The initial impulse is followed by a ballistic flight. Decelerate
// on the grass, absorb the landing and fold the legs to recover.
export function keeper(m, t, dive, clock = 0) {
  const { x, y, start } = dive
  const reach = clamp(abs(x))
  const power = smooth(0.103, 0.878, reach)
  const side = x < 0 ? -1 : 1
  const h = clamp(y * 0.5 + 0.5)
  const v = t - start
  const bend = smooth(-0.172, 0, v) * (1 - smooth(0, 0.157, v))
  const leap = smooth(0, 0.344, v)
  const up = smooth(0.947, 1.561, v)
  const tuck = power * smooth(0.192 + 0.428 * h, 0.472 + 0.453 * h, v) * (1 - smooth(0.972, 1.445, v))
  const brace = power * smooth(0.761, 1.092, v) * (1 - smooth(1.176, 1.615, v))
  const travel = smooth(1.395, 2.594, v)
  const running = reach * smooth(1.38, 1.677, v) * (1 - smooth(2.314, 2.636, v))
  const step = (v - 1.38) * PI * 3.579
  const extend = leap * (1 - up)
  const jump = max(0, v)
  const arc = jump * (0.579 + 2.986 * h - 4.905 * jump)
  const air = min(0.867, max(-0.634, arc))
  const down = smooth(0.183 + 0.527 * h, 0.348 + 0.534 * h, v)
  const flight = power * (1 - up)
  const psi = -side * flight * min(1.54, (0.764 + (0.876 - h * 0.79)) * leap + down * 0.717)
  const wait = 0.038 * sin(clock * 3.17) * (1 - leap + travel)
  poseJoint(m, 1, 0, 0, 0, 0, side * extend * 0.084, -side * 0.115 * power * extend)
  poseJoint(
    m,
    0,
    0,
    0,
    0.011,
    0.321 - 0.196 * extend + 0.268 * brace,
    0.234 * side * extend - 0.358 * side * tuck,
    -0.067 * side * extend + side * 0.167 * running,
  )
  face(m, 0.091 - 0.198 * extend, -0.106 * x * extend)
  for (let k = 0; k < 2; k++) {
    const e = 2 * k - 1,
      strong = e === side
    const height = 0.802 - 0.118 * bend
    const whip = (strong ? 0.152 : 0.334) * extend * power
    const pace = e * side
    const lift = max(0, pace * sin(step))
    const move = e * 0.239 * cos(step)
    foot(
      m,
      k,
      0.298 * e + 0.087 * extend * side - tuck * (strong ? 0.298 : 0.106) * side + move * running,
      -height + 0.084 * extend + 0.222 * tuck + 0.179 * brace + running * (0.087 + 0.154 * lift),
      0.071 * e - 0.081 + whip - 0.384 * tuck + 0.171 * running * pace * sin(step),
      -0.054 - extend * 0.46 + 0.314 * running * lift,
      0.228 * e,
    )
    let handX = mix(0.444 * e, 0.203 * e + 0.038 * x, extend)
    let handY = mix(0.13 + 0.041 * sin(clock * 4.479 + e), 0.742 + 0.137 * h, extend)
    let handZ = mix(0.396, 0.262 + 0.119 * (1 - h), extend)
    if (power < 0.926) {
      handX += 0.199 * x * extend
      handY -= 0.917 * (1 - h) * (1 - power) * extend
    }
    handY -= (strong ? 0.601 : 0.277) * tuck
    handZ += brace * 0.097
    handX += side * tuck * (strong ? -0.011 : 0.063)
    arm(
      m,
      k,
      handX - running * side * 0.13,
      handY + running * e * 0.099 * cos(step),
      handZ,
      0.732 - 0.658 * tuck,
    )
  }
  tilt.makeRotationZ(psi)
  for (let i = 0; i < 15; i++) m[i].premultiply(tilt)
  const low = -limits(m)
  const y0 =
    0.804 -
    0.114 * bend +
    0.019 * cos(clock * 3.686) * (1 - leap + travel) -
    0.18 * brace -
    0.116 * tuck +
    running * (0.041 * cos(2 * step) - 0.046)
  const height = max(low, y0 + (air - 0.063 * down) * (1 - up) * mix(0.477, 1, power))
  const dist = min(1, jump / 0.585)
  const stretch = (dist + dist * dist * (1 - dist) * 0.674) * (2.346 + 0.571 * h)
  const slide = side * stretch * reach * (1 - 0.189 * up) * (1 - travel) + wait
  const move = 0.072 + 0.692 * leap - 0.228 * up - 0.464 * travel
  for (let i = 0; i < 15; i++) m[i].elements[13] += height
  return { u: slide, v: 11 - move, h: height }
}
export function blocks(m, g, ball, radius) {
  // Convert the flight point to the keeper's local frame. Test the
  // same capsules that connect wrists, elbows, shoulders and boots.
  const bx = ball.u - g.u,
    by = ball.h,
    bz = g.v - ball.v
  if (abs(bx) > 1.343 || abs(bz) > 1.479 || by > 2.738) return
  let nearest = 1e6,
    contact
  const stick = (i, j, r, kind = 'body', offset = 0) => {
    const a = m[i].elements,
      b = m[j].elements
    const x = a[12],
      y = a[13],
      z = a[14]
    const dx = b[12] - x - b[4] * offset,
      dy = b[13] - y - b[5] * offset,
      dz = b[14] - z - b[6] * offset
    const f = clamp(
      ((bx - x) * dx + (by - y) * dy + (bz - z) * dz) / max(0.000001, dx * dx + dy * dy + dz * dz),
    )
    const d = bx - x - f * dx,
      e = by - y - f * dy,
      w = bz - z - f * dz
    const len = hypot(d, e, w)
    if (len < r + radius && len < nearest) {
      nearest = len
      const L = max(0.0001, len)
      contact = { u: d / L, h: e / L, v: -w / L, kind }
    }
  }
  stick(1, 2, 0.204)
  stick(2, 2, 0.143, 'head', -0.172)
  for (let i = 0; i < 2; i++) {
    const leg = 3 + i * 3,
      arm = 9 + i * 3
    stick(leg, leg + 1, 0.101, 'leg')
    stick(leg + 1, leg + 2, 0.086, 'leg')
    stick(arm, arm + 1, 0.094, 'glove')
    stick(arm + 1, arm + 2, 0.087, 'glove')
    stick(arm + 2, arm + 2, 0.103, 'glove', 0.154)
  }
  return contact
}
