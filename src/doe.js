import { orbit } from './valley/fauna/cowEye.js'
import { nostrils, auricle } from './valley/fauna/rostrum.js'
import { shelter } from './valley/fauna/shelter.js'
import { meshBytes } from './archive.js'
import * as T from 'three'
import { Figure } from './figure.js'
import { smooth, mix } from './land.js'
import { male, fawn, legJoints } from './deerBones.js'

const { min, max, sin, cos, PI, pow } = Math
const tau = 2 * PI
const tawny = 0xaa7145,
  ivory = 0xf4e9d0
const shoe = 0x382c25,
  horn = 0x967354
const signs = [-1, 1]

// Sweep a tapered, slightly fluted beam through each tine. Reuse the last
// ring's perpendicular to carry the growth lines around the bends.
function antlers(b, side, lod) {
  const close = lod === 2
  const asym = side > 0 ? 0.96 : 1.042
  function fork(knots, radii, light = 1) {
    const curve = new T.CatmullRomCurve3(
      knots.map(([x, y, z]) => new T.Vector3(side * x, 1.394 + (y - 1.394) * asym, z)),
    )
    const count = (knots.length - 1) * [1, 2, 5][lod],
      n = [4, 8, 15][lod]
    const u = new T.Vector3(0, 0, 1),
      v = new T.Vector3()
    const base = b.joint
    for (let j = 0; j <= count; j++) {
      const t = j / count,
        centre = curve.getPoint(t),
        dir = curve.getTangent(t)
      v.crossVectors(dir, u).normalize()
      u.crossVectors(v, dir).normalize()
      const k = min(radii.length - 2, Math.floor(t * (radii.length - 1)))
      const radius = radii[k] + (radii[k + 1] - radii[k]) * (t * (radii.length - 1) - k)
      const start = b.nodes.length
      const bright = light * (0.87 + 0.446 * pow(t, 2.61))
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n
        const r = radius * (1 + 0.038 * cos(a * 5 + 0.86 * t) + 0.037 * sin(7 * a + t * 3))
        const q = centre
          .clone()
          .addScaledVector(u, r * cos(a))
          .addScaledVector(v, r * sin(a) * 0.943)
        const p = b.vertex(q.x, q.y, q.z, horn, 9, bright)
        if (j) {
          const next = start + ((i + 1) % n)
          b.index.push(p - n, next - n, p, p, next - n, next)
        }
      }
    }
    b.joint = base
  }
  b.ellipse(0.058 * side, 1.396, 0.609, 0.037, 0.046, 0.043, tawny, 2, close ? 12 : 6)
  b.ellipse(0.071 * side, 1.432, 0.596, 0.039, 0.019, 0.039, 0x624b37, 9, close ? 14 : 6)
  fork(
    [
      [0.062, 1.403, 0.602],
      [0.09, 1.472, 0.564],
      [0.174, 1.561, 0.506],
      [0.264, 1.596, 0.529],
      [0.333, 1.613, 0.61],
      [0.348, 1.631, 0.719],
      [0.305, 1.654, 0.844],
      [0.204, 1.698, 0.964],
    ],
    [0.033, 0.031, 0.029, 0.028, 0.026, 0.023, 0.016, 0.0017],
  )
  fork(
    [
      [0.111, 1.496, 0.541],
      [0.104, 1.556, 0.577],
      [0.109, 1.643, 0.606],
      [0.127, 1.679, 0.659],
    ],
    [0.016, 0.015, 0.009, 0.001],
    1.084,
  )
  fork(
    [
      [0.219, 1.581, 0.509],
      [0.252, 1.673, 0.492],
      [0.269, 1.796, 0.543],
      [0.244, 1.867, 0.611],
    ],
    [0.022, 0.018, 0.011, 0.0015],
    1.051,
  )
  fork(
    [
      [0.312, 1.607, 0.586],
      [0.338, 1.678, 0.59],
      [0.358, 1.792, 0.662],
      [0.339, 1.862, 0.72],
    ],
    [0.019, 0.017, 0.009, 0.0013],
    1.075,
  )
  if (side === 1 || lod > 0)
    fork(
      [
        [0.343, 1.626, 0.744],
        [0.372, 1.695, 0.775],
        [0.361, 1.808 - (side === 1 ? 0.037 : 0), 0.871],
      ],
      [0.017, 0.012, 0.0012],
      1.124,
    )
  if (close) {
    for (let i = 0; i < 14; i++) {
      const a = (tau * i) / 14
      b.ellipse(
        0.073 * side + 0.036 * sin(a),
        1.436,
        0.591 + 0.032 * cos(a),
        0.006,
        0.009,
        0.007,
        0xab8d69,
        9,
        5,
        3,
      )
    }
  }
}
function trunk(b, type, lod) {
  hide(b, type, lod)
  b.joint = 5
  b.rest(0, 0.94, -0.607, -2.566)
  const tail = [
    [0, 0.023, 0.024],
    [0.058, 0.04, 0.033],
    [0.118, 0.048, 0.041],
    [0.19, 0.041, 0.036],
    [0.246, 0.017, 0.018],
    [0.27, 0.002, 0.003],
  ]
  b.shell(tail, tawny, 6, lod ? 11 : 6, (x, y, z, a, j, c) => [x, y, z + 0.047 * y * y * 12])
  if (lod)
    for (let k = -5; k <= 5; k++) {
      const px = 0.009 * k
      b.beam(
        [px * 0.6, 0.097, 0.028],
        [px * 0.82, 0.255 - 0.0014 * k * k, 0.043],
        0.005,
        0.008,
        ivory,
        7,
        4,
      )
    }
  b.rest()
}

function head(b, type, lod) {
  b.rest()
  nostrils(b)
  for (let s of signs) {
    orbit(b, s, true)
    auricle(b, s, type === fawn)
    if (type === male) antlers(b, s, lod)
  }
  b.rest()
}

function legs(b, lod) {
  const middle = lod > 0
  for (let k = 0; k < 4; k++) {
    const ankle = legJoints[k][3]
    const id = 7 + 4 * k
    const [x, h, z] = ankle
    b.joint = id + 3
    if (middle)
      for (const side of signs) {
        const ex = x + side * 0.0141
        const split = [
          [0, 0.009, 0.041, z + 0.034, ex],
          [0.004, 0.013, 0.045, z + 0.034, ex],
          [0.018, 0.014, 0.041, z + 0.031, ex],
          [0.031, 0.014, 0.036, z + 0.026, ex],
          [0.044, 0.013, 0.028, z + 0.018, ex],
          [0.053, 0.01, 0.016, z + 0.016, ex],
        ]
        b.shell(split, shoe, 14, lod === 2 ? 12 : 7)
        b.ellipse(ex, h - 0.017, z - 0.029, 0.008, 0.014, 0.008, shoe, 14, 6, 4)
      }
    else b.ellipse(x, 0.029, z + 0.027, 0.031, 0.029, 0.052, shoe, 14, 6, 4)
  }
}

export function deerModel(type, lod) {
  const b = new Figure(lod)
  const marks = []
  b.mark = (p, x, y, z, w) => marks.push([p, x, y, z, w])
  trunk(b, type, lod)
  head(b, type, lod)
  legs(b, lod)
  const g = b.finish(),
    weights = [],
    third = []
  for (let k = 0; k < b.nodes.length; k++) {
    const id = b.nodes[k],
      y = b.pos[3 * k + 1],
      z = b.pos[3 * k + 2]
    const mask = b.tint[4 * k + 3]
    if (mask === 15) {
      const [primary, other, a, last, c] = influence(b.pos[3 * k], y, z, b.legs[k] / 255)
      g.attributes.joint.setX(k, primary)
      weights.push(other, a)
      third.push(last, c)
    } else {
      third.push(0, 0)
      if (id === 5) weights.push(0, smooth(0.877, 0.953, y))
      else if (id === 6) weights.push(2, 0.88 * smooth(1.151, 1.236, y))
      else weights.push(0, 0)
    }
  }
  const detail = new Float32Array(4 * b.nodes.length)
  for (let [p, x, y, z, w] of marks) detail.set([x, y, z, w], 4 * p)
  g.setAttribute('detail', new T.BufferAttribute(detail, 4))
  g.setAttribute('tertiary', new T.Float32BufferAttribute(third, 2))
  g.setAttribute('secondary', new T.Float32BufferAttribute(weights, 2))
  return shelter(g, type + 1, lod)
}

let tables
function hide(b, type, lod) {
  if (!tables) {
    const data = meshBytes(hideData)
    tables = []
    const weight = meshBytes(hideData[3])
    let k = 0
    let n = 0
    for (let i = 0; i < 9; i++) {
      const [count, faces] = new Uint16Array(data.buffer, n, 2)
      const xyz = new Int16Array(data.buffer, n + 4, count * 3)
      const tris = new Uint16Array(data.buffer, n + 4 + 6 * count, faces * 3)
      tables.push({ xyz, tris, legs: weight.subarray(k, k + count) })
      k += count
      n += 4 + 6 * (count + faces)
    }
    if (n !== data.byteLength) throw Error('Incomplete woodland animal data')
  }
  const { xyz, tris, legs } = tables[type * 3 + lod]
  b.legs = legs
  const first = b.nodes.length
  for (let i = 0; i < xyz.length; i += 3)
    b.vertex(xyz[i] / 18000, xyz[i + 1] / 18000, xyz[i + 2] / 18000, tawny, 15)
  for (let i = 0; i < tris.length; i++) b.index.push(first + tris[i])
}

// A continuous hide can meet three joints near the shoulder and elbow.
// Toe, ankle and wrist influences all taper along the same rest limb.
function influence(x, y, z, limb) {
  const front = z > 0
  const leg = Number(x > 0) + (front ? 0 : 2),
    joint = 7 + leg * 4
  const [, elbow, carpus, ankle] = legJoints[leg]
  if (y < 0.168) return [joint + 2, joint + 3, 1 - smooth(ankle[1] - 0.046, ankle[1] + 0.057, y), 0, 0]
  if (y <= 0.414) return [joint + 2, joint + 1, smooth(carpus[1] - 0.045, carpus[1] + 0.058, y), 0, 0]
  limb = mix(limb, 1, smooth(0.379, 0.734, limb) * (1 - smooth(0.42, front ? 0.562 : 0.509, y)))
  // Blend into the chest more gradually on the forward edge of
  // the carpus. Below the breast it is a narrow column of skin.
  if (front) {
    const edge = smooth(0.29, 0.329, z)
    limb = mix(limb, 1, smooth(0.281, 0.316, z) * (1 - smooth(0.421, 0.567, y)) * smooth(0.301, 0.51, limb))
    limb *= 1 - 0.204 * (1 - edge) * smooth(0.467, 0.585, y) * (1 - smooth(0.604, 0.729, y))
  }
  if (y < 0.688) {
    const forearm = (1 - smooth(elbow[1] - 0.126, elbow[1] + 0.074, y)) * limb
    return [joint, 0, 1 - limb, joint + 1, forearm]
  }
  if (y > 1.074 || z > 0.708) {
    const head = max(
      smooth(1.216, 1.345, y),
      smooth(0.63, 0.751, z),
      smooth(1.19, 1.328, y + 1.116 * (z - 0.607)),
    )
    return [2, 1, 1 - head, 0, 0]
  }
  const neck = max(
    smooth(0.714, 1.027, y + 0.487 * (z - 0.399)) * smooth(0.195, 0.404, z),
    smooth(0.984, 1.068, y) * smooth(0.136, 0.331, z),
  )
  if (neck < 0.001) return [joint, 0, 1 - limb, 0, 0]
  return [1, 0, (1 - neck) * (1 - limb), joint, limb]
}
