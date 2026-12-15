import { Vector3, Quaternion } from 'three'
import { poseJoint } from '../../hiking.js'
import { solve } from '../../joints.js'
import { clamp, smooth, mix } from '../../land.js'
import { gesture } from './standards.js'
import { snare, ride, barAt, vibGap, uprightString } from './stage.js'
const { PI, sin, cos, max, sqrt } = Math
const origin = new Vector3(),
  tmp = new Vector3(),
  pole = new Vector3(),
  target = new Vector3()
const q = new Quaternion(),
  axis = new Vector3(0, -1, 0),
  dir = new Vector3(),
  base = new Vector3()
const metal = 0xb9bcb8,
  silver = 0xe0ce8b,
  ebony = 0x191d23
const reedY = 0.061,
  reedZ = 0.104,
  reedAngle = -0.774
const reedPoint = (d, x = 0) => tmp.set(x, reedY - cos(reedAngle) * d, reedZ - sin(reedAngle) * d)
const stick = [0.386, 0.357]
function musicianHands(B, side, skin) {
  B.ellipse(0, -0.048, 0.001, 0.044, 0.058, 0.034, skin, 1, B.level === 2 ? 17 : 8, B.level === 2 ? 10 : 5)
  B.ellipse(-side * 0.025, -0.052, 0.026, 0.021, 0.044, 0.021, skin, 1, 9, 5)
  for (let i = 0; i < 4; i++)
    B.ellipse((i - 1.5) * 0.019, -0.087 + 0.003 * i, -0.002, 0.013, 0.022, 0.029, skin, 1, 8, 5)
}
function fingers(B, side, skin) {
  // Local -Y is along the spread of the hand. Each middle segment
  // wraps around the bore, leaving the exposed silver keys visible.
  const n = B.level === 2 ? 14 : 7
  B.ellipse(0, -0.046, 0, 0.042, 0.055, 0.021, skin, 1, n, 8)
  B.ellipse(0, -0.073, -0.002, 0.044, 0.026, 0.023, skin, 1, n, 7)
  B.beam([-0.029 * side, -0.028, 0], [-0.049 * side, -0.071, -0.025], 0.016, 0.012, skin, 1, n)
  B.beam([-0.049 * side, -0.071, -0.025], [-0.027 * side, -0.108, -0.037], 0.012, 0.009, skin, 1, n)
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.019 * side,
      y = i === 3 ? -0.103 : -0.122 - 0.002 * (i % 2)
    B.beam([x * 0.9, -0.065, 0], [x, y, 0.013], 0.011, 0.009, skin, 1, n)
    B.ellipse(x, y, 0.013, 0.009, 0.011, 0.012, skin, 1, n, 6)
    B.beam([x, y, 0.013], [x * 0.977, y - 0.016, -0.01], 0.009, 0.008, skin, 1, n)
    B.ellipse(x * 0.977, y - 0.016, -0.01, 0.008, 0.008, 0.009, skin, 1, n, 6)
  }
}
function formal(B, cloth) {
  B.joint = 0
  const tie = 0x201f25,
    linen = 0xffedca,
    bronze = 0xdca451
  const panel = (rows, c) => {
    let last
    for (let [y, x, z, w] of rows) {
      const a = B.vertex(x - w, y, z, c, 4),
        b = B.vertex(x + w, y, z, c, 4)
      if (last != null) B.index.push(last, last + 1, b, last, b, a)
      last = a
    }
  }
  panel(
    [
      [0.234, 0, 0.136, 0.005],
      [0.347, 0, 0.147, 0.046],
      [0.401, 0, 0.15, 0.061],
      [0.51, 0, 0.118, 0.072],
    ],
    linen,
  )
  for (let e of [-1, 1]) {
    panel(
      [
        [0.215, e * 0.009, 0.14, 0.011],
        [0.35, e * 0.065, 0.146, 0.023],
        [0.421, e * 0.091, 0.139, 0.037],
        [0.443, e * 0.082, 0.134, 0.018],
        [0.466, e * 0.092, 0.125, 0.032],
        [0.532, e * 0.071, 0.096, 0.016],
      ],
      tie,
    )
    B.beam([0, 0.502, 0.128], [e * 0.046, 0.5, 0.123], 0.012, 0.032, tie, 4, 9)
  }
  B.ellipse(0, 0.503, 0.132, 0.018, 0.016, 0.015, tie, 4, 11, 6)
  if (!B.level) return
  for (let j = 0; j < 3; j++) B.ellipse(0, 0.439 - 0.06 * j, 0.153, 0.006, 0.006, 0.003, tie, 5, 8, 5)
  for (let j = 0; j < 3; j++)
    B.ellipse(0, 0.199 - 0.081 * j, j === 0 ? 0.13 : 0.138, 0.009, 0.009, 0.005, bronze, 5, 9, 5)
  B.beam([0.108, 0.356, 0.125], [0.169, 0.367, 0.087], 0.013, 0.013, linen, 4, 6)
  B.beam([0.097, 0.353, 0.129], [0.171, 0.363, 0.088], 0.016, 0.016, cloth, 4, 7)
  for (let e of [-1, 1])
    B.beam([e * 0.073, 0.091, 0.119], [e * 0.152, 0.09, 0.072], 0.009, 0.009, cloth, 4, 8)
  B.ellipse(-0.117, 0.404, 0.134, 0.017, 0.017, 0.01, bronze, 5, 11, 5)
  B.ellipse(-0.117, 0.404, 0.143, 0.012, 0.012, 0.005, 0x813427, 4, 11, 5)
}
function mallet(B, drums) {
  for (let a of [11, 14]) {
    B.joint = a
    const length = stick[+drums]
    B.beam(
      [0, 0.073, 0],
      [0, -length, 0],
      drums ? 0.0075 : 0.0065,
      drums ? 0.0075 : 0.0065,
      0xcf9e65,
      3,
      B.level === 2 ? 10 : 6,
    )
    const r = drums ? 0.012 : 0.032
    B.ellipse(
      0,
      -length,
      0,
      r,
      r,
      r,
      drums ? 0xf1dabc : 0x3a5d60,
      4,
      B.level === 2 ? 14 : 8,
      B.level === 2 ? 9 : 5,
    )
    B.beam([0, 0.039, 0], [0, -0.143, 0], 0.011, 0.011, 0x5d4433, 4, 8)
  }
  B.joint = 0
}
function clarinet(B) {
  B.joint = 2
  B.rest(0, reedY, reedZ, reedAngle)
  B.shell(
    [
      [0, 0.007, 0.012],
      [-0.029, 0.009, 0.014],
      [-0.082, 0.014, 0.015],
      [-0.124, 0.017, 0.017],
      [-0.164, 0.019, 0.019],
      [-0.505, 0.021, 0.021],
      [-0.563, 0.024, 0.024],
      [-0.618, 0.038, 0.038],
      [-0.651, 0.056, 0.056],
      [-0.664, 0.055, 0.055],
      [-0.655, 0.05, 0.05],
      [-0.619, 0.031, 0.031],
      [-0.593, 0.016, 0.016],
    ],
    ebony,
    4,
  )
  const high = B.level === 2
  if (B.level)
    for (let [t, r] of [
      [0.068, 0.016],
      [0.117, 0.02],
      [0.158, 0.021],
      [0.31, 0.022],
      [0.339, 0.022],
      [0.548, 0.024],
      [0.652, 0.057],
    ]) {
      B.shell(
        [
          [-t, r, r],
          [-t - 0.009, r + 0.001, r + 0.001],
        ],
        silver,
        5,
        high ? 24 : 9,
      )
    }
  if (high) {
    for (let i = 0; i < 12; i++) {
      const h = 0.171 + 0.0281 * i,
        s = i % 2 ? 1 : -1
      B.ellipse(s * 0.009, -h, 0.017, 0.007, 0.007, 0.005, metal, 5, 11, 6)
      B.ellipse(s * 0.009, -h, 0.021, 0.0047, 0.0047, 0.003, ebony, 5, 8, 5)
      B.beam([s * 0.01, -h, 0.021], [s * 0.024, -h + 0.014, 0.011], 0.0019, 0.0019, silver, 5, 5)
    }
    for (let e of [-1, 1])
      B.beam([e * 0.023, -0.178, 0.009], [e * 0.024, -0.52, 0.007], 0.0021, 0.0021, metal, 5, 6)
  }
  B.rest()
  B.joint = 0
}
const ensemble = [
  [
    [4, 0x17423a, 0x342e29],
    [12, 0x936442, 0x20353a],
    [9, 0x873827, 0x2b2b32],
    [6, 0x293b4f, 0x443835],
  ],
  [
    [15, 0x662b32, 0x222932],
    [3, 0x225752, 0x242f30],
    [11, 0xd9c29c, 0x36403d],
    [7, 0x414146, 0x352e30],
  ],
]
export function suit(id, i) {
  const [actor, jacket, pants] = ensemble[id][i]
  return [
    actor,
    {
      jacket,
      pants,
      trim: 0xf0dbab,
      quartet: true,
      brim: i === 1 && id === 1 ? 0x4c4138 : null,
      fineHands: i === 1 || i === 2,
      gloves: i === 0 || i === 3 ? musicianHands : fingers,
      fittings(B) {
        if (i === 0 || i === 3) mallet(B, i === 3)
        if (i === 2) clarinet(B)
        formal(B, jacket)
      },
    },
  ]
}
function foot(m, k, x, y, z, ankle, splay) {
  const side = k * 2 - 1,
    i = 3 + k * 3
  origin.set(0.092 * side, 0, 0).applyMatrix4(m[1])
  const p = solve(m, i, 0.437, 0.43, origin, target.set(x, y, z), pole.set(0.18 * side, 0, 1))
  poseJoint(m, i + 2, p.x, p.y, p.z, ankle, splay)
}
function arm(m, k, x, y, z, v = 0.62) {
  const side = k * 2 - 1,
    j = 9 + k * 3
  origin.set(0.189 * side, 0.422, 0.006).applyMatrix4(m[0])
  const p = solve(m, j, 0.303, 0.259, origin, target.set(x, y, z), pole.set(side * v, -1, -0.276))
  m[j + 2].setPosition(p)
  return p
}
function point(m, k, w, d) {
  dir.subVectors(d, w).normalize()
  q.setFromUnitVectors(axis, dir)
  m[11 + k * 3].makeRotationFromQuaternion(q).setPosition(w)
}
function tip(m, k, length, x, y, z, angle) {
  // Constrain the wrist to intersect both the reach sphere and the
  // mallet sphere. A player leans into the outside keys with the torso.
  const j = k * 3 + 9,
    e = k * 2 - 1
  const end = tmp.set(x, y, z)
  origin.set(0.189 * e, 0.422, 0.006).applyMatrix4(m[0])
  dir.set(e * 0.018 + angle, length === stick[0] ? 0.26 : -0.084, -0.94).normalize()
  base.copy(end).addScaledVector(dir, length)
  if (base.distanceToSquared(origin) > 0.55 * 0.55) {
    const L = origin.distanceTo(end)
    const extension = clamp((L * L + length * length - 0.547 * 0.547) / (2 * L), 0, length)
    const offset = sqrt(max(0.0, length * length - extension * extension))
    pole.subVectors(origin, end).normalize()
    dir.addScaledVector(pole, -dir.dot(pole)).normalize()
    base.copy(end).addScaledVector(pole, extension).addScaledVector(dir, offset)
  }
  const lock = arm(m, k, base.x, base.y, base.z, 0.627)
  point(m, k, lock, end)
}
function spine(m, shift, y, lean, twist, roll, nod, look, side) {
  poseJoint(m, 1, shift * 0.567, y, 0, 0, twist * 0.317, 0.561 * roll)
  poseJoint(m, 0, shift, y + 0.011, 0.011, lean, twist, roll)
  tmp.set(0.0, 0.559, 0.024).applyMatrix4(m[0])
  poseJoint(m, 2, tmp.x, tmp.y, tmp.z, nod, look, side)
}
const strike = (g) => sin(PI * smooth(0, 1, g.age / (g.age + g.until)))
const mal = (m, t, k, g) => {
  const a = barAt(g.hit.key),
    b = barAt(g.next.key)
  const x = mix(a.x, b.x, g.m),
    y = mix(a.y, b.y, g.m),
    z = mix(a.z, b.z, g.m)
  const up = smooth(0, 0.134, g.attack)
  const bounce = (0.11 + 0.042 * strike(g)) * up
  tip(m, k, stick[0], x, y + 0.031 + bounce, z + vibGap, 0.182 * sin(g.hit.key * 0.981))
}
function vibes(m, t, song, beat) {
  const left = gesture(song, 0, t),
    right = gesture(song, 1, t)
  const swing = mix(barAt(right.hit.key).x, barAt(right.next.key).x, right.m)
  const lead = mix(barAt(left.hit.key).x, barAt(left.next.key).x, left.m)
  const lean = 0.22 + 0.038 * sin(beat * 0.5)
  const shift = (swing + lead) * 0.166
  spine(
    m,
    shift,
    0.895 + 0.021 * sin(beat),
    lean,
    (swing + lead) * 0.139,
    -0.117 * shift,
    0.39 + 0.113 * cos(beat),
    shift * 0.853,
    0.027 * sin(beat * 0.5),
  )
  for (let k = 0; k < 2; k++) {
    const e = 2 * k - 1
    foot(m, k, 0.222 * e, 0.091, e * 0.061, -0.014, 0.17 * e)
    mal(m, t, k, k === 0 ? right : left)
  }
}
function pluck(m, t, song, beat) {
  const bass = gesture(song, 2, t)
  const lean = 0.152 + 0.046 * sin(beat * 0.5)
  const shift = -0.051 + 0.028 * cos(beat * 0.5)
  spine(
    m,
    shift,
    0.901 + 0.017 * sin(beat),
    lean,
    0.133,
    0.031,
    0.208 + 0.113 * sin(beat),
    0.344 + 0.151 * cos(0.31 * beat),
    -0.119,
  )
  for (let k = 0; k < 2; k++) {
    const e = k * 2 - 1
    foot(m, k, e * 0.224, 0.091, 0.063 * e, -0.021, e * 0.211)
    const f = mix(bass.hit.key, bass.next.key, bass.m)
    const progress = sin(PI * clamp(bass.age / 0.182))
    const x = uprightString + (k ? 0.031 : -0.033 - progress * 0.053)
    const y = k ? 1.677 - 0.034 * ((f - 28) % 15) : 1.103 + 0.031 * sin(0.71 * beat) - progress * 0.044
    const hand = arm(m, k, x + (k ? 0.079 : -0.103), y + 0.032, 0.396, k ? 0.81 : 0.22)
    point(m, k, hand, tmp.set(x, y, 0.466))
  }
}
function reed(m, t, song, beat) {
  const tune = gesture(song, 3, t)
  const breath = smooth(0.07, 0.28, tune.until) * smooth(0.0, 0.28, tune.age - tune.hit.hold)
  const shift = 0.041 * sin(t * 1.836)
  spine(
    m,
    shift,
    0.916 + 0.007 * sin(beat),
    0.112 + 0.084 * breath,
    0.157 * sin(beat * 0.28),
    -0.037 * cos(beat * 0.25),
    0.026 + 0.051 * sin(beat * 0.5) + breath * 0.268,
    0.196 * sin(beat * 0.28),
    0.039 * cos(beat * 0.5),
  )
  for (let k = 0; k < 2; k++) {
    const e = k * 2 - 1
    foot(m, k, e * 0.159, 0.091, -0.092 * e, 0.006, 0.172 * e)
    const tap = sin(PI * clamp(tune.age / 0.103)) * 0.012
    const h = (k ? 0.223 : 0.396) + 0.014 * cos(tune.hit.key * 0.7) + tap
    const p = reedPoint(h, e * 0.021).applyMatrix4(m[2])
    const w = arm(m, k, p.x + e * 0.109, p.y - 0.039, p.z - 0.017, 0.719)
    point(m, k, w, p)
  }
}
function drums(m, t, song, beat) {
  const kick = gesture(song, 6, t)
  const pedal = sin(PI * clamp(kick.age / 0.19))
  spine(
    m,
    0.02 * cos(beat * 0.5),
    0.618,
    0.148 + 0.042 * sin(beat),
    -0.121 + 0.118 * cos(0.25 * beat),
    0.03 * cos(beat),
    0.156 + 0.092 * sin(beat),
    0.234 * cos(0.384 * beat),
    -0.042 * cos(0.194 * beat),
  )
  for (let k = 0; k < 2; k++) {
    const e = k * 2 - 1
    foot(
      m,
      k,
      e * 0.229,
      0.133 + 0.023 * pedal,
      0.275,
      k === 0 ? 0.136 * pedal : 0.06 * cos(beat),
      0.128 * e,
    )
    const g = gesture(song, k === 0 ? 5 : 4, t)
    const p = k === 0 ? ride : snare
    const offset = k === 0 ? 0.106 : -0.056
    const y = 0.011 + 0.145 * smooth(0, 0.132, g.attack)
    tip(m, k, stick[1], p[0] + offset, p[1] + y, p[2] + 0.098, -e * 0.181)
  }
}
const skills = [vibes, pluck, reed, drums]
export function concertPose(m, i, t, song) {
  const beat = (t * tau) / song.sec
  skills[i](m, t, song, beat)
}
const tau = PI * 2
