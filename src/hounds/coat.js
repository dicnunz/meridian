import { guards } from './brush.js'
// Coat and markings are in rest space. The hair direction deforms
// with the neck, tail and limbs instead of swimming over the coat.
import * as T from 'three'
import { meshBytes } from '../archive.js'
import { clamp, smooth, mix, rng } from '../land.js'
import { Figure } from '../figure.js'
import { ears, limbs, legs, brush } from './points.js'

const { abs, round, max, floor, min, sin, cos, PI, atan2, hypot, sqrt } = Math
const sides = [-1, 1]
const cream = 0xeadac3,
  ebony = 0x201922,
  tan = 0xb9824f
const lining = 0x3b2021,
  blush = 0xa35f5a,
  pearl = 0xf2e6c8,
  brass = 0xbc893c
let atlas
function skin(B, shape) {
  if (!atlas) {
    atlas = []
    const bytes = meshBytes(houndData)
    let cursor = 0
    for (let i = 0; i < 3; i++) {
      const [n, m] = new Uint16Array(bytes.buffer, cursor, 2)
      const positions = new Int16Array(bytes.buffer, cursor + 4, n * 3)
      const index = new Uint16Array(bytes.buffer, cursor + 4 + n * 6, m * 3)
      atlas.push({ positions, index })
      cursor += 4 + (n + m) * 6
    }
    if (cursor !== bytes.byteLength) throw Error('Incomplete canine rest skin')
  }
  const { positions, index } = atlas[B.level]
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i] / 32000,
      y = positions[i + 1] / 32000,
      z = positions[i + 2] / 32000
    const neck = smooth(0.48, 0.638, y) * smooth(0.136, 0.349, z)
    const leg = 1 - smooth(0.235, 0.32, y)
    const shapeScale = [0.939, 0.871, 0.919][shape]
    const tuck =
      [0.019, 0.041, 0.024][shape] * (1 - smooth(-0.226, -0.161, z) * smooth(-0.068, -0.142, z) * 0.2)
    const inset = smooth(0.19, 0.311, y) * (1 - smooth(0.41, 0.559, y))
    const extra = shape === 1 ? 0.018 * (1 - smooth(0.045, 0.194, abs(z + 0.09))) : 0
    const w = mix(mix(shapeScale, 0.9, leg), 1, neck)
    const h = y + (tuck + extra) * inset * (1 - 0.57 * smooth(0.03, 0.19, z))
    B.vertex(x * w, h, z, tan, 1)
  }
  for (let i = 0; i < index.length; i++) B.index.push(index[i])
}
function paws(B, s, k) {
  const joint = legs + 4 * k
  const [x, y, z] = limbs[k][3]
  const fine = B.level === 2
  const f = k < 2
  const depth = f ? 0.048 : 0.044
  B.joint = joint + 3
  B.shell(
    [
      [0.002, 0.013, depth * 0.41, z + 0.022, x, 0.59],
      [0.006, 0.028, depth * 0.91, z + 0.019, x, 0.77],
      [0.018, 0.031, depth, z + 0.018, x, 0.857],
      [0.031, 0.03, 0.042, z + 0.015, x],
      [0.044, 0.025, 0.034, z + 0.006, x],
      [0.052, 0.019, 0.025, z, x],
      [0.063, 0.011, 0.016, z - 0.003, x],
    ],
    cream,
    4,
    [5, 9, 14][B.level],
  )
  if (!B.level) return
  for (let t = -1.5; t <= 1.5; t++) {
    const w = x + 0.0133 * t
    const front = z + (f ? 0.055 : 0.052) - t * t * 0.0041
    B.ellipse(w, 0.017, front, 0.0092, 0.0148, 0.021, cream, 4, fine ? 9 : 5, fine ? 5 : 3)
    if (fine) {
      B.ellipse(w, 0.012, front + 0.019, 0.0034, 0.0044, 0.008, 0x3a2c29, 14, 7, 4)
      B.ellipse(w, 0.005, front, 0.0081, 0.0033, 0.011, ebony, 14, 7, 4)
    }
  }
  if (fine) {
    B.ellipse(x, 0.0038, z + 0.009, 0.02, 0.0038, 0.021, ebony, 14, 10, 4)
    if (f) {
      B.joint = joint + 2
      B.ellipse(x - s * 0.015, 0.091, 0.206, 0.0056, 0.0087, 0.0074, cream, 4, 8, 5)
    }
  }
}
function collar(B, shape) {
  const n = [9, 18, 30][B.level]
  B.joint = 2
  B.rest(0, 0.578, 0.28, 0.216)
  const tint = 0x28606f
  B.shell(
    [
      [-0.018, 0.091, 0.119],
      [-0.016, 0.104, 0.131],
      [0.014, 0.102, 0.124],
      [0.017, 0.091, 0.116],
    ],
    tint,
    11,
    n,
  )
  if (B.level) {
    for (let h of [-0.013, 0.011]) {
      const x = 0.104 - h * 0.075,
        z = 0.129 - h * 0.208
      B.shell(
        [
          [h - 0.00186, x, z],
          [h, x + 0.0018, z + 0.0014],
          [h + 0.002, x, z],
        ],
        brass,
        13,
        n,
      )
    }
    for (let k = 0; k < 6; k++) {
      const a = (k * PI) / 3
      B.ellipse(0.103 * sin(a), 0, 0.129 * cos(a), 0.004, 0.004, 0.004, brass, 9, 7, 4)
    }
  }
  B.rest()
  B.joint = 13
  B.ellipse(0, 0.538, 0.408, 0.0074, 0.011, 0.0023, brass, 9, n, 6)
  B.ellipse(0, 0.514, 0.411, 0.018, 0.018, 0.0023, brass, 9, n, 8)
  if (B.level) {
    B.ellipse(0, 0.514, 0.413, 0.0142, 0.0142, 0.0014, 0x2e3941, 14, n, 8)
    B.ellipse(0, 0.512, 0.415, 0.0053, 0.004, 0.0008, brass, 9, 8, 5)
    for (let i = -1.5; i < 2; i++)
      B.ellipse(i * 0.004, 0.516 + (2.25 - i * i) * 0.0018, 0.415, 0.00145, 0.00184, 0.0008, brass, 9, 6, 4)
  }
}
function earsAt(B, s, shape) {
  B.joint = s < 0 ? 6 : 7
  const n = [6, 10, 17][B.level]
  if (shape === 0) {
    // Drop ears fold over a rounded leading edge and turn in at the tip.
    const rows = [
      [0.592, 0.002, 0.008, 0.399, s * 0.095],
      [0.601, 0.006, 0.024, 0.397, s * 0.096],
      [0.625, 0.013, 0.043, 0.397, s * 0.103],
      [0.658, 0.015, 0.056, 0.392, s * 0.104],
      [0.689, 0.014, 0.059, 0.393, s * 0.098],
      [0.722, 0.017, 0.056, 0.395, s * 0.09],
      [0.743, 0.022, 0.051, 0.394, s * 0.071],
      [0.752, 0.012, 0.041, 0.394, s * 0.06],
      [0.756, 0.006, 0.009, 0.396, s * 0.055],
    ]
    B.shell(rows, tan, 2, n, (x, y, z, a) => [
      x + s * 0.006 * sin(a * 3 + y * 21) * smooth(0.71, 0.606, y),
      y,
      z + 0.007 * (1 - abs(cos(a))),
    ])
  } else {
    const tip = shape === 1
    const rows = tip
      ? [
          [0.686, 0.017, 0.022, 0.376, s * 0.057],
          [0.719, 0.038, 0.034, 0.381, s * 0.068],
          [0.746, 0.037, 0.027, 0.383, s * 0.075],
          [0.781, 0.029, 0.021, 0.392, s * 0.083],
          [0.807, 0.019, 0.02, 0.41, s * 0.086],
          [0.812, 0.007, 0.011, 0.413, s * 0.087],
        ]
      : [
          [0.686, 0.021, 0.031, 0.366, s * 0.057],
          [0.721, 0.037, 0.033, 0.371, s * 0.069],
          [0.756, 0.038, 0.026, 0.369, s * 0.079],
          [0.797, 0.03, 0.021, 0.362, s * 0.085],
          [0.839, 0.021, 0.014, 0.36, s * 0.092],
          [0.859, 0.012, 0.01, 0.356, s * 0.096],
          [0.877, 0.002, 0.003, 0.352, s * 0.099],
        ]
    B.shell(rows, tan, 2, n, (x, y, z, a, j, c, v) => [x, y, z + (c > 0 ? 0.86 * rows[j][2] * v * v : 0)])
    if (tip) {
      B.shell(
        [
          [0.773, 0.005, 0.005, 0.442, s * 0.104],
          [0.782, 0.016, 0.011, 0.44, s * 0.099],
          [0.794, 0.027, 0.014, 0.426, s * 0.089],
          [0.809, 0.021, 0.013, 0.418, s * 0.086],
          [0.813, 0.011, 0.006, 0.414, s * 0.086],
        ],
        tan,
        2,
        n,
      )
    } else if (B.level) {
      B.shell(
        [
          [0.738, 0.013, 0.005, 0.404, s * 0.076],
          [0.76, 0.024, 0.007, 0.394, s * 0.083],
          [0.8, 0.019, 0.004, 0.383, s * 0.083],
          [0.83, 0.011, 0.003, 0.376, s * 0.091],
          [0.852, 0.002, 0.001, 0.367, s * 0.096],
        ],
        0x744e46,
        10,
        n,
      )
    }
  }
}
function feather(B, shape) {
  const points = brush.map((p) => new T.Vector3(...p))
  const curve = new T.CatmullRomCurve3(points)
  const n = [7, 10, 16][B.level]
  const count = [10, 15, 30][B.level]
  const p = new T.Vector3(),
    t = new T.Vector3(),
    up = new T.Vector3()
  const base = B.nodes.length
  for (let j = 0; j <= count; j++) {
    const h = j / count
    const k = h * 5,
      id = min(4, floor(k))
    B.joint = 8 + id
    curve.getPoint(h, p)
    curve.getTangent(h, t)
    up.set(0, -t.z, t.y)
    const plume = sin(PI * h)
    const d = [0.045, 0.038, 0.033][shape]
    const radius = (0.032 * (1 - h) + plume * d * 0.599 + 0.0011) * (1 - 0.38 * smooth(0.91, 1, h))
    for (let i = 0; i < n; i++) {
      const angle = (i * PI * 2) / n
      const w = radius * sin(angle)
      const v = radius * cos(angle) - plume * d * (1 - cos(angle)) * 0.544
      B.vertex(w, p.y + v * up.y, p.z + v * up.z, tan, 3)
      if (!j) continue
      const cur = base + j * n + i,
        next = base + j * n + ((i + 1) % n)
      B.index.push(cur - n, next - n, cur, cur, next - n, next)
    }
  }
}

function face(B, s) {
  const close = B.level === 2,
    n = [6, 10, 17][B.level]
  B.joint = 3
  B.rest(s * 0.044, 0.7068, 0.4684, 0, s * 0.53, -s * 0.044)
  B.ellipse(0, -0.0007, 0.0008, 0.01485, 0.0084, 0.00356, 0x38261c, 5, n)
  const eye = close ? 16 : B.level ? 9 : 6
  const rows = close ? 10 : B.level ? 6 : 3
  const pecan = 0x76472a,
    deep = 0x271612
  function lid(t) {
    const arch = sin(t * PI)
    const y = 0.00031 - 0.00048 * cos(t * PI)
    return {
      x: s * (t - 0.5) * 0.0264,
      depth: 0.00047 + 0.00459 * arch,
      top: y + 0.00668 * arch,
      bottom: y - 0.00625 * arch,
    }
  }
  for (let j = 0; j <= eye; j++) {
    const { x, depth, top, bottom } = lid(j / eye)
    for (let i = 0; i <= rows; i++) {
      const y = mix(bottom, top, i / rows)
      const z = depth + 0.00157 * (1 - ((i / rows) * 2 - 1) ** 2)
      const r = hypot(x + 0.00168 * s, y)
      const q = B.vertex(
        x,
        y,
        z,
        r < 0.00458 ? 0x100d0c : r < 0.00747 ? pecan : deep,
        6,
        1 - (0.273 * i) / rows,
      )
      if (i && j) {
        const l = q - rows - 1
        if (s > 0) B.index.push(l - 1, q - 1, l, l, q - 1, q)
        else B.index.push(l - 1, l, q - 1, l, q, q - 1)
      }
    }
  }
  if (B.level) {
    B.ellipse(-0.0032, 0.00267, 0.00658, 0.00198, 0.00103, 0.00046, 0xf5f4e8, 8, 8, 4)
    B.ellipse(0.00197, 0.00226, 0.00656, 0.00102, 0.00081, 0.00038, 0xb8aa96, 8, 6, 3)
  }
  if (close) {
    for (let sign of [-1, 1]) {
      let prev
      for (let i = 0; i <= 12; i++) {
        const { x, depth, top, bottom } = lid(i / 12)
        const u = [x, sign > 0 ? top : bottom, depth - 0.00026]
        if (i > 0) B.beam(prev, u, sign > 0 ? 0.00122 : 0.000794, 0.00098, 0x24180e, 5, 5)
        prev = u
      }
    }
    for (let j = 0; j < 6; j++) {
      const { x, depth, top } = lid(0.614 + j * 0.049)
      B.beam(
        [x, top, depth],
        [x + s * 0.00181, top + 0.00174, depth + 0.00272],
        0.00017,
        0.00018,
        ebony,
        5,
        3,
      )
    }
  }
  B.rest()
}
function flews(B, shape) {
  const n = [6, 11, 19][B.level]
  const full = shape === 0
  const low = full ? 0 : 0.005
  B.joint = 3
  B.rest(0, 0, 0, PI / 2)
  for (let s of sides) {
    const sections = [
      [0.43, 0.009, 0.011, -0.643, 0.035 * s],
      [0.45, 0.012, 0.017, -0.641, 0.041 * s],
      [0.477, 0.017, 0.018, -0.64, 0.039 * s],
      [0.506, 0.019, 0.019, -0.639, 0.031 * s],
      [0.534, 0.022, 0.022, -0.64, 0.023 * s],
      [0.559, 0.023, 0.026, -0.64, 0.019 * s],
      [0.572, 0.019, 0.023, -0.641, 0.016 * s],
      [0.581, 0.015, 0.019, -0.641, 0.011 * s],
      [0.587, 0.011, 0.014, -0.641, 0.009 * s],
      [0.591, 0.002, 0.006, -0.643, 0.006 * s],
    ]
    const base = B.nodes.length
    B.shell(sections, tan, 21, n, (x, y, z, a, j) => [
      x,
      y,
      z - 0.0024 * abs(cos(a)) - 0.0045 * abs(sin(a)) - low,
    ])
    for (let i = base; i < B.nodes.length; i++) B.tint[i * 4] = 0.5 + 0.5 * cos((PI * 2 * (i - base)) / n)
  }
  B.rest()
}
function mouth(B, shape) {
  const close = B.level === 2
  const n = [6, 10, 18][B.level]
  B.joint = 3
  B.shell(
    [
      [0.644, 0.001, 0.003, 0.58],
      [0.649, 0.011, 0.009, 0.587],
      [0.658, 0.023, 0.015, 0.587],
      [0.67, 0.027, 0.017, 0.585],
      [0.677, 0.0263, 0.018, 0.584],
      [0.684, 0.022, 0.015, 0.58],
      [0.688, 0.013, 0.011, 0.579],
      [0.689, 0.001, 0.001, 0.579],
    ],
    0x251e1e,
    12,
    n,
  )
  for (let s of sides) {
    B.rest(s * 0.013, 0.668, 0.598, -0.04, s * 0.244, s * 0.31)
    B.ellipse(0, 0, 0, 0.0076, 0.00468, 0.0029, 0x0b0909, 14, n, 6)
    if (close) B.beam([0.003 * s, -0.003, 0], [0.012 * s, -0.0032, -0.004], 0.00124, 0.00127, 0x100d0e, 14)
    B.rest()
  }
  B.beam([0, 0.655, 0.6005], [0, 0.683, 0.596], 0.00081, 0.00101, ebony, 14)
  // The back of each cheek remains attached to the skull when
  // the jaw drops. The gums are anchored to the jaw instead.
  // Soft cheek folds bridge the hinge. The upper rim follows the
  // skull and the lower edge opens with the jaw, keeping the mouth
  // closed at the back even during the widest pant.
  B.rest(0, 0.623, 0, PI * 0.5)
  B.shell(
    [
      [0.412, 0.033, 0.013, -0.005, 0, 0.55],
      [0.432, 0.037, 0.015, -0.003, 0, 0.68],
      [0.446, 0.04, 0.016, 0, 0, 0.649],
      [0.457, 0.041, 0.017, 0, 0, 0.62],
      [0.474, 0.039, 0.017, 0.001, 0, 0.672],
      [0.49, 0.035, 0.016, 0.001, 0, 0.64],
      [0.508, 0.032, 0.016, 0.001, 0, 0.63],
      [0.521, 0.03, 0.015, 0.002, 0, 0.673],
      [0.532, 0.024, 0.014, 0.003, 0, 0.56],
      [0.537, 0.016, 0.012, 0.006, 0, 0.598],
      [0.539, 0.004, 0.003, 0.011, 0, 0.731],
    ],
    lining,
    22,
    n,
    (x, y, z) => [
      x,
      y -
        Math.max(0, 0.51 - y) * smooth(-0.006, 0.014, z) * 0.118 -
        smooth(0.493, 0.539, y) * (0.008 + 0.64 * z),
      z,
    ],
  )
  B.rest()
  B.ellipse(0, 0.635, 0.525, 0.036, 0.0068, 0.044, ebony, 19, n)
  flews(B, shape)
  for (let s of sides) {
    B.rest(0.035 * s, 0.633, 0.514, -0.041, -s * 0.114, 0.0)
    B.ellipse(0, 0, 0, 0.004, 0.0067, 0.042, 0x261e1a, 19, n, 5)
    B.rest()
    if (B.level > 0) {
      B.shell(
        [
          [0.612, 0.00036, 0.00042, 0.551, s * 0.0238],
          [0.616, 0.00246, 0.00267, 0.554, s * 0.0242],
          [0.623, 0.00414, 0.0041, 0.555, s * 0.0262],
          [0.633, 0.00468, 0.0067, 0.556, s * 0.025],
        ],
        0x9b7758,
        16,
        n,
      )
      if (close)
        for (let k = 0; k < 4; k++) {
          const x = s * (0.003 + k * 0.0056),
            z = 0.567 - k * 0.0011
          B.ellipse(x, 0.628, z - 0.002, 0.0034, 0.0032, 0.0036, 0xae9572, 16, 7, 4)
          B.ellipse(
            s * (0.0282 + 0.0016 * k),
            0.628,
            0.543 - 0.0091 * k,
            0.0023,
            0.003,
            0.004,
            0x7c6045,
            16,
            7,
            4,
          )
        }
    }
    // Split whisker pads.
    if (close)
      for (let k = 0; k < 7; k++) {
        const x = s * (0.0395 - 0.0024 * k),
          y = 0.644 + (k % 2) * 0.009,
          z = 0.519 + 0.0076 * k
        B.beam(
          [x, y, z],
          [
            x + s * (0.039 + 0.006 * cos(4.46 * k)),
            y - 0.009 + 0.008 * sin(5.3 * k),
            z + 0.016 + 0.0041 * k,
          ],
          0.00016,
          0.0002,
          0xad8967,
          17,
          3,
        )
      }
  }
  B.joint = 4
  // One curved mandible, including the soft dark rim. The lip
  // meets the cheek at the hinge and wraps under the tongue.
  B.rest(0, 0, 0, PI * 0.5)
  B.shell(
    [
      [0.394, 0.008, 0.007, -0.613],
      [0.407, 0.021, 0.016, -0.618],
      [0.429, 0.034, 0.02, -0.614],
      [0.452, 0.039, 0.021, -0.607],
      [0.47, 0.039, 0.021, -0.603],
      [0.494, 0.036, 0.021, -0.6],
      [0.512, 0.035, 0.02, -0.6],
      [0.53, 0.034, 0.019, -0.601],
      [0.544, 0.032, 0.018, -0.602],
      [0.554, 0.029, 0.016, -0.603],
      [0.564, 0.024, 0.013, -0.606],
      [0.571, 0.018, 0.009, -0.61],
      [0.574, 0.011, 0.006, -0.611],
      [0.576, 0.000016, 0.000021, -0.612],
    ],
    tan,
    18,
    n,
    (x, y, z, a, j, c) => {
      const high = smooth(-0.21, 0.84, -c)
      return [x * (1 + 0.09 * high), y, z + high * (0.003 - 0.004 * abs(sin(a)))]
    },
  )
  B.rest()
  B.ellipse(0, 0.615, 0.522, 0.028, 0.006, 0.043, 0x713a32, 20, n)
  if (close)
    for (let s of sides)
      for (let i = 0; i < 3; i++)
        B.ellipse(
          s * (0.0223 + 0.0007 * i),
          0.617,
          0.535 - 0.009 * i,
          0.0021,
          0.0032,
          0.004,
          0xcfab8a,
          16,
          7,
          4,
        )
  B.joint = 5
  // Swept tongue. A shallow central groove catches the light.
  B.rest(0, 0.6216, 0.49, PI * 0.5)
  B.shell(
    [
      [0.007, 0.015, 0.006, 0, 0, 0.38],
      [0.026, 0.024, 0.0065, 0, 0, 0.54],
      [0.041, 0.023, 0.0063, 0, 0, 0.63],
      [0.056, 0.022, 0.0056, 0, 0, 0.78],
      [0.066, 0.021, 0.0054, 0, 0, 0.85],
      [0.075, 0.0205, 0.0056, 0, 0, 0.88],
      [0.082, 0.021, 0.0057, 0, 0, 0.897],
      [0.09, 0.021, 0.0048],
      [0.096, 0.021, 0.0049],
      [0.104, 0.022, 0.0046],
      [0.109, 0.022, 0.0045],
      [0.114, 0.021, 0.0044],
      [0.119, 0.021, 0.0043],
      [0.125, 0.019, 0.004],
      [0.13, 0.0131, 0.0034],
      [0.133, 0.0084, 0.003],
      [0.134, 0.0004, 0.001],
    ],
    0xc16968,
    15,
    n,
    (x, y, z, a, j) => [x, y, z + 0.00158 * Math.exp(-x * x * 19244) * smooth(0, 3, j)],
  )
  B.rest()
}
function attachment(x, y, z, kind, id) {
  // Every triangle in the continuous hide may span two hinges.
  if (kind === 3) {
    let k = id - 8
    let u = clamp((z - brush[k][2]) / (brush[k + 1][2] - brush[k][2]))
    if (k === 0 && u < 0.5) return [8, 1, 0.5 - u, 0, 0]
    if (u < 0.5) return [id, id - 1, 0.5 - u, 0, 0]
    return [id, min(id + 1, 12), u - 0.5, 0, 0]
  }
  if (kind === 11 || kind === 13) return [id, 0, 0.191, 0, 0]
  if (kind === 22) return [4, 3, smooth(0.602, 0.632, y), 0, 0]
  if (kind === 18) {
    const follow = 1 - smooth(0.408, 0.49, z)
    return [4, 3, follow, 0, 0]
  }
  if (kind !== 1) return [id, 0, 0, 0, 0]
  const front = z > 0
  const k = (front ? 0 : 2) + (x > 0 ? 1 : 0)
  const j = legs + k * 4
  const [hip, knee, ankle, paw] = limbs[k]
  if (y < ankle[1] - 0.022) return [j + 2, j + 3, 1 - smooth(0.032, 0.079, y), 0, 0]
  if (y < knee[1] - 0.056) return [j + 1, j + 2, 1 - smooth(ankle[1] - 0.022, ankle[1] + 0.036, y), 0, 0]
  const width = smooth(0.023, 0.082, abs(x))
  const drift = abs(z - (front ? 0.2 : -0.228))
  const far = 1 - smooth(0.08, 0.147, drift)
  const loose = 1 - smooth(0.291, 0.494, y)
  const grip = width * far * (1 - smooth(0.419, 0.554, y))
  let share = mix(grip, 1, loose * far)
  const origin = front ? 0.246 : 0.233
  share *= smooth(
    0.014 + 0.009 * smooth(origin, 0.301, y),
    0.034 + 0.037 * smooth(origin - 0.031, 0.344, y),
    abs(x),
  )
  share *= smooth(0.062, 0.129, abs(z))
  if (share > 0.001 && abs(z) > 0.052) {
    const lower = 1 - smooth(knee[1] - 0.056, knee[1] + 0.047, y)
    if (lower < 0.0001) {
      const fade = front
        ? smooth(0.394, 0.608, y + 0.353 * (z - 0.227)) * smooth(0.081, 0.221, z)
        : smooth(-0.018, -0.204, z)
      return [j, 0, (1 - share) * (1 - fade), front ? 2 : 1, (1 - share) * fade]
    }
    return [j, front ? 0 : 1, 1 - share, j + 1, share * lower]
  }
  if (!front) return [0, 1, smooth(-0.018, -0.204, z), 0, 0]
  const chest = smooth(0.394, 0.608, y + 0.353 * (z - 0.227)) * smooth(0.081, 0.221, z)
  const snout = smooth(0.285, 0.404, z + 0.51 * (y - 0.643)) * smooth(0.53, 0.646, y)
  return [2, 0, (1 - chest) * (1 - snout), 3, snout]
}
function bind(B) {
  const g = B.finish()
  const skin = new Float32Array(B.nodes.length * 4)
  const index = g.attributes.joint
  const v = g.attributes.position
  for (let i = 0; i < B.nodes.length; i++) {
    const data = attachment(v.getX(i), v.getY(i), v.getZ(i), B.tint[i * 4 + 3], B.nodes[i])
    index.setX(i, data[0])
    for (let j = 0; j < 4; j++) skin[4 * i + j] = data[j + 1]
  }
  g.setAttribute('secondary', new T.BufferAttribute(skin, 4))
  return g
}
export function houndModel(shape = 0, level = 2) {
  const B = new Figure(level)
  skin(B, shape)
  for (let i = 0; i < 4; i++) paws(B, i % 2 ? 1 : -1, i)
  collar(B, shape)
  feather(B, shape)
  for (let s of sides) {
    earsAt(B, s, shape)
    face(B, s)
  }
  mouth(B, shape)
  const g = bind(B)
  return level === 2 ? guards(g, shape) : g
}
