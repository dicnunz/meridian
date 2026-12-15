// Parametric road vehicles. Body and glass are independent, reusable indexed
// surfaces. Local +Z points forward, the two axle centres are 2.88 m apart.
import * as T from 'three'
import { Figure } from './figure.js'
import { portrait } from './face.js'
const PI = Math.PI,
  tau = PI * 2,
  sin = Math.sin,
  cos = Math.cos,
  abs = Math.abs
const mix = (a, b, t) => a + (b - a) * t
function ease(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const steps = (n, a = 0, b = 1) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n))
const vector = (a, b, t) => a.map((v, i) => mix(v, b[i], t))
const sides = [-1, 1]
const white = 0xffffff,
  rubber = 0x1c1d20,
  soot = 0x101416,
  black = 0x14191d,
  silver = 0xb2b1a9
const shell = 50,
  glass = 51,
  tail = 52,
  metal = 53,
  head = 54,
  wheel = 55,
  tag = 56,
  amber = 57
export const lampHeight = (id) => 0.714 + ([1, 4].includes(id) ? 0.084 : id === 2 ? 0.039 : 0)
const specs = [
  // Width, beltline, roof, rear pane bottom/top, screen top/bottom, roof half width
  [0.954, 0.991, 1.573, -1.721, -1.012, 0.357, 1.266, 0.704], // saloon
  [0.998, 1.116, 1.776, -0.818, -0.657, 0.713, 1.286, 0.772], // pickup
  [0.967, 1.052, 1.703, -2.034, -1.732, 0.413, 1.277, 0.766], // touring
  [0.95, 0.962, 1.496, -1.987, -1.411, 0.218, 1.305, 0.675], // hatch
  [0.995, 1.099, 1.798, -2.019, -1.611, 0.607, 1.269, 0.774], // SUV
  [0.952, 0.942, 1.412, -2.002, -0.837, 0.231, 1.168, 0.654], // coupé
  [0.976, 1.049, 1.641, -1.784, -1.179, 0.399, 1.216, 0.715], // town car
  [0.987, 0.989, 1.478, -1.896, -0.956, 0.298, 1.194, 0.692], // fastback
]
export const autoColours = [
  0x8b2016, 0xded8c5, 0x707e86, 0x2d546f, 0x27332e, 0xbdb9ab, 0xbd8140, 0x26364d, 0x34353b, 0x86857e,
  0x234441, 0x232124, 0xbfc3c7, 0x64212d, 0x9a6951, 0xdedcda,
]
export class Panels {
  constructor() {
    this.positions = []
    this.uv = []
    this.tints = []
    this.index = []
    this.welds = []
  }
  // Shared rows provide smoothly interpolated highlights. Each separate
  // patch keeps a sharp outer boundary at seams, lamps and window gaskets.
  patch(horizontal, vertical, fn, colour = white, id = 0, loop = false) {
    const U = typeof horizontal === 'number' ? steps(horizontal) : horizontal
    const V = typeof vertical === 'number' ? steps(vertical) : vertical
    const r = (colour >> 16) / 255,
      g = ((colour >> 8) & 255) / 255,
      b = (colour & 255) / 255
    const start = this.positions.length / 3,
      n = U.length
    for (let j = 0; j < V.length; j++) {
      const row = start + j * n
      for (let i = 0; i < n; i++) {
        const point = fn(U[i], V[j])
        this.positions.push(point[0], point[1], point[2])
        this.tints.push(r, g, b, id)
        this.uv.push(i / (n - 1), j / (V.length - 1))
        if (i && j) {
          const k = row + i
          this.index.push(k - n - 1, k - n, k, k - n - 1, k, k - 1)
        }
      }
      if (loop) this.welds.push(row, row + n - 1)
    }
  }
  quad(a, b, c, d, colour, id = 0) {
    this.patch(1, 1, (x, y) => (y ? (x ? c : d) : x ? b : a), colour, id)
  }
  // A tapered band between two arbitrary points.
  rod(a, b, r, col, id = 0, n = 5, r2 = r) {
    const axis = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize()
    const right = new T.Vector3(0, 1, 0)
    if (abs(axis.y) > 0.942) right.set(1, 0, 0)
    right.cross(axis).normalize()
    const up = axis.clone().cross(right)
    this.patch(
      n,
      1,
      (u, v) => {
        const radius = v ? r2 : r,
          x = cos(tau * u) * radius,
          y = sin(tau * u) * radius,
          pt = v ? b : a
        return [
          pt[0] + right.x * x + up.x * y,
          pt[1] + right.y * x + up.y * y,
          pt[2] + right.z * x + up.z * y,
        ]
      },
      col,
      id,
      true,
    )
  }
  oval(x, y, z, w, h, d, col, id = 0, n = 9, m = 5) {
    this.patch(
      n,
      m,
      (u, v) => {
        const t = (v - 0.5) * (PI - 0.014),
          rad = cos(t),
          a = tau * u
        return [x + w * rad * cos(a), y + h * sin(t), z + d * rad * sin(a)]
      },
      col,
      id,
      true,
    )
  }
  bar(x, y, z, w, h, d, col, id = 0) {
    const ring = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]
    const p = (j, s) => [x + ring[j][0] * w * 0.5, y + h * s * 0.5, z + ring[j][1] * d * 0.5]
    for (let i = 0; i < 4; i++) {
      const k = (i + 1) % 4
      this.quad(p(i, -1), p(k, -1), p(k, 1), p(i, 1), col, id)
    }
    for (let s of sides) this.quad(p(0, s), p(1, s), p(2, s), p(3, s), col, id)
  }
  build() {
    if (!this.index.length) return null
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3))
    g.setAttribute('tint', new T.Float32BufferAttribute(this.tints, 4))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    g.setIndex(this.index)
    g.computeVertexNormals()
    const norm = g.attributes.normal
    const a = new T.Vector3(),
      b = new T.Vector3()
    for (let k = 0; k < this.welds.length; k += 2) {
      const i = this.welds[k],
        j = this.welds[k + 1]
      a.fromBufferAttribute(norm, i).add(b.fromBufferAttribute(norm, j)).normalize()
      norm.setXYZ(i, a.x, a.y, a.z)
      norm.setXYZ(j, a.x, a.y, a.z)
    }
    return g
  }
}
function tyre(B, s, e, w, variant, detail) {
  const z = e * 1.44,
    cap = w - 0.008,
    radius = variant === 4 || variant === 1 ? 0.211 : 0.239
  const point = (a, r, p) => [s * (cap + p), 0.37 + r * cos(a), z + r * sin(a)]
  function turn(section, colour, n) {
    B.patch(
      n,
      section.map((_, j) => j),
      (u, j) => point(u * tau, ...section[j]),
      colour,
      wheel,
      true,
    )
  }
  const N = detail ? 27 : 11
  turn(
    detail
      ? [
          [0.227, -0.224],
          [0.316, -0.233],
          [0.352, -0.211],
          [0.369, -0.185],
          [0.37, -0.056],
          [0.352, -0.019],
          [0.309, -0.006],
          [radius + 0.013, -0.01],
          [radius, -0.02],
        ]
      : [
          [0.284, -0.219],
          [0.37, -0.184],
          [0.366, -0.027],
          [0.329, -0.005],
          [radius, -0.01],
        ],
    rubber,
    N,
  )
  turn(
    [
      [radius + 0.003, -0.014],
      [radius, -0.005],
      [radius - 0.015, -0.002],
      [radius - 0.023, -0.017],
    ],
    0x989b9c,
    N,
  )
  turn(
    [
      [radius, -0.049],
      [0.001, -0.049],
    ],
    0x47494c,
    detail ? 20 : 10,
  )
  if (!detail) {
    for (let i = 0; i < 6; i++) {
      let a = (i * tau) / 6
      B.quad(
        point(a - 0.31, 0.028, -0.009),
        point(a - 0.085, radius - 0.009, -0.013),
        point(a + 0.21, radius - 0.009, -0.012),
        point(a + 0.31, 0.028, -0.008),
        silver,
        wheel,
      )
    }
    return
  }
  turn(
    [
      [0.261, -0.008],
      [0.269, -0.003],
      [0.273, -0.008],
    ],
    0x27282a,
    N,
  )
  turn(
    [
      [radius * 0.821, -0.039],
      [radius * 0.736, -0.039],
      [0.075, -0.041],
    ],
    0x727477,
    21,
  )
  const spokes = [6, 5, 8, 6, 5, 7, 10, 5][variant]
  const double = variant === 5 || variant === 7 || variant === 4
  for (let k = 0; k < spokes; k++) {
    const a = (k * tau) / spokes,
      span = double ? 0.089 : 0.151
    for (let t of double ? [-1, 1] : [0]) {
      const end = a + 0.13 * t + 0.038
      B.patch(
        [-1, 0, 1],
        [0.0, 0.314, 1],
        (u, v) => {
          const mid = mix(a + t * 0.04, end, v),
            f = mid + u * span * mix(1.56, 0.579, v)
          return point(
            f,
            mix(0.052, radius - 0.012, v),
            -0.021 + 0.019 * sin(v * PI) + 0.0065 * (1 - abs(u)),
          )
        },
        0xbdbcb7,
        wheel,
      )
    }
  }
  turn(
    [
      [0.076, -0.027],
      [0.064, 0.003],
      [0.052, 0.008],
      [0.002, 0.012],
    ],
    0xaaa9a6,
    14,
  )
  turn(
    [
      [0.031, 0.009],
      [0.026, 0.014],
      [0.001, 0.014],
    ],
    0x41444a,
    12,
  )
  for (let k = 0; k < 5; k++) {
    const a = (tau * k) / 5,
      h = 0.045
    B.quad(
      point(a - 0.158, h - 0.006, 0.012),
      point(a - 0.16, h + 0.007, 0.012),
      point(a + 0.16, h + 0.007, 0.012),
      point(a + 0.158, h - 0.006, 0.012),
      0x181a1e,
      wheel,
    )
  }
}

function ends(B, e, variant, edge, faceZ, detail, base) {
  const tip = e * 2.158
  const snub = variant === 1 || variant === 4
  const sport = variant === 5 || variant === 7
  const smooth = variant === 3 || variant === 7
  const coach = variant === 6
  const glassLine = lampHeight(variant)
  const span = detail ? 10 : 5
  // Exactly the same tessellation at the seams with fenders and bonnet.
  const profile = detail
    ? [0, 0.053, 0.215, 0.534, 0.713, 0.803, 0.884, 0.957, 1]
    : [0, 0.29, 0.741, 0.92, 1]
  B.patch(
    steps(detail ? 10 : 4, -1, 1),
    profile,
    (u, t) => {
      const [w, y] = edge(tip, t)
      const x = w * u
      return [x, y + 0.041 * (1 - u * u) * t ** 6, faceZ(e, x)]
    },
    white,
    shell,
  )
  // A radiused strip conforms to the underlying convex bumper.
  function strip(x, w, y, b, layer, col, id = 0, n = span, slant = 0, tip = 0) {
    const round = detail && b > 0.083
    B.patch(
      n,
      round ? [0, 0.094, 0.211, 0.788, 0.92, 1] : [0, 1],
      (u, v) => {
        const trim = round
          ? Math.min(0.081, w * 0.16, b * 0.398) * (1 - ease(0.0, 0.22, Math.min(v, 1 - v)))
          : 0
        const local = u * 2 - 1,
          f = x + local * (w + v * tip - trim) * 0.5
        return [f, y + b * (v - 0.5) + local * slant, e * (abs(faceZ(e, f)) + layer)]
      },
      col,
      id,
    )
  }
  strip(0, 1.51, base + 0.043, 0.074, 0.017, 0x202328, 0, span, 0, 0.045)
  const nose = e > 0,
    up = glassLine - 0.714
  if (nose) {
    const height = snub ? 0.321 : coach ? 0.242 : sport ? 0.121 : 0.189
    const centre = glassLine - 0.039
    const flare = snub ? 0.038 : coach ? 0.061 : -0.149
    const w = snub ? 0.819 : coach ? 0.752 : 0.9
    if (!smooth) {
      strip(0, w + 0.044, centre, height + 0.044, 0.015, 0xbabab7, metal, span, 0, flare)
      strip(0, w + 0.013, centre, height + 0.016, 0.021, soot, 0, span, 0, flare)
      if (detail) {
        if (coach || variant === 1) {
          for (let j = -10; j <= 10; j++)
            strip(0.035 * j, 0.009, centre, height - 0.021, 0.026, coach ? 0xa6a298 : 0x494d51, metal, 1)
          if (snub) strip(0, w + 0.012, centre, 0.035, 0.029, 0xbaafa2, metal)
        } else {
          const n = snub ? 4 : sport ? 3 : 5
          for (let j = 0; j < n; j++) {
            const v = (j + 0.5) / n
            strip(
              0,
              w - 0.023 + flare * v,
              centre + (v - 0.5) * height,
              snub ? 0.017 : 0.008,
              0.029,
              j === n - 1 || snub ? 0xaaa7a1 : 0x545962,
              metal,
            )
          }
        }
      }
    } else {
      strip(0, 1.32, glassLine + 0.001, 0.068, 0.019, 0x181c22, 0)
      strip(
        0,
        1.23,
        glassLine + 0.018,
        0.011,
        0.024,
        variant === 7 ? 0xd3f4f7 : 0xaaaaaa,
        variant === 7 ? head : metal,
      )
    }
    const lowWidth = sport ? 1.461 : variant === 3 ? 1.317 : snub ? 0.971 : 1.167
    const lower = sport ? 0.375 : 0.409
    strip(0, lowWidth, lower, sport ? 0.227 : 0.174, 0.016, 0x17191a, 0, span, 0, sport ? -0.207 : -0.097)
    if (detail) {
      for (let j = 0; j < 4; j++)
        strip(0, lowWidth - 0.084 - 0.022 * j, lower - 0.059 + 0.038 * j, 0.006, 0.024, 0x474649)
      if (sport) strip(0, 1.463, 0.257, 0.019, 0.018, 0x959697, metal)
    }
  } else {
    strip(0, 1.568, 0.621 + 0.46 * up, 0.013, 0.018, 0x8e8e8d, metal)
    if (sport || coach) {
      strip(0, 1.31, 0.738 + up, 0.093, 0.012, 0x391712)
      strip(0, 1.267, 0.761 + up, 0.021, 0.022, 0x9f1012, tail)
    }
    strip(0, 1.233, 0.448, 0.013, 0.018, 0x161a1b)
    if (snub) strip(0, 1.073, 0.921, 0.019, 0.018, 0x313332)
    if (sport) strip(0, 1.456, 0.931, 0.029, 0.023, 0x17191b)
  }
  const mark = nose ? glassLine - 0.026 : 0.741 + up
  if (detail) {
    const sigil = faceZ(e, 0) + e * 0.038
    B.oval(0, mark, sigil, 0.059, 0.041, 0.016, silver, metal, 13, 5)
    B.oval(0, mark, sigil + e * 0.011, 0.049, 0.034, 0.009, black, 0, 12, 5)
    B.rod(
      [-0.031, mark - 0.024, sigil + 0.023 * e],
      [0.031, mark + 0.024, sigil + 0.023 * e],
      0.006,
      0xd8d3c4,
      metal,
      5,
    )
  }
  const regY = nose ? (sport ? 0.438 : 0.482) : 0.529
  strip(0, 0.507, regY, 0.151, 0.044, black, 0, 4)
  B.patch(
    1,
    1,
    (u, v) => [e * (u - 0.5) * 0.477, regY + (v - 0.5) * 0.122, faceZ(e, 0) + 0.05 * e],
    0xf8f6d5,
    tag,
  )
  for (let s of sides) {
    const x = 0.619 * s,
      y = glassLine + (nose ? 0 : 0.017)
    const lean = s * (snub || coach ? 0.004 : sport ? 0.031 : nose ? 0.026 : 0.012)
    const lampH = snub ? 0.192 : sport ? 0.088 : 0.139
    const bulb = nose ? head : tail,
      colour = nose ? 0xc6d8e2 : 0xbc1417
    if ((coach || variant === 3) && nose) {
      const set = coach ? [-0.082, 0.072] : [0]
      for (const u of set) {
        const sx = x + s * u,
          sz = faceZ(e, sx),
          r = coach ? 0.083 : 0.114
        B.oval(sx, y - 0.018, sz + 0.008, r, r, 0.046, 0xb2b2b2, metal, 12, 6)
        B.oval(sx, y - 0.018, sz + 0.028, r * 0.93, r * 0.88, 0.042, 0x181d21, 0, 12, 6)
        B.oval(sx, y - 0.018, sz + 0.04, r * 0.72, r * 0.71, 0.039, 0xa8b9bc, head, 12, 6)
      }
      strip(x + 0.153 * s, 0.042, y + 0.01, 0.081, 0.036, 0xf09024, amber, 2)
    } else if (!nose && variant === 5) {
      for (let u of [-0.088, 0.088]) {
        const sx = x + u,
          sz = faceZ(e, sx)
        B.oval(sx, y, sz - 0.015, 0.087, 0.089, 0.049, 0x351616, 0, 12, 5)
        B.oval(sx, y, sz - 0.031, 0.072, 0.072, 0.043, colour, tail, 12, 6)
        B.oval(sx, y, sz - 0.049, 0.043, 0.043, 0.031, 0x531d18, 0, 12, 5)
      }
    } else {
      strip(x, 0.393, y, lampH + 0.023, 0.022, black, 0, 5, lean)
      strip(x, 0.371, y, lampH - 0.008, 0.027, nose ? 0x4b535a : 0x661515, 0, 5, lean)
      strip(x, 0.339, y + lampH * 0.223, lampH * 0.228, 0.032, colour, bulb, 5, lean)
      if (detail) {
        strip(
          x,
          0.328,
          y - lampH * 0.226,
          lampH * 0.174,
          0.032,
          nose ? 0x636e74 : 0x981416,
          nose ? metal : tail,
          5,
          lean,
        )
        strip(x + 0.155 * s, 0.023, y + 0.007, lampH * 0.66, 0.036, 0xf09821, amber, 2, lean * 0.166)
        if (snub) strip(x, 0.312, y, 0.017, 0.034, 0xc3c2bf, metal, 4)
        if (nose) {
          for (let u of sport ? [-0.114, -0.052, 0.01, 0.072] : [-0.067, 0.061]) {
            const xx = x + u * s
            B.oval(
              xx,
              y - 0.018 + u * 0.12,
              faceZ(e, xx) + 0.036,
              sport ? 0.023 : 0.041,
              sport ? 0.014 : 0.031,
              0.012,
              0xbccdd1,
              head,
              9,
              4,
            )
          }
        }
      }
    }
    if (detail) {
      if (!sport || !nose) {
        strip(x + 0.065 * s, 0.203, 0.427, 0.095, 0.022, black, 0, 3, 0.011 * s, 0.016)
        strip(
          x + 0.065 * s,
          0.158,
          0.429,
          0.032,
          0.027,
          nose ? 0x8b8d8e : 0x861716,
          nose ? metal : tail,
          3,
          0.011 * s,
        )
      }
      if (!nose && variant !== 3) {
        const exhaust = 0.607 * s,
          p = faceZ(e, exhaust) - 0.032
        B.oval(exhaust, 0.277, p, 0.101, 0.048, 0.026, silver, metal, 9, 4)
        B.oval(exhaust, 0.277, p - 0.013, 0.088, 0.038, 0.023, 0x0d1013, 0, 9, 4)
      }
    }
  }
}
export function makeAuto(variant, tier, parked = false) {
  const B = new Panels(),
    G = new Panels()
  const [width, belt, height, rear, back, front, nose, top] = specs[variant]
  const detail = tier === 2,
    far = tier === 0
  const utility = variant === 1,
    high = utility || variant === 4,
    wagon = variant === 2 || variant === 3 || variant === 4
  const span = detail ? 12 : 5
  const base = high ? 0.248 : 0.189
  const deck = (z) => belt - 0.018 * z - 0.108 * ease(1.14, 2.24, z) - 0.045 * ease(1.91, 2.18, -z)
  const faceZ = (e, x) => e * (2.281 - 0.123 * (x / 0.831) ** 2)
  const widthAt = (z) =>
    width + 0.021 * Math.exp(-((abs(z) - 1.44) ** 2) * 16) - 0.112 * ease(1.923, 2.207, abs(z))
  const offset = (z) => abs(abs(z) - 1.44)
  function arch(z) {
    let a = offset(z)
    return a > 0.43
      ? base
      : a > 0.42
        ? mix(0.37, base, (a - 0.42) * 100)
        : 0.37 + Math.sqrt(Math.max(0, 0.42 ** 2 - a * a))
  }
  function edge(z, t) {
    const deckY = deck(z),
      low = arch(z),
      y = mix(low, deckY, t)
    const flare = 1 - ease(0.0, 0.143, y - base)
    const m = 1 - ease(0.014, 0.135, deckY - y)
    const w = widthAt(z) - 0.041 * flare - 0.073 * m + 0.008 * sin(t * PI * 1.87)
    return [w, y]
  }
  function curve(x, y, z) {
    const s = Math.sign(z)
    return [x, y, mix(z, faceZ(s, x), ease(1.94, 2.158, abs(z)))]
  }
  function side(s, z, t, bias = 0) {
    const [w, y] = edge(z, t)
    return curve(s * (w + bias), y, z)
  }
  function bonnet(z, u, h = 0) {
    const x = edge(z, 1)[0] * u
    return curve(x, deck(z) + 0.041 * (1 - u * u) + h, z)
  }
  const frontLine = steps(detail ? 9 : 4).map((u) => 1.44 - 0.42 * cos(u * PI))
  const half = [0, 0.469, 0.977, 1.01, ...frontLine, 1.87, 1.92, 2.031, 2.106, 2.158]
  const rings = half
    .slice(1)
    .reverse()
    .map((z) => -z)
    .concat(half)
  // Longitudinal skin with cutouts for the four actual wheel wells.
  for (let s of sides) {
    if (far) {
      B.patch(
        [-2.156, -1.59, 1.54, 2.156],
        [0.0, 0.64, 1],
        (z, t) => [s * widthAt(z), mix(base, deck(z), t), z],
        white,
        49,
      )
    } else {
      B.patch(
        rings,
        detail ? [0, 0.053, 0.215, 0.534, 0.713, 0.803, 0.884, 0.957, 1] : [0, 0.29, 0.741, 0.92, 1],
        (z, t) => side(s, z, t),
        white,
        shell,
      )
      B.patch([-0.992, -0.638, 0, 0.627, 0.992], 1, (z, v) => side(s, z, 0.094 * v, 0.006), 0x252a2c)
      for (let e of sides) {
        const lip = [1.01, ...frontLine, 1.87].map((u) => e * u)
        B.patch(
          lip,
          1,
          (z, u) => {
            const [x, y, r] = side(s, z, 0)
            return [u ? x : s * (width - 0.334), y, r]
          },
          rubber,
        )
        B.patch(lip, 1, (z, u) => [s * (width - 0.316), mix(base - 0.09, arch(z), u), z], soot)
        if (detail) {
          B.patch(
            lip,
            1,
            (z, v) => {
              let t = 0.5 * (z / e - 1.44)
              const dz = t * (high ? 0.131 : 0.059) * v
              const y = arch(z) + (high ? 0.026 : 0.011) * Math.sqrt(Math.max(0.0, 1 - (t / 0.22) ** 2)) * v
              let lateral = widthAt(z + e * dz) + 0.003 - (1 - ease(0.0, 0.143, y - base)) * 0.041
              return [s * lateral, y, z + e * dz]
            },
            high ? 0x21242a : 0xdfdfdf,
            high ? 0 : shell,
          )
        }
        tyre(B, s, e, width, variant, detail)
      }
    }
  }
  B.quad([-width, base, -2.12], [width, base, -2.12], [width, base, 2.12], [-width, base, 2.12], rubber)
  const sections = far ? [-2.158, rear, nose, 2.158] : [...rings, rear, nose].sort((a, b) => a - b)
  for (const [l, r, m, c] of [
    [-2.158, rear, shell, white],
    [rear, nose, 0, black],
    [nose, 2.158, shell, white],
  ]) {
    const f = sections.filter((z) => z >= l && z <= r)
    B.patch(f, steps(far ? 1 : detail ? 10 : 4, -1, 1), bonnet, c, far && m === shell ? 49 : m)
  }
  for (let e of sides) {
    if (far) {
      B.patch(1, 1, (u, v) => [(u - 0.5) * 1.762, mix(base, deck(e * 2.158), v), 2.158 * e], white, 49)
      for (let s of sides) {
        B.quad(
          [s * 0.431, 0.638, 2.173 * e],
          [s * 0.819, 0.638, 2.173 * e],
          [s * 0.819, 0.788, 2.173 * e],
          [s * 0.431, 0.788, 2.173 * e],
          e === 1 ? 0xdbe9ef : 0xa32921,
          e === 1 ? head : tail,
        )
        B.bar(s * 0.829, 0.337, e * 1.44, 0.273, 0.664, 0.629, rubber)
      }
    } else ends(B, e, variant, edge, faceZ, detail, base)
  }
  const roofY = height - 0.057
  function windshield(e, u, v, bias = 0) {
    const bodyZ = e > 0 ? nose : rear,
      roofZ = e > 0 ? front : back
    const w = edge(bodyZ, 1)[0]
    const across = 1 - u * u
    const bow = high ? 0.034 : 0.071
    const x = u * (mix(w, top, v) + 0.032 * sin(PI * v))
    const y =
      mix(deck(bodyZ) + 0.041 * across, roofY + 0.035 * across, v) +
      0.047 * sin(v * PI) * (0.831 + 0.169 * across)
    const z = mix(bodyZ, roofZ, v) + e * (across * bow * (0.75 - 0.544 * v) + 0.057 * sin(v * PI) + bias)
    return [x, y, z]
  }
  function sideWindow(s, t, v, bias = 0) {
    const [x, y, z] = vector(windshield(-1, s, v), windshield(1, s, v), t)
    const later = sin(t * PI)
    const lower = (deck(z) - y) * Math.max(0, 1 - v * 2.1)
    return [x + s * (bias + 0.026 * later), y + lower + 0.024 * later * v, z]
  }
  function roof(u, t) {
    const [x, y, z] = vector(windshield(-1, u, 1), windshield(1, u, 1), t)
    return [x + 0.026 * sin(t * PI) * u, y + sin(t * PI) * (0.024 + 0.012 * (1 - u * u)), z]
  }
  B.patch(steps(far ? 1 : detail ? 10 : 5, -1, 1), far ? 1 : detail ? 5 : 2, roof, white, far ? 49 : shell)
  const frameCuts = far ? [0, 1] : [0, 0.065, ...steps(detail ? 5 : 2, 0.083, 0.923), 0.927, 1]
  for (let e of sides) {
    const panel = (u, v) => windshield(e, u, v)
    const shade = e < 0 ? 0x1d292f : 0x2d383c
    if (far) {
      B.patch([-1, 1], 1, panel, shade)
    } else {
      for (let [u, k] of [
        [-1, -0.924],
        [0.924, 1],
      ]) {
        B.patch([u, k], frameCuts, panel, white, shell)
      }
      B.patch(steps(span, -0.924, 0.924), [0, 0.065], panel, black)
      B.patch(steps(span, -0.924, 0.924), [0.927, 1], panel, white, shell)
      const window = (u, v) => windshield(e, u, v, 0.0007)
      // Continuous pillars hide the junction of the side and front panes.
      if (detail) {
        for (let s of sides) {
          const line = steps(8, 0.01, 0.989).map((v) => windshield(e, s, v))
          for (let k = 1; k < line.length; k++) B.rod(line[k - 1], line[k], 0.014, white, shell, 6)
        }
      }
      const frame = detail ? G : B
      frame.patch(steps(span, -0.924, 0.924), steps(detail ? 5 : 2, 0.065, 0.927), window, shade, glass)
      if (detail) {
        for (const v of [0.055, 0.919]) {
          B.patch(
            steps(span, -0.924, 0.924),
            [v, v + 0.028],
            (u, w) => windshield(e, u, w, 0.005),
            0x171b1e,
          )
        }
        for (let s of sides) {
          B.patch(
            [0.912 * s, 0.934 * s],
            steps(5, 0.061, 0.933),
            (u, v) => windshield(e, u, v, 0.004),
            rubber,
          )
        }
        if (e > 0) {
          for (let j of [-0.491, 0.306]) {
            const blade = (u, v) =>
              windshield(e, j + (u - 0.5) * 0.628, 0.097 + 0.025 * u + v * 0.023, 0.008)
            B.patch(5, 1, blade, black)
            B.rod(windshield(e, j - 0.284, 0.032, 0.009), windshield(e, j, 0.126, 0.024), 0.008, black)
          }
        } else if (!utility) {
          const pos = windshield(-1, 0, 0.121, -0.015)
          B.bar(0, pos[1], pos[2], 0.351, 0.021, 0.033, 0xc42417, tail)
        }
      }
    }
  }
  const middle = utility ? 0.12 : variant === 5 ? 0.39 : variant === 7 ? 0.44 : 0.485
  for (let s of sides) {
    const pane = (u, v) => sideWindow(s, u, v)
    if (far) B.patch(1, 1, pane, 0x1f2f36)
    else {
      const wind = detail ? G : B
      const windT = steps(detail ? 5 : 2, 0.083, 0.923)
      const clear = (l, r) => wind.patch(steps(detail ? 6 : 3, l, r), windT, pane, 0x25313a, glass)
      const trim = (l, r, c, id) => B.patch([l, r], windT, pane, c, id)
      const post = utility ? 0.037 : variant === 4 ? 0.126 : wagon ? 0.106 : 0.074
      trim(0, post, white, shell)
      trim(0.964, 1, white, shell)
      if (utility) {
        clear(post, 0.964)
      } else {
        trim(middle - 0.021, middle + 0.021, black, 0)
        clear(post, middle - 0.021)
        clear(middle + 0.021, 0.964)
      }
      if (wagon) {
        B.patch([0.264, 0.288], windT, (u, v) => sideWindow(s, u, v, 0.009), black)
      }
      B.patch(span, [0, 0.083], pane, white, shell)
      B.patch(span, [0.923, 1], pane, white, shell)
      if (detail) {
        for (let [v, col, id] of [
          [0.062, silver, metal],
          [0.919, black, 0],
        ]) {
          B.patch(span, [v, v + 0.024], (t, v) => sideWindow(s, t, v, 0.005), col, id)
        }
        for (let u of [post, 0.964]) {
          B.patch([u - 0.009, u + 0.009], windT, (t, v) => sideWindow(s, t, v, 0.006), 0x14171b)
        }
      }
      // Mirrors are in front of the driver and extend past the shoulder.
      const [fx, fy, fz] = sideWindow(s, 0.887, 0.123)
      const tip = width + 0.109
      B.rod([fx, fy, fz], [s * tip, fy + 0.027, fz], 0.027, black, 0, 6)
      B.oval(s * tip, fy + 0.046, fz, 0.141, 0.083, 0.092, white, shell, detail ? 10 : 6, detail ? 5 : 3)
      if (detail) {
        B.oval(s * tip, fy + 0.036, fz - 0.053, 0.131, 0.075, 0.058, black, 0, 10, 5)
        B.oval(s * tip, fy + 0.037, fz - 0.062, 0.113, 0.061, 0.057, 0x73818a, metal, 10, 5)
        B.rod(
          [s * (tip - 0.012), fy + 0.051, fz + 0.092],
          [s * (tip + 0.114), fy + 0.049, fz + 0.065],
          0.008,
          0xdbcdac,
        )
      }
      if (detail) {
        // Door gaps extend along the curved flank. Terminate the rear
        // door above the wheel on the taller four-door bodies.
        const twoDoors = utility || variant === 5
        for (let amount of twoDoors ? [0.164, 0.956] : [0.149, middle, 0.953]) {
          const z = sideWindow(s, amount, 0.0)[2]
          const topZ = z
          B.patch(
            1,
            [0.119, 0.223, 0.501, 0.718, 0.827, 0.931, 0.988, 1],
            (i, t) => {
              const a = mix(topZ, Math.min(0.94, Math.max(-0.951, topZ)), 1 - t) + 0.012 * (i - 0.5)
              return side(s, a, t, 0.006)
            },
            0x1e2021,
          )
        }
        const lock = (twoDoors ? 0.176 : middle) + 0.063
        for (let u of twoDoors ? [lock] : [0.236, lock]) {
          const z = sideWindow(s, u, 0)[2],
            q = offset(z) > 0.44 ? 0.871 : 0.674
          const [x, y] = side(s, z, q, 0.006)
          B.oval(x, y, z, 0.012, 0.029, 0.134, 0x282a2b, 0, 9, 4)
          B.oval(x + s * 0.019, y + 0.009, z, 0.027, 0.019, 0.114, silver, metal, 9, 4)
        }
        B.patch(
          [-0.931, -0.624, 0.276, 0.792, 0.927],
          [0.158, 0.177],
          (z, v) => side(s, z, v, 0.007),
          high ? black : 0x888783,
          high ? 0 : metal,
        )
        const crease = (z, u) => bonnet(z, s * (0.634 + 0.087 * (z - nose) + 0.018 * u), 0.005)
        B.patch(steps(7, nose + 0.017, 2.131), 1, crease, 0x939393, shell)
      }
    }
  }
  if (!far) {
    if (utility) {
      B.bar(0, belt + 0.003, -1.469, 1.676, 0.064, 1.323, black)
      for (let s of sides) B.bar(0.841 * s, belt + 0.039, -1.454, 0.081, 0.119, 1.417, 0xc2c2c2, shell)
      if (detail) {
        for (let j = -8; j <= 8; j++) B.bar(j * 0.089, belt + 0.048, -1.472, 0.041, 0.024, 1.162, 0x343636)
        B.bar(0, belt + 0.069, -2.129, 1.712, 0.045, 0.052, 0x242627)
      }
    }
    if (wagon && variant !== 3) {
      for (let s of sides) {
        for (let z of [back + 0.16, front - 0.146])
          B.bar(0.582 * s, height + 0.026, z, 0.075, 0.106, 0.124, black)
        B.rod(
          [0.582 * s, height + 0.073, back + 0.078],
          [0.582 * s, height + 0.073, front - 0.069],
          0.027,
          0x8f8e8a,
          metal,
          7,
        )
      }
    }
    if (detail && (variant === 6 || variant === 7 || variant === 4)) {
      B.patch(
        steps(9, -0.75, 0.75),
        steps(4, 0.371, 0.887),
        (u, v) => {
          const p = roof(u, v)
          p[1] += 0.008
          return p
        },
        0x141b20,
        glass,
      )
    }
  }
  if (detail) {
    // Cab interior is visible through the independently drawn tinted glass.
    const seatY = deck(0.031) + 0.047,
      seatZ = mix(back, front, utility ? 0.297 : 0.539)
    B.bar(0, deck(nose) - 0.015, nose - 0.27, 1.591, 0.165, 0.528, 0x22282a)
    for (let s of sides) {
      B.oval(0.396 * s, seatY + 0.016, seatZ - 0.094, 0.266, 0.21, 0.101, 0x313436, 0, 9, 5)
      B.oval(0.394 * s, seatY + 0.138, seatZ - 0.06, 0.134, 0.101, 0.077, 0x343337, 0, 9, 6)
      if (!utility) B.oval(0.426 * s, seatY + 0.041, back - 0.012, 0.132, 0.108, 0.071, 0x252824, 0, 9, 5)
    }
    const dy = height - 0.254
    const dz = seatZ + 0.155
    if (!parked) {
      const bodyY = dy - 0.212
      const jacket = variant % 2 ? 0x34414a : 0x533f36
      B.oval(0.391, bodyY, dz, 0.227, 0.191, 0.136, jacket, 0, 11, 5)
      const driver = new Figure(1)
      const skin = [0xaa795b, 0xc68b69, 0xe7ac88, 0x945c47, 0xb37452, 0xe6ae88, 0xc58d64, 0xb97f5d][variant]
      const hair = [0x18161a, 0x684431, 0x9f7347, 0x251c1e, 0x423127, 0x492f25, 0x8c7251, 0x433326][variant]
      portrait(driver, variant + 17, skin, hair, utility ? 0x5c3432 : null, variant % 2)
      const start = B.positions.length / 3
      for (let i = 0; i < driver.pos.length / 3; i++) {
        const x = driver.pos[3 * i],
          y = driver.pos[3 * i + 1],
          z = driver.pos[3 * i + 2]
        B.positions.push(0.393 + x, dy + y - 0.118, dz + 0.047 + z)
        B.tints.push(driver.tint[4 * i], driver.tint[4 * i + 1], driver.tint[4 * i + 2], 58)
        B.uv.push(0, 0)
      }
      for (let i of driver.index) B.index.push(start + i)
      B.rod([0.391, bodyY, dz + 0.009], [0.391, dy - 0.038, dz + 0.052], 0.056, skin, 0, 9)
      for (let s of sides) {
        B.rod(
          [0.391 + 0.19 * s, bodyY, dz],
          [0.391 + 0.131 * s, deck(0.433) + 0.064, dz + 0.354],
          0.063,
          jacket,
          0,
          7,
          0.043,
        )
        B.oval(0.391 + 0.131 * s, deck(0.433) + 0.072, dz + 0.407, 0.039, 0.047, 0.067, 0x875c4b, 0, 7, 4)
      }
    }
    B.patch(
      15,
      5,
      (u, v) => {
        let r = 0.182 + 0.017 * sin(v * tau),
          a = u * tau
        return [
          0.391 + r * cos(a),
          deck(0.433) + 0.038 + r * sin(a) * 0.83,
          dz + 0.408 + r * sin(a) * 0.493 + 0.018 * cos(v * tau),
        ]
      },
      black,
      0,
      true,
    )
    B.bar(0, height - 0.149, front + 0.038, 0.262, 0.063, 0.068, black)
    B.rod([0, height - 0.129, front + 0.038], [0, height - 0.024, front - 0.088], 0.016, 0x28282b)
  }
  return { body: B.build(), windows: G.build() }
}
