import { Vector3, Matrix4, Euler } from 'three'
import { solve } from '../joints.js'
import { common, tent } from './bearings.js'
import { trapeze, harness, arena, stride, air } from './trapeze.js'
import { rideTime } from './riding.js'
const { PI, cos, sin, abs, hypot, round } = Math
const euler = new Euler(),
  root = new Matrix4(),
  next = new Vector3(),
  target = new Vector3(),
  elbow = new Vector3()
const purple = 0x642284,
  blue = 0x32194f,
  gold = 0xffc64a,
  garnet = 0xa61448,
  white = 0xffe7cb
export const costume = {
  sport: true,
  jacket: purple,
  pants: blue,
  boot: gold,
  trim: gold,
  fineHands: true,
  fittings(B) {
    const mid = B.level > 0,
      fine = B.level === 2
    function band(at, y, w, d, h, c, m = 5) {
      B.joint = at
      B.shell(
        [
          [y - h / 2, w, d],
          [y + h / 2, w, d],
        ],
        c,
        m,
      )
    }
    B.rest()
    band(1, 0.011, 0.181, 0.144, 0.055, garnet)
    for (let y of [-0.018, 0.038]) band(1, y, 0.18, 0.146, 0.009, gold)
    B.ellipse(0, 0.014, 0.143, 0.039, 0.047, 0.012, gold, 5, 12, 6)
    B.joint = 0
    for (let k = 0; k < 2; k++) {
      const side = k ? 1 : -1
      const upper = 3 + 3 * k,
        arm = 9 + 3 * k
      B.joint = 0
      B.beam([0, 0.219, 0.129], [side * 0.157, 0.435, 0.099], 0.026, 0.016, gold, 5)
      B.beam([0, 0.266, -0.128], [side * 0.147, 0.464, -0.079], 0.027, 0.019, gold, 5)
      B.beam([0, 0.17, 0.119], [side * 0.176, 0.421, 0.085], 0.016, 0.018, garnet, 5)
      if (fine)
        for (let j = 0; j < 8; j++) {
          let u = (j + 0.5) / 8
          B.ellipse(
            side * 0.156 * u,
            0.219 + 0.221 * u,
            0.146 - 0.036 * u,
            0.009,
            0.01,
            0.01,
            white,
            5,
            7,
            4,
          )
        }
      band(arm, -0.164, 0.072, 0.078, 0.026, gold)
      band(arm + 1, -0.203, 0.049, 0.055, 0.082, purple, 4)
      for (let d of [-0.164, -0.245]) band(arm + 1, d, 0.049, 0.055, 0.013, gold)
      B.joint = upper
      B.shell(
        [
          [-0.239, 0.092, 0.105],
          [-0.318, 0.074, 0.083],
          [-0.413, 0.066, 0.075],
          [-0.463, 0.053, 0.065],
          [-0.482, 0.012, 0.014],
        ],
        blue,
        4,
      )
      band(upper, -0.261, 0.103, 0.105, 0.059, purple, 4)
      band(upper, -0.287, 0.104, 0.106, 0.009, gold)
      B.joint = upper + 1
      B.shell(
        [
          [0.045, 0.048, 0.043],
          [0.019, 0.066, 0.066],
          [-0.081, 0.067, 0.075, -0.011],
          [-0.147, 0.071, 0.081, -0.012],
          [-0.233, 0.057, 0.063, -0.009],
          [-0.347, 0.044, 0.051],
          [-0.423, 0.043, 0.052],
          [-0.456, 0.031, 0.038],
        ],
        purple,
        4,
      )
      band(upper + 1, -0.321, 0.051, 0.057, 0.033, gold)
      if (mid) {
        band(upper + 1, -0.346, 0.049, 0.055, 0.008, white)
        B.joint = arm
        B.ellipse(0.074 * side, -0.067, -0.005, 0.007, 0.012, 0.011, gold, 5, 8, 4)
        B.joint = upper
        B.beam([0.089 * side, -0.031, 0], [0.097 * side, -0.252, 0], 0.014, 0.013, gold, 5)
      }
    }
  },
}
// The root is at the hips. Joint-space articulation is composed before
// the tumble so left and right remain anatomical, even upside-down.
export function flyerPose(obj, q) {
  const m = obj.userData.joints
  obj.scale.setScalar(1)
  const set = (i, x, y, z, a = 0, b = 0, c = 0, order = 'YXZ') =>
    m[i].makeRotationFromEuler(euler.set(a, b, c, order)).setPosition(x, y, z)
  const tuck = q.tuck,
    pike = q.pike,
    split = q.split,
    roll = q.turn
  const lean = 0.267 * tuck - 0.037 * split + 0.024 * q.hollow
  set(1, 0, 0, 0)
  set(0, 0, 0, 0, lean)
  const face = next.set(0, 0.559, 0.018).applyMatrix4(m[0])
  const lead = sin((q.clock * PI) / stride + 0.29)
  set(
    2,
    face.x,
    face.y,
    face.z,
    lean + 0.291 * tuck - 0.167 + 0.187 * q.spread + 0.087 * q.hollow,
    -0.242 + 0.231 * lead - 0.24 * roll,
  )
  for (let j = 0; j < 2; j++) {
    const side = j ? 1 : -1
    const leg = 3 + 3 * j,
      arm = 9 + 3 * j
    // Separate the femurs very slightly for the tuck. Both legs are
    // extended with the toes pointed for the pike and the star jump.
    const raise =
      2.197 * tuck - 0.273 * pike + 0.108 * split + 0.07 + 0.121 * q.hollow + 0.63 * q.hollow * side
    const flex = 2.159 * tuck - 1.958 * pike + 0.118 + 0.069 * abs(q.hollow)
    const flare = (0.043 + 0.982 * split + 0.035 * tuck - 0.039 * roll) * side
    set(leg, 0.096 * side, 0, 0, -raise, 0, flare, 'ZXY')
    const knee = next.set(0, -0.437, 0).applyMatrix4(m[leg])
    set(leg + 1, knee.x, knee.y, knee.z, flex - raise, 0, flare, 'ZXY')
    const ankle = next.set(0, -0.43, 0).applyMatrix4(m[leg + 1])
    set(leg + 2, ankle.x, ankle.y, ankle.z, flex - raise + 0.899 + 0.16 * split, 0.098 * side, flare, 'ZXY')
    const shoulder = next.set(0.187 * side, 0.428, 0.006).applyMatrix4(m[0])
    const x = 0.216 + 0.089 * tuck + 0.471 * split - 0.191 * roll
    const y =
      harness - 0.059 - 0.891 * tuck + 0.064 * pike - 0.44 * split - 0.588 * roll + 0.077 * roll * side
    const z = 0.381 * tuck + 0.129 * pike + 0.161 * split + 0.216 * roll
    // Reach through the front of a circle instead of driving the palm
    // through the cheek on the way to the knee.
    const sweep = 0.24 * sin(PI * q.spread)
    const wrist = solve(
      m,
      arm,
      0.305,
      0.26,
      shoulder,
      target.set(x * side, y, z + sweep),
      elbow.set((0.348 + 0.642 * q.open) * side, -0.874 * q.open, -1.162 + 0.274 * q.open),
    )
    set(
      arm + 2,
      wrist.x,
      wrist.y,
      wrist.z,
      PI + q.spread * 1.791 + 1.231 * tuck,
      side * (PI / 2 - 0.783 * q.spread),
      0.081 * side * q.spread,
      'XYZ',
    )
  }
  m.grasp = 1 - 0.946 * q.open
  root.makeRotationFromEuler(euler.set(q.rotation, q.twist, 0, 'XYZ'))
  // Centre the bounds on the body, not a point a metre above the head.
  root.setPosition(0, 0.957, 0)
  for (let i = 0; i < 15; i++) m[i].premultiply(root)
}
// Lift the gaze with the gymnast. An ovation passes through the rows
// after the catch, with a slightly different delay and tempo per seat.
const tilt = new Matrix4()
function cheer(obj, pose) {
  const m = obj.userData.joints
  m[2].multiply(tilt.makeRotationX(-pose.height))
  const v = pose.cheer
  if (v <= 0) return
  const lift = pose.lift
  for (let k = 0; k < 2; k++) {
    const side = k ? 1 : -1
    const joint = 9 + 3 * k
    const shoulder = next.set(0.19 * side, 0.43, 0.006).applyMatrix4(m[0])
    target.setFromMatrixPosition(m[joint + 2])
    target.x += (side * (0.045 + 0.138 * pose.beat) - target.x) * v
    target.y += (lift + 0.018 * side - target.y) * v
    target.z += (0.452 + 0.019 * side - target.z) * v
    const hand = solve(m, joint, 0.307, 0.26, shoulder, target, elbow.set(side * 0.697, -0.866, -0.473))
    m[joint + 2]
      .makeRotationFromEuler(
        euler.set(-1.372 - 0.714 * v, side * (-0.311 + 0.366 * v), side * 0.5 * (1 - v), 'YXZ'),
      )
      .setPosition(hand)
  }
}
export function grandstand() {
  const seats = []
  for (let q = 0; q < 4; q++) {
    const radius = 7.744 + q * 1.082
    const base = 0.18 + 0.394 * q
    const n = round(radius * 0.905)
    for (let side of [0, 1])
      for (let j = -n; j <= n; j++) {
        if (!side && abs(j) <= 1) continue
        if (side && j >= 1 && j <= 2 && q > 1) continue
        if ((q * 7 + 3 * j + side + 100) % 5 === 3 || (q + 11 * j + 500) % 17 === 2) continue
        const az = PI * side + (0.934 * j) / n
        const x = radius * sin(az),
          z = radius * cos(az)
        const id = seats.length
        const centre = arena(x, base, z)
        const actor = 1783351 + 51 * id
        seats.push({
          x: common.x + centre.x,
          z: common.z + centre.z,
          a: az + 1.5 * PI,
          id,
          fit: (13 * id + 3 * q + side) % 24,
          local: [x, z],
          radius,
          q,
          az,
          pose: {
            actor,
            encore: cheer,
            role: id % 8 === 1 ? 'chat' : 'listen',
            base: centre.y,
            quiet: true,
            indoors: true,
            borough: true,
            fair: true,
            aboard: 'bench',
          },
        })
      }
  }
  return seats
}
let crowd
const frame = {}
const star = {
  actor: 1593271,
  flyer: costume,
  role: 'listen',
  quiet: true,
  fair: true,
  indoors: true,
  act: flyerPose,
  subject: frame,
}
export function performers(p, time, people, U) {
  const eye = U.eye.value
  const x = eye.x - common.x - tent.x,
    z = eye.z - common.z - tent.z,
    h = eye.y - tent.y
  if (abs(x) > 29 || abs(z) > 19 || h > 18) return
  const inside = hypot(x, z) < 12.864
  const looking = x > 11.774 && abs(z) < 5.722 && h < 6
  if (!inside && !looking) return
  const t = rideTime(p, time, 2)
  trapeze(t, frame)
  star.base = frame.height - 0.957
  people.place(p, common.x + tent.x, common.z + tent.z - frame.x, t, 11, PI, 0, star)
  crowd ??= grandstand()
  for (let q of crowd) {
    if (looking && (q.q === 1 || q.q === 3)) continue
    if (q.q === 1 && U.fast.value && q.id % 3 === 1) continue
    if (hypot(eye.x - q.x, eye.z - q.z, eye.y - q.pose.base - 1.21) < 0.859) continue
    const track = frame.x * 0.074 * cos(q.az)
    q.pose.look = 0.122 * sin(0.642 * t + q.id) - track
    const lag = t - 0.5 * air - 0.207 - 0.116 * sin(q.id * 13.513)
    const since = lag - stride * Math.floor(lag / stride)
    q.pose.height = Math.atan2(frame.y - q.pose.base + tent.y - 0.867, q.radius) * 0.797
    q.pose.cheer =
      q.id % 9 === 0
        ? 0
        : Math.max(0, Math.min(1, since * 3.712, (1.488 + 0.236 * cos(q.id) - since) * 2.71))
    q.pose.lift = 1.021 + 0.19 * cos(4.17 * q.id)
    q.pose.beat = 0.5 - 0.5 * cos(since * (21.18 + 5.12 * sin(q.id)))
    people.place(p, q.x, q.z, t + q.id * 0.716, q.fit, q.a, 0, q.pose)
  }
}
