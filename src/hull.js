import * as T from 'three'
import { bandRings, collector } from './orbit.js'
import { hash, rng } from './land.js'
const { sin, cos, PI, hypot, abs, max } = Math
const tau = 2 * PI
const enamel = 0xcccdc5,
  paper = 0xe2dfcd,
  silver = 0xabaea9,
  titanium = 0x7d878c,
  carbon = 0x343b42
const gasket = 0x23282f,
  iron = 0x4e555b,
  vermilion = 0xc95c2c,
  ochre = 0xd59a4d,
  foil = 0xb49162
const ice = 0xb3eeff,
  warm = 0xffce88,
  warning = 0xee5d34,
  beryl = 0x377478,
  brass = 0x957052
const swatches = [enamel, titanium, silver, paper, silver, iron, enamel, foil, carbon]
export const paints = {
  enamel,
  paper,
  silver,
  titanium,
  carbon,
  gasket,
  iron,
  vermilion,
  ochre,
  foil,
  ice,
  warm,
  warning,
  beryl,
  brass,
}
const length = (p, q) => hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (a, r = 1) => {
  let k = r / max(0.000001, hypot(...a))
  return a.map((x) => x * k)
}
const X = [1, 0, 0],
  Y = [0, 1, 0],
  Z = [0, 0, 1]
export const radial = (a, r, z) => [r * cos(a), r * sin(a), z]

// One copy of a repeating sector is stored on the CPU. Each angular
// instance gets a distinct panel pattern in the metal shader.
export class Shipyard {
  constructor() {
    this.points = []
    this.ink = []
    this.uv = []
    this.indices = []
    this.origin()
  }
  origin(x = 0, y = 0, z = 0, A = X, B = Y, C = Z) {
    this.anchor = [x, y, z]
    this.axes = [A, B, C]
  }
  basis(a, r = 0, z = 0) {
    this.origin(r * cos(a), r * sin(a), z, [-sin(a), cos(a), 0], [cos(a), sin(a), 0], Z)
  }
  point(a, b, c) {
    const [x, y, z] = this.anchor,
      [p, q, r] = this.axes
    return [
      x + p[0] * a + q[0] * b + r[0] * c,
      y + p[1] * a + q[1] * b + r[1] * c,
      z + p[2] * a + q[2] * b + r[2] * c,
    ]
  }
  quad(a, b, c, d, rgb, kind = 0, u = length(a, b), v = length(a, d), shade = 1) {
    const first = this.points.length / 3
    for (const pos of [a, b, c, d]) {
      this.points.push(...pos)
      this.ink.push(
        (((rgb >> 16) & 255) * shade) / 255,
        (((rgb >> 8) & 255) * shade) / 255,
        ((rgb & 255) * shade) / 255,
        kind,
      )
    }
    this.uv.push(0, 0, u, 0, u, v, 0, v)
    this.indices.push(first, first + 1, first + 2, first, first + 2, first + 3)
  }
  panel(a, b, c, d, rgb, kind = 0, u = length(a, b), v = length(a, d), shade = 1) {
    this.quad(
      this.point(...a),
      this.point(...b),
      this.point(...c),
      this.point(...d),
      rgb,
      kind,
      u,
      v,
      shade,
    )
  }
  box(x, y, z, w, h, d, rgb, kind = 0) {
    const i = x - w * 0.5,
      j = x + w * 0.5,
      l = y - h * 0.5,
      m = y + h * 0.5,
      p = z - d * 0.5,
      q = z + d * 0.5
    const a = this.point(i, l, p),
      b = this.point(j, l, p),
      c = this.point(j, m, p),
      e = this.point(i, m, p)
    const f = this.point(i, l, q),
      g = this.point(j, l, q),
      s = this.point(j, m, q),
      t = this.point(i, m, q)
    this.quad(a, b, c, e, rgb, kind, w, h)
    this.quad(f, g, s, t, rgb, kind, w, h)
    this.quad(a, f, t, e, rgb, kind, d, h, 0.951)
    this.quad(b, g, s, c, rgb, kind, d, h, 0.951)
    this.quad(a, b, g, f, rgb, kind, w, d, 0.776)
    this.quad(e, c, s, t, rgb, kind, w, d)
  }
  beam(a, b, width, rgb, kind = 0, end = width) {
    const d = unit(b.map((x, i) => x - a[i]))
    const x = unit(cross(d, abs(d[1]) > 0.91 ? Z : Y)),
      y = cross(d, x)
    const edge = (p, i, r) =>
      this.point(...p.map((v, j) => v + (x[j] * [1, -1, -1, 1][i] + y[j] * [1, 1, -1, -1][i]) * r * 0.5))
    const from = [],
      to = []
    for (let i = 0; i < 4; i++) {
      from.push(edge(a, i, width))
      to.push(edge(b, i, end))
    }
    for (let i = 0; i < 4; i++) {
      let j = (i + 1) & 3
      this.quad(from[i], to[i], to[j], from[j], rgb, kind)
    }
    this.quad(...from, rgb, kind)
    this.quad(...to, rgb, kind)
  }
  turn(r, z, to, v, color, kind = 0, count = 256) {
    let p = radial(0, r, z),
      q = radial(0, to, v)
    for (let i = 1; i <= count; i++) {
      const a = (tau * i) / count
      const u = radial(a, r, z),
        w = radial(a, to, v)
      this.quad(p, u, w, q, color, kind)
      p = u
      q = w
    }
  }
  collar(z, r1, r2, depth, rgb, kind = 0, n = 256) {
    let lo = z - depth * 0.5,
      hi = z + depth * 0.5
    this.turn(r1, lo, r2, lo, rgb, kind, n)
    this.turn(r2, lo, r2, hi, rgb, kind, n)
    this.turn(r2, hi, r1, hi, rgb, kind, n)
  }
  geometry(n = 1, phase = 0) {
    const g = new T.InstancedBufferGeometry(),
      angles = []
    for (let i = 0; i < n; i++) {
      let a = (i * tau) / n + phase
      angles.push(cos(a), sin(a))
    }
    g.setIndex(this.indices)
    g.setAttribute('position', new T.Float32BufferAttribute(this.points, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    g.setAttribute('coating', new T.Float32BufferAttribute(this.ink, 4))
    g.setAttribute('bearing', new T.InstancedBufferAttribute(new Float32Array(angles), 2))
    g.instanceCount = n
    return g
  }
}

function drum(sparse) {
  const B = new Shipyard()
  const n = sparse ? 128 : 384
  B.turn(15.266, -50.005, 15.266, 50.005, enamel, 1, n)
  for (let i = -5; i <= 5; i++) {
    const v = 8.335 * i
    B.collar(v, 15.24, 15.384, 0.299, iron, 3, n)
    B.collar(v, 15.361, 15.451, 0.076, silver, 0, n)
  }
  for (let [z, w, r] of bandRings) {
    B.collar(z, 15.237, 15.57, w * 1.864, carbon, 3, n)
    B.collar(z, 15.563, r - 0.376, w * 1.004, titanium, 0, n)
    B.collar(z, r - 0.39, r - 0.124, w * 0.939, z === 0 ? enamel : silver, 3, n)
    for (let k of [-1, 1]) {
      const a = z + k * w * 0.982,
        b = z + k * w * 0.66,
        c = z + k * w * 0.493
      B.turn(15.33, a, r - 0.623, b, silver, 3, n)
      B.turn(r - 0.623, b, r - 0.199, c, enamel, 0, n)
      B.turn(r - 0.191, c, r - 0.117, z + k * w * 0.387, vermilion, 0, n)
      if (!sparse) {
        B.collar(b, 15.522, r - 0.494, 0.134, iron, 0, n)
        B.collar(z + 0.336 * w * k, r - 0.142, r - 0.081, 0.049, ochre, 0, n)
        B.collar(z + 0.273 * w * k, r - 0.143, r - 0.095, 0.029, carbon, 0, n)
      }
    }
    B.collar(z, r - 0.13, r - 0.062, w * 0.376, carbon, 3, n)
    if (!sparse) B.collar(z, r - 0.081, r - 0.043, 0.044, warm, 6, n)
  }
  for (let k of [-1, 1]) {
    // 16 structural spokes and the two circular girders are also seen
    // through the pressure windows from the habitat side.
    B.turn(0.01, k * 50, 14.93, k * 50, 0x7695b3, 2, n)
    B.collar(k * 50.057, 14.14, 15.53, 0.812, enamel, 0, n)
    B.collar(k * 50.174, 13.953, 14.16, 0.237, vermilion, 0, n)
    B.collar(k * 50.076, 10.251, 10.59, 0.336, enamel, 0, n)
    B.collar(k * 50.138, 10.149, 10.245, 0.291, carbon, 0, n)
    B.collar(k * 50.251, 14.49, 14.89, 0.545, iron, 3, n)
    B.collar(k * 49.081, 15.257, 15.743, 0.68, gasket, 3, n)
    if (!sparse) {
      for (let i = 0; i < 5; i++) B.collar(k * (48.72 + 0.166 * i), 15.67, 15.781, 0.041, titanium, 0, n)
      B.collar(k * 50.549, 14.58, 14.655, 0.036, ice, 6, n)
    }
  }
  return B.geometry()
}

function ribs(sparse) {
  const B = new Shipyard()
  B.basis(0)
  const random = rng(472311)
  // Double longitudinal stringers support the outer service galleries.
  for (let i = -5; i <= 5; i++) {
    const z = 8.335 * i,
      d = 8.236
    B.box(0, 15.412, z, 0.782, 0.493, d, titanium, 3)
    B.box(0.0, 15.764, z, 0.48, 0.224, d, enamel)
    B.box(-1.069, 15.412, z, 0.348, 0.357, d, iron, 3)
    for (let k of [-1, 1]) {
      B.box(k * 0.336, 15.677, z, 0.099, 0.146, d, paper)
      if (!sparse) {
        B.box(k * 0.583, 15.383, z, 0.141, 0.31, d, ochre)
        B.box(k * 0.732, 15.372, z, 0.071, 0.191, d, carbon)
        B.box(k * 0.183, 15.899, z, 0.018, 0.064, d, titanium)
      }
    }
    B.box(0, 15.883, z + 2.591, 0.638, 0.114, 0.291, vermilion)
    if (sparse) continue
    for (let j = 0; j <= 5; j++) {
      let v = z + (j - 2.5) * 1.36
      B.box(0, 15.93, v, 0.613, 0.112, 0.104, iron)
      B.box(-1.066, 15.622, v, 0.218, 0.071, 0.969, j % 2 ? 0x979d9d : beryl)
      B.box(0.0, 15.995, v, 0.323, 0.039, 0.042, j % 2 === 0 ? ice : warm, 6)
      B.box(1.09, 15.366, v, 0.352, 0.251, 1.347, swatches[Math.floor(random() * 9)])
      B.box(1.085, 15.517, v, 0.318, 0.132, 0.948, random() > 0.64 ? enamel : titanium, 3)
    }
  }
  for (let k of [-1, 1]) {
    B.box(0.0, 8.035, k * 50.147, 0.193, 12.067, 0.279, silver)
    B.box(0.0, 8.065, k * 50.288, 0.117, 12.047, 0.173, paper)
    B.box(0.0, 13.13, k * 50.288, 0.461, 1.794, 0.397, iron)
    B.box(0.0, 13.463, k * 50.476, 0.28, 1.266, 0.209, ochre)
    B.box(0, 14.72, k * 50.293, 0.753, 1.344, 0.544, silver)
    if (sparse) continue
    for (let i = 0; i < 11; i++) {
      B.box(0, 3.22 + i * 0.904, k * 50.399, 0.211, 0.088, 0.106, carbon)
      B.box(0.0, 3.22 + i * 0.904, k * 50.459, 0.057, 0.061, 0.04, warm, 6)
    }
    for (let s of [-1, 1]) {
      B.box(0.157 * s, 7.217, k * 50.136, 0.024, 10.916, 0.046, iron)
      B.beam([0.143 * s, 11.001, k * 50.21], [0.92 * s, 14.63, k * 50.16], 0.096, paper, 0, 0.271)
      B.box(0.198 * s, 14.316, k * 50.568, 0.122, 0.017, 0.013, warning, 7)
    }
  }
  return B.geometry(16)
}

function sectors(sparse) {
  const B = new Shipyard()
  const random = rng(24633)
  for (let [z, w, r] of bandRings) {
    B.basis(0)
    B.box(0, r - 0.197, z, 0.724, 0.346, w * 0.847, z === 0 ? paper : iron, 3)
    B.box(0.0, r - 0.013, z, 0.562, 0.027, 0.143, z === 0 ? warm : ice, 6)
    if (sparse) continue
    for (let k of [-1, 1]) {
      B.beam(
        [0, r - 0.176, z + w * 0.272 * k],
        [0, 15.42, z + (w * 1.33 + 0.287) * k],
        0.181,
        enamel,
        0,
        0.373,
      )
      B.box(0, r - 0.175, z + k * w * 0.321, 0.849, 0.306, 0.132, iron)
      B.box(-0.116, r - 0.017, z + k * w * 0.321, 0.107, 0.021, 0.071, warning, 7)
      B.box(1.21 * k, r - 0.091, z, 0.134, 0.064, w * 0.63, brass)
      B.box(0.458 * k, r - 0.154, z, 0.13, 0.236, w * 0.617, titanium)
    }
  }
  if (!sparse)
    for (let j = 0; j < 51; j++) {
      const z = -47.8 + j * 1.917
      const r = 15.274 + random() * 0.087
      B.basis(0.029 + random() * 0.073)
      const length = 0.69 + random() * 1.107
      let width = 0.327 + random() * 0.641,
        h = 0.148 + random() * 0.363
      B.box(0, r, z, width, h, length, swatches[Math.floor(random() * 9)])
      B.box(0, r + h * 0.5, z, width * 0.824, 0.043, length * 0.57, j % 2 ? iron : titanium, 3)
      if (j % 3 === 0) B.box(0.21, r + h * 0.515, z, 0.044, 0.05, length * 0.649, ochre)
    }
  return B.geometry(32)
}

function terminal(sparse) {
  const hull = new Shipyard(),
    trim = new Shipyard()
  let B = hull
  const n = sparse ? 54 : 128
  for (let s of [-1, 1]) {
    B = hull
    const rim = (z, r1, r2, w, col, type = 0) => B.collar(z * s, r1, r2, w, col, type, n)
    B.origin()
    B.turn(1.882, 49.94 * s, 3.513, 51.276 * s, iron, 3, n)
    B.turn(3.513, 51.276 * s, 3.513, 53.363 * s, titanium, 3, n)
    B.turn(3.513, 53.363 * s, 1.462, 54.84 * s, enamel, 0, n)
    B.turn(1.462, 54.81 * s, 1.214, 71.881 * s, titanium, 3, n)
    B.turn(1.214, 71.881 * s, 0.932, 72.011 * s, iron, 0, n)
    B.turn(0.932, 72.011 * s, 0.862, 72.491 * s, paper, 0, n)
    B.turn(0.862, 72.491 * s, 0, 72.491 * s, carbon, 0, n)
    rim(51.785, 2.4, 4.622, 1.029, carbon, 3)
    rim(53.117, 2.4, 4.021, 0.694, enamel)
    rim(52.492, 3.34, 3.79, 0.122, ochre)
    rim(51.789, 4.542, 4.727, 0.372, enamel)
    rim(54.183, 2.18, 2.651, 0.169, iron, 0)
    rim(54.931, 1.052, 1.517, 0.271, ochre, 3)
    for (let j = 0; j < 6; j++) {
      let v = 56.419 + j * 2.911
      rim(v, 1.09, 1.612, 0.583, j % 2 ? titanium : enamel, 3)
      if (!sparse) {
        rim(v + 0.166, 1.57, 1.718, 0.073, vermilion)
        rim(v - 0.044, 1.57, 1.648, 0.048, warm, 6)
      }
    }
    rim(71.598, 1.01, 1.64, 0.372, paper)
    rim(71.647, 1.574, 1.854, 0.104, vermilion)
    rim(72.383, 0, 0.984, 0.147, silver)
    rim(72.503, 0.43, 0.713, 0.057, titanium)
    rim(72.544, 0.486, 0.531, 0.042, ice, 6)
    B = trim
    B.basis(0)
    B.box(0, 1.328, 63.604 * s, 0.265, 0.314, 15.88, enamel)
    B.box(0, 3.783, 52.79 * s, 0.87, 0.916, 1.646, silver, 3)
    B.box(0, 4.186, 52.89 * s, 0.761, 0.267, 1.34, iron, 3)
    B.box(0, 4.327, 52.79 * s, 0.538, 0.21, 0.741, vermilion)
    B.box(0, 4.448, 52.06 * s, 0.629, 0.05, 0.081, ice, 6)
    B.box(0, 1.419, 70.65 * s, 0.586, 0.505, 1.06, carbon, 3)
    B.box(0, 1.693, 70.63 * s, 0.316, 0.073, 0.856, foil)
    if (!sparse)
      for (let j = 0; j < 21; j++) {
        let v = 55.816 + 0.683 * j
        B.box(0.09, 1.531, v * s, 0.084, 0.162, 0.176, j % 3 ? silver : ochre)
        B.box(-0.083, 1.594, v * s, 0.043, 0.071, 0.093, j % 3 ? ice : warning, j % 3 ? 6 : 7)
      }
  }
  return [hull.geometry(), trim.geometry(12)]
}

function sails(sparse) {
  const B = new Shipyard()
  B.basis(collector)
  for (const s of [-1, 1]) {
    let z = 63.259 * s
    B.box(0, 17.281, z, 0.944, 34.552, 1.253, iron, 3)
    for (const k of [-1, 1]) {
      B.box(k * 0.513, 17.416, z, 0.19, 34.43, 0.816, silver)
      B.box(k * 0.632, 17.416, z, 0.096, 34.43, 0.324, foil)
      B.box(k * 0.641, 18.202, z + s * 0.41, 0.156, 32.94, 0.096, carbon)
    }
    for (let j = 0; j < 8; j++) {
      let a = 2.482 + j * 4.032
      B.box(0, a, z, 1.436, 0.367, 1.482, silver)
      B.box(0, a + 0.027, z, 1.514, 0.153, 1.588, j % 2 === 0 ? ochre : vermilion)
      for (let k of [-1, 1]) {
        let start = z + k * 0.862
        const tip = start + k * 5.49
        B.beam([0, a, z + k * 0.48], [0, a, z + k * 6.329], 0.231, titanium, 0, 0.106)
        B.beam([0, a + 1.68, z + k * 0.483], [0, a, start + k * 2.371], 0.159, iron, 0, 0.118)
        for (const f of [-1, 1]) {
          B.box(f * 0.348, a + 2.087, 0.5 * (start + tip), 0.074, 3.858, 5.457, 0x30558a, 4)
          for (const v of [start, tip]) B.box(f * 0.348, a + 2.07, v, 0.117, 4.013, 0.066, brass)
          B.box(f * 0.352, a + 0.117, 0.5 * (start + tip), 0.154, 0.128, 5.573, enamel)
          B.box(f * 0.352, a + 4.033, 0.5 * (start + tip), 0.117, 0.055, 5.517, iron)
          if (sparse) continue
          for (let j = 1; j < 4; j++)
            B.box(f * 0.388, a + 2.084, mixHeight(start, tip, j / 4), 0.034, 3.842, 0.029, brass)
          for (let j = 1; j < 3; j++)
            B.box(f * 0.389, a + 0.141 + j * 1.294, 0.5 * (start + tip), 0.061, 0.029, 5.53, titanium)
        }
        B.box(0, a, start, 0.891, 0.274, 0.618, carbon)
      }
      if (!sparse) {
        if (j < 7) B.box(0, a + 4.025, z, 0.484, 0.781, 1.39, foil)
        B.box(0.632, a + 0.69, z, 0.329, 0.528, 0.324, carbon)
        B.box(0.811, a + 0.69, z, 0.054, 0.361, 0.189, j % 3 ? ice : warning, 7)
        for (let k of [-1, 1]) {
          B.beam([k * 0.421, a, z - 0.68], [-k * 0.411, a + 3.93, z - 0.68], 0.107, enamel)
          B.beam([k * 0.421, a, z + 0.68], [-k * 0.411, a + 3.93, z + 0.68], 0.107, enamel)
        }
      }
    }
    B.box(0, 34.62, z, 1.433, 0.189, 1.714, vermilion)
    B.box(0, 34.774, z, 0.396, 0.068, 0.329, warning, 7)
  }
  return B.geometry(2)
}
function mixHeight(a, b, t) {
  return a + (b - a) * t
}

export function airframe(sparse = false) {
  return {
    rotating: [drum(sparse), ribs(sparse), sectors(sparse)],
    fixed: [...terminal(sparse), sails(sparse)],
  }
}
