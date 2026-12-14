// Meridian Air Service · Lark 8
// Model space is in metres. +Y is up from the waterline and the spinner
// points along -Z. The wing and pontoon sections share a welded grid so
// reflections follow their curvature across the panel seams.
import * as T from 'three'
import { Batch } from './batch.js'
const { sin, cos, sqrt, abs, sign, PI, max, min, pow } = Math
const tau = PI * 2,
  sides = [-1, 1]
const pearl = 0xf0e8d6,
  cream = 0xffe7aa,
  sun = 0xeeb03c,
  gold = 0xf3a520,
  ember = 0xd15d25
const blue = 0x254352,
  petrol = 0x1b4953,
  red = 0xce4534,
  vinyl = 0x202a2f,
  ink = 0x131b1c
const alloy = 0xb3bbbe,
  zinc = 0x808c8f,
  steel = 0x495151,
  chromium = 0xc6c6b8,
  black = 0x141817
const paint = 1,
  polish = 2,
  metal = 3,
  pipe = 4,
  recess = 5,
  caution = 6,
  darkGlass = 7
const blend = (a, b, u) => a + (b - a) * u
const power = (v, n) => sign(v) * pow(abs(v), n)
const point = (a, b, t) => a.map((x, i) => blend(x, b[i], t))
const pair = (x, y, r, a, z) => [x + cos(a) * r, y + sin(a) * r, z]
function interpolate(rows, t) {
  const i = Math.max(0, Math.min(rows.length - 2, Math.floor(t)))
  return point(rows[i], rows[i + 1], t - i)
}
export class Frame extends Batch {
  vertex(pos, c, m, u, v) {
    this.p.push(...pos)
    this.st.push(u, v)
    this.c.push((c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255, m)
  }
  patch(n, k, at, col, m = 0) {
    const start = this.p.length / 3
    for (let j = 0; j <= k; j++) {
      const v = j / k
      for (let i = 0; i <= n; i++) {
        const u = i / n
        this.vertex(at(u, v), typeof col === 'function' ? col(u, v) : col, m, u, v)
        if (j && i) {
          const here = start + (n + 1) * j + i
          this.i.push(here - n - 2, here - n - 1, here, here - n - 2, here, here - 1)
        }
      }
    }
  }
  rod(a, b, r, c, m = metal, n = 9, r2 = r, closed = true) {
    const h = new T.Vector3(...b).sub(new T.Vector3(...a)).normalize()
    const u = new T.Vector3(0, 1, 0)
    if (abs(h.y) > 0.921) u.set(0, 0, 1)
    u.cross(h).normalize()
    const v = h.clone().cross(u)
    const tip = (k, h0, t) => {
      const q = blend(r, r2, k) * h0
      return [
        blend(a[0], b[0], k) + q * (cos(t) * u.x + sin(t) * v.x),
        blend(a[1], b[1], k) + q * (cos(t) * u.y + sin(t) * v.y),
        blend(a[2], b[2], k) + q * (cos(t) * u.z + sin(t) * v.z),
      ]
    }
    this.patch(n, 1, (x, y) => tip(y, 1, x * tau), c, m)
    if (closed) for (let k of [0, 1]) this.patch(n, 1, (x, y) => tip(k, k ? 1 - y : y, x * tau), c, m)
  }
  bead(x, y, z, w, h, d, c, m = metal, n = 12, k = 7) {
    this.patch(
      n,
      k,
      (a, b) => {
        const r = sin(b * PI),
          theta = tau * a
        return [x + w * cos(theta) * r, y + h * cos(b * PI), z + d * sin(theta) * r]
      },
      c,
      m,
    )
  }
  disk(x, y, z, r, c, m = 0, n = 30) {
    this.patch(n, 1, (t, v) => pair(x, y, v * r, t * tau, z), c, m)
  }
  build() {
    const g = super.build()
    if (g) g.computeVertexNormals()
    return g
  }
}
const tube = (B, rows, col, m = paint, n = 54, ex = 0.931, start = 0, sweep = tau) => {
  B.patch(
    n,
    rows.length - 1,
    (u, v) => {
      const [z, h, r, l] = interpolate(rows, v * (rows.length - 1))
      const a = start + sweep * u
      return [r * power(sin(a), ex), h + l * power(cos(a), ex), z]
    },
    col,
    m,
  )
}
function piping(B, list, w, col, m) {
  for (let i = 1; i < list.length; i++) B.rod(list[i - 1], list[i], w, col, m, 7, w, false)
}
const cowling = [
  [-2.769, 1.694, 0.061, 0.054],
  [-2.706, 1.693, 0.284, 0.264],
  [-2.65, 1.692, 0.42, 0.373],
  [-2.535, 1.697, 0.503, 0.435],
  [-2.334, 1.703, 0.546, 0.478],
  [-2.19, 1.705, 0.541, 0.473],
  [-2.185, 1.705, 0.536, 0.469],
  [-2.172, 1.705, 0.543, 0.472],
  [-1.825, 1.691, 0.546, 0.492],
  [-1.532, 1.671, 0.554, 0.521],
  [-1.307, 1.647, 0.597, 0.553],
  [-1.259, 1.625, 0.611, 0.562],
  [-1.251, 1.623, 0.61, 0.557],
  [-1.24, 1.614, 0.612, 0.561],
]
function motor(B, coarse) {
  tube(B, cowling, gold, paint, coarse ? 18 : 64, 0.882)
  tube(
    B,
    [
      [-2.184, 1.705, 0.544, 0.476],
      [-2.144, 1.705, 0.546, 0.477],
    ],
    petrol,
    polish,
    34,
    0.881,
  )
  tube(
    B,
    [
      [-1.305, 1.647, 0.602, 0.557],
      [-1.286, 1.632, 0.608, 0.564],
    ],
    alloy,
    metal,
    42,
    0.882,
  )
  // Cone, hub and the long radiused engine fairing.
  tube(
    B,
    [
      [-3.196, 1.69, 0.005, 0.005],
      [-3.152, 1.69, 0.074, 0.074],
      [-3.06, 1.69, 0.133, 0.133],
      [-2.967, 1.69, 0.167, 0.167],
      [-2.873, 1.69, 0.167, 0.167],
    ],
    alloy,
    metal,
    coarse ? 12 : 42,
    1,
  )
  B.rod([0, 1.69, -2.871], [0, 1.69, -2.698], 0.15, ink, pipe, 24, 0.138)
  if (coarse) return
  for (const s of sides) {
    // Air intake recesses and their vanes.
    B.bead(s * 0.265, 1.665, -2.646, 0.213, 0.163, 0.103, blue, polish, 22, 9)
    B.bead(s * 0.265, 1.665, -2.653, 0.189, 0.144, 0.109, ink, recess, 22, 9)
    for (let i = -3; i <= 3; i++) {
      B.rod(
        [s * 0.137, 1.666 + i * 0.033, -2.733],
        [s * 0.394, 1.666 + i * 0.033, -2.737],
        0.0065,
        steel,
        pipe,
        6,
      )
    }
    // Latches, cowl flaps and drain pipe.
    for (let i = 0; i < 5; i++) {
      const x = s * (0.543 + 0.002 * i)
      B.bead(x, 1.552, -2.014 + 0.078 * i, 0.025, 0.176, 0.041, petrol, polish, 9, 9)
      B.bead(x + s * 0.005, 1.546, -2.006 + 0.078 * i, 0.024, 0.153, 0.023, ink, recess, 9, 7)
    }
    for (let i = 0; i < 3; i++) {
      const z = -2.427 + i * 0.508
      B.box(0.535 * s, 1.868, z, 0.043, 0.067, 0.124, alloy, metal)
      B.box(0.56 * s, 1.872, z, 0.015, 0.032, 0.087, steel, pipe)
    }
    B.rod([s * 0.364, 1.382, -1.78], [s * 0.468, 1.104, -1.5], 0.072, steel, metal, 13, 0.061)
    B.rod([s * 0.468, 1.104, -1.5], [s * 0.524, 1.08, -1.191], 0.062, zinc, metal, 13, 0.066)
    B.rod([s * 0.514, 1.083, -1.2], [s * 0.523, 1.08, -1.184], 0.053, black, recess, 14)
  }
  B.bead(0, 1.342, -2.518, 0.272, 0.131, 0.177, petrol, paint, 22, 8)
  B.bead(0, 1.341, -2.576, 0.232, 0.099, 0.143, ink, recess)
  for (let j = -4; j <= 4; j++)
    B.beam([j * 0.046, 1.271, -2.706], [j * 0.046, 1.406, -2.706], 0.009, steel, pipe)
}

const wingStations = [
  [0.34, 1.904, 0.19, -0.733],
  [0.638, 1.914, 0.192, -0.73],
  [1.139, 1.884, 0.187, -0.717],
  [3.703, 1.821, 0.17, -0.632],
  [5.691, 1.531, 0.144, -0.437],
  [6.123, 1.423, 0.132, -0.394],
  [6.209, 1.361, 0.124, -0.372],
  [6.314, 1.225, 0.11, -0.329],
  [6.382, 0.938, 0.08, -0.251],
  [6.437, 0.421, 0.048, -0.052],
  [6.452, 0.031, 0.019, 0.114],
]
function section(B, stations, offset, dy, k, col, m, coarse = false, from = 0, to = 1, thickness = 1) {
  // Cambered, rounded leading edge and a thin trailing edge. Cosine
  // sampling puts the most vertices near the nose of each rib.
  const fn = (a, b, side) => {
    const [x, length, h, z] = interpolate(stations, b * (stations.length - 1))
    const fraction = blend(from, to, 0.5 - 0.5 * cos(a * PI))
    const t = fraction
    const profile = (0.2969 * sqrt(t) - 0.126 * t - 0.3516 * t * t + 0.2843 * t ** 3 - 0.1036 * t ** 4) * 10
    const radius = side * (0.36 * h * profile + 0.004) * thickness
    const center = 4 * t * (1 - t) * 0.024 * length - 0.007 * length * t
    return [k * x, offset + dy * x + radius + center, z + length * t]
  }
  for (const side of sides) B.patch(coarse ? 9 : 26, stations.length - 1, (a, b) => fn(a, b, side), col, m)
  for (const a of [0, 1]) B.patch(1, stations.length - 1, (t, v) => fn(a, v, 2 * t - 1), col, m)
  for (const b of [0, 1]) B.patch(coarse ? 9 : 24, 1, (a, t) => fn(a, b, 2 * t - 1), col, m)
  return fn
}
function wing(B, k, low) {
  const surface = section(B, wingStations, 2.595, 0.026, k, gold, paint, low, 0, 0.769)
  const fixed = wingStations.slice(0, 4)
  const out = wingStations.slice(3, 6)
  const tip = wingStations.slice(5)
  section(B, fixed, 2.595, 0.026, k, sun, 22, low, 0.771)
  section(B, out, 2.595, 0.026, k, sun, 21, low, 0.771)
  section(B, tip, 2.595, 0.026, k, blue, polish, low, 0.771)
  // Tapered lift struts and their secondary cross stays.
  for (const s of sides) {
    const a = [k * 0.627, 1.192, -0.023 + s * 0.128]
    const b = [k * (s > 0 ? 3.419 : 3.963), 2.683, 0.143 + s * 0.453]
    B.rod(a, b, s < 0 ? 0.047 : 0.042, blue, polish, low ? 5 : 11, 0.035)
    if (low) continue
    B.rod(a, point(a, b, 0.057), 0.056, alloy, metal, 10, 0.054)
    B.rod(point(a, b, 0.947), b, 0.047, alloy, metal, 10, 0.051)
    const half = point(a, b, 0.575)
    B.rod(half, [half[0], 2.624, half[2]], 0.017, chromium, metal, 7)
    B.rod(point(a, b, 0.581), [half[0] + k * 0.331, 2.624, half[2]], 0.01, zinc, metal, 6)
  }
  B.bead(k * 6.38, 2.739, 0.223, 0.099, 0.074, 0.19, k > 0 ? 0x4fe797 : 0xf44129, 8)
  if (low) return
  const sheets = (a, b, c) => {
    for (const s of sides) {
      const at = (x, y) => {
        const p = surface(x, blend(a, b, y), s)
        return [p[0], p[1] + 0.0036 * s, p[2]]
      }
      B.patch(24, 3, at, c, polish)
    }
  }
  sheets(0.482, 0.489, pearl)
  sheets(0.526, 0.541, blue)
  sheets(0.555, 0.569, pearl)
  sheets(0.571, 0.59, blue)
  sheets(0.596, 0.628, pearl)
  sheets(0.631, 1, blue)
  for (const s of sides) {
    for (let j = 1; j < 6; j++) {
      const v = j / 10
      for (let i = 0; i < 13; i++) {
        const p = surface(0.067 + 0.066 * i, v, s)
        B.bead(p[0], p[1] + 0.002 * s, p[2], 0.012, 0.007, 0.012, alloy, metal, 5, 3)
      }
    }
    for (const fraction of [0.379, 0.456, 0.541])
      for (let j = 0; j < 6; j++) {
        const p = surface(0.145 + j * 0.127, fraction, s)
        B.bead(p[0], p[1] + 0.004 * s, p[2], 0.007, 0.006, 0.007, zinc, metal, 5, 3)
      }
  }
  B.bead(k * 5.296, 2.752, -0.499, 0.215, 0.097, 0.101, vinyl, pipe, 16)
  B.bead(k * 5.296, 2.746, -0.534, 0.162, 0.071, 0.089, 0xffedbe, 9, 13)
  // Fuel filler and caps, airflow probe on the port wing.
  B.tube(k * 1.682, 2.8, 0.018, 0.121, 0.014, zinc, metal, 23)
  B.tube(k * 1.682, 2.814, 0.018, 0.074, 0.028, red, paint, 19)
  if (k < 0) {
    const p = [k * 4.373, 2.473, -0.423]
    B.rod([p[0], 2.783, -0.251], p, 0.026, vinyl, pipe)
    B.rod(p, [p[0], p[1], -0.737], 0.016, zinc, metal)
  }
}
function tail(B, low) {
  const points = [
    [0, 1.913, 3.251],
    [0.113, 2.642, 3.611],
    [0.286, 3.232, 3.972],
    [0.448, 3.596, 4.179],
    [0.609, 3.713, 4.368],
    [0.81, 3.766, 4.525],
    [0.932, 3.748, 4.564],
    [1, 3.698, 4.58],
  ]
  function fin(a, b, k) {
    const [u, y, z] = interpolate(points, b * (points.length - 1))
    const aft = 5.093 - 0.063 * u
    return [k * (0.022 + 0.092 * (1 - u)) * (0.452 + 0.697 * sin(PI * a)), y, blend(z, aft, a)]
  }
  for (const k of sides) {
    B.patch(7, 7, (u, v) => fin(u * 0.692, v, k), pearl, paint)
    B.patch(4, 7, (u, v) => fin(0.695 + u * 0.305, v, k), gold, 23)
    for (const [a, b, c] of [
      [0.037, 0.071, gold],
      [0.102, 0.204, blue],
      [0.208, 0.293, gold],
    ]) {
      B.patch(
        6,
        3,
        (u, v) => {
          const p = fin(u * 0.692, a + (b - a) * v, k)
          p[0] += 0.003 * k
          return p
        },
        c,
        polish,
      )
    }
    const elevator = [
      [0, 1.33, 0.107, 3.605],
      [0.704, 1.237, 0.091, 3.666],
      [1.75, 0.862, 0.069, 3.922],
      [1.973, 0.723, 0.06, 3.978],
      [2.211, 0.284, 0.031, 4.227],
      [2.245, 0.02, 0.006, 4.379],
    ]
    section(B, elevator, 1.942, 0.052, k, pearl, paint, low, 0, 0.673)
    section(B, elevator, 1.942, 0.052, k, gold, 24, low, 0.677)
    B.rod([k * 0.122, 1.542, 4.073], [k * 1.552, 2.036, 4.229], 0.014, blue, pipe, 7)
    if (!low) B.rod([k * 0.083, 2.772, 4.137], [k * 1.668, 2.022, 4.292], 0.006, steel, pipe, 5)
  }
  for (const a of [0, 1]) B.patch(1, 7, (u, v) => fin(a, v, u * 2 - 1), a ? gold : pearl, paint)
  B.patch(7, 1, (u, v) => fin(u, 1, v * 2 - 1), gold, paint)
  B.bead(0, 3.753, 4.729, 0.053, 0.078, 0.097, 0xfe4333, 10)
  B.bead(0, 1.913, 5.014, 0.047, 0.042, 0.097, 0xffffff, 8)
}

function pontoon(B, k, low) {
  const stations = [
    [-3.124, 0.013, 0.267, 0.374],
    [-3.039, 0.078, 0.171, 0.405],
    [-2.892, 0.183, 0.068, 0.42],
    [-2.575, 0.268, -0.087, 0.429],
    [-2.128, 0.318, -0.213, 0.409],
    [-1.68, 0.343, -0.294, 0.401],
    [-0.945, 0.346, -0.353, 0.396],
    [0.372, 0.342, -0.364, 0.382],
    [0.386, 0.341, -0.203, 0.382],
    [0.991, 0.322, -0.174, 0.37],
    [1.566, 0.301, -0.127, 0.356],
    [2.462, 0.25, -0.041, 0.339],
    [2.79, 0.186, 0.016, 0.29],
    [2.943, 0.14, 0.076, 0.253],
  ]
  const cx = k * 1.249
  const profile = [
    [0, 1.043],
    [0.63, 1.019],
    [0.91, 0.973],
    [1, 0.874],
    [1, 0.678],
    [0.985, 0.587],
    [0.924, 0.312],
    [0.831, 0.269],
    [0.452, 0.143],
    [0, 0],
  ]
  const colors = [alloy, alloy, alloy, zinc, petrol, pearl, zinc, alloy, zinc]
  function coord(t, i, s) {
    const [z, w, y, b] = interpolate(stations, t)
    const [a, h] = profile[i]
    return [cx + w * a * s, blend(y, b, h), z]
  }
  for (let s of sides) {
    const n = stations.length - 1
    for (let i = 0; i < profile.length - 1; i++) {
      B.patch(n, 1, (t, u) => coord(t * n, i + u, s), colors[i], i === 4 ? paint : metal)
      const a = coord(0, i, s),
        b = coord(n, i, s)
      B.quad(a, coord(0, i + 1, s), [cx, 0.267, a[2]], [cx, 0.374, a[2]], zinc, metal)
      B.quad(b, coord(n, i + 1, s), [cx, 0.076, b[2]], [cx, 0.253, b[2]], steel, metal)
    }
    if (low) continue
    const pts = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]
    piping(
      B,
      pts.map((j) => coord(j, 3, s)),
      0.014,
      chromium,
      metal,
    )
    piping(
      B,
      pts.map((j) => coord(j, 6, s)),
      0.012,
      steel,
      pipe,
    )
    for (const j of [4, 5, 6, 7, 9, 10, 11])
      for (const i of [3, 5]) {
        const a = coord(j, i, s)
        B.bead(a[0] + 0.003 * s, a[1], a[2], 0.014, 0.014, 0.014, chromium, metal, 6, 3)
      }
  }
  for (const z of [-1.38, 0.76]) {
    const a = [cx, 0.38, z],
      b = [k * 0.461, 1.154, z * 0.647]
    B.rod(a, b, 0.057, pearl, polish, 9, 0.078)
    B.bead(cx, 0.411, z, 0.125, 0.088, 0.19, blue, polish)
    if (!low) {
      B.rod([cx * 0.984, 0.427, z], [k * 0.487, 1.194, -z * 0.561], 0.017, steel, pipe, 7)
      B.rod([cx, 0.406, z], point(a, b, 0.23), 0.075, alloy, metal)
      B.rod([cx * 0.928, 0.427, z], [-k * 0.501, 1.129, z * 0.641], 0.008, alloy, metal, 6)
      B.rod([cx, 0.393, z], [0, 0.393, z], 0.036, zinc, pipe)
    }
  }
  B.rod([cx * 0.784, 0.741, -1.171], [cx * 0.784, 0.741, 0.609], 0.035, zinc, metal)
  if (!low) {
    B.box(cx * 0.821, 0.768, -0.338, 0.169, 0.043, 1.092, alloy, metal)
    for (let j = 0; j < 10; j++)
      B.box(cx * 0.821, 0.791, -0.799 + j * 0.099, 0.152, 0.006, 0.041, 0x384244, pipe)
    for (let z of [-1.939, -0.822, -0.221, 0.312, 1.614]) {
      const y = z < 0 ? 0.436 : z < 1 ? 0.408 : 0.383
      B.box(cx, y, z, 0.409, 0.019, 0.418, steel, metal)
      B.box(cx, y + 0.011, z, 0.376, 0.014, 0.381, zinc, pipe)
      B.box(cx, y + 0.023, z + 0.121, 0.126, 0.019, 0.036, chromium, metal)
      for (const s of sides)
        B.box(cx + 0.132 * s, y + 0.023, z - 0.17, 0.074, 0.021, 0.049, chromium, metal)
    }
    B.rod([cx, 0.016, 2.974], [cx, 0.461, 2.974], 0.021, blue, pipe)
    B.rod([cx, 0.317, 2.971], [cx, 0.329, 2.502], 0.023, zinc)
    B.box(cx, -0.053, 3.085, 0.045, 0.442, 0.233, blue, 23)
    B.rod([cx, 0.428, 2.981], [k * 0.087, 1.687, 4.533], 0.005, zinc)
    B.rod([cx, 0.442, -2.588], [cx, 0.506, -2.588], 0.023, alloy)
    B.rod([cx, 0.506, -2.728], [cx, 0.506, -2.449], 0.022, steel)
  }
}

const tailStations = [
  [1.446, 1.761, 0.619, 0.686],
  [1.681, 1.776, 0.595, 0.644],
  [2.106, 1.797, 0.521, 0.578],
  [2.438, 1.808, 0.462, 0.521],
  [3.417, 1.844, 0.292, 0.356],
  [4.102, 1.861, 0.198, 0.234],
  [4.533, 1.872, 0.153, 0.191],
  [4.872, 1.873, 0.113, 0.149],
  [5.053, 1.871, 0.012, 0.054],
]
function fuselage(B, G, low) {
  const rows = [
    [-1.246, 0.607, 1.074, 1.974],
    [-1.166, 0.653, 1.048, 1.909],
    [-0.855, 0.686, 1.028, 1.846],
    [-0.669, 0.696, 1.015, 1.779],
    [-0.439, 0.703, 1.012, 1.749],
    [0.152, 0.704, 1.009, 1.744],
    [0.542, 0.693, 1.019, 1.752],
    [1.011, 0.656, 1.038, 1.779],
    [1.453, 0.619, 1.075, 1.841],
  ]
  const floor = (t, u, k) => {
    const [z, w, base, h] = interpolate(rows, 8 * t)
    const a = PI * 0.5 * u
    return [k * w * power(sin(a), 0.516), base + (h - base) * (1 - power(cos(a), 0.537)), z]
  }
  tube(B, tailStations, pearl, paint, low ? 15 : 56, 0.732)
  for (const s of sides) {
    B.patch(8, low ? 6 : 17, (t, u) => floor(t, u, s), pearl, paint)
    B.patch(
      8,
      1,
      (t, u) => {
        const [z, w, base, h] = interpolate(rows, 8 * t)
        return [s * (w * blend(0.958, 1, u)), h - 0.009, z]
      },
      blue,
      polish,
    )
    const stripe = (a, b, c) => {
      B.patch(
        8,
        2,
        (t, u) => {
          const q = floor(t, blend(a, b, u), s)
          q[0] += 0.006 * s
          return q
        },
        c,
        polish,
      )
      B.patch(
        8,
        2,
        (t, u) => {
          const [z, h, w, l] = interpolate(tailStations, t * 8)
          const f = blend(a, b, u)
          const angle = (1 - f) * 1.51 - 0.141
          return [s * (w * pow(cos(angle), 0.732) + 0.007), h - l * power(sin(angle), 0.732), z]
        },
        c,
        polish,
      )
    }
    stripe(0.777, 0.913, petrol)
    stripe(0.929, 0.973, gold)
    // Window frames are narrow independently lit mouldings. Seats and
    // the front panel can be seen through the glass from the pontoon.
    const a = [s * 0.586, 2.126, -1.232],
      b = [s * 0.619, 2.59, -0.517],
      c = [s * 0.634, 2.612, 0.63],
      d = [s * 0.583, 2.417, 1.482],
      e = [s * 0.621, 1.807, 1.456],
      f = [s * 0.698, 1.738, 0.469],
      g = [s * 0.704, 1.731, -0.452],
      h = [s * 0.664, 1.862, -1.166]
    G.quad(a, b, [0, 2.631, -0.535], [0, 2.171, -1.256], 0x95d9e3, darkGlass)
    G.quad(a, b, g, h, 0x9bbcd1, darkGlass)
    G.quad(b, c, f, g, 0xb6e6ef, darkGlass)
    G.quad(c, d, e, f, 0x9ed2db, darkGlass)
    B.quad([0, 2.634, -0.535], b, c, [0, 2.647, 0.762], pearl, paint)
    B.quad([0, 2.647, 0.762], c, d, [0, 2.447, 1.453], pearl, paint)
    B.quad(h, a, [0, 2.167, -1.248], [0, 1.728, -1.186], gold, paint)
    piping(B, [h, a, b, c, d, e, f, g, h], 0.043, pearl, polish)
    B.rod(g, b, 0.032, petrol, polish)
    B.rod(f, c, 0.047, petrol, polish)
    B.rod(b, [0, 2.631, -0.535], 0.043, blue, pipe, 11)
    if (low) continue
    const door = [
      [-0.541, 1.752],
      [-0.526, 1.229],
      [-0.428, 1.142],
      [0.341, 1.145],
      [0.451, 1.217],
      [0.472, 1.755],
    ]
    piping(
      B,
      door.map(([z, y]) => [(y < 1.33 ? 0.662 : 0.711) * s, y, z]),
      0.009,
      vinyl,
      pipe,
    )
    B.box(s * 0.714, 1.628, 0.269, 0.034, 0.083, 0.169, blue, pipe)
    B.rod([s * 0.748, 1.647, 0.315], [s * 0.748, 1.647, 0.129], 0.016, chromium)
    B.rod([s * 0.698, 1.634, 0.3], [s * 0.753, 1.648, 0.3], 0.017, zinc)
    B.rod([s * 0.675, 1.747, -0.457], [s * 0.659, 1.752, 0.465], 0.023, ink, pipe)
    B.rod([s * 0.614, 2.578, -0.513], [s * 0.612, 2.608, 0.65], 0.017, vinyl, pipe)
    B.rod([s * 0.492, 2.138, -1.234], [s * 0.445, 2.596, -0.515], 0.007, vinyl, pipe)
    B.bead(s * 0.684, 2.248, -0.559, 0.081, 0.047, 0.129, alloy, metal)
    B.rod([s * 0.61, 2.315, -0.691], [s * 0.696, 2.254, -0.592], 0.021, steel)
    for (let z of [-0.42, 0.431, 0.936]) {
      B.bead(s * 0.69, 1.755, z, 0.016, 0.019, 0.033, alloy)
      B.bead(s * 0.69, 1.681, z, 0.016, 0.019, 0.019, alloy)
    }
  }
  B.rod([0, 2.158, -1.249], [0, 2.632, -0.535], 0.016, steel, pipe)
  B.box(0, 2.593, 0.06, 1.242, 0.051, 1.159, 0xc2b8a5, pipe)
  B.rod([0, 2.503, 1.058], [0, 3.055, 1.206], 0.025, alloy, metal, 8, 0.012)
  B.rod([0, 3.047, 1.206], [0, 2.953, 1.454], 0.008, steel, pipe)
  B.bead(0, 2.573, 1.048, 0.094, 0.084, 0.143, red, 10)
}

function propeller(B, G, low) {
  const blades = [
    [0.091, 0.045, 0.072, 0],
    [0.222, 0.059, 0.051, 0.013],
    [0.392, 0.106, 0.041, 0.029],
    [0.751, 0.096, 0.019, 0.081],
    [0.962, 0.073, 0.014, 0.109],
    [1.084, 0.064, 0.012, 0.137],
    [1.122, 0.059, 0.008, 0.14],
    [1.182, 0.046, 0.005, 0.161],
    [1.209, 0.002, 0.002, 0.178],
  ]
  for (let i = 0; i < 3; i++) {
    const a = (i * tau) / 3
    const blade = (u, v) => {
      const [r, b, h, offset] = interpolate(blades, u)
      const q = tau * v,
        edge = offset + b * cos(q)
      return [
        r * sin(a) + edge * cos(a),
        1.69 + r * cos(a) - edge * sin(a),
        -2.918 + h * sin(q) + b * cos(q) * (0.821 - 0.558 * r),
      ]
    }
    for (const [u, v, c] of [
      [0, 5, 0x233034],
      [5, 6, pearl],
      [6, 8, red],
    ]) {
      B.patch(v - u, low ? 7 : 15, (s, t) => blade(blend(u, v, s), t), c, 14)
    }
  }
  // A separate motion-blur disc avoids reverse blade motion at low frame rates.
  G.disk(0, 1.69, -2.919, 1.242, 0x867d65, 15, low ? 32 : 86)
}
function fittings(B) {
  for (const s of sides) {
    // Tail numbers follow the sloping aluminium skin.
    const start = 1.829,
      end = 3.25
    const mark = (z, v) => {
      const j = z < 2.106 ? 1 : z < 2.438 ? 2 : 3
      const a = tailStations[j],
        b = tailStations[j + 1]
      const [, h, w, r] = point(a, b, (z - a[0]) / (b[0] - a[0]))
      const angle = blend(-0.091, -0.722, v)
      return [s * (w * pow(cos(angle), 0.732) + 0.006), h - r * power(sin(angle), 0.732), z]
    }
    B.patch(10, 6, (u, v) => mark(blend(start, end, s < 0 ? u : 1 - u), v), pearl, 11)
    // Emblem on either side of the engine.
    B.patch(
      8,
      7,
      (u, v) => {
        const z = blend(-2.477, -2.226, s < 0 ? u : 1 - u)
        const a = blend(1.871, 1.331, v)
        const b = (z + 2.535) / 0.349
        return [
          s * (0.011 + (0.504 + 0.056 * b) * power(sin(a), 0.882)),
          1.706 + 0.451 * power(cos(a), 0.882),
          z,
        ]
      },
      gold,
      12,
    )
    for (let j = 0; j < 20; j++) {
      const z = 1.634 + 0.142 * j
      B.bead(s * 0.014, 2.45 - 0.136 * (z - 1.584), z, 0.011, 0.011, 0.011, alloy, metal, 6, 3)
    }
  }
}
export function airframe(low = false) {
  const B = new Frame(),
    G = new Frame()
  for (const s of sides) {
    pontoon(B, s, low)
    wing(B, s, low)
  }
  tail(B, low)
  fuselage(B, G, low)
  motor(B, low)
  propeller(B, G, low)
  if (!low) fittings(B)
  return { outer: B.build(), glass: G.build() }
}
