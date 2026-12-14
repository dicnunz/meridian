import { meshBytes } from './archive.js'
import * as T from 'three'
import { Figure } from './figure.js'
import { smooth, mix } from './land.js'
import { male, fawn, pinna, legJoints } from './deerBones.js'

const { min, max, sin, cos, PI, pow } = Math
const tau = 2 * PI
const tawny = 0xaa7145,
  pale = 0xecd6b1,
  ivory = 0xf4e9d0,
  chin = 0x956643,
  rust = 0x94613e,
  shadow = 0x3b2920
const leather = 0x28201d,
  shoe = 0x382c25,
  amber = 0x412413,
  pupil = 0x110f0c,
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
    const count = (knots.length - 1) * [1, 2, 3][lod],
      n = [4, 7, 11][lod]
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
        const r = radius * (1 + 0.053 * cos(a * 4 + 0.86 * t) + 0.028 * sin(6 * a + t * 3))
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
  b.joint = 2
  const middle = lod > 0,
    close = lod === 2,
    young = type === fawn
  const n = [8, 13, 20][lod]
  b.rest()
  b.joint = 6
  b.shell(
    [
      [1.056, 0.019, 0.033, 0.89],
      [1.067, 0.038, 0.069, 0.875],
      [1.086, 0.041, 0.108, 0.837],
      [1.114, 0.042, 0.114, 0.792],
      [1.157, 0.041, 0.099, 0.731],
      [1.224, 0.044, 0.091, 0.7],
      [1.243, 0.031, 0.061, 0.682],
    ],
    pale,
    7,
    middle ? 13 : 6,
  )
  b.joint = 2
  b.ellipse(0, 1.121, 0.914, 0.049, 0.038, 0.048, leather, 5, n)
  for (const s of signs) {
    b.joint = 2
    // A pale tear duct, brow and orbital rim frame a dark glossy eye.
    b.rest(s * 0.0751, 1.299, 0.711, -0.023, s * 1.085, 0.118 * s)
    b.ellipse(0.001, -0.002, 0.005, 0.04, 0.023, 0.011, chin, 7, middle ? 14 : 6)
    b.ellipse(0, 0.001, 0.0123, 0.0317, 0.0188, 0.01, shadow, 4, middle ? 13 : 6)
    b.ellipse(0, 0, 0.0187, 0.0248, 0.0145, 0.0085, amber, 8, middle ? 13 : 6)
    if (middle) {
      b.ellipse(0, -0.001, 0.026, 0.0168, 0.0084, 0.0027, pupil, 8, 11)
      b.ellipse(-s * 0.007, 0.004, 0.0283, 0.0026, 0.0016, 0.00089, ivory, 10, 7)
      b.ellipse(0.003, 0.018, 0.007, 0.034, 0.011, 0.009, chin, 7, 12)
      b.ellipse(-0.031 * s, -0.005, 0.01, 0.015, 0.006, 0.005, shadow, 4, 10)
      if (close)
        for (let i = -5; i <= 4; i++) {
          const x = i * 0.0045
          b.beam(
            [x, 0.013 - x * x * 21, 0.018],
            [x * 1.39, 0.022 - 0.001 * cos(i) - x * x * 24, 0.029],
            0.00048,
            0.00032,
            leather,
            4,
            4,
          )
        }
      b.rest(s * 0.039, 1.124, 0.937, 0.241, s * 0.776, 0.59 * s)
      b.ellipse(0, 0, 0.001, 0.018, 0.01, 0.004, pupil, 4, 11)
      b.ellipse(0, 0.0002, 0.005, 0.013, 0.006, 0.005, 0x130f0d, 4, 10)
      b.rest()
      b.beam([0, 1.084, 0.943], [s * 0.031, 1.087, 0.928], 0.003, 0.004, leather, 4)
      b.beam([s * 0.031, 1.087, 0.928], [s * 0.043, 1.097, 0.879], 0.0027, 0.0021, leather, 4)
      b.beam([s * 0.043, 1.097, 0.879], [s * 0.044, 1.116, 0.831], 0.0025, 0.0021, leather, 4)
      if (close) {
        for (let j = 0; j < 8; j++) {
          const w = 1.115 + j * 0.004
          const z = 0.913 - 0.008 * j
          b.beam(
            [s * 0.041, w, z],
            [s * (0.068 + 0.0023 * j), w - 0.017 - 0.01 * cos(j), z + 0.017 + 0.012 * sin(j * 1.52)],
            0.00058,
            0.00039,
            0x755941,
            0,
            4,
          )
        }
      }
    }
    // Ears are slightly cupped. The dark rim and the soft inner surface
    // share a border so the ear never separates as the head turns.
    b.joint = s < 0 ? 3 : 4
    b.rest(...pinna(s), -0.355, s * 0.527, -s * 0.616)
    const long = young ? 1.198 : 1
    const rim = [
      [0, 0.019, 0.026],
      [0.043, 0.036, 0.023],
      [0.089, 0.046, 0.022],
      [0.132, 0.043, 0.021],
      [0.18, 0.027, 0.016],
      [0.217, 0.014, 0.009],
      [0.241, 0.0026, 0.002],
    ]
    b.shell(rim, rust, 11, lod ? 14 : 6, (x, y, z, a, j, c) => {
      if (c > 0) z -= 0.019 * pow(c, 3) * sin((y * PI) / 0.239)
      return [x, y * long, z + 0.048 * y]
    })
    if (middle) {
      for (let j = 0; j < rim.length; j++)
        for (let i = -4; i <= 4; i++) {
          const [y, r, f] = rim[j],
            t = i * 0.199
          const u = Math.sqrt(1 - t * t)
          const d = f * u - 0.019 * u * u * u * sin((y * PI) / 0.239)
          const k = b.vertex(
            r * t,
            y * long,
            d + 0.048 * y + 0.0032,
            min(1, Math.abs(t)) > 0.53 ? pale : 0xc69979,
            12,
          )
          if (j && i > -4) b.index.push(k - 10, k - 9, k - 1, k - 1, k - 9, k)
        }
      if (close)
        for (let k = 0; k < 11; k++) {
          const x = (k % 2 === 0 ? 1 : -1) * 0.014
          const y = 0.038 + k * 0.011
          b.beam([x, y, 0.014], [x * 1.87, y + 0.039, 0.026 + 0.006 * cos(k)], 0.0011, 0.0016, ivory, 7, 4)
        }
    }
    b.rest()
    b.joint = 2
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
      const [primary, other, a, last, c] = influence(b.pos[3 * k], y, z)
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
  g.setAttribute('tertiary', new T.Float32BufferAttribute(third, 2))
  g.setAttribute('secondary', new T.Float32BufferAttribute(weights, 2))
  return g
}

let tables
function hide(b, type, lod) {
  if (!tables) {
    const data = meshBytes(hideData)
    tables = []
    let n = 0
    for (let i = 0; i < 9; i++) {
      const [count, faces] = new Uint16Array(data.buffer, n, 2)
      const xyz = new Int16Array(data.buffer, n + 4, count * 3)
      const tris = new Uint16Array(data.buffer, n + 4 + 6 * count, faces * 3)
      tables.push({ xyz, tris })
      n += 4 + 6 * (count + faces)
    }
    if (n !== data.byteLength) throw Error('Incomplete woodland animal data')
  }
  const { xyz, tris } = tables[type * 3 + lod]
  const first = b.nodes.length
  for (let i = 0; i < xyz.length; i += 3)
    b.vertex(xyz[i] / 18000, xyz[i + 1] / 18000, xyz[i + 2] / 18000, tawny, 15)
  for (let i = 0; i < tris.length; i++) b.index.push(first + tris[i])
}

// A continuous hide can meet three joints near the shoulder and elbow.
// Toe, ankle and wrist influences all taper along the same rest limb.
function influence(x, y, z) {
  const front = z > 0
  const leg = Number(x > 0) + (front ? 0 : 2),
    joint = 7 + leg * 4
  const [, elbow, carpus, ankle] = legJoints[leg]
  if (y < 0.168) return [joint + 2, joint + 3, 1 - smooth(ankle[1] - 0.019, ankle[1] + 0.041, y), 0, 0]
  if (y < 0.498) return [joint + 2, joint + 1, smooth(carpus[1] - 0.045, carpus[1] + 0.06, y), 0, 0]
  const attach = mix(
    1,
    smooth(0.045, 0.112, Math.abs(x)) * smooth(0.132, 0.258, Math.abs(z)),
    smooth(0.476, 0.58, y),
  )
  const limb = attach * (1 - smooth(0.656, 0.841, y))
  if (y < 0.684) {
    const forearm = (1 - smooth(elbow[1] - 0.055, elbow[1] + 0.072, y)) * limb
    return [joint, 0, 1 - limb, joint + 1, forearm]
  }
  if (y > 1.074) {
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
  return [1, 0, (1 - neck) * (1 - limb), joint, limb]
}
